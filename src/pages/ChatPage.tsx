import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Check,
  CheckCheck,
  CreditCard,
  Eye,
  MapPin,
  MessageCircle,
  Mic,
  Radio,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Sticker,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { formatFCFA, getRoleMeta, supabase } from '../lib/supabase';
import { safeStorage } from '../lib/safeStorage';
import { logUserActivity } from '../lib/userDataStore';
import {
  fetchActiveStatuses,
  fetchCustomStickers,
  formatLastSeen,
  getOrCreateDirectConversation,
  groupStatusesByUser,
  isUserOnline,
  markDirectConversationRead,
  sendDirectChatMessage,
  uploadChatVoiceNote,
} from '../lib/socialHub';
import {
  formatAudioTime,
  getStickerPreviewText,
  type ChatStickerDef,
} from '../lib/chatStickersAndEmojis';
import {
  formatConversationTimestamp,
  groupConversationsByDeliveryDay,
  groupMessagesByDeliveryDay,
} from '../lib/chatDateGrouping';
import { ProviderAvatar } from '../components/ProviderAvatar';
import { UserAvatar } from '../components/UserAvatar';
import { UserProfileModal } from '../components/UserProfileModal';
import {
  CreateStickerModal,
  EmojiStickerPicker,
  StickerBubble,
  VoiceMessagePlayer,
  VoiceRecorderBar,
} from '../components/ChatMediaWidgets';
import {
  CreateStatusModal,
  StatusStrip,
  StatusViewerModal,
} from '../components/StatusBarAndModals';
import type {
  ChatMessage,
  CustomStickerPayload,
  DirectConversation,
  DirectMessage,
  Language,
  MemberDirectoryItem,
  ProviderItem,
  UserCustomStickerItem,
  UserStatusItem,
} from '../types';

const CHAT_STORAGE_KEY = 'cam_e_chats_v1';

interface LocalConversation {
  id: string;
  providerId: string;
  domainSlug: string;
  messages: ChatMessage[];
  lastMessage: string;
  lastMessageAt: string;
}

function readChats(): Record<string, LocalConversation> {
  try {
    const raw = safeStorage.getItem(CHAT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalConversation>) : {};
  } catch {
    return {};
  }
}

