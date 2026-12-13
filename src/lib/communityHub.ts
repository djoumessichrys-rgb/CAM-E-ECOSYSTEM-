import { supabase } from './supabase';
import { safeStorage } from './safeStorage';
import type {
  AIMessage,
  Language,
  NotificationItem,
  PublicationItem,
  UserRole,
} from '../types';

const LOCAL_NOTIF_READS_PREFIX = 'cam_e_notif_reads_v2_';
const LOCAL_AI_MATCHED_KEY = 'cam_e_ai_matched_pubs_v1';

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export async function compressImageFile(file: File, maxDim = 512, quality = 0.85): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image invalide / Invalid image'));
    };
    img.src = objectUrl;
  });
}

export async function uploadUserAvatar(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Veuillez choisir une image (JPG, PNG, WebP).' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: 'Image trop volumineuse (max 10 Mo avant compression).' };
  }

  try {
    const compressed = await compressImageFile(file, 512, 0.86);
    const filePath = `${userId}/avatar-${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('profile-avatars')
      .upload(filePath, compressed, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      });

    if (uploadError) return { error: uploadError.message };

    const { data: pub } = supabase.storage.from('profile-avatars').getPublicUrl(filePath);
    const publicUrl = pub.publicUrl;

    const { error: profError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
      .eq('id', userId);

    if (profError) return { error: profError.message };
    return { url: publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement image' };
  }
}

export async function removeUserAvatar(userId: string): Promise<{ error?: string }> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: null, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur suppression photo' };
  }
}

export interface RankedPublication {
  publication: PublicationItem;
  score: number;
  matchedTerms: string[];
  aiRecommended: boolean;
}

export function rankPersonalizedPublications(params: {
  publications: PublicationItem[];
  aiHistoryText: string;
  userRole?: UserRole | null;
  domainSlug?: string | null;
}): RankedPublication[] {
  const { publications, aiHistoryText, userRole, domainSlug } = params;
  const normalizedHistory = norm(aiHistoryText);

  return publications
    .filter((p) => p.status === 'published' && Boolean(p.authorized_by))
    .map((pub) => {
      let score = pub.is_featured ? 12 : 4;
      const matchedTerms: string[] = [];

      if (domainSlug && (pub.domain_slug === domainSlug || pub.domain_slug === 'all')) {
        score += pub.domain_slug === domainSlug ? 25 : 6;
      }

      if (userRole && pub.target_roles?.includes(userRole)) {
        score += 14;
      }

      if (normalizedHistory.length > 2) {
        const kwList = [...(pub.keywords || []), pub.title_fr, pub.title_en];
        for (const rawKw of kwList) {
          const kw = norm(rawKw).trim();
          if (kw.length >= 3 && normalizedHistory.includes(kw)) {
            score += 22;
            if (!matchedTerms.includes(rawKw) && rawKw.length <= 24) {
              matchedTerms.push(rawKw);
            }
          }
        }
      }

      return {
        publication: pub,
        score,
        matchedTerms: matchedTerms.slice(0, 3),
        aiRecommended: matchedTerms.length > 0,
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.publication.created_at).getTime() - new Date(a.publication.created_at).getTime();
    });
}

function getMatchedPubsSet(): Set<string> {
  try {
    const raw = safeStorage.getItem(LOCAL_AI_MATCHED_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function rememberMatchedPub(pubId: string) {
  const set = getMatchedPubsSet();
  set.add(pubId);
  safeStorage.setItem(LOCAL_AI_MATCHED_KEY, JSON.stringify(Array.from(set).slice(-60)));
}

export async function triggerAIMatchedOpportunityNotification(params: {
  userId?: string | null;
  domainSlug: string;
  userPrompt: string;
  aiReply: string;
  publications: PublicationItem[];
  onCreated?: () => void;
}): Promise<PublicationItem | null> {
  const { userId, domainSlug, userPrompt, aiReply, publications, onCreated } = params;
  const combined = norm(`${userPrompt} ${aiReply.slice(0, 500)}`);
  const alreadyNotified = getMatchedPubsSet();

  let best: { pub: PublicationItem; hits: number; terms: string[] } | null = null;
  for (const pub of publications) {
    if (pub.status !== 'published' || !pub.authorized_by) continue;
    if (alreadyNotified.has(pub.id)) continue;

    let hits = 0;
    const terms: string[] = [];
    for (const kw of pub.keywords || []) {
      const clean = norm(kw).trim();
      if (clean.length >= 3 && combined.includes(clean)) {
        hits += pub.domain_slug === domainSlug ? 2 : 1;
        terms.push(kw);
      }
    }
    if (hits >= 2 && (!best || hits > best.hits)) {
      best = { pub, hits, terms: terms.slice(0, 3) };
    }
  }

  if (!best) return null;
  rememberMatchedPub(best.pub.id);

  if (userId) {
    try {
      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'ai_match',
        title_fr: `🎯 Recommandé selon votre discussion IA : ${best.pub.title_fr}`,
        title_en: `🎯 Recommended from your AI chat: ${best.pub.title_en}`,
        body_fr: `${best.pub.summary_fr}${
          best.pub.deadline ? ` (Échéance : ${best.pub.deadline})` : ''
        }`,
        body_en: `${best.pub.summary_en}${
          best.pub.deadline ? ` (Deadline: ${best.pub.deadline})` : ''
        }`,
        link: `/actualites?id=${best.pub.id}`,
        domain_slug: best.pub.domain_slug,
        publication_id: best.pub.id,
        is_read: false,
        created_by_owner: false,
      });
      onCreated?.();
    } catch {
      // non-blocking
    }
  }

  return best.pub;
}

export function getLocalReadNotificationIds(userId?: string | null): Set<string> {
  try {
    const key = `${LOCAL_NOTIF_READS_PREFIX}${userId || 'guest'}`;
    const raw = safeStorage.getItem(key);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function addLocalReadNotificationIds(ids: string[], userId?: string | null) {
  const key = `${LOCAL_NOTIF_READS_PREFIX}${userId || 'guest'}`;
  const set = getLocalReadNotificationIds(userId);
  for (const id of ids) set.add(id);
  safeStorage.setItem(key, JSON.stringify(Array.from(set).slice(-200)));
}

export async function fetchUserNotifications(userId?: string | null): Promise<NotificationItem[]> {
  const localReads = getLocalReadNotificationIds(userId);
  try {
    const query = userId
      ? supabase
          .from('notifications')
          .select('*')
          .or(`user_id.is.null,user_id.eq.${userId}`)
          .order('created_at', { ascending: false })
          .limit(50)
      : supabase
          .from('notifications')
          .select('*')
          .is('user_id', null)
          .order('created_at', { ascending: false })
          .limit(25);

    const [notifRes, readsRes] = await Promise.all([
      query,
      userId
        ? supabase.from('notification_reads').select('notification_id').eq('user_id', userId)
        : Promise.resolve({ data: [] as Array<{ notification_id: string }> }),
    ]);

    const remoteReads = new Set(
      ((readsRes.data as Array<{ notification_id: string }>) || []).map((r) => r.notification_id)
    );

    const rows = (notifRes.data as NotificationItem[]) || [];
    return rows.map((n) => ({
      ...n,
      is_read:
        Boolean(n.is_read) || remoteReads.has(n.id) || localReads.has(n.id),
    }));
  } catch {
    return [];
  }
}

export async function markNotificationRead(
  notif: NotificationItem,
  userId?: string | null
): Promise<void> {
  addLocalReadNotificationIds([notif.id], userId);
  if (!userId) return;
  try {
    if (notif.user_id === userId) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id);
    } else {
      await supabase
        .from('notification_reads')
        .upsert({ notification_id: notif.id, user_id: userId }, { onConflict: 'notification_id,user_id' });
    }
  } catch {
    // local read state already saved
  }
}

export async function markAllNotificationsRead(
  notifs: NotificationItem[],
  userId?: string | null
): Promise<void> {
  const unread = notifs.filter((n) => !n.is_read);
  if (unread.length === 0) return;
  addLocalReadNotificationIds(unread.map((n) => n.id), userId);
  if (!userId) return;
  try {
    const personalIds = unread.filter((n) => n.user_id === userId).map((n) => n.id);
    const broadcastIds = unread.filter((n) => !n.user_id).map((n) => n.id);
    if (personalIds.length > 0) {
      await supabase.from('notifications').update({ is_read: true }).in('id', personalIds);
    }
    if (broadcastIds.length > 0) {
      await supabase.from('notification_reads').upsert(
        broadcastIds.map((notification_id) => ({ notification_id, user_id: userId })),
        { onConflict: 'notification_id,user_id' }
      );
    }
  } catch {
    // ignore
  }
}

export function getCategoryMeta(cat: string, lang: Language) {
  const map: Record<
    string,
    { labelFr: string; labelEn: string; emoji: string; badgeClass: string }
  > = {
    concours: {
      labelFr: 'Concours',
      labelEn: 'Exam / Concours',
      emoji: '🎓',
      badgeClass: 'bg-emerald-100 text-[#005C46] border-emerald-200',
    },
    bourse: {
      labelFr: 'Bourse',
      labelEn: 'Scholarship',
      emoji: '🌍',
      badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
    },
    opportunite: {
      labelFr: 'Opportunité',
      labelEn: 'Opportunity',
      emoji: '🚀',
      badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    },
    actualite: {
      labelFr: 'Actualité CM',
      labelEn: 'Cameroon News',
      emoji: '📰',
      badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
    },
    publicite: {
      labelFr: 'Publicité Officielle',
      labelEn: 'Official Publicity',
      emoji: '📣',
      badgeClass: 'bg-rose-100 text-[#CE1126] border-rose-200',
    },
  };
  const item = map[cat] || map.actualite;
  return {
    ...item,
    label: lang === 'fr' ? item.labelFr : item.labelEn,
  };
}

export function buildUserAIHistoryText(messages: AIMessage[]): string {
  return messages
    .slice(0, 60)
    .map((m) => `${m.domain_slug || ''} ${m.content.slice(0, 300)}`)
    .join(' ');
}
