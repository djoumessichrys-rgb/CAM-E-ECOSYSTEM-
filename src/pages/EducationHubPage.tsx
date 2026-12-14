import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Bot,
  Clock,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getT } from '../lib/i18n';
import { DomainAIAssistant } from '../components/DomainAIAssistant';
import { PageExitArrow } from '../components/PageExitArrow';
import type { ExamItem, ExamType } from '../types';

const EXAM_FILTERS: ('ALL' | ExamType)[] = ['ALL', 'BEPC', 'PROBATOIRE', 'BAC', 'ENS', 'ENAM'];

export const EducationHubPage: React.FC = () => {
  const { lang, exams, domains, incrementExamDownload } = useApp();
  const t = getT(lang);

  const [searchParams] = useSearchParams();
  const [selectedType, setSelectedType] = useState<'ALL' | ExamType>('ALL');
  const [search, setSearch] = useState('');
  const [previewExam, setPreviewExam] = useState<ExamItem | null>(null);
  const [previewTab, setPreviewTab] = useState<'paper' | 'correction'>('paper');
  const [aiExplainExam, setAiExplainExam] = useState<ExamItem | null>(null);

  useEffect(() => {
    const examId = searchParams.get('exam');
    if (examId) {
      const found = exams.find((e) => e.id === examId);
      if (found) {
        setPreviewExam(found);
        setPreviewTab('paper');
      }
    }
  }, [exams, searchParams]);

  const eduDomain = useMemo(
    () => domains.find((d) => d.slug === 'education') || domains[0],
    [domains]
  );

  const filteredExams = useMemo(() => {
    const q = search.toLowerCase().trim();
    return exams.filter((ex) => {
      if (selectedType !== 'ALL' && ex.exam_type !== selectedType) return false;
      if (!q) return true;
      const hay = `${ex.exam_type} ${ex.series} ${ex.subject_fr} ${ex.subject_en} ${ex.title_fr} ${ex.title_en} ${ex.year}`.toLowerCase();
      return hay.includes(q);
    });
  }, [exams, search, selectedType]);

  const handleDownloadExam = async (exam: ExamItem) => {
    await incrementExamDownload(exam.id);
    const title = lang === 'fr' ? exam.title_fr : exam.title_en;
    const content = lang === 'fr' ? exam.content_fr : exam.content_en;
    const correction = lang === 'fr' ? exam.correction_fr : exam.correction_en;

    const fullDoc = [
      '========================================================================',
      `CAM-E-ECOSYSTEM — ÉDUCATION HUB CAMEROUN`,
      `${exam.exam_type} ${exam.year} | ${exam.series} | ${lang === 'fr' ? exam.subject_fr : exam.subject_en}`,
      title,
      `Durée : ${exam.duration_minutes} min | Coefficient : ${exam.coefficient}`,
      '========================================================================',
      '',
      lang === 'fr' ? '--- SUJET OFFICIEL ---' : '--- OFFICIAL EXAM PAPER ---',
      '',
      content,
      '',
      '========================================================================',
      lang === 'fr' ? '--- CORRIGÉ DÉTAILLÉ ---' : '--- DETAILED OFFICIAL SOLUTION ---',
      '',
      correction,
      '',
      '========================================================================',
      'Téléchargé gratuitement sur CAM-E-ECOSYSTEM 🇨🇲',
    ].join('\n');

    const blob = new Blob([fullDoc], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.exam_type}_${exam.year}_${exam.subject_fr.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex-1 min-h-full bg-[#F7F8FA] pb-6">
      {/* Calm White Education Hub Board Header */}
      <section className="w-full bg-white border-b border-slate-200/90">
        <div className="w-full px-3 sm:px-6 py-4 sm:py-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <PageExitArrow />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#005C46] font-semibold text-xs">
              <GraduationCap className="w-3.5 h-3.5 text-[#007A5E]" />
              {t.educationHub.badge}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="font-display font-bold text-xl sm:text-2xl leading-tight text-slate-900">
                {t.educationHub.title}
              </h1>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {t.educationHub.subtitle}
              </p>
            </div>

            <Link
              to="/domain/education"
              className="self-start lg:self-center px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-semibold text-sm flex items-center gap-2 transition-colors"
            >
              <Bot className="w-4 h-4 text-[#FCD116]" />
              {t.educationHub.openFullTutor}
            </Link>
          </div>

          {/* Clean Search & Exam Filter Tabs */}
          <div className="mt-4 space-y-2.5">
            <div className="relative max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.educationHub.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F8FA] border border-slate-200 focus:bg-white focus:border-[#007A5E]/60 text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EXAM_FILTERS.map((type) => {
                const active = selectedType === type;
                const count =
                  type === 'ALL'
                    ? exams.length
                    : exams.filter((e) => e.exam_type === type).length;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedType(type)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#007A5E] text-white'
                        : 'bg-[#F4F5F7] hover:bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {type === 'ALL' ? t.educationHub.allExams : type}{' '}
                    <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Exams Grid */}
      <section className="w-full px-3 sm:px-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const title = lang === 'fr' ? exam.title_fr : exam.title_en;
            const subject = lang === 'fr' ? exam.subject_fr : exam.subject_en;
            const badgeColor =
              exam.exam_type === 'BAC'
                ? 'bg-[#CE1126] text-white'
                : exam.exam_type === 'ENAM' || exam.exam_type === 'ENS'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#007A5E] text-white';

            return (
              <div
                key={exam.id}
                className="bg-white rounded-3xl border border-slate-200 hover:border-[#007A5E]/50 shadow-sm hover:shadow-xl transition-all p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${badgeColor}`}>
                        {exam.exam_type}
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {exam.year}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#007A5E]">{exam.series}</span>
                  </div>

                  <h3 className="font-display font-bold text-base text-[#0F1A17] leading-snug">
                    {title}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-1.5 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#007A5E]" />
                    {subject}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">
                        {t.educationHub.duration}
                      </div>
                      <div className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" />
                        {exam.duration_minutes / 60}h
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">
                        {t.educationHub.coef}
                      </div>
                      <div className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                        <Award className="w-3 h-3 text-amber-500" />
                        {exam.coefficient}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">DL</div>
                      <div className="text-xs font-bold text-[#007A5E]">{exam.downloads_count}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewExam(exam);
                        setPreviewTab('paper');
                      }}
                      className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t.educationHub.previewBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadExam(exam)}
                      className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#005C46] border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t.educationHub.downloadBtn}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAiExplainExam(exam)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#007A5E] to-[#005C46] hover:brightness-110 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#FCD116]" />
                    {t.educationHub.explainAIBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Exam Reader Modal (Paper & Official Correction) */}
      {previewExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[88vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="h-1.5 cam-tricolore-bar" />
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#007A5E] text-white">
                    {previewExam.exam_type} {previewExam.year}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{previewExam.series}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-[#0F1A17]">
                  {lang === 'fr' ? previewExam.title_fr : previewExam.title_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewExam(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pt-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTab('paper')}
                  className={`px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                    previewTab === 'paper'
                      ? 'border-[#007A5E] text-[#007A5E] bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 inline mr-1.5" />
                  {t.educationHub.examPaperTab}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('correction')}
                  className={`px-4 py-2 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                    previewTab === 'correction'
                      ? 'border-[#007A5E] text-[#007A5E] bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 inline mr-1.5" />
                  {t.educationHub.correctionTab}
                </button>
              </div>

              <div className="flex gap-2 pb-2">
                <button
                  type="button"
                  onClick={() => handleDownloadExam(previewExam)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-100 text-[#005C46] font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.educationHub.downloadBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ex = previewExam;
                    setPreviewExam(null);
                    setAiExplainExam(ex);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#007A5E] text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FCD116]" />
                  {t.educationHub.explainAIBtn}
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-white">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                {previewTab === 'paper'
                  ? lang === 'fr'
                    ? previewExam.content_fr
                    : previewExam.content_en
                  : lang === 'fr'
                  ? previewExam.correction_fr
                  : previewExam.correction_en}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* AI Exam Correction Explainer Modal */}
      {aiExplainExam && eduDomain && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#0F1A17] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-5 h-5 text-[#FCD116] shrink-0" />
                <span className="font-display font-bold text-sm sm:text-base truncate">
                  {t.educationHub.aiTutorDrawerTitle} — {aiExplainExam.exam_type} {aiExplainExam.year}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAiExplainExam(null)}
                className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                {t.educationHub.close}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50">
              <DomainAIAssistant domain={eduDomain} activeExam={aiExplainExam} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
