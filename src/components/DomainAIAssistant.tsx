import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Cloud,
  RotateCcw,
  Send,
  Sparkles,
  Stethoscope,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import {
  generateDomainAIResponse,
  generateExamExplanationPrompt,
  generateExamWalkthroughReply,
  type AIContextOptions,
} from '../lib/domainAI';
import { FormattedText } from './FormattedText';
import type { AIMessage, DomainItem, ExamItem } from '../types';

interface DomainAIAssistantProps {
  domain: DomainItem;
  activeExam?: ExamItem | null;
  injectedPrompt?: string | null;
  onClearInjectedPrompt?: () => void;
  onJumpToMarketplace?: () => void;
}

const CLASSES = ['6ème', '5ème', '4ème', '3ème (BEPC)', '2nde', '1ère A/C/D/TI', 'Terminale A/C/D/TI', 'Form 5 (GCE O)', 'Upper Sixth (GCE A)'];
const EXAMS = ['BEPC', 'Probatoire', 'BAC', 'GCE O/A Level', 'Concours ENS', 'Concours ENAM'];
const SUBJECTS = ['Mathématiques', 'Physique-Chimie', 'Français', 'Anglais', 'Philosophie', 'SVT', 'Informatique', 'Culture Générale'];
const CAREER_LEVELS = ['BEPC', 'Probatoire', 'BAC A', 'BAC C/D/TI', 'BTS / HND', 'Licence / BSc', 'Master / Ingénieur', 'Autodidacte'];
const AGRO_ZONES = [
  'Centre / Sud / Est (Forêt humide)',
  'Ouest / Nord-Ouest (Hauts Plateaux)',
  'Littoral / Sud-Ouest (Côtier)',
  'Adamaoua (Savane d’altitude)',
  'Nord / Extrême-Nord (Soudano-sahélien)',
];
const CROPS = ['Cacao', 'Maïs', 'Plantain', 'Tomate', 'Manioc', 'Aviculture (Poulets)', 'Pisciculture'];
const BIZ_STAGES = ['Idée / Lancement', 'Commerce / Boutique', 'E-commerce WhatsApp', 'PME en croissance'];

