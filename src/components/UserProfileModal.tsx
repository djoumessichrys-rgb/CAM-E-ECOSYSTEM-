import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Camera,
  Eye,
  Film,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Radio,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { getRoleMeta } from '../lib/supabase';
import {
  fetchMemberActiveStatuses,
  fetchUserPosts,
  formatLastSeen,
  formatRelativeTime,
  getPostCategoryMeta,
  getStatusBgClass,
} from '../lib/socialHub';
import { UserAvatar } from './UserAvatar';
import type {
  Language,
  MemberDirectoryItem,
  UserPostItem,
  UserStatusItem,
} from '../types';

interface UserProfileModalProps {
  member: MemberDirectoryItem | null;
  lang: Language;
  online: boolean;
  hasActiveStatus?: boolean;
  hasUnviewedStatus?: boolean;
  onClose: () => void;
  onStartChat?: (member: MemberDirectoryItem) => void;
  onViewStatus?: (userId: string) => void;
  onViewAllPosts?: (member: MemberDirectoryItem) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  member,
  lang,
  online,
  hasActiveStatus = false,
  hasUnviewedStatus = false,
  onClose,
  onStartChat,
  onViewStatus,
  onViewAllPosts,
}) => {
  const [zoomPhoto, setZoomPhoto] = useState(false);
  const [memberStatuses, setMemberStatuses] = useState<UserStatusItem[]>([]);
  const [memberPosts, setMemberPosts] = useState<UserPostItem[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [previewStatus, setPreviewStatus] = useState<UserStatusItem | null>(null);
  const [previewPost, setPreviewPost] = useState<UserPostItem | null>(null);

  useEffect(() => {
    if (!member) {
      setMemberStatuses([]);
      setMemberPosts([]);
      setPreviewStatus(null);
      setPreviewPost(null);
      return;
    }
    let active = true;
    setLoadingActivity(true);
    Promise.all([
      fetchMemberActiveStatuses(member.id),
      fetchUserPosts({ userId: member.id, limit: 12 }),
    ])
      .then(([statusesList, postsRes]) => {
        if (!active) return;
        setMemberStatuses(statusesList);
        setMemberPosts(postsRes.posts);
      })
      .finally(() => {
        if (active) setLoadingActivity(false);
      });
    return () => {
      active = false;
    };
  }, [member]);

  if (!member) return null;

  const roleMeta = getRoleMeta(member.role);
  const statusLabel = formatLastSeen(member.last_active_at, online, lang);
  const effectiveHasStatus = hasActiveStatus || memberStatuses.length > 0;

  const memberSince = member.created_at
    ? new Date(member.created_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
        month: 'long',
        year: 'numeric',
      })
    : null;

  // Quick Status Preview Lightbox (works even when opened from pages without StatusViewerModal)
  if (previewStatus) {
    const vidSrc =
      previewStatus.media_type === 'video'
        ? previewStatus.video_url || previewStatus.image_url
        : null;
    return (
      <div
        className="fixed inset-0 z-[125] bg-black/95 flex flex-col items-center justify-center p-4"
        onClick={() => setPreviewStatus(null)}
      >
        <div
          className="w-full max-w-md bg-slate-950 rounded-3xl overflow-hidden border border-white/15 shadow-2xl flex flex-col max-h-[88dvh]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3 bg-gradient-to-r from-[#005C46] to-[#022C22] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar src={member.avatar_url} name={member.full_name} size="sm" online={online} />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{member.full_name}</div>
                <div className="text-[11px] text-emerald-200">
                  {formatRelativeTime(previewStatus.created_at, lang)} • 24h
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewStatus(null)}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-[260px] flex items-center justify-center bg-black relative overflow-hidden">
            {vidSrc ? (
              <video
                src={vidSrc}
                controls
                autoPlay
                playsInline
                className="w-full max-h-[62dvh] object-contain"
              />
            ) : previewStatus.media_type === 'image' && previewStatus.image_url ? (
              <img
                src={previewStatus.image_url}
                alt={previewStatus.caption || member.full_name}
                className="w-full max-h-[62dvh] object-contain"
              />
            ) : (
              <div
                className={`w-full min-h-[280px] p-8 flex items-center justify-center text-center ${getStatusBgClass(
                  previewStatus.bg_style
                )}`}
              >
                <p className="font-display font-bold text-xl text-white leading-snug whitespace-pre-wrap">
                  {previewStatus.caption}
                </p>
              </div>
            )}
          </div>

          {previewStatus.media_type !== 'text' && previewStatus.caption && (
            <div className="px-4 py-3 bg-slate-900 text-white text-sm text-center">
              {previewStatus.caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Quick Post Detail Lightbox inside UserProfileModal
  if (previewPost) {
    const catMeta = getPostCategoryMeta(previewPost.category);
    const isGrad =
      previewPost.media_type === 'text' &&
      previewPost.bg_style &&
      previewPost.bg_style !== 'plain';
    return (
      <div
        className="fixed inset-0 z-[125] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => setPreviewPost(null)}
      >
        <div
          className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[88dvh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-gradient-to-r from-[#005C46] to-[#007A5E] text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar src={member.avatar_url} name={member.full_name} size="sm" online={online} />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{member.full_name}</div>
                <div className="text-[11px] text-emerald-100">
                  {catMeta.emoji} {lang === 'fr' ? catMeta.labelFr : catMeta.labelEn} •{' '}
                  {formatRelativeTime(previewPost.created_at, lang)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewPost(null)}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-3">
            {isGrad ? (
              <div
                className={`rounded-2xl p-6 min-h-[180px] flex items-center justify-center text-center ${getStatusBgClass(
                  previewPost.bg_style
                )}`}
              >
                <p className="font-display font-bold text-lg text-white whitespace-pre-wrap">
                  {previewPost.content}
                </p>
              </div>
            ) : (
              previewPost.content && (
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {previewPost.content}
                </p>
              )
            )}

            {previewPost.media_type === 'image' && previewPost.image_url && (
              <img
                src={previewPost.image_url}
                alt={previewPost.content || member.full_name}
                className="w-full max-h-[420px] rounded-2xl object-contain bg-slate-950"
              />
            )}

            {previewPost.media_type === 'video' &&
              (previewPost.video_url || previewPost.image_url) && (
                <video
                  src={previewPost.video_url || previewPost.image_url || undefined}
                  controls
                  playsInline
                  className="w-full max-h-[420px] rounded-2xl object-contain bg-slate-950"
                />
              )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                  <Heart className="w-3.5 h-3.5" /> {previewPost.likes_count}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <MessageSquare className="w-3.5 h-3.5" /> {previewPost.comments_count}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {previewPost.views_count}
                </span>
              </div>
              {onViewAllPosts && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewPost(null);
                    onClose();
                    onViewAllPosts(member);
                  }}
                  className="font-bold text-[#007A5E] hover:underline cursor-pointer"
                >
                  {lang === 'fr' ? 'Ouvrir dans le Fil →' : 'Open in Feed →'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full-screen HD Profile Picture Lightbox
  if (zoomPhoto && member.avatar_url) {
    return (
      <div
        className="fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center p-4"
        onClick={() => setZoomPhoto(false)}
      >
        <div
          className="w-full max-w-2xl flex items-center justify-between text-white mb-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar src={member.avatar_url} name={member.full_name} size="sm" online={online} />
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{member.full_name}</div>
              <div className="text-[11px] text-emerald-300">{statusLabel}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setZoomPhoto(false)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <img
          src={member.avatar_url}
          alt={member.full_name}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
        />
        <p className="text-xs text-slate-400 mt-3">
          {lang === 'fr' ? 'Cliquez en dehors pour revenir au profil' : 'Tap outside to return to profile'}
        </p>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Emerald Banner */}
        <div className="relative bg-gradient-to-br from-[#007A5E] via-[#00664E] to-[#02382B] px-5 pt-5 pb-14 text-white shrink-0">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                online
                  ? 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40'
                  : 'bg-black/25 text-slate-200 border border-white/10'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  online ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {statusLabel}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="px-6 pb-6 -mt-12 text-center overflow-y-auto">
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => member.avatar_url && setZoomPhoto(true)}
              className={`rounded-full p-1 bg-white shadow-xl ${
                member.avatar_url ? 'cursor-zoom-in group' : 'cursor-default'
              }`}
              title={
                member.avatar_url
                  ? lang === 'fr'
                    ? 'Agrandir la photo de profil'
                    : 'View full profile photo'
                  : undefined
              }
            >
              <UserAvatar
                src={member.avatar_url}
                name={member.full_name}
                size="xl"
                online={online}
                showOfflineDot
                statusRing={
                  effectiveHasStatus ? (hasUnviewedStatus ? 'unviewed' : 'viewed') : 'none'
                }
              />
              {member.avatar_url && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-900/85 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow-md group-hover:bg-[#007A5E] transition-colors whitespace-nowrap">
                  <Maximize2 className="w-2.5 h-2.5" />
                  {lang === 'fr' ? 'Agrandir' : 'Zoom'}
                </span>
              )}
            </button>
          </div>

          {!member.avatar_url && (
            <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Camera className="w-3 h-3" />
              {lang === 'fr' ? 'Aucune photo ajoutée' : 'No profile photo yet'}
            </div>
          )}

          {/* Name & Badges */}
          <h3 className="mt-3 font-display font-extrabold text-xl text-slate-900 flex items-center justify-center gap-1.5">
            <span>{member.full_name}</span>
            {member.is_verified && <BadgeCheck className="w-5 h-5 text-[#007A5E] shrink-0" />}
          </h3>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 font-bold">
              {roleMeta.emoji} {lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-[#007A5E]" />
              {member.city}
            </span>
          </div>

          {/* Bio */}
          {member.bio && member.bio.trim().length > 0 && (
            <div className="mt-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed text-left">
              {member.bio}
            </div>
          )}

          {memberSince && (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {lang === 'fr' ? `Membre depuis ${memberSince}` : `Member since ${memberSince}`}
              </span>
            </div>
          )}

          {/* Member's Active 24h Statuses & Published Posts */}
          <div className="mt-4 text-left space-y-3">
            {loadingActivity ? (
              <div className="py-3 flex items-center justify-center text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : (
              <>
                {/* Active 24h Statuses Preview */}
                {memberStatuses.length > 0 && (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#005C46] inline-flex items-center gap-1.5">
                        <Radio className="w-3.5 h-3.5 text-[#00A884]" />
                        {lang === 'fr'
                          ? `Statuts actifs (24h) • ${memberStatuses.length}`
                          : `Active 24h Statuses • ${memberStatuses.length}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {memberStatuses.slice(0, 6).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            if (onViewStatus) {
                              onClose();
                              onViewStatus(member.id);
                            } else {
                              setPreviewStatus(st);
                            }
                          }}
                          className="relative h-20 rounded-xl overflow-hidden border border-emerald-300 shadow-xs hover:scale-[1.03] transition-transform cursor-pointer text-left"
                        >
                          {st.media_type === 'image' && st.image_url ? (
                            <img
                              src={st.image_url}
                              alt={st.caption || 'Statut'}
                              className="w-full h-full object-cover"
                            />
                          ) : st.media_type === 'video' ? (
                            <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white gap-1">
                              <Video className="w-5 h-5 text-[#FCD116]" />
                              <span className="text-[9px] font-bold">
                                {lang === 'fr' ? 'Vidéo' : 'Video'}
                              </span>
                            </div>
                          ) : (
                            <div
                              className={`w-full h-full p-2 flex items-center justify-center text-center ${getStatusBgClass(
                                st.bg_style
                              )}`}
                            >
                              <span className="text-[9.5px] font-bold text-white line-clamp-3 leading-tight">
                                {st.caption}
                              </span>
                            </div>
                          )}
                          <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/65 text-[8.5px] font-bold text-white">
                            {formatRelativeTime(st.created_at, lang)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Member's Community Posts */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#007A5E]" />
                      {lang === 'fr'
                        ? `Posts publiés (${memberPosts.length})`
                        : `Published Posts (${memberPosts.length})`}
                    </span>
                    {onViewAllPosts && memberPosts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onViewAllPosts(member);
                        }}
                        className="text-[10.5px] font-bold text-[#007A5E] hover:underline cursor-pointer"
                      >
                        {lang === 'fr' ? 'Tout voir →' : 'View all →'}
                      </button>
                    )}
                  </div>

                  {memberPosts.length === 0 ? (
                    <p className="text-[11px] text-slate-500 py-1">
                      {lang === 'fr'
                        ? "Aucun post publié pour l'instant."
                        : 'No posts published yet.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                      {memberPosts.slice(0, 5).map((p) => {
                        const cat = getPostCategoryMeta(p.category);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPreviewPost(p)}
                            className="w-full p-2 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200/80 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                          >
                            {p.media_type === 'image' && p.image_url ? (
                              <img
                                src={p.image_url}
                                alt=""
                                className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-200"
                              />
                            ) : p.media_type === 'video' ? (
                              <div className="w-11 h-11 rounded-lg bg-slate-900 text-[#FCD116] flex items-center justify-center shrink-0">
                                <Film className="w-5 h-5" />
                              </div>
                            ) : (
                              <div
                                className={`w-11 h-11 rounded-lg flex items-center justify-center text-white text-sm shrink-0 ${
                                  p.bg_style && p.bg_style !== 'plain'
                                    ? getStatusBgClass(p.bg_style)
                                    : 'bg-emerald-100 text-[#005C46]'
                                }`}
                              >
                                {cat.emoji}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] font-bold text-slate-900 truncate">
                                {p.content || (p.media_type === 'video' ? '🎬 Vidéo' : '📷 Photo')}
                              </div>
                              <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                                <span>{formatRelativeTime(p.created_at, lang)}</span>
                                <span>❤️ {p.likes_count}</span>
                                <span>💬 {p.comments_count}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Primary Actions */}
          <div className="mt-4 flex flex-wrap gap-2 justify-center">
            {effectiveHasStatus && (
              <button
                type="button"
                onClick={() => {
                  if (onViewStatus) {
                    onClose();
                    onViewStatus(member.id);
                  } else if (memberStatuses[0]) {
                    setPreviewStatus(memberStatuses[0]);
                  }
                }}
                className="flex-1 min-w-[120px] px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#005C46] border border-emerald-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Radio className="w-4 h-4 text-[#00A884]" />
                {lang === 'fr' ? 'Voir le statut' : 'View Status'}
              </button>
            )}
            {onViewAllPosts && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewAllPosts(member);
                }}
                className="flex-1 min-w-[120px] px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                {lang === 'fr' ? 'Ses posts' : 'View Posts'}
              </button>
            )}
            {onStartChat && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartChat(member);
                }}
                className="flex-1 min-w-[130px] px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#FCD116]" />
                {lang === 'fr' ? 'Message' : 'Message'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
