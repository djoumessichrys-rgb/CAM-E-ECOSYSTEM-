import { supabase } from './supabase';
import { safeStorage } from './safeStorage';
import { compressImageFile } from './communityHub';
import type {
  CustomStickerPayload,
  DirectConversation,
  DirectMessage,
  DirectMessageType,
  GroupedUserStatus,
  Language,
  UserCustomStickerItem,
  UserPostCategory,
  UserPostComment,
  UserPostItem,
  UserStatusItem,
  UserStatusView,
} from '../types';

export interface StatusBgPreset {
  id: string;
  labelFr: string;
  labelEn: string;
  gradientClass: string;
  previewHex: string;
}

export const STATUS_BG_PRESETS: StatusBgPreset[] = [
  {
    id: 'emerald',
    labelFr: 'Émeraude CM',
    labelEn: 'Cameroon Emerald',
    gradientClass: 'bg-gradient-to-br from-[#007A5E] via-[#005C46] to-[#022C22]',
    previewHex: '#007A5E',
  },
  {
    id: 'gold',
    labelFr: 'Soleil Or',
    labelEn: 'Golden Sun',
    gradientClass: 'bg-gradient-to-br from-[#F59E0B] via-[#D97706] to-[#92400E]',
    previewHex: '#D97706',
  },
  {
    id: 'crimson',
    labelFr: 'Rouge Éclat',
    labelEn: 'Crimson Flame',
    gradientClass: 'bg-gradient-to-br from-[#CE1126] via-[#9F1239] to-[#4C0519]',
    previewHex: '#CE1126',
  },
  {
    id: 'ocean',
    labelFr: 'Océan Kribi',
    labelEn: 'Kribi Ocean',
    gradientClass: 'bg-gradient-to-br from-[#0284C7] via-[#0369A1] to-[#0C4A6E]',
    previewHex: '#0284C7',
  },
  {
    id: 'purple',
    labelFr: 'Royal',
    labelEn: 'Royal Purple',
    gradientClass: 'bg-gradient-to-br from-[#7C3AED] via-[#5B21B6] to-[#2E1065]',
    previewHex: '#7C3AED',
  },
  {
    id: 'sunset',
    labelFr: 'Coucher de soleil',
    labelEn: 'Sunset Glow',
    gradientClass: 'bg-gradient-to-br from-[#F97316] via-[#E11D48] to-[#701A75]',
    previewHex: '#E11D48',
  },
  {
    id: 'midnight',
    labelFr: 'Nuit Étoilée',
    labelEn: 'Midnight',
    gradientClass: 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617]',
    previewHex: '#0F172A',
  },
];

export function getStatusBgClass(bgStyle?: string | null): string {
  const found = STATUS_BG_PRESETS.find((p) => p.id === bgStyle);
  return found ? found.gradientClass : STATUS_BG_PRESETS[0].gradientClass;
}

const VIEWED_STATUSES_PREFIX = 'cam_e_viewed_statuses_v1_';

export function getLocallyViewedStatusIds(userId?: string | null): Set<string> {
  try {
    const raw = safeStorage.getItem(`${VIEWED_STATUSES_PREFIX}${userId || 'guest'}`);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function markStatusLocallyViewed(statusId: string, userId?: string | null) {
  const set = getLocallyViewedStatusIds(userId);
  set.add(statusId);
  safeStorage.setItem(
    `${VIEWED_STATUSES_PREFIX}${userId || 'guest'}`,
    JSON.stringify(Array.from(set).slice(-300))
  );
}

/**
 * Dual-layer online detection:
 * 1) Real-time Supabase Presence channel (instantaneous!)
 * 2) Recent DB heartbeat (`last_active_at` within 95 seconds) as resilient backup
 */
export function isUserOnline(
  userId: string,
  lastActiveAt: string | null | undefined,
  onlineUserIds: Set<string>
): boolean {
  if (onlineUserIds.has(userId)) return true;
  if (!lastActiveAt) return false;
  const diffMs = Date.now() - new Date(lastActiveAt).getTime();
  return diffMs >= -15000 && diffMs <= 95000;
}

export function formatLastSeen(
  lastActiveAt: string | null | undefined,
  online: boolean,
  lang: Language
): string {
  if (online) {
    return lang === 'fr' ? 'En ligne' : 'Online';
  }
  if (!lastActiveAt) {
    return lang === 'fr' ? 'Hors ligne' : 'Offline';
  }

  const date = new Date(lastActiveAt);
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (diffSec < 60) {
    return lang === 'fr' ? "Hors ligne • vu à l'instant" : 'Offline • last seen just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'fr'
      ? `Hors ligne • vu il y a ${diffMin} min`
      : `Offline • last seen ${diffMin}m ago`;
  }

  const now = new Date();
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return lang === 'fr'
      ? `Hors ligne • vu aujourd'hui à ${timeStr}`
      : `Offline • last seen today at ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return lang === 'fr'
      ? `Hors ligne • vu hier à ${timeStr}`
      : `Offline • last seen yesterday at ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
  });
  return lang === 'fr'
    ? `Hors ligne • vu le ${dateStr}`
    : `Offline • last seen ${dateStr}`;
}

