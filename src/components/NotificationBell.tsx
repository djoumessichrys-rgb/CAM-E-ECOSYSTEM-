import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Sparkles,
  Megaphone,
  GraduationCap,
  Newspaper,
  Rocket,
  MessageCircle,
  ExternalLink,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { NotificationItem } from '../types';

export function formatRelativeTime(iso: string, lang: 'fr' | 'en'): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return lang === 'fr' ? `Il y a ${mins} min` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'fr' ? `Il y a ${hrs} h` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'fr' ? `Il y a ${days} j` : `${days}d ago`;
}

export function getNotifIcon(type: NotificationItem['type']) {
  switch (type) {
    case 'ai_match':
      return <Sparkles className="w-4 h-4 text-[#007A5E]" />;
    case 'concours':
    case 'bourse':
      return <GraduationCap className="w-4 h-4 text-emerald-700" />;
    case 'publicite':
      return <Megaphone className="w-4 h-4 text-[#CE1126]" />;
    case 'opportunite':
      return <Rocket className="w-4 h-4 text-amber-600" />;
    case 'chat':
      return <MessageCircle className="w-4 h-4 text-sky-600" />;
    default:
      return <Newspaper className="w-4 h-4 text-slate-700" />;
  }
}

export const NotificationBell: React.FC = () => {
  const {
    lang,
    notifications,
    unreadNotificationsCount,
    markNotifRead,
    markAllNotifsRead,
    refreshNotifications,
  } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) refreshNotifications();
  };

  const handleClickItem = async (notif: NotificationItem) => {
    await markNotifRead(notif);
    setOpen(false);
    if (notif.link) {
      if (notif.link.startsWith('http')) {
        window.open(notif.link, '_blank', 'noopener,noreferrer');
      } else {
        navigate(notif.link);
      }
    } else {
      navigate('/notifications');
    }
  };

  const drawer = open
    ? createPortal(
        <div className="fixed inset-0 z-[95]" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />

          {/* Mobile-safe & Desktop-aligned Panel */}
          <div className="fixed inset-x-3 top-[106px] sm:inset-x-auto sm:right-6 sm:w-[420px] max-h-[75dvh] flex flex-col bg-white rounded-3xl shadow-2xl border border-emerald-900/15 overflow-hidden z-[96]">
            {/* Header */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#005C46] to-[#007A5E] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-[#FCD116] shrink-0" />
                <span className="font-extrabold text-sm truncate">
                  {lang === 'fr' ? 'Notifications & Alertes CM' : 'Cameroon Alerts & Notifications'}
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="text-[10px] font-extrabold bg-[#FCD116] text-slate-950 px-2 py-0.5 rounded-full shrink-0">
                    {unreadNotificationsCount} {lang === 'fr' ? 'non lue(s)' : 'new'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {unreadNotificationsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllNotifsRead()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    {lang === 'fr' ? 'Tout lu' : 'All read'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notification Items */}
            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {notifications.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    {lang === 'fr'
                      ? 'Aucune notification pour le moment.'
                      : 'No notifications yet.'}
                  </p>
                </div>
              ) : (
                notifications.slice(0, 15).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClickItem(n)}
                    className={`w-full text-left px-4 py-3.5 hover:bg-emerald-50/80 transition flex items-start gap-3 cursor-pointer ${
                      !n.is_read ? 'bg-emerald-50/60 border-l-4 border-[#007A5E]' : 'bg-white'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        n.type === 'ai_match'
                          ? 'bg-emerald-100 border-emerald-200'
                          : n.type === 'publicite'
                          ? 'bg-rose-50 border-rose-200'
                          : n.type === 'chat'
                          ? 'bg-sky-50 border-sky-200'
                          : 'bg-amber-50/80 border-amber-200'
                      }`}
                    >
                      {getNotifIcon(n.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {lang === 'fr' ? n.title_fr : n.title_en}
                        </p>
                        {!n.is_read && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#CE1126] shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                        {lang === 'fr' ? n.body_fr : n.body_en}
                      </p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-[11px] font-semibold text-slate-400">
                          {formatRelativeTime(n.created_at, lang)}
                        </span>
                        {n.type === 'ai_match' && (
                          <span className="text-[10px] font-extrabold text-[#005C46] bg-[#FCD116]/60 px-2 py-0.5 rounded-full">
                            ✨ Super IA
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <Link
                to="/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-extrabold text-[#007A5E] hover:underline inline-flex items-center gap-1"
              >
                {lang === 'fr' ? 'Centre de notifications complet' : 'Open full Notifications Center'}
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/actualites"
                onClick={() => setOpen(false)}
                className="text-xs font-bold text-slate-600 hover:text-[#007A5E]"
              >
                {lang === 'fr' ? 'Actualités CM' : 'Cameroon News'}
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={handleToggle}
        className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full border font-bold text-xs transition cursor-pointer ${
          unreadNotificationsCount > 0
            ? 'bg-emerald-50 border-[#007A5E]/40 text-[#005C46] hover:bg-emerald-100 shadow-xs'
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-[#007A5E]'
        }`}
        aria-label={lang === 'fr' ? 'Notifications' : 'Notifications'}
        title={lang === 'fr' ? 'Voir vos notifications' : 'View your notifications'}
      >
        <Bell className={`w-4 h-4 ${unreadNotificationsCount > 0 ? 'text-[#007A5E]' : ''}`} />
        <span className="hidden md:inline">
          {lang === 'fr' ? 'Alertes' : 'Alerts'}
        </span>
        {unreadNotificationsCount > 0 ? (
          <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#CE1126] text-white text-[11px] font-extrabold flex items-center justify-center shadow-sm">
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        ) : (
          notifications.length > 0 && (
            <span className="hidden sm:inline-flex min-w-[18px] h-[18px] px-1 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold items-center justify-center">
              {notifications.length > 9 ? '9+' : notifications.length}
            </span>
          )
        )}
      </button>
      {drawer}
    </>
  );
};
