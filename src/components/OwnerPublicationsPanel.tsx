import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  DownloadCloud,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  PlusCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { supabase, CAMEROON_CITIES } from '../lib/supabase';
import { getCategoryMeta } from '../lib/communityHub';
import {
  fetchCameroonNewsDraftsForOwner,
  uploadPublicationBanner,
} from '../lib/ownerPublications';
import type {
  DomainItem,
  Language,
  NotificationItem,
  PublicationCategory,
  PublicationItem,
  UserProfile,
} from '../types';

interface OwnerPublicationsPanelProps {
  lang: Language;
  ownerId: string;
  domains: DomainItem[];
  users: UserProfile[];
  onRefreshPublic: () => Promise<void>;
  onRefreshNotifications: () => Promise<void>;
}

const EMPTY_FORM = {
  id: '' as string,
  title_fr: '',
  title_en: '',
  summary_fr: '',
  summary_en: '',
  content_fr: '',
  content_en: '',
  category: 'concours' as PublicationCategory,
  domain_slug: 'carriere-metiers',
  keywords: 'concours, cameroun, carriere',
  city: 'National (Cameroun)',
  deadline: '',
  source_name: 'CAM-E-ECOSYSTEM Officiel',
  sponsor_name: '',
  external_url: '',
  image_url: '',
  is_featured: true,
  send_broadcast: true,
};