export function formatRelativeTime(iso: string, lang: Language): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return lang === 'fr' ? "À l'instant" : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'fr' ? `Il y a ${diffMin} min` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'fr' ? `Il y a ${diffHr} h` : `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

// ---------- DIRECT CHAT ROCK-SOLID HELPERS ----------

export async function getOrCreateDirectConversation(
  otherUserId: string
): Promise<{ data: DirectConversation | null; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc('get_or_create_direct_conversation', {
      other_user_id: otherUserId,
    });
    if (error) return { data: null, error: error.message };
    return { data: (data as DirectConversation) || null, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Erreur création conversation',
    };
  }
}

export async function markDirectConversationRead(convId: string): Promise<void> {
  try {
    await supabase.rpc('mark_direct_conversation_read', { conv_id: convId });
  } catch {
    // non-blocking
  }
}

export async function uploadChatVoiceNote(
  userId: string,
  audioBlob: Blob,
  rawMimeType?: string
): Promise<{ url?: string; error?: string }> {
  if (audioBlob.size === 0) {
    return { error: 'Enregistrement audio vide / Empty audio recording.' };
  }
  if (audioBlob.size > 10 * 1024 * 1024) {
    return { error: 'Message vocal trop volumineux (max 10 Mo).' };
  }

  // Strip ";codecs=..." so Supabase Storage MIME allowlist always accepts it
  const baseMime = (rawMimeType || audioBlob.type || 'audio/webm')
    .split(';')[0]
    .trim()
    .toLowerCase();

  let contentType = 'audio/webm';
  let ext = 'webm';
  if (baseMime.includes('mp4') || baseMime.includes('m4a') || baseMime.includes('aac')) {
    contentType = 'audio/mp4';
    ext = 'm4a';
  } else if (baseMime.includes('ogg')) {
    contentType = 'audio/ogg';
    ext = 'ogg';
  } else if (baseMime.includes('mpeg') || baseMime.includes('mp3')) {
    contentType = 'audio/mpeg';
    ext = 'mp3';
  } else if (baseMime.includes('wav')) {
    contentType = 'audio/wav';
    ext = 'wav';
  }

  try {
    const filePath = `${userId}/voice-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('chat-voice-notes')
      .upload(filePath, audioBlob, {
        contentType,
        upsert: false,
        cacheControl: '3600',
      });

    if (uploadErr) return { error: uploadErr.message };
    const { data } = supabase.storage.from('chat-voice-notes').getPublicUrl(filePath);
    return { url: data.publicUrl };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Erreur téléversement message vocal',
    };
  }
}

