import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera,
  Eye,
  Filter,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Radio,
  Search,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchActiveStatuses,
  fetchUserPosts,
  formatRelativeTime,
  getStatusBgClass,
  groupStatusesByUser,
  isUserOnline,
  sendDirectChatMessage,
  USER_POST_CATEGORIES,
} from '../lib/socialHub';
import { PageExitArrow } from '../components/PageExitArrow';
import { UserAvatar } from '../components/UserAvatar';
import { UserProfileModal } from '../components/UserProfileModal';
import {
  CreateStatusModal,
  StatusViewerModal,
} from '../components/StatusBarAndModals';
import { CreatePostModal, UserPostCard } from '../components/UserPostsWidgets';
import type {
  MemberDirectoryItem,
  UserPostCategory,
  UserPostItem,
  UserRole,
  UserStatusItem,
} from '../types';

export const CommunityFeedPage: React.FC = () => {
  const { lang, user, profile, isOwner, onlineUserIds } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [members, setMembers] = useState<MemberDirectoryItem[]>([]);
  const [statuses, setStatuses] = useState<UserStatusItem[]>([]);
  const [viewedStatusIds, setViewedStatusIds] = useState<Set<string>>(() => new Set());
  const [posts, setPosts] = useState<UserPostItem[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<UserPostCategory | 'all'>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(
    () => searchParams.get('user')
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [createStatusOpen, setCreateStatusOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);
  const [inspectMember, setInspectMember] = useState<MemberDirectoryItem | null>(null);

  useEffect(() => {
    const paramUser = searchParams.get('user');
    setSelectedUserId(paramUser);
  }, [searchParams]);

  const loadAll = useCallback(async () => {
    try {
      const [dirRes, statusRes, postsRes] = await Promise.all([
        supabase.rpc('list_member_directory'),
        fetchActiveStatuses(user?.id ?? null),
        fetchUserPosts({ currentUserId: user?.id ?? null, limit: 100 }),
      ]);

      if (Array.isArray(dirRes.data)) {
        setMembers(dirRes.data as MemberDirectoryItem[]);
      }
      setStatuses(statusRes.statuses);
      setViewedStatusIds(statusRes.viewedIds);
      setPosts(postsRes.posts);
      setLikedPostIds(postsRes.likedPostIds);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Real-time sync for statuses, posts & comments across ALL users
  useEffect(() => {
    const channel = supabase
      .channel(`community-feed-${user?.id || 'guest'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_statuses' },
        () => {
          fetchActiveStatuses(user?.id ?? null).then((res) => {
            setStatuses(res.statuses);
            setViewedStatusIds(res.viewedIds);
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_posts' },
        () => {
          fetchUserPosts({ currentUserId: user?.id ?? null, limit: 100 }).then((res) => {
            setPosts(res.posts);
            setLikedPostIds(res.likedPostIds);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const memberById = useMemo(() => {
    const map = new Map<string, MemberDirectoryItem>();
    for (const m of members) map.set(m.id, m);
    return map;
  }, [members]);

  const memberLastSeenMap = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    for (const m of members) map[m.id] = m.last_active_at || undefined;
    return map;
  }, [members]);

  const statusGroups = useMemo(
    () => groupStatusesByUser(statuses, viewedStatusIds, user?.id ?? null),
    [statuses, viewedStatusIds, user?.id]
  );

  const statusGroupByUserId = useMemo(() => {
    const map = new Map<string, { index: number; hasUnviewed: boolean; count: number }>();
    statusGroups.forEach((g, idx) => {
      map.set(g.userId, {
        index: idx,
        hasUnviewed: g.hasUnviewed,
        count: g.statuses.length,
      });
    });
    return map;
  }, [statusGroups]);

  const postCountByUser = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of posts) {
      map[p.user_id] = (map[p.user_id] || 0) + 1;
    }
    return map;
  }, [posts]);

  const selectedUserObj = useMemo(() => {
    if (!selectedUserId) return null;
    const fromDir = memberById.get(selectedUserId);
    if (fromDir) return fromDir;
    const fromPost = posts.find((p) => p.user_id === selectedUserId);
    if (fromPost) {
      return {
        id: fromPost.user_id,
        full_name: fromPost.user_name,
        role: fromPost.user_role as UserRole,
        city: fromPost.user_city,
        bio: null,
        avatar_url: fromPost.user_avatar_url,
        is_verified: false,
        is_owner: false,
      } as MemberDirectoryItem;
    }
    return null;
  }, [memberById, posts, selectedUserId]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedUserId && p.user_id !== selectedUserId) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      const hay = `${p.user_name} ${p.user_city} ${p.content} ${p.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, searchQuery, selectedCategory, selectedUserId]);

  const selectMemberFilter = (uid: string | null) => {
    setSelectedUserId(uid);
    if (uid) {
      setSearchParams({ user: uid }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const openProfileForUserId = (uid: string) => {
    const fromDir = memberById.get(uid);
    if (fromDir) {
      setInspectMember(fromDir);
      return;
    }
    const fromPost = posts.find((p) => p.user_id === uid);
    if (fromPost) {
      setInspectMember({
        id: fromPost.user_id,
        full_name: fromPost.user_name,
        role: fromPost.user_role as UserRole,
        city: fromPost.user_city,
        bio: null,
        avatar_url: fromPost.user_avatar_url,
        is_verified: false,
        is_owner: false,
      });
    }
  };

  const handleReplyToStatus = useCallback(
    async (status: UserStatusItem, replyText: string): Promise<boolean> => {
      if (!user) return false;
      const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
      const previewLabel =
        status.media_type === 'video'
          ? status.caption
            ? `🎬 ${status.caption.slice(0, 80)}`
            : lang === 'fr'
            ? '🎬 Statut vidéo'
            : '🎬 Video status'
          : status.media_type === 'image'
          ? status.caption
            ? `📷 ${status.caption.slice(0, 80)}`
            : lang === 'fr'
            ? '📷 Statut photo'
            : '📷 Photo status'
          : `💬 ${status.caption.slice(0, 90)}`;

      const res = await sendDirectChatMessage({
        senderId: user.id,
        senderName,
        recipientId: status.user_id,
        content: replyText,
        replyToStatusId: status.id,
        replyPreview: previewLabel,
      });
      return Boolean(!res.error && res.message);
    },
    [lang, profile?.full_name, user]
  );

  const onlineMembersCount = useMemo(
    () =>
      members.filter((m) => isUserOnline(m.id, m.last_active_at, onlineUserIds)).length,
    [members, onlineUserIds]
  );

  return (
    <div className="w-full flex-1 min-h-full bg-gradient-to-b from-[#F4FBF8] via-[#F8FAFC] to-[#F1F8F5] px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Vibrant Cameroon Community Hero Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#005C46] via-[#007A5E] to-[#082B21] text-white p-5 sm:p-8 shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#FCD116]/20 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-52 h-52 rounded-full bg-[#CE1126]/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <PageExitArrow variant="glass" />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-extrabold text-[#FCD116]">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                {lang === 'fr'
                  ? 'Statuts 24h & Posts de la Communauté'
                  : '24h Statuses & Community Posts'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[11px] font-bold text-emerald-100">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                {onlineMembersCount} {lang === 'fr' ? 'en ligne' : 'online'}
              </span>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-4xl leading-tight">
              {lang === 'fr'
                ? 'Explorez les Statuts & Posts des Membres 🇨🇲'
                : 'View Every Member’s Statuses & Posts 🇨🇲'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/95 leading-relaxed">
              {lang === 'fr'
                ? 'Regardez les statuts texte, photo et vidéo (24h) de tous les utilisateurs, parcourez leurs posts permanents, commentez, aimez ou contactez-les directement en chat !'
                : 'Watch every member’s 24h text, photo, and video statuses, browse permanent community posts, like, comment, or message any author directly!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/auth');
                  return;
                }
                setCreateStatusOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 backdrop-blur-xs cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4 text-[#FCD116]" />
              {lang === 'fr' ? '+ Statut (24h)' : '+ 24h Status'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/auth');
                  return;
                }
                setCreatePostOpen(true);
              }}
              className="px-5 py-2.5 rounded-2xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg cursor-pointer transition-transform hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              {lang === 'fr' ? 'Publier un Post' : 'Create Post'}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 1: ALL USERS' ACTIVE 24H STATUSES (VISUAL STORY CARDS) */}
      <section className="bg-white rounded-3xl border border-emerald-900/10 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
              <Radio className="w-5 h-5 text-[#00A884]" />
              {lang === 'fr'
                ? `Statuts actifs des utilisateurs (${statusGroups.length})`
                : `Active Member Statuses (${statusGroups.length})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'fr'
                ? 'Cliquez sur n’importe quelle carte pour visionner le statut texte, photo ou vidéo en plein écran.'
                : 'Tap any card to watch that member’s text, photo, or video status full-screen.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                navigate('/auth');
                return;
              }
              setCreateStatusOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'fr' ? 'Ajouter mon statut' : 'Add My Status'}
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#007A5E]" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Quick Add Status Story Card */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/auth');
                  return;
                }
                setCreateStatusOpen(true);
              }}
              className="group relative h-44 rounded-2xl border-2 border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 hover:border-[#007A5E] flex flex-col items-center justify-center gap-2 p-3 text-center transition-all cursor-pointer"
            >
              <div className="relative">
                <UserAvatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || user?.email?.split('@')[0] || 'Moi'}
                  size="md"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#007A5E] text-[#FCD116] border-2 border-white flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </div>
              <div className="font-display font-bold text-xs text-slate-900">
                {lang === 'fr' ? 'Mon statut' : 'My Status'}
              </div>
              <div className="text-[10px] text-[#007A5E] font-semibold">
                {lang === 'fr' ? 'Texte • Photo • Vidéo' : 'Text • Photo • Video'}
              </div>
            </button>

            {/* Every User's Active Status Card */}
            {statusGroups.map((group, idx) => {
              const latest = group.statuses[group.statuses.length - 1];
              const online = isUserOnline(
                group.userId,
                memberLastSeenMap[group.userId],
                onlineUserIds
              );
              const isVideo = latest.media_type === 'video';
              const isImage = latest.media_type === 'image' && Boolean(latest.image_url);
              const totalViews = group.statuses.reduce((acc, s) => acc + (s.views_count || 0), 0);

              return (
                <button
                  key={group.userId}
                  type="button"
                  onClick={() => setViewerGroupIndex(idx)}
                  className="group relative h-44 rounded-2xl overflow-hidden border-2 border-emerald-500/70 hover:border-[#007A5E] shadow-sm hover:shadow-lg transition-all cursor-pointer text-left bg-slate-950"
                >
                  {/* Visual Background Preview */}
                  {isImage ? (
                    <img
                      src={latest.image_url!}
                      alt={group.userName}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : isVideo ? (
                    <div className="w-full h-full relative bg-gradient-to-br from-slate-900 via-[#04241B] to-slate-950 flex flex-col items-center justify-center p-3 text-center">
                      <div className="w-11 h-11 rounded-full bg-[#CE1126] text-white flex items-center justify-center shadow-lg mb-1.5 group-hover:scale-110 transition-transform">
                        <Video className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-extrabold text-[#FCD116] uppercase tracking-wider">
                        {lang === 'fr' ? 'Statut Vidéo' : 'Video Status'}
                      </span>
                      {latest.caption && (
                        <span className="text-[10px] text-white/85 line-clamp-2 mt-1">
                          {latest.caption}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`w-full h-full p-3.5 flex items-center justify-center text-center ${getStatusBgClass(
                        latest.bg_style
                      )}`}
                    >
                      <p className="font-display font-bold text-xs text-white line-clamp-4 leading-snug">
                        {latest.caption}
                      </p>
                    </div>
                  )}

                  {/* Top Overlay: Avatar + Status Count */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                    <UserAvatar
                      src={group.userAvatarUrl}
                      name={group.userName}
                      size="xs"
                      online={online}
                      statusRing={group.hasUnviewed ? 'unviewed' : 'viewed'}
                    />
                    <span className="px-1.5 py-0.5 rounded-full bg-black/65 backdrop-blur-xs text-[9.5px] font-extrabold text-white inline-flex items-center gap-1">
                      {group.statuses.length > 1 && <span>{group.statuses.length}</span>}
                      <Eye className="w-2.5 h-2.5 text-[#FCD116]" />
                      <span>{totalViews}</span>
                    </span>
                  </div>

                  {/* Bottom Gradient Overlay: Author Name & Time */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2.5 pt-6">
                    <div className="text-[11px] font-extrabold text-white truncate">
                      {group.userId === user?.id
                        ? lang === 'fr'
                          ? 'Moi'
                          : 'Me'
                        : group.userName}
                    </div>
                    <div className="text-[9.5px] text-emerald-200 font-medium">
                      {formatRelativeTime(group.latestAt, lang)}
                    </div>
                  </div>
                </button>
              );
            })}

            {statusGroups.length === 0 && (
              <div className="col-span-1 sm:col-span-2 md:col-span-3 lg:col-span-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 p-5 flex flex-col justify-center">
                <p className="font-bold text-sm text-slate-800">
                  {lang === 'fr'
                    ? 'Aucun statut actif en ce moment (les statuts durent 24h).'
                    : 'No active 24h statuses right now.'}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {lang === 'fr'
                    ? 'Soyez le premier à partager un statut texte, photo ou vidéo visible par tous les membres !'
                    : 'Be the first to share a text, photo, or video status for all members to see!'}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 2: BROWSE BY MEMBER (VIEW ANY USER'S STATUSES & POSTS) */}
      {members.length > 0 && (
        <section className="bg-white rounded-3xl border border-emerald-900/10 shadow-sm p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#007A5E]" />
              {lang === 'fr'
                ? `Membres inscrits (${members.length}) — Cliquez sur un utilisateur pour voir ses statuts & posts`
                : `Registered Members (${members.length}) — Tap any user to view their statuses & posts`}
            </h2>
            {selectedUserId && (
              <button
                type="button"
                onClick={() => selectMemberFilter(null)}
                className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-[#CE1126] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                {lang === 'fr' ? 'Afficher tous les membres' : 'Show all members'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => selectMemberFilter(null)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                !selectedUserId
                  ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-300'
              }`}
            >
              🇨🇲 {lang === 'fr' ? 'Tous' : 'Everyone'} ({posts.length})
            </button>

            {members.map((m) => {
              const online = isUserOnline(m.id, m.last_active_at, onlineUserIds);
              const statusInfo = statusGroupByUserId.get(m.id);
              const pCount = postCountByUser[m.id] || 0;
              const isSelected = selectedUserId === m.id;

              return (
                <div
                  key={m.id}
                  className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border transition-all ${
                    isSelected
                      ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-sm'
                      : 'bg-slate-50 hover:bg-emerald-50 text-slate-800 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (statusInfo) {
                        setViewerGroupIndex(statusInfo.index);
                      } else {
                        setInspectMember(m);
                      }
                    }}
                    className="shrink-0 cursor-pointer"
                    title={
                      statusInfo
                        ? lang === 'fr'
                          ? 'Voir le statut actif'
                          : 'View active status'
                        : lang === 'fr'
                        ? 'Voir le profil'
                        : 'View profile'
                    }
                  >
                    <UserAvatar
                      src={m.avatar_url}
                      name={m.full_name}
                      size="xs"
                      online={online}
                      statusRing={
                        statusInfo
                          ? statusInfo.hasUnviewed
                            ? 'unviewed'
                            : 'viewed'
                          : 'none'
                      }
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectMemberFilter(isSelected ? null : m.id)}
                    className="text-xs font-bold truncate max-w-[130px] cursor-pointer"
                  >
                    {m.full_name.split(' ')[0]}
                    {pCount > 0 ? ` (${pCount})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectMember(m)}
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold cursor-pointer ${
                      isSelected
                        ? 'bg-white/20 text-white hover:bg-white/30'
                        : 'bg-white text-[#007A5E] border border-emerald-200 hover:bg-emerald-100'
                    }`}
                    title={lang === 'fr' ? 'Ouvrir profil & statuts' : 'Open profile & statuses'}
                  >
                    {lang === 'fr' ? 'Profil' : 'Profile'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: COMMUNITY POSTS FEED (SEARCH + CATEGORIES + REALTIME POSTS) */}
      <section className="space-y-4">
        {/* Selected Member Banner when filtering by one user */}
        {selectedUserObj && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#007A5E] to-[#005C46] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar
                src={selectedUserObj.avatar_url}
                name={selectedUserObj.full_name}
                size="md"
                online={isUserOnline(
                  selectedUserObj.id,
                  selectedUserObj.last_active_at,
                  onlineUserIds
                )}
                statusRing={
                  statusGroupByUserId.has(selectedUserObj.id) ? 'unviewed' : 'none'
                }
              />
              <div className="min-w-0">
                <div className="font-display font-bold text-base truncate">
                  {selectedUserObj.full_name}
                </div>
                <div className="text-xs text-emerald-100 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FCD116]" />
                    {selectedUserObj.city}
                  </span>
                  <span>•</span>
                  <span>
                    {filteredPosts.length} {lang === 'fr' ? 'post(s)' : 'post(s)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {statusGroupByUserId.has(selectedUserObj.id) && (
                <button
                  type="button"
                  onClick={() => {
                    const info = statusGroupByUserId.get(selectedUserObj.id);
                    if (info) setViewerGroupIndex(info.index);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FCD116] text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5" />
                  {lang === 'fr' ? 'Voir ses statuts' : 'View Statuses'}
                </button>
              )}
              {selectedUserObj.id !== user?.id && (
                <button
                  type="button"
                  onClick={() => navigate(`/chat?member=${selectedUserObj.id}`)}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#FCD116]" />
                  {lang === 'fr' ? 'Message' : 'Message'}
                </button>
              )}
              <button
                type="button"
                onClick={() => selectMemberFilter(null)}
                className="px-3 py-2 rounded-xl bg-black/25 hover:bg-black/35 text-white font-bold text-xs cursor-pointer"
              >
                {lang === 'fr' ? 'Tout voir' : 'Show all'}
              </button>
            </div>
          </div>
        )}

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Rechercher un post, un membre, une ville ou un produit...'
                  : 'Search posts, members, city, or items...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 focus:border-[#007A5E] text-sm outline-none shadow-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
              }`}
            >
              ✨ {lang === 'fr' ? 'Tous les posts' : 'All Posts'}
            </button>
            {USER_POST_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {cat.emoji} {lang === 'fr' ? cat.labelFr : cat.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Posts Feed Grid */}
        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#007A5E]" />
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-emerald-900/10 p-10 text-center space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#007A5E] to-[#005C46] text-[#FCD116] flex items-center justify-center mx-auto shadow-md">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="font-display font-bold text-lg text-slate-900">
                {selectedUserObj
                  ? lang === 'fr'
                    ? `${selectedUserObj.full_name} n’a pas encore publié de post.`
                    : `${selectedUserObj.full_name} hasn’t published a post yet.`
                  : lang === 'fr'
                  ? 'Aucun post trouvé dans cette catégorie'
                  : 'No posts found in this category'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {lang === 'fr'
                  ? 'Publiez votre premier post (texte, photo ou vidéo) — tous les membres de CAM-E-ECOSYSTEM pourront le voir, aimer, commenter et vous contacter !'
                  : 'Publish your first post (text, photo, or video) — every CAM-E-ECOSYSTEM member will see it, like, comment, and message you!'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/auth');
                  return;
                }
                setCreatePostOpen(true);
              }}
              className="px-5 py-2.5 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FCD116]" />
              {lang === 'fr' ? 'Publier un Post maintenant' : 'Publish a Post Now'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {filteredPosts.map((post) => {
              const authorOnline = isUserOnline(
                post.user_id,
                memberLastSeenMap[post.user_id],
                onlineUserIds
              );
              const stInfo = statusGroupByUserId.get(post.user_id);

              return (
                <UserPostCard
                  key={post.id}
                  post={post}
                  lang={lang}
                  currentUserId={user?.id ?? null}
                  currentUserName={profile?.full_name || user?.email?.split('@')[0] || 'Membre'}
                  currentUserAvatar={profile?.avatar_url}
                  isOwner={isOwner}
                  isLiked={likedPostIds.has(post.id)}
                  authorOnline={authorOnline}
                  authorHasStatus={Boolean(stInfo)}
                  authorHasUnviewedStatus={Boolean(stInfo?.hasUnviewed)}
                  onLikeToggled={(postId, liked, likesCount) => {
                    setLikedPostIds((prev) => {
                      const next = new Set(prev);
                      if (liked) next.add(postId);
                      else next.delete(postId);
                      return next;
                    });
                    setPosts((prev) =>
                      prev.map((p) => (p.id === postId ? { ...p, likes_count: likesCount } : p))
                    );
                  }}
                  onDeleted={(postId) => {
                    setPosts((prev) => prev.filter((p) => p.id !== postId));
                  }}
                  onCommentCountChanged={(postId, delta) => {
                    setPosts((prev) =>
                      prev.map((p) =>
                        p.id === postId
                          ? { ...p, comments_count: Math.max(0, p.comments_count + delta) }
                          : p
                      )
                    );
                  }}
                  onViewIncremented={(postId, viewsCount) => {
                    setPosts((prev) =>
                      prev.map((p) => (p.id === postId ? { ...p, views_count: viewsCount } : p))
                    );
                  }}
                  onOpenAuthorProfile={openProfileForUserId}
                  onOpenAuthorStatus={(uid) => {
                    const info = statusGroupByUserId.get(uid);
                    if (info !== undefined) setViewerGroupIndex(info.index);
                  }}
                  onMessageAuthor={(uid) => navigate(`/chat?member=${uid}`)}
                  onRequireAuth={() => navigate('/auth')}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Modals */}
      {user && (
        <>
          <CreateStatusModal
            open={createStatusOpen}
            lang={lang}
            userId={user.id}
            userName={profile?.full_name || user.email?.split('@')[0] || 'Membre'}
            userAvatarUrl={profile?.avatar_url}
            userRole={profile?.role}
            userCity={profile?.city}
            onClose={() => setCreateStatusOpen(false)}
            onPublished={(newStatus) => {
              setStatuses((prev) => [...prev, newStatus]);
              fetchUserPosts({ currentUserId: user.id, limit: 100 }).then((res) => {
                setPosts(res.posts);
                setLikedPostIds(res.likedPostIds);
              });
            }}
          />

          <CreatePostModal
            open={createPostOpen}
            lang={lang}
            userId={user.id}
            userName={profile?.full_name || user.email?.split('@')[0] || 'Membre'}
            userAvatarUrl={profile?.avatar_url}
            userRole={profile?.role}
            userCity={profile?.city}
            onClose={() => setCreatePostOpen(false)}
            onPublished={(newPost) => {
              setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== newPost.id)]);
            }}
          />
        </>
      )}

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
        onOpenProfile={openProfileForUserId}
        onReplyToStatus={handleReplyToStatus}
      />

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
        onStartChat={(m) => navigate(`/chat?member=${m.id}`)}
        onViewStatus={(uid) => {
          const info = statusGroupByUserId.get(uid);
          if (info !== undefined) setViewerGroupIndex(info.index);
        }}
        onViewAllPosts={(m) => selectMemberFilter(m.id)}
      />
    </div>
  );
};
