import React, { useState, useEffect } from 'react';
import { Briefcase, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES } from '../lib/supabase';

export const BecomeProviderModal: React.FC = () => {
  const {
    lang,
    domains,
    profile,
    becomeProviderDomain,
    setBecomeProviderDomain,
    addProvider,
  } = useApp();
  const t = getT(lang);

  const [domainSlug, setDomainSlug] = useState(becomeProviderDomain || 'business-commerce');
  const [name, setName] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [city, setCity] = useState('Yaoundé');
  const [neighborhood, setNeighborhood] = useState('');
  const [priceFcfa, setPriceFcfa] = useState('15000');
  const [unitFr, setUnitFr] = useState('prestation');
  const [phone, setPhone] = useState('+237 6');
  const [bio, setBio] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (becomeProviderDomain) {
      setDomainSlug(becomeProviderDomain);
      setDone(false);
      if (profile) {
        setName((prev) => prev || profile.full_name || '');
        setCity(profile.city || 'Yaoundé');
        if (profile.phone) setPhone(profile.phone);
      }
    }
  }, [becomeProviderDomain, profile]);

  if (!becomeProviderDomain) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !titleFr.trim()) return;
    setSaving(true);
    const tags = tagsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    await addProvider({
      domain_slug: domainSlug,
      name,
      title_fr: titleFr,
      title_en: titleEn || titleFr,
      bio_fr: bio || titleFr,
      bio_en: bio || titleEn || titleFr,
      city,
      neighborhood: neighborhood || 'Centre-Ville',
      price_fcfa: Math.max(500, parseInt(priceFcfa, 10) || 10000),
      price_unit_fr: unitFr || 'prestation',
      price_unit_en: unitFr || 'service',
      phone,
      tags: tags.length > 0 ? tags : [city, 'Vérifié'],
    });
    setSaving(false);
    setDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden my-8">
        <div className="h-1.5 cam-tricolore-bar" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-[#007A5E] flex items-center justify-center">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#0F1A17]">
                  {t.becomeProvider.title}
                </h3>
                <p className="text-xs text-slate-600">{t.becomeProvider.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBecomeProviderDomain(null)}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {done ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#007A5E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <p className="font-bold text-base text-[#0F1A17]">{t.becomeProvider.successMsg}</p>
              <button
                type="button"
                onClick={() => setBecomeProviderDomain(null)}
                className="px-6 py-2.5 rounded-xl bg-[#007A5E] text-white font-bold text-sm cursor-pointer"
              >
                OK
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.becomeProvider.domainLabel}
                </label>
                <select
                  value={domainSlug}
                  onChange={(e) => setDomainSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:border-[#007A5E] outline-none"
                >
                  {domains.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {lang === 'fr' ? d.name_fr : d.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.becomeProvider.nameLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Dr. Paul Nkomo / Studio Kribi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.titleFrLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={titleFr}
                    onChange={(e) => setTitleFr(e.target.value)}
                    placeholder="Ex: Professeur Maths BAC"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.titleEnLabel}
                  </label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="e.g. Senior Maths Tutor"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.cityLabel}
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
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.neighborhoodLabel}
                  </label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Bastos, Akwa, Molyko..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.priceLabel} *
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    required
                    value={priceFcfa}
                    onChange={(e) => setPriceFcfa(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-[#007A5E] focus:border-[#007A5E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.unitLabel}
                  </label>
                  <input
                    type="text"
                    value={unitFr}
                    onChange={(e) => setUnitFr(e.target.value)}
                    placeholder="séance, jour, devis..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.becomeProvider.tagsLabel}
                  </label>
                  <input
                    type="text"
                    value={tagsRaw}
                    onChange={(e) => setTagsRaw(e.target.value)}
                    placeholder="Rapide, Certifié, Domicile"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.becomeProvider.bioLabel} *
                </label>
                <textarea
                  rows={3}
                  required
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Décrivez votre expérience, vos prestations et votre zone d'intervention..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#007A5E] outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
              >
                {saving ? t.auth.loading : t.becomeProvider.submitBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