export async function sendDirectChatMessage(params: {
  senderId: string;
  senderName: string;
  recipientId: string;
  content: string;
  messageType?: DirectMessageType;
  mediaUrl?: string | null;
  audioDuration?: number | null;
  stickerId?: string | null;
  stickerPayload?: CustomStickerPayload | null;
  existingConversationId?: string | null;
  replyToStatusId?: string | null;
  replyPreview?: string | null;
}): Promise<{
  conversation?: DirectConversation;
  message?: DirectMessage;
  error?: string;
}> {
  try {
    let convId = params.existingConversationId || null;
    let convObj: DirectConversation | undefined;

    if (!convId) {
      const { data: created, error: convErr } = await getOrCreateDirectConversation(
        params.recipientId
      );
      if (convErr || !created) {
        return { error: convErr || 'Impossible de créer la conversation directe.' };
      }
      convId = created.id;
      convObj = created;
    }

    const msgType: DirectMessageType = params.messageType || 'text';

    const { data: inserted, error: msgErr } = await supabase
      .from('direct_messages')
      .insert({
        conversation_id: convId,
        sender_id: params.senderId,
        sender_name: params.senderName,
        content: params.content,
        message_type: msgType,
        media_url: params.mediaUrl || null,
        audio_duration: params.audioDuration ?? null,
        sticker_id: params.stickerId || null,
        sticker_payload: params.stickerPayload || null,
        reply_to_status_id: params.replyToStatusId || null,
        reply_preview: params.replyPreview || null,
      })
      .select()
      .single();

    if (msgErr || !inserted) {
      return { error: msgErr?.message || "Impossible d'envoyer le message." };
    }

    const nowIso = inserted.created_at || new Date().toISOString();
    await supabase
      .from('direct_conversations')
      .update({
        last_message: params.content.slice(0, 240),
        last_message_at: nowIso,
      })
      .eq('id', convId);

    // Send real-time notification to recipient (non-blocking)
    if (params.recipientId && params.recipientId !== params.senderId) {
      const titleFr = params.replyToStatusId
        ? `📸 ${params.senderName} a répondu à votre statut`
        : msgType === 'voice'
        ? `🎤 Message vocal de ${params.senderName}`
        : msgType === 'sticker'
        ? `🎨 Sticker de ${params.senderName}`
        : `💬 Nouveau message de ${params.senderName}`;
      const titleEn = params.replyToStatusId
        ? `📸 ${params.senderName} replied to your status`
        : msgType === 'voice'
        ? `🎤 Voice message from ${params.senderName}`
        : msgType === 'sticker'
        ? `🎨 Sticker from ${params.senderName}`
        : `💬 New message from ${params.senderName}`;

      supabase
        .from('notifications')
        .insert({
          user_id: params.recipientId,
          type: 'chat',
          title_fr: titleFr,
          title_en: titleEn,
          body_fr: params.content.slice(0, 160),
          body_en: params.content.slice(0, 160),
          link: `/chat?member=${params.senderId}`,
          is_read: false,
          created_by_owner: false,
        })
        .then(() => {});
    }

    return {
      conversation: convObj,
      message: inserted as DirectMessage,
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Erreur réseau lors de l'envoi du message.",
    };
  }
}

// ---------- WHATSAPP-STYLE 24H STATUS HELPERS ----------

export async function uploadStatusImage(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Veuillez sélectionner une image (JPG, PNG, WebP, GIF).' };
  }
  if (file.size > 12 * 1024 * 1024) {
    return { error: 'Image trop lourde (max 12 Mo avant compression).' };
  }
  try {
    const compressed = await compressImageFile(file, 1080, 0.84);
    const path = `${userId}/status-${Date.now()}.jpg`;
    const { error: upErr } = await supabase.storage
      .from('status-media')
      .upload(path, compressed, {
        contentType: 'image/jpeg',
        upsert: false,
        cacheControl: '3600',
      });
    if (upErr) return { error: upErr.message };
    const { data } = supabase.storage.from('status-media').getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement image' };
  }
}

