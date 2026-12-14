import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Bot,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  MessageCircle,
  PlusCircle,
  Search,
  Sparkles,
  Star,
  Store,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, formatFCFA, slugifyDomain } from '../lib/supabase';
import { logUserActivity } from '../lib/userDataStore';
import { DomainIcon } from '../components/DomainIcon';
import { DomainAIAssistant } from '../components/DomainAIAssistant';
import { ProviderAvatar } from '../components/ProviderAvatar';
import { PersonalizedOpportunitiesStrip } from '../components/PersonalizedOpportunitiesStrip';
import type { DomainItem } from '../types';

export const DomainPage: React.FC = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const {
    lang,
    user,
    profile,
    domains,
    providers,
    exams,
    createOrGetDynamicDomain,
    setPaymentTarget,
    setBecomeProviderDomain,
  } = useApp();
  const t = getT(lang);

  const [activeTab, setActiveTab] = useState<'ai' | 'marketplace' | 'resources' | 'exams'>('ai');
  const [cityFilter, setCityFilter] = useState('all');
  const [providerSearch, setProviderSearch] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'price_asc' | 'price_desc'>('rating');
  const [injectedPrompt, setInjectedPrompt] = useState<string | null>(null);
  const [autoGenerating, setAutoGenerating] = useState(false);

  const normalizedSlug = slugifyDomain(decodeURIComponent(slug));

  const domain: DomainItem | undefined = useMemo(
    () =>
      domains.find(
        (d) =>
          d.slug === normalizedSlug ||
          d.slug === slug ||
          slugifyDomain(d.name_fr) === normalizedSlug
      ),
    [domains, normalizedSlug, slug]
  );

  // NEVER say "domain not found" — dynamically create any unknown domain on the fly!
  useEffect(() => {
    if (!domain && slug.trim() && !autoGenerating) {
      setAutoGenerating(true);
      const readableName = decodeURIComponent(slug).replace(/-/g, ' ');
      createOrGetDynamicDomain(readableName).then((created) => {
        setAutoGenerating(false);
        if (created.slug !== slug) {
          navigate(`/domain/${created.slug}`, { replace: true });
        }
      });
    }
  }, [autoGenerating, createOrGetDynamicDomain, domain, navigate, slug]);

  // Reset tab when switching domains & record domain visit activity
  useEffect(() => {
    setActiveTab('ai');
    setCityFilter('all');
    setProviderSearch('');
    if (domain) {
      logUserActivity({
        userId: user?.id ?? null,
        userEmail: user?.email ?? profile?.email ?? null,
        userName: profile?.full_name ?? null,
        eventType: 'domain_visited',
        domainSlug: domain.slug,
        summary: `Consultation du domaine : ${domain.name_fr}`,
      });
    }
  }, [slug, domain?.slug]);

  const domainProviders = useMemo(() => {
    if (!domain) return [];
    const q = providerSearch.toLowerCase().trim();
    return providers
      .filter((p) => p.domain_slug === domain.slug)
      .filter((p) => (cityFilter === 'all' ? true : p.city === cityFilter))
      .filter((p) => {
        if (!q) return true;
        const text = `${p.name} ${p.title_fr} ${p.title_en} ${p.bio_fr} ${p.city} ${p.neighborhood || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
        return text.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price_fcfa - b.price_fcfa;
        if (sortBy === 'price_desc') return b.price_fcfa - a.price_fcfa;
        return Number(b.rating) - Number(a.rating);
      });
  }, [cityFilter, domain, providerSearch, providers, sortBy]);

  if (!domain) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-xl border border-emerald-200 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#007A5E] via-[#CE1126] to-[#FCD116] text-white flex items-center justify-center mx-auto shadow-lg">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <h2 className="font-display font-bold text-xl text-[#0F1A17]">
            {t.domain.generatingTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.domain.generatingSubtitle}</p>
        </div>
      </div>
    );
  }

  const title = lang === 'fr' ? domain.name_fr : domain.name_en;
  const desc = lang === 'fr' ? domain.description_fr : domain.description_en;

  return (
    <div className="w-full flex-1 min-h-full bg-[#F7F8FA] pb-6">
      {/* Calm White Domain Interacting Board Header */}
      <section className="w-full bg-white border-b border-slate-200/90">
        <div className="w-full px-3 sm:px-6 pt-4 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.domain.backHome}
            </Link>

            {domain.is_custom && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#005C46] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#007A5E]" />
                {t.domain.dynamicReadyBadge}
              </span>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 max-w-3xl">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
                <DomainIcon name={domain.icon} className="w-6 h-6 sm:w-7 sm:h-7 text-[#007A5E]" />
              </div>
              <div>
                <h1 className="font-display font-bold text-xl sm:text-2xl leading-tight text-slate-900">
                  {title}
                </h1>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {domain.slug === 'education' && (
                <Link
                  to="/education-hub"
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] font-semibold text-xs sm:text-sm flex items-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4 text-[#007A5E]" />
                  {t.domain.openEduHub}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setBecomeProviderDomain(domain.slug)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#007A5E]" />
                {t.domain.becomeProvider}
              </button>
            </div>
          </div>

          {/* Clean Segmented Domain Tabs — All Visible Without Horizontal Scrolling */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'ai'
                  ? 'bg-[#007A5E] text-white'
                  : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Bot className="w-4 h-4" />
              {t.domain.tabAI}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('marketplace')}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'marketplace'
                  ? 'bg-[#007A5E] text-white'
                  : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Store className="w-4 h-4" />
              {t.domain.tabMarketplace}
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                  activeTab === 'marketplace'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {providers.filter((p) => p.domain_slug === domain.slug).length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('resources')}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'resources'
                  ? 'bg-[#007A5E] text-white'
                  : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {t.domain.tabResources}
            </button>

            {domain.slug === 'education' && (
              <button
                type="button"
                onClick={() => setActiveTab('exams')}
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'exams'
                    ? 'bg-[#007A5E] text-white'
                    : 'bg-[#F4F5F7] text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {t.domain.tabExams} ({exams.length})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="w-full px-3 sm:px-6 mt-5 sm:mt-7">
        {/* TAB 1: DEDICATED AI ASSISTANT + QUICK SIDEBAR OF TOP PROVIDERS */}
        {activeTab === 'ai' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <DomainAIAssistant
                  domain={domain}
                  injectedPrompt={injectedPrompt}
                  onClearInjectedPrompt={() => setInjectedPrompt(null)}
                  onJumpToMarketplace={() => setActiveTab('marketplace')}
                />
              </div>

            {/* Right Sidebar: Top Providers Quick Access */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-bold text-base text-[#0F1A17]">
                    {lang === 'fr' ? 'Prestataires Recommandés' : 'Top Verified Providers'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('marketplace')}
                    className="text-xs font-bold text-[#007A5E] hover:underline cursor-pointer"
                  >
                    {lang === 'fr' ? 'Voir tout →' : 'See all →'}
                  </button>
                </div>

                <div className="space-y-3">
                  {providers
                    .filter((p) => p.domain_slug === domain.slug)
                    .slice(0, 3)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <ProviderAvatar
                            src={p.avatar_url}
                            name={p.name}
                            size="sm"
                            online={p.is_online}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-sm text-slate-900 truncate">
                                {p.name}
                              </span>
                              {p.is_verified && (
                                <BadgeCheck className="w-4 h-4 text-[#007A5E] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-slate-600 truncate">
                              {lang === 'fr' ? p.title_fr : p.title_en}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                              <span className="flex items-center gap-0.5">
                                <MapPin className="w-3 h-3 text-[#CE1126]" />
                                {p.city}
                              </span>
                              <span className="flex items-center gap-0.5 font-bold text-amber-600">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {p.rating}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                          <span className="font-display font-bold text-sm text-[#007A5E]">
                            {formatFCFA(p.price_fcfa, lang)}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/chat/${p.id}`)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              {t.domain.chatBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPaymentTarget(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#007A5E] hover:bg-[#005C46] text-xs font-bold text-white cursor-pointer"
                            >
                              {t.domain.orderBtn}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </aside>
          </div>
            <PersonalizedOpportunitiesStrip domainSlug={domain.slug} />
          </div>
        )}

        {/* TAB 2: MARKETPLACE */}
        {activeTab === 'marketplace' && (
          <div className="space-y-5">
            {/* Filters Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={providerSearch}
                  onChange={(e) => setProviderSearch(e.target.value)}
                  placeholder={t.domain.searchProvider}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 outline-none focus:border-[#007A5E]"
                >
                  <option value="all">{t.domain.filterCity}</option>
                  {CAMEROON_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'rating' | 'price_asc' | 'price_desc')}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 outline-none focus:border-[#007A5E]"
                >
                  <option value="rating">{t.domain.sortRating}</option>
                  <option value="price_asc">{t.domain.sortPriceAsc}</option>
                  <option value="price_desc">{t.domain.sortPriceDesc}</option>
                </select>

                <button
                  type="button"
                  onClick={() => setBecomeProviderDomain(domain.slug)}
                  className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  {t.domain.becomeProvider}
                </button>
              </div>
            </div>

            {domainProviders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
                <p className="text-slate-600 font-medium">{t.domain.noProvidersMatch}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCityFilter('all');
                    setProviderSearch('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#007A5E] text-white text-sm font-bold cursor-pointer"
                >
                  {t.domain.filterCity}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {domainProviders.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white rounded-3xl border border-slate-200 hover:border-[#007A5E]/40 shadow-sm hover:shadow-xl transition-all p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <ProviderAvatar
                          src={p.avatar_url}
                          name={p.name}
                          size="md"
                          online={p.is_online}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-display font-bold text-base text-[#0F1A17] truncate">
                              {p.name}
                            </h3>
                            {p.is_verified && (
                              <BadgeCheck
                                className="w-4 h-4 text-[#007A5E] shrink-0"
                                aria-label={t.domain.verified}
                              />
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[#007A5E] mt-0.5">
                            {lang === 'fr' ? p.title_fr : p.title_en}
                          </p>
                          <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#CE1126]" />
                              {p.city}
                              {p.neighborhood ? `, ${p.neighborhood}` : ''}
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {p.rating} ({p.reviews_count})
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 mt-3.5 leading-relaxed">
                        {lang === 'fr' ? p.bio_fr : p.bio_en}
                      </p>

                      {p.tags && p.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3.5">
                          {p.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#005C46]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <div className="flex items-baseline justify-between mb-3.5">
                        <div>
                          <span className="font-display font-bold text-xl text-[#007A5E]">
                            {formatFCFA(p.price_fcfa, lang)}
                          </span>
                          <span className="text-xs text-slate-500 ml-1">
                            / {lang === 'fr' ? p.price_unit_fr : p.price_unit_en}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Clock className="w-3 h-3" />
                          {lang === 'fr' ? p.response_time_fr : p.response_time_en}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/chat/${p.id}`)}
                          className="py-2.5 px-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-[#005C46] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {t.domain.chatBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentTarget(p)}
                          className="py-2.5 px-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4 text-[#FCD116]" />
                          {t.domain.orderBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: RESOURCES & GUIDES */}
        {activeTab === 'resources' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(domain.resources || []).map((res, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#007A5E] mb-3">
                    {res.category}
                  </span>
                  <h3 className="font-display font-bold text-lg text-[#0F1A17]">
                    {lang === 'fr' ? res.title_fr : res.title_en}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {lang === 'fr' ? res.summary_fr : res.summary_en}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const topic = lang === 'fr' ? res.title_fr : res.title_en;
                    setInjectedPrompt(
                      lang === 'fr'
                        ? `Explique-moi en détail : ${topic}`
                        : `Give me a complete practical guide on: ${topic}`
                    );
                    setActiveTab('ai');
                  }}
                  className="mt-5 w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-[#007A5E] text-[#005C46] hover:text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {t.domain.askAIResource}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4 (Education Only): Quick Exams Portal */}
        {activeTab === 'exams' && domain.slug === 'education' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-xl text-[#0F1A17]">
                  {t.educationHub.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1">{t.educationHub.subtitle}</p>
              </div>
              <Link
                to="/education-hub"
                className="px-5 py-3 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-sm shrink-0 text-center"
              >
                {t.domain.openEduHub} →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.slice(0, 6).map((ex) => (
                <Link
                  key={ex.id}
                  to={`/education-hub?exam=${ex.id}`}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-[#007A5E] hover:bg-emerald-50/40 transition-all flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#007A5E] text-white">
                        {ex.exam_type}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {ex.year} • {ex.series}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {lang === 'fr' ? ex.title_fr : ex.title_en}
                    </div>
                  </div>
                  <BookOpen className="w-5 h-5 text-[#007A5E] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