function saveChats(map: Record<string, LocalConversation>) {
  try {
    safeStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function generateProviderAutoReply(provider: ProviderItem, userMsg: string, lang: Language): string {
  const q = userMsg.toLowerCase();
  const price = formatFCFA(provider.price_fcfa, lang);
  const unit = lang === 'fr' ? provider.price_unit_fr : provider.price_unit_en;

  if (q.includes('prix') || q.includes('tarif') || q.includes('combien') || q.includes('price') || q.includes('cost')) {
    return lang === 'fr'
      ? `Bonjour ! Mon tarif de base est de ${price} / ${unit}. Le paiement peut se faire directement via MTN MoMo ou Orange Money avec le bouton « Commander » en haut de ce chat. Souhaitez-vous réserver un créneau ?`
      : `Hello! My base rate is ${price} / ${unit}. You can pay securely via MTN MoMo or Orange Money using the "Order" button at the top of this chat. Would you like to book a slot?`;
  }

  if (q.includes('disponible') || q.includes('available') || q.includes('semaine') || q.includes('demain')) {
    return lang === 'fr'
      ? `Oui, je suis disponible dès aujourd'hui et cette semaine à ${provider.city} (et à distance sur tout le Cameroun) ! Quel jour et quelle heure vous conviendraient le mieux ?`
      : `Yes, I'm available today and throughout this week in ${provider.city} (and remotely nationwide)! Which day and time work best for you?`;
  }

  if (q.includes('momo') || q.includes('orange') || q.includes('payer') || q.includes('commande') || q.includes('order')) {
    return lang === 'fr'
      ? `Parfait ! Cliquez sur le bouton jaune « Commander (MoMo/OM) » juste en haut de cette conversation : vous recevrez instantanément votre reçu officiel CAM-E-ECOSYSTEM et je valide votre rendez-vous immédiatement.`
      : `Awesome! Tap the yellow "Order (MoMo/OM)" button right at the top of this chat — you'll get an instant CAM-E-ECOSYSTEM receipt and I will confirm your slot immediately.`;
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
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    lang,
    user,
    profile,
    providers,
    domains,
    onlineUserIds,
    setPaymentTarget,
    lastOrderNotification,
  } = useApp();
  const t = getT(lang);

  // Default to 'members' unless a providerId URL param is opened
  const [chatTab, setChatTab] = useState<'members' | 'providers'>(
    providerId ? 'providers' : 'members'
  );

  // --- Provider Chat State ---
  const [chatsMap, setChatsMap] = useState<Record<string, LocalConversation>>(() => readChats());
  const [activeProviderId, setActiveProviderId] = useState<string | null>(providerId || null);
  const [searchConv, setSearchConv] = useState('');
  const [draft, setDraft] = useState('');
  const [typingProvider, setTypingProvider] = useState(false);
  const [supabaseConvIds, setSupabaseConvIds] = useState<Record<string, string>>({});

  // --- Direct User-to-User Chat State ---
  const [members, setMembers] = useState<MemberDirectoryItem[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [directConvs, setDirectConvs] = useState<DirectConversation[]>([]);
  const [unreadByConv, setUnreadByConv] = useState<Record<string, number>>({});
  const [activeMember, setActiveMember] = useState<MemberDirectoryItem | null>(null);
  const [activeDirectConvId, setActiveDirectConvId] = useState<string | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [directMessagesLoading, setDirectMessagesLoading] = useState(false);
  const [directDraft, setDirectDraft] = useState('');
  const [sendingDirect, setSendingDirect] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);

  // --- Profile Picture / Public Card Viewer Modal ---
  const [inspectMember, setInspectMember] = useState<MemberDirectoryItem | null>(null);

  // --- WhatsApp-Style 24h Statuses State ---
  const [statuses, setStatuses] = useState<UserStatusItem[]>([]);
  const [viewedStatusIds, setViewedStatusIds] = useState<Set<string>>(() => new Set());
  const [createStatusOpen, setCreateStatusOpen] = useState(false);
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);

  // --- Voice Discussion + Emoji & Unlimited Sticker State ---
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emojis' | 'stickers'>('emojis');
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [customStickers, setCustomStickers] = useState<UserCustomStickerItem[]>([]);
  const [createStickerOpen, setCreateStickerOpen] = useState(false);

  // --- Chat Classification by Day of Delivery ---
  const [selectedDirectDay, setSelectedDirectDay] = useState<string>('all');
  const [selectedProviderDay, setSelectedProviderDay] = useState<string>('all');

  const directInputRef = useRef<HTMLInputElement>(null);
  const providerInputRef = useRef<HTMLInputElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeDirectConvRef = useRef<string | null>(null);
  activeDirectConvRef.current = activeDirectConvId;

  // Reset picker, voice recorder & day filter cleanly when switching active chats
  useEffect(() => {
    setPickerOpen(false);
    setRecordingVoice(false);
    setSelectedDirectDay('all');
    setSelectedProviderDay('all');
  }, [activeMember?.id, activeProviderId]);

  const togglePicker = (targetTab: 'emojis' | 'stickers') => {
    setRecordingVoice(false);
    if (pickerOpen && pickerTab === targetTab) {
      setPickerOpen(false);
    } else {
      setPickerTab(targetTab);
      setPickerOpen(true);
    }
  };

  // Tick every 30s so "last seen Xm ago" & online fallback stay fresh
  const [, setNowTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setNowTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Load safe member directory + user's existing direct conversations + unread counts
  const loadMembersAndDirectConvs = useCallback(async () => {
    setMembersLoading(true);
    try {
      const { data: dirData } = await supabase.rpc('list_member_directory');
      if (Array.isArray(dirData)) {
        const filtered = (dirData as MemberDirectoryItem[]).filter((m) => m.id !== user?.id);
        setMembers(filtered);
        setActiveMember((prev) => {
          if (!prev) return prev;
          const updated = filtered.find((m) => m.id === prev.id);
          return updated || prev;
        });
      }

      if (user) {
        const { data: convData } = await supabase
          .from('direct_conversations')
          .select('*')
          .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`)
          .order('last_message_at', { ascending: false });

        if (Array.isArray(convData)) {
          const convs = convData as DirectConversation[];
          setDirectConvs(convs);

          if (convs.length > 0) {
            const convIds = convs.map((c) => c.id);
            const { data: unreadRows } = await supabase
              .from('direct_messages')
              .select('conversation_id')
              .in('conversation_id', convIds)
              .neq('sender_id', user.id)
              .is('read_at', null);

            if (Array.isArray(unreadRows)) {
              const counts: Record<string, number> = {};
              for (const row of unreadRows as Array<{ conversation_id: string }>) {
                counts[row.conversation_id] = (counts[row.conversation_id] || 0) + 1;
              }
              setUnreadByConv(counts);
            }
          }
        }
      }
    } catch {
      // ignore offline
    } finally {
      setMembersLoading(false);
    }
  }, [user]);

  const loadStatuses = useCallback(async () => {
    const res = await fetchActiveStatuses(user?.id ?? null);
    setStatuses(res.statuses);
    setViewedStatusIds(res.viewedIds);
  }, [user?.id]);

  const loadCustomStickers = useCallback(async () => {
    const rows = await fetchCustomStickers();
    setCustomStickers(rows);
  }, []);

  useEffect(() => {
    loadMembersAndDirectConvs();
    loadStatuses();
    loadCustomStickers();
  }, [loadCustomStickers, loadMembersAndDirectConvs, loadStatuses]);

  // Periodically refresh member directory every 60s so offline "last seen" stays fresh
  useEffect(() => {
    const id = window.setInterval(() => {
      supabase.rpc('list_member_directory').then(({ data }) => {
        if (Array.isArray(data)) {
          const filtered = (data as MemberDirectoryItem[]).filter((m) => m.id !== user?.id);
          setMembers(filtered);
          setActiveMember((prev) =>
            prev ? filtered.find((m) => m.id === prev.id) || prev : null
          );
        }
      });
    }, 60000);
    return () => window.clearInterval(id);
  }, [user?.id]);

  // Realtime subscription for WhatsApp-style Statuses & Community Custom Stickers
  useEffect(() => {
    const ch = supabase
      .channel(`user-statuses-${user?.id || 'guest'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_statuses' },
        () => {
          loadStatuses();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_custom_stickers' },
        () => {
          loadCustomStickers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadCustomStickers, loadStatuses, user?.id]);

  // Open or create a direct conversation with a selected member (via atomic RPC)
  const openDirectChat = useCallback(
    async (member: MemberDirectoryItem) => {
      setActiveMember(member);
      setActiveProviderId(null);
      setChatTab('members');
      setDirectError(null);

      if (!user) {
        setActiveDirectConvId(null);
        setDirectMessages([]);
        return;
      }

      setDirectMessagesLoading(true);
      try {
        const [uA, uB] = user.id < member.id ? [user.id, member.id] : [member.id, user.id];
        const existing = directConvs.find((c) => c.participant_a === uA && c.participant_b === uB);
        let convId = existing?.id || null;

        if (!convId) {
          const { data: created, error } = await getOrCreateDirectConversation(member.id);
          if (error || !created) {
            setDirectError(
              error ||
                (lang === 'fr'
                  ? "Impossible d'ouvrir cette conversation pour le moment."
                  : 'Unable to open this conversation right now.')
            );
            setActiveDirectConvId(null);
            setDirectMessages([]);
            return;
          }
          convId = created.id;
          setDirectConvs((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
        }

        setActiveDirectConvId(convId);

        const { data: msgs, error: msgsErr } = await supabase
          .from('direct_messages')
          .select('*')
          .eq('conversation_id', convId)
          .order('created_at', { ascending: true })
          .limit(150);

        if (msgsErr) {
          setDirectError(msgsErr.message);
          setDirectMessages([]);
        } else {
          setDirectMessages((msgs as DirectMessage[]) || []);
        }

        // Mark incoming messages in this conversation as read
        setUnreadByConv((prev) => {
          if (!prev[convId!]) return prev;
          const next = { ...prev };
          delete next[convId!];
          return next;
        });
        markDirectConversationRead(convId);
      } finally {
        setDirectMessagesLoading(false);
      }
    },
    [directConvs, lang, user]
  );

  // Auto-open member when navigated via /chat?member=<id> (e.g. from notification!)
  useEffect(() => {
    const memberParam = searchParams.get('member');
    if (!memberParam || members.length === 0) return;
    const found = members.find((m) => m.id === memberParam);
    if (found) {
      openDirectChat(found);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('member');
      setSearchParams(nextParams, { replace: true });
    }
  }, [members, openDirectChat, searchParams, setSearchParams]);

  // Global Realtime subscription for Direct Messages (INSERT + UPDATE read receipts) & Conversations
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`user-direct-hub-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
        },
        (payload) => {
          const newMsg = payload.new as DirectMessage;
          const openConvId = activeDirectConvRef.current;

          if (openConvId && newMsg.conversation_id === openConvId) {
            setDirectMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              // Replace matching optimistic bubble if same sender/content
              const optIdx = prev.findIndex(
                (m) =>
                  m._sending &&
                  m.sender_id === newMsg.sender_id &&
                  m.content === newMsg.content
              );
              if (optIdx >= 0) {
                const clone = [...prev];
                clone[optIdx] = newMsg;
                return clone;
              }
              return [...prev, newMsg];
            });

            if (newMsg.sender_id !== user.id) {
              markDirectConversationRead(openConvId);
            }
          } else if (newMsg.sender_id !== user.id) {
            // Increment unread counter for this conversation
            setUnreadByConv((prev) => ({
              ...prev,
              [newMsg.conversation_id]: (prev[newMsg.conversation_id] || 0) + 1,
            }));
          }

          // Keep conversation list preview & sorting updated live
          setDirectConvs((prev) => {
            const existing = prev.find((c) => c.id === newMsg.conversation_id);
            if (!existing) {
              loadMembersAndDirectConvs();
              return prev;
            }
            return [
              {
                ...existing,
                last_message: newMsg.content,
                last_message_at: newMsg.created_at,
              },
              ...prev.filter((c) => c.id !== newMsg.conversation_id),
            ];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'direct_messages',
        },
        (payload) => {
          const updatedMsg = payload.new as DirectMessage;
          if (
            activeDirectConvRef.current &&
            updatedMsg.conversation_id === activeDirectConvRef.current
          ) {
            setDirectMessages((prev) =>
              prev.map((m) => (m.id === updatedMsg.id ? { ...m, read_at: updatedMsg.read_at } : m))
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_conversations',
        },
        (payload) => {
          const conv = payload.new as DirectConversation;
          if (conv.participant_a === user.id || conv.participant_b === user.id) {
            setDirectConvs((prev) =>
              prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadMembersAndDirectConvs, user]);

  // Send Direct User-to-User Message (with instant Optimistic UI + Retry on failure)
  const handleSendDirect = async (retryText?: string, replaceFailedId?: string) => {
    const text = (retryText ?? directDraft).trim();
    if (!text || !user || !activeMember || sendingDirect) return;

    setDirectError(null);
    setSelectedDirectDay('all');
    if (!retryText) setDirectDraft('');
    setSendingDirect(true);

    const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg: DirectMessage = {
      id: tempId,
      conversation_id: activeDirectConvId || 'pending',
      sender_id: user.id,
      sender_name: senderName,
      content: text,
      created_at: new Date().toISOString(),
      _sending: true,
    };

    // Show immediately on the user's chat board!
    setDirectMessages((prev) => [
      ...prev.filter((m) => m.id !== replaceFailedId),
      optimisticMsg,
    ]);

    try {
      const result = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: activeMember.id,
        content: text,
        existingConversationId: activeDirectConvId,
      });

      if (result.error || !result.message) {
        setDirectError(
          result.error ||
            (lang === 'fr'
              ? "Échec de l'envoi du message. Vérifiez votre connexion puis réessayez."
              : 'Failed to send message. Please check your connection and try again.')
        );
        setDirectMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, _sending: false, _failed: true } : m))
        );
        return;
      }

      const savedMsg = result.message;
      const confirmedConvId = savedMsg.conversation_id;

      if (!activeDirectConvId || activeDirectConvId !== confirmedConvId) {
        setActiveDirectConvId(confirmedConvId);
      }

      // Swap optimistic bubble for confirmed DB row cleanly
      setDirectMessages((prev) => {
        const alreadyHasReal = prev.some((m) => m.id === savedMsg.id);
        if (alreadyHasReal) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? savedMsg : m));
      });

      setDirectConvs((prev) => {
        const exists = prev.find((c) => c.id === confirmedConvId);
        if (exists) {
          return [
            { ...exists, last_message: text, last_message_at: savedMsg.created_at },
            ...prev.filter((c) => c.id !== confirmedConvId),
          ];
        }
        if (result.conversation) {
          return [
            {
              ...result.conversation,
              last_message: text,
              last_message_at: savedMsg.created_at,
            },
            ...prev,
          ];
        }
        return prev;
      });

      logUserActivity({
        userId: user.id,
        userEmail: user.email ?? profile?.email ?? null,
        userName: senderName,
        eventType: 'user_chat',
        summary: `Message direct à ${activeMember.full_name}: "${text.slice(0, 100)}"`,
        metadata: { recipientId: activeMember.id, recipientName: activeMember.full_name },
      });
    } finally {
      setSendingDirect(false);
    }
  };

  // Send a rich Sticker in Direct Member Chat
  const handleSendDirectSticker = async (sticker: ChatStickerDef) => {
    if (!user || !activeMember || sendingDirect) return;
    setDirectError(null);
    setSelectedDirectDay('all');
    setSendingDirect(true);

    const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
    const previewText = getStickerPreviewText(sticker, lang);
    const tempId = `temp-stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg: DirectMessage = {
      id: tempId,
      conversation_id: activeDirectConvId || 'pending',
      sender_id: user.id,
      sender_name: senderName,
      content: previewText,
      message_type: 'sticker',
      sticker_id: sticker.id,
      created_at: new Date().toISOString(),
      _sending: true,
    };

    setDirectMessages((prev) => [...prev, optimisticMsg]);

    try {
      const result = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: activeMember.id,
        content: previewText,
        messageType: 'sticker',
        stickerId: sticker.id,
        existingConversationId: activeDirectConvId,
      });

      if (result.error || !result.message) {
        setDirectError(
          result.error ||
            (lang === 'fr' ? "Échec de l'envoi du sticker." : 'Failed to send sticker.')
        );
        setDirectMessages((prev) => prev.filter((m) => m.id !== tempId));
        return;
      }

      const savedMsg = result.message;
      const confirmedConvId = savedMsg.conversation_id;
      if (!activeDirectConvId || activeDirectConvId !== confirmedConvId) {
        setActiveDirectConvId(confirmedConvId);
      }

      setDirectMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? savedMsg : m));
      });

      setDirectConvs((prev) => {
        const exists = prev.find((c) => c.id === confirmedConvId);
        if (exists) {
          return [
            { ...exists, last_message: previewText, last_message_at: savedMsg.created_at },
            ...prev.filter((c) => c.id !== confirmedConvId),
          ];
        }
        if (result.conversation) {
          return [
            {
              ...result.conversation,
              last_message: previewText,
              last_message_at: savedMsg.created_at,
            },
            ...prev,
          ];
        }
        return prev;
      });
    } finally {
      setSendingDirect(false);
    }
  };

  // Send an Unlimited Custom Photo/GIF or Text+Emoji Sticker in Direct Member Chat
  const handleSendDirectCustomSticker = async (sticker: UserCustomStickerItem) => {
    if (!user || !activeMember || sendingDirect) return;
    setDirectError(null);
    setSelectedDirectDay('all');
    setSendingDirect(true);

    const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
    const payload: CustomStickerPayload = {
      kind: sticker.kind,
      image_url: sticker.image_url,
      emoji: sticker.emoji || '🔥',
      accent_emoji: sticker.accent_emoji || '✨',
      label: sticker.label,
      bg_style: sticker.bg_style,
    };
    const previewText =
      sticker.kind === 'image'
        ? `🖼️ Sticker${sticker.label ? ` • ${sticker.label}` : ''}`
        : `${sticker.emoji || '✨'} Sticker • ${sticker.label}`;
    const tempId = `temp-cstk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg: DirectMessage = {
      id: tempId,
      conversation_id: activeDirectConvId || 'pending',
      sender_id: user.id,
      sender_name: senderName,
      content: previewText,
      message_type: 'sticker',
      sticker_id: `custom:${sticker.id}`,
      sticker_payload: payload,
      created_at: new Date().toISOString(),
      _sending: true,
    };

    setDirectMessages((prev) => [...prev, optimisticMsg]);

    try {
      const result = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: activeMember.id,
        content: previewText,
        messageType: 'sticker',
        stickerId: `custom:${sticker.id}`,
        stickerPayload: payload,
        existingConversationId: activeDirectConvId,
      });

      if (result.error || !result.message) {
        setDirectError(
          result.error ||
            (lang === 'fr' ? "Échec de l'envoi du sticker." : 'Failed to send sticker.')
        );
        setDirectMessages((prev) => prev.filter((m) => m.id !== tempId));
        return;
      }

      const savedMsg = result.message;
      const confirmedConvId = savedMsg.conversation_id;
      if (!activeDirectConvId || activeDirectConvId !== confirmedConvId) {
        setActiveDirectConvId(confirmedConvId);
      }

      setDirectMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? savedMsg : m));
      });

      setDirectConvs((prev) => {
        const exists = prev.find((c) => c.id === confirmedConvId);
        if (exists) {
          return [
            { ...exists, last_message: previewText, last_message_at: savedMsg.created_at },
            ...prev.filter((c) => c.id !== confirmedConvId),
          ];
        }
        if (result.conversation) {
          return [
            {
              ...result.conversation,
              last_message: previewText,
              last_message_at: savedMsg.created_at,
            },
            ...prev,
          ];
        }
        return prev;
      });
    } finally {
      setSendingDirect(false);
    }
  };

  // Send a Voice Note in Direct Member Chat
  const handleSendDirectVoice = async (
    audioBlob: Blob,
    durationSec: number,
    mimeType: string
  ) => {
    if (!user || !activeMember) {
      setRecordingVoice(false);
      return;
    }

    setDirectError(null);
    setSelectedDirectDay('all');
    const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
    const previewText =
      lang === 'fr'
        ? `🎤 Message vocal (${formatAudioTime(durationSec)})`
        : `🎤 Voice message (${formatAudioTime(durationSec)})`;
    const localBlobUrl = URL.createObjectURL(audioBlob);
    const tempId = `temp-voice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const optimisticMsg: DirectMessage = {
      id: tempId,
      conversation_id: activeDirectConvId || 'pending',
      sender_id: user.id,
      sender_name: senderName,
      content: previewText,
      message_type: 'voice',
      media_url: localBlobUrl,
      audio_duration: durationSec,
      created_at: new Date().toISOString(),
      _sending: true,
    };

    setDirectMessages((prev) => [...prev, optimisticMsg]);
    setRecordingVoice(false);

    try {
      const uploaded = await uploadChatVoiceNote(user.id, audioBlob, mimeType);
      if (uploaded.error || !uploaded.url) {
        setDirectError(
          uploaded.error ||
            (lang === 'fr'
              ? "Échec du téléversement du message vocal."
              : 'Failed to upload voice message.')
        );
        setDirectMessages((prev) => prev.filter((m) => m.id !== tempId));
        URL.revokeObjectURL(localBlobUrl);
        return;
      }

      const result = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: activeMember.id,
        content: previewText,
        messageType: 'voice',
        mediaUrl: uploaded.url,
        audioDuration: durationSec,
        existingConversationId: activeDirectConvId,
      });

      URL.revokeObjectURL(localBlobUrl);

      if (result.error || !result.message) {
        setDirectError(
          result.error ||
            (lang === 'fr'
              ? "Échec de l'envoi du message vocal."
              : 'Failed to send voice message.')
        );
        setDirectMessages((prev) => prev.filter((m) => m.id !== tempId));
        return;
      }

      const savedMsg = result.message;
      const confirmedConvId = savedMsg.conversation_id;
      if (!activeDirectConvId || activeDirectConvId !== confirmedConvId) {
        setActiveDirectConvId(confirmedConvId);
      }

      setDirectMessages((prev) => {
        if (prev.some((m) => m.id === savedMsg.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? savedMsg : m));
      });

      setDirectConvs((prev) => {
        const exists = prev.find((c) => c.id === confirmedConvId);
        if (exists) {
          return [
            { ...exists, last_message: previewText, last_message_at: savedMsg.created_at },
            ...prev.filter((c) => c.id !== confirmedConvId),
          ];
        }
        if (result.conversation) {
          return [
            {
              ...result.conversation,
              last_message: previewText,
              last_message_at: savedMsg.created_at,
            },
            ...prev,
          ];
        }
        return prev;
      });

      logUserActivity({
        userId: user.id,
        userEmail: user.email ?? profile?.email ?? null,
        userName: senderName,
        eventType: 'user_chat',
        summary: `Message vocal (${formatAudioTime(durationSec)}) à ${activeMember.full_name}`,
        metadata: { recipientId: activeMember.id, durationSec },
      });
    } catch {
      URL.revokeObjectURL(localBlobUrl);
      setDirectMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDirectError(
        lang === 'fr'
          ? "Erreur lors de l'envoi du message vocal."
          : 'Error sending voice message.'
      );
    }
  };

  // Reply directly to another user's WhatsApp-style Status!
  const handleReplyToStatus = useCallback(
    async (status: UserStatusItem, replyText: string): Promise<boolean> => {
      if (!user) return false;
      const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
      const previewLabel =
        status.media_type === 'image'
          ? `📸 ${status.caption || (lang === 'fr' ? 'Statut photo' : 'Photo status')}`
          : `💬 ${status.caption.slice(0, 120)}`;

      const existingConv = directConvs.find(
        (c) =>
          (c.participant_a === user.id && c.participant_b === status.user_id) ||
          (c.participant_b === user.id && c.participant_a === status.user_id)
      );

      const res = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: status.user_id,
        content: replyText,
        existingConversationId: existingConv?.id ?? null,
        replyToStatusId: status.id,
        replyPreview: previewLabel,
      });

      if (res.error || !res.message) return false;

      if (res.conversation) {
        setDirectConvs((prev) => [
          {
            ...res.conversation!,
            last_message: replyText,
            last_message_at: res.message!.created_at,
          },
          ...prev.filter((c) => c.id !== res.conversation!.id),
        ]);
      }
      return true;
    },
    [directConvs, lang, profile?.full_name, user]
  );

  // Open provider passed via URL /chat/:providerId
  useEffect(() => {
    if (!providerId) return;
    setChatTab('providers');
    setActiveMember(null);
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

  // Load persisted Supabase provider conversations when authenticated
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

  // Push completed Mobile Money order receipt directly into provider chat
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
  }, [activeConversation?.messages.length, directMessages.length, typingProvider]);

  // Grouped 24h Statuses (enriched with freshest member/profile avatar URLs)
  const statusGroups = useMemo(() => {
    const avatarByUserId = new Map<string, string | null | undefined>();
    if (user?.id) avatarByUserId.set(user.id, profile?.avatar_url);
    for (const m of members) avatarByUserId.set(m.id, m.avatar_url);

    const enriched = statuses.map((s) => {
      const latestAvatar = avatarByUserId.get(s.user_id);
      return latestAvatar !== undefined ? { ...s, user_avatar_url: latestAvatar } : s;
    });
    return groupStatusesByUser(enriched, viewedStatusIds, user?.id ?? null);
  }, [members, profile?.avatar_url, statuses, viewedStatusIds, user?.id]);

  const statusGroupByUserId = useMemo(() => {
    const map = new Map<string, { index: number; hasUnviewed: boolean }>();
    statusGroups.forEach((g, idx) => {
      map.set(g.userId, { index: idx, hasUnviewed: g.hasUnviewed });
    });
    return map;
  }, [statusGroups]);

  const memberLastSeenMap = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    for (const m of members) map[m.id] = m.last_active_at;
    return map;
  }, [members]);

  const onlineMembersCount = useMemo(
    () =>
      members.filter((m) => isUserOnline(m.id, m.last_active_at, onlineUserIds)).length,
    [members, onlineUserIds]
  );

  const totalDirectUnread = useMemo(
    () => Object.values(unreadByConv).reduce((sum, n) => sum + n, 0),
    [unreadByConv]
  );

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

  // Sort members: conversations with recent messages first, then online members, then recently active
  const filteredMembers = useMemo(() => {
    const q = searchConv.toLowerCase().trim();
    const list = q
      ? members.filter((m) =>
          `${m.full_name} ${m.city} ${m.role} ${m.bio || ''}`.toLowerCase().includes(q)
        )
      : [...members];

    const convByOtherId = new Map<string, DirectConversation>();
    for (const c of directConvs) {
      const other = c.participant_a === user?.id ? c.participant_b : c.participant_a;
      convByOtherId.set(other, c);
    }

    return list.sort((a, b) => {
      const convA = convByOtherId.get(a.id);
      const convB = convByOtherId.get(b.id);
      if (convA && convB) {
        return (
          new Date(convB.last_message_at).getTime() - new Date(convA.last_message_at).getTime()
        );
      }
      if (convA) return -1;
      if (convB) return 1;
      const onlineA = isUserOnline(a.id, a.last_active_at, onlineUserIds) ? 1 : 0;
      const onlineB = isUserOnline(b.id, b.last_active_at, onlineUserIds) ? 1 : 0;
      if (onlineA !== onlineB) return onlineB - onlineA;
      return (
        new Date(b.last_active_at || 0).getTime() - new Date(a.last_active_at || 0).getTime()
      );
    });
  }, [directConvs, members, onlineUserIds, searchConv, user?.id]);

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
    setSelectedProviderDay('all');
    const pid = activeProvider.id;
    const now = new Date().toISOString();
    const senderName = profile?.full_name || user?.email?.split('@')[0] || 'Moi';
    const userMessage: ChatMessage = {
      id: `m-${Date.now()}`,
      conversation_id: pid,
      sender_type: 'user',
      sender_name: senderName,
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
    logUserActivity({
      userId: user?.id ?? null,
      userEmail: user?.email ?? profile?.email ?? null,
      userName: senderName,
      eventType: 'provider_chat',
      domainSlug: activeProvider.domain_slug,
      summary: `Message à ${activeProvider.name}: "${text.slice(0, 100)}"`,
      metadata: { providerId: activeProvider.id, providerName: activeProvider.name },
    });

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

  // Send Sticker in Provider Chat
  const handleSendProviderSticker = async (sticker: ChatStickerDef) => {
    if (!activeProvider) return;
    setSelectedProviderDay('all');
    const pid = activeProvider.id;
    const now = new Date().toISOString();
    const senderName = profile?.full_name || user?.email?.split('@')[0] || 'Moi';
    const preview = getStickerPreviewText(sticker, lang);
    const stickerMsg: ChatMessage = {
      id: `m-stk-${Date.now()}`,
      conversation_id: pid,
      sender_type: 'user',
      sender_name: senderName,
      content: preview,
      message_type: 'sticker',
      metadata: { sticker_id: sticker.id },
      created_at: now,
    };

    setChatsMap((prev) => {
      const existing = prev[pid];
      const msgs = existing ? [...existing.messages, stickerMsg] : [stickerMsg];
      const next: Record<string, LocalConversation> = {
        ...prev,
        [pid]: {
          id: existing?.id || pid,
          providerId: pid,
          domainSlug: activeProvider.domain_slug,
          messages: msgs,
          lastMessage: preview,
          lastMessageAt: now,
        },
      };
      saveChats(next);
      return next;
    });

    persistMessageToSupabase(activeProvider, stickerMsg);

    setTypingProvider(true);
    setTimeout(() => {
      const replyText =
        lang === 'fr'
          ? `Haha merci ${senderName} ! ${sticker.emoji} Comment puis-je vous aider aujourd'hui à ${activeProvider.city} ?`
          : `Haha thanks ${senderName}! ${sticker.emoji} How can I help you today in ${activeProvider.city}?`;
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
    }, 850);
  };

  // Send Unlimited Custom Sticker in Provider Chat
  const handleSendProviderCustomSticker = async (sticker: UserCustomStickerItem) => {
    if (!activeProvider) return;
    setSelectedProviderDay('all');
    const pid = activeProvider.id;
    const now = new Date().toISOString();
    const senderName = profile?.full_name || user?.email?.split('@')[0] || 'Moi';
    const payload: CustomStickerPayload = {
      kind: sticker.kind,
      image_url: sticker.image_url,
      emoji: sticker.emoji || '🔥',
      accent_emoji: sticker.accent_emoji || '✨',
      label: sticker.label,
      bg_style: sticker.bg_style,
    };
    const preview =
      sticker.kind === 'image'
        ? `🖼️ Sticker${sticker.label ? ` • ${sticker.label}` : ''}`
        : `${sticker.emoji || '✨'} Sticker • ${sticker.label}`;

    const stickerMsg: ChatMessage = {
      id: `m-cstk-${Date.now()}`,
      conversation_id: pid,
      sender_type: 'user',
      sender_name: senderName,
      content: preview,
      message_type: 'sticker',
      metadata: { sticker_id: `custom:${sticker.id}`, sticker_payload: payload },
      created_at: now,
    };

    setChatsMap((prev) => {
      const existing = prev[pid];
      const msgs = existing ? [...existing.messages, stickerMsg] : [stickerMsg];
      const next: Record<string, LocalConversation> = {
        ...prev,
        [pid]: {
          id: existing?.id || pid,
          providerId: pid,
          domainSlug: activeProvider.domain_slug,
          messages: msgs,
          lastMessage: preview,
          lastMessageAt: now,
        },
      };
      saveChats(next);
      return next;
    });

    persistMessageToSupabase(activeProvider, stickerMsg);
  };

  // Send Voice Note in Provider Chat
  const handleSendProviderVoice = async (
    audioBlob: Blob,
    durationSec: number,
    mimeType: string
  ) => {
    if (!activeProvider) {
      setRecordingVoice(false);
      return;
    }

    setSelectedProviderDay('all');
    const pid = activeProvider.id;
    const now = new Date().toISOString();
    const senderName = profile?.full_name || user?.email?.split('@')[0] || 'Moi';
    const preview =
      lang === 'fr'
        ? `🎤 Message vocal (${formatAudioTime(durationSec)})`
        : `🎤 Voice message (${formatAudioTime(durationSec)})`;

    let mediaUrl: string | null = null;
    if (user?.id) {
      const up = await uploadChatVoiceNote(user.id, audioBlob, mimeType);
      if (up.url) mediaUrl = up.url;
    }
    if (!mediaUrl) {
      mediaUrl = URL.createObjectURL(audioBlob);
    }

    const voiceMsg: ChatMessage = {
      id: `m-voice-${Date.now()}`,
      conversation_id: pid,
      sender_type: 'user',
      sender_name: senderName,
      content: preview,
      message_type: 'voice',
      metadata: { media_url: mediaUrl, audio_duration: durationSec },
      created_at: now,
    };

    setChatsMap((prev) => {
      const existing = prev[pid];
      const msgs = existing ? [...existing.messages, voiceMsg] : [voiceMsg];
      const next: Record<string, LocalConversation> = {
        ...prev,
        [pid]: {
          id: existing?.id || pid,
          providerId: pid,
          domainSlug: activeProvider.domain_slug,
          messages: msgs,
          lastMessage: preview,
          lastMessageAt: now,
        },
      };
      saveChats(next);
      return next;
    });

    setRecordingVoice(false);
    persistMessageToSupabase(activeProvider, voiceMsg);

    setTypingProvider(true);
    setTimeout(() => {
      const replyText =
        lang === 'fr'
          ? `J'ai bien reçu et écouté votre message vocal (${formatAudioTime(durationSec)}) ! 🎤 Je suis disponible à ${activeProvider.city} — précisez-moi votre créneau ou cliquez sur « Commander » pour réserver via MTN MoMo / Orange Money.`
          : `I received and listened to your voice note (${formatAudioTime(durationSec)})! 🎤 I'm available in ${activeProvider.city} — let me know your preferred time or tap "Order" to book via MTN MoMo / Orange Money.`;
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
    }, 1050);
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const hasActivePane = Boolean(activeProvider || activeMember);

  // Classify Sidebar Conversations by Day of Delivery
  const groupedProviderSidebar = useMemo(
    () => groupConversationsByDeliveryDay(conversationList, (item) => item.conv.lastMessageAt, lang),
    [conversationList, lang]
  );

  const groupedMemberSidebar = useMemo(() => {
    const convByOtherId = new Map<string, DirectConversation>();
    for (const c of directConvs) {
      const other = c.participant_a === user?.id ? c.participant_b : c.participant_a;
      convByOtherId.set(other, c);
    }
    return groupConversationsByDeliveryDay(
      filteredMembers,
      (m) => convByOtherId.get(m.id)?.last_message_at || null,
      lang
    );
  }, [directConvs, filteredMembers, lang, user?.id]);

  // Classify Direct Messages & Provider Messages by Day of Delivery
  const directMessageDayGroups = useMemo(
    () => groupMessagesByDeliveryDay(directMessages, lang),
    [directMessages, lang]
  );

  const visibleDirectDayGroups = useMemo(() => {
    if (selectedDirectDay === 'all') return directMessageDayGroups;
    const filtered = directMessageDayGroups.filter((g) => g.dayKey === selectedDirectDay);
    return filtered.length > 0 ? filtered : directMessageDayGroups;
  }, [directMessageDayGroups, selectedDirectDay]);

  const providerMessageDayGroups = useMemo(
    () => groupMessagesByDeliveryDay(activeConversation?.messages || [], lang),
    [activeConversation?.messages, lang]
  );

  const visibleProviderDayGroups = useMemo(() => {
    if (selectedProviderDay === 'all') return providerMessageDayGroups;
    const filtered = providerMessageDayGroups.filter((g) => g.dayKey === selectedProviderDay);
    return filtered.length > 0 ? filtered : providerMessageDayGroups;
  }, [providerMessageDayGroups, selectedProviderDay]);

  const activeMemberOnline = activeMember
    ? isUserOnline(activeMember.id, activeMember.last_active_at, onlineUserIds)
    : false;
  const activeMemberStatusInfo = activeMember
    ? statusGroupByUserId.get(activeMember.id)
    : undefined;

  return (
    <div className="w-full h-full flex-1 min-h-0 flex flex-col bg-white overflow-hidden">
      <div className="w-full h-full flex-1 min-h-0 bg-white overflow-hidden flex flex-col">
        {/* WhatsApp-Style 24h Status Strip (Cleanly Wrapped — Zero Horizontal Scroll) */}
        <div className={hasActivePane ? 'hidden lg:block shrink-0' : 'block shrink-0'}>
          <StatusStrip
            lang={lang}
            currentUserId={user?.id ?? null}
            currentUserName={profile?.full_name || user?.email?.split('@')[0] || null}
            currentUserAvatar={profile?.avatar_url}
            groups={statusGroups}
            onlineUserIds={onlineUserIds}
            memberLastSeenMap={memberLastSeenMap}
            onOpenCreate={() => setCreateStatusOpen(true)}
            onOpenViewer={(idx) => setViewerGroupIndex(idx)}
            onRequireAuth={() => navigate('/auth')}
            onExit={() => navigate('/')}
          />
        </div>

        {/* Main 2-Pane Chat Board */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Sidebar: Registered Members + Providers */}
          <aside
            className={`lg:col-span-4 border-r border-slate-200 flex flex-col min-h-0 bg-white ${
              hasActivePane ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="bg-white text-slate-900 px-4 py-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h1 className="font-display font-bold text-[15px] text-slate-900 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#007A5E] shrink-0" />
                    <span className="truncate">{t.chat.title}</span>
                  </h1>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 font-medium">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                    {onlineMembersCount}{' '}
                    {lang === 'fr'
                      ? onlineMembersCount > 1
                        ? 'membres en ligne'
                        : 'membre en ligne'
                      : onlineMembersCount === 1
                      ? 'member online'
                      : 'members online'}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 shrink-0">
                  {chatTab === 'providers' ? conversationList.length : members.length}
                </span>
              </div>

              {/* Clean Segmented Mode Switcher: Members vs Providers */}
              <div className="mt-2.5 grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setChatTab('members')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    chatTab === 'members'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-[#007A5E]" />
                  <span>{lang === 'fr' ? 'Membres' : 'Users'}</span>
                  <span className="text-[10px] text-slate-400">({members.length})</span>
                  {totalDirectUnread > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#CE1126] text-white text-[10px] font-bold">
                      {totalDirectUnread}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setChatTab('providers')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    chatTab === 'providers'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#007A5E]" />
                  <span>{lang === 'fr' ? 'Prestataires' : 'Providers'}</span>
                </button>
              </div>

              <div className="mt-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchConv}
                  onChange={(e) => setSearchConv(e.target.value)}
                  placeholder={
                    chatTab === 'providers'
                      ? t.chat.searchPlaceholder
                      : lang === 'fr'
                      ? 'Rechercher un membre (nom, ville)...'
                      : 'Search a member (name, city)...'
                  }
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F4F5F7] border border-transparent focus:bg-white focus:border-slate-300 placeholder:text-slate-400 text-slate-800 text-xs outline-none transition-colors"
                />
              </div>
            </div>

            {!user && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 font-medium flex items-center justify-between gap-2 shrink-0">
                <span>
                  {chatTab === 'members'
                    ? lang === 'fr'
                      ? 'Connectez-vous pour discuter en direct avec les membres.'
                      : 'Sign in to chat live with other members.'
                    : t.chat.loginTip}
                </span>
                <Link to="/auth" className="font-bold text-[#007A5E] underline shrink-0">
                  {t.nav.login}
                </Link>
              </div>
            )}

            {/* Sidebar List Content */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {chatTab === 'providers' ? (
                conversationList.length === 0 ? (
                  <div className="p-6 text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#007A5E] flex items-center justify-center mx-auto">
                      <MessageCircle className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-800">{t.chat.noConversations}</p>
                      <p className="text-xs text-slate-500 mt-1">{t.chat.noConversationsDesc}</p>
                    </div>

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
                  groupedProviderSidebar.map((group) => (
                    <div key={`prov-day-${group.dayKey}`}>
                      <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#F7F8FA]/95 backdrop-blur-xs border-y border-slate-100 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <CalendarDays className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{group.label}</span>
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-white text-slate-500 border border-slate-200 shrink-0">
                          {group.items.length}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {group.items.map(({ conv, provider }) => {
                          const selected = provider.id === activeProviderId && !activeMember;
                          const dom = domains.find((d) => d.slug === provider.domain_slug);
                          return (
                            <button
                              key={provider.id}
                              type="button"
                              onClick={() => {
                                setActiveMember(null);
                                setActiveProviderId(provider.id);
                                navigate(`/chat/${provider.id}`);
                              }}
                              className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-emerald-50/90 border-l-4 border-[#007A5E]'
                                  : 'hover:bg-slate-50'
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
                                  <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                    {formatConversationTimestamp(conv.lastMessageAt, lang)}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 truncate mt-0.5">
                                  {conv.lastMessage}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/80 text-[#005C46]">
                                    {dom
                                      ? lang === 'fr'
                                        ? dom.name_fr
                                        : dom.name_en
                                      : provider.domain_slug}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {provider.city}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )
              ) : membersLoading ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {lang === 'fr' ? 'Chargement des membres...' : 'Loading members...'}
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-6 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#007A5E] flex items-center justify-center mx-auto">
                    <Users className="w-7 h-7" />
                  </div>
                  <p className="font-bold text-sm text-slate-800">
                    {lang === 'fr' ? 'Aucun autre membre trouvé' : 'No other members found'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {lang === 'fr'
                      ? 'Invitez vos amis ou partenaires à créer un compte sur CAM-E-ECOSYSTEM pour discuter en temps réel !'
                      : 'Invite friends or partners to sign up on CAM-E-ECOSYSTEM to chat in real time!'}
                  </p>
                </div>
              ) : (
                groupedMemberSidebar.map((group) => (
                  <div key={`mem-day-${group.dayKey}`}>
                    <div className="sticky top-0 z-10 px-3.5 py-1.5 bg-[#F7F8FA]/95 backdrop-blur-xs border-y border-slate-100 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {group.dayKey === 'none' ? (
                          <Users className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : (
                          <CalendarDays className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{group.label}</span>
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-white text-slate-500 border border-slate-200 shrink-0">
                        {group.items.length}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {group.items.map((m) => {
                        const selected = activeMember?.id === m.id;
                        const existingConv = directConvs.find(
                          (c) =>
                            (c.participant_a === user?.id && c.participant_b === m.id) ||
                            (c.participant_b === user?.id && c.participant_a === m.id)
                        );
                        const unreadCount = existingConv ? unreadByConv[existingConv.id] || 0 : 0;
                        const roleMeta = getRoleMeta(m.role);
                        const online = isUserOnline(m.id, m.last_active_at, onlineUserIds);
                        const stInfo = statusGroupByUserId.get(m.id);

                        return (
                          <div
                            key={m.id}
                            onClick={() => openDirectChat(m)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openDirectChat(m);
                              }
                            }}
                            className={`w-full px-3.5 py-3 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                              selected
                                ? 'bg-emerald-50/90 border-l-4 border-[#007A5E]'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            {/* Clickable Avatar to inspect profile photo directly */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectMember(m);
                              }}
                              title={
                                lang === 'fr'
                                  ? `Voir la photo de profil de ${m.full_name}`
                                  : `View ${m.full_name}'s profile picture`
                              }
                              className="shrink-0 rounded-full hover:scale-105 transition-transform cursor-pointer"
                            >
                              <UserAvatar
                                src={m.avatar_url}
                                name={m.full_name}
                                size="md"
                                online={online}
                                showOfflineDot
                                statusRing={
                                  stInfo ? (stInfo.hasUnviewed ? 'unviewed' : 'viewed') : 'none'
                                }
                              />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm text-slate-900 truncate flex items-center gap-1">
                                  {m.full_name}
                                  {m.is_verified && (
                                    <BadgeCheck className="w-3.5 h-3.5 text-[#007A5E] shrink-0" />
                                  )}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {existingConv?.last_message_at && (
                                    <span className="text-[10px] font-semibold text-slate-400">
                                      {formatConversationTimestamp(
                                        existingConv.last_message_at,
                                        lang
                                      )}
                                    </span>
                                  )}
                                  {unreadCount > 0 && (
                                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#00A884] text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                                      {unreadCount}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className="text-xs text-slate-600 truncate mt-0.5">
                                {existingConv?.last_message ||
                                  (lang === 'fr'
                                    ? 'Cliquez pour démarrer une discussion'
                                    : 'Tap to start a chat')}
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    online
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      online ? 'bg-emerald-500' : 'bg-slate-400'
                                    }`}
                                  />
                                  {online
                                    ? lang === 'fr'
                                      ? 'En ligne'
                                      : 'Online'
                                    : lang === 'fr'
                                    ? 'Hors ligne'
                                    : 'Offline'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                                  {roleMeta.emoji}{' '}
                                  {lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}
                                </span>
                                <span className="text-[10px] text-slate-400">{m.city}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Right Pane: Active Provider OR Direct Member Conversation */}
          <section
            className={`lg:col-span-8 flex flex-col min-h-0 ${
              !hasActivePane ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {activeMember ? (
              <>
                {/* Clean Calm Interacting Board Header — Direct Member Chat */}
                <div className="bg-white text-slate-900 px-3 sm:px-5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveMember(null)}
                      className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200/90 hover:border-emerald-300 text-slate-700 hover:text-[#007A5E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      aria-label={lang === 'fr' ? 'Retour à la liste' : 'Back to chat list'}
                      title={lang === 'fr' ? 'Retour à la liste' : 'Back to chat list'}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    {/* Clickable Profile Avatar + Name to view full HD profile photo */}
                    <button
                      type="button"
                      onClick={() => setInspectMember(activeMember)}
                      className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                      title={
                        lang === 'fr'
                          ? 'Cliquez pour voir la photo de profil'
                          : 'Tap to view profile picture'
                      }
                    >
                      <UserAvatar
                        src={activeMember.avatar_url}
                        name={activeMember.full_name}
                        size="md"
                        online={activeMemberOnline}
                        showOfflineDot
                        className="ring-1 ring-slate-200 group-hover:scale-105 transition-transform"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[15px] text-slate-900 truncate group-hover:text-[#007A5E] transition-colors">
                            {activeMember.full_name}
                          </span>
                          {activeMember.is_verified && (
                            <BadgeCheck className="w-4 h-4 text-[#007A5E] shrink-0" />
                          )}
                        </div>
                        <div className="text-xs flex items-center gap-1.5 truncate">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              activeMemberOnline ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                activeMemberOnline ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            />
                            {formatLastSeen(
                              activeMember.last_active_at,
                              activeMemberOnline,
                              lang
                            )}
                          </span>
                          <span className="hidden sm:inline text-slate-300">•</span>
                          <span className="hidden sm:inline-flex items-center gap-0.5 text-slate-500">
                            <MapPin className="w-3 h-3" />
                            {activeMember.city}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Header Quick Actions: View Status (if active) + View Profile Picture */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeMemberStatusInfo && (
                      <button
                        type="button"
                        onClick={() => setViewerGroupIndex(activeMemberStatusInfo.index)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#005C46] border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title={lang === 'fr' ? 'Voir le statut (24h)' : 'View 24h status'}
                      >
                        <Radio className="w-3.5 h-3.5 text-[#007A5E]" />
                        <span className="hidden sm:inline">
                          {lang === 'fr' ? 'Statut' : 'Status'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInspectMember(activeMember)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      title={lang === 'fr' ? 'Voir la photo et le profil' : 'View photo & profile'}
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span className="hidden sm:inline">
                        {lang === 'fr' ? 'Profil' : 'Profile'}
                      </span>
                    </button>
                  </div>
                </div>

                {!user ? (
                  <div className="flex-1 chat-wallpaper flex items-center justify-center p-8 text-center">
                    <div className="max-w-sm bg-white rounded-3xl p-6 shadow-lg border border-slate-200 space-y-3">
                      <Users className="w-10 h-10 text-[#007A5E] mx-auto" />
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {lang === 'fr'
                          ? `Discutez avec ${activeMember.full_name}`
                          : `Chat with ${activeMember.full_name}`}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {lang === 'fr'
                          ? 'Connectez-vous ou créez votre compte CAM-E-ECOSYSTEM pour envoyer et conserver vos messages privés.'
                          : 'Sign in or create your CAM-E-ECOSYSTEM account to send and store private messages.'}
                      </p>
                      <Link
                        to="/auth"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007A5E] text-white font-bold text-xs"
                      >
                        {t.nav.login}
                      </Link>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Inline Error Banner if any delivery error occurs */}
                    {directError && (
                      <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-800 font-semibold flex items-center justify-between gap-2 shrink-0">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span className="truncate">{directError}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDirectError(null)}
                          className="text-rose-700 underline text-[11px] shrink-0 cursor-pointer"
                        >
                          OK
                        </button>
                      </div>
                    )}

                    {/* Day-of-Delivery Classification Bar (Wrapped — Zero Horizontal Scroll) */}
                    {!directMessagesLoading && directMessageDayGroups.length > 0 && (
                      <div className="px-3 sm:px-5 py-1.5 bg-[#FAFBFB] border-b border-slate-100 flex flex-wrap items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-0.5">
                          <CalendarDays className="w-3.5 h-3.5 text-[#007A5E]" />
                          {lang === 'fr' ? 'Jour :' : 'Day:'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedDirectDay('all')}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            selectedDirectDay === 'all'
                              ? 'bg-[#007A5E] text-white'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {lang === 'fr' ? 'Tous' : 'All'} ({directMessages.length})
                        </button>
                        {directMessageDayGroups.map((grp) => (
                          <button
                            key={`d-chip-${grp.dayKey}`}
                            type="button"
                            onClick={() => setSelectedDirectDay(grp.dayKey)}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                              selectedDirectDay === grp.dayKey
                                ? 'bg-[#007A5E] text-white'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {grp.shortLabel} ({grp.items.length})
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Direct Messages Feed — Calm Centered Interacting Board */}
                    <div className="flex-1 overflow-y-auto chat-wallpaper px-3 sm:px-6 py-4">
                      <div className="max-w-4xl mx-auto w-full space-y-5">
                      {directMessagesLoading ? (
                        <div className="flex justify-center pt-10">
                          <div className="bg-white px-4 py-2 rounded-full border border-slate-200 text-xs font-medium text-slate-500">
                            {lang === 'fr' ? 'Chargement des messages...' : 'Loading messages...'}
                          </div>
                        </div>
                      ) : directMessages.length === 0 ? (
                        <div className="flex justify-center pt-8">
                          <div className="bg-white px-6 py-5 rounded-2xl border border-slate-200/90 text-sm text-slate-600 text-center max-w-sm space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setInspectMember(activeMember)}
                              className="mx-auto block cursor-pointer"
                            >
                              <UserAvatar
                                src={activeMember.avatar_url}
                                name={activeMember.full_name}
                                size="lg"
                                online={activeMemberOnline}
                                showOfflineDot
                              />
                            </button>
                            <div className="font-bold text-slate-900 text-base">
                              {activeMember.full_name}
                            </div>
                            <p className="text-xs text-slate-500 leading-relaxed">
                              {lang === 'fr'
                                ? `Démarrez votre discussion directe avec ${activeMember.full_name}. Tous vos messages sont classés par jour de livraison.`
                                : `Start your direct conversation with ${activeMember.full_name}. Messages are organized by day of delivery.`}
                            </p>
                          </div>
                        </div>
                      ) : (
                        visibleDirectDayGroups.map((dayGroup) => (
                          <div key={`direct-grp-${dayGroup.dayKey}`} className="space-y-3.5">
                            {/* Calm Sticky Day-of-Delivery Divider Pill */}
                            <div className="sticky top-1 z-10 flex justify-center pointer-events-none">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-2xs text-[11px] font-semibold text-slate-600">
                                <CalendarDays className="w-3.5 h-3.5 text-[#007A5E]" />
                                <span>{dayGroup.label}</span>
                                <span className="text-[10px] font-medium text-slate-400">
                                  • {dayGroup.items.length}{' '}
                                  {dayGroup.items.length > 1 ? 'messages' : 'message'}
                                </span>
                              </span>
                            </div>

                            {dayGroup.items.map((msg) => {
                              const isMine = msg.sender_id === user.id;
                              const isSticker =
                                msg.message_type === 'sticker' ||
                                Boolean(msg.sticker_id) ||
                                Boolean(msg.sticker_payload);
                              const isVoice = msg.message_type === 'voice' && Boolean(msg.media_url);

                              return (
                                <div
                                  key={msg.id}
                                  className={`flex items-end gap-2.5 ${
                                    isMine ? 'justify-end' : 'justify-start'
                                  }`}
                                >
                                  {!isMine && (
                                    <button
                                      type="button"
                                      onClick={() => setInspectMember(activeMember)}
                                      className="shrink-0 cursor-pointer mb-0.5"
                                      title={
                                        lang === 'fr'
                                          ? `Voir la photo de ${activeMember.full_name}`
                                          : `View ${activeMember.full_name}'s photo`
                                      }
                                    >
                                      <UserAvatar
                                        src={activeMember.avatar_url}
                                        name={activeMember.full_name}
                                        size="xs"
                                      />
                                    </button>
                                  )}

                                  {isSticker ? (
                                    <div className="flex flex-col items-end">
                                      {!isMine && (
                                        <div className="self-start text-[11px] font-semibold text-slate-500 mb-1 px-1">
                                          {msg.sender_name}
                                        </div>
                                      )}
                                      <StickerBubble
                                        stickerId={msg.sticker_id}
                                        stickerPayload={msg.sticker_payload}
                                        fallbackText={msg.content}
                                        lang={lang}
                                      />
                                      <div className="mt-1 px-2 py-0.5 rounded-full bg-white border border-slate-200/80 flex items-center gap-1 text-[10px] text-slate-500">
                                        <span>{formatTime(msg.created_at)}</span>
                                        {isMine &&
                                          (msg._sending ? (
                                            <Check className="w-3.5 h-3.5 text-slate-400" />
                                          ) : msg.read_at ? (
                                            <span title={lang === 'fr' ? 'Lu' : 'Read'}>
                                              <CheckCheck className="w-3.5 h-3.5 text-[#007A5E]" />
                                            </span>
                                          ) : (
                                            <span title={lang === 'fr' ? 'Livré' : 'Delivered'}>
                                              <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                                            </span>
                                          ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <div
                                      className={`max-w-[88%] sm:max-w-[74%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                                        isMine
                                          ? msg._failed
                                            ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-br-sm'
                                            : 'bg-[#E7F5EF] text-slate-900 border border-emerald-200/70 rounded-br-sm'
                                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-sm'
                                      }`}
                                    >
                                      {!isMine && (
                                        <div className="text-[11px] font-semibold text-[#007A5E] mb-1">
                                          {msg.sender_name}
                                        </div>
                                      )}

                                      {/* Quoted Status Reply Preview */}
                                      {msg.reply_preview && (
                                        <div className="mb-2 px-3 py-1.5 rounded-lg bg-slate-100/90 border-l-3 border-[#007A5E] text-xs text-slate-600">
                                          <span className="block font-semibold text-[#007A5E] text-[10px]">
                                            {lang === 'fr' ? 'Réponse au statut' : 'Status reply'}
                                          </span>
                                          <span className="line-clamp-2">{msg.reply_preview}</span>
                                        </div>
                                      )}

                                      {isVoice ? (
                                        <VoiceMessagePlayer
                                          src={msg.media_url}
                                          durationSeconds={msg.audio_duration}
                                          isMine={isMine}
                                          lang={lang}
                                          sending={Boolean(msg._sending)}
                                        />
                                      ) : (
                                        <p className="whitespace-pre-wrap break-words">
                                          {msg.content}
                                        </p>
                                      )}

                                      <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
                                        {msg._failed ? (
                                          <button
                                            type="button"
                                            onClick={() => handleSendDirect(msg.content, msg.id)}
                                            className="inline-flex items-center gap-1 text-rose-600 font-semibold hover:underline cursor-pointer"
                                          >
                                            <RotateCcw className="w-3 h-3" />
                                            {lang === 'fr' ? 'Réessayer' : 'Retry'}
                                          </button>
                                        ) : (
                                          <>
                                            <span>{formatTime(msg.created_at)}</span>
                                            {isMine &&
                                              (msg._sending ? (
                                                <Check className="w-3.5 h-3.5 text-slate-400" />
                                              ) : msg.read_at ? (
                                                <span title={lang === 'fr' ? 'Lu' : 'Read'}>
                                                  <CheckCheck className="w-3.5 h-3.5 text-[#007A5E]" />
                                                </span>
                                              ) : (
                                                <span title={lang === 'fr' ? 'Livré' : 'Delivered'}>
                                                  <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                                                </span>
                                              ))}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))
                      )}
                      <div ref={messagesEndRef} />
                      </div>
                    </div>

                    {/* Emoji & Unlimited Sticker Picker Panel */}
                    <EmojiStickerPicker
                      open={pickerOpen}
                      initialTab={pickerTab}
                      lang={lang}
                      currentUserId={user.id}
                      customStickers={customStickers}
                      onClose={() => setPickerOpen(false)}
                      onSelectEmoji={(emoji) => {
                        setDirectDraft((prev) => `${prev}${emoji}`);
                        directInputRef.current?.focus();
                      }}
                      onSelectBuiltInSticker={handleSendDirectSticker}
                      onSelectCustomSticker={handleSendDirectCustomSticker}
                      onOpenCreateSticker={() => {
                        setPickerOpen(false);
                        setCreateStickerOpen(true);
                      }}
                      onDeletedCustomSticker={(id) =>
                        setCustomStickers((prev) => prev.filter((s) => s.id !== id))
                      }
                    />

                    {/* Voice Note Recorder OR Calm Unified Floating Composer Bar */}
                    {recordingVoice ? (
                      <VoiceRecorderBar
                        lang={lang}
                        onCancel={() => setRecordingVoice(false)}
                        onSendVoice={handleSendDirectVoice}
                      />
                    ) : (
                      <div className="px-3 sm:px-6 py-2.5 bg-white border-t border-slate-200/90 shrink-0">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSendDirect();
                          }}
                          className="max-w-4xl mx-auto w-full bg-[#F7F8FA] focus-within:bg-white border border-slate-200 focus-within:border-[#007A5E]/60 focus-within:ring-2 focus-within:ring-[#007A5E]/10 rounded-2xl px-2 py-1.5 flex items-center gap-1 transition-all"
                        >
                          <button
                            type="button"
                            onClick={() => togglePicker('emojis')}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              pickerOpen && pickerTab === 'emojis'
                                ? 'bg-[#007A5E] text-white'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                            }`}
                            title="Emojis"
                            aria-label="Emojis"
                          >
                            <Smile className="w-5 h-5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => togglePicker('stickers')}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              pickerOpen && pickerTab === 'stickers'
                                ? 'bg-[#007A5E] text-white'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                            }`}
                            title="Stickers"
                            aria-label="Stickers"
                          >
                            <Sticker className="w-5 h-5" />
                          </button>

                          <input
                            ref={directInputRef}
                            type="text"
                            value={directDraft}
                            onChange={(e) => setDirectDraft(e.target.value)}
                            placeholder={
                              lang === 'fr'
                                ? `Écrire à ${activeMember.full_name.split(' ')[0]}...`
                                : `Message ${activeMember.full_name.split(' ')[0]}...`
                            }
                            className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 outline-none"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setPickerOpen(false);
                              setRecordingVoice(true);
                            }}
                            className="w-9 h-9 rounded-xl text-[#007A5E] hover:bg-emerald-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            title={lang === 'fr' ? 'Envoyer un message vocal' : 'Record voice message'}
                            aria-label={lang === 'fr' ? 'Message vocal' : 'Voice message'}
                          >
                            <Mic className="w-5 h-5" />
                          </button>

                          <button
                            type="submit"
                            disabled={!directDraft.trim() || sendingDirect}
                            className="w-9 h-9 rounded-xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            aria-label={lang === 'fr' ? 'Envoyer' : 'Send'}
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      </div>
                    )}
                  </>
                )}
              </>
            ) : !activeProvider ? (
              <div className="flex-1 chat-wallpaper flex items-center justify-center p-6 sm:p-8 text-center">
                <div className="max-w-md w-full bg-white rounded-2xl p-7 shadow-2xs border border-slate-200/90 space-y-3.5">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-[#007A5E] flex items-center justify-center mx-auto">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <h2 className="font-display font-bold text-lg text-slate-900">{t.chat.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {lang === 'fr'
                      ? 'Discutez en temps réel avec les membres, consultez les messages classés par jour de livraison, voyez qui est en ligne et partagez vos statuts 24h.'
                      : 'Chat in real time with members, browse messages classified by day of delivery, see who is online, and share 24h statuses.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          navigate('/auth');
                          return;
                        }
                        setCreateStatusOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#007A5E]" />
                      {lang === 'fr' ? 'Publier un statut' : 'Post a Status'}
                    </button>
                    <Link
                      to="/"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-semibold text-xs transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      {t.chat.browseDomains}
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Clean Calm Interacting Board Header — Provider Chat */}
                <div className="bg-white text-slate-900 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProviderId(null);
                        navigate('/chat');
                      }}
                      className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200/90 hover:border-emerald-300 text-slate-700 hover:text-[#007A5E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      aria-label={lang === 'fr' ? 'Retour à la liste' : 'Back to chat list'}
                      title={lang === 'fr' ? 'Retour à la liste' : 'Back to chat list'}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <ProviderAvatar
                      src={activeProvider.avatar_url}
                      name={activeProvider.name}
                      size="sm"
                      online={activeProvider.is_online}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-[15px] text-slate-900 truncate">
                          {activeProvider.name}
                        </span>
                        {activeProvider.is_verified && (
                          <BadgeCheck className="w-4 h-4 text-[#007A5E] shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 truncate">
                        <span className={activeProvider.is_online ? 'text-emerald-700 font-medium' : ''}>
                          {typingProvider
                            ? t.chat.typing
                            : activeProvider.is_online
                            ? t.chat.online
                            : lang === 'fr'
                            ? 'Hors ligne'
                            : 'Offline'}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3" />
                          {activeProvider.city}
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span className="hidden sm:inline font-semibold text-[#007A5E]">
                          {formatFCFA(activeProvider.price_fcfa, lang)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Direct Commander Mobile Money Button right inside Chat */}
                  <button
                    type="button"
                    onClick={() => setPaymentTarget(activeProvider)}
                    className="shrink-0 px-3 sm:px-4 py-1.5 rounded-lg bg-[#007A5E] hover:bg-[#005C46] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#FCD116]" />
                    <span className="hidden sm:inline">{t.chat.orderHeaderBtn}</span>
                    <span className="sm:hidden">MoMo / OM</span>
                  </button>
                </div>

                {/* Day-of-Delivery Classification Bar for Provider Chat */}
                {providerMessageDayGroups.length > 0 && (
                  <div className="px-3 sm:px-5 py-1.5 bg-[#FAFBFB] border-b border-slate-100 flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-0.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#007A5E]" />
                      {lang === 'fr' ? 'Jour :' : 'Day:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedProviderDay('all')}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        selectedProviderDay === 'all'
                          ? 'bg-[#007A5E] text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {lang === 'fr' ? 'Tous' : 'All'} ({(activeConversation?.messages || []).length})
                    </button>
                    {providerMessageDayGroups.map((grp) => (
                      <button
                        key={`p-chip-${grp.dayKey}`}
                        type="button"
                        onClick={() => setSelectedProviderDay(grp.dayKey)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          selectedProviderDay === grp.dayKey
                            ? 'bg-[#007A5E] text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {grp.shortLabel} ({grp.items.length})
                      </button>
                    ))}
                  </div>
                )}

                {/* Provider Messages Feed — Calm Centered Interacting Board */}
                <div className="flex-1 overflow-y-auto chat-wallpaper px-3 sm:px-6 py-4">
                  <div className="max-w-4xl mx-auto w-full space-y-5">
                  {visibleProviderDayGroups.map((dayGroup) => (
                    <div key={`prov-grp-${dayGroup.dayKey}`} className="space-y-3.5">
                      <div className="sticky top-1 z-10 flex justify-center pointer-events-none">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-2xs text-[11px] font-semibold text-slate-600">
                          <CalendarDays className="w-3.5 h-3.5 text-[#007A5E]" />
                          <span>{dayGroup.label}</span>
                          <span className="text-[10px] font-medium text-slate-400">
                            • {dayGroup.items.length}{' '}
                            {dayGroup.items.length > 1 ? 'messages' : 'message'}
                          </span>
                        </span>
                      </div>

                      {dayGroup.items.map((msg) => {
                        if (msg.message_type === 'order') {
                          const meta = msg.metadata || {};
                          return (
                            <div key={msg.id} className="flex justify-center">
                              <div className="max-w-sm w-full bg-white rounded-2xl border border-emerald-300 p-4 shadow-2xs text-xs space-y-1.5">
                                <div className="flex items-center gap-2 font-bold text-[#007A5E]">
                                  <ShieldCheck className="w-4 h-4" />
                                  <span>{t.chat.orderPaidCardTitle}</span>
                                </div>
                                <div className="font-mono font-bold text-slate-800">
                                  {String(meta.reference || '')}
                                </div>
                                <div className="text-slate-600">
                                  {String(meta.service_title || '')}
                                </div>
                                <div className="flex justify-between pt-1.5 border-t border-slate-100 font-bold">
                                  <span>
                                    {meta.payment_method === 'mtn_momo'
                                      ? 'MTN MoMo'
                                      : 'Orange Money'}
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
                        const meta = msg.metadata || {};
                        const stickerPayload = (meta.sticker_payload ||
                          null) as CustomStickerPayload | null;
                        const isSticker =
                          msg.message_type === 'sticker' ||
                          Boolean(meta.sticker_id) ||
                          Boolean(stickerPayload);
                        const isVoice = msg.message_type === 'voice' && Boolean(meta.media_url);

                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                          >
                            {isSticker ? (
                              <div className="flex flex-col items-end">
                                <StickerBubble
                                  stickerId={String(meta.sticker_id || '')}
                                  stickerPayload={stickerPayload}
                                  fallbackText={msg.content}
                                  lang={lang}
                                />
                                <div className="mt-1 px-2 py-0.5 rounded-full bg-white border border-slate-200/80 flex items-center gap-1 text-[10px] text-slate-500">
                                  <span>{formatTime(msg.created_at)}</span>
                                  {isMine && <CheckCheck className="w-3.5 h-3.5 text-[#007A5E]" />}
                                </div>
                              </div>
                            ) : (
                              <div
                                className={`max-w-[88%] sm:max-w-[74%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                                  isMine
                                    ? 'bg-[#E7F5EF] text-slate-900 border border-emerald-200/70 rounded-br-sm'
                                    : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-sm'
                                }`}
                              >
                                {isVoice ? (
                                  <VoiceMessagePlayer
                                    src={String(meta.media_url || '')}
                                    durationSeconds={Number(meta.audio_duration || 0)}
                                    isMine={isMine}
                                    lang={lang}
                                  />
                                ) : (
                                  <p className="whitespace-pre-wrap">{msg.content}</p>
                                )}
                                <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                                  <span>{formatTime(msg.created_at)}</span>
                                  {isMine && <CheckCheck className="w-3.5 h-3.5 text-[#007A5E]" />}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {typingProvider && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-slate-500 flex items-center gap-2">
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
                </div>

                {/* Quick Messages Strip — All Visible Without Horizontal Scrolling */}
                <div className="px-3 sm:px-6 py-2 bg-[#FAFBFB] border-t border-slate-100 shrink-0">
                  <div className="max-w-4xl mx-auto w-full flex flex-wrap gap-1.5">
                    {[t.chat.quickMsg1, t.chat.quickMsg2, t.chat.quickMsg3].map((qm) => (
                      <button
                        key={qm}
                        type="button"
                        onClick={() => handleSend(qm)}
                        className="px-3 py-1 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 text-xs font-medium text-slate-600 hover:text-[#005C46] transition-colors cursor-pointer"
                      >
                        {qm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emoji & Unlimited Sticker Picker Panel */}
                <EmojiStickerPicker
                  open={pickerOpen}
                  initialTab={pickerTab}
                  lang={lang}
                  currentUserId={user?.id ?? null}
                  customStickers={customStickers}
                  onClose={() => setPickerOpen(false)}
                  onSelectEmoji={(emoji) => {
                    setDraft((prev) => `${prev}${emoji}`);
                    providerInputRef.current?.focus();
                  }}
                  onSelectBuiltInSticker={handleSendProviderSticker}
                  onSelectCustomSticker={handleSendProviderCustomSticker}
                  onOpenCreateSticker={() => {
                    if (!user) {
                      navigate('/auth');
                      return;
                    }
                    setPickerOpen(false);
                    setCreateStickerOpen(true);
                  }}
                  onDeletedCustomSticker={(id) =>
                    setCustomStickers((prev) => prev.filter((s) => s.id !== id))
                  }
                />

                {/* Calm Unified Floating Composer with Emoji, Stickers & Voice Notes */}
                {recordingVoice ? (
                  <VoiceRecorderBar
                    lang={lang}
                    onCancel={() => setRecordingVoice(false)}
                    onSendVoice={handleSendProviderVoice}
                  />
                ) : (
                  <div className="px-3 sm:px-6 py-2.5 bg-white border-t border-slate-200/90 shrink-0">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                      }}
                      className="max-w-4xl mx-auto w-full bg-[#F7F8FA] focus-within:bg-white border border-slate-200 focus-within:border-[#007A5E]/60 focus-within:ring-2 focus-within:ring-[#007A5E]/10 rounded-2xl px-2 py-1.5 flex items-center gap-1 transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => togglePicker('emojis')}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          pickerOpen && pickerTab === 'emojis'
                            ? 'bg-[#007A5E] text-white'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                        }`}
                        title="Emojis"
                        aria-label="Emojis"
                      >
                        <Smile className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => togglePicker('stickers')}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          pickerOpen && pickerTab === 'stickers'
                            ? 'bg-[#007A5E] text-white'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                        }`}
                        title="Stickers"
                        aria-label="Stickers"
                      >
                        <Sticker className="w-5 h-5" />
                      </button>

                      <input
                        ref={providerInputRef}
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={t.chat.typeMessage}
                        className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setPickerOpen(false);
                          setRecordingVoice(true);
                        }}
                        className="w-9 h-9 rounded-xl text-[#007A5E] hover:bg-emerald-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title={lang === 'fr' ? 'Envoyer un message vocal' : 'Record voice message'}
                        aria-label={lang === 'fr' ? 'Message vocal' : 'Voice message'}
                      >
                        <Mic className="w-5 h-5" />
                      </button>

                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        className="w-9 h-9 rounded-xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-35 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Member Public Profile + Zoomable Profile Picture Modal */}
      <UserProfileModal
        member={inspectMember}
        lang={lang}
        online={
          inspectMember
            ? isUserOnline(inspectMember.id, inspectMember.last_active_at, onlineUserIds)
            : false
        }
        hasActiveStatus={Boolean(inspectMember && statusGroupByUserId.has(inspectMember.id))}
        hasUnviewedStatus={Boolean(
          inspectMember && statusGroupByUserId.get(inspectMember.id)?.hasUnviewed
        )}
        onClose={() => setInspectMember(null)}
        onStartChat={(m) => openDirectChat(m)}
        onViewStatus={(uid) => {
          const info = statusGroupByUserId.get(uid);
          if (info !== undefined) setViewerGroupIndex(info.index);
        }}
      />

      {/* WhatsApp-Style Create Status Modal */}
      {user && (
        <CreateStatusModal
          open={createStatusOpen}
          lang={lang}
          userId={user.id}
          userName={profile?.full_name || user.email?.split('@')[0] || 'Membre'}
          userAvatarUrl={profile?.avatar_url}
          onClose={() => setCreateStatusOpen(false)}
          onPublished={(newStatus) => {
            setStatuses((prev) => [...prev, newStatus]);
          }}
        />
      )}

      {/* Unlimited Custom Sticker Maker Modal */}
      {user && (
        <CreateStickerModal
          open={createStickerOpen}
          lang={lang}
          userId={user.id}
          userName={profile?.full_name || user.email?.split('@')[0] || 'Membre'}
          onClose={() => setCreateStickerOpen(false)}
          onCreatedAndSend={(newSticker) => {
            setCustomStickers((prev) => [newSticker, ...prev]);
            if (activeMember) {
              handleSendDirectCustomSticker(newSticker);
            } else if (activeProvider) {
              handleSendProviderCustomSticker(newSticker);
            }
          }}
        />
      )}

      {/* WhatsApp-Style Full-Screen Status Viewer Modal */}
      <StatusViewerModal
        groups={statusGroups}
        initialGroupIndex={viewerGroupIndex}
        lang={lang}
        currentUserId={user?.id ?? null}
        onlineUserIds={onlineUserIds}
        memberLastSeenMap={memberLastSeenMap}
        onClose={() => setViewerGroupIndex(null)}
        onViewed={(statusId, newCount) => {
          setViewedStatusIds((prev) => {
            const next = new Set(prev);
            next.add(statusId);
            return next;
          });
          if (typeof newCount === 'number') {
            setStatuses((prev) =>
              prev.map((s) => (s.id === statusId ? { ...s, views_count: newCount } : s))
            );
          }
        }}
        onDeleted={(statusId) => {
          setStatuses((prev) => prev.filter((s) => s.id !== statusId));
        }}
        onOpenCreate={() => setCreateStatusOpen(true)}
        onOpenProfile={(uid) => {
          const found = members.find((m) => m.id === uid);
          if (found) setInspectMember(found);
        }}
        onReplyToStatus={handleReplyToStatus}
      />
    </div>
  );
};
