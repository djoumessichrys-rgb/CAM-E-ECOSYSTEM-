import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Calendar,
  ExternalLink,
  Eye,
  MapPin,
  Megaphone,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getCategoryMeta, rankPersonalizedPublications } from '../lib/communityHub';
import { supabase } from '../lib/supabase';
import { FormattedText } from '../components/FormattedText';
import { PageExitArrow } from '../components/PageExitArrow';
import type { PublicationCategory, PublicationItem } from '../types';

type FilterTab = 'for_you' | 'all' | PublicationCategory;

export const NewsOpportunitiesPage: React.FC = () => {
  const { lang, publications, profile, userAIHistoryText, domains } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<FilterTab>('for_you');
  const [search, setSearch] = useState('');
  const [selectedPub, setSelectedPub] = useState<PublicationItem | null>(null);

  const ranked = useMemo(
    () =>
      rankPersonalizedPublications({
        publications,
        aiHistoryText: userAIHistoryText,
        userRole: profile?.role,
      }),
    [publications, userAIHistoryText, profile?.role]
  );

  // Support deep link /actualites?id=<uuid>
  useEffect(() => {
    const idParam = searchParams.get('id');
    if (idParam && publications.length > 0) {
      const found = publications.find((p) => p.id === idParam);
      if (found) setSelectedPub(found);
    }
  }, [publications, searchParams]);

  // Increment view count when opening publication detail
  useEffect(() => {
    if (!selectedPub) return;
    supabase.rpc('increment_publication_view', { pub_id: selectedPub.id }).then(() => {});
  }, [selectedPub?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ranked.filter(({ publication: p, aiRecommended }) => {
      if (activeTab === 'for_you') {
        // Show AI matches first, plus featured/concours/opportunities so tab is always rich
      } else if (activeTab !== 'all' && p.category !== activeTab) {
        return false;
      }

      if (!q) {
        if (activeTab === 'for_you') return aiRecommended || p.is_featured || p.category === 'concours' || p.category === 'opportunite';
        return true;
      }

      const haystack = `${p.title_fr} ${p.title_en} ${p.summary_fr} ${p.summary_en} ${p.city} ${(p.keywords || []).join(' ')} ${p.source_name || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeTab, ranked, search]);

  const aiMatchedCount = ranked.filter((r) => r.aiRecommended).length;

  const openPub = (pub: PublicationItem) => {
    setSelectedPub(pub);
    setSearchParams({ id: pub.id }, { replace: true });
  };

  const closePub = () => {
    setSelectedPub(null);
    setSearchParams({}, { replace: true });
  };

  const tabs: Array<{ id: FilterTab; labelFr: string; labelEn: string; emoji: string }> = [
    { id: 'for_you', labelFr: 'Pour Vous (Super IA)', labelEn: 'For You (Super AI)', emoji: '✨' },
    { id: 'all', labelFr: 'Tout voir', labelEn: 'All', emoji: '🇨🇲' },
    { id: 'concours', labelFr: 'Concours', labelEn: 'Concours', emoji: '🎓' },
    { id: 'bourse', labelFr: 'Bourses', labelEn: 'Scholarships', emoji: '🌍' },
    { id: 'opportunite', labelFr: 'Opportunités', labelEn: 'Opportunities', emoji: '🚀' },
    { id: 'actualite', labelFr: 'Actualités CM', labelEn: 'Cameroon News', emoji: '📰' },
    { id: 'publicite', labelFr: 'Publicités', labelEn: 'Publicity', emoji: '📣' },
  ];

  return (
    <div className="w-full flex-1 min-h-full bg-white/90 px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#005C46] via-[#007A5E] to-[#0F2C23] text-white p-6 sm:p-10 shadow-xl">
        <div className="absolute -right-12 -top-12 w-60 h-60 rounded-full bg-[#FCD116]/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-52 h-52 rounded-full bg-[#CE1126]/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <PageExitArrow variant="glass" />
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-extrabold text-[#FCD116]">
              <ShieldCheck className="w-4 h-4" />
              {lang === 'fr'
                ? 'Publications Officielles • 100% Vérifiées & Autorisées'
                : 'Official Publications • 100% Verified & Authorized'}
            </div>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-4xl leading-tight">
            {lang === 'fr'
              ? 'Actualités, Concours, Opportunités & Publicités du Cameroun'
              : 'Cameroon News, Concours, Opportunities & Publicity Hub'}
          </h1>
          <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
            {lang === 'fr'
              ? 'Restez informé en continu des concours nationaux (ENSP, ENAM, FMSB, ENS, ESSEC, Aviation…), bourses, financements PME, marchés agricoles et annonces officielles. Vos échanges avec la Super IA personnalisent automatiquement vos alertes !'
              : 'Stay updated with national concours (ENSP, ENAM, FMSB, ENS, ESSEC, Aviation…), scholarships, SME grants, agri-market prices, and official announcements. Your Super AI chats automatically personalize your alerts!'}
          </p>

          {aiMatchedCount > 0 && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#FCD116] text-slate-950 text-xs font-extrabold shadow-md">
              <Sparkles className="w-4 h-4" />
              {lang === 'fr'
                ? `${aiMatchedCount} publication(s) ciblée(s) automatiquement grâce à vos discussions Super IA !`
                : `${aiMatchedCount} publication(s) matched automatically from your Super AI chats!`}
            </div>
          )}

          <div className="pt-1">
            <Link
              to="/communaute"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold backdrop-blur-xs transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#FCD116]" />
              <span>
                {lang === 'fr'
                  ? 'Voir les Statuts (24h) & Posts des Membres'
                  : 'View Member 24h Statuses & Posts'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#FCD116]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Search + Category Filters */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Rechercher ENSP, ENAM, FMSB, bourse, cacao, PME, pilote...'
                  : 'Search ENSP, ENAM, FMSB, scholarship, cocoa, SME, pilot...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A5E]/30 focus:border-[#007A5E]"
            />
          </div>
          <Link
            to="/domain/carriere-metiers"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] text-xs sm:text-sm font-extrabold transition"
          >
            <Bot className="w-4 h-4" />
            {lang === 'fr'
              ? 'Discuter de mon concours avec IA Carrière'
              : 'Discuss my concours with Career AI'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
              }`}
            >
              <span>{tab.emoji}</span>
              <span>{lang === 'fr' ? tab.labelFr : tab.labelEn}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Publications Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-800">
            {lang === 'fr'
              ? 'Aucune publication trouvée pour ce filtre.'
              : 'No publications matched your filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActiveTab('all');
            }}
            className="px-4 py-2 rounded-xl bg-[#007A5E] text-white text-xs font-bold cursor-pointer"
          >
            {lang === 'fr' ? 'Afficher toutes les actualités' : 'Show all updates'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ publication: pub, matchedTerms, aiRecommended }) => {
            const cat = getCategoryMeta(pub.category, lang);
            const linkedDom = domains.find((d) => d.slug === pub.domain_slug);

            return (
              <article
                key={pub.id}
                onClick={() => openPub(pub)}
                className={`group cursor-pointer bg-white rounded-3xl border transition-all duration-200 overflow-hidden flex flex-col hover:shadow-xl hover:-translate-y-0.5 ${
                  pub.category === 'publicite'
                    ? 'border-rose-200 ring-1 ring-rose-100'
                    : aiRecommended
                    ? 'border-emerald-300 ring-2 ring-emerald-200/70'
                    : 'border-slate-200'
                }`}
              >
                {pub.image_url && (
                  <div className="h-44 overflow-hidden bg-slate-100 relative">
                    <img
                      src={pub.image_url}
                      alt={lang === 'fr' ? pub.title_fr : pub.title_en}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {pub.category === 'publicite' && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#CE1126] text-white text-[10px] font-extrabold inline-flex items-center gap-1 shadow">
                        <Megaphone className="w-3 h-3" />
                        {lang === 'fr' ? 'PUBLICITÉ OFFICIELLE' : 'OFFICIAL SPONSOR'}
                      </span>
                    )}
                  </div>
                )}

                <div className="p-5 flex flex-col flex-1 gap-3">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${cat.badgeClass}`}
                    >
                      <span>{cat.emoji}</span>
                      {cat.label}
                    </span>
                    {aiRecommended && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FCD116] text-slate-950">
                        <Sparkles className="w-3 h-3" />
                        {lang === 'fr' ? 'Pour vous (IA)' : 'AI Match'}
                      </span>
                    )}
                    {pub.is_featured && !aiRecommended && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-[#007A5E]">
                        ★ {lang === 'fr' ? 'À la une' : 'Featured'}
                      </span>
                    )}
                  </div>

                  {/* Title & Summary */}
                  <div>
                    <h2 className="font-display font-bold text-base sm:text-lg text-[#0F1A17] group-hover:text-[#007A5E] transition-colors line-clamp-2 leading-snug">
                      {lang === 'fr' ? pub.title_fr : pub.title_en}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                      {lang === 'fr' ? pub.summary_fr : pub.summary_en}
                    </p>
                  </div>

                  {/* AI match explanation */}
                  {aiRecommended && matchedTerms.length > 0 && (
                    <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-[#005C46]">
                      🎯{' '}
                      {lang === 'fr'
                        ? `Lié à votre discussion IA : ${matchedTerms.join(', ')}`
                        : `Matched from your AI chat: ${matchedTerms.join(', ')}`}
                    </div>
                  )}

                  {/* Meta footer */}
                  <div className="mt-auto pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#007A5E]" />
                        {pub.city}
                      </span>
                      {pub.deadline && (
                        <span className="inline-flex items-center gap-1 font-bold text-[#CE1126]">
                          <Calendar className="w-3 h-3" />
                          {pub.deadline}
                        </span>
                      )}
                      {linkedDom && (
                        <span className="text-[#007A5E] font-semibold">
                          • {lang === 'fr' ? linkedDom.name_fr : linkedDom.name_en}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs font-extrabold text-[#007A5E]">
                      <span>
                        {lang === 'fr'
                          ? pub.cta_label_fr || 'Lire les détails'
                          : pub.cta_label_en || 'Read details'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                        <Eye className="w-3.5 h-3.5" />
                        {pub.views_count || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Publication Modal */}
      {selectedPub && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={closePub}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#005C46] to-[#007A5E] text-white flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCD116] text-slate-950 font-extrabold">
                    {getCategoryMeta(selectedPub.category, lang).emoji}{' '}
                    {getCategoryMeta(selectedPub.category, lang).label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-100 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#FCD116]" />
                    {lang === 'fr' ? 'Autorisé & Vérifié' : 'Owner Authorized'}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg sm:text-xl leading-snug">
                  {lang === 'fr' ? selectedPub.title_fr : selectedPub.title_en}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePub}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {selectedPub.image_url && (
                <img
                  src={selectedPub.image_url}
                  alt={selectedPub.title_fr}
                  className="w-full max-h-64 object-cover rounded-2xl border border-slate-200"
                />
              )}

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-[#007A5E]" />
                  {selectedPub.city}
                </span>
                {selectedPub.deadline && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 text-[#CE1126] font-extrabold border border-rose-200">
                    <Calendar className="w-3.5 h-3.5" />
                    {lang === 'fr' ? 'Échéance :' : 'Deadline:'} {selectedPub.deadline}
                  </span>
                )}
                {selectedPub.source_name && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#005C46] font-semibold">
                    {selectedPub.source_name}
                  </span>
                )}
                {selectedPub.sponsor_name && (
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-900 font-bold border border-amber-200">
                    📣 {selectedPub.sponsor_name}
                  </span>
                )}
              </div>

              <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed bg-slate-50/70 rounded-2xl p-4 border border-slate-100">
                <FormattedText
                  content={lang === 'fr' ? selectedPub.content_fr : selectedPub.content_en}
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={
                  selectedPub.domain_slug && selectedPub.domain_slug !== 'all'
                    ? `/domain/${selectedPub.domain_slug}`
                    : '/domain/carriere-metiers'
                }
                onClick={closePub}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs sm:text-sm font-extrabold shadow-sm transition"
              >
                <Bot className="w-4 h-4" />
                {lang === 'fr'
                  ? 'Préparer avec la Super IA'
                  : 'Prepare with Super AI'}
              </Link>

              {selectedPub.external_url && (
                <a
                  href={selectedPub.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold transition"
                >
                  {lang === 'fr' ? 'Source / Lien officiel' : 'Official Link'}
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
