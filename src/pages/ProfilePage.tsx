import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  LogOut,
  MapPin,
  PlusCircle,
  Save,
  User,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, formatFCFA, getRoleMeta, USER_ROLES } from '../lib/supabase';
import type { UserRole } from '../types';

export const ProfilePage: React.FC = () => {
  const {
    lang,
    user,
    profile,
    orders,
    providers,
    updateProfile,
    signOut,
    setBecomeProviderDomain,
  } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();

  const [tab, setTab] = useState<'info' | 'orders' | 'services'>('info');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [city, setCity] = useState('Yaoundé');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setRole(profile.role || 'client');
      setCity(profile.city || 'Yaoundé');
      setPhone(profile.phone || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-[#007A5E] flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h1 className="font-display font-bold text-2xl text-[#0F1A17]">{t.profile.title}</h1>
        <p className="text-sm text-slate-600">{t.auth.loginSubtitle}</p>
        <Link
          to="/auth"
          className="inline-flex px-6 py-3 rounded-xl bg-[#007A5E] text-white font-bold text-sm"
        >
          {t.nav.login} / {t.nav.signup}
        </Link>
      </div>
    );
  }

  const roleMeta = getRoleMeta(role);
  const myServices = providers.filter((p) => p.user_id === user.id);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateProfile({
      full_name: fullName,
      role,
      city,
      phone,
      bio,
      preferred_language: lang,
    });
    setSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-16 space-y-6">
      {/* Top Profile Banner */}
      <div className="bg-gradient-to-r from-[#005C46] via-[#007A5E] to-[#0B3A2D] text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FCD116] text-slate-950 font-display font-bold text-2xl flex items-center justify-center shadow-lg">
              {(fullName || user.email || 'U').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl">
                {fullName || user.email?.split('@')[0]}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-emerald-100">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-bold text-[#FCD116]">
                  {roleMeta.emoji} {lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {city}
                </span>
                <span>•</span>
                <span>{user.email}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="self-start sm:self-center px-4 py-2.5 rounded-xl bg-white/15 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.nav.logout}
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('info')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'info' ? 'bg-white text-[#0F1A17]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <User className="w-4 h-4" />
            {t.profile.tabInfo}
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'orders' ? 'bg-white text-[#0F1A17]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            {t.profile.tabOrders} ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('services')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === 'services' ? 'bg-white text-[#0F1A17]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            {t.profile.tabServices} ({myServices.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Edit Profile & Role */}
      {tab === 'info' && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.auth.fullName}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.auth.phone}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.auth.city}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none bg-white"
              >
                {CAMEROON_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.auth.selectRole}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold focus:border-[#007A5E] outline-none bg-white"
              >
                {USER_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.emoji} {lang === 'fr' ? r.label_fr : r.label_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Présentez votre activité, classe ou objectif au Cameroun...'
                  : 'Share your activity, studies, or goals in Cameroon...'
              }
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#007A5E]">
                <CheckCircle2 className="w-4 h-4" />
                {t.profile.savedSuccess}
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? t.auth.loading : t.profile.saveChanges}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Mobile Money Orders */}
      {tab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          {orders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-slate-600 text-sm">{t.profile.noOrders}</p>
              <Link
                to="/"
                className="inline-flex px-5 py-2.5 rounded-xl bg-[#007A5E] text-white font-bold text-xs"
              >
                {t.chat.browseDomains}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.reference}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#005C46]">
                        {ord.reference}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                          ord.payment_method === 'mtn_momo'
                            ? 'bg-[#FFCC00] text-slate-950'
                            : 'bg-[#FF6600] text-white'
                        }`}
                      >
                        {ord.payment_method === 'mtn_momo' ? 'MTN MoMo' : 'Orange Money'}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900 mt-1.5">
                      {ord.provider_name} — {ord.service_title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ord.city} • {new Date(ord.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display font-bold text-lg text-[#007A5E]">
                      {formatFCFA(ord.amount_fcfa, lang)}
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700">
                      {t.payment.statusPaid}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: User Provider Services */}
      {tab === 'services' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#0F1A17]">
              {t.profile.tabServices}
            </h2>
            <button
              type="button"
              onClick={() => setBecomeProviderDomain(roleMeta.defaultDomain)}
              className="px-4 py-2 rounded-xl bg-[#007A5E] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#FCD116]" />
              {t.profile.publishServiceBtn}
            </button>
          </div>

          {myServices.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">{t.profile.noServices}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myServices.map((s) => (
                <Link
                  key={s.id}
                  to={`/domain/${s.domain_slug}`}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-[#007A5E] transition-colors"
                >
                  <div className="font-bold text-sm text-slate-900">{s.name}</div>
                  <div className="text-xs text-[#007A5E] font-semibold mt-0.5">
                    {lang === 'fr' ? s.title_fr : s.title_en}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>{s.city}</span>
                    <span className="font-bold text-slate-900">
                      {formatFCFA(s.price_fcfa, lang)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
