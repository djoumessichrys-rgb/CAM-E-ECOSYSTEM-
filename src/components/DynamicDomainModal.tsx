import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Sparkles, Wand2, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';

const SUGGESTIONS_FR = [
  'Plongée sous-marine',
  'Apiculture',
  'Architecture',
  'Énergie Solaire',
  'Cinéma & Réalisation',
  'Mode & Couture',
  'Immobilier',
  'Robotique & Drones',
  'Pisciculture',
  'Aviation',
];

const SUGGESTIONS_EN = [
  'Scuba Diving',
  'Beekeeping',
  'Architecture',
  'Solar Energy',
  'Cinema & Film',
  'Fashion & Tailoring',
  'Real Estate',
  'Robotics & Drones',
  'Fish Farming',
  'Aviation',
];

export const DynamicDomainModal: React.FC = () => {
  const { lang, dynamicModalOpen, setDynamicModalOpen, createOrGetDynamicDomain } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();

  const [domainInput, setDomainInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  if (!dynamicModalOpen) return null;

  const steps = [
    t.dynamicModal.step1,
    t.dynamicModal.step2,
    t.dynamicModal.step3,
    t.dynamicModal.step4,
  ];

  const handleCreate = async (rawName?: string) => {
    const target = (rawName ?? domainInput).trim();
    if (!target || generating) return;

    setDomainInput(target);
    setGenerating(true);
    setStepIndex(0);

    // Smooth visual step progression while creating + persisting in Supabase
    const timer1 = setTimeout(() => setStepIndex(1), 350);
    const timer2 = setTimeout(() => setStepIndex(2), 750);

    const created = await createOrGetDynamicDomain(target);

    setTimeout(() => setStepIndex(3), 1050);

    setTimeout(() => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setGenerating(false);
      setDomainInput('');
      setDynamicModalOpen(false);
      navigate(`/domain/${created.slug}`);
    }, 1450);
  };

  const suggestions = lang === 'fr' ? SUGGESTIONS_FR : SUGGESTIONS_EN;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-900/15 animate-[fadeIn_0.2s_ease-out]">
        <div className="h-1.5 cam-tricolore-bar" />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007A5E] via-[#CE1126] to-[#E5A900] text-white flex items-center justify-center shadow-lg">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-[#0F1A17]">
                  {t.dynamicModal.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {t.dynamicModal.subtitle}
                </p>
              </div>
            </div>
            {!generating && (
              <button
                type="button"
                onClick={() => setDynamicModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {!generating ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreate();
              }}
              className="space-y-5"
            >
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  {t.dynamicModal.inputLabel}
                </label>
                <div className="relative">
                  <Wand2 className="w-5 h-5 text-[#007A5E] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    placeholder={t.dynamicModal.inputPlaceholder}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 border-emerald-200 focus:border-[#007A5E] focus:ring-4 focus:ring-emerald-500/15 outline-none text-base font-medium text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  {t.dynamicModal.popularSuggestions}
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleCreate(s)}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-[#007A5E] text-[#005C46] hover:text-white border border-emerald-200 transition-colors cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDynamicModalOpen(false)}
                  className="px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {t.dynamicModal.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={!domainInput.trim()}
                  className="px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-[#007A5E] to-[#005C46] hover:brightness-110 disabled:opacity-40 text-white shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FCD116]" />
                  {t.dynamicModal.submitBtn}
                </button>
              </div>
            </form>
          ) : (
            <div className="py-5 space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <Loader2 className="w-6 h-6 text-[#007A5E] animate-spin shrink-0" />
                <div>
                  <div className="font-bold text-[#0F1A17] text-base">
                    « {domainInput} »
                  </div>
                  <div className="text-xs text-[#007A5E] font-medium">
                    CAM-E-ECOSYSTEM Dynamic Engine
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {steps.map((label, idx) => {
                  const done = idx < stepIndex;
                  const active = idx === stepIndex;
                  return (
                    <div
                      key={label}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                        done
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                          : active
                          ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                          : 'bg-slate-50 border-slate-100 text-slate-400'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#007A5E] shrink-0" />
                      ) : active ? (
                        <Loader2 className="w-5 h-5 text-amber-600 animate-spin shrink-0" />
                      ) : (
                        <span className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                      )}
                      <span className="text-sm">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
