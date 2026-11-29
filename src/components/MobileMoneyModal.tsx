import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, formatFCFA } from '../lib/supabase';
import { ProviderAvatar } from './ProviderAvatar';
import type { OrderItem, PaymentMethod } from '../types';

export const MobileMoneyModal: React.FC = () => {
  const { lang, profile, paymentTarget, setPaymentTarget, createOrder } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();

  const [step, setStep] = useState<'form' | 'ussd' | 'receipt'>('form');
  const [operator, setOperator] = useState<PaymentMethod>('mtn_momo');
  const [phone, setPhone] = useState('677 45 21 90');
  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('Yaoundé');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [pin, setPin] = useState('');
  const [processing, setProcessing] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<OrderItem | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (paymentTarget) {
      setStep('form');
      setQuantity(1);
      setNotes('');
      setPin('');
      setErrorMsg('');
      setCompletedOrder(null);
      setCustomerName(profile?.full_name || '');
      setCity(profile?.city || paymentTarget.city || 'Yaoundé');
      if (profile?.phone) {
        const clean = profile.phone.replace(/^\+237\s*/, '');
        setPhone(clean);
      } else {
        setPhone(operator === 'mtn_momo' ? '677 45 21 90' : '699 45 21 90');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentTarget]);

  if (!paymentTarget) return null;

  const totalFcfa = paymentTarget.price_fcfa * quantity;
  const serviceTitle = lang === 'fr' ? paymentTarget.title_fr : paymentTarget.title_en;

  const handleProceedToUssd = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) {
      setErrorMsg(
        lang === 'fr'
          ? 'Veuillez saisir un numéro camerounais valide à 9 chiffres (ex: 677 12 34 56).'
          : 'Please enter a valid 9-digit Cameroon number (e.g. 677 12 34 56).'
      );
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg(lang === 'fr' ? 'Veuillez indiquer votre nom.' : 'Please enter your name.');
      return;
    }
    setErrorMsg('');
    setStep('ussd');
  };

  const handleConfirmPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim().length < 4) {
      setErrorMsg(
        lang === 'fr'
          ? 'Entrez 4 chiffres de simulation (ex: 1234).'
          : 'Enter any 4 simulation digits (e.g. 1234).'
      );
      return;
    }
    setErrorMsg('');
    setProcessing(true);

    setTimeout(async () => {
      const order = await createOrder({
        provider: paymentTarget,
        customer_name: customerName,
        customer_phone: `+237 ${phone.trim()}`,
        payment_method: operator,
        payment_phone: `+237 ${phone.trim()}`,
        city,
        quantity,
        notes,
      });
      setCompletedOrder(order);
      setProcessing(false);
      setStep('receipt');
    }, 900);
  };

  const handleDownloadReceipt = () => {
    if (!completedOrder) return;
    const text = [
      '==================================================',
      '        CAM-E-ECOSYSTEM — REÇU OFFICIEL FCFA      ',
      '==================================================',
      `Référence : ${completedOrder.reference}`,
      `Date      : ${new Date(completedOrder.created_at).toLocaleString()}`,
      `Client    : ${completedOrder.customer_name}`,
      `Ville     : ${completedOrder.city}`,
      `Prestataire: ${completedOrder.provider_name}`,
      `Service   : ${completedOrder.service_title}`,
      `Opérateur : ${completedOrder.payment_method === 'mtn_momo' ? 'MTN Mobile Money (MoMo)' : 'Orange Money (OM)'}`,
      `Téléphone : ${completedOrder.payment_phone}`,
      `Montant   : ${formatFCFA(completedOrder.amount_fcfa, lang)}`,
      `Statut    : PAYÉ & CONFIRMÉ`,
      '==================================================',
      'Merci d’utiliser CAM-E-ECOSYSTEM 🇨🇲',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${completedOrder.reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isMtn = operator === 'mtn_momo';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden my-6">
        <div
          className={`h-2 ${
            isMtn
              ? 'bg-gradient-to-r from-[#FFCC00] via-[#FCD116] to-[#007A5E]'
              : 'bg-gradient-to-r from-[#FF6600] via-[#CE1126] to-[#FCD116]'
          }`}
        />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#0F1A17] flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#007A5E]" />
              {t.payment.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.payment.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setPaymentTarget(null)}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Provider Summary Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ProviderAvatar src={paymentTarget.avatar_url} name={paymentTarget.name} size="sm" />
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">{paymentTarget.name}</div>
              <div className="text-xs text-slate-500 truncate">{serviceTitle}</div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-display font-bold text-base text-[#007A5E]">
              {formatFCFA(totalFcfa, lang)}
            </div>
            <div className="text-[11px] text-slate-500">{paymentTarget.city}</div>
          </div>
        </div>

        {/* Step 1: Checkout Form */}
        {step === 'form' && (
          <form onSubmit={handleProceedToUssd} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {t.payment.chooseOperator}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOperator('mtn_momo');
                    if (phone.startsWith('69')) setPhone('677 45 21 90');
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    isMtn
                      ? 'border-[#FFCC00] bg-amber-50/90 shadow-md'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#FFCC00] text-slate-950 font-black text-xs">
                      MTN
                    </span>
                    <span className="font-bold text-xs text-slate-900">MoMo</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">{t.payment.mtnDesc}</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOperator('orange_money');
                    if (phone.startsWith('67')) setPhone('699 45 21 90');
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    !isMtn
                      ? 'border-[#FF6600] bg-orange-50/90 shadow-md'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#FF6600] text-white font-black text-xs">
                      OM
                    </span>
                    <span className="font-bold text-xs text-slate-900">Orange Money</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">{t.payment.orangeDesc}</p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.payment.phoneLabel} *
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 focus-within:border-[#007A5E] overflow-hidden bg-white">
                  <span className="px-3 py-2.5 bg-slate-100 text-xs font-bold text-slate-700 border-r border-slate-200">
                    +237
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.payment.phonePlaceholder}
                    className="w-full px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.payment.quantityLabel}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 rounded-xl border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="flex-1 text-center font-bold text-sm">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-10 h-10 rounded-xl border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.payment.customerName} *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Jean-Marc Nkolo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.payment.cityLabel}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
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
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.payment.notesLabel}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.payment.notesPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
              />
            </div>

            {/* FCFA Cost Breakdown */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t.payment.serviceFee}</span>
                <span className="font-semibold">{formatFCFA(totalFcfa, lang)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.payment.platformFee}</span>
                <span className="font-semibold text-[#007A5E]">{t.payment.free}</span>
              </div>
              <div className="pt-2 mt-1 border-t border-emerald-200 flex justify-between font-display font-bold text-base text-[#0F1A17]">
                <span>{t.payment.total}</span>
                <span className="text-[#007A5E]">{formatFCFA(totalFcfa, lang)}</span>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-[#CE1126] bg-rose-50 px-3 py-2 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isMtn
                  ? 'bg-[#FFCC00] hover:bg-[#f0c000] text-slate-950'
                  : 'bg-[#FF6600] hover:bg-[#e85c00] text-white'
              }`}
            >
              <Lock className="w-4 h-4" />
              {t.payment.payNowBtn} — {formatFCFA(totalFcfa, lang)}
            </button>
          </form>
        )}

        {/* Step 2: Interactive USSD Push Simulation */}
        {step === 'ussd' && (
          <form onSubmit={handleConfirmPin} className="p-6 space-y-5">
            <div
              className={`rounded-3xl p-5 border-2 ${
                isMtn
                  ? 'bg-slate-950 text-white border-[#FFCC00]'
                  : 'bg-slate-950 text-white border-[#FF6600]'
              } shadow-xl`}
            >
              <div className="flex items-center justify-between text-xs mb-3 opacity-80">
                <span className="font-bold">
                  {isMtn ? 'MTN MoMo • *126#' : 'Orange Money • #150#'}
                </span>
                <span>CAMEROON 4G</span>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-2 text-sm">
                <div className="font-bold text-[#FCD116]">{t.payment.ussdTitle}</div>
                <p className="text-xs text-white/85 leading-relaxed">
                  {isMtn ? t.payment.ussdDescMtn : t.payment.ussdDescOrange}{' '}
                  <strong className="text-white">+237 {phone}</strong>.
                </p>
                <div className="pt-2 border-t border-white/15 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/70">{lang === 'fr' ? 'Marchand :' : 'Merchant:'}</span>
                    <span className="font-bold">CAM-E • {paymentTarget.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">{lang === 'fr' ? 'Montant :' : 'Amount:'}</span>
                    <span className="font-bold text-[#FCD116]">{formatFCFA(totalFcfa, lang)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs text-white/80 mb-1.5">
                  {t.payment.ussdPromptLabel}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={5}
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="• • • •"
                  className="w-full px-4 py-3 rounded-xl bg-white text-slate-950 text-center tracking-[0.6em] font-bold text-lg outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-[#CE1126] bg-rose-50 px-3 py-2 rounded-xl">
                {errorMsg}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                disabled={processing}
                onClick={() => setStep('form')}
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {t.payment.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={processing}
                className="flex-1 py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#FCD116]" />
                {processing ? t.auth.loading : t.payment.confirmPinBtn}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Digital Receipt */}
        {step === 'receipt' && completedOrder && (
          <div className="p-6 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#007A5E] flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="font-display font-bold text-xl text-[#0F1A17]">
                {t.payment.successTitle}
              </h4>
              <p className="text-xs text-slate-600">{t.payment.successSubtitle}</p>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payment.receiptRef}</span>
                <span className="font-mono font-bold text-slate-900">{completedOrder.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payment.receiptProvider}</span>
                <span className="font-bold text-slate-900">{completedOrder.provider_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payment.receiptOperator}</span>
                <span className="font-bold text-slate-900">
                  {completedOrder.payment_method === 'mtn_momo' ? 'MTN MoMo' : 'Orange Money'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.payment.receiptAmount}</span>
                <span className="font-display font-bold text-base text-[#007A5E]">
                  {formatFCFA(completedOrder.amount_fcfa, lang)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-emerald-200">
                <span className="text-slate-500">{t.payment.receiptStatus}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#007A5E] text-white text-[11px] font-bold">
                  {t.payment.statusPaid}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t.payment.downloadReceipt}
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = paymentTarget.id;
                  setPaymentTarget(null);
                  navigate(`/chat/${targetId}`);
                }}
                className="py-2.5 px-4 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                {t.payment.openChatWithProvider}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
