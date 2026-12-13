import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getCategoryMeta, rankPersonalizedPublications } from '../lib/communityHub';

interface PersonalizedOpportunitiesStripProps {
  domainSlug: string;
  recentPromptText?: string;
}

export const PersonalizedOpportunitiesStrip: React.FC<PersonalizedOpportunitiesStripProps> = ({
  domainSlug,
  recentPromptText = '',
}) => {
  const { lang, publications, profile, userAIHistoryText } = useApp();

  const items = useMemo(() => {
    const combinedHistory = `${recentPromptText} ${userAIHistoryText}`;
    const ranked = rankPersonalizedPublications({
      publications,
      aiHistoryText: combinedHistory,
      userRole: profile?.role,
      domainSlug,
    });

    // Prioritize items matching this domain OR strongly matched by user's AI conversation
    const relevant = ranked.filter(
      (r) =>
        r.aiRecommended ||
        r.publication.domain_slug === domainSlug ||
        r.publication.domain_slug === 'all'
    );
    return (relevant.length > 0 ? relevant : ranked).slice(0, 3);
  }, [domainSlug, profile?.role, publications, recentPromptText, userAIHistoryText]);

  if (items.length === 0) return null;

  const hasAIMatch = items.some((i) => i.aiRecommended);

  return (
    <section className="rounded-3xl bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/60 border border-emerald-200/80 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#007A5E] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            {hasAIMatch
              ? lang === 'fr'
                ? 'Alertes personnalisées selon vos échanges Super IA'
                : 'Personalized from your Super AI chats'
              : lang === 'fr'
              ? 'Concours, Actualités & Opportunités vérifiées'
              : 'Verified Concours, News & Opportunities'}
          </div>
          <h3 className="font-display font-bold text-lg text-[#0F1A17]">
            {domainSlug === 'carriere-metiers' || domainSlug === 'education'
              ? lang === 'fr'
                ? 'Concours & Bourses Cameroun en cours pour vous'
                : 'Active Cameroon Concours & Scholarships for you'
              : lang === 'fr'
              ? 'Actualités & Opportunités Cameroun liées à ce domaine'
              : 'Cameroon News & Opportunities for this domain'}
          </h3>
        </div>
        <Link
          to="/actualites"
          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#007A5E] hover:underline shrink-0"
        >
          {lang === 'fr' ? 'Tout voir sur Actualités CM' : 'See all Cameroon News'}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {items.map(({ publication: pub, aiRecommended, matchedTerms }) => {
          const cat = getCategoryMeta(pub.category, lang);
          return (
            <Link
              key={pub.id}
              to={`/actualites?id=${pub.id}`}
              className={`bg-white rounded-2xl p-4 border transition hover:shadow-md flex flex-col gap-2 ${
                aiRecommended ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${cat.badgeClass}`}
                >
                  {cat.emoji} {cat.label}
                </span>
                {aiRecommended ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FCD116] text-slate-950">
                    🎯 Super IA
                  </span>
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#007A5E]" />
                )}
              </div>

              <h4 className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug">
                {lang === 'fr' ? pub.title_fr : pub.title_en}
              </h4>
              <p className="text-xs text-slate-600 line-clamp-2">
                {lang === 'fr' ? pub.summary_fr : pub.summary_en}
              </p>

              {aiRecommended && matchedTerms.length > 0 && (
                <p className="text-[10px] font-bold text-[#007A5E] bg-emerald-50 px-2 py-1 rounded-lg">
                  ✨ {lang === 'fr' ? 'Mot-clé IA :' : 'AI topic:'} {matchedTerms.join(', ')}
                </p>
              )}

              <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-[#007A5E]" />
                  {pub.city}
                </span>
                {pub.deadline && (
                  <span className="inline-flex items-center gap-1 text-[#CE1126] font-bold shrink-0">
                    <Calendar className="w-3 h-3" />
                    {pub.deadline}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
