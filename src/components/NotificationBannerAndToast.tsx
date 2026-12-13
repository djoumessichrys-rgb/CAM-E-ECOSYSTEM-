import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getNotifIcon } from './NotificationBell';
import type { NotificationItem } from '../types';

export const NotificationBannerAndToast: React.FC = () => {
  const { lang, notifications, unreadNotificationsCount, markNotifRead } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [toastNotif, setToastNotif] = useState<NotificationItem | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  // Detect newly arrived live notifications via Supabase Realtime and show floating toast
  useEffect(() => {
    if (notifications.length === 0) return;

    if (!initializedRef.current) {
      notifications.forEach((n) => seenIdsRef.current.add(n.id));
      initializedRef.current = true;
      return;
    }

    const newest = notifications.find((n) => !seenIdsRef.current.has(n.id) && !n.is_read);
    notifications.forEach((n) => seenIdsRef.current.add(n.id));

    if (newest) {
      setToastNotif(newest);
      setBannerDismissed(false);
      const timer = setTimeout(() => {
        setToastNotif((curr) => (curr?.id === newest.id ? null : curr));
      }, 9000);
      return () => clearTimeout(timer);
    }
  }, [notifications]);

  const latestUnread = notifications.find((n) => !n.is_read);
  const hideBannerOnPage = location.pathname === '/notifications';

  return (
    <>
      {/* Highly Visible Top Unread Notifications Ribbon (shown whenever unread alerts exist) */}
      {!bannerDismissed && !hideBannerOnPage && latestUnread && unreadNotificationsCount > 0 && (
        <div className="bg-gradient-to-r from-[#005C46] via-[#007A5E] to-[#0B3A2D] text-white border-b border-emerald-950/30">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={async () => {
                await markNotifRead(latestUnread);
                navigate(latestUnread.link || '/notifications');
              }}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-95 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FCD116] text-slate-950 text-[10px] font-extrabold shrink-0">
                <Bell className="w-3 h-3" />
                {unreadNotificationsCount}
              </span>
              <span className="text-xs sm:text-sm font-bold truncate">
                {lang === 'fr' ? latestUnread.title_fr : latestUnread.title_en}
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/notifications"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-extrabold text-[#FCD116] transition"
              >
                {lang === 'fr' ? 'Voir' : 'View'}
                <ArrowRight className="w-3 h-3" />
              </Link>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="p-1 rounded-full hover:bg-white/15 text-emerald-100 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Floating Toast Popup when a new notification arrives */}
      {toastNotif && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 sm:right-6 left-3 sm:left-auto sm:w-[390px] z-[98]">
          <div className="bg-white rounded-2xl shadow-2xl border-2 border-[#007A5E]/40 p-4 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
              {getNotifIcon(toastNotif.type)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#007A5E]">
                  🔔 {lang === 'fr' ? 'Nouvelle notification' : 'New notification'}
                </span>
                <button
                  type="button"
                  onClick={() => setToastNotif(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
                {lang === 'fr' ? toastNotif.title_fr : toastNotif.title_en}
              </p>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                {lang === 'fr' ? toastNotif.body_fr : toastNotif.body_en}
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const target = toastNotif;
                    setToastNotif(null);
                    await markNotifRead(target);
                    navigate(target.link || '/notifications');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-extrabold cursor-pointer"
                >
                  {lang === 'fr' ? 'Ouvrir' : 'Open'}
                </button>
                <button
                  type="button"
                  onClick={() => setToastNotif(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {lang === 'fr' ? 'Fermer' : 'Dismiss'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
