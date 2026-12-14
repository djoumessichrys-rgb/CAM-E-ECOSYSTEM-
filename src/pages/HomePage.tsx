import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  MapPin,
  MessageCircle,
  Newspaper,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { slugifyDomain } from '../lib/supabase';
import { getCategoryMeta, rankPersonalizedPublications } from '../lib/communityHub';
import { DomainIcon } from '../components/DomainIcon';
import { HomeCommunityStrip } from '../components/HomeCommunityStrip';

export const HomePage: React.FC = () => {
  const {
    lang,
    domains,
    providers,
    exams,
    publications,
    profile,
    userAIHistoryText,
    setDynamicModalOpen,
    createOrGetDynamicDomain,
  } = useApp();
  const t = getT(lang);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'core' | 'custom'>('all');
  const [creatingInline, setCreatingInline] = useState(false);

  const providerCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of providers) {
      map[p.domain_slug] = (map[p.domain_slug] || 0) + 1;
    }
    return map;
  }, [providers]);

  const topUpdates = useMemo(
    () =>
      rankPersonalizedPublications({
        publications,
        aiHistoryText: userAIHistoryText,
        userRole: profile?.role,
      }).slice(0, 4),
    [publications, userAIHistoryText, profile?.role]
  );

  const filteredDomains = useMemo(() => {
    const q = query
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return domains.filter((d) => {
      if (filterTab === 'core' && d.is_custom) return false;
      if (filterTab === 'custom' && !d.is_custom) return false;
      if (!q) return true;
      const haystack = `${d.name_fr} ${d.name_en} ${d.tagline_fr} ${d.tagline_en} ${d.slug}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [domains, filterTab, query]);

  const exactMatchExists = useMemo(() => {
    if (!query.trim()) return true;
    const targetSlug = slugifyDomain(query);
    return domains.some(
      (d) =>
        d.slug === targetSlug ||
        slugifyDomain(d.name_fr) === targetSlug ||
        slugifyDomain(d.name_en) === targetSlug
    );
  }, [domains, query]);

  const handleInstantCreate = async (rawName: string) => {
    if (!rawName.trim() || creatingInline) return;
    setCreatingInline(true);
    const dom = await createOrGetDynamicDomain(rawName.trim());
    setCreatingInline(false);
    setQuery('');
    navigate(`/domain/${dom.slug}`);
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    if (filteredDomains.length === 1) {
      navigate(`/domain/${filteredDomains[0].slug}`);
      return;
    }
    if (filteredDomains.length === 0) {
      handleInstantCreate(query);
      return;
    }
    document.getElementById('domains-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  const customCount = domains.filter((d) => d.is_custom).length;

  return (
    <div className="w-full flex-1 pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#062920] text-white">
        {/* Background Custom Cameroon Illustration */}
        <img
          src={`${import.meta.env?.BASE_URL || '/'}hero-cameroon-ecosystem.png`}
          alt="CAM-E-ECOSYSTEM Cameroon Digital Future"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#04241B]/95 via-[#005B45]/82 to-[#0A1F1A]/90" />

        <div className="relative w-full px-3 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-semibold text-[#FCD116] mb-5">
              <span>{t.hero.badge}</span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-5xl lg:text-[52px] tracking-tight leading-[1.08]">
              {t.hero.titleLine1}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FCD116] via-[#FFE57F] to-white">
                {t.hero.titleHighlight}
              </span>
            </h1>

            <p className="mt-4 text-sm sm:text-lg text-emerald-50/90 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>

            {/* Universal Search OR Instant Dynamic Domain Creator Bar */}
            <form onSubmit={handleHeroSearchSubmit} className="mt-7">
              <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white/96 shadow-2xl shadow-black/30 border border-white">
                <div className="flex-1 flex items-center gap-2.5 px-3">
                  <Search className="w-5 h-5 text-[#007A5E] shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    className="w-full py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 outline-none font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FCD116]" />
                  {t.hero.searchButton}
                </button>
              </div>
            </form>

            {/* Instant Dynamic Domain Banner when query does not yet exist */}
            {query.trim().length >= 2 && !exactMatchExists && (
              <div className="mt-3 p-4 rounded-2xl bg-gradient-to-r from-amber-400/25 via-[#007A5E]/40 to-[#CE1126]/30 backdrop-blur-md border border-[#FCD116]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Wand2 className="w-5 h-5 text-[#FCD116] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-sm text-white">
                      {t.hero.createNowCta} « <span className="text-[#FCD116]">{query.trim()}</span> »
                    </div>
                    <p className="text-xs text-emerald-100 mt-0.5">{t.hero.createNowDesc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={creatingInline}
                  onClick={() => handleInstantCreate(query)}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg transition-all cursor-pointer"
                >
                  {creatingInline
                    ? t.auth.loading
                    : lang === 'fr'
                    ? 'Créer maintenant →'
                    : 'Create now →'}
                </button>
              </div>
            )}

            {/* Key Ecosystem Metrics */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { value: `${domains.length}+ ∞`, label: t.hero.statDomains, accent: 'text-[#FCD116]' },
                { value: `${providers.length}+`, label: t.hero.statProviders, accent: 'text-emerald-300' },
                { value: `${domains.length} IA`, label: t.hero.statAI, accent: 'text-white' },
                { value: `${exams.length}+`, label: t.hero.statExams, accent: 'text-rose-300' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15"
                >
                  <div className={`font-display font-bold text-xl sm:text-2xl ${stat.accent}`}>
                    {stat.value}
                  </div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/85 font-medium mt-0.5">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Member 24h Statuses & Community Posts Strip */}
      <HomeCommunityStrip />

      {/* Main Unlimited Domains Grid */}
      <section id="domains-grid" className="w-full px-3 sm:px-6 pt-8 sm:pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#007A5E] mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#CE1126]" />
              CAM-E-ECOSYSTEM • ∞ DOMAINS
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0F1A17]">
              {t.home.domainsTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.home.domainsSubtitle}</p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs self-start">
            {(
              [
                { id: 'all', label: `${t.home.allFilter} (${domains.length})` },
                { id: 'core', label: `${t.home.coreFilter} (14)` },
                ...(customCount > 0
                  ? [{ id: 'custom', label: `${t.home.customFilter} (${customCount})` }]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id as 'all' | 'core' | 'custom')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-[#007A5E] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Big Domain Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredDomains.map((dom) => {
            const count = providerCounts[dom.slug] || 0;
            const title = lang === 'fr' ? dom.name_fr : dom.name_en;
            const tagline = lang === 'fr' ? dom.tagline_fr : dom.tagline_en;
            const aiName = lang === 'fr' ? dom.ai_name_fr : dom.ai_name_en;

            return (
              <Link
                key={dom.slug}
                to={`/domain/${dom.slug}`}
                className="group relative bg-white rounded-3xl border border-slate-200/90 hover:border-[#007A5E]/50 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col"
              >
                {/* Top Colored Strip */}
                <div className={`h-2.5 bg-gradient-to-r ${dom.cover_gradient}`} />

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div
                      className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${dom.cover_gradient} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                    >
                      <DomainIcon name={dom.icon} className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-[#007A5E] border border-emerald-200/80">
                        <Bot className="w-3 h-3" />
                        {t.home.aiReady}
                      </span>
                      {dom.is_custom && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                          <Sparkles className="w-2.5 h-2.5" />
                          {t.home.customBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg text-[#0F1A17] group-hover:text-[#007A5E] transition-colors">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 line-clamp-2 leading-relaxed flex-1">
                    {tagline}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                      <Users className="w-3.5 h-3.5 text-[#007A5E]" />
                      <span>
                        {count} {t.home.providersCount}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-[#007A5E] group-hover:translate-x-0.5 transition-transform">
                      <span className="truncate max-w-[115px]">{aiName}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Special Card: AUTRE / OTHER (Dynamic Unlimited Domain Generator) */}
          <button
            type="button"
            onClick={() => setDynamicModalOpen(true)}
            className="group relative text-left rounded-3xl p-[2px] bg-gradient-to-br from-[#007A5E] via-[#CE1126] to-[#FCD116] shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-200 cursor-pointer"
          >
            <div className="h-full w-full rounded-[22px] bg-gradient-to-br from-[#072C22] via-[#0B3A2D] to-[#1A261F] text-white p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3.5">
                  <div className="w-13 h-13 rounded-2xl bg-[#FCD116] text-slate-950 flex items-center justify-center shadow-lg pulse-gold group-hover:rotate-12 transition-transform">
                    <Plus className="w-7 h-7 stroke-[2.8]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-white/15 text-[#FCD116] border border-[#FCD116]/40">
                    {lang === 'fr' ? '∞ ILLIMITÉ' : '∞ UNLIMITED'}
                  </span>
                </div>

                <h3 className="font-display font-bold text-xl text-[#FCD116]">
                  {t.home.otherCardTitle}
                </h3>
                <p className="text-xs font-semibold text-emerald-200 mt-0.5">
                  {t.home.otherCardTagline}
                </p>
                <p className="text-xs text-white/80 mt-2.5 leading-relaxed">
                  {t.home.otherCardDesc}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-white/15 flex items-center justify-between">
                <span className="font-bold text-sm text-[#FCD116] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {t.home.otherCardBtn}
                </span>
                <ArrowRight className="w-4 h-4 text-[#FCD116] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Live Cameroon Actualities, Concours, Opportunities & Official Publicity */}
      {topUpdates.length > 0 && (
        <section className="w-full px-3 sm:px-6 mt-10 sm:mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#005C46] font-extrabold text-xs mb-2">
                <Newspaper className="w-3.5 h-3.5" />
                {lang === 'fr'
                  ? 'ACTUALITÉS, CONCOURS & OPPORTUNITÉS CAMEROUN'
                  : 'CAMEROON NEWS, CONCOURS & OPPORTUNITIES'}
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0F1A17]">
                {lang === 'fr'
                  ? 'Restez informé en temps réel'
                  : 'Stay Updated in Real Time'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {lang === 'fr'
                  ? 'Concours officiels (ENSP, ENAM, FMSB, ENS…), bourses, opportunités PME et publicités vérifiées — personnalisés selon vos échanges avec la Super IA.'
                  : 'Official concours (ENSP, ENAM, FMSB, ENS…), scholarships, SME grants & verified announcements — personalized by your Super AI chats.'}
              </p>
            </div>
            <Link
              to="/actualites"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs sm:text-sm font-extrabold shadow-sm transition shrink-0"
            >
              {lang === 'fr' ? 'Voir toutes les actualités' : 'See all updates'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {topUpdates.map(({ publication: pub, aiRecommended }) => {
              const cat = getCategoryMeta(pub.category, lang);
              return (
                <Link
                  key={pub.id}
                  to={`/actualites?id=${pub.id}`}
                  className={`group bg-white rounded-3xl p-5 border transition-all hover:shadow-lg hover:-translate-y-0.5 flex flex-col gap-3 ${
                    pub.category === 'publicite'
                      ? 'border-rose-200 bg-gradient-to-b from-rose-50/30 to-white'
                      : aiRecommended
                      ? 'border-emerald-300 ring-1 ring-emerald-200'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${cat.badgeClass}`}
                    >
                      {cat.emoji} {cat.label}
                    </span>
                    {aiRecommended ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FCD116] text-slate-950">
                        ✨ Super IA
                      </span>
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-[#007A5E]" />
                    )}
                  </div>

                  <h3 className="font-display font-bold text-base text-[#0F1A17] group-hover:text-[#007A5E] transition-colors line-clamp-2 leading-snug">
                    {lang === 'fr' ? pub.title_fr : pub.title_en}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {lang === 'fr' ? pub.summary_fr : pub.summary_en}
                  </p>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#007A5E]" />
                      {pub.city}
                    </span>
                    {pub.deadline ? (
                      <span className="inline-flex items-center gap-1 text-[#CE1126] font-bold shrink-0">
                        <Calendar className="w-3 h-3" />
                        {pub.deadline}
                      </span>
                    ) : (
                      <span className="font-bold text-[#007A5E]">
                        {lang === 'fr' ? 'Lire →' : 'Read →'}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Education Hub Highlight Banner */}
      <section className="w-full px-3 sm:px-6 mt-10 sm:mt-14">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#005C46] via-[#007A5E] to-[#0E4A3E] text-white p-6 sm:p-10 shadow-xl">
          <div className="absolute -right-12 -top-12 w-60 h-60 rounded-full bg-[#FCD116]/15 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-12 w-52 h-52 rounded-full bg-[#CE1126]/20 blur-2xl pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCD116] text-slate-950 font-extrabold text-xs tracking-wide mb-3">
                <BookOpen className="w-3.5 h-3.5" />
                {t.home.eduBannerBadge}
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">
                {t.home.eduBannerTitle}
              </h2>
              <p className="text-sm sm:text-base text-emerald-50/90 mt-2 leading-relaxed">
                {t.home.eduBannerDesc}
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {['BEPC', 'Probatoire', 'BAC A/C/D/TI', 'Concours ENS', 'Concours ENAM'].map(
                  (badge) => (
                    <span
                      key={badge}
                      className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold"
                    >
                      {badge}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <Link
                to="/education-hub"
                className="px-6 py-3.5 rounded-2xl bg-[#FCD116] hover:bg-[#f0c500] text-slate-950 font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                {t.home.eduBannerBtn}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/domain/education"
                className="px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Bot className="w-4 h-4 text-[#FCD116]" />
                {lang === 'fr' ? 'Lancer IA Répétiteur' : 'Launch AI Tutor'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pillars Section */}
      <section className="w-full px-3 sm:px-6 mt-10 sm:mt-14">
        <h2 className="font-display font-bold text-2xl text-[#0F1A17] mb-6 text-center">
          {t.home.featuresTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#007A5E] flex items-center justify-center mb-4">
              <Bot className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-[#0F1A17]">
              {t.home.feature1Title}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{t.home.feature1Desc}</p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-[#CE1126] flex items-center justify-center mb-4">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-[#0F1A17]">
              {t.home.feature2Title}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{t.home.feature2Desc}</p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-[#0F1A17]">
              {t.home.feature3Title}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{t.home.feature3Desc}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
