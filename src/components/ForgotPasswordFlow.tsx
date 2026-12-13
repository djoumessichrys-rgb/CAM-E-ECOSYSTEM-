import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  CAMEROON_CITIES,
  supabase,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  USER_ROLES,
} from '../lib/supabase';
import type { UserRole } from '../types';

interface ForgotPasswordFlowProps {
  initialEmail?: string;
  onBackToLogin: (prefillEmail?: string) => void;
}

interface VerificationHints {
  masked_name: string;
  masked_phone: string | null;
  has_phone: boolean;
  has_security_question: boolean;
  security_question: string | null;
}

export const ForgotPasswordFlow: React.FC<ForgotPasswordFlowProps> = ({
  initialEmail = '',
  onBackToLogin,
}) => {
  const { lang } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState(initialEmail);
  const [challengeId, setChallengeId] = useState('');
  const [hints, setHints] = useState<VerificationHints | null>(null);

  // Step 2: Identity Verification Fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Yaoundé');
  const [role, setRole] = useState<UserRole>('client');
  const [securityAnswer, setSecurityAnswer] = useState('');

  // Step 3: Confirmed Reset Fields
  const [resetToken, setResetToken] = useState('');
  const [serverCode, setServerCode] = useState('');
  const [typedCode, setTypedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [loading, setLoading] = useState(false);
  const [sendingEmailLink, setSendingEmailLink] = useState(false);
  const [emailLinkSent, setEmailLinkSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const callResetApi = async (payload: Record<string, unknown>) => {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/verified-password-reset`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data?.ok), data };
  };

  // STEP 1: Locate account and start verification challenge
  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { ok, data } = await callResetApi({
        action: 'start_verification',
        email: email.trim().toLowerCase(),
      });
      if (!ok) {
        setErrorMsg(
          data?.error ||
            (lang === 'fr'
              ? 'Impossible de vérifier cet email.'
              : 'Unable to verify this email.')
        );
        return;
      }
      setChallengeId(data.challenge_id);
      setHints(data.hints);
      setStep(2);
    } catch {
      setErrorMsg(
        lang === 'fr'
          ? 'Erreur réseau. Veuillez réessayer.'
          : 'Network error. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Strict identity verification against real registered profile
  const handleVerifyIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { ok, data } = await callResetApi({
        action: 'verify_identity',
        challenge_id: challengeId,
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        role,
        security_answer: securityAnswer.trim(),
      });
      if (!ok) {
        setErrorMsg(
          data?.error ||
            (lang === 'fr'
              ? 'Les informations fournies ne correspondent pas au titulaire du compte.'
              : 'The information provided does not match the account holder.')
        );
        return;
      }
      setResetToken(data.reset_token);
      setServerCode(data.verification_code);
      setTypedCode('');
      setStep(3);
    } catch {
      setErrorMsg(
        lang === 'fr'
          ? 'Erreur réseau pendant la vérification.'
          : 'Network error during verification.'
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Final verified password reset
  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (typedCode.trim() !== serverCode.trim()) {
      setErrorMsg(
        lang === 'fr'
          ? 'Veuillez saisir exactement le code de confirmation à 6 chiffres affiché ci-dessus.'
          : 'Please enter the exact 6-digit confirmation code shown above.'
      );
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg(
        lang === 'fr'
          ? 'Le mot de passe doit contenir au moins 6 caractères.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg(
        lang === 'fr'
          ? 'Les deux mots de passe ne correspondent pas.'
          : 'Passwords do not match.'
      );
      return;
    }

    setLoading(true);
    try {
      const { ok, data } = await callResetApi({
        action: 'complete_reset',
        challenge_id: challengeId,
        email: email.trim().toLowerCase(),
        reset_token: resetToken,
        verification_code: typedCode.trim(),
        new_password: newPassword,
      });
      if (!ok) {
        setErrorMsg(
          data?.error ||
            (lang === 'fr'
              ? 'Échec de la réinitialisation du mot de passe.'
              : 'Failed to reset password.')
        );
        return;
      }
      setStep(4);
    } catch {
      setErrorMsg(
        lang === 'fr'
          ? 'Erreur réseau lors de la mise à jour.'
          : 'Network error while updating password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendRecoveryEmail = async () => {
    if (!email.trim()) return;
    setSendingEmailLink(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setEmailLinkSent(true);
      }
    } finally {
      setSendingEmailLink(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back to Login */}
      <button
        type="button"
        onClick={() => onBackToLogin(email)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#007A5E] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {lang === 'fr' ? 'Retour à la connexion' : 'Back to Sign In'}
      </button>

      {/* Progress Stepper */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { num: 1, fr: '1. Compte', en: '1. Account' },
          { num: 2, fr: '2. Vérification', en: '2. Verify ID' },
          { num: 3, fr: '3. Nouveau MDP', en: '3. New Password' },
        ].map((s) => {
          const done = step > s.num;
          const active = step === s.num;
          return (
            <div
              key={s.num}
              className={`rounded-xl px-2.5 py-2 text-center text-[11px] font-extrabold border transition ${
                done
                  ? 'bg-emerald-100 text-[#005C46] border-emerald-300'
                  : active
                  ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200'
              }`}
            >
              {done ? '✓ ' : ''}
              {lang === 'fr' ? s.fr : s.en}
            </div>
          );
        })}
      </div>

      {/* STEP 1: ENTER EMAIL */}
      {step === 1 && (
        <form onSubmit={handleStart} className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#007A5E] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 leading-relaxed">
              <p className="font-extrabold text-[#005C46]">
                {lang === 'fr'
                  ? 'Récupération sécurisée avec vérification d’identité'
                  : 'Secure Recovery with Identity Verification'}
              </p>
              <p className="mt-0.5">
                {lang === 'fr'
                  ? 'Avant de modifier votre mot de passe, nous vérifierons que vous êtes bien le titulaire légitime du compte.'
                  : 'Before allowing a password change, we will verify your identity to ensure you are the rightful account owner.'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'fr' ? 'Adresse email du compte *' : 'Account Email Address *'}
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

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#CE1126]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {lang === 'fr'
              ? 'Continuer vers la vérification d’identité'
              : 'Continue to Identity Verification'}
          </button>
        </form>
      )}

      {/* STEP 2: MANDATORY IDENTITY VERIFICATION */}
      {step === 2 && hints && (
        <form onSubmit={handleVerifyIdentity} className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              {lang === 'fr'
                ? 'Étape obligatoire : Vérifiez que vous êtes bien le propriétaire du compte'
                : 'Mandatory Step: Confirm you are the account owner'}
            </div>
            <p className="text-xs text-amber-900">
              {lang === 'fr'
                ? `Compte détecté (${email}) — Indice nom : ${hints.masked_name}${
                    hints.masked_phone ? ` • Téléphone : ${hints.masked_phone}` : ''
                  }`
                : `Account found (${email}) — Name hint: ${hints.masked_name}${
                    hints.masked_phone ? ` • Phone: ${hints.masked_phone}` : ''
                  }`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Nom complet enregistré *' : 'Registered Full Name *'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={hints.masked_name}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                />
              </div>
            </div>

            {hints.has_phone && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {lang === 'fr'
                    ? `Téléphone enregistré (${hints.masked_phone}) *`
                    : `Registered Phone (${hints.masked_phone}) *`}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+237 6XX XXX XXX"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Ville enregistrée *' : 'Registered City *'}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#CE1126] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm bg-white outline-none"
                >
                  {CAMEROON_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Rôle du compte *' : 'Registered Account Role *'}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm bg-white outline-none"
              >
                {USER_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.emoji} {lang === 'fr' ? r.label_fr : r.label_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hints.has_security_question && hints.security_question && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <label className="block text-xs font-extrabold text-[#005C46]">
                🔐 {lang === 'fr' ? 'Question secrète personnelle :' : 'Personal Security Question:'}{' '}
                <span className="text-slate-900">{hints.security_question}</span>
              </label>
              <input
                type="text"
                required
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
                placeholder={
                  lang === 'fr' ? 'Votre réponse secrète...' : 'Your secret answer...'
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm outline-none focus:border-[#007A5E]"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#CE1126]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {lang === 'fr' ? 'Vérifier mon identité' : 'Verify My Identity'}
          </button>

          {/* Optional Email Link Alternative */}
          <div className="pt-3 border-t border-slate-100 text-center space-y-2">
            {emailLinkSent ? (
              <p className="text-xs font-bold text-[#007A5E]">
                ✉️{' '}
                {lang === 'fr'
                  ? `Un lien de réinitialisation a aussi été envoyé à ${email}. Vérifiez vos emails/spams.`
                  : `A recovery link was also sent to ${email}. Check your inbox/spam.`}
              </p>
            ) : (
              <button
                type="button"
                disabled={sendingEmailLink}
                onClick={handleSendRecoveryEmail}
                className="text-xs font-bold text-slate-500 hover:text-[#007A5E] underline cursor-pointer"
              >
                {sendingEmailLink
                  ? lang === 'fr'
                    ? 'Envoi du lien...'
                    : 'Sending link...'
                  : lang === 'fr'
                  ? 'Ou recevoir un lien de réinitialisation par email'
                  : 'Or send a recovery link via email'}
              </button>
            )}
          </div>
        </form>
      )}

      {/* STEP 3: VERIFIED -> SET NEW PASSWORD */}
      {step === 3 && (
        <form onSubmit={handleCompleteReset} className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#005C46]">
              <CheckCircle2 className="w-5 h-5 text-[#007A5E]" />
              {lang === 'fr'
                ? 'Identité vérifiée avec succès !'
                : 'Identity Verified Successfully!'}
            </div>
            <p className="text-xs text-slate-700">
              {lang === 'fr'
                ? 'Pour confirmer la réinitialisation sécurisée de votre compte, saisissez ce code de validation unique à 6 chiffres et choisissez votre nouveau mot de passe :'
                : 'To confirm your verified password reset, enter this one-time 6-digit validation code and choose your new password:'}
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-dashed border-[#007A5E] font-mono font-extrabold text-lg tracking-[0.25em] text-[#005C46]">
              <KeyRound className="w-4 h-4 text-amber-500" />
              {serverCode}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'fr' ? 'Code de confirmation à 6 chiffres *' : '6-Digit Confirmation Code *'}
            </label>
            <input
              type="text"
              required
              maxLength={6}
              inputMode="numeric"
              value={typedCode}
              onChange={(e) => setTypedCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] font-mono text-base tracking-[0.2em] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Nouveau mot de passe *' : 'New Password *'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'fr' ? 'Confirmer le mot de passe *' : 'Confirm Password *'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-[#CE1126]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#007A5E] to-[#005C46] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {lang === 'fr'
              ? 'Enregistrer mon nouveau mot de passe'
              : 'Save My New Password'}
          </button>
        </form>
      )}

      {/* STEP 4: SUCCESS */}
      {step === 4 && (
        <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#007A5E] text-[#FCD116] flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display font-bold text-xl text-[#0F1A17]">
              {lang === 'fr'
                ? 'Mot de passe mis à jour avec succès !'
                : 'Password Updated Successfully!'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === 'fr'
                ? 'Votre identité a été vérifiée et votre nouveau mot de passe est actif. Vous pouvez maintenant vous connecter.'
                : 'Your identity was verified and your new password is now active. You can sign in right away.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBackToLogin(email)}
            className="px-6 py-3 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] text-white font-extrabold text-sm shadow cursor-pointer"
          >
            {lang === 'fr' ? 'Se connecter maintenant' : 'Sign In Now'}
          </button>
        </div>
      )}
    </div>
  );
};
