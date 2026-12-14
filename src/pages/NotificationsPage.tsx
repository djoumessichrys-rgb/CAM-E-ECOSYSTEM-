import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatRelativeTime, getNotifIcon } from '../components/NotificationBell';
import { PageExitArrow } from '../components/PageExitArrow';
import type { NotificationItem } from '../types';

type FilterType = 'all' | 'unread' | 'concours' | 'ai_match' | 'chat' | 'news';

export const NotificationsPage: React.FC = () => {
  const {
    lang,
    notifications,
    unreadNotificationsCount,
    markNotifRead,
    markAllNotifsRead,
    refreshNotifications,
  } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterType>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'unread') return !n.is_read;
      if (filter === 'concours') return n.type === 'concours' || n.type === 'bourse' || n.type === 'opportunite';
      if (filter === 'ai_match') return n.type === 'ai_match';
      if (filter === 'chat') return n.type === 'chat';
      if (filter === 'news') return n.type === 'actualite' || n.type === 'publicite' || n.type === 'system';
      return true;
    });
  }, [filter, notifications]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshNotifications();
    setRefreshing(false);
  };

  const handleOpen = async (n: NotificationItem) => {
    await markNotifRead(n);
    if (n.link) {
      if (n.link.startsWith('http')) {
        window.open(n.link, '_blank', 'noopener,noreferrer');
      } else {
        navigate(n.link);
      }
    } else {
      navigate('/actualites');
    }
  };

  const tabs: Array<{ id: FilterType; fr: string; en: string }> = [
    { id: 'all', fr: `Toutes (${notifications.length})`, en: `All (${notifications.length})` },
    { id: 'unread', fr: `Non lues (${unreadNotificationsCount})`, en: `Unread (${unreadNotificationsCount})` },
    { id: 'concours', fr: '🎓 Concours & Opportunités', en: '🎓 Concours & Opportunities' },
    { id: 'ai_match', fr: '✨ Super IA', en: '✨ Super AI' },
    { id: 'chat', fr: '💬 Messages', en: '💬 Messages' },
    { id: 'news', fr: '📰 Actualités & Système', en: '📰 News & System' },
  ];

  return (
    <div className="w-full flex-1 min-h-full bg-[#F7F8FA] px-3 sm:px-6 py-4 sm:py-6">
      <div className="max-w-5xl mx-auto w-full space-y-5">
      {/* Calm White Notifications Board Header */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PageExitArrow />
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007A5E]">
            <Bell className="w-4 h-4" />
            {lang === 'fr' ? 'Centre de notifications en temps réel' : 'Real-Time Notifications Center'}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
            {lang === 'fr' ? 'Vos Notifications & Alertes' : 'Your Notifications & Alerts'}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === 'fr'
              ? 'Concours camerounais, opportunités ciblées par votre Super IA, messages directs et annonces officielles.'
              : 'Cameroon concours, Super AI personalized opportunities, direct chat messages, and official announcements.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {lang === 'fr' ? 'Actualiser' : 'Refresh'}
          </button>
          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotifsRead()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              {lang === 'fr' ? 'Tout marquer lu' : 'Mark all read'}
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Filter Pills — All Visible Without Horizontal Scrolling */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
              filter === tab.id
                ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
            }`}
          >
            {lang === 'fr' ? tab.fr : tab.en}
          </button>
        ))}
      </div>

      {/* Notification Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
            <Bell className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-800">
              {lang === 'fr'
                ? 'Aucune notification dans cette catégorie.'
                : 'No notifications in this category.'}
            </p>
            <Link
              to="/actualites"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007A5E] text-white text-xs font-extrabold"
            >
              {lang === 'fr' ? 'Explorer Actualités & Concours CM' : 'Explore Cameroon News & Concours'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => handleOpen(n)}
              className={`cursor-pointer rounded-2xl p-4 sm:p-5 border transition hover:shadow-md flex items-start gap-3.5 ${
                !n.is_read
                  ? 'bg-emerald-50/60 border-emerald-300 ring-1 ring-emerald-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                  n.type === 'ai_match'
                    ? 'bg-emerald-100 border-emerald-200'
                    : n.type === 'publicite'
                    ? 'bg-rose-50 border-rose-200'
                    : n.type === 'chat'
                    ? 'bg-sky-50 border-sky-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                {getNotifIcon(n.type)}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold text-sm sm:text-base text-slate-900">
                      {lang === 'fr' ? n.title_fr : n.title_en}
                    </h2>
                    {!n.is_read && (
                      <span className="px-2 py-0.5 rounded-full bg-[#CE1126] text-white text-[10px] font-extrabold">
                        {lang === 'fr' ? 'NOUVEAU' : 'NEW'}
                      </span>
                    )}
                    {n.type === 'ai_match' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FCD116] text-slate-950 text-[10px] font-extrabold">
                        <Sparkles className="w-3 h-3" /> Super IA
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {formatRelativeTime(n.created_at, lang)}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lang === 'fr' ? n.body_fr : n.body_en}
                </p>

                <div className="pt-1 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#007A5E] inline-flex items-center gap-1">
                    {lang === 'fr' ? 'Ouvrir les détails' : 'Open details'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markNotifRead(n);
                      }}
                      className="text-[11px] font-bold text-slate-500 hover:text-[#007A5E] cursor-pointer"
                    >
                      {lang === 'fr' ? 'Marquer lu' : 'Mark read'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      </div>
    </div>
  );
};
