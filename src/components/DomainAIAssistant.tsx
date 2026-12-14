import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Check,
  Cloud,
  Copy,
  MapPin,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Stethoscope,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { CAMEROON_CITIES, supabase } from '../lib/supabase';
import {
  generateExamExplanationPrompt,
  generateExamWalkthroughReply,
  type AIContextOptions,
} from '../lib/domainAI';
import { askSuperDomainAI, generateFollowUpChips } from '../lib/superAI';
import {
  loadLocalAIChatHistory,
  logUserActivity,
  persistAIChatMessage,
  saveLocalAIChatHistory,
} from '../lib/userDataStore';
import { triggerAIMatchedOpportunityNotification } from '../lib/communityHub';
import { FormattedText } from './FormattedText';
import type { AIMessage, DomainItem, ExamItem, PublicationItem } from '../types';

interface DomainAIAssistantProps {
  domain: DomainItem;
  activeExam?: ExamItem | null;
  injectedPrompt?: string | null;
  onClearInjectedPrompt?: () => void;
  onJumpToMarketplace?: () => void;
}

const CLASSES = [
  '6ème',
  '5ème',
  '4ème',
  '3ème (BEPC)',
  '2nde',
  '1ère A/C/D/TI',
  'Terminale A/C/D/TI',
  'Form 5 (GCE O)',
  'Upper Sixth (GCE A)',
  'Université / Concours',
];
const EXAMS = ['BEPC', 'Probatoire', 'BAC', 'GCE O/A Level', 'Concours ENS', 'Concours ENAM', 'ENSP / FMSB'];
const SUBJECTS = [
  'Mathématiques',
  'Physique-Chimie',
  'Français',
  'Anglais',
  'Philosophie',
  'SVT',
  'Informatique',
  'Histoire-Géo',
  'Culture Générale',
];
const CAREER_LEVELS = [
  'BEPC',
  'Probatoire',
  'BAC A',
  'BAC C/D/TI',
  'BTS / HND',
  'Licence / BSc',
  'Master / Ingénieur',
  'Autodidacte / Reconversion',
];
const AGRO_ZONES = [
  'Centre / Sud / Est (Forêt humide)',
  'Ouest / Nord-Ouest (Hauts Plateaux)',
  'Littoral / Sud-Ouest (Côtier)',
  'Adamaoua (Savane d’altitude)',
  'Nord / Extrême-Nord (Soudano-sahélien)',
];
const CROPS = [
  'Cacao',
  'Maïs',
  'Plantain',
  'Tomate',
  'Manioc',
  'Piment / Maraîchage',
  'Aviculture (Poulets)',
  'Porciculture',
  'Pisciculture',
];
const BIZ_STAGES = ['Idée / Lancement', 'Commerce / Boutique', 'E-commerce WhatsApp', 'PME en croissance'];

