import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCheck,
  CreditCard,
  MapPin,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { formatFCFA, supabase } from '../lib/supabase';
import { safeStorage } from '../lib/safeStorage';
import { ProviderAvatar } from '../components/ProviderAvatar';
import type { ChatMessage, Language, ProviderItem } from '../types';

interface LocalConversation {
  id: string;
  providerId: string;
  domainSlug: string;
  messages: ChatMessage[];
  lastMessage: string;
  lastMessageAt: string;
}

const LOCAL_CHATS_KEY = 'cam_e_chats_v1';

function readChats(): Record<string, LocalConversation> {
  try {
    const raw = safeStorage.getItem(LOCAL_CHATS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalConversation>) : {};
  } catch {
    return {};
  }
}

function saveChats(data: Record<string, LocalConversation>) {
  try {
    safeStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(data));
  } catch {
    // ignore quota
  }
}

function generateProviderAutoReply(provider: ProviderItem, userMsg: string, lang: Language): string {
  const q = userMsg.toLowerCase();
  const price = formatFCFA(provider.price_fcfa, lang);
  const unit = lang === 'fr' ? provider.price_unit_fr : provider.price_unit_en;

  if (q.includes('tarif') || q.includes('prix') || q.includes('combien') || q.includes('price') || q.includes('rate')) {
    return lang === 'fr'
      ? `Bonjour ! Merci pour votre message. Mon tarif de base est de **${price} / ${unit}** (${provider.city}${provider.neighborhood ? `, ${provider.neighborhood}` : ''}). Vous pouvez cliquer directement sur « Commander (MoMo/OM) » en haut pour réserver via MTN MoMo ou Orange Money !`
      : `Hello! Thank you for reaching out. My standard rate is **${price} / ${unit}** (${provider.city}). You can click "Order (MoMo/OM)" at the top anytime to book safely with MTN MoMo or Orange Money!`;
  }

  if (q.includes('disponible') || q.includes('available') || q.includes('semaine') || q.includes('demain')) {
    return lang === 'fr'
      ? `Oui, je suis disponible dès aujourd'hui et cette semaine à ${provider.city} (et à distance sur tout le Cameroun) ! Quel jour et quelle heure vous conviendraient le mieux ?`
      : `Yes, I'm available today and throughout this week in ${provider.city} (and remotely nationwide)! Which day and time work best for you?`;
  }

  if (q.includes('momo') || q.includes('orange') || q.includes('payer') || q.includes('commande') || q.includes('order')) {
    return lang === 'fr'
      ? `Parfait ! Cliquez sur le bouton vert « Commander (MoMo/OM) » juste en haut de cette conversation : vous recevrez instantanément votre reçu officiel CAM-E-ECOSYSTEM et je valide votre rendez-vous immédiatement.`
      : `Awesome! Tap the "Order (MoMo/OM)" button right at the top of this chat — you'll get an instant CAM-E-ECOSYSTEM receipt and I will confirm your slot immediately.`;
  }

  return lang === 'fr'
    ? `Merci pour votre message ! Je suis ${provider.name} (${provider.title_fr}, basé à ${provider.city}). J'ai bien noté votre besoin — dites-moi votre quartier ou vos détails pour que je vous confirme la prise en charge (tarif indicatif : ${price}).`
    : `Thanks for messaging! I'm ${provider.name} (${provider.title_en}, based in ${provider.city}). Please share your neighborhood or details so I can confirm everything right away (rate: ${price}).`;
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export const ChatPage: React.FC = () => {
  const { providerId } = useParams();
  const navigate = useNavigate();
  const {
    lang,
    user,
    profile,
    providers,
    domains,
    setPaymentTarget,
    lastOrderNotification,
  } = useApp();
  const t = getT(lang);

  const [chatsMap, setChatsMap] = useState<Record<string, LocalConversation>>(() => readChats());
  const [activeProviderId, setActiveProviderId] = useState<string | null>(providerId || null);
  const [searchConv, setSearchConv] = useState('');
  const [draft, setDraft] = useState('');
  const [typingProvider, setTypingProvider] = useState(false);
  const [supabaseConvIds, setSupabaseConvIds] = useState<Record<string, string>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Open provider passed via URL /chat/:providerId
  useEffect(() => {
    if (!providerId) return;
    setActiveProviderId(providerId);
    const prov = providers.find((p) => p.id === providerId);
    if (!prov) return;

    setChatsMap((prev) => {
      if (prev[providerId]) return prev;
      const welcome: ChatMessage = {
        id: `sys-${providerId}`,
        conversation_id: providerId,
        sender_type: 'provider',
        sender_name: prov.name,
        content:
          lang === 'fr'
            ? `Bonjour ! 👋 Je suis ${prov.name} (${prov.title_fr} à ${prov.city}). Comment puis-je vous aider aujourd'hui ?`
            : `Hello! 👋 I'm ${prov.name} (${prov.title_en} in ${prov.city}). How can I help you today?`,
        message_type: 'text',
        created_at: new Date().toISOString(),
      };
      const next: Record<string, LocalConversation> = {
        ...prev,
        [providerId]: {
          id: providerId,
          providerId,
          domainSlug: prov.domain_slug,
          messages: [welcome],
          lastMessage: welcome.content,
          lastMessageAt: welcome.created_at,
        },
      };
      saveChats(next);
      return next;
    });
  }, [lang, providerId, providers]);

  // Load persisted Supabase conversations when authenticated
  useEffect(() => {
    if (!user) return;
    let mounted = true;
    supabase
      .from('chat_conversations')
      .select('*, chat_messages(*)')
      .eq('user_id', user.id)
      .order('last_message_at', { ascending: false })
      .then(({ data, error }) => {
        if (!mounted || error || !data) return;
        const convMap: Record<string, string> = {};
        setChatsMap((prev) => {
          const next = { ...prev };
          for (const row of data as Array<{
            id: string;
            provider_id: string;
            domain_slug: string;
            last_message: string | null;
            last_message_at: string;
            chat_messages?: ChatMessage[];
          }>) {
            convMap[row.provider_id] = row.id;
            const sortedMsgs = [...(row.chat_messages || [])].sort(
              (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
            if (sortedMsgs.length > 0) {
              next[row.provider_id] = {
                id: row.id,
                providerId: row.provider_id,
                domainSlug: row.domain_slug,
                messages: sortedMsgs,
                lastMessage: row.last_message || sortedMsgs[sortedMsgs.length - 1].content,
                lastMessageAt: row.last_message_at,
              };
            }
          }
          saveChats(next);
          return next;
        });
        setSupabaseConvIds(convMap);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  // Push completed Mobile Money order receipt directly into chat!
  useEffect(() => {
    if (!lastOrderNotification || !lastOrderNotification.provider_id) return;
    const pid = lastOrderNotification.provider_id;
    const prov = providers.find((p) => p.id === pid);
    if (!prov) return;

    const receiptMsg: ChatMessage = {
      id: `order-msg-${lastOrderNotification.reference}`,
      conversation_id: pid,
      sender_type: 'system',
      sender_name: 'CAM-E Pay',
      content: `${t.chat.orderPaidCardTitle} • ${lastOrderNotification.reference}`,
      message_type: 'order',
      metadata: {
        reference: lastOrderNotification.reference,
        amount_fcfa: lastOrderNotification.amount_fcfa,
        payment_method: lastOrderNotification.payment_method,
        service_title: lastOrderNotification.service_title,
      },
      created_at: lastOrderNotification.created_at,
    };

    setChatsMap((prev) => {
      const existing = prev[pid];
      if (existing?.messages.some((m) => m.id === receiptMsg.id)) return prev;
      const msgs = existing ? [...existing.messages, receiptMsg] : [receiptMsg];
      const next: Record<string, LocalConversation> = {
        ...prev,
        [pid]: {
          id: existing?.id || pid,
          providerId: pid,
          domainSlug: prov.domain_slug,
          messages: msgs,
          lastMessage: receiptMsg.content,
          lastMessageAt: receiptMsg.created_at,
        },
      };
      saveChats(next);
      return next;
    });
  }, [lastOrderNotification, providers, t.chat.orderPaidCardTitle]);

  const activeProvider = useMemo(
    () => providers.find((p) => p.id === activeProviderId) || null,
    [activeProviderId, providers]
  );

  const activeConversation = activeProviderId ? chatsMap[activeProviderId] : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, typingProvider]);

  const conversationList = useMemo(() => {
    const q = searchConv.toLowerCase().trim();
    return Object.values(chatsMap)
      .map((conv) => ({
        conv,
        provider: providers.find((p) => p.id === conv.providerId),
      }))
      .filter((item): item is { conv: LocalConversation; provider: ProviderItem } => Boolean(item.provider))
      .filter((item) => {
        if (!q) return true;
        return `${item.provider.name} ${item.provider.city} ${item.conv.lastMessage}`
          .toLowerCase()
          .includes(q);
      })
      .sort(
        (a, b) =>
          new Date(b.conv.lastMessageAt).getTime() - new Date(a.conv.lastMessageAt).getTime()
      );
  }, [chatsMap, providers, searchConv]);

  const persistMessageToSupabase = async (
    prov: ProviderItem,
    msg: ChatMessage
  ): Promise<void> => {
    if (!user || !isUuid(prov.id)) return;
    try {
      let convUuid = supabaseConvIds[prov.id];
      if (!convUuid) {
        const { data: convRow } = await supabase
          .from('chat_conversations')
          .upsert(
            {
              user_id: user.id,
              provider_id: prov.id,
              domain_slug: prov.domain_slug,
              last_message: msg.content,
              last_message_at: msg.created_at,
            },
            { onConflict: 'user_id,provider_id' }
          )
          .select()
          .single();
        if (convRow) {
          convUuid = convRow.id;
          setSupabaseConvIds((prev) => ({ ...prev, [prov.id]: convRow.id }));
        }
      } else {
        await supabase
          .from('chat_conversations')
          .update({
            last_message: msg.content,
            last_message_at: msg.created_at,
          })
          .eq('id', convUuid);
      }

      if (convUuid) {
        await supabase.from('chat_messages').insert({
          conversation_id: convUuid,
          sender_type: msg.sender_type,
          sender_name: msg.sender_name,
          content: msg.content,
          message_type: msg.message_type,
          metadata: msg.metadata || {},
        });
      }
    } catch {
      // local state already saved
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (!text || !activeProvider) return;

    setDraft('');
    const pid = activeProvider.id;
    const now = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: `m-${Date.now()}`,
      conversation_id: pid,
      sender_type: 'user',
      sender_name: profile?.full_name || user?.email?.split('@')[0] || 'Moi',
      content: text,
      message_type: 'text',
      created_at: now,
    };

    setChatsMap((prev) => {
      const existing = prev[pid];
      const msgs = existing ? [...existing.messages, userMessage] : [userMessage];
      const next: Record<string, LocalConversation> = {
        ...prev,
        [pid]: {
          id: existing?.id || pid,
          providerId: pid,
          domainSlug: activeProvider.domain_slug,
          messages: msgs,
          lastMessage: text,
          lastMessageAt: now,
        },
      };
      saveChats(next);
      return next;
    });

    persistMessageToSupabase(activeProvider, userMessage);

    // Realistic provider response
    setTypingProvider(true);
    setTimeout(() => {
      const replyText = generateProviderAutoReply(activeProvider, text, lang);
      const replyTime = new Date().toISOString();
      const replyMsg: ChatMessage = {
        id: `r-${Date.now()}`,
        conversation_id: pid,
        sender_type: 'provider',
        sender_name: activeProvider.name,
        content: replyText,
        message_type: 'text',
        created_at: replyTime,
      };

      setChatsMap((prev) => {
        const existing = prev[pid];
        if (!existing) return prev;
        const next: Record<string, LocalConversation> = {
          ...prev,
          [pid]: {
            ...existing,
            messages: [...existing.messages, replyMsg],
            lastMessage: replyText,
            lastMessageAt: replyTime,
          },
        };
        saveChats(next);
        return next;
      });
      setTypingProvider(false);
      persistMessageToSupabase(activeProvider, replyMsg);
    }, 950);
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-7xl mx-auto px-0 sm:px-6 py-0 sm:py-6 pb-20 lg:pb-8">
      <div className="bg-white sm:rounded-3xl sm:border sm:border-slate-200 sm:shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-132px)] sm:h-[78vh] min-h-[540px]">
        {/* Left Sidebar: Conversations List */}
        <aside
          className={`lg:col-span-4 border-r border-slate-200 flex flex-col bg-white ${
            activeProvider ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="bg-[#007A5E] text-white px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display font-bold text-lg flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-[#FCD116]" />
                  {t.chat.title}
                </h1>
                <p className="text-xs text-emerald-100 mt-0.5">{t.chat.subtitle}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/15">
                {conversationList.length}
              </span>
            </div>

            <div className="mt-3 relative">
              <Search className="w-4 h-4 text-emerald-200 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchConv}
                onChange={(e) => setSearchConv(e.target.value)}
                placeholder={t.chat.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/15 placeholder:text-emerald-100/80 text-white text-xs outline-none focus:bg-white/20"
              />
            </div>
          </div>

          {!user && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 font-medium flex items-center justify-between gap-2">
              <span>{t.chat.loginTip}</span>
              <Link to="/auth" className="font-bold text-[#007A5E] underline shrink-0">
                {t.nav.login}
              </Link>
            </div>
          )}

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {conversationList.length === 0 ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#007A5E] flex items-center justify-center mx-auto">
                  <MessageCircle className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-800">{t.chat.noConversations}</p>
                  <p className="text-xs text-slate-500 mt-1">{t.chat.noConversationsDesc}</p>
                </div>

                {/* Quick Starter Providers */}
                <div className="pt-2 text-left space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {lang === 'fr' ? 'Démarrer un chat rapide :' : 'Quick start a chat:'}
                  </p>
                  {providers.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(`/chat/${p.id}`)}
                      className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <ProviderAvatar src={p.avatar_url} name={p.name} size="sm" online={p.is_online} />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-slate-900 truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.city} • {formatFCFA(p.price_fcfa, lang)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              conversationList.map(({ conv, provider }) => {
                const selected = provider.id === activeProviderId;
                const dom = domains.find((d) => d.slug === provider.domain_slug);
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => {
                      setActiveProviderId(provider.id);
                      navigate(`/chat/${provider.id}`);
                    }}
                    className={`w-full px-4 py-3.5 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                      selected ? 'bg-emerald-50/90 border-l-4 border-[#007A5E]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <ProviderAvatar
                      src={provider.avatar_url}
                      name={provider.name}
                      size="sm"
                      online={provider.is_online}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {provider.name}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5">{conv.lastMessage}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/80 text-[#005C46]">
                          {dom ? (lang === 'fr' ? dom.name_fr : dom.name_en) : provider.domain_slug}
                        </span>
                        <span className="text-[10px] text-slate-400">{provider.city}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: WhatsApp-style Active Conversation */}
        <section
          className={`lg:col-span-8 flex flex-col ${
            !activeProvider ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeProvider ? (
            <div className="flex-1 chat-wallpaper flex items-center justify-center p-8 text-center">
              <div className="max-w-sm bg-white/95 backdrop-blur-md rounded-3xl p-7 shadow-lg border border-emerald-900/10 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#007A5E] text-[#FCD116] flex items-center justify-center mx-auto">
                  <MessageCircle className="w-7 h-7" />
                </div>
                <h2 className="font-display font-bold text-lg text-[#0F1A17]">{t.chat.title}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{t.chat.noConversationsDesc}</p>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#007A5E] text-white font-bold text-xs"
                >
                  <Sparkles className="w-4 h-4 text-[#FCD116]" />
                  {t.chat.browseDomains}
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* WhatsApp-Style Emerald Top Header */}
              <div className="bg-[#00664E] text-white px-4 py-3 flex items-center justify-between gap-2 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProviderId(null);
                      navigate('/chat');
                    }}
                    className="lg:hidden p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <ProviderAvatar
                    src={activeProvider.avatar_url}
                    name={activeProvider.name}
                    size="sm"
                    online={activeProvider.is_online}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-sm truncate">{activeProvider.name}</span>
                      {activeProvider.is_verified && (
                        <BadgeCheck className="w-4 h-4 text-[#FCD116] shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-100 flex items-center gap-2 truncate">
                      <span>{typingProvider ? t.chat.typing : t.chat.online}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" />
                        {activeProvider.city}
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline font-bold text-[#FCD116]">
                        {formatFCFA(activeProvider.price_fcfa, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Commander Mobile Money Button right inside Chat */}
                <button
                  type="button"
                  onClick={() => setPaymentTarget(activeProvider)}
                  className="shrink-0 px-3 sm:px-4 py-2 rounded-xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.chat.orderHeaderBtn}</span>
                  <span className="sm:hidden">MoMo / OM</span>
                </button>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto chat-wallpaper p-4 space-y-3">
                {(activeConversation?.messages || []).map((msg) => {
                  if (msg.message_type === 'order') {
                    const meta = msg.metadata || {};
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-sm w-full bg-white rounded-2xl border-2 border-[#007A5E] p-4 shadow-md text-xs space-y-1.5">
                          <div className="flex items-center gap-2 font-bold text-[#007A5E]">
                            <ShieldCheck className="w-4 h-4" />
                            <span>{t.chat.orderPaidCardTitle}</span>
                          </div>
                          <div className="font-mono font-bold text-slate-800">
                            {String(meta.reference || '')}
                          </div>
                          <div className="text-slate-600">{String(meta.service_title || '')}</div>
                          <div className="flex justify-between pt-1.5 border-t border-slate-100 font-bold">
                            <span>
                              {meta.payment_method === 'mtn_momo' ? 'MTN MoMo' : 'Orange Money'}
                            </span>
                            <span className="text-[#007A5E]">
                              {formatFCFA(Number(meta.amount_fcfa || 0), lang)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const isMine = msg.sender_type === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 shadow-xs text-sm ${
                          isMine
                            ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-xs'
                            : 'bg-white text-[#111B21] rounded-tl-xs'
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                          <span>{formatTime(msg.created_at)}</span>
                          {isMine && <CheckCheck className="w-3.5 h-3.5 text-sky-500" />}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {typingProvider && (
                  <div className="flex justify-start">
                    <div className="bg-white rounded-2xl rounded-tl-xs px-4 py-2.5 shadow-xs text-xs text-slate-500 flex items-center gap-2">
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#007A5E] animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#007A5E] animate-bounce [animation-delay:0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#007A5E] animate-bounce [animation-delay:0.3s]" />
                      </span>
                      {activeProvider.name} {t.chat.typing}
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Messages Strip */}
              <div className="px-3 py-2 bg-[#F0F2F5] border-t border-slate-200 flex gap-1.5 overflow-x-auto">
                {[t.chat.quickMsg1, t.chat.quickMsg2, t.chat.quickMsg3].map((qm) => (
                  <button
                    key={qm}
                    type="button"
                    onClick={() => handleSend(qm)}
                    className="shrink-0 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {qm}
                  </button>
                ))}
              </div>

              {/* WhatsApp-Style Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="p-3 bg-[#F0F2F5] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.chat.typeMessage}
                  className="flex-1 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-sm text-slate-900 outline-none focus:border-[#007A5E]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="w-11 h-11 rounded-full bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-40 text-white flex items-center justify-center shadow-md cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