export async function uploadStatusVideo(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  const lowerName = (file.name || '').toLowerCase();
  const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const allowedMimes = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/3gpp',
    'video/ogg',
    'video/x-m4v',
    'video/mpeg',
  ]);

  let contentType = allowedMimes.has(baseMime) ? baseMime : '';
  if (!contentType) {
    if (lowerName.endsWith('.mp4')) contentType = 'video/mp4';
    else if (lowerName.endsWith('.webm')) contentType = 'video/webm';
    else if (lowerName.endsWith('.mov')) contentType = 'video/quicktime';
    else if (lowerName.endsWith('.3gp') || lowerName.endsWith('.3gpp')) contentType = 'video/3gpp';
    else if (lowerName.endsWith('.ogv') || lowerName.endsWith('.ogg')) contentType = 'video/ogg';
    else if (lowerName.endsWith('.m4v')) contentType = 'video/x-m4v';
    else if (baseMime.startsWith('video/')) contentType = 'video/mp4';
  }

  if (!contentType) {
    return {
      error: 'Veuillez sélectionner une vidéo valide (MP4, WebM, MOV, 3GP).',
    };
  }
  if (file.size > 35 * 1024 * 1024) {
    return {
      error: 'Vidéo trop lourde (max 35 Mo pour un statut fluide).',
    };
  }

  try {
    const ext =
      contentType === 'video/webm'
        ? 'webm'
        : contentType === 'video/quicktime'
        ? 'mov'
        : contentType === 'video/3gpp'
        ? '3gp'
        : contentType === 'video/ogg'
        ? 'ogv'
        : 'mp4';
    const path = `${userId}/status-video-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('status-media')
      .upload(path, file, {
        contentType,
        upsert: false,
        cacheControl: '3600',
      });
    if (upErr) return { error: upErr.message };
    const { data } = supabase.storage.from('status-media').getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement vidéo' };
  }
}

export async function fetchActiveStatuses(currentUserId?: string | null): Promise<{
  statuses: UserStatusItem[];
  viewedIds: Set<string>;
}> {
  const localViewed = getLocallyViewedStatusIds(currentUserId);
  try {
    // Allow small client/server clock skew; Supabase RLS enforces expires_at > now() on server
    const cutoffIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const [statusRes, viewsRes] = await Promise.all([
      supabase
        .from('user_statuses')
        .select('*')
        .gt('expires_at', cutoffIso)
        .order('created_at', { ascending: true })
        .limit(150),
      currentUserId
        ? supabase
            .from('user_status_views')
            .select('status_id')
            .eq('viewer_id', currentUserId)
        : Promise.resolve({ data: [] as Array<{ status_id: string }> }),
    ]);

    const viewedIds = new Set(localViewed);
    for (const row of (viewsRes.data as Array<{ status_id: string }>) || []) {
      viewedIds.add(row.status_id);
    }

    return {
      statuses: (statusRes.data as UserStatusItem[]) || [],
      viewedIds,
    };
  } catch {
    return { statuses: [], viewedIds: localViewed };
  }
}

export function groupStatusesByUser(
  statuses: UserStatusItem[],
  viewedIds: Set<string>,
  currentUserId?: string | null
): GroupedUserStatus[] {
  const byUser = new Map<string, UserStatusItem[]>();
  for (const s of statuses) {
    const list = byUser.get(s.user_id) || [];
    list.push(s);
    byUser.set(s.user_id, list);
  }

  const groups: GroupedUserStatus[] = [];
  for (const [uid, list] of byUser.entries()) {
    list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const latest = list[list.length - 1];
    const hasUnviewed =
      uid !== currentUserId && list.some((item) => !viewedIds.has(item.id));
    groups.push({
      userId: uid,
      userName: latest.user_name,
      userAvatarUrl: latest.user_avatar_url,
      statuses: list,
      latestAt: latest.created_at,
      hasUnviewed,
    });
  }

  // Sort: current user first, then unviewed newest first, then viewed newest first
  groups.sort((a, b) => {
    if (a.userId === currentUserId) return -1;
    if (b.userId === currentUserId) return 1;
    if (a.hasUnviewed !== b.hasUnviewed) return a.hasUnviewed ? -1 : 1;
    return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
  });

  return groups;
}

export async function createUserStatus(params: {
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  mediaType: 'text' | 'image' | 'video';
  caption: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  mediaDurationSeconds?: number | null;
  bgStyle: string;
}): Promise<{ data?: UserStatusItem; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('user_statuses')
      .insert({
        user_id: params.userId,
        user_name: params.userName,
        user_avatar_url: params.userAvatarUrl || null,
        media_type: params.mediaType,
        caption: params.caption.trim(),
        image_url: params.imageUrl || null,
        video_url: params.videoUrl || null,
        media_duration_seconds: params.mediaDurationSeconds ?? null,
        bg_style: params.bgStyle,
      })
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as UserStatusItem };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur publication du statut' };
  }
}

export async function deleteUserStatus(statusId: string): Promise<{ error?: string }> {
  try {
    const { error } = await supabase.from('user_statuses').delete().eq('id', statusId);
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur suppression' };
  }
}

export async function recordStatusView(
  statusId: string,
  viewerId?: string | null
): Promise<number | null> {
  markStatusLocallyViewed(statusId, viewerId);
  if (!viewerId) return null;
  try {
    const { data, error } = await supabase.rpc('record_status_view', {
      target_status_id: statusId,
    });
    if (error) return null;
    return typeof data === 'number' ? data : null;
  } catch {
    return null;
  }
}

export async function fetchStatusViewers(statusId: string): Promise<UserStatusView[]> {
  try {
    const { data } = await supabase
      .from('user_status_views')
      .select('*')
      .eq('status_id', statusId)
      .order('viewed_at', { ascending: false })
      .limit(100);
    return (data as UserStatusView[]) || [];
  } catch {
    return [];
  }
}

// ---------- UNLIMITED CUSTOM & COMMUNITY STICKERS ----------

export async function uploadCustomStickerImage(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Veuillez sélectionner une image (JPG, PNG, WebP, GIF).' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: 'Image trop volumineuse (max 10 Mo avant compression).' };
  }
  try {
    // Keep GIF animation intact if GIF <= 5MB; otherwise optimize to 512px JPEG
    const isGif = file.type === 'image/gif' && file.size <= 5 * 1024 * 1024;
    const payload: Blob = isGif ? file : await compressImageFile(file, 512, 0.88);
    const ext = isGif ? 'gif' : 'jpg';
    const contentType = isGif ? 'image/gif' : 'image/jpeg';
    const path = `${userId}/sticker-${Date.now()}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from('chat-stickers')
      .upload(path, payload, {
        contentType,
        upsert: false,
        cacheControl: '3600',
      });
    if (upErr) return { error: upErr.message };
    const { data } = supabase.storage.from('chat-stickers').getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement sticker' };
  }
}

