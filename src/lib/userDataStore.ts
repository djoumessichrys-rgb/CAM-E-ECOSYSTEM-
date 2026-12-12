import { supabase } from './supabase';
import { safeStorage } from './safeStorage';
import type {
  ActivityEventType,
  AIMessage,
  ChatConversation,
  DirectConversation,
  OrderItem,
  UserActivityLog,
  UserProfile,
} from '../types';

const SESSION_KEY = 'cam_e_session_id_v1';
const LOCAL_ACTIVITY_KEY = 'cam_e_activity_logs_v1';
const LOCAL_AI_PREFIX = 'cam_e_ai_history_v2_';

export const OWNER_EMAIL = 'djoumessichrys@gmail.com';

export function isOwnerAccount(profile?: UserProfile | null, authEmail?: string | null): boolean {
  const sessionEmail = (authEmail || '').trim().toLowerCase();
  if (!sessionEmail || sessionEmail !== OWNER_EMAIL) return false;
  if (profile && profile.email && profile.email.trim().toLowerCase() !== OWNER_EMAIL) return false;
  return true;
}

export async function deleteUserAccountAsOwner(
  targetUserId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('owner_delete_user_account', {
      target_user_id: targetUserId,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur lors de la suppression du compte',
    };
  }
}

export function getAppSessionId(): string {
  const existing = safeStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const fresh = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  safeStorage.setItem(SESSION_KEY, fresh);
  return fresh;
}

function readLocalActivities(): UserActivityLog[] {
  try {
    const raw = safeStorage.getItem(LOCAL_ACTIVITY_KEY);
    return raw ? (JSON.parse(raw) as UserActivityLog[]) : [];
  } catch {
    return [];
  }
}

export async function logUserActivity(params: {
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  eventType: ActivityEventType;
  domainSlug?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const sessionId = getAppSessionId();
  const entry: UserActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    user_id: params.userId ?? null,
    user_email: params.userEmail ?? null,
    user_name: params.userName ?? null,
    session_id: sessionId,
    event_type: params.eventType,
    domain_slug: params.domainSlug ?? null,
    summary: params.summary.slice(0, 400),
    metadata: params.metadata ?? {},
    created_at: new Date().toISOString(),
  };

  // Always keep immediate local backup (latest 100 entries)
  const local = [entry, ...readLocalActivities()].slice(0, 100);
  safeStorage.setItem(LOCAL_ACTIVITY_KEY, JSON.stringify(local));

  try {
    await supabase.from('user_activity_logs').insert({
      user_id: entry.user_id,
      user_email: entry.user_email,
      user_name: entry.user_name,
      session_id: entry.session_id,
      event_type: entry.event_type,
      domain_slug: entry.domain_slug,
      summary: entry.summary,
      metadata: entry.metadata,
    });

    if (params.userId) {
      await supabase
        .from('profiles')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', params.userId);
    }
  } catch {
    // Offline fallback already saved locally
  }
}

export function loadLocalAIChatHistory(domainSlug: string): AIMessage[] {
  try {
    const raw = safeStorage.getItem(`${LOCAL_AI_PREFIX}${domainSlug}`);
    return raw ? (JSON.parse(raw) as AIMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalAIChatHistory(domainSlug: string, messages: AIMessage[]): void {
  try {
    const trimmed = messages.filter((m) => !m.id.startsWith('welcome-')).slice(-50);
    safeStorage.setItem(`${LOCAL_AI_PREFIX}${domainSlug}`, JSON.stringify(trimmed));
  } catch {
    // ignore quota
  }
}

export async function persistAIChatMessage(params: {
  domainSlug: string;
  role: 'user' | 'assistant';
  content: string;
  userId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  aiModel?: string | null;
  context?: Record<string, unknown>;
}): Promise<void> {
  const sessionId = getAppSessionId();
  try {
    await supabase.from('ai_messages').insert({
      user_id: params.userId ?? null,
      session_id: sessionId,
      user_email: params.userEmail ?? null,
      user_name: params.userName ?? null,
      domain_slug: params.domainSlug,
      role: params.role,
      content: params.content,
      ai_model: params.aiModel ?? null,
      context: params.context ?? {},
    });
  } catch {
    // local history still kept
  }
}

export interface MyUsageSummary {
  aiMessages: AIMessage[];
  activityLogs: UserActivityLog[];
  providerConversations: ChatConversation[];
  directConversations: DirectConversation[];
  orders: OrderItem[];
}

export async function fetchMyUsageSummary(userId: string): Promise<MyUsageSummary> {
  try {
    const [aiRes, actRes, provConvRes, dirConvRes, ordRes] = await Promise.all([
      supabase
        .from('ai_messages')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(80),
      supabase
        .from('user_activity_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(80),
      supabase
        .from('chat_conversations')
        .select('*')
        .eq('user_id', userId)
        .order('last_message_at', { ascending: false })
        .limit(40),
      supabase
        .from('direct_conversations')
        .select('*')
        .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)
        .order('last_message_at', { ascending: false })
        .limit(40),
      supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    return {
      aiMessages: (aiRes.data as AIMessage[]) || [],
      activityLogs:
        actRes.data && actRes.data.length > 0
          ? (actRes.data as UserActivityLog[])
          : readLocalActivities(),
      providerConversations: (provConvRes.data as ChatConversation[]) || [],
      directConversations: (dirConvRes.data as DirectConversation[]) || [],
      orders: (ordRes.data as OrderItem[]) || [],
    };
  } catch {
    return {
      aiMessages: [],
      activityLogs: readLocalActivities(),
      providerConversations: [],
      directConversations: [],
      orders: [],
    };
  }
}