export const DomainAIAssistant: React.FC<DomainAIAssistantProps> = ({
  domain,
  activeExam,
  injectedPrompt,
  onClearInjectedPrompt,
  onJumpToMarketplace,
}) => {
  const {
    lang,
    user,
    profile,
    providers,
    publications,
    appendAIContextSnippet,
    refreshNotifications,
  } = useApp();
  const t = getT(lang);

  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [lastWeatherBadge, setLastWeatherBadge] = useState<string | null>(null);
  const [matchedPubAlert, setMatchedPubAlert] = useState<PublicationItem | null>(null);

  // Domain-specific interactive context state
  const [selectedCity, setSelectedCity] = useState(profile?.city || 'Yaoundé');
  const [studentClass, setStudentClass] = useState('Terminale A/C/D/TI');
  const [targetExam, setTargetExam] = useState('BAC');
  const [subject, setSubject] = useState('Mathématiques');
  const [careerLevel, setCareerLevel] = useState('BAC C/D/TI');
  const [agroZone, setAgroZone] = useState(AGRO_ZONES[0]);
  const [crop, setCrop] = useState(CROPS[0]);
  const [businessStage, setBusinessStage] = useState(BIZ_STAGES[1]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastExamExplainedRef = useRef<string | null>(null);

  useEffect(() => {
    if (profile?.city) setSelectedCity(profile.city);
  }, [profile?.city]);

  const domainProviders = useMemo(
    () => providers.filter((p) => p.domain_slug === domain.slug).slice(0, 6),
    [providers, domain.slug]
  );

  const aiName = lang === 'fr' ? domain.ai_name_fr : domain.ai_name_en;
  const aiSpecialty = lang === 'fr' ? domain.ai_specialty_fr : domain.ai_specialty_en;
  const welcomeText = lang === 'fr' ? domain.ai_welcome_fr : domain.ai_welcome_en;
  const quickPrompts = lang === 'fr' ? domain.quick_prompts_fr : domain.quick_prompts_en;

  // Load saved AI messages for authenticated user (or local backup for guest)
  useEffect(() => {
    let active = true;
    const welcomeMsg: AIMessage = {
      id: `welcome-${domain.slug}`,
      role: 'assistant',
      content: welcomeText,
      created_at: new Date().toISOString(),
    };

    if (activeExam) {
      setMessages([welcomeMsg]);
      return;
    }

    const localSaved = loadLocalAIChatHistory(domain.slug);
    if (!user) {
      setMessages(localSaved.length > 0 ? [welcomeMsg, ...localSaved] : [welcomeMsg]);
      return;
    }

    supabase
      .from('ai_messages')
      .select('*')
      .eq('user_id', user.id)
      .eq('domain_slug', domain.slug)
      .order('created_at', { ascending: true })
      .limit(50)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data && data.length > 0) {
          const remote = data as AIMessage[];
          setMessages([welcomeMsg, ...remote]);
          saveLocalAIChatHistory(domain.slug, remote);
        } else if (localSaved.length > 0) {
          setMessages([welcomeMsg, ...localSaved]);
        } else {
          setMessages([welcomeMsg]);
        }
      });

    return () => {
      active = false;
    };
  }, [domain.slug, user, welcomeText, activeExam]);

  // If opened with an active Exam from Education Hub, immediately explain its correction
  useEffect(() => {
    if (!activeExam || lastExamExplainedRef.current === `${activeExam.id}-${lang}`) return;
    lastExamExplainedRef.current = `${activeExam.id}-${lang}`;

    const promptText = generateExamExplanationPrompt(activeExam, lang);
    const replyText = generateExamWalkthroughReply(activeExam, lang);
    setMessages([
      {
        id: `exam-q-${activeExam.id}`,
        role: 'user',
        content: promptText,
        created_at: new Date().toISOString(),
      },
      {
        id: `exam-a-${activeExam.id}`,
        role: 'assistant',
        content: replyText,
        created_at: new Date().toISOString(),
      },
    ]);
    setFollowUps(generateFollowUpChips(domain, lang));
  }, [activeExam, domain, lang]);

  // Auto-scroll chat container
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  const sendMessage = async (rawText?: string, baseHistoryOverride?: AIMessage[]) => {
    const text = (rawText ?? input).trim();
    if (!text || thinking) return;

    setInput('');
    const currentHistory = baseHistoryOverride ?? messages;
    const userMsg: AIMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      domain_slug: domain.slug,
      created_at: new Date().toISOString(),
    };

    const nextWithUser = [...currentHistory, userMsg];
    setMessages(nextWithUser);
    if (!activeExam) saveLocalAIChatHistory(domain.slug, nextWithUser);
    setThinking(true);

    const ctx: AIContextOptions = {
      studentClass,
      targetExam,
      subject,
      careerLevel,
      agroZone,
      crop,
      businessStage,
      userCity: selectedCity,
      userRole: profile?.role,
    };

    // Persist user prompt to Supabase (both logged-in users & visitors)
    persistAIChatMessage({
      domainSlug: domain.slug,
      role: 'user',
      content: text,
      userId: user?.id ?? null,
      userEmail: user?.email ?? profile?.email ?? null,
      userName: profile?.full_name ?? null,
      context: ctx as Record<string, unknown>,
    });

    const result = await askSuperDomainAI({
      domain,
      history: currentHistory,
      userMessage: text,
      lang,
      ctx,
      activeExam,
      providers: domainProviders,
    });

    const botMsg: AIMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: result.reply,
      domain_slug: domain.slug,
      ai_model: result.model,
      usedLiveAI: result.usedLiveAI,
      liveWeatherUsed: result.liveWeatherUsed,
      created_at: new Date().toISOString(),
    };

    const finalList = [...nextWithUser, botMsg];
    setMessages(finalList);
    if (!activeExam) saveLocalAIChatHistory(domain.slug, finalList);
    setFollowUps(result.followUps);
    if (result.weatherSummary) setLastWeatherBadge(result.weatherSummary);
    setThinking(false);

    // Persist Super AI reply + user activity log to Supabase
    persistAIChatMessage({
      domainSlug: domain.slug,
      role: 'assistant',
      content: result.reply,
      userId: user?.id ?? null,
      userEmail: user?.email ?? profile?.email ?? null,
      userName: profile?.full_name ?? null,
      aiModel: result.model,
      context: { ...(ctx as Record<string, unknown>), usedLiveAI: result.usedLiveAI },
    });

    logUserActivity({
      userId: user?.id ?? null,
      userEmail: user?.email ?? profile?.email ?? null,
      userName: profile?.full_name ?? null,
      eventType: 'ai_chat',
      domainSlug: domain.slug,
      summary: `${aiName}: "${text.slice(0, 120)}"`,
      metadata: {
        model: result.model,
        usedLiveAI: result.usedLiveAI,
        city: selectedCity,
      },
    });

    // Update personalized Cameroon Concours & Opportunities context + trigger Notification Bell alert
    appendAIContextSnippet(`${domain.slug} ${text} ${result.reply.slice(0, 260)}`);
    triggerAIMatchedOpportunityNotification({
      userId: user?.id ?? null,
      domainSlug: domain.slug,
      userPrompt: text,
      aiReply: result.reply,
      publications,
      onCreated: () => refreshNotifications(),
    }).then((matched) => {
      if (matched) setMatchedPubAlert(matched);
    });
  };

  // Handle prompt injected from a Resource card
  useEffect(() => {
    if (injectedPrompt) {
      sendMessage(injectedPrompt);
      onClearInjectedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [injectedPrompt]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleRegenerate = () => {
    if (thinking) return;
    // Find last user message
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx === -1) return;
    const lastPrompt = messages[lastUserIdx].content;
    const truncated = messages.slice(0, lastUserIdx);
    sendMessage(lastPrompt, truncated);
  };

  const handleReset = async () => {
    const fresh: AIMessage[] = [
      {
        id: `welcome-reset-${Date.now()}`,
        role: 'assistant',
        content: welcomeText,
        created_at: new Date().toISOString(),
      },
    ];
    setMessages(fresh);
    setFollowUps([]);
    setLastWeatherBadge(null);
    if (!activeExam) saveLocalAIChatHistory(domain.slug, []);
    if (user && !activeExam) {
      await supabase
        .from('ai_messages')
        .delete()
        .eq('user_id', user.id)
        .eq('domain_slug', domain.slug);
    }
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
      {/* Calm White Super AI Interacting Board Header */}
      <div className="bg-white text-slate-900 px-4 sm:px-5 py-3.5 border-b border-slate-200/90">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#007A5E]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-bold text-base leading-tight text-slate-900">
                  {aiName}
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#005C46] border border-emerald-200">
                  <Zap className="w-2.5 h-2.5 text-[#007A5E]" />
                  {lang === 'fr' ? 'Super IA Illimitée' : 'Unlimited Super AI'}
                </span>
                {lastWeatherBadge && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                    {lastWeatherBadge}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{aiSpecialty}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
              <Cloud className="w-3.5 h-3.5 text-[#007A5E]" />
              {user
                ? lang === 'fr'
                  ? 'Historique sauvegardé'
                  : 'History saved'
                : lang === 'fr'
                ? 'Session enregistrée'
                : 'Session saved'}
            </span>
            <button
              type="button"
              onClick={handleReset}
              title={t.ai.clearChat}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Light Context Selectors */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
            <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              <MapPin className="w-2.5 h-2.5 text-[#007A5E]" />
              {lang === 'fr' ? 'Ville' : 'City'}
            </span>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
            >
              {CAMEROON_CITIES.map((c) => (
                <option key={c} value={c} className="text-slate-900">
                  {c}
                </option>
              ))}
            </select>
          </label>

          {domain.slug === 'education' && !activeExam && (
            <>
              <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {t.ai.contextClass}
                </span>
                <select
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  {CLASSES.map((c) => (
                    <option key={c} value={c} className="text-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {t.ai.contextExam}
                </span>
                <select
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  {EXAMS.map((ex) => (
                    <option key={ex} value={ex} className="text-slate-900">
                      {ex}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {t.ai.contextSubject}
                </span>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s} className="text-slate-900">
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {domain.slug === 'carriere-metiers' && (
            <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0 sm:col-span-1 lg:col-span-2">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                {t.ai.contextLevel}
              </span>
              <select
                value={careerLevel}
                onChange={(e) => setCareerLevel(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
              >
                {CAREER_LEVELS.map((l) => (
                  <option key={l} value={l} className="text-slate-900">
                    {l}
                  </option>
                ))}
              </select>
            </label>
          )}

          {domain.slug === 'agriculture' && (
            <>
              <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {t.ai.contextZone}
                </span>
                <select
                  value={agroZone}
                  onChange={(e) => setAgroZone(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  {AGRO_ZONES.map((z) => (
                    <option key={z} value={z} className="text-slate-900">
                      {z}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {t.ai.contextCrop}
                </span>
                <select
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  {CROPS.map((c) => (
                    <option key={c} value={c} className="text-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {domain.slug === 'business-commerce' && (
            <label className="bg-[#F7F8FA] rounded-xl px-3 py-1.5 border border-slate-200/80 min-w-0 sm:col-span-1 lg:col-span-2">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                {t.ai.contextStage}
              </span>
              <select
                value={businessStage}
                onChange={(e) => setBusinessStage(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
              >
                {BIZ_STAGES.map((s) => (
                  <option key={s} value={s} className="text-slate-900">
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Special Medical Safety Notice for Santé */}
      {domain.slug === 'sante' && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-rose-900 font-medium">
            <AlertTriangle className="w-4 h-4 text-[#CE1126] shrink-0" />
            <span>{t.ai.disclaimerHealth}</span>
          </div>
          {onJumpToMarketplace && (
            <button
              type="button"
              onClick={onJumpToMarketplace}
              className="px-3 py-1 rounded-full bg-[#CE1126] hover:bg-[#A50D1E] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              {t.ai.seeDoctorsBtn}
            </button>
          )}
        </div>
      )}

      {/* Messages Feed — Calm Centered Interacting Board */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-[380px] max-h-[600px] overflow-y-auto px-3 sm:px-6 py-5 bg-[#F7F8FA]"
      >
        <div className="max-w-4xl mx-auto w-full space-y-4">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isLastAssistant = !isUser && idx === messages.length - 1 && hasUserMessages;
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-[#007A5E] text-white'
                    : 'bg-white text-[#007A5E] border border-slate-200'
                }`}
              >
                {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className="max-w-[90%] sm:max-w-[84%] space-y-1.5">
                <div
                  className={`rounded-2xl px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                    isUser
                      ? 'bg-[#E7F5EF] border border-emerald-200/70 text-slate-900 rounded-tr-sm'
                      : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {isUser ? (
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <>
                      <FormattedText content={msg.content} />
                      {!msg.id.startsWith('welcome-') && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700/80">
                            <Sparkles className="w-3 h-3" />
                            {msg.usedLiveAI
                              ? lang === 'fr'
                                ? 'Super IA Temps Réel'
                                : 'Live Super AI'
                              : lang === 'fr'
                              ? 'Moteur Expert CAM-E'
                              : 'CAM-E Expert Engine'}
                            {msg.liveWeatherUsed ? ' • 🌦️ Live' : ''}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-[#007A5E]" />
                                  {lang === 'fr' ? 'Copié' : 'Copied'}
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  {lang === 'fr' ? 'Copier' : 'Copy'}
                                </>
                              )}
                            </button>
                            {isLastAssistant && (
                              <button
                                type="button"
                                onClick={handleRegenerate}
                                disabled={thinking}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                {lang === 'fr' ? 'Régénérer' : 'Regenerate'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Dynamic Contextual Follow-Up Chips after latest reply */}
                {isLastAssistant && !thinking && followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {followUps.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendMessage(chip)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50/90 hover:bg-[#007A5E] text-[#005C46] hover:text-white border border-emerald-200 transition-colors cursor-pointer"
                      >
                        ↳ {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#007A5E] flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-slate-600 font-medium flex items-center gap-2.5">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007A5E] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#CE1126] animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#FCD116] animate-bounce [animation-delay:0.3s]" />
              </span>
              {lang === 'fr'
                ? `${aiName} réfléchit en temps réel...`
                : `${aiName} is thinking in real time...`}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Live Personalized Concours/Opportunity Match Banner */}
      {matchedPubAlert && (
        <div className="px-4 py-2.5 bg-gradient-to-r from-amber-50 via-emerald-50 to-amber-50 border-t border-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-full bg-[#007A5E] text-[#FCD116] flex items-center justify-center shrink-0">
              <Bell className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase text-[#007A5E]">
                {lang === 'fr'
                  ? 'Alerte Concours / Opportunité liée à votre question'
                  : 'Concours / Opportunity matched to your question'}
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">
                {lang === 'fr' ? matchedPubAlert.title_fr : matchedPubAlert.title_en}
              </div>
            </div>
          </div>
          <Link
            to={`/actualites?id=${matchedPubAlert.id}`}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-[11px] font-extrabold transition"
          >
            {lang === 'fr' ? 'Voir' : 'View'}
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}

      {/* Quick Prompts */}
      {quickPrompts && quickPrompts.length > 0 && !activeExam && (
        <div className="px-4 py-2.5 bg-white border-t border-slate-100">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            {t.ai.quickPrompts}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-[#007A5E] text-[#005C46] hover:text-white border border-emerald-200/80 transition-colors cursor-pointer text-left"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Calm Unified Multiline Interacting Composer */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200/90">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="max-w-4xl mx-auto w-full bg-[#F7F8FA] focus-within:bg-white border border-slate-200 focus-within:border-[#007A5E]/60 focus-within:ring-2 focus-within:ring-[#007A5E]/10 rounded-2xl px-3 py-2 flex items-end gap-2 transition-all"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={
              lang === 'fr'
                ? `Posez n'importe quelle question à ${aiName} (exercice, calcul, conseil, plan, code...)`
                : `Ask ${aiName} anything in this domain (exercise, calculation, advice, plan, code...)`
            }
            className="flex-1 px-1.5 py-1.5 bg-transparent outline-none text-[15px] text-slate-900 placeholder:text-slate-400 resize-none max-h-32"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-35 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.ai.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