export async function fetchCustomStickers(): Promise<UserCustomStickerItem[]> {
  try {
    const { data } = await supabase
      .from('user_custom_stickers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    return (data as UserCustomStickerItem[]) || [];
  } catch {
    return [];
  }
}

export async function createCustomSticker(params: {
  userId: string;
  creatorName: string;
  kind: 'text' | 'image';
  imageUrl?: string | null;
  emoji?: string;
  accentEmoji?: string;
  label: string;
  bgStyle: string;
  isPublic: boolean;
}): Promise<{ data?: UserCustomStickerItem; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('user_custom_stickers')
      .insert({
        user_id: params.userId,
        creator_name: params.creatorName,
        kind: params.kind,
        image_url: params.imageUrl || null,
        emoji: params.emoji || '🔥',
        accent_emoji: params.accentEmoji || '✨',
        label: params.label.trim(),
        bg_style: params.bgStyle,
        is_public: params.isPublic,
      })
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as UserCustomStickerItem };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur création sticker' };
  }
}

export async function deleteCustomSticker(stickerId: string): Promise<{ error?: string }> {
  try {
    const { error } = await supabase
      .from('user_custom_stickers')
      .delete()
      .eq('id', stickerId);
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur suppression sticker' };
  }
}

// ---------- COMMUNITY USER POSTS (PERMANENT, VIEWABLE BY EVERY USER) ----------

export interface PostCategoryMeta {
  id: UserPostCategory;
  emoji: string;
  labelFr: string;
  labelEn: string;
  badgeClass: string;
}

