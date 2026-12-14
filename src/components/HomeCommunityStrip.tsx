import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Eye,
  Film,
  Heart,
  MessageSquare,
  Plus,
  Radio,
  Sparkles,
  Video,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchActiveStatuses,
  fetchUserPosts,
  formatRelativeTime,
  getPostCategoryMeta,
  getStatusBgClass,
  groupStatusesByUser,
  isUserOnline,
  sendDirectChatMessage,
} from '../lib/socialHub';
import { UserAvatar } from './UserAvatar';
import { UserProfileModal } from './UserProfileModal';
import { CreateStatusModal, StatusViewerModal } from './StatusBarAndModals';
import { CreatePostModal } from './UserPostsWidgets';
import type { MemberDirectoryItem, UserPostItem, UserStatusItem } from '../types';

export const HomeCommunityStrip: React.FC = () => {
  const { lang, user, profile, onlineUserIds } = useApp();
  const navigate = useNavigate();

  const [members, setMembers] = useState<MemberDirectoryItem[]>([]);
  const [statuses, setStatuses] = useState<UserStatusItem[]>([]);
  const [viewedIds, setViewedIds] = useState<Set<string>>(() => new Set());
  const [posts, setPosts] = useState<UserPostItem[]>([]);

  const [createStatusOpen, setCreateStatusOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);
  const [inspectMember, setInspectMember] = useState<MemberDirectoryItem | null>(null);

  const loadData = useCallback(async () => {
    const [dirRes, stRes, postRes] = await Promise.all([
      supabase.rpc('list_member_directory'),
      fetchActiveStatuses(user?.id ?? null),
      fetchUserPosts({ currentUserId: user?.id ?? null, limit: 4 }),
    ]);
    if (Array.isArray(dirRes.data)) {
      setMembers(dirRes.data as MemberDirectoryItem[]);
    }
    setStatuses(stRes.statuses);
    setViewedIds(stRes.viewedIds);
    setPosts(postRes.posts);
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const ch = supabase
      .channel(`home-community-${user?.id || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_statuses' }, () => {
        fetchActiveStatuses(user?.id ?? null).then((res) => {
          setStatuses(res.statuses);
          setViewedIds(res.viewedIds);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_posts' }, () => {
        fetchUserPosts({ currentUserId: user?.id ?? null, limit: 4 }).then((res) => {
          setPosts(res.posts);
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [user?.id]);

  const memberLastSeenMap = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    for (const m of members) map[m.id] = m.last_active_at || undefined;
    return map;
  }, [members]);

  const statusGroups = useMemo(
    () => groupStatusesByUser(statuses, viewedIds, user?.id ?? null),
    [statuses, viewedIds, user?.id]
  );

  const statusGroupByUserId = useMemo(() => {
    const map = new Map<string, { index: number; hasUnviewed: boolean }>();
    statusGroups.forEach((g, idx) => {
      map.set(g.userId, { index: idx, hasUnviewed: g.hasUnviewed });
    });
    return map;
  }, [statusGroups]);

  const myGroupIndex = user ? statusGroups.findIndex((g) => g.userId === user.id) : -1;
  const myGroup = myGroupIndex >= 0 ? statusGroups[myGroupIndex] : null;
  const otherStatusGroups = statusGroups
    .map((group, idx) => ({ group, idx }))
    .filter(({ group }) => group.userId !== user?.id);

  const handleReplyToStatus = useCallback(
    async (status: UserStatusItem, replyText: string): Promise<boolean> => {
      if (!user) return false;
      const senderName = profile?.full_name || user.email?.split('@')[0] || 'Membre';
      const previewLabel =
        status.media_type === 'video'
          ? status.caption
            ? `🎬 ${status.caption.slice(0, 80)}`
            : '🎬 Statut vidéo'
          : status.media_type === 'image'
          ? status.caption
            ? `📷 ${status.caption.slice(0, 80)}`
            : '📷 Statut photo'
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
    [profile?.full_name, user]
  );

  return (
    <section className="w-full px-3 sm:px-6 pt-6 sm:pt-8">
      <div className="bg-white rounded-3xl border border-emerald-900/12 shadow-sm overflow-hidden">
        <div className="h-1 w-full cam-tricolore-bar" />

        <div className="p-4 sm:p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#005C46] text-[10.5px] font-extrabold mb-1">
                <Radio className="w-3 h-3 text-[#CE1126] animate-pulse" />
                {lang === 'fr'
                  ? 'COMMUNAUTÉ EN DIRECT • STATUTS 24H & POSTS'
                  : 'LIVE COMMUNITY • 24H STATUSES & POSTS'}
              </span>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#0F1A17]">
                {lang === 'fr'
                  ? 'Statuts & Posts des Utilisateurs'
                  : 'Member Statuses & Posts'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    navigate('/auth');
                    return;
                  }
                  setCreateStatusOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{lang === 'fr' ? '+ Statut' : '+ Status'}</span>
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
                className="px-3 py-1.5 rounded-xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{lang === 'fr' ? 'Publier un Post' : 'New Post'}</span>
              </button>

              <Link
                to="/communaute"
                className="px-3.5 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs"
              >
                <span>{lang === 'fr' ? 'Tout voir' : 'View All'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Active 24h Statuses Strip (Every User Can Tap Any Other User's Status) */}
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/60">
            {/* My Status */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/auth');
                  return;
                }
                if (myGroup) setViewerGroupIndex(myGroupIndex);
                else setCreateStatusOpen(true);
              }}
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-white hover:bg-emerald-50 border border-emerald-300 shadow-2xs transition-colors cursor-pointer"
            >
              <span className="relative inline-flex">
                <UserAvatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || user?.email?.split('@')[0] || 'Moi'}
                  size="sm"
                  statusRing={myGroup ? 'unviewed' : 'none'}
                />
                {!myGroup && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#007A5E] text-white border-2 border-white flex items-center justify-center">
                    <Plus className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[11px] font-extrabold text-slate-900">
                  {lang === 'fr' ? 'Mon statut' : 'My Status'}
                </span>
                <span className="block text-[9.5px] text-[#007A5E] font-semibold">
                  {myGroup
                    ? `${myGroup.statuses.length} ${lang === 'fr' ? 'actif(s)' : 'active'}`
                    : lang === 'fr'
                    ? 'Ajouter (24h)'
                    : 'Add (24h)'}
                </span>
              </span>
            </button>

            {/* Other Users' Active Statuses */}
            {otherStatusGroups.map(({ group, idx }) => {
              const online = isUserOnline(
                group.userId,
                memberLastSeenMap[group.userId],
                onlineUserIds
              );
              const hasVideo = group.statuses.some((s) => s.media_type === 'video');
              return (
                <button
                  key={group.userId}
                  type="button"
                  onClick={() => setViewerGroupIndex(idx)}
                  className="flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-white hover:bg-emerald-100/70 border border-emerald-200 shadow-2xs transition-colors cursor-pointer"
                >
                  <span className="relative inline-flex">
                    <UserAvatar
                      src={group.userAvatarUrl}
                      name={group.userName}
                      size="sm"
                      online={online}
                      statusRing={group.hasUnviewed ? 'unviewed' : 'viewed'}
                    />
                    {hasVideo && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#CE1126] text-white border border-white flex items-center justify-center">
                        <Video className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </span>
                  <span className="text-left leading-tight max-w-[100px]">
                    <span className="block text-[11px] font-bold text-slate-900 truncate">
                      {group.userName.split(' ')[0]}
                    </span>
                    <span className="block text-[9.5px] text-slate-500 truncate">
                      {formatRelativeTime(group.latestAt, lang)}
                    </span>
                  </span>
                </button>
              );
            })}

            {otherStatusGroups.length === 0 && (
              <span className="text-xs text-slate-600 flex items-center gap-1.5 px-1">
                <Sparkles className="w-3.5 h-3.5 text-[#007A5E]" />
                {lang === 'fr'
                  ? 'Les statuts (texte, photo, vidéo) des membres apparaissent ici dès publication !'
                  : 'Member statuses (text, photo, video) appear live right here!'}
              </span>
            )}
          </div>

          {/* Latest Community Posts Preview Grid */}
          {posts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {posts.map((post) => {
                const cat = getPostCategoryMeta(post.category);
                const stInfo = statusGroupByUserId.get(post.user_id);
                const isGrad =
                  post.media_type === 'text' &&
                  post.bg_style &&
                  post.bg_style !== 'plain';

                return (
                  <div
                    key={post.id}
                    className="group rounded-2xl border border-slate-200 hover:border-emerald-300 bg-slate-50/50 hover:bg-white transition-all overflow-hidden flex flex-col"
                  >
                    {/* Author Row */}
                    <div className="p-3 pb-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const found = members.find((m) => m.id === post.user_id);
                          if (found) setInspectMember(found);
                          else navigate(`/communaute?user=${post.user_id}`);
                        }}
                        className="flex items-center gap-2 min-w-0 cursor-pointer text-left"
                      >
                        <UserAvatar
                          src={post.user_avatar_url}
                          name={post.user_name}
                          size="xs"
                          online={isUserOnline(
                            post.user_id,
                            memberLastSeenMap[post.user_id],
                            onlineUserIds
                          )}
                          statusRing={
                            stInfo
                              ? stInfo.hasUnviewed
                                ? 'unviewed'
                                : 'viewed'
                              : 'none'
                          }
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-900 truncate group-hover:text-[#007A5E]">
                            {post.user_name}
                          </div>
                          <div className="text-[9.5px] text-slate-500">
                            {formatRelativeTime(post.created_at, lang)}
                          </div>
                        </div>
                      </button>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border shrink-0 ${cat.badgeClass}`}
                      >
                        {cat.emoji}
                      </span>
                    </div>

                    {/* Preview Content */}
                    <Link
                      to={`/communaute?user=${post.user_id}`}
                      className="px-3 pb-2 flex-1 flex flex-col gap-2"
                    >
                      {post.media_type === 'image' && post.image_url ? (
                        <img
                          src={post.image_url}
                          alt=""
                          loading="lazy"
                          className="w-full h-32 rounded-xl object-cover bg-slate-900"
                        />
                      ) : post.media_type === 'video' ? (
                        <div className="w-full h-32 rounded-xl bg-gradient-to-br from-slate-900 via-[#062920] to-slate-950 flex flex-col items-center justify-center text-white gap-1">
                          <Film className="w-7 h-7 text-[#FCD116]" />
                          <span className="text-[10px] font-extrabold text-emerald-200">
                            {lang === 'fr' ? 'Regarder la vidéo' : 'Watch video'}
                          </span>
                        </div>
                      ) : isGrad ? (
                        <div
                          className={`w-full h-32 rounded-xl p-3 flex items-center justify-center text-center ${getStatusBgClass(
                            post.bg_style
                          )}`}
                        >
                          <p className="font-display font-bold text-xs text-white line-clamp-4">
                            {post.content}
                          </p>
                        </div>
                      ) : null}

                      {!isGrad && post.content && (
                        <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                          {post.content}
                        </p>
                      )}
                    </Link>

                    {/* Mini Metrics Footer */}
                    <div className="px-3 py-2 border-t border-slate-200/70 flex items-center justify-between text-[10.5px] text-slate-500">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                          <Heart className="w-3 h-3" /> {post.likes_count}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                          <MessageSquare className="w-3 h-3" /> {post.comments_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {post.views_count}
                        </span>
                      </div>
                      <Link
                        to={`/communaute?user=${post.user_id}`}
                        className="font-bold text-[#007A5E] hover:underline"
                      >
                        {lang === 'fr' ? 'Voir →' : 'View →'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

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
              loadData();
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
              setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== newPost.id)].slice(0, 4));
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
          setViewedIds((prev) => {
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
        onViewAllPosts={(m) => navigate(`/communaute?user=${m.id}`)}
      />
    </section>
  );
};
