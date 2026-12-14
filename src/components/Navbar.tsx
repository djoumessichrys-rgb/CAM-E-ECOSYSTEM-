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
  Radio,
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
    <header className="w-full bg-white/95 backdrop-blur-md border-b border-emerald-900/12 shadow-[0_2px_14px_rgba(0,92,70,0.06)]">
      {/* Signature Cameroon tricolore strip */}
      <div className="h-1 w-full cam-tricolore-bar" />

      {/* Row 1: Static Brand + Right Utility Controls */}
      <div className="w-full px-3 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 group min-w-0 shrink">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#007A5E] via-[#00684F] to-[#004A38] flex items-center justify-center shadow-sm shadow-emerald-900/20 shrink-0">
            <span className="text-[#FCD116] font-display font-bold text-base leading-none">C</span>
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#CE1126] border-2 border-white flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#FCD116]" />
            </span>
          </div>
          <div className="leading-tight min-w-0">
            <div className="font-display font-bold text-sm sm:text-base tracking-tight text-[#0F1A17] truncate">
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

          {/* Bilingual FR | EN Toggle */}
          <div
            className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => setLang('fr')}
              className={`px-2 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                lang === 'fr'
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3 h-3 hidden sm:inline" />
              FR
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-1">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors"
              >
                <UserAvatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || user.email}
                  size="xs"
                />
                <div className="hidden sm:block text-left leading-none">
                  <div className="text-[11px] font-bold text-[#0F1A17] max-w-[105px] truncate">
                    {profile?.full_name || user.email?.split('@')[0]}
                  </div>
                  <div className="text-[9px] text-[#007A5E] font-medium">
                    {roleMeta
                      ? `${roleMeta.emoji} ${lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}`
                      : ''}
                  </div>
                </div>
                {orders.length > 0 && (
                  <span className="hidden md:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#FCD116] text-slate-900">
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
                className="p-1.5 rounded-full text-slate-500 hover:text-[#CE1126] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/auth"
                className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/auth?mode=signup"
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#007A5E] hover:bg-[#005C46] text-white shadow-xs transition-all"
              >
                {t.nav.signup}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Static All-Features Navigation Bar — 100% Visible Without Horizontal Scrolling */}
      <nav
        aria-label="Main features navigation"
        className="w-full bg-emerald-50/55 border-t border-emerald-900/8"
      >
        <div className="w-full px-2.5 sm:px-6 py-1.5 flex flex-wrap items-center justify-start sm:justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <Link
              to="/"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.home}</span>
            </Link>

            <Link
              to="/communaute"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/communaute')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0 text-[#CE1126]" />
              <span>{lang === 'fr' ? 'Statuts & Posts' : 'Statuses & Posts'}</span>
            </Link>

            <Link
              to="/actualites"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/actualites')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'fr' ? 'Actualités & Concours' : 'News & Concours'}</span>
            </Link>

            <Link
              to="/notifications"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/notifications')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'fr' ? 'Notifications' : 'Notifications'}</span>
              {unreadNotificationsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#CE1126] text-white text-[10px] font-extrabold leading-4">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </Link>

            <Link
              to="/education-hub"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/education-hub')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.educationHub}</span>
            </Link>

            <Link
              to="/chat"
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                isActive('/chat')
                  ? 'bg-[#007A5E] text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.chat}</span>
            </Link>

            {user && (
              <Link
                to="/profile"
                className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                  isActive('/profile')
                    ? 'bg-[#007A5E] text-white shadow-xs'
                    : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'fr' ? 'Profil' : 'Profile'}</span>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDynamicModalOpen(true)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300/90 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{t.nav.createDomain}</span>
            </button>

            {isOwner && (
              <Link
                to="/owner-admin"
                className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition-colors inline-flex items-center gap-1 shadow-xs ${
                  isActive('/owner-admin')
                    ? 'bg-slate-950 text-[#FCD116]'
                    : 'bg-slate-900 hover:bg-slate-800 text-[#FCD116]'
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
      } shrink-0 w-full z-40 bg-white/95 backdrop-blur-md border-t border-emerald-900/10 px-2 sm:px-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]`}
    >
      <div className="max-w-4xl mx-auto h-15 flex items-center justify-around gap-1">
        <Link
          to="/"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold ${
            isActive('/') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <Home className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>{t.nav.home}</span>
        </Link>

        <Link
          to="/communaute"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold ${
            isActive('/communaute') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <Radio className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>{lang === 'fr' ? 'Posts' : 'Posts'}</span>
        </Link>

        <Link
          to="/actualites"
          className={`hidden sm:flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive('/actualites') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <Newspaper className="w-5 h-5" />
          <span>{lang === 'fr' ? 'Actus' : 'News'}</span>
        </Link>

        <Link
          to="/education-hub"
          className={`hidden sm:flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            isActive('/education-hub') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>{lang === 'fr' ? 'Édu Hub' : 'Edu Hub'}</span>
        </Link>

        <button
          type="button"
          onClick={() => setDynamicModalOpen(true)}
          className="flex-1 flex flex-col items-center justify-center -mt-4 cursor-pointer"
        >
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#007A5E] via-[#CE1126] to-[#E5A900] text-white flex items-center justify-center shadow-lg shadow-emerald-900/25 ring-4 ring-white">
            <PlusCircle className="w-5 h-5 sm:w-6 sm:h-6" />
          </span>
          <span className="text-[10px] font-extrabold text-[#007A5E] mt-0.5">
            {lang === 'fr' ? 'Autre' : 'Other'}
          </span>
        </button>

        <Link
          to="/chat"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold ${
            isActive('/chat') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <MessageCircle className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          <span>Chat</span>
        </Link>

        <Link
          to="/notifications"
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold ${
            isActive('/notifications') ? 'text-[#007A5E]' : 'text-slate-500 hover:text-[#007A5E]'
          }`}
        >
          <span className="relative inline-flex">
            <Bell className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#CE1126] text-white text-[9px] font-extrabold flex items-center justify-center">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </span>
          <span>{lang === 'fr' ? 'Alertes' : 'Alerts'}</span>
        </Link>

        <Link
          to={user ? '/profile' : '/auth'}
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold ${
            isActive('/profile') || isActive('/auth')
              ? 'text-[#007A5E]'
              : 'text-slate-500 hover:text-[#007A5E]'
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
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] text-[11px] font-extrabold shrink-0 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#007A5E]" />
            <span>{lang.toUpperCase()}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