export const USER_POST_CATEGORIES: PostCategoryMeta[] = [
  {
    id: 'general',
    emoji: '💬',
    labelFr: 'Général',
    labelEn: 'General',
    badgeClass: 'bg-emerald-50 text-[#005C46] border-emerald-200',
  },
  {
    id: 'vente',
    emoji: '🏷️',
    labelFr: 'À vendre / Offre',
    labelEn: 'For Sale / Offer',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  {
    id: 'service',
    emoji: '🛠️',
    labelFr: 'Service / Métier',
    labelEn: 'Service / Skill',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  {
    id: 'opportunite',
    emoji: '🚀',
    labelFr: 'Opportunité',
    labelEn: 'Opportunity',
    badgeClass: 'bg-violet-50 text-violet-900 border-violet-200',
  },
  {
    id: 'question',
    emoji: '❓',
    labelFr: 'Question / Entraide',
    labelEn: 'Question / Help',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-200',
  },
  {
    id: 'event',
    emoji: '🎉',
    labelFr: 'Événement',
    labelEn: 'Event',
    badgeClass: 'bg-teal-50 text-teal-900 border-teal-200',
  },
];

export function getPostCategoryMeta(category?: string | null): PostCategoryMeta {
  return (
    USER_POST_CATEGORIES.find((c) => c.id === category) || USER_POST_CATEGORIES[0]
  );
}

export async function uploadPostImage(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Veuillez sélectionner une image (JPG, PNG, WebP, GIF).' };
  }
  if (file.size > 12 * 1024 * 1024) {
    return { error: 'Image trop lourde (max 12 Mo avant compression).' };
  }
  try {
    const isGif = file.type === 'image/gif' && file.size <= 6 * 1024 * 1024;
    const payload: Blob = isGif ? file : await compressImageFile(file, 1280, 0.85);
    const ext = isGif ? 'gif' : 'jpg';
    const contentType = isGif ? 'image/gif' : 'image/jpeg';
    const path = `${userId}/post-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('post-media')
      .upload(path, payload, {
        contentType,
        upsert: false,
        cacheControl: '3600',
      });
    if (upErr) return { error: upErr.message };
    const { data } = supabase.storage.from('post-media').getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement image' };
  }
}

export async function uploadPostVideo(
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  const lowerName = (file.name || '').toLowerCase();
  const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const allowedMimes = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/3gpp',
    'video/ogg',
    'video/x-m4v',
    'video/mpeg',
  ]);

  let contentType = allowedMimes.has(baseMime) ? baseMime : '';
  if (!contentType) {
    if (lowerName.endsWith('.mp4')) contentType = 'video/mp4';
    else if (lowerName.endsWith('.webm')) contentType = 'video/webm';
    else if (lowerName.endsWith('.mov')) contentType = 'video/quicktime';
    else if (lowerName.endsWith('.3gp') || lowerName.endsWith('.3gpp')) contentType = 'video/3gpp';
    else if (lowerName.endsWith('.ogv') || lowerName.endsWith('.ogg')) contentType = 'video/ogg';
    else if (lowerName.endsWith('.m4v')) contentType = 'video/x-m4v';
    else if (baseMime.startsWith('video/')) contentType = 'video/mp4';
  }

  if (!contentType) {
    return { error: 'Veuillez sélectionner une vidéo valide (MP4, WebM, MOV, 3GP).' };
  }
  if (file.size > 35 * 1024 * 1024) {
    return { error: 'Vidéo trop lourde (max 35 Mo).' };
  }

  try {
    const ext =
      contentType === 'video/webm'
        ? 'webm'
        : contentType === 'video/quicktime'
        ? 'mov'
        : contentType === 'video/3gpp'
        ? '3gp'
        : contentType === 'video/ogg'
        ? 'ogv'
        : 'mp4';
    const path = `${userId}/post-video-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('post-media')
      .upload(path, file, {
        contentType,
        upsert: false,
        cacheControl: '3600',
      });
    if (upErr) return { error: upErr.message };
    const { data } = supabase.storage.from('post-media').getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur téléversement vidéo' };
  }
}

export async function fetchUserPosts(params?: {
  userId?: string | null;
  category?: UserPostCategory | 'all';
  limit?: number;
  currentUserId?: string | null;
}): Promise<{
  posts: UserPostItem[];
  likedPostIds: Set<string>;
}> {
  try {
    let query = supabase
      .from('user_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(params?.limit || 80);

    if (params?.userId) {
      query = query.eq('user_id', params.userId);
    }
    if (params?.category && params.category !== 'all') {
      query = query.eq('category', params.category);
    }

    const [postsRes, likesRes] = await Promise.all([
      query,
      params?.currentUserId
        ? supabase
            .from('user_post_likes')
            .select('post_id')
            .eq('user_id', params.currentUserId)
        : Promise.resolve({ data: [] as Array<{ post_id: string }> }),
    ]);

    const likedPostIds = new Set<string>();
    for (const row of (likesRes.data as Array<{ post_id: string }>) || []) {
      likedPostIds.add(row.post_id);
    }

    return {
      posts: (postsRes.data as UserPostItem[]) || [],
      likedPostIds,
    };
  } catch {
    return { posts: [], likedPostIds: new Set() };
  }
}

export async function fetchMemberActiveStatuses(targetUserId: string): Promise<UserStatusItem[]> {
  try {
    const cutoffIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from('user_statuses')
      .select('*')
      .eq('user_id', targetUserId)
      .gt('expires_at', cutoffIso)
      .order('created_at', { ascending: true })
      .limit(30);
    return (data as UserStatusItem[]) || [];
  } catch {
    return [];
  }
}

export async function createUserPost(params: {
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  userRole?: string | null;
  userCity?: string | null;
  category: UserPostCategory;
  content: string;
  mediaType: 'text' | 'image' | 'video';
  imageUrl?: string | null;
  videoUrl?: string | null;
  mediaDurationSeconds?: number | null;
  bgStyle?: string;
}): Promise<{ data?: UserPostItem; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('user_posts')
      .insert({
        user_id: params.userId,
        user_name: params.userName,
        user_avatar_url: params.userAvatarUrl || null,
        user_role: params.userRole || 'client',
        user_city: params.userCity || 'Yaoundé',
        category: params.category,
        content: params.content.trim(),
        media_type: params.mediaType,
        image_url: params.imageUrl || null,
        video_url: params.videoUrl || null,
        media_duration_seconds: params.mediaDurationSeconds ?? null,
        bg_style: params.bgStyle || 'emerald',
      })
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as UserPostItem };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur publication du post' };
  }
}

