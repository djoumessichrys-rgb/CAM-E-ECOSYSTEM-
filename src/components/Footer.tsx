import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';

export const Footer: React.FC = () => {
  const { lang, setDynamicModalOpen } = useApp();
  const t = getT(lang);

  return (
    <footer className="bg-[#081F19] text-emerald-100/85 border-t border-emerald-900/40">
      <div className="h-1 w-full cam-tricolore-bar" />
      <div className="w-full px-3 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div>
            <div className="font-display font-bold text-xl text-white flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#007A5E] text-[#FCD116] flex items-center justify-center font-black">
                C
              </span>
              CAM-E-ECOSYSTEM
            </div>
            <p className="text-xs sm:text-sm text-emerald-100/75 mt-3 leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="space-y-2">
              <div className="font-bold text-[#FCD116] uppercase tracking-wider text-xs">
                {lang === 'fr' ? 'Navigation' : 'Explore'}
              </div>
              <Link to="/" className="block hover:text-white">
                {t.nav.home}
              </Link>
              <Link to="/communaute" className="block hover:text-white">
                {lang === 'fr' ? 'Statuts & Posts des Membres' : 'Member Statuses & Posts'}
              </Link>
              <Link to="/actualites" className="block hover:text-white">
                {lang === 'fr' ? 'Actualités & Concours CM' : 'Cameroon News & Concours'}
              </Link>
              <Link to="/notifications" className="block hover:text-white">
                {lang === 'fr' ? 'Centre de Notifications' : 'Notifications Center'}
              </Link>
              <Link to="/education-hub" className="block hover:text-white">
                {t.nav.educationHub}
              </Link>
              <Link to="/chat" className="block hover:text-white">
                {t.nav.chat}
              </Link>
              <button
                type="button"
                onClick={() => setDynamicModalOpen(true)}
                className="block hover:text-[#FCD116] font-semibold cursor-pointer"
              >
                {t.nav.createDomain}
              </button>
            </div>
            <div className="space-y-2">
              <div className="font-bold text-[#FCD116] uppercase tracking-wider text-xs">
                {lang === 'fr' ? 'Domaines Clés' : 'Core Domains'}
              </div>
              <Link to="/domain/carriere-metiers" className="block hover:text-white">
                {lang === 'fr' ? 'Carrière & Métiers' : 'Careers & Jobs'}
              </Link>
              <Link to="/domain/business-commerce" className="block hover:text-white">
                {lang === 'fr' ? 'Business & Commerce' : 'Business & Trade'}
              </Link>
              <Link to="/domain/agriculture" className="block hover:text-white">
                Agriculture
              </Link>
              <Link to="/domain/sante" className="block hover:text-white">
                {lang === 'fr' ? 'Santé' : 'Health'}
              </Link>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold text-[#FCD116] uppercase tracking-wider">
              {lang === 'fr' ? 'Paiements & Accès Cameroun' : 'Cameroon Payments & Access'}
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full bg-[#FFCC00] text-slate-950 font-extrabold">
                MTN MoMo *126#
              </span>
              <span className="px-3 py-1 rounded-full bg-[#FF6600] text-white font-extrabold">
                Orange Money #150#
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 text-white font-bold">
                FCFA (XAF)
              </span>
            </div>
            <p className="text-emerald-100/65 pt-2">{t.footer.rights}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
