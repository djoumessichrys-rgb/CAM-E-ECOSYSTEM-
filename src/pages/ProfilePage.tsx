import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  Briefcase,
  Camera,
  CheckCircle2,
  CreditCard,
  Crown,
  Database,
  Download,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  PlusCircle,
  Save,
  Shield,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, formatFCFA, getRoleMeta, supabase, USER_ROLES } from '../lib/supabase';
import { fetchMyUsageSummary, type MyUsageSummary } from '../lib/userDataStore';
import { removeUserAvatar, uploadUserAvatar } from '../lib/communityHub';
import { UserAvatar } from '../components/UserAvatar';
import { PageExitArrow } from '../components/PageExitArrow';
import type { UserRole } from '../types';

export const ProfilePage: React.FC = () => {
  const {
    lang,
    user,
    profile,
    isOwner,
    orders,
    providers,
    domains,
    updateProfile,
    signOut,
    setBecomeProviderDomain,
  } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();

  const [tab, setTab] = useState<'info' | 'data' | 'orders' | 'services'>('info');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [city, setCity] = useState('Yaoundé');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Recovery Security Question state
  const [secQuestion, setSecQuestion] = useState('Quel est le nom de votre école ou lycée ?');
  const [secAnswer, setSecAnswer] = useState('');
  const [savingSec, setSavingSec] = useState(false);
  const [secFeedback, setSecFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Stored usage data summary
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageData, setUsageData] = useState<MyUsageSummary>({
    aiMessages: [],
    directConversations: [],
    providerConversations: [],
    activityLogs: [],
    orders: [],
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setRole(profile.role || 'client');
      setCity(profile.city || 'Yaoundé');
      setPhone(profile.phone || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setUsageLoading(true);
    fetchMyUsageSummary(user.id)
      .then((res) => setUsageData(res))
      .finally(() => setUsageLoading(false));
  }, [user, tab]);

  if (!user) {
    return (
      <div className="w-full flex-1 min-h-full bg-[#F7F8FA] p-4 sm:p-6 flex flex-col">
        <div className="mb-4">
          <PageExitArrow />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#007A5E] flex items-center justify-center mx-auto">
            <User className="w-8 h-8" />
          </div>
          <h1 className="font-display font-bold text-2xl text-slate-900">{t.profile.title}</h1>
          <p className="text-sm text-slate-600 max-w-md">{t.auth.loginSubtitle}</p>
          <Link
            to="/auth"
            className="inline-flex px-6 py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-semibold text-sm transition-colors"
          >
            {t.nav.login} / {t.nav.signup}
          </Link>
        </div>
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

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setAvatarUploading(true);
    setAvatarFeedback(null);
    const res = await uploadUserAvatar(user.id, file);
    if (res.error || !res.url) {
      setAvatarFeedback({
        type: 'err',
        text: res.error || (lang === 'fr' ? 'Échec du téléversement.' : 'Upload failed.'),
      });
    } else {
      await updateProfile({ avatar_url: res.url });
      setAvatarFeedback({
        type: 'ok',
        text: lang === 'fr' ? 'Photo de profil mise à jour !' : 'Profile photo updated!',
      });
      setTimeout(() => setAvatarFeedback(null), 3500);
    }
    setAvatarUploading(false);
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setAvatarUploading(true);
    setAvatarFeedback(null);
    const res = await removeUserAvatar(user.id);
    if (res.error) {
      setAvatarFeedback({ type: 'err', text: res.error });
    } else {
      await updateProfile({ avatar_url: null });
      setAvatarFeedback({
        type: 'ok',
        text: lang === 'fr' ? 'Photo retirée.' : 'Photo removed.',
      });
      setTimeout(() => setAvatarFeedback(null), 3000);
    }
    setAvatarUploading(false);
  };

  const handleSaveSecurityQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secQuestion.trim() || secAnswer.trim().length < 2) {
      setSecFeedback({
        type: 'err',
        text:
          lang === 'fr'
            ? 'Veuillez saisir une question et une réponse secrète (min 2 caractères).'
            : 'Please provide both a security question and answer (min 2 chars).',
      });
      return;
    }
    setSavingSec(true);
    setSecFeedback(null);
    const { error } = await supabase.rpc('set_my_security_question', {
      p_question: secQuestion.trim(),
      p_answer: secAnswer.trim(),
    });
    setSavingSec(false);
    if (error) {
      setSecFeedback({ type: 'err', text: error.message });
      return;
    }
    setSecAnswer('');
    setSecFeedback({
      type: 'ok',
      text:
        lang === 'fr'
          ? '🔐 Question de sécurité enregistrée ! Elle sera exigée en cas d’oubli de mot de passe.'
          : '🔐 Security question saved! It will be required if you ever reset your password.',
    });
  };

  const handleExportMyData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      platform: 'CAM-E-ECOSYSTEM',
      profile,
      orders,
      my_services: myServices,
      ai_chat_history: usageData.aiMessages,
      direct_user_chats: usageData.directConversations,
      provider_chats: usageData.providerConversations,
      activity_logs: usageData.activityLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cam-e-ecosystem-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex-1 min-h-full bg-[#F7F8FA] px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Page Exit Arrow at top-left edge */}
      <div className="flex items-center justify-between gap-2">
        <PageExitArrow />
      </div>

      {/* Owner Exclusive Console Shortcut Banner — Clean Calm Accent */}
      {isOwner && (
        <div className="rounded-2xl bg-white border border-amber-300/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase tracking-wider">
                  {lang === 'fr' ? 'Propriétaire Exclusif' : 'Exclusive App Owner'}
                </span>
                <span className="text-xs text-slate-500 font-mono">{user.email}</span>
              </div>
              <h2 className="font-display font-bold text-base text-slate-900 mt-1">
                {lang === 'fr'
                  ? 'Console Privilégiée Propriétaire CAM-E-ECOSYSTEM'
                  : 'CAM-E-ECOSYSTEM Owner Privileged Console'}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {lang === 'fr'
                  ? 'Accès complet à tous les comptes utilisateurs, profils, discussions IA, chats entre membres, commandes FCFA et journaux d’activité.'
                  : 'Full privileged access to all user accounts, profiles, AI logs, member chats, FCFA orders, and platform activity streams.'}
              </p>
            </div>
          </div>
          <Link
            to="/owner-admin"
            className="shrink-0 px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
          >
            <Shield className="w-4 h-4 text-[#FCD116]" />
            {lang === 'fr' ? 'Ouvrir Owner Console' : 'Open Owner Console'}
          </Link>
        </div>
      )}

      {/* Calm White Profile Board Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <UserAvatar
                src={profile?.avatar_url}
                name={fullName || user.email}
                size="xl"
                className="ring-2 ring-emerald-200"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => fileInputRef.current?.click()}
                title={lang === 'fr' ? 'Ajouter ou changer ma photo' : 'Upload or change profile picture'}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#007A5E] hover:bg-[#005C46] text-white flex items-center justify-center shadow-sm border-2 border-white transition cursor-pointer disabled:opacity-60"
              >
                {avatarUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                  {fullName || user.email?.split('@')[0]}
                </h1>
                {isOwner && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                    <Crown className="w-3 h-3" />
                    OWNER
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-semibold text-[#005C46]">
                  {roleMeta.emoji} {lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#007A5E]" />
                  {city}
                </span>
                <span>•</span>
                <span>{user.email}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <button
                  type="button"
                  disabled={avatarUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5 text-[#007A5E]" />
                  {profile?.avatar_url
                    ? lang === 'fr'
                      ? 'Changer ma photo'
                      : 'Change photo'
                    : lang === 'fr'
                    ? 'Ajouter ma photo'
                    : 'Add profile photo'}
                </button>
                {profile?.avatar_url && (
                  <button
                    type="button"
                    disabled={avatarUploading}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    {lang === 'fr' ? 'Retirer' : 'Remove'}
                  </button>
                )}
                {avatarFeedback && (
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      avatarFeedback.type === 'ok'
                        ? 'bg-emerald-50 text-[#005C46]'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {avatarFeedback.text}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.nav.logout}
          </button>
        </div>

        {/* Clean Segmented Profile Tabs — All Visible Without Horizontal Scrolling */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTab('info')}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'info'
                ? 'bg-[#007A5E] text-white'
                : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            {t.profile.tabInfo}
          </button>
          <button
            type="button"
            onClick={() => setTab('data')}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'data'
                ? 'bg-[#007A5E] text-white'
                : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4" />
            {lang === 'fr' ? 'Mes Données & Historique' : 'My Data & History'} (
            {usageData.aiMessages.length + usageData.activityLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'orders'
                ? 'bg-[#007A5E] text-white'
                : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            {t.profile.tabOrders} ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('services')}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'services'
                ? 'bg-[#007A5E] text-white'
                : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900'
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

      {/* Security Question Setup Card for Verified Forgot Password */}
      {tab === 'info' && (
        <form
          onSubmit={handleSaveSecurityQuestion}
          className="bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 shadow-sm space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-[#007A5E] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-[#0F1A17]">
                {lang === 'fr'
                  ? 'Sécurité & Vérification (Mot de passe oublié)'
                  : 'Security & Recovery Verification (Forgot Password)'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {lang === 'fr'
                  ? 'Ajoutez une question secrète personnelle (réponse chiffrée en SHA-256). En cas d’oubli de mot de passe, elle renforce la vérification de votre identité.'
                  : 'Add a personal security question (answer stored SHA-256 hashed). It strengthens identity verification if you ever need to reset your password.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Question secrète' : 'Security Question'}
              </label>
              <select
                value={secQuestion}
                onChange={(e) => setSecQuestion(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:border-[#007A5E] outline-none"
              >
                <option value="Quel est le nom de votre école ou lycée ?">
                  {lang === 'fr'
                    ? 'Quel est le nom de votre école ou lycée ?'
                    : 'What is the name of your school or high school?'}
                </option>
                <option value="Quel est votre quartier d'enfance au Cameroun ?">
                  {lang === 'fr'
                    ? "Quel est votre quartier d'enfance au Cameroun ?"
                    : 'What was your childhood neighborhood?'}
                </option>
                <option value="Quel est le prénom de votre meilleur ami ?">
                  {lang === 'fr'
                    ? 'Quel est le prénom de votre meilleur ami ?'
                    : "What is your best friend's first name?"}
                </option>
                <option value="Quel est votre plat camerounais préféré ?">
                  {lang === 'fr'
                    ? 'Quel est votre plat camerounais préféré ?'
                    : 'What is your favorite Cameroonian dish?'}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Votre réponse secrète' : 'Your Secret Answer'}
              </label>
              <input
                type="password"
                value={secAnswer}
                onChange={(e) => setSecAnswer(e.target.value)}
                placeholder={lang === 'fr' ? 'Saisissez votre réponse secrète...' : 'Enter your secret answer...'}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
              />
            </div>
          </div>

          {secFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold border ${
                secFeedback.type === 'ok'
                  ? 'bg-emerald-50 text-[#005C46] border-emerald-200'
                  : 'bg-rose-50 text-[#CE1126] border-rose-200'
              }`}
            >
              {secFeedback.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSec}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#FCD116] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Shield className="w-4 h-4" />
              {savingSec
                ? lang === 'fr'
                  ? 'Enregistrement...'
                  : 'Saving...'
                : lang === 'fr'
                ? 'Enregistrer ma question secrète'
                : 'Save Security Question'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Persisted User Data & Usage History */}
      {tab === 'data' && (
        <div className="space-y-5">
          {/* Storage KPI Cards + JSON Export */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#0F1A17] flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#007A5E]" />
                  {lang === 'fr'
                    ? 'Vos Données Sauvegardées sur CAM-E-ECOSYSTEM'
                    : 'Your Stored Data on CAM-E-ECOSYSTEM'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'fr'
                    ? 'Toutes vos discussions IA, chats directs avec les membres, messages prestataires, commandes et activités sont automatiquement enregistrés.'
                    : 'All your AI conversations, direct member chats, provider chats, orders, and activity logs are automatically persisted in your account.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportMyData}
                className="self-start sm:self-center px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {lang === 'fr' ? 'Exporter mes données (JSON)' : 'Export my data (JSON)'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#005C46]">
                  <Bot className="w-4 h-4" />
                  {lang === 'fr' ? 'Messages Super IA' : 'Super AI Messages'}
                </div>
                <div className="font-display font-extrabold text-2xl text-[#0F1A17] mt-1">
                  {usageData.aiMessages.length}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Users className="w-4 h-4" />
                  {lang === 'fr' ? 'Chats Membres' : 'Member Chats'}
                </div>
                <div className="font-display font-extrabold text-2xl text-[#0F1A17] mt-1">
                  {usageData.directConversations.length}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                  <MessageCircle className="w-4 h-4" />
                  {lang === 'fr' ? 'Chats Prestataires' : 'Provider Chats'}
                </div>
                <div className="font-display font-extrabold text-2xl text-[#0F1A17] mt-1">
                  {usageData.providerConversations.length}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                  <Activity className="w-4 h-4" />
                  {lang === 'fr' ? 'Activités enregistrées' : 'Saved Activities'}
                </div>
                <div className="font-display font-extrabold text-2xl text-[#0F1A17] mt-1">
                  {usageData.activityLogs.length}
                </div>
              </div>
            </div>
          </div>

          {usageLoading ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              {lang === 'fr' ? 'Chargement de votre historique...' : 'Loading your stored history...'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Recent Super AI Chats */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="font-display font-bold text-base text-[#0F1A17] flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#007A5E]" />
                  {lang === 'fr' ? 'Dernières Discussions Super IA' : 'Recent Super AI Chats'}
                </h3>
                {usageData.aiMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    {lang === 'fr'
                      ? 'Aucune discussion IA enregistrée pour le moment.'
                      : 'No AI chats saved yet.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {usageData.aiMessages.slice(0, 15).map((m) => {
                      const dom = domains.find((d) => d.slug === m.domain_slug);
                      return (
                        <Link
                          key={m.id}
                          to={`/domain/${m.domain_slug || 'education'}`}
                          className="block p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#007A5E]">
                              {m.role === 'user' ? '👤 Moi' : '🤖 Super IA'} •{' '}
                              {dom ? (lang === 'fr' ? dom.name_fr : dom.name_en) : m.domain_slug}
                            </span>
                            <span className="text-slate-400">
                              {new Date(m.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 line-clamp-2 mt-1">{m.content}</p>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Activity Timeline & Direct Chats */}
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#0F1A17] flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#CE1126]" />
                    {lang === 'fr' ? 'Journal d’Activité & Chats' : 'Activity & Chat Timeline'}
                  </h3>
                  <Link to="/chat" className="text-xs font-bold text-[#007A5E] hover:underline">
                    {lang === 'fr' ? 'Ouvrir Messagerie →' : 'Open Chat →'}
                  </Link>
                </div>
                {usageData.activityLogs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    {lang === 'fr'
                      ? 'Vos prochaines actions apparaîtront ici automatiquement.'
                      : 'Your upcoming actions will be logged here automatically.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {usageData.activityLogs.slice(0, 20).map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-[#005C46] uppercase">
                            {act.event_type.replace('_', ' ')}
                          </span>
                          <p className="text-xs text-slate-700 mt-1 break-words">{act.summary}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(act.created_at).toLocaleString([], {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Mobile Money Orders */}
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
                    <div className="font-bold text-sm text-slate-900 mt-1">
                      {ord.service_title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {ord.provider_name} • {ord.city} •{' '}
                      {new Date(ord.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display font-extrabold text-lg text-[#007A5E]">
                      {formatFCFA(ord.amount_fcfa, lang)}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-700 uppercase">
                      {ord.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: My Published Services */}
      {tab === 'services' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[#0F1A17]">
              {t.profile.tabServices}
            </h2>
            <button
              type="button"
              onClick={() => setBecomeProviderDomain('business-commerce')}
              className="px-4 py-2 rounded-xl bg-[#007A5E] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {lang === 'fr' ? 'Devenir prestataire' : 'Become a provider'}
            </button>
          </div>
          {myServices.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">{t.profile.noServices}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myServices.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5"
                >
                  <div className="font-bold text-sm text-slate-900">{p.name}</div>
                  <div className="text-xs font-semibold text-[#007A5E]">
                    {lang === 'fr' ? p.title_fr : p.title_en}
                  </div>
                  <div className="text-xs text-slate-500">
                    {p.city} • {formatFCFA(p.price_fcfa, lang)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