export async function deleteUserPost(postId: string): Promise<{ error?: string }> {
  try {
    const { error } = await supabase.from('user_posts').delete().eq('id', postId);
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur suppression du post' };
  }
}

export async function toggleUserPostLike(
  postId: string
): Promise<{ liked: boolean; likesCount: number } | null> {
  try {
    const { data, error } = await supabase.rpc('toggle_user_post_like', {
      target_post_id: postId,
    });
    if (error || !data) return null;
    const parsed = data as { liked?: boolean; likes_count?: number };
    return {
      liked: Boolean(parsed.liked),
      likesCount: typeof parsed.likes_count === 'number' ? parsed.likes_count : 0,
    };
  } catch {
    return null;
  }
}

export async function incrementUserPostView(postId: string): Promise<number | null> {
  try {
    const { data, error } = await supabase.rpc('increment_user_post_view', {
      target_post_id: postId,
    });
    if (error) return null;
    return typeof data === 'number' ? data : null;
  } catch {
    return null;
  }
}

export async function fetchUserPostComments(postId: string): Promise<UserPostComment[]> {
  try {
    const { data } = await supabase
      .from('user_post_comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .limit(100);
    return (data as UserPostComment[]) || [];
  } catch {
    return [];
  }
}

export async function addUserPostComment(params: {
  postId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  content: string;
}): Promise<{ data?: UserPostComment; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('user_post_comments')
      .insert({
        post_id: params.postId,
        user_id: params.userId,
        user_name: params.userName,
        user_avatar_url: params.userAvatarUrl || null,
        content: params.content.trim(),
      })
      .select()
      .single();
    if (error) return { error: error.message };
    return { data: data as UserPostComment };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur envoi commentaire' };
  }
}

export async function deleteUserPostComment(commentId: string): Promise<{ error?: string }> {
  try {
    const { error } = await supabase.from('user_post_comments').delete().eq('id', commentId);
    if (error) return { error: error.message };
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur suppression commentaire' };
  }
}

