import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Compass,
  Crown,
  Globe,
  Home,
  LogOut,
  MessageCircle,
  Newspaper,
  PlusCircle,
  Sparkles,
  User,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { getRoleMeta } from '../lib/supabase';
import { NotificationBell } from './NotificationBell';
import { UserAvatar } from './UserAvatar';

export const Navbar: React.FC = () => {
  const {
    lang,
    setLang,
    user,
    profile,
    isOwner,
    signOut,
    setDynamicModalOpen,
    orders,
    unreadNotificationsCount,
  } = useApp();
  const t = getT(lang);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const roleMeta = profile ? getRoleMeta(profile.role) : null;

  return (
    <header className="w-full bg-white border-b border-slate-200/90">
      {/* Subtle 2px Cameroon tricolore signature line */}
      <div className="h-[2.5px] w-full cam-tricolore-bar" />

      {/* Row 1: Calm Brand + Right Utility Controls */}
      <div className="w-full px-3 sm:px-6 h-12 sm:h-13 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 group min-w-0 shrink">
          <div className="w-8 h-8 rounded-xl bg-[#007A5E] flex items-center justify-center shrink-0">
            <span className="text-[#FCD116] font-display font-bold text-sm leading-none">C</span>
          </div>
          <div className="leading-tight min-w-0">
            <div className="font-display font-bold text-sm sm:text-[15px] tracking-tight text-slate-900 truncate">
              <span>CAM-E</span>
              <span className="text-[#007A5E]">-ECOSYSTEM</span>
            </div>
            <p className="text-[10px] text-slate-500 hidden md:block font-medium truncate">
              {t.brandSubtitle}
            </p>
          </div>
        </Link>

        {/* Right Controls: Notification Bell + FR | EN + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <NotificationBell />

          {/* Clean Bilingual FR | EN Pill */}
          <div
            className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang('fr')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                lang === 'fr'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="w-3 h-3 hidden sm:inline text-[#007A5E]" />
              FR
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              EN
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-1">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/90 transition-colors"
              >
                <UserAvatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || user.email}
                  size="xs"
                />
                <div className="hidden sm:block text-left leading-none">
                  <div className="text-[11px] font-semibold text-slate-900 max-w-[105px] truncate">
                    {profile?.full_name || user.email?.split('@')[0]}
                  </div>
                  <div className="text-[9px] text-slate-500 font-medium">
                    {roleMeta
                      ? `${roleMeta.emoji} ${lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}`
                      : ''}
                  </div>
                </div>
                {orders.length > 0 && (
                  <span className="hidden md:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-[#005C46]">
                    {orders.length}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
                title={t.nav.logout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/auth"
                className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/auth?mode=signup"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#007A5E] hover:bg-[#005C46] text-white transition-colors"
              >
                {t.nav.signup}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Calm, Compact All-Features Bar — 100% Visible Without Horizontal Scrolling */}
      <nav
        aria-label="Main features navigation"
        className="w-full bg-[#FAFBFB] border-t border-slate-100"
      >
        <div className="w-full px-2.5 sm:px-6 py-1.5 flex flex-wrap items-center justify-start sm:justify-between gap-1">
          <div className="flex flex-wrap items-center gap-1">
            <Link
              to="/"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/')
                  ? 'bg-[#007A5E] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.home}</span>
            </Link>

            <Link
              to="/actualites"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/actualites')
                  ? 'bg-[#007A5E] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'fr' ? 'Actualités & Concours' : 'News & Concours'}</span>
            </Link>

            <Link
              to="/notifications"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/notifications')
                  ? 'bg-[#007A5E] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>Notifications</span>
              {unreadNotificationsCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold leading-4 ${
                    isActive('/notifications')
                      ? 'bg-white text-[#007A5E]'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </Link>

            <Link
              to="/education-hub"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/education-hub')
                  ? 'bg-[#007A5E] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.educationHub}</span>
            </Link>

            <Link
              to="/chat"
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/chat')
                  ? 'bg-[#007A5E] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.chat}</span>
            </Link>

            {user && (
              <Link
                to="/profile"
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  isActive('/profile')
                    ? 'bg-[#007A5E] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'fr' ? 'Profil' : 'Profile'}</span>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setDynamicModalOpen(true)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#005C46] border border-emerald-200/80 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#007A5E] shrink-0" />
              <span>{t.nav.createDomain}</span>
            </button>

            {isOwner && (
              <Link
                to="/owner-admin"
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1 ${
                  isActive('/owner-admin')
                    ? 'bg-slate-900 text-[#FCD116]'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Owner</span>
              </Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

interface MobileBottomBarProps {
  alwaysVisible?: boolean;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  alwaysVisible = false,
}) => {
  const { lang, setLang, user, profile, setDynamicModalOpen, unreadNotificationsCount } =
    useApp();
  const t = getT(lang);
  const location = useLocation();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <nav
      aria-label="Bottom navigation bar"
      className={`${
        alwaysVisible ? 'block' : 'lg:hidden'
      } shrink-0 w-full z-40 bg-white border-t border-slate-200/90 px-2 sm:px-4 pb-[env(safe-area-inset-bottom)]`}
    >
      <div className="max-w-4xl mx-auto h-14 flex items-center justify-around gap-1">
        <Link
          to="/"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            isActive('/') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Home className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>{t.nav.home}</span>
        </Link>

        <Link
          to="/actualites"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            isActive('/actualites') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Newspaper className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>{lang === 'fr' ? 'Actus' : 'News'}</span>
        </Link>

        <Link
          to="/education-hub"
          className={`hidden sm:flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isActive('/education-hub') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>{lang === 'fr' ? 'Édu Hub' : 'Edu Hub'}</span>
        </Link>

        <button
          type="button"
          onClick={() => setDynamicModalOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-[#007A5E] hover:text-[#005C46] transition-colors cursor-pointer"
        >
          <PlusCircle className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>{lang === 'fr' ? 'Autre' : 'Other'}</span>
        </button>

        <Link
          to="/chat"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            isActive('/chat') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <MessageCircle className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>Chat</span>
        </Link>

        <Link
          to="/notifications"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors relative ${
            isActive('/notifications') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="relative inline-flex">
            <Bell className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </span>
          <span>{lang === 'fr' ? 'Alertes' : 'Alerts'}</span>
        </Link>

        <Link
          to={user ? '/profile' : '/auth'}
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            isActive('/profile') || isActive('/auth')
              ? 'text-[#007A5E]'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          {user && profile?.avatar_url ? (
            <UserAvatar src={profile.avatar_url} name={profile.full_name} size="xs" />
          ) : user ? (
            <User className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          ) : (
            <Compass className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          )}
          <span>
            {user ? (lang === 'fr' ? 'Profil' : 'Profile') : lang === 'fr' ? 'Compte' : 'Auth'}
          </span>
        </Link>

        {alwaysVisible && (
          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            title={lang === 'fr' ? 'Switch to English' : 'Passer en Français'}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#007A5E]" />
            <span>{lang.toUpperCase()}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
