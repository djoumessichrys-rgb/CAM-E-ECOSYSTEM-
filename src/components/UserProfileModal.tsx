import React, { useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Camera,
  MapPin,
  Maximize2,
  MessageCircle,
  Radio,
  X,
} from 'lucide-react';
import { getRoleMeta } from '../lib/supabase';
import { formatLastSeen } from '../lib/socialHub';
import { UserAvatar } from './UserAvatar';
import type { Language, MemberDirectoryItem } from '../types';

interface UserProfileModalProps {
  member: MemberDirectoryItem | null;
  lang: Language;
  online: boolean;
  hasActiveStatus?: boolean;
  hasUnviewedStatus?: boolean;
  onClose: () => void;
  onStartChat?: (member: MemberDirectoryItem) => void;
  onViewStatus?: (userId: string) => void;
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
}) => {
  const [zoomPhoto, setZoomPhoto] = useState(false);

  if (!member) return null;

  const roleMeta = getRoleMeta(member.role);
  const statusLabel = formatLastSeen(member.last_active_at, online, lang);

  const memberSince = member.created_at
    ? new Date(member.created_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
        month: 'long',
        year: 'numeric',
      })
    : null;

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
        className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Emerald Banner */}
        <div className="relative bg-gradient-to-br from-[#007A5E] via-[#00664E] to-[#02382B] px-5 pt-5 pb-14 text-white">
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

        {/* Profile Picture + Zoom Action */}
        <div className="px-6 pb-6 -mt-12 text-center">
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
                  hasActiveStatus ? (hasUnviewedStatus ? 'unviewed' : 'viewed') : 'none'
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
            <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed text-left">
              {member.bio}
            </div>
          )}

          {memberSince && (
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {lang === 'fr' ? `Membre depuis ${memberSince}` : `Member since ${memberSince}`}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex flex-wrap gap-2 justify-center">
            {hasActiveStatus && onViewStatus && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewStatus(member.id);
                }}
                className="flex-1 min-w-[130px] px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#005C46] border border-emerald-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Radio className="w-4 h-4 text-[#00A884]" />
                {lang === 'fr' ? 'Voir le statut' : 'View Status'}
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
                {lang === 'fr' ? 'Envoyer un message' : 'Send Message'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
