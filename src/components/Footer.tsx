import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';

export const Footer: React.FC = () => {
  const { lang, setDynamicModalOpen } = useApp();
  const t = getT(lang);

  return (
    <footer className="w-full bg-white text-slate-600 border-t border-slate-200/90">
      <div className="h-[2px] w-full cam-tricolore-bar opacity-80" />
      <div className="w-full px-4 sm:px-6 py-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div>
            <div className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#007A5E] text-white flex items-center justify-center font-black text-sm">
                C
              </span>
              CAM-E-ECOSYSTEM
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-2.5 leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="space-y-2">
              <div className="font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                {lang === 'fr' ? 'Navigation' : 'Explore'}
              </div>
              <Link to="/" className="block text-slate-600 hover:text-[#007A5E] transition-colors">
                {t.nav.home}
              </Link>
              <Link
                to="/actualites"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {lang === 'fr' ? 'Actualités & Concours CM' : 'Cameroon News & Concours'}
              </Link>
              <Link
                to="/notifications"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {lang === 'fr' ? 'Centre de Notifications' : 'Notifications Center'}
              </Link>
              <Link
                to="/education-hub"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {t.nav.educationHub}
              </Link>
              <Link
                to="/chat"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {t.nav.chat}
              </Link>
              <button
                type="button"
                onClick={() => setDynamicModalOpen(true)}
                className="block text-[#007A5E] hover:text-[#005C46] font-semibold cursor-pointer"
              >
                {t.nav.createDomain}
              </button>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
                {lang === 'fr' ? 'Domaines Clés' : 'Core Domains'}
              </div>
              <Link
                to="/domain/carriere-metiers"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {lang === 'fr' ? 'Carrière & Métiers' : 'Careers & Jobs'}
              </Link>
              <Link
                to="/domain/business-commerce"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {lang === 'fr' ? 'Business & Commerce' : 'Business & Trade'}
              </Link>
              <Link
                to="/domain/agriculture"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                Agriculture
              </Link>
              <Link
                to="/domain/sante"
                className="block text-slate-600 hover:text-[#007A5E] transition-colors"
              >
                {lang === 'fr' ? 'Santé' : 'Health'}
              </Link>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-semibold text-slate-900 uppercase tracking-wider text-[11px]">
              {lang === 'fr' ? 'Paiements & Accès Cameroun' : 'Cameroon Payments & Access'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                MTN MoMo *126#
              </span>
              <span className="px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-800 font-semibold">
                Orange Money #150#
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                FCFA (XAF)
              </span>
            </div>
            <p className="text-slate-400 pt-2">{t.footer.rights}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
