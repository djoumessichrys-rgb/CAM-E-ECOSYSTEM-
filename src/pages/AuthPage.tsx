import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Lock, Mail, MapPin, Phone, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, supabase, USER_ROLES } from '../lib/supabase';
import { ForgotPasswordFlow } from '../components/ForgotPasswordFlow';
import { PageExitArrow } from '../components/PageExitArrow';
import type { UserRole } from '../types';

export const AuthPage: React.FC = () => {
  const { lang, signIn, signUp } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode');
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>(
    initialMode === 'signup'
      ? 'signup'
      : initialMode === 'forgot'
      ? 'forgot'
      : initialMode === 'reset'
      ? 'reset'
      : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+237 6');
  const [city, setCity] = useState('Yaoundé');
  const [role, setRole] = useState<UserRole>('client');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Support Supabase email recovery link callbacks automatically
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset');
        setErrorMsg('');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleEmailLinkPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (resetNewPwd.length < 6) {
      setErrorMsg(
        lang === 'fr'
          ? 'Le mot de passe doit contenir au moins 6 caractères.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (resetNewPwd !== resetConfirmPwd) {
      setErrorMsg(
        lang === 'fr'
          ? 'Les deux mots de passe ne correspondent pas.'
          : 'Passwords do not match.'
      );
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: resetNewPwd });
    setLoading(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg(
      lang === 'fr'
        ? 'Mot de passe mis à jour avec succès ! Redirection...'
        : 'Password updated successfully! Redirecting...'
    );
    setTimeout(() => navigate('/profile'), 900);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    if (mode === 'login') {
      const { error } = await signIn(email, password);
      setLoading(false);
      if (error) {
        setErrorMsg(error);
        return;
      }
      setSuccessMsg(t.auth.loginSuccess);
      setTimeout(() => navigate('/profile'), 500);
    } else {
      if (password.length < 6) {
        setLoading(false);
        setErrorMsg(
          lang === 'fr'
            ? 'Le mot de passe doit contenir au moins 6 caractères.'
            : 'Password must be at least 6 characters.'
        );
        return;
      }
      const { error } = await signUp({
        email,
        password,
        full_name: fullName,
        role,
        city,
        phone,
      });
      setLoading(false);
      if (error) {
        setErrorMsg(error);
        return;
      }
      setSuccessMsg(t.auth.signupSuccess);
      setTimeout(() => navigate('/profile'), 600);
    }
  };

  return (
    <div className="w-full flex-1 min-h-full bg-[#F7F8FA] flex flex-col px-3 sm:px-6 py-4 sm:py-6">
      <div className="w-full max-w-2xl mx-auto mb-3">
        <PageExitArrow />
      </div>
      <div className="flex-1 flex items-center justify-center">
      <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <div className="h-[2.5px] cam-tricolore-bar shrink-0" />

        <div className="flex-1 w-full p-5 sm:p-8 flex flex-col justify-center">
          {/* Header */}
          <div className="text-center max-w-lg mx-auto mb-7">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#007A5E] text-xs font-bold border border-emerald-200 mb-3">
              <ShieldCheck className="w-4 h-4" />
              Supabase Auth & Database 🇨🇲
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F1A17]">
              {mode === 'forgot'
                ? lang === 'fr'
                  ? 'Mot de passe oublié'
                  : 'Forgot Your Password'
                : mode === 'reset'
                ? lang === 'fr'
                  ? 'Nouveau mot de passe'
                  : 'Choose a New Password'
                : mode === 'login'
                ? t.auth.loginTitle
                : t.auth.signupTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              {mode === 'forgot'
                ? lang === 'fr'
                  ? 'Vérifiez d’abord votre identité pour réinitialiser votre mot de passe en toute sécurité.'
                  : 'Complete the identity verification steps first to safely reset your password.'
                : mode === 'reset'
                ? lang === 'fr'
                  ? 'Saisissez votre nouveau mot de passe ci-dessous.'
                  : 'Enter your new password below.'
                : mode === 'login'
                ? t.auth.loginSubtitle
                : t.auth.signupSubtitle}
            </p>
          </div>

          {/* Segmented Toggle (shown on login/signup) */}
          {(mode === 'login' || mode === 'signup') && (
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 max-w-sm mx-auto mb-7">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#007A5E] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.auth.tabLogin}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#007A5E] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.auth.tabSignup}
              </button>
            </div>
          )}

          {mode === 'forgot' ? (
            <ForgotPasswordFlow
              initialEmail={email}
              onBackToLogin={(prefill) => {
                if (prefill) setEmail(prefill);
                setPassword('');
                setErrorMsg('');
                setSuccessMsg('');
                setMode('login');
              }}
            />
          ) : mode === 'reset' ? (
            <form onSubmit={handleEmailLinkPasswordUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {lang === 'fr' ? 'Nouveau mot de passe *' : 'New Password *'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetNewPwd}
                    onChange={(e) => setResetNewPwd(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {lang === 'fr' ? 'Confirmer le mot de passe *' : 'Confirm Password *'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetConfirmPwd}
                    onChange={(e) => setResetConfirmPwd(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                  />
                </div>
              </div>
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#CE1126]">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#007A5E] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {successMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm cursor-pointer"
              >
                {loading
                  ? t.auth.loading
                  : lang === 'fr'
                  ? 'Mettre à jour mon mot de passe'
                  : 'Update My Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {t.auth.fullName} *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Sandrine Mbarga"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {t.auth.phone}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+237 677 00 00 00"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t.auth.city}
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#CE1126] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm font-medium outline-none bg-white"
                    >
                      {CAMEROON_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* All 9 Required Ecosystem Roles */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    {t.auth.selectRole} (9 {lang === 'fr' ? 'rôles' : 'roles'}) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {USER_ROLES.map((r) => {
                      const active = role === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRole(r.id)}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#007A5E] bg-emerald-50 shadow-sm'
                              : 'border-slate-200 hover:border-emerald-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{r.emoji}</span>
                            <span className="font-bold text-xs sm:text-sm text-[#0F1A17]">
                              {lang === 'fr' ? r.label_fr : r.label_en}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {lang === 'fr' ? r.desc_fr : r.desc_en}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.auth.email} *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@email.cm"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.auth.password} *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                  />
                </div>
                {mode === 'login' && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setSuccessMsg('');
                        setMode('forgot');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#007A5E] hover:text-[#005C46] hover:underline cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {lang === 'fr' ? 'Mot de passe oublié ?' : 'Forgot your password?'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-[#CE1126]">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-semibold text-[#007A5E] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#007A5E] to-[#005C46] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm sm:text-base shadow-lg shadow-emerald-900/20 transition-all cursor-pointer"
            >
              {loading
                ? t.auth.loading
                : mode === 'login'
                ? t.auth.loginBtn
                : t.auth.signupBtn}
            </button>
          </form>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
