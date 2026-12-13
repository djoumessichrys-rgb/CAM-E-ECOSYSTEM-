import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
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
  const { lang, setLang, user, profile, isOwner, signOut, setDynamicModalOpen, orders } = useApp();
  const t = getT(lang);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const roleMeta = profile ? getRoleMeta(profile.role) : null;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-emerald-900/10 shadow-[0_1px_12px_rgba(0,92,70,0.05)]">
        {/* Subtle Cameroon tricolore micro-strip */}
        <div className="h-1 w-full cam-tricolore-bar" />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#007A5E] via-[#00684F] to-[#004A38] flex items-center justify-center shadow-md shadow-emerald-900/20 group-hover:scale-105 transition-transform">
              <span className="text-[#FCD116] font-display font-bold text-lg leading-none">C</span>
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#CE1126] border-2 border-white flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FCD116]" />
              </span>
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0F1A17] flex items-center gap-1">
                <span>CAM-E</span>
                <span className="text-[#007A5E]">-ECOSYSTEM</span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block font-medium">
                {t.brandSubtitle}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <Link
              to="/"
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/')
                  ? 'bg-emerald-50 text-[#007A5E]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Home className="w-4 h-4" />
              {t.nav.home}
            </Link>
            <Link
              to="/actualites"
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/actualites')
                  ? 'bg-emerald-50 text-[#007A5E]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Newspaper className="w-4 h-4" />
              {lang === 'fr' ? 'Actualités & Concours' : 'News & Concours'}
            </Link>
            <Link
              to="/education-hub"
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/education-hub')
                  ? 'bg-emerald-50 text-[#007A5E]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {t.nav.educationHub}
            </Link>
            <Link
              to="/chat"
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                isActive('/chat')
                  ? 'bg-emerald-50 text-[#007A5E]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              {t.nav.chat}
            </Link>
            <button
              type="button"
              onClick={() => setDynamicModalOpen(true)}
              className="ml-1 px-3.5 py-2 rounded-xl text-sm font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              {t.nav.createDomain}
            </button>
            {isOwner && (
              <Link
                to="/owner-admin"
                className={`ml-1 px-3.5 py-2 rounded-xl text-sm font-extrabold transition-colors flex items-center gap-1.5 shadow-xs ${
                  isActive('/owner-admin')
                    ? 'bg-slate-950 text-[#FCD116]'
                    : 'bg-slate-900 hover:bg-slate-800 text-[#FCD116]'
                }`}
              >
                <Crown className="w-4 h-4" />
                {lang === 'fr' ? 'Owner' : 'Owner'}
              </Link>
            )}
          </nav>

          {/* Right Controls: Notification Bell + Bilingual FR | EN Toggle + Auth */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Real-time Notification Bell for Everyone */}
            <NotificationBell />

            {/* Prominent FR | EN Toggle */}
            <div
              className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200 shadow-inner"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('fr')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  lang === 'fr'
                    ? 'bg-[#007A5E] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Globe className="w-3 h-3 hidden sm:inline" />
                FR
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#007A5E] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-1.5">
                {isOwner && (
                  <Link
                    to="/owner-admin"
                    title="Owner Console"
                    className="lg:hidden p-2 rounded-full bg-slate-900 text-[#FCD116] hover:bg-slate-800 shadow-xs"
                  >
                    <Crown className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors"
                >
                  <UserAvatar
                    src={profile?.avatar_url}
                    name={profile?.full_name || user.email}
                    size="sm"
                  />
                  <div className="hidden sm:block text-left leading-none">
                    <div className="text-xs font-bold text-[#0F1A17] max-w-[110px] truncate">
                      {profile?.full_name || user.email?.split('@')[0]}
                    </div>
                    <div className="text-[10px] text-[#007A5E] font-medium">
                      {roleMeta ? `${roleMeta.emoji} ${lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}` : ''}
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
                  className="p-2 rounded-full text-slate-500 hover:text-[#CE1126] hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/auth"
                  className="hidden sm:inline-flex px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/auth?mode=signup"
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#007A5E] hover:bg-[#005C46] text-white shadow-sm shadow-emerald-900/20 transition-all"
                >
                  {t.nav.signup}
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-5 h-15 items-center">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive('/') ? 'text-[#007A5E]' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>{t.nav.home}</span>
          </Link>
          <Link
            to="/actualites"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive('/actualites') ? 'text-[#007A5E]' : 'text-slate-500'
            }`}
          >
            <Newspaper className="w-5 h-5" />
            <span>{lang === 'fr' ? 'Actus' : 'News'}</span>
          </Link>
          <button
            type="button"
            onClick={() => setDynamicModalOpen(true)}
            className="flex flex-col items-center justify-center -mt-4 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007A5E] via-[#CE1126] to-[#E5A900] text-white flex items-center justify-center shadow-lg shadow-emerald-900/25 ring-4 ring-white">
              <PlusCircle className="w-6 h-6" />
            </span>
            <span className="text-[10px] font-bold text-[#007A5E] mt-0.5">
              {lang === 'fr' ? 'Autre' : 'Other'}
            </span>
          </button>
          <Link
            to="/chat"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive('/chat') ? 'text-[#007A5E]' : 'text-slate-500'
            }`}
          >
            <MessageCircle className="w-5 h-5" />
            <span>{lang === 'fr' ? 'Chat' : 'Chat'}</span>
          </Link>
          <Link
            to={user ? '/profile' : '/auth'}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              isActive('/profile') || isActive('/auth') ? 'text-[#007A5E]' : 'text-slate-500'
            }`}
          >
            {user && profile?.avatar_url ? (
              <UserAvatar src={profile.avatar_url} name={profile.full_name} size="xs" />
            ) : user ? (
              <User className="w-5 h-5" />
            ) : (
              <Compass className="w-5 h-5" />
            )}
            <span>{user ? (lang === 'fr' ? 'Profil' : 'Profile') : (lang === 'fr' ? 'Compte' : 'Auth')}</span>
          </Link>
        </div>
      </nav>
    </>
  );
};
