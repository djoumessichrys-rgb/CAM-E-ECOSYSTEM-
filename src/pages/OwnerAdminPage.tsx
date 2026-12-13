import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BadgeCheck,
  Bot,
  CheckCircle2,
  CreditCard,
  Crown,
  Download,
  Eye,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatFCFA, getRoleMeta, supabase, USER_ROLES } from '../lib/supabase';
import { deleteUserAccountAsOwner, OWNER_EMAIL } from '../lib/userDataStore';
import { OwnerPublicationsPanel } from '../components/OwnerPublicationsPanel';
import { UserAvatar } from '../components/UserAvatar';
import type {
  AIMessage,
  ChatMessage,
  DirectConversation,
  DirectMessage,
  OrderItem,
  UserActivityLog,
  UserProfile,
  UserRole,
} from '../types';

interface ProviderConvRow {
  id: string;
  user_id: string;
  provider_id: string;
  domain_slug: string;
  last_message: string | null;
  last_message_at: string;
  chat_messages?: ChatMessage[];
}

export const OwnerAdminPage: React.FC = () => {
  const {
    lang,
    user,
    isOwner,
    domains,
    providers,
    refreshPublications,
    refreshNotifications,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'publications' | 'users' | 'ai' | 'chats' | 'orders' | 'activity'
  >('overview');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Full Owner Datasets (secured by Postgres RLS is_app_owner())
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [allAiMessages, setAllAiMessages] = useState<AIMessage[]>([]);
  const [allDirectConvs, setAllDirectConvs] = useState<DirectConversation[]>([]);
  const [allDirectMsgs, setAllDirectMsgs] = useState<DirectMessage[]>([]);
  const [allProviderConvs, setAllProviderConvs] = useState<ProviderConvRow[]>([]);
  const [allOrders, setAllOrders] = useState<OrderItem[]>([]);
  const [allActivities, setAllActivities] = useState<UserActivityLog[]>([]);

  // Search & Filter states
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [aiSearch, setAiSearch] = useState('');
  const [aiDomainFilter, setAiDomainFilter] = useState('all');
  const [chatSubTab, setChatSubTab] = useState<'direct' | 'provider'>('direct');
  const [selectedDirectConvId, setSelectedDirectConvId] = useState<string | null>(null);
  const [selectedProvConvId, setSelectedProvConvId] = useState<string | null>(null);
  const [activitySearch, setActivitySearch] = useState('');

  // Selected User Dossier Modal/Drawer
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('client');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editVerified, setEditVerified] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Permanent User Removal Modal State
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [globalNotice, setGlobalNotice] = useState<string | null>(null);

  const loadAllOwnerData = useCallback(async () => {
    if (!user || !isOwner) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const [profRes, aiRes, dirConvRes, dirMsgRes, provConvRes, ordRes, actRes] =
        await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('ai_messages').select('*').order('created_at', { ascending: false }).limit(250),
          supabase
            .from('direct_conversations')
            .select('*')
            .order('last_message_at', { ascending: false })
            .limit(100),
          supabase
            .from('direct_messages')
            .select('*')
            .order('created_at', { ascending: true })
            .limit(400),
          supabase
            .from('chat_conversations')
            .select('*, chat_messages(*)')
            .order('last_message_at', { ascending: false })
            .limit(100),
          supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
          supabase
            .from('user_activity_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(300),
        ]);

      if (profRes.error) {
        setErrorMsg(profRes.error.message);
      } else {
        setAllProfiles((profRes.data as UserProfile[]) || []);
      }
      if (!aiRes.error) setAllAiMessages((aiRes.data as AIMessage[]) || []);
      if (!dirConvRes.error) setAllDirectConvs((dirConvRes.data as DirectConversation[]) || []);
      if (!dirMsgRes.error) setAllDirectMsgs((dirMsgRes.data as DirectMessage[]) || []);
      if (!provConvRes.error) setAllProviderConvs((provConvRes.data as ProviderConvRow[]) || []);
      if (!ordRes.error) setAllOrders((ordRes.data as OrderItem[]) || []);
      if (!actRes.error) setAllActivities((actRes.data as UserActivityLog[]) || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur chargement données propriétaire');
    } finally {
      setLoading(false);
    }
  }, [isOwner, user]);

  useEffect(() => {
    loadAllOwnerData();
  }, [loadAllOwnerData]);

  const openUserDossier = (u: UserProfile) => {
    setSelectedUser(u);
    setEditRole(u.role);
    setEditStatus(u.account_status || 'active');
    setEditVerified(Boolean(u.is_verified));
    setEditNotes(u.owner_notes || '');
  };

  const handleSaveUserControls = async () => {
    if (!selectedUser) return;
    setSavingUser(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          role: editRole,
          account_status: editStatus,
          is_verified: editVerified,
          owner_notes: editNotes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedUser.id);

      if (!error) {
        const updated: UserProfile = {
          ...selectedUser,
          role: editRole,
          account_status: editStatus,
          is_verified: editVerified,
          owner_notes: editNotes,
        };
        setSelectedUser(updated);
        setAllProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setSaveToast(
          lang === 'fr' ? 'Compte mis à jour avec succès !' : 'Account updated successfully!'
        );
        setTimeout(() => setSaveToast(null), 2600);
      }
    } finally {
      setSavingUser(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderItem['status']) => {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (!error) {
      setAllOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    }
  };

  const handleExportAllPlatformData = () => {
    const dump = {
      exported_at: new Date().toISOString(),
      exported_by: user?.email,
      platform: 'CAM-E-ECOSYSTEM Owner Export',
      counts: {
        users: allProfiles.length,
        ai_messages: allAiMessages.length,
        direct_conversations: allDirectConvs.length,
        direct_messages: allDirectMsgs.length,
        provider_conversations: allProviderConvs.length,
        orders: allOrders.length,
        activity_logs: allActivities.length,
      },
      profiles: allProfiles,
      ai_messages: allAiMessages,
      direct_conversations: allDirectConvs,
      direct_messages: allDirectMsgs,
      provider_conversations: allProviderConvs,
      orders: allOrders,
      activity_logs: allActivities,
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cam-e-ecosystem-OWNER-BACKUP-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredProfiles = useMemo(() => {
    const q = userSearch.toLowerCase().trim();
    return allProfiles.filter((p) => {
      if (roleFilter !== 'all' && p.role !== roleFilter) return false;
      if (!q) return true;
      return `${p.full_name} ${p.email} ${p.city} ${p.phone || ''} ${p.role}`
        .toLowerCase()
        .includes(q);
    });
  }, [allProfiles, roleFilter, userSearch]);

  const filteredAiMessages = useMemo(() => {
    const q = aiSearch.toLowerCase().trim();
    return allAiMessages.filter((m) => {
      if (aiDomainFilter !== 'all' && m.domain_slug !== aiDomainFilter) return false;
      if (!q) return true;
      return `${m.content} ${m.user_email || ''} ${m.user_name || ''} ${m.domain_slug || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [aiDomainFilter, aiSearch, allAiMessages]);

  const filteredActivities = useMemo(() => {
    const q = activitySearch.toLowerCase().trim();
    if (!q) return allActivities;
    return allActivities.filter((a) =>
      `${a.event_type} ${a.summary} ${a.user_email || ''} ${a.user_name || ''} ${a.domain_slug || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [activitySearch, allActivities]);

  const totalRevenueFCFA = useMemo(
    () => allOrders.reduce((acc, o) => acc + (Number(o.amount_fcfa) || 0), 0),
    [allOrders]
  );

  const profileById = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    for (const p of allProfiles) map[p.id] = p;
    return map;
  }, [allProfiles]);

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget || deletingUser) return;
    setDeletingUser(true);
    setErrorMsg(null);
    try {
      const result = await deleteUserAccountAsOwner(deleteTarget.id);
      if (!result.ok) {
        setErrorMsg(
          result.error ||
            (lang === 'fr'
              ? 'Échec de la suppression du compte.'
              : 'Failed to delete user account.')
        );
        return;
      }

      const deletedId = deleteTarget.id;
      const deletedEmail = (deleteTarget.email || '').toLowerCase();
      setAllProfiles((prev) => prev.filter((p) => p.id !== deletedId));
      setAllAiMessages((prev) =>
        prev.filter(
          (m) =>
            m.user_id !== deletedId && (m.user_email || '').toLowerCase() !== deletedEmail
        )
      );
      setAllDirectConvs((prev) =>
        prev.filter((c) => c.participant_a !== deletedId && c.participant_b !== deletedId)
      );
      setAllDirectMsgs((prev) => prev.filter((m) => m.sender_id !== deletedId));
      setAllProviderConvs((prev) => prev.filter((c) => c.user_id !== deletedId));
      setAllOrders((prev) => prev.filter((o) => o.user_id !== deletedId));
      setAllActivities((prev) =>
        prev.filter(
          (a) =>
            a.user_id !== deletedId && (a.user_email || '').toLowerCase() !== deletedEmail
        )
      );

      if (selectedUser?.id === deletedId) setSelectedUser(null);
      setDeleteTarget(null);
      setGlobalNotice(
        lang === 'fr'
          ? `Le compte "${deleteTarget.full_name}" (${deleteTarget.email}) et toutes ses données ont été supprimés définitivement.`
          : `Account "${deleteTarget.full_name}" (${deleteTarget.email}) and all associated data have been permanently deleted.`
      );
      setTimeout(() => setGlobalNotice(null), 5000);
    } finally {
      setDeletingUser(false);
    }
  };

  // --- STEALTH SECURITY GATE: Silent redirect for anyone except the exclusive owner ---
  if (!user || !isOwner) {
    return <Navigate to="/" replace />;
  }

  // --- Selected User Dossier Data ---
  const selectedUserAi = selectedUser
    ? allAiMessages.filter(
        (m) => m.user_id === selectedUser.id || m.user_email === selectedUser.email
      )
    : [];
  const selectedUserOrders = selectedUser
    ? allOrders.filter((o) => o.user_id === selectedUser.id)
    : [];
  const selectedUserActs = selectedUser
    ? allActivities.filter(
        (a) => a.user_id === selectedUser.id || a.user_email === selectedUser.email
      )
    : [];
  const selectedUserDirectConvs = selectedUser
    ? allDirectConvs.filter(
        (c) => c.participant_a === selectedUser.id || c.participant_b === selectedUser.id
      )
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-16 space-y-6">
      {/* Owner Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-[#0E3126] to-[#6E0D18] text-white p-6 sm:p-7 shadow-xl border border-[#FCD116]/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FCD116] text-slate-950 flex items-center justify-center shrink-0 shadow-lg">
              <Crown className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FCD116] text-slate-950 uppercase tracking-wider">
                  OWNER PRIVILEGED ACCESS
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  RLS Enforced: {OWNER_EMAIL}
                </span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-1">
                {lang === 'fr'
                  ? 'Centre de Contrôle Propriétaire'
                  : 'Owner Command Center'}
              </h1>
              <p className="text-xs sm:text-sm text-white/80 mt-0.5">
                {lang === 'fr'
                  ? 'Supervision complète des comptes, données utilisateurs, chats IA, chats membres/prestataires, commandes FCFA et journaux d’activité.'
                  : 'Complete oversight of user accounts, stored data, AI logs, member & provider chats, FCFA orders, and platform audit logs.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAllOwnerData}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {lang === 'fr' ? 'Actualiser' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={handleExportAllPlatformData}
              className="px-4 py-2.5 rounded-xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {lang === 'fr' ? 'Exporter Tout (JSON)' : 'Export All (JSON)'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', icon: Shield, label: lang === 'fr' ? 'Vue Globale' : 'Overview' },
            {
              id: 'publications',
              icon: Megaphone,
              label: lang === 'fr' ? 'Publications & Alertes' : 'Publications & Alerts',
            },
            {
              id: 'users',
              icon: Users,
              label: `${lang === 'fr' ? 'Utilisateurs' : 'Users'} (${allProfiles.length})`,
            },
            {
              id: 'ai',
              icon: Bot,
              label: `${lang === 'fr' ? 'Logs Super IA' : 'Super AI Logs'} (${allAiMessages.length})`,
            },
            {
              id: 'chats',
              icon: MessageCircle,
              label: `${lang === 'fr' ? 'Tous les Chats' : 'All Chats'} (${
                allDirectConvs.length + allProviderConvs.length
              })`,
            },
            {
              id: 'orders',
              icon: CreditCard,
              label: `${lang === 'fr' ? 'Commandes FCFA' : 'Orders'} (${allOrders.length})`,
            },
            {
              id: 'activity',
              icon: Activity,
              label: `${lang === 'fr' ? 'Activités' : 'Activity'} (${allActivities.length})`,
            },
          ].map((tabItem) => {
            const Icon = tabItem.icon;
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id as typeof activeTab)}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FCD116] text-slate-950 shadow-sm'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tabItem.label}
              </button>
            );
          })}
        </div>
      </div>

      {globalNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#005C46] text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {globalNotice}
          </span>
          <button
            type="button"
            onClick={() => setGlobalNotice(null)}
            className="p-1 hover:bg-emerald-100 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#007A5E]" />
                {lang === 'fr' ? 'Comptes Inscrits' : 'Registered Accounts'}
              </div>
              <div className="font-display font-extrabold text-3xl text-[#0F1A17] mt-2">
                {allProfiles.length}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                {allProfiles.filter((p) => (p.account_status || 'active') === 'active').length}{' '}
                {lang === 'fr' ? 'actifs' : 'active'}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-[#007A5E]" />
                {lang === 'fr' ? 'Messages Super IA' : 'Super AI Messages'}
              </div>
              <div className="font-display font-extrabold text-3xl text-[#0F1A17] mt-2">
                {allAiMessages.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {domains.length} {lang === 'fr' ? 'domaines actifs' : 'active domains'}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-amber-600" />
                {lang === 'fr' ? 'Discussions Plateforme' : 'Platform Chats'}
              </div>
              <div className="font-display font-extrabold text-3xl text-[#0F1A17] mt-2">
                {allDirectConvs.length + allProviderConvs.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {allDirectMsgs.length} {lang === 'fr' ? 'msg membres' : 'member msgs'}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs">
              <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#CE1126]" />
                {lang === 'fr' ? 'Volume Commandes' : 'Orders Volume'}
              </div>
              <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#007A5E] mt-2">
                {formatFCFA(totalRevenueFCFA, lang)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {allOrders.length} {lang === 'fr' ? 'commandes MoMo/OM' : 'MoMo/OM orders'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Latest Users */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#0F1A17]">
                  {lang === 'fr' ? 'Derniers Utilisateurs Inscrits' : 'Recently Joined Users'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="text-xs font-bold text-[#007A5E] hover:underline cursor-pointer"
                >
                  {lang === 'fr' ? 'Voir tout →' : 'View all →'}
                </button>
              </div>
              <div className="space-y-2">
                {allProfiles.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 truncate">
                        {p.full_name}
                        {p.is_owner && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        {p.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#007A5E] shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {p.email} • {p.city}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openUserDossier(p)}
                      className="px-3 py-1.5 rounded-xl bg-[#007A5E] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {lang === 'fr' ? 'Inspecter' : 'Inspect'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Latest Live Activity */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#0F1A17]">
                  {lang === 'fr' ? 'Flux d’Activité en Direct' : 'Live Activity Feed'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className="text-xs font-bold text-[#007A5E] hover:underline cursor-pointer"
                >
                  {lang === 'fr' ? 'Journal complet →' : 'Full log →'}
                </button>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {allActivities.slice(0, 10).map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#007A5E] uppercase text-[10px]">
                        {act.event_type.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(act.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-800 font-medium mt-0.5">{act.summary}</p>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {act.user_name || act.user_email || 'Visiteur'}
                    </div>
                  </div>
                ))}
                {allActivities.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    {lang === 'fr' ? 'Aucune activité enregistrée.' : 'No activity logged yet.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL USERS & ACCOUNTS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Rechercher par nom, email, téléphone, ville...'
                    : 'Search by name, email, phone, city...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white outline-none focus:border-[#007A5E]"
            >
              <option value="all">
                {lang === 'fr' ? 'Tous les rôles' : 'All roles'} ({allProfiles.length})
              </option>
              {USER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.emoji} {lang === 'fr' ? r.label_fr : r.label_en}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">{lang === 'fr' ? 'Utilisateur' : 'User'}</th>
                  <th className="py-3 px-3">{lang === 'fr' ? 'Contact' : 'Contact'}</th>
                  <th className="py-3 px-3">{lang === 'fr' ? 'Rôle & Ville' : 'Role & City'}</th>
                  <th className="py-3 px-3">{lang === 'fr' ? 'Statut' : 'Status'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'fr' ? 'Dossier' : 'Dossier'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProfiles.map((p) => {
                  const rm = getRoleMeta(p.role);
                  const suspended = p.account_status === 'suspended';
                  return (
                    <tr key={p.id} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar src={p.avatar_url} name={p.full_name} size="sm" />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {p.full_name}
                              {p.is_owner && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                              {p.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-[#007A5E]" />}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">{p.id.slice(0, 8)}...</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-xs text-slate-800">{p.email}</div>
                        <div className="text-[11px] text-slate-500">{p.phone || '—'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-[#005C46] font-bold text-[11px]">
                          {rm.emoji} {lang === 'fr' ? rm.label_fr : rm.label_en}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">{p.city}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            suspended
                              ? 'bg-rose-100 text-[#CE1126]'
                              : 'bg-emerald-100 text-[#005C46]'
                          }`}
                        >
                          {suspended ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          {suspended
                            ? lang === 'fr'
                              ? 'Suspendu'
                              : 'Suspended'
                            : lang === 'fr'
                            ? 'Actif'
                            : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserDossier(p)}
                            className="px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {lang === 'fr' ? 'Ouvrir & Gérer' : 'Inspect & Manage'}
                          </button>
                          {!p.is_owner && (p.email || '').toLowerCase() !== OWNER_EMAIL && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              title={
                                lang === 'fr'
                                  ? 'Supprimer définitivement ce compte'
                                  : 'Permanently delete this user account'
                              }
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-[#CE1126] text-[#CE1126] hover:text-white border border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ALL SUPER AI LOGS */}
      {activeTab === 'ai' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={aiSearch}
                onChange={(e) => setAiSearch(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Filtrer les questions/réponses IA (mot-clé, email, domaine)...'
                    : 'Filter AI prompts/replies (keyword, email, domain)...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
              />
            </div>
            <select
              value={aiDomainFilter}
              onChange={(e) => setAiDomainFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white outline-none"
            >
              <option value="all">{lang === 'fr' ? 'Tous les domaines' : 'All domains'}</option>
              {domains.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {lang === 'fr' ? d.name_fr : d.name_en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {filteredAiMessages.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border text-xs ${
                  m.role === 'user'
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                        m.role === 'user'
                          ? 'bg-[#007A5E] text-white'
                          : 'bg-slate-800 text-[#FCD116]'
                      }`}
                    >
                      {m.role === 'user' ? 'USER' : 'SUPER AI'}
                    </span>
                    <span className="font-bold text-slate-900">
                      {m.user_name || m.user_email || `Visiteur (${m.session_id?.slice(0, 12) || 'anon'})`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-600">
                      {m.domain_slug}
                    </span>
                    {m.ai_model && (
                      <span className="text-[10px] font-mono text-slate-400">{m.ai_model}</span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(m.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-slate-800 whitespace-pre-wrap leading-relaxed line-clamp-6">
                  {m.content}
                </p>
              </div>
            ))}
            {filteredAiMessages.length === 0 && (
              <p className="text-center text-sm text-slate-500 py-10">
                {lang === 'fr' ? 'Aucun message IA trouvé.' : 'No AI messages found.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ALL PLATFORM CHATS (USER-TO-USER + PROVIDER) */}
      {activeTab === 'chats' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setChatSubTab('direct')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                chatSubTab === 'direct'
                  ? 'bg-[#007A5E] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lang === 'fr' ? 'Chats entre Membres' : 'Direct User Chats'} ({allDirectConvs.length})
            </button>
            <button
              type="button"
              onClick={() => setChatSubTab('provider')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                chatSubTab === 'provider'
                  ? 'bg-[#007A5E] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lang === 'fr' ? 'Chats Prestataires' : 'Provider Chats'} ({allProviderConvs.length})
            </button>
          </div>

          {chatSubTab === 'direct' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[380px]">
              <div className="lg:col-span-5 space-y-2 max-h-[460px] overflow-y-auto">
                {allDirectConvs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    {lang === 'fr'
                      ? 'Aucune conversation directe entre membres pour l’instant.'
                      : 'No direct member-to-member chats yet.'}
                  </p>
                ) : (
                  allDirectConvs.map((c) => {
                    const nameA =
                      c.participant_a_name ||
                      profileById[c.participant_a]?.full_name ||
                      c.participant_a.slice(0, 8);
                    const nameB =
                      c.participant_b_name ||
                      profileById[c.participant_b]?.full_name ||
                      c.participant_b.slice(0, 8);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedDirectConvId(c.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                          selectedDirectConvId === c.id
                            ? 'bg-emerald-50 border-[#007A5E]'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-bold text-xs text-slate-900">
                          {nameA} ↔ {nameB}
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-1">
                          {c.last_message || '—'}
                        </p>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {new Date(c.last_message_at).toLocaleString()}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50 p-4 max-h-[460px] overflow-y-auto space-y-2.5">
                {!selectedDirectConvId ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    {lang === 'fr'
                      ? 'Sélectionnez une conversation à gauche pour lire l’historique complet.'
                      : 'Select a conversation on the left to inspect its full message thread.'}
                  </p>
                ) : (
                  allDirectMsgs
                    .filter((m) => m.conversation_id === selectedDirectConvId)
                    .map((m) => (
                      <div key={m.id} className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                        <div className="flex justify-between text-[11px] font-bold text-[#007A5E]">
                          <span>{m.sender_name}</span>
                          <span className="text-slate-400 font-normal">
                            {new Date(m.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-800 mt-1 whitespace-pre-wrap">{m.content}</p>
                      </div>
                    ))
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[380px]">
              <div className="lg:col-span-5 space-y-2 max-h-[460px] overflow-y-auto">
                {allProviderConvs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    {lang === 'fr' ? 'Aucune conversation prestataire.' : 'No provider chats yet.'}
                  </p>
                ) : (
                  allProviderConvs.map((c) => {
                    const uName = profileById[c.user_id]?.full_name || c.user_id.slice(0, 8);
                    const pName =
                      providers.find((p) => p.id === c.provider_id)?.name || c.domain_slug;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedProvConvId(c.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                          selectedProvConvId === c.id
                            ? 'bg-emerald-50 border-[#007A5E]'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-bold text-xs text-slate-900">
                          {uName} → {pName}
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-1">
                          {c.last_message || '—'}
                        </p>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {c.domain_slug} • {new Date(c.last_message_at).toLocaleString()}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50 p-4 max-h-[460px] overflow-y-auto space-y-2.5">
                {!selectedProvConvId ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    {lang === 'fr'
                      ? 'Sélectionnez un échange prestataire pour afficher les messages.'
                      : 'Select a provider chat to view messages.'}
                  </p>
                ) : (
                  (
                    allProviderConvs.find((c) => c.id === selectedProvConvId)?.chat_messages || []
                  ).map((m) => (
                    <div key={m.id} className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                      <div className="flex justify-between text-[11px] font-bold text-[#007A5E]">
                        <span>
                          {m.sender_name} ({m.sender_type})
                        </span>
                        <span className="text-slate-400 font-normal">
                          {new Date(m.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-800 mt-1 whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ALL FCFA ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
          {allOrders.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-10">
              {lang === 'fr' ? 'Aucune commande enregistrée.' : 'No orders recorded yet.'}
            </p>
          ) : (
            allOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#005C46]">
                      {ord.reference}
                    </span>
                    <span className="font-bold text-xs text-slate-800">{ord.customer_name}</span>
                    <span className="text-xs text-slate-500">({ord.customer_phone})</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{ord.service_title}</div>
                  <div className="text-xs text-slate-500">
                    {ord.provider_name} • {ord.city} • {ord.payment_method} •{' '}
                    {new Date(ord.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="font-display font-extrabold text-base text-[#007A5E]">
                    {formatFCFA(ord.amount_fcfa, lang)}
                  </div>
                  <select
                    value={ord.status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(ord.id, e.target.value as OrderItem['status'])
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="paid">paid</option>
                    <option value="pending">pending</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: FULL ACTIVITY STREAM */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={activitySearch}
              onChange={(e) => setActivitySearch(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Rechercher une activité (type, utilisateur, domaine, détail)...'
                  : 'Search activity logs (event, user, domain, summary)...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
            />
          </div>

          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
            {filteredActivities.map((act) => (
              <div
                key={act.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#005C46] uppercase">
                      {act.event_type.replace('_', ' ')}
                    </span>
                    <span className="font-bold text-slate-900">
                      {act.user_name || act.user_email || 'Visiteur'}
                    </span>
                    {act.domain_slug && (
                      <span className="text-[11px] text-slate-500">• {act.domain_slug}</span>
                    )}
                  </div>
                  <p className="text-slate-700">{act.summary}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(act.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: OWNER-ONLY PUBLICATIONS, PUBLICITY & BROADCAST NOTIFICATIONS */}
      {activeTab === 'publications' && user && (
        <OwnerPublicationsPanel
          lang={lang}
          ownerId={user.id}
          domains={domains}
          users={allProfiles}
          onRefreshPublic={refreshPublications}
          onRefreshNotifications={refreshNotifications}
        />
      )}

      {/* USER INSPECTION DOSSIER & MANAGEMENT DRAWER */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="sticky top-0 z-10 bg-slate-950 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  src={selectedUser.avatar_url}
                  name={selectedUser.full_name}
                  size="md"
                  className="ring-2 ring-[#FCD116]"
                />
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-base truncate flex items-center gap-1.5">
                    {selectedUser.full_name}
                    {selectedUser.is_owner && <Crown className="w-4 h-4 text-[#FCD116]" />}
                  </h2>
                  <p className="text-xs text-slate-300 truncate">{selectedUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Contact & Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#007A5E]" />
                  <span className="truncate font-semibold">{selectedUser.email}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#007A5E]" />
                  <span className="font-semibold">{selectedUser.phone || '—'}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#007A5E]" />
                  <span className="font-semibold">{selectedUser.city}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500">
                    {lang === 'fr' ? 'Inscrit le : ' : 'Joined: '}
                  </span>
                  <span className="font-semibold">
                    {selectedUser.created_at
                      ? new Date(selectedUser.created_at).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Owner Management Controls */}
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-4">
                <h3 className="font-display font-bold text-sm text-amber-950 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#007A5E]" />
                  {lang === 'fr'
                    ? 'Actions Privilégiées Propriétaire sur ce Compte'
                    : 'Owner Privileged Controls on this Account'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Rôle du compte' : 'Account Role'}
                    </label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold outline-none"
                    >
                      {USER_ROLES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.emoji} {lang === 'fr' ? r.label_fr : r.label_en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {lang === 'fr' ? 'Statut du compte' : 'Account Status'}
                    </label>
                    <select
                      value={editStatus}
                      disabled={Boolean(selectedUser.is_owner)}
                      onChange={(e) => setEditStatus(e.target.value as 'active' | 'suspended')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold outline-none disabled:opacity-60"
                    >
                      <option value="active">{lang === 'fr' ? '✅ Actif' : '✅ Active'}</option>
                      <option value="suspended">
                        {lang === 'fr' ? '⛔ Suspendu' : '⛔ Suspended'}
                      </option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editVerified}
                    onChange={(e) => setEditVerified(e.target.checked)}
                    className="w-4 h-4 accent-[#007A5E]"
                  />
                  {lang === 'fr'
                    ? 'Compte Vérifié CAM-E-ECOSYSTEM (badge certifié)'
                    : 'Verified CAM-E-ECOSYSTEM Account (certified badge)'}
                </label>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'fr'
                      ? 'Notes internes privées (visibles uniquement par le propriétaire)'
                      : 'Private owner notes (visible only to owner)'}
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder={
                      lang === 'fr'
                        ? 'Ex: Partenaire vérifié Douala, VIP...'
                        : 'E.g. Verified Douala partner, VIP...'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {saveToast ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#007A5E]">
                      <CheckCircle2 className="w-4 h-4" />
                      {saveToast}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={handleSaveUserControls}
                    disabled={savingUser}
                    className="px-4 py-2 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs cursor-pointer"
                  >
                    {savingUser
                      ? '...'
                      : lang === 'fr'
                      ? 'Enregistrer les modifications'
                      : 'Save Account Changes'}
                  </button>
                </div>
              </div>

              {/* Danger Zone: Permanent Account Deletion (never shown for Owner's own account) */}
              {!selectedUser.is_owner &&
                (selectedUser.email || '').toLowerCase() !== OWNER_EMAIL && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-display font-bold text-xs text-[#CE1126] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        {lang === 'fr'
                          ? 'Supprimer définitivement ce compte utilisateur'
                          : 'Permanently Remove This User Account'}
                      </h4>
                      <p className="text-[11px] text-rose-900/80 mt-0.5">
                        {lang === 'fr'
                          ? 'Efface le compte Auth, le profil, les chats, les messages IA, les commandes et tout l’historique.'
                          : 'Permanently erases the Auth login, profile, chats, AI history, orders, and activity logs.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selectedUser)}
                      className="shrink-0 px-4 py-2 rounded-xl bg-[#CE1126] hover:bg-[#A50D1E] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {lang === 'fr' ? 'Supprimer le compte' : 'Remove Account'}
                    </button>
                  </div>
                )}

              {/* User Data Summary Stats */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-display font-extrabold text-lg text-[#007A5E]">
                    {selectedUserAi.length}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">AI Msgs</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-display font-extrabold text-lg text-amber-600">
                    {selectedUserDirectConvs.length}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Chats</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-display font-extrabold text-lg text-[#CE1126]">
                    {selectedUserOrders.length}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Orders</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-display font-extrabold text-lg text-slate-900">
                    {selectedUserActs.length}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">Logs</div>
                </div>
              </div>

              {/* User Recent AI History */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  {lang === 'fr' ? 'Historique Super IA de cet utilisateur' : 'User Super AI History'}
                </h4>
                {selectedUserAi.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {lang === 'fr' ? 'Aucun échange IA.' : 'No AI messages.'}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {selectedUserAi.slice(0, 12).map((m) => (
                      <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <span className="font-bold text-[#007A5E] uppercase text-[10px]">
                          {m.role} • {m.domain_slug}
                        </span>
                        <p className="text-slate-700 line-clamp-2 mt-0.5">{m.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* User Recent Activity */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  {lang === 'fr' ? 'Activités récentes' : 'Recent Activity'}
                </h4>
                {selectedUserActs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {lang === 'fr' ? 'Aucune activité enregistrée.' : 'No activity yet.'}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {selectedUserActs.slice(0, 15).map((a) => (
                      <div
                        key={a.id}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between gap-2"
                      >
                        <span>
                          <strong className="text-[#007A5E]">{a.event_type}:</strong> {a.summary}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(a.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM PERMANENT ACCOUNT DELETION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-rose-200 overflow-hidden">
            <div className="bg-[#CE1126] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#FCD116]" />
                <h3 className="font-display font-bold text-base">
                  {lang === 'fr'
                    ? 'Confirmer la suppression définitive'
                    : 'Confirm Permanent Account Deletion'}
                </h3>
              </div>
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
                <div className="font-bold text-sm text-slate-900">{deleteTarget.full_name}</div>
                <div className="text-xs font-mono text-rose-800">{deleteTarget.email}</div>
                <div className="text-xs text-slate-600">
                  {deleteTarget.city} • {deleteTarget.role}
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'fr'
                  ? 'Cette action est irréversible. Le compte de cet utilisateur (connexion Supabase Auth, profil, conversations directes, chats prestataires, historique Super IA, commandes et journaux d’activité) sera entièrement supprimé de CAM-E-ECOSYSTEM.'
                  : 'This action is irreversible. This user account (Supabase Auth login, profile, direct chats, provider chats, Super AI history, orders, and activity logs) will be completely erased from CAM-E-ECOSYSTEM.'}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={deletingUser}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={deletingUser}
                  onClick={handleConfirmDeleteUser}
                  className="px-5 py-2.5 rounded-xl bg-[#CE1126] hover:bg-[#A50D1E] disabled:opacity-50 text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {deletingUser
                    ? lang === 'fr'
                      ? 'Suppression...'
                      : 'Deleting...'
                    : lang === 'fr'
                    ? 'Supprimer définitivement'
                    : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
