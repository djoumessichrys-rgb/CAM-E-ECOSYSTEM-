import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, slugifyDomain } from '../lib/supabase';
import { safeStorage } from '../lib/safeStorage';
import { isOwnerAccount, logUserActivity } from '../lib/userDataStore';
import {
  buildUserAIHistoryText,
  fetchUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/communityHub';
import { FALLBACK_DOMAINS, FALLBACK_EXAMS, FALLBACK_PROVIDERS } from '../data/fallbackData';
import { generateDynamicDomainBundle } from '../lib/dynamicDomainGenerator';
import type {
  AIMessage,
  DomainItem,
  ExamItem,
  Language,
  NotificationItem,
  OrderItem,
  PaymentMethod,
  ProviderItem,
  PublicationItem,
  UserProfile,
  UserRole,
} from '../types';

interface SignUpPayload {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  city: string;
  phone: string;
}

interface NewProviderPayload {
  domain_slug: string;
  name: string;
  title_fr: string;
  title_en: string;
  bio_fr: string;
  bio_en: string;
  city: string;
  neighborhood: string;
  price_fcfa: number;
  price_unit_fr: string;
  price_unit_en: string;
  phone: string;
  tags: string[];
}

interface CreateOrderPayload {
  provider: ProviderItem;
  customer_name: string;
  customer_phone: string;
  payment_method: PaymentMethod;
  payment_phone: string;
  city: string;
  quantity: number;
  notes?: string;
}

interface AppContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  user: User | null;
  profile: UserProfile | null;
  isOwner: boolean;
  authLoading: boolean;
  supabaseConnected: boolean;
  domains: DomainItem[];
  providers: ProviderItem[];
  exams: ExamItem[];
  orders: OrderItem[];
  publications: PublicationItem[];
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  onlineUserIds: Set<string>;
  userAIHistoryText: string;
  refreshPublications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotifRead: (notif: NotificationItem) => Promise<void>;
  markAllNotifsRead: () => Promise<void>;
  appendAIContextSnippet: (text: string) => void;
  signUp: (payload: SignUpPayload) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ error: string | null }>;
  createOrGetDynamicDomain: (rawName: string) => Promise<DomainItem>;
  addProvider: (payload: NewProviderPayload) => Promise<{ provider?: ProviderItem; error: string | null }>;
  createOrder: (payload: CreateOrderPayload) => Promise<OrderItem>;
  incrementExamDownload: (examId: string) => Promise<void>;
  // Global modals
  dynamicModalOpen: boolean;
  setDynamicModalOpen: (open: boolean) => void;
  paymentTarget: ProviderItem | null;
  setPaymentTarget: (provider: ProviderItem | null) => void;
  becomeProviderDomain: string | null;
  setBecomeProviderDomain: (slug: string | null) => void;
  // Shared chat message push for order receipts
  lastOrderNotification: OrderItem | null;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCAL_CUSTOM_DOMAINS_KEY = 'cam_e_custom_domains_v1';