export const DomainAIAssistant: React.FC<DomainAIAssistantProps> = ({
  domain,
  activeExam,
  injectedPrompt,
  onClearInjectedPrompt,
  onJumpToMarketplace,
}) => {
  const { lang, user, profile } = useApp();
  const t = getT(lang);

  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  // Domain-specific interactive context state
  const [studentClass, setStudentClass] = useState('Terminale A/C/D/TI');
  const [targetExam, setTargetExam] = useState('BAC');
  const [subject, setSubject] = useState('Mathématiques');
  const [careerLevel, setCareerLevel] = useState('BAC C/D/TI');
  const [agroZone, setAgroZone] = useState(AGRO_ZONES[0]);
  const [crop, setCrop] = useState(CROPS[0]);
  const [businessStage, setBusinessStage] = useState(BIZ_STAGES[1]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastExamExplainedRef = useRef<string | null>(null);

  const aiName = lang === 'fr' ? domain.ai_name_fr : domain.ai_name_en;
  const aiSpecialty = lang === 'fr' ? domain.ai_specialty_fr : domain.ai_specialty_en;
  const welcomeText = lang === 'fr' ? domain.ai_welcome_fr : domain.ai_welcome_en;
  const quickPrompts = lang === 'fr' ? domain.quick_prompts_fr : domain.quick_prompts_en;

  // Load saved AI messages for authenticated user or seed welcome message
  useEffect(() => {
    let active = true;
    const welcomeMsg: AIMessage = {
      id: `welcome-${domain.slug}`,
      role: 'assistant',
      content: welcomeText,
      created_at: new Date().toISOString(),
    };

    if (!user || activeExam) {
      setMessages([welcomeMsg]);
      return;
    }

    supabase
      .from('ai_messages')
      .select('*')
      .eq('user_id', user.id)
      .eq('domain_slug', domain.slug)
      .order('created_at', { ascending: true })
      .limit(40)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data && data.length > 0) {
          setMessages([welcomeMsg, ...(data as AIMessage[])]);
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
  }, [activeExam, lang]);

  // Auto-scroll chat container
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || thinking) return;

    setInput('');
    const userMsg: AIMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setThinking(true);

    const ctx: AIContextOptions = {
      studentClass,
      targetExam,
      subject,
      careerLevel,
      agroZone,
      crop,
      businessStage,
      userCity: profile?.city,
      userRole: profile?.role,
    };

    // Persist user message to Supabase if authenticated
    if (user && !activeExam) {
      supabase
        .from('ai_messages')
        .insert({
          user_id: user.id,
          domain_slug: domain.slug,
          role: 'user',
          content: text,
          context: ctx,
        })
        .then(() => {});
    }

    // Natural responsive typing delay
    setTimeout(() => {
      const replyContent = generateDomainAIResponse(domain, text, lang, ctx, activeExam);
      const botMsg: AIMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setThinking(false);

      if (user && !activeExam) {
        supabase
          .from('ai_messages')
          .insert({
            user_id: user.id,
            domain_slug: domain.slug,
            role: 'assistant',
            content: replyContent,
            context: ctx,
          })
          .then(() => {});
      }
    }, 420);
  };

  // Handle prompt injected from a Resource card
  useEffect(() => {
    if (injectedPrompt) {
      sendMessage(injectedPrompt);
      onClearInjectedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [injectedPrompt]);

  const handleReset = async () => {
    setMessages([
      {
        id: `welcome-reset-${Date.now()}`,
        role: 'assistant',
        content: welcomeText,
        created_at: new Date().toISOString(),
      },
    ]);
    if (user && !activeExam) {
      await supabase
        .from('ai_messages')
        .delete()
        .eq('user_id', user.id)
        .eq('domain_slug', domain.slug);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-emerald-900/12 shadow-lg shadow-emerald-950/5 overflow-hidden flex flex-col">
      {/* AI Persona Header */}
      <div className={`bg-gradient-to-r ${domain.cover_gradient} text-white px-5 py-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-inner">
              <Bot className="w-6 h-6 text-[#FCD116]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-base sm:text-lg leading-tight">
                  {aiName}
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FCD116] text-slate-950">
                  <Sparkles className="w-2.5 h-2.5" />
                  {lang === 'fr' ? 'IA Dédiée' : 'Dedicated AI'}
                </span>
              </div>
              <p className="text-xs text-white/85 mt-0.5">{aiSpecialty}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-black/20 text-white/90">
              <Cloud className="w-3.5 h-3.5 text-[#FCD116]" />
              {user ? t.ai.savedToCloud : t.ai.guestMode}
            </span>
            <button
              type="button"
              onClick={handleReset}
              title={t.ai.clearChat}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Domain-Specific Context Selectors */}
        {domain.slug === 'education' && !activeExam && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextClass}
              </span>
              <select
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c} className="text-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextExam}
              </span>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {EXAMS.map((ex) => (
                  <option key={ex} value={ex} className="text-slate-900">
                    {ex}
                  </option>
                ))}
              </select>
            </label>
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextSubject}
              </span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s} className="text-slate-900">
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {domain.slug === 'carriere-metiers' && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15 min-w-[200px]">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextLevel}
              </span>
              <select
                value={careerLevel}
                onChange={(e) => setCareerLevel(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {CAREER_LEVELS.map((l) => (
                  <option key={l} value={l} className="text-slate-900">
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {domain.slug === 'agriculture' && (
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextZone}
              </span>
              <select
                value={agroZone}
                onChange={(e) => setAgroZone(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {AGRO_ZONES.map((z) => (
                  <option key={z} value={z} className="text-slate-900">
                    {z}
                  </option>
                ))}
              </select>
            </label>
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextCrop}
              </span>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c} className="text-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {domain.slug === 'business-commerce' && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            <label className="bg-black/20 rounded-xl px-3 py-1.5 border border-white/15 min-w-[220px]">
              <span className="block text-[10px] uppercase tracking-wider text-white/70 font-bold">
                {t.ai.contextStage}
              </span>
              <select
                value={businessStage}
                onChange={(e) => setBusinessStage(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              >
                {BIZ_STAGES.map((s) => (
                  <option key={s} value={s} className="text-slate-900">
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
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

      {/* Messages Feed */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-[340px] max-h-[520px] overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#FAFDFB]"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-[#007A5E] text-white'
                    : 'bg-emerald-100 text-[#007A5E] border border-emerald-200'
                }`}
              >
                {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-4 py-3 shadow-sm ${
                  isUser
                    ? 'bg-[#007A5E] text-white rounded-tr-sm'
                    : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-sm'
                }`}
              >
                {isUser ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <FormattedText content={msg.content} />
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
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-slate-500 font-medium flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#007A5E] animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#CE1126] animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#FCD116] animate-bounce [animation-delay:0.3s]" />
              </span>
              {t.ai.thinking}
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      {quickPrompts && quickPrompts.length > 0 && !activeExam && (
        <div className="px-4 py-2.5 bg-white border-t border-slate-100">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            {t.ai.quickPrompts}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-[#007A5E] text-[#005C46] hover:text-white border border-emerald-200/80 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`${t.ai.inputPlaceholder} ${aiName}...`}
          className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 focus:border-[#007A5E] focus:bg-white outline-none text-sm text-slate-900"
        />
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="px-4 sm:px-5 py-3 rounded-2xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-40 text-white font-bold text-sm flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.ai.send}</span>
        </button>
      </form>
    </div>
  );
};