export const OwnerPublicationsPanel: React.FC<OwnerPublicationsPanelProps> = ({
  lang,
  ownerId,
  domains,
  users,
  onRefreshPublic,
  onRefreshNotifications,
}) => {
  const [subTab, setSubTab] = useState<'publications' | 'notifications'>('publications');
  const [pubs, setPubs] = useState<PublicationItem[]>([]);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [curating, setCurating] = useState(false);
  const [curatorTopic, setCuratorTopic] = useState<'all' | 'concours' | 'business' | 'agriculture'>('all');
  const [fetchedDrafts, setFetchedDrafts] = useState<Array<Partial<PublicationItem>>>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Broadcast Notification Form
  const [notifTarget, setNotifTarget] = useState<'all' | string>('all');
  const [notifType, setNotifType] = useState<NotificationItem['type']>('actualite');
  const [notifTitleFr, setNotifTitleFr] = useState('');
  const [notifTitleEn, setNotifTitleEn] = useState('');
  const [notifBodyFr, setNotifBodyFr] = useState('');
  const [notifBodyEn, setNotifBodyEn] = useState('');
  const [notifLink, setNotifLink] = useState('/actualites');
  const [sendingNotif, setSendingNotif] = useState(false);

  const showMsg = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pubRes, notifRes] = await Promise.all([
        supabase
          .from('publications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60),
      ]);
      if (!pubRes.error && pubRes.data) setPubs(pubRes.data as PublicationItem[]);
      if (!notifRes.error && notifRes.data) setNotifs(notifRes.data as NotificationItem[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImg(true);
    const res = await uploadPublicationBanner(file);
    if (res.error || !res.url) {
      showMsg('err', res.error || 'Upload failed');
    } else {
      setForm((prev) => ({ ...prev, image_url: res.url! }));
      showMsg('ok', lang === 'fr' ? 'Image de publication téléversée !' : 'Banner uploaded!');
    }
    setUploadingImg(false);
  };

  const handleSavePublication = async (authorizeNow: boolean) => {
    if (!form.title_fr.trim() || !form.summary_fr.trim()) {
      showMsg(
        'err',
        lang === 'fr'
          ? 'Veuillez saisir au minimum le titre et le résumé.'
          : 'Please fill at least title and summary.'
      );
      return;
    }

    setSaving(true);
    try {
      const kwArray = form.keywords
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);

      const payload = {
        title_fr: form.title_fr.trim(),
        title_en: (form.title_en || form.title_fr).trim(),
        summary_fr: form.summary_fr.trim(),
        summary_en: (form.summary_en || form.summary_fr).trim(),
        content_fr: (form.content_fr || form.summary_fr).trim(),
        content_en: (form.content_en || form.content_fr || form.summary_fr).trim(),
        category: form.category,
        domain_slug: form.domain_slug || 'all',
        keywords: kwArray,
        city: form.city || 'National (Cameroun)',
        deadline: form.deadline.trim() || null,
        source_name: form.source_name.trim() || 'CAM-E-ECOSYSTEM Officiel',
        sponsor_name: form.sponsor_name.trim() || null,
        external_url: form.external_url.trim() || null,
        image_url: form.image_url.trim() || null,
        is_featured: form.is_featured,
        status: authorizeNow ? 'published' : 'draft',
        authorized_by: authorizeNow ? ownerId : null,
        authorized_at: authorizeNow ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      let savedId = form.id;
      if (form.id) {
        const { error } = await supabase
          .from('publications')
          .update(payload)
          .eq('id', form.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('publications')
          .insert({ ...payload, created_by: ownerId })
          .select('id')
          .single();
        if (error) throw error;
        savedId = data.id;
      }

      if (authorizeNow && form.send_broadcast && savedId) {
        await supabase.rpc('owner_publish_publication', {
          target_pub_id: savedId,
          send_broadcast: true,
        });
      }

      setForm(EMPTY_FORM);
      setShowForm(false);
      await loadData();
      await onRefreshPublic();
      await onRefreshNotifications();
      showMsg(
        'ok',
        authorizeNow
          ? lang === 'fr'
            ? '✅ Publication autorisée, mise en ligne et notifiée à tous les utilisateurs !'
            : '✅ Publication authorized, live, and broadcast to all users!'
          : lang === 'fr'
          ? '📝 Brouillon enregistré (invisible du public tant que vous ne l’autorisez pas).'
          : '📝 Draft saved (hidden from public until you authorize it).'
      );
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Erreur enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const handleAuthorizeExisting = async (pubId: string) => {
    const { error } = await supabase.rpc('owner_publish_publication', {
      target_pub_id: pubId,
      send_broadcast: true,
    });
    if (error) {
      showMsg('err', error.message);
      return;
    }
    await loadData();
    await onRefreshPublic();
    await onRefreshNotifications();
    showMsg(
      'ok',
      lang === 'fr'
        ? '✅ Publication autorisée & publiée + alerte envoyée à tous les utilisateurs !'
        : '✅ Authorized & published + alert sent to everyone!'
    );
  };

  const handleUnpublish = async (pubId: string) => {
    const { error } = await supabase
      .from('publications')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('id', pubId);
    if (error) {
      showMsg('err', error.message);
      return;
    }
    await loadData();
    await onRefreshPublic();
    showMsg('ok', lang === 'fr' ? 'Publication archivée (masquée du public).' : 'Publication archived.');
  };

  const handleDeletePub = async (pubId: string) => {
    const { error } = await supabase.from('publications').delete().eq('id', pubId);
    if (error) {
      showMsg('err', error.message);
      return;
    }
    await loadData();
    await onRefreshPublic();
    showMsg('ok', lang === 'fr' ? 'Publication supprimée.' : 'Publication deleted.');
  };

  const handleEditPub = (pub: PublicationItem) => {
    setForm({
      id: pub.id,
      title_fr: pub.title_fr,
      title_en: pub.title_en,
      summary_fr: pub.summary_fr,
      summary_en: pub.summary_en,
      content_fr: pub.content_fr,
      content_en: pub.content_en,
      category: pub.category,
      domain_slug: pub.domain_slug || 'all',
      keywords: (pub.keywords || []).join(', '),
      city: pub.city || 'National (Cameroun)',
      deadline: pub.deadline || '',
      source_name: pub.source_name || '',
      sponsor_name: pub.sponsor_name || '',
      external_url: pub.external_url || '',
      image_url: pub.image_url || '',
      is_featured: pub.is_featured,
      send_broadcast: true,
    });
    setShowForm(true);
  };

  const handleFetchLiveCameroonNews = async () => {
    setCurating(true);
    setFetchedDrafts([]);
    const res = await fetchCameroonNewsDraftsForOwner(curatorTopic);
    if (res.error) {
      showMsg('err', res.error);
    } else if (res.drafts.length === 0) {
      showMsg('err', lang === 'fr' ? 'Aucune nouvelle actualité récupérée pour le moment.' : 'No live drafts returned.');
    } else {
      setFetchedDrafts(res.drafts);
      showMsg(
        'ok',
        lang === 'fr'
          ? `📰 ${res.drafts.length} actualités réelles du Cameroun récupérées en brouillon ! Cliquez pour réviser & autoriser.`
          : `📰 ${res.drafts.length} live Cameroon news drafts fetched! Review & authorize below.`
      );
    }
    setCurating(false);
  };

  const loadDraftIntoForm = (draft: Partial<PublicationItem>) => {
    setForm({
      ...EMPTY_FORM,
      title_fr: draft.title_fr || '',
      title_en: draft.title_en || draft.title_fr || '',
      summary_fr: draft.summary_fr || '',
      summary_en: draft.summary_en || draft.summary_fr || '',
      content_fr: draft.content_fr || '',
      content_en: draft.content_en || draft.content_fr || '',
      category: (draft.category as PublicationCategory) || 'actualite',
      domain_slug: draft.domain_slug || 'all',
      keywords: (draft.keywords || []).join(', '),
      city: draft.city || 'National (Cameroun)',
      source_name: draft.source_name || 'Actualité Cameroun',
      external_url: draft.external_url || '',
      is_featured: false,
      send_broadcast: true,
    });
    setShowForm(true);
  };

  const handleSendCustomNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitleFr.trim() || !notifBodyFr.trim()) {
      showMsg('err', lang === 'fr' ? 'Titre et message requis.' : 'Title and body required.');
      return;
    }
    setSendingNotif(true);
    try {
      const { error } = await supabase.from('notifications').insert({
        user_id: notifTarget === 'all' ? null : notifTarget,
        type: notifType,
        title_fr: notifTitleFr.trim(),
        title_en: (notifTitleEn || notifTitleFr).trim(),
        body_fr: notifBodyFr.trim(),
        body_en: (notifBodyEn || notifBodyFr).trim(),
        link: notifLink.trim() || '/actualites',
        is_read: false,
        created_by_owner: true,
      });
      if (error) throw error;
      setNotifTitleFr('');
      setNotifTitleEn('');
      setNotifBodyFr('');
      setNotifBodyEn('');
      await loadData();
      await onRefreshNotifications();
      showMsg(
        'ok',
        notifTarget === 'all'
          ? lang === 'fr'
            ? '🔔 Notification diffusée en temps réel à TOUS les utilisateurs !'
            : '🔔 Real-time notification broadcast to ALL users!'
          : lang === 'fr'
          ? '🔔 Notification envoyée à cet utilisateur !'
          : '🔔 Notification sent to selected user!'
      );
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Erreur envoi notification');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleDeleteNotif = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    await loadData();
    await onRefreshNotifications();
  };

  return (
    <div className="space-y-6">
      {/* Owner Exclusive Policy Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-950 via-[#005C46] to-slate-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#FCD116]/30">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-[#FCD116] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display font-bold text-base">
              {lang === 'fr'
                ? 'Autorisation Exclusive Propriétaire — Publications, Publicités & Alertes'
                : 'Owner-Exclusive Authorization — Publications, Publicity & Alerts'}
            </h3>
            <p className="text-xs text-emerald-100 mt-0.5">
              {lang === 'fr'
                ? 'Sécurité RLS PostgreSQL active : personne d’autre ne peut créer, modifier ou publier sur CAM-E-ECOSYSTEM. Chaque publication exige votre autorisation explicite.'
                : 'PostgreSQL RLS strictly enforced: nobody else can create, edit, or publish. Every publication requires your explicit Owner authorization.'}
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('publications')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              subTab === 'publications'
                ? 'bg-[#FCD116] text-slate-950'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            📣 {lang === 'fr' ? 'Publications' : 'Publications'} ({pubs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('notifications')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              subTab === 'notifications'
                ? 'bg-[#FCD116] text-slate-950'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            🔔 {lang === 'fr' ? 'Notifications' : 'Notifications'} ({notifs.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-[#005C46] border-emerald-200'
              : 'bg-rose-50 text-[#CE1126] border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'publications' ? (
        <div className="space-y-5">
          {/* Action Toolbar: New Publication + Live Cameroon News Curator */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setShowForm((s) => !s);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                {lang === 'fr' ? 'Nouvelle Publication / Publicité' : 'New Publication / Ad'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={curatorTopic}
                onChange={(e) =>
                  setCuratorTopic(e.target.value as 'all' | 'concours' | 'business' | 'agriculture')
                }
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
              >
                <option value="all">{lang === 'fr' ? '🇨🇲 Toutes actualités CM' : '🇨🇲 All Cameroon News'}</option>
                <option value="concours">{lang === 'fr' ? '🎓 Concours & Bourses CM' : '🎓 Concours & Scholarships'}</option>
                <option value="business">{lang === 'fr' ? '💼 PME, Emploi & Business CM' : '💼 SME, Jobs & Business'}</option>
                <option value="agriculture">{lang === 'fr' ? '🌱 Agriculture & Cacao CM' : '🌱 Agriculture & Cocoa'}</option>
              </select>
              <button
                type="button"
                disabled={curating}
                onClick={handleFetchLiveCameroonNews}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {curating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <DownloadCloud className="w-4 h-4" />
                )}
                {lang === 'fr'
                  ? 'Récupérer Actualités CM en Direct (Brouillons)'
                  : 'Fetch Live Cameroon News (Drafts)'}
              </button>
            </div>
          </div>

          {/* Fetched Live Draft Suggestions */}
          {fetchedDrafts.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-sm text-amber-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  {lang === 'fr'
                    ? 'Brouillons d’Actualités Réelles Cameroun (Non publiés — en attente de votre validation)'
                    : 'Live Cameroon News Drafts (Unpublished — awaiting your authorization)'}
                </h4>
                <button
                  type="button"
                  onClick={() => setFetchedDrafts([])}
                  className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  {lang === 'fr' ? 'Fermer' : 'Dismiss'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {fetchedDrafts.map((d, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl p-3.5 border border-amber-200/80 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-[#007A5E]">
                        {d.category} • {d.source_name}
                      </span>
                      <p className="font-bold text-xs text-slate-900 mt-0.5 line-clamp-2">
                        {d.title_fr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadDraftIntoForm(d)}
                      className="self-start px-3 py-1.5 rounded-lg bg-[#007A5E] hover:bg-[#005C46] text-white text-[11px] font-bold cursor-pointer"
                    >
                      {lang === 'fr' ? 'Réviser & Autoriser →' : 'Review & Authorize →'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Create / Edit Publication Form */}
          {showForm && (
            <div className="bg-white rounded-3xl border-2 border-[#007A5E]/30 p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-base text-[#0F1A17] flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#007A5E]" />
                  {form.id
                    ? lang === 'fr'
                      ? 'Modifier la publication'
                      : 'Edit publication'
                    : lang === 'fr'
                    ? 'Rédiger une Publication, Concours, Opportunité ou Publicité'
                    : 'Create Publication, Concours, Opportunity or Publicity'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Catégorie *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as PublicationCategory })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  >
                    <option value="concours">🎓 Concours Cameroun</option>
                    <option value="bourse">🌍 Bourse d’études</option>
                    <option value="opportunite">🚀 Opportunité / Financement / Emploi</option>
                    <option value="actualite">📰 Actualité Cameroun</option>
                    <option value="publicite">📣 Publicité Officielle</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600">Domaine lié (Super IA)</label>
                  <select
                    value={form.domain_slug}
                    onChange={(e) => setForm({ ...form, domain_slug: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  >
                    <option value="all">🇨🇲 Tous les domaines</option>
                    {domains.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {lang === 'fr' ? d.name_fr : d.name_en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600">Ville / Portée</label>
                  <select
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                  >
                    <option value="National (Cameroun)">National (Cameroun)</option>
                    {CAMEROON_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Titre (Français) *</label>
                  <input
                    type="text"
                    value={form.title_fr}
                    onChange={(e) => setForm({ ...form, title_fr: e.target.value })}
                    placeholder="Ex: Concours ENSP Polytechnique Yaoundé — Inscriptions ouvertes"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Title (English)</label>
                  <input
                    type="text"
                    value={form.title_en}
                    onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                    placeholder="Optional (defaults to French title)"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Résumé (Français) *</label>
                  <textarea
                    rows={2}
                    value={form.summary_fr}
                    onChange={(e) => setForm({ ...form, summary_fr: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Summary (English)</label>
                  <textarea
                    rows={2}
                    value={form.summary_en}
                    onChange={(e) => setForm({ ...form, summary_en: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600">
                  Contenu détaillé (Markdown supporté)
                </label>
                <textarea
                  rows={4}
                  value={form.content_fr}
                  onChange={(e) => setForm({ ...form, content_fr: e.target.value })}
                  placeholder="Détails complets, pièces du dossier, dates, conseils..."
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">
                    Mots-clés ciblage Super IA (séparés par virgule)
                  </label>
                  <input
                    type="text"
                    value={form.keywords}
                    onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                    placeholder="ensp, polytechnique, ingenieur, concours"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Date limite / Échéance</label>
                  <input
                    type="text"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    placeholder="Ex: 30 Juin 2027"
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Source / Sponsor</label>
                  <input
                    type="text"
                    value={form.category === 'publicite' ? form.sponsor_name : form.source_name}
                    onChange={(e) =>
                      setForm(
                        form.category === 'publicite'
                          ? { ...form, sponsor_name: e.target.value }
                          : { ...form, source_name: e.target.value }
                      )
                    }
                    placeholder="MINESUP / Partenaire..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Lien externe (optionnel)</label>
                  <input
                    type="url"
                    value={form.external_url}
                    onChange={(e) => setForm({ ...form, external_url: e.target.value })}
                    placeholder="https://..."
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Banner Image Upload */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImg}
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  {uploadingImg ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[#007A5E]" />
                  )}
                  {lang === 'fr' ? 'Ajouter Image / Affiche Publicitaire' : 'Upload Banner / Ad Image'}
                </button>
                {form.image_url && (
                  <div className="flex items-center gap-2">
                    <img
                      src={form.image_url}
                      alt="Preview"
                      className="w-12 h-9 rounded-lg object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image_url: '' })}
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Retirer
                    </button>
                  </div>
                )}

                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 ml-auto cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  />
                  ★ À la une
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007A5E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.send_broadcast}
                    onChange={(e) => setForm({ ...form, send_broadcast: e.target.checked })}
                  />
                  🔔 Notifier tout le monde
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSavePublication(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
                >
                  {lang === 'fr' ? 'Enregistrer Brouillon' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSavePublication(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#FCD116]" />
                  )}
                  {lang === 'fr' ? 'Autoriser & Publier Maintenant' : 'Authorize & Publish Now'}
                </button>
              </div>
            </div>
          )}

          {/* Publications List */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">Chargement...</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pubs.map((pub) => {
                  const cat = getCategoryMeta(pub.category, lang);
                  const isLive = pub.status === 'published' && Boolean(pub.authorized_by);
                  return (
                    <div
                      key={pub.id}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${cat.badgeClass}`}
                          >
                            {cat.emoji} {cat.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isLive
                                ? 'bg-emerald-100 text-[#005C46]'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {isLive ? '✅ PUBLIÉ & AUTORISÉ' : `📝 ${pub.status.toUpperCase()}`}
                          </span>
                          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" /> {pub.views_count || 0}
                          </span>
                        </div>
                        <p className="font-bold text-sm text-slate-900 truncate">{pub.title_fr}</p>
                        <p className="text-xs text-slate-500 line-clamp-1">{pub.summary_fr}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {!isLive ? (
                          <button
                            type="button"
                            onClick={() => handleAuthorizeExisting(pub.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-[11px] font-extrabold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#FCD116]" />
                            Autoriser & Publier
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUnpublish(pub.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            Masquer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEditPub(pub)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                          title="Modifier"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePub(pub.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#CE1126] cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: Broadcast / Targeted Notifications Studio */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSendCustomNotification}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3.5 shadow-sm"
          >
            <h4 className="font-display font-bold text-base text-[#0F1A17] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#007A5E]" />
              {lang === 'fr' ? 'Envoyer une Notification en Temps Réel' : 'Send Real-Time Notification'}
            </h4>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Destinataire</label>
              <select
                value={notifTarget}
                onChange={(e) => setNotifTarget(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
              >
                <option value="all">🌍 TOUS LES UTILISATEURS (Diffusion Globale)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    👤 {u.full_name} ({u.email || u.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Type d’alerte</label>
              <select
                value={notifType}
                onChange={(e) => setNotifType(e.target.value as NotificationItem['type'])}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
              >
                <option value="concours">🎓 Concours</option>
                <option value="opportunite">🚀 Opportunité</option>
                <option value="bourse">🌍 Bourse</option>
                <option value="actualite">📰 Actualité CM</option>
                <option value="publicite">📣 Publicité Officielle</option>
                <option value="system">⚙️ Annonce Système</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Titre (FR) *</label>
              <input
                type="text"
                value={notifTitleFr}
                onChange={(e) => setNotifTitleFr(e.target.value)}
                placeholder="Ex: 🎓 Ouverture du concours ENAM !"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Message (FR) *</label>
              <textarea
                rows={3}
                value={notifBodyFr}
                onChange={(e) => setNotifBodyFr(e.target.value)}
                placeholder="Texte affiché dans la cloche de notification de tous les membres..."
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Lien de redirection</label>
              <input
                type="text"
                value={notifLink}
                onChange={(e) => setNotifLink(e.target.value)}
                placeholder="/actualites ou /domain/carriere-metiers"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={sendingNotif}
              className="w-full py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {sendingNotif ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {lang === 'fr' ? 'Diffuser la Notification Maintenant' : 'Broadcast Notification Now'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-sm text-slate-900">
              {lang === 'fr' ? 'Historique des Notifications Envoyées' : 'Sent Notifications History'}
            </div>
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {notifs.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-[#005C46]">
                        {n.user_id ? '👤 Personnel' : '🌍 Tous'}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-400">{n.type}</span>
                    </div>
                    <p className="font-bold text-xs text-slate-900 mt-1">{n.title_fr}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{n.body_fr}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotif(n.id)}
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#CE1126] shrink-0 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
