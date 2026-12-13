import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Sparkles,
  Megaphone,
  GraduationCap,
  Newspaper,
  Rocket,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import type { NotificationItem } from '../types';

function formatRelativeTime(iso: string, lang: 'fr' | 'en'): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return lang === 'fr' ? `Il y a ${mins} min` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'fr' ? `Il y a ${hrs} h` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'fr' ? `Il y a ${days} j` : `${days}d ago`;
}

function getNotifIcon(type: NotificationItem['type']) {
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
    default:
      return <Newspaper className="w-4 h-4 text-slate-600" />;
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
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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
      navigate('/actualites');
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative p-2 rounded-full border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-[#007A5E] transition"
        aria-label={lang === 'fr' ? 'Notifications' : 'Notifications'}
        title={lang === 'fr' ? 'Notifications & Opportunités' : 'Notifications & Opportunities'}
      >
        <Bell className="w-4 h-4" />
        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#CE1126] text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm animate-pulse">
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[330px] sm:w-[390px] max-h-[75vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#005C46] to-[#007A5E] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FCD116]" />
              <span className="font-extrabold text-sm">
                {lang === 'fr' ? 'Notifications & Alertes CM' : 'Cameroon Alerts & Notifications'}
              </span>
              {unreadNotificationsCount > 0 && (
                <span className="text-[10px] font-extrabold bg-[#FCD116] text-slate-900 px-1.5 py-0.5 rounded-full">
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotifsRead()}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-100 hover:text-white transition"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {lang === 'fr' ? 'Tout lu' : 'Mark all'}
              </button>
            )}
          </div>

          {/* List */}
          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {lang === 'fr'
                  ? 'Aucune notification pour le moment.'
                  : 'No notifications yet.'}
              </div>
            ) : (
              notifications.slice(0, 15).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleClickItem(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-emerald-50/70 transition flex items-start gap-3 ${
                    !n.is_read ? 'bg-emerald-50/40' : 'bg-white'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                      n.type === 'ai_match'
                        ? 'bg-emerald-100 border-emerald-200'
                        : n.type === 'publicite'
                        ? 'bg-rose-50 border-rose-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    {getNotifIcon(n.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2">
                        {lang === 'fr' ? n.title_fr : n.title_en}
                      </p>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-[#CE1126] shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                      {lang === 'fr' ? n.body_fr : n.body_en}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] font-semibold text-slate-400">
                        {formatRelativeTime(n.created_at, lang)}
                      </span>
                      {n.type === 'ai_match' && (
                        <span className="text-[10px] font-bold text-[#007A5E] bg-emerald-100 px-1.5 py-0.5 rounded-full">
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
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <Link
              to="/actualites"
              onClick={() => setOpen(false)}
              className="text-xs font-extrabold text-[#007A5E] hover:underline inline-flex items-center gap-1"
            >
              {lang === 'fr'
                ? 'Toutes les Actualités & Concours CM'
                : 'All Cameroon News & Opportunities'}
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