const LOCAL_CUSTOM_PROVIDERS_KEY = 'cam_e_custom_providers_v1';
const LOCAL_ORDERS_KEY = 'cam_e_orders_v1';
const LOCAL_LANG_KEY = 'cam_e_lang_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = safeStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = safeStorage.getItem(LOCAL_LANG_KEY);
    return saved === 'en' ? 'en' : 'fr';
  });

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [supabaseConnected, setSupabaseConnected] = useState(false);

  const [domains, setDomains] = useState<DomainItem[]>(() => {
    const customLocal = readLocalJson<DomainItem[]>(LOCAL_CUSTOM_DOMAINS_KEY, []);
    const merged = [...FALLBACK_DOMAINS];
    for (const d of customLocal) {
      if (!merged.some((m) => m.slug === d.slug)) merged.push(d);
    }
    return merged;
  });

  const [providers, setProviders] = useState<ProviderItem[]>(() => {
    const customLocal = readLocalJson<ProviderItem[]>(LOCAL_CUSTOM_PROVIDERS_KEY, []);
    return [...FALLBACK_PROVIDERS, ...customLocal];
  });

  const [exams, setExams] = useState<ExamItem[]>(FALLBACK_EXAMS);
  const [orders, setOrders] = useState<OrderItem[]>(() => readLocalJson<OrderItem[]>(LOCAL_ORDERS_KEY, []));
  const [publications, setPublications] = useState<PublicationItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(() => new Set());
  const [userAIHistoryText, setUserAIHistoryText] = useState<string>('');

  const [dynamicModalOpen, setDynamicModalOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<ProviderItem | null>(null);
  const [becomeProviderDomain, setBecomeProviderDomain] = useState<string | null>(null);
  const [lastOrderNotification, setLastOrderNotification] = useState<OrderItem | null>(null);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    safeStorage.setItem(LOCAL_LANG_KEY, next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'fr' ? 'en' : 'fr');
  }, [lang, setLang]);

  const fetchUserProfile = useCallback(async (u: User) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', u.id)
        .single();

      if (!error && data) {
        const fetched = data as UserProfile;
        if (fetched.account_status === 'suspended' && !isOwnerAccount(fetched, u.email)) {
          await supabase.auth.signOut();
          setUser(null);
          setProfile(null);
          return;
        }
        setProfile(fetched);
        return;
      }
      // Fallback create profile if trigger didn't run yet
      const meta = u.user_metadata || {};
      const fallbackProfile: UserProfile = {
        id: u.id,
        email: u.email || '',
        full_name: meta.full_name || u.email?.split('@')[0] || 'Utilisateur CAM-E',
        role: (meta.role as UserRole) || 'client',
        city: meta.city || 'Yaoundé',
        phone: meta.phone || '',
        preferred_language: (meta.preferred_language as Language) || 'fr',
      };
      await supabase.from('profiles').upsert(fallbackProfile);
      setProfile(fallbackProfile);
    } catch {
      const meta = u.user_metadata || {};
      setProfile({
        id: u.id,
        email: u.email || '',
        full_name: meta.full_name || u.email?.split('@')[0] || 'Utilisateur CAM-E',
        role: (meta.role as UserRole) || 'client',
        city: meta.city || 'Yaoundé',
        phone: meta.phone || '',
        preferred_language: 'fr',
      });
    }
  }, []);

  const fetchUserOrders = useCallback(async (userId: string) => {
    try {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data && data.length > 0) {
        setOrders((prev) => {
          const refs = new Set(data.map((o) => o.reference));
          const localOnly = prev.filter((o) => !refs.has(o.reference));
          return [...(data as OrderItem[]), ...localOnly];
        });
      }
    } catch {
      // keep local orders
    }
  }, []);

  // Load Supabase public catalog (domains, providers, exams)
  const loadCatalog = useCallback(async () => {
    try {
      const [domRes, provRes, examRes] = await Promise.all([
        supabase.from('domains').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        supabase.from('providers').select('*').order('rating', { ascending: false }),
        supabase.from('exams').select('*').order('year', { ascending: false }),
      ]);

      if (!domRes.error && domRes.data && domRes.data.length > 0) {
        setSupabaseConnected(true);
        const localCustom = readLocalJson<DomainItem[]>(LOCAL_CUSTOM_DOMAINS_KEY, []);
        const remoteDomains = domRes.data as DomainItem[];
        const merged = [...remoteDomains];
        for (const d of localCustom) {
          if (!merged.some((m) => m.slug === d.slug)) merged.push(d);
        }
        setDomains(merged);
      }

      if (!provRes.error && provRes.data && provRes.data.length > 0) {
        const localProvs = readLocalJson<ProviderItem[]>(LOCAL_CUSTOM_PROVIDERS_KEY, []);
        const remoteProvs = provRes.data as ProviderItem[];
        const merged = [...remoteProvs];
        for (const p of localProvs) {
          if (!merged.some((m) => m.id === p.id || (m.name === p.name && m.domain_slug === p.domain_slug))) {
            merged.push(p);
          }
        }
        setProviders(merged);
      }

      if (!examRes.error && examRes.data && examRes.data.length > 0) {
        setExams(examRes.data as ExamItem[]);
      }
    } catch {
      // Offline/sandbox fallback already hydrated
    }
  }, []);

  useEffect(() => {
    loadCatalog();

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const currentUser = data.session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          fetchUserProfile(currentUser);
          fetchUserOrders(currentUser.id);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchUserProfile(nextUser);
        fetchUserOrders(nextUser.id);
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [fetchUserOrders, fetchUserProfile, loadCatalog]);

  const signUp = useCallback(
    async (payload: SignUpPayload): Promise<{ error: string | null }> => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: payload.email.trim(),
          password: payload.password,
          options: {
            data: {
              full_name: payload.full_name.trim(),
              role: payload.role,
              city: payload.city,
              phone: payload.phone.trim(),
              preferred_language: lang,
            },
          },
        });
        if (error) return { error: error.message };

        if (data.user) {
          const newProfile: UserProfile = {
            id: data.user.id,
            email: payload.email.trim(),
            full_name: payload.full_name.trim(),
            role: payload.role,
            city: payload.city,
            phone: payload.phone.trim(),
            preferred_language: lang,
          };
          await supabase.from('profiles').upsert(newProfile);
          await fetchUserProfile(data.user);
          logUserActivity({
            userId: data.user.id,
            userEmail: payload.email.trim(),
            userName: payload.full_name.trim(),
            eventType: 'auth_signup',
            summary: `Inscription (${payload.role}, ${payload.city})`,
            metadata: { role: payload.role, city: payload.city },
          });
        }
        return { error: null };
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Erreur réseau Supabase' };
      }
    },
    [fetchUserProfile, lang]
  );

  const signIn = useCallback(async (email: string, password: string): Promise<{ error: string | null }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        const { data: profCheck } = await supabase
          .from('profiles')
          .select('account_status, is_owner, email')
          .eq('id', data.user.id)
          .single();
        if (
          profCheck?.account_status === 'suspended' &&
          !isOwnerAccount(profCheck as UserProfile, data.user.email)
        ) {
          await supabase.auth.signOut();
          setUser(null);
          setProfile(null);
          return {
            error:
              lang === 'fr'
                ? 'Ce compte a été suspendu. Contactez le support CAM-E-ECOSYSTEM.'
                : 'This account has been suspended. Please contact CAM-E-ECOSYSTEM support.',
          };
        }
        logUserActivity({
          userId: data.user.id,
          userEmail: data.user.email,
          userName: data.user.user_metadata?.full_name || data.user.email,
          eventType: 'auth_login',
          summary: `Connexion au compte`,
        });
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Erreur réseau Supabase' };
    }
  }, [lang]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>): Promise<{ error: string | null }> => {
      if (!user) return { error: 'Not authenticated' };
      const updated = { ...(profile || {}), ...patch, id: user.id } as UserProfile;
      setProfile(updated);
      try {
        const { error } = await supabase
          .from('profiles')
          .upsert({
            id: user.id,
            email: updated.email || user.email,
            full_name: updated.full_name,
            role: updated.role,
            city: updated.city,
            phone: updated.phone,
            bio: updated.bio,
            preferred_language: updated.preferred_language || lang,
            updated_at: new Date().toISOString(),
          });
        if (error) return { error: error.message };
        logUserActivity({
          userId: user.id,
          userEmail: updated.email || user.email,
          userName: updated.full_name,
          eventType: 'profile_updated',
          summary: `Profil mis à jour (${updated.role}, ${updated.city})`,
        });
        return { error: null };
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Update failed' };
      }
    },
    [lang, profile, user]
  );

  const createOrGetDynamicDomain = useCallback(
    async (rawName: string): Promise<DomainItem> => {
      const cleanSlug = slugifyDomain(rawName);
      const existing = domains.find(
        (d) =>
          d.slug === cleanSlug ||
          slugifyDomain(d.name_fr) === cleanSlug ||
          slugifyDomain(d.name_en) === cleanSlug
      );
      if (existing) return existing;

      // Also check Supabase directly in case another user just created it
      try {
        const { data: remoteExisting } = await supabase
          .from('domains')
          .select('*')
          .eq('slug', cleanSlug)
          .maybeSingle();
        if (remoteExisting) {
          const dom = remoteExisting as DomainItem;
          setDomains((prev) => (prev.some((p) => p.slug === dom.slug) ? prev : [...prev, dom]));
          const { data: remoteProvs } = await supabase
            .from('providers')
            .select('*')
            .eq('domain_slug', dom.slug);
          if (remoteProvs) {
            setProviders((prev) => {
              const ids = new Set(prev.map((x) => x.id));
              return [...prev, ...(remoteProvs as ProviderItem[]).filter((x) => !ids.has(x.id))];
            });
          }
          return dom;
        }
      } catch {
        // continue to generation
      }

      const { domain, providers: generatedProviders } = generateDynamicDomainBundle(rawName);

      // Persist to Supabase
      let savedDomain: DomainItem = domain;
      let savedProviders: ProviderItem[] = generatedProviders;

      try {
        const { data: insertedDom, error: domErr } = await supabase
          .from('domains')
          .insert({
            slug: domain.slug,
            name_fr: domain.name_fr,
            name_en: domain.name_en,
            tagline_fr: domain.tagline_fr,
            tagline_en: domain.tagline_en,
            description_fr: domain.description_fr,
            description_en: domain.description_en,
            icon: domain.icon,
            accent_color: domain.accent_color,
            cover_gradient: domain.cover_gradient,
            ai_name_fr: domain.ai_name_fr,
            ai_name_en: domain.ai_name_en,
            ai_specialty_fr: domain.ai_specialty_fr,
            ai_specialty_en: domain.ai_specialty_en,
            ai_welcome_fr: domain.ai_welcome_fr,
            ai_welcome_en: domain.ai_welcome_en,
            quick_prompts_fr: domain.quick_prompts_fr,
            quick_prompts_en: domain.quick_prompts_en,
            resources: domain.resources,
            is_custom: true,
            sort_order: 200,
            created_by: user?.id ?? null,
          })
          .select()
          .single();

        if (!domErr && insertedDom) {
          savedDomain = insertedDom as DomainItem;

          const { data: insertedProvs } = await supabase
            .from('providers')
            .insert(
              generatedProviders.map((p) => ({
                domain_slug: savedDomain.slug,
                name: p.name,
                title_fr: p.title_fr,
                title_en: p.title_en,
                bio_fr: p.bio_fr,
                bio_en: p.bio_en,
                city: p.city,
                neighborhood: p.neighborhood,
                price_fcfa: p.price_fcfa,
                price_unit_fr: p.price_unit_fr,
                price_unit_en: p.price_unit_en,
                rating: p.rating,
                reviews_count: p.reviews_count,
                avatar_url: p.avatar_url,
                phone: p.phone,
                is_verified: p.is_verified,
                is_online: p.is_online,
                response_time_fr: p.response_time_fr,
                response_time_en: p.response_time_en,
                tags: p.tags,
              }))
            )
            .select();

          if (insertedProvs && insertedProvs.length > 0) {
            savedProviders = insertedProvs as ProviderItem[];
          }
        }
      } catch {
        // Offline backup saved below
      }

      // Update state & local cache
      setDomains((prev) => {
        if (prev.some((d) => d.slug === savedDomain.slug)) return prev;
        const next = [...prev, savedDomain];
        const customOnly = next.filter((d) => d.is_custom);
        safeStorage.setItem(LOCAL_CUSTOM_DOMAINS_KEY, JSON.stringify(customOnly));
        return next;
      });

      setProviders((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const additions = savedProviders.filter((p) => !existingIds.has(p.id));
        const localCustom = readLocalJson<ProviderItem[]>(LOCAL_CUSTOM_PROVIDERS_KEY, []);
        safeStorage.setItem(LOCAL_CUSTOM_PROVIDERS_KEY, JSON.stringify([...localCustom, ...additions]));
        return [...prev, ...additions];
      });

      logUserActivity({
        userId: user?.id ?? null,
        userEmail: user?.email ?? profile?.email ?? null,
        userName: profile?.full_name ?? null,
        eventType: 'domain_created',
        domainSlug: savedDomain.slug,
        summary: `Nouveau domaine créé : ${savedDomain.name_fr}`,
      });

      return savedDomain;
    },
    [domains, profile, user]
  );

  const addProvider = useCallback(
    async (payload: NewProviderPayload): Promise<{ provider?: ProviderItem; error: string | null }> => {
      const avatarSeed = encodeURIComponent(`${payload.name}-${payload.domain_slug}`);
      const candidate: ProviderItem = {
        id: `user-prov-${Date.now()}`,
        domain_slug: payload.domain_slug,
        user_id: user?.id ?? null,
        name: payload.name.trim(),
        title_fr: payload.title_fr.trim(),
        title_en: (payload.title_en || payload.title_fr).trim(),
        bio_fr: payload.bio_fr.trim(),
        bio_en: (payload.bio_en || payload.bio_fr).trim(),
        city: payload.city,
        neighborhood: payload.neighborhood.trim(),
        price_fcfa: Number(payload.price_fcfa) || 10000,
        price_unit_fr: payload.price_unit_fr.trim() || 'prestation',
        price_unit_en: payload.price_unit_en.trim() || 'service',
        rating: 5.0,
        reviews_count: 1,
        avatar_url: `https://api.dicebear.com/9.x/avataaars/svg?seed=${avatarSeed}&backgroundColor=d1fae5`,
        phone: payload.phone.trim(),
        is_verified: true,
        is_online: true,
        response_time_fr: '~5 min',
        response_time_en: '~5 min',
        tags: payload.tags.length > 0 ? payload.tags : [payload.city, 'Nouveau'],
      };

      let finalProvider = candidate;
      try {
        const { data, error } = await supabase
          .from('providers')
          .insert({
            domain_slug: candidate.domain_slug,
            user_id: candidate.user_id,
            name: candidate.name,
            title_fr: candidate.title_fr,
            title_en: candidate.title_en,
            bio_fr: candidate.bio_fr,
            bio_en: candidate.bio_en,
            city: candidate.city,
            neighborhood: candidate.neighborhood,
            price_fcfa: candidate.price_fcfa,
            price_unit_fr: candidate.price_unit_fr,
            price_unit_en: candidate.price_unit_en,
            rating: candidate.rating,
            reviews_count: candidate.reviews_count,
            avatar_url: candidate.avatar_url,
            phone: candidate.phone,
            is_verified: true,
            is_online: true,
            response_time_fr: '~5 min',
            response_time_en: '~5 min',
            tags: candidate.tags,
          })
          .select()
          .single();

        if (!error && data) {
          finalProvider = data as ProviderItem;
        }
      } catch {
        // persist locally
      }

      setProviders((prev) => [finalProvider, ...prev]);
      const localCustom = readLocalJson<ProviderItem[]>(LOCAL_CUSTOM_PROVIDERS_KEY, []);
      safeStorage.setItem(LOCAL_CUSTOM_PROVIDERS_KEY, JSON.stringify([finalProvider, ...localCustom]));
      logUserActivity({
        userId: user?.id ?? null,
        userEmail: user?.email ?? profile?.email ?? null,
        userName: profile?.full_name ?? finalProvider.name,
        eventType: 'provider_registered',
        domainSlug: finalProvider.domain_slug,
        summary: `Prestataire publié : ${finalProvider.name} (${finalProvider.price_fcfa} FCFA)`,
      });
      return { provider: finalProvider, error: null };
    },
    [profile, user]
  );

  const createOrder = useCallback(
    async (payload: CreateOrderPayload): Promise<OrderItem> => {
      const prefix = payload.payment_method === 'mtn_momo' ? 'CAM-MOMO' : 'CAM-OM';
      const randomCode = Math.floor(100000 + Math.random() * 899999);
      const reference = `${prefix}-2026-${randomCode}`;
      const totalAmount = payload.provider.price_fcfa * Math.max(1, payload.quantity);
      const serviceTitle =
        lang === 'fr' ? payload.provider.title_fr : payload.provider.title_en;

      const order: OrderItem = {
        id: `ord-${Date.now()}`,
        reference,
        user_id: user?.id ?? null,
        customer_name: payload.customer_name.trim(),
        customer_phone: payload.customer_phone.trim(),
        provider_id: payload.provider.id,
        provider_name: payload.provider.name,
        domain_slug: payload.provider.domain_slug,
        service_title: `${serviceTitle}${payload.quantity > 1 ? ` (×${payload.quantity})` : ''}`,
        amount_fcfa: totalAmount,
        payment_method: payload.payment_method,
        payment_phone: payload.payment_phone.trim(),
        city: payload.city,
        notes: payload.notes?.trim() || '',
        status: 'paid',
        created_at: new Date().toISOString(),
      };

      let savedOrder = order;
      try {
        // Check if provider_id is a valid UUID before inserting foreign key
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          payload.provider.id
        );
        const { data, error } = await supabase
          .from('orders')
          .insert({
            reference: order.reference,
            user_id: order.user_id,
            customer_name: order.customer_name,
            customer_phone: order.customer_phone,
            provider_id: isUuid ? payload.provider.id : null,
            provider_name: order.provider_name,
            domain_slug: order.domain_slug,
            service_title: order.service_title,
            amount_fcfa: order.amount_fcfa,
            payment_method: order.payment_method,
            payment_phone: order.payment_phone,
            city: order.city,
            notes: order.notes,
            status: 'paid',
          })
          .select()
          .single();

        if (!error && data) {
          savedOrder = data as OrderItem;
        }
      } catch {
        // keep local order
      }

      setOrders((prev) => {
        const next = [savedOrder, ...prev];
        safeStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
        return next;
      });
      setLastOrderNotification(savedOrder);
      logUserActivity({
        userId: user?.id ?? null,
        userEmail: user?.email ?? profile?.email ?? null,
        userName: savedOrder.customer_name,
        eventType: 'order_created',
        domainSlug: savedOrder.domain_slug,
        summary: `Commande ${savedOrder.reference} — ${savedOrder.amount_fcfa} FCFA (${savedOrder.provider_name})`,
        metadata: { reference: savedOrder.reference, method: savedOrder.payment_method, amount_fcfa: savedOrder.amount_fcfa },
      });
      return savedOrder;
    },
    [lang, profile, user]
  );

  const incrementExamDownload = useCallback(async (examId: string) => {
    setExams((prev) =>
      prev.map((e) => (e.id === examId ? { ...e, downloads_count: e.downloads_count + 1 } : e))
    );
    const target = exams.find((e) => e.id === examId);
    if (!target) return;
    logUserActivity({
      userId: user?.id ?? null,
      userEmail: user?.email ?? profile?.email ?? null,
      userName: profile?.full_name ?? null,
      eventType: 'exam_downloaded',
      domainSlug: 'education',
      summary: `Épreuve téléchargée : ${target.title_fr}`,
      metadata: { examId, examType: target.exam_type, year: target.year },
    });
    try {
      await supabase
        .from('exams')
        .update({ downloads_count: target.downloads_count + 1 })
        .eq('id', examId);
    } catch {
      // ignore offline
    }
  }, [exams, profile, user]);

  const refreshPublications = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('publications')
        .select('*')
        .eq('status', 'published')
        .not('authorized_by', 'is', null)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(80);
      if (!error && data) {
        setPublications(data as PublicationItem[]);
      }
    } catch {
      // ignore offline
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const items = await fetchUserNotifications(user?.id ?? null);
    setNotifications(items);
  }, [user?.id]);

  const markNotifRead = useCallback(
    async (notif: NotificationItem) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
      await markNotificationRead(notif, user?.id ?? null);
    },
    [user?.id]
  );

  const markAllNotifsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await markAllNotificationsRead(notifications, user?.id ?? null);
  }, [notifications, user?.id]);

  const appendAIContextSnippet = useCallback((text: string) => {
    if (!text.trim()) return;
    setUserAIHistoryText((prev) => `${text} ${prev}`.slice(0, 12000));
  }, []);

  // Hydrate published Owner-authorized publications + live notifications + user's AI conversation context
  useEffect(() => {
    refreshPublications();
  }, [refreshPublications]);

  useEffect(() => {
    refreshNotifications();

    if (user?.id) {
      supabase
        .from('ai_messages')
        .select('id, role, content, domain_slug, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(60)
        .then(({ data }) => {
          if (data && data.length > 0) {
            setUserAIHistoryText(buildUserAIHistoryText(data as AIMessage[]));
          }
        });
    } else {
      setUserAIHistoryText('');
    }
  }, [refreshNotifications, user?.id]);

  // Real-time Supabase channels for Publications & Notifications
  useEffect(() => {
    const channel = supabase
      .channel(`community-hub-${user?.id || 'guest'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'publications' },
        () => {
          refreshPublications();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          refreshNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshNotifications, refreshPublications, user?.id]);

  // Global Real-Time Online Presence + Last-Seen DB Heartbeat
  useEffect(() => {
    const presenceKey = user?.id || `guest-${Math.random().toString(36).slice(2, 10)}`;
    const presenceChannel = supabase.channel('cam-e-online-presence', {
      config: { presence: { key: presenceKey } },
    });

    const syncOnlineIds = () => {
      const state = presenceChannel.presenceState<{ user_id?: string }>();
      const next = new Set<string>();
      for (const [key, presences] of Object.entries(state)) {
        if (key && !key.startsWith('guest-')) {
          next.add(key);
        }
        if (Array.isArray(presences)) {
          for (const p of presences) {
            if (p?.user_id) next.add(p.user_id);
          }
        }
      }
      if (user?.id) next.add(user.id);
      setOnlineUserIds(next);
    };

    presenceChannel
      .on('presence', { event: 'sync' }, syncOnlineIds)
      .on('presence', { event: 'join' }, syncOnlineIds)
      .on('presence', { event: 'leave' }, syncOnlineIds)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && user?.id) {
          try {
            await presenceChannel.track({
              user_id: user.id,
              online_at: new Date().toISOString(),
            });
          } catch {
            // ignore track error
          }
        }
      });

    let intervalId: number | null = null;
    const sendHeartbeat = () => {
      if (!user?.id) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      supabase.rpc('heartbeat_presence').then(() => {});
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
        if (user?.id) {
          presenceChannel
            .track({ user_id: user.id, online_at: new Date().toISOString() })
            .catch(() => {});
        }
      }
    };

    if (user?.id) {
      sendHeartbeat();
      intervalId = window.setInterval(sendHeartbeat, 45000);
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      supabase.removeChannel(presenceChannel);
    };
  }, [user?.id]);

  const unreadNotificationsCount = notifications.filter((n) => !n.is_read).length;

  const isOwner = !authLoading && Boolean(user) && isOwnerAccount(profile, user?.email);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        user,
        profile,
        isOwner,
        authLoading,
        supabaseConnected,
        domains,
        providers,
        exams,
        orders,
        publications,
        notifications,
        unreadNotificationsCount,
        onlineUserIds,
        userAIHistoryText,
        refreshPublications,
        refreshNotifications,
        markNotifRead,
        markAllNotifsRead,
        appendAIContextSnippet,
        signUp,
        signIn,
        signOut,
        updateProfile,
        createOrGetDynamicDomain,
        addProvider,
        createOrder,
        incrementExamDownload,
        dynamicModalOpen,
        setDynamicModalOpen,
        paymentTarget,
        setPaymentTarget,
        becomeProviderDomain,
        setBecomeProviderDomain,
        lastOrderNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
