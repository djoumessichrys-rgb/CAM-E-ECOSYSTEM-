import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Film,
  Heart,
  ImagePlus,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Send,
  Sparkles,
  Square,
  Trash2,
  Type,
  Video,
  X,
} from 'lucide-react';
import { getRoleMeta } from '../lib/supabase';
import {
  addUserPostComment,
  createUserPost,
  deleteUserPost,
  deleteUserPostComment,
  fetchUserPostComments,
  formatRelativeTime,
  getPostCategoryMeta,
  getStatusBgClass,
  incrementUserPostView,
  STATUS_BG_PRESETS,
  toggleUserPostLike,
  uploadPostImage,
  uploadPostVideo,
  USER_POST_CATEGORIES,
} from '../lib/socialHub';
import { UserAvatar } from './UserAvatar';
import type {
  Language,
  UserPostCategory,
  UserPostComment,
  UserPostItem,
  UserRole,
} from '../types';

const MAX_POST_VIDEO_SECONDS = 60;
const MAX_POST_VIDEO_BYTES = 35 * 1024 * 1024;

function formatSecs(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

// ============================================================================
// CREATE COMMUNITY POST MODAL (Permanent Text, Photo, or Video Post)
// ============================================================================

interface CreatePostModalProps {
  open: boolean;
  lang: Language;
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  userRole?: string | null;
  userCity?: string | null;
  onClose: () => void;
  onPublished: (post: UserPostItem) => void;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  open,
  lang,
  userId,
  userName,
  userAvatarUrl,
  userRole,
  userCity,
  onClose,
  onPublished,
}) => {
  const [mode, setMode] = useState<'text' | 'image' | 'video'>('text');
  const [category, setCategory] = useState<UserPostCategory>('general');
  const [content, setContent] = useState('');
  const [useGradientCard, setUseGradientCard] = useState(false);
  const [bgStyle, setBgStyle] = useState('emerald');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live Camera Recording State for Video Posts
  const [recordingLive, setRecordingLive] = useState(false);
  const [liveRecSeconds, setLiveRecSeconds] = useState(0);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<number | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const stopLiveCamera = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
    setRecordingLive(false);
    setLiveRecSeconds(0);
  };

  useEffect(() => {
    if (!open) {
      setError(null);
      stopLiveCamera();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopLiveCamera();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!open) return null;

  const clearMedia = () => {
    setSelectedFile(null);
    setVideoDurationSec(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const switchMode = (next: 'text' | 'image' | 'video') => {
    if (next === mode) return;
    stopLiveCamera();
    clearMedia();
    setError(null);
    setMode(next);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(
        lang === 'fr'
          ? 'Veuillez sélectionner une image (JPG, PNG, WebP, GIF).'
          : 'Please choose an image file (JPG, PNG, WebP, GIF).'
      );
      return;
    }
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|3gp|3gpp|ogv)$/i.test(file.name);
    if (!isVideo) {
      setError(
        lang === 'fr'
          ? 'Veuillez choisir une vidéo (MP4, WebM, MOV, 3GP).'
          : 'Please choose a video file (MP4, WebM, MOV, 3GP).'
      );
      return;
    }
    if (file.size > MAX_POST_VIDEO_BYTES) {
      setError(
        lang === 'fr'
          ? 'Vidéo trop lourde (max 35 Mo).'
          : 'Video is too large (max 35 MB).'
      );
      return;
    }
    setError(null);
    stopLiveCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setVideoDurationSec(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const startLiveRecording = async () => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(
        lang === 'fr'
          ? 'Caméra indisponible. Importez une vidéo depuis votre appareil.'
          : 'Camera unavailable. Please upload a video from your device.'
      );
      return;
    }
    try {
      clearMedia();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      mediaStreamRef.current = stream;
      setRecordingLive(true);
      setLiveRecSeconds(0);

      window.setTimeout(() => {
        if (liveVideoRef.current && mediaStreamRef.current) {
          liveVideoRef.current.srcObject = mediaStreamRef.current;
          liveVideoRef.current.play().catch(() => {});
        }
      }, 60);

      const candidates = [
        'video/mp4',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
      ];
      const chosenMime =
        typeof MediaRecorder !== 'undefined'
          ? candidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';

      recordedChunksRef.current = [];
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 1_400_000 })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const startedAt = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const finalMime = (chosenMime || recorder.mimeType || 'video/webm').split(';')[0];
        const ext = finalMime === 'video/mp4' ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
        }
        if (recTimerRef.current) {
          window.clearInterval(recTimerRef.current);
          recTimerRef.current = null;
        }
        setRecordingLive(false);
        setLiveRecSeconds(0);

        if (blob.size > 0) {
          const recFile = new File([blob], `post-live-${Date.now()}.${ext}`, {
            type: finalMime,
          });
          setSelectedFile(recFile);
          setVideoDurationSec(elapsed);
          setPreviewUrl(URL.createObjectURL(recFile));
        }
      };

      recorder.start(250);
      recTimerRef.current = window.setInterval(() => {
        setLiveRecSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_POST_VIDEO_SECONDS) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
          return next;
        });
      }, 1000);
    } catch {
      stopLiveCamera();
      setError(
        lang === 'fr'
          ? 'Accès caméra refusé. Autorisez la caméra ou importez une vidéo.'
          : 'Camera permission denied. Allow access or upload a video file.'
      );
    }
  };

  const stopLiveRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopLiveCamera();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'text' && !content.trim()) {
      setError(
        lang === 'fr'
          ? 'Écrivez un message pour publier votre post.'
          : 'Please write something for your post.'
      );
      return;
    }
    if (mode === 'image' && !selectedFile) {
      setError(
        lang === 'fr' ? 'Choisissez une photo pour votre post.' : 'Please select a photo.'
      );
      return;
    }
    if (mode === 'video' && !selectedFile) {
      setError(
        lang === 'fr' ? 'Importez ou filmez une vidéo.' : 'Please upload or record a video.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;
      let videoUrl: string | null = null;

      if (mode === 'image' && selectedFile) {
        const up = await uploadPostImage(userId, selectedFile);
        if (up.error || !up.url) {
          setError(up.error || 'Image upload failed');
          setSubmitting(false);
          return;
        }
        imageUrl = up.url;
      } else if (mode === 'video' && selectedFile) {
        const up = await uploadPostVideo(userId, selectedFile);
        if (up.error || !up.url) {
          setError(up.error || 'Video upload failed');
          setSubmitting(false);
          return;
        }
        videoUrl = up.url;
      }

      const res = await createUserPost({
        userId,
        userName,
        userAvatarUrl,
        userRole,
        userCity,
        category,
        content: content.trim(),
        mediaType: mode,
        imageUrl,
        videoUrl,
        mediaDurationSeconds: mode === 'video' ? videoDurationSec : null,
        bgStyle: mode === 'text' && useGradientCard ? bgStyle : 'plain',
      });

      if (res.error || !res.data) {
        setError(res.error || 'Could not publish post');
        setSubmitting(false);
        return;
      }

      setContent('');
      clearMedia();
      onPublished(res.data);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        stopLiveCamera();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#005C46] via-[#007A5E] to-[#0B3A2D] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FCD116]" />
              {lang === 'fr' ? 'Publier un Post Communauté' : 'Create a Community Post'}
            </h3>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              {lang === 'fr'
                ? 'Visible par tous les membres sur le Fil & votre Profil (permanent)'
                : 'Visible to all members in the Feed & on your Profile (permanent)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopLiveCamera();
              onClose();
            }}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Media Mode Tabs */}
        <div className="px-5 pt-4 shrink-0 space-y-3">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => switchMode('text')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'text'
                  ? 'bg-white text-[#007A5E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              {lang === 'fr' ? 'Texte' : 'Text'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('image')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'image'
                  ? 'bg-white text-[#007A5E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {lang === 'fr' ? 'Photo' : 'Photo'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('video')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'video'
                  ? 'bg-gradient-to-r from-[#007A5E] to-[#CE1126] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              {lang === 'fr' ? 'Vidéo' : 'Video'}
            </button>
          </div>

          {/* Category Picker */}
          <div className="flex flex-wrap gap-1.5">
            {USER_POST_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#007A5E] text-white border-[#007A5E] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {cat.emoji} {lang === 'fr' ? cat.labelFr : cat.labelEn}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {mode === 'text' ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-600">
                  {lang === 'fr' ? 'Votre message :' : 'Your message:'}
                </span>
                <button
                  type="button"
                  onClick={() => setUseGradientCard((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                    useGradientCard
                      ? 'bg-emerald-50 text-[#007A5E] border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  🎨 {lang === 'fr' ? 'Carte colorée' : 'Color card'}
                </button>
              </div>

              {useGradientCard ? (
                <>
                  <div
                    className={`rounded-2xl p-6 min-h-[175px] flex flex-col items-center justify-center text-center shadow-inner ${getStatusBgClass(
                      bgStyle
                    )}`}
                  >
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value.slice(0, 350))}
                      rows={4}
                      placeholder={
                        lang === 'fr'
                          ? 'Partagez une annonce, un produit à vendre, un service ou une idée avec toute la communauté ! 🇨🇲'
                          : 'Share an announcement, item for sale, service, or idea with the community! 🇨🇲'
                      }
                      className="w-full bg-transparent text-white placeholder:text-white/70 text-center font-display font-bold text-lg leading-snug outline-none resize-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_BG_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBgStyle(preset.id)}
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                          bgStyle === preset.id
                            ? 'border-slate-900 scale-110 shadow-md'
                            : 'border-white shadow-xs hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.previewHex }}
                        title={lang === 'fr' ? preset.labelFr : preset.labelEn}
                      >
                        {bgStyle === preset.id && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value.slice(0, 1200))}
                  rows={5}
                  placeholder={
                    lang === 'fr'
                      ? 'Ex : Je vends un ordinateur HP EliteBook à Yaoundé (185 000 FCFA), ou je propose mes services de cours de maths à Douala...'
                      : 'e.g. Selling an HP laptop in Yaoundé (185,000 FCFA), or offering tutoring services in Douala...'
                  }
                  className="w-full p-3.5 rounded-2xl border border-slate-200 focus:border-[#007A5E] text-sm text-slate-900 outline-none resize-none"
                />
              )}
            </>
          ) : mode === 'image' ? (
            <>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImagePick}
                className="hidden"
              />
              {previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">
                  <img
                    src={previewUrl}
                    alt="Aperçu"
                    className="w-full max-h-[250px] object-contain mx-auto"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-black/75 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Changer' : 'Change'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full min-h-[165px] rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 flex flex-col items-center justify-center gap-2 p-5 text-center cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#007A5E] text-[#FCD116] flex items-center justify-center shadow-sm">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-sm text-slate-800">
                    {lang === 'fr' ? 'Choisir une photo' : 'Choose a photo'}
                  </div>
                  <div className="text-[11px] text-slate-500">JPG, PNG, WebP, GIF</div>
                </button>
              )}

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value.slice(0, 1000))}
                rows={3}
                placeholder={
                  lang === 'fr'
                    ? 'Décrivez votre photo (prix, ville, détails, contact)...'
                    : 'Describe your photo (price, city, details)...'
                }
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none resize-none"
              />
            </>
          ) : (
            <>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/3gpp,video/ogg,video/*"
                onChange={handleVideoPick}
                className="hidden"
              />

              {recordingLive ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-[#CE1126]">
                  <video
                    ref={liveVideoRef}
                    muted
                    playsInline
                    autoPlay
                    className="w-full max-h-[240px] object-cover mx-auto"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#CE1126] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    REC {formatSecs(liveRecSeconds)} / 1:00
                  </div>
                  <div className="p-3 bg-slate-950/90 flex justify-center">
                    <button
                      type="button"
                      onClick={stopLiveRecording}
                      className="px-5 py-2 rounded-full bg-[#CE1126] hover:bg-[#A50D1E] text-white font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      {lang === 'fr' ? 'Arrêter & Prévisualiser' : 'Stop & Preview'}
                    </button>
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    onLoadedMetadata={(ev) => {
                      const d = ev.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) setVideoDurationSec(Math.round(d));
                    }}
                    className="w-full max-h-[240px] object-contain mx-auto"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 text-[#FCD116] text-[11px] font-extrabold inline-flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    {videoDurationSec ? formatSecs(videoDurationSec) : 'Vidéo'}
                  </div>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-black/75 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Changer' : 'Change'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="w-full min-h-[130px] rounded-2xl border-2 border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60 hover:from-emerald-50 flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#007A5E] to-[#CE1126] text-[#FCD116] flex items-center justify-center shadow-sm">
                      <Film className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {lang === 'fr' ? 'Importer une vidéo' : 'Upload a video'}
                    </div>
                    <div className="text-[11px] text-slate-500">MP4, WebM, MOV, 3GP • Max 35 Mo</div>
                  </button>
                  <button
                    type="button"
                    onClick={startLiveRecording}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#CE1126] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    {lang === 'fr' ? 'Filmer une vidéo en direct' : 'Record live video'}
                  </button>
                </div>
              )}

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value.slice(0, 1000))}
                rows={3}
                placeholder={
                  lang === 'fr'
                    ? 'Ajoutez une description à votre vidéo...'
                    : 'Add a description for your video...'
                }
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-[#007A5E] text-sm outline-none resize-none"
              />
            </>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                stopLiveCamera();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || recordingLive}
              className="px-5 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#FCD116]" />
              )}
              {submitting
                ? lang === 'fr'
                  ? 'Publication...'
                  : 'Publishing...'
                : lang === 'fr'
                ? 'Publier le post'
                : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// COMMUNITY USER POST CARD (Likes, Comments, Views, Profile & Direct Message)
// ============================================================================

interface UserPostCardProps {
  post: UserPostItem;
  lang: Language;
  currentUserId?: string | null;
  currentUserName?: string | null;
  currentUserAvatar?: string | null;
  isOwner?: boolean;
  isLiked: boolean;
  authorOnline?: boolean;
  authorHasStatus?: boolean;
  authorHasUnviewedStatus?: boolean;
  onLikeToggled: (postId: string, liked: boolean, likesCount: number) => void;
  onDeleted: (postId: string) => void;
  onCommentCountChanged?: (postId: string, delta: number) => void;
  onViewIncremented?: (postId: string, viewsCount: number) => void;
  onOpenAuthorProfile?: (userId: string) => void;
  onOpenAuthorStatus?: (userId: string) => void;
  onMessageAuthor?: (userId: string) => void;
  onRequireAuth: () => void;
}

export const UserPostCard: React.FC<UserPostCardProps> = ({
  post,
  lang,
  currentUserId,
  currentUserName,
  currentUserAvatar,
  isOwner = false,
  isLiked,
  authorOnline = false,
  authorHasStatus = false,
  authorHasUnviewedStatus = false,
  onLikeToggled,
  onDeleted,
  onCommentCountChanged,
  onViewIncremented,
  onOpenAuthorProfile,
  onOpenAuthorStatus,
  onMessageAuthor,
  onRequireAuth,
}) => {
  const [liking, setLiking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<UserPostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [zoomImage, setZoomImage] = useState(false);
  const viewedOnceRef = useRef(false);

  const catMeta = getPostCategoryMeta(post.category);
  const roleMeta = getRoleMeta(post.user_role as UserRole);
  const canDelete = Boolean(currentUserId && (currentUserId === post.user_id || isOwner));
  const isGradientTextPost =
    post.media_type === 'text' && post.bg_style && post.bg_style !== 'plain';

  const registerView = () => {
    if (viewedOnceRef.current) return;
    viewedOnceRef.current = true;
    incrementUserPostView(post.id).then((cnt) => {
      if (typeof cnt === 'number' && onViewIncremented) {
        onViewIncremented(post.id, cnt);
      }
    });
  };

  const handleToggleLike = async () => {
    if (!currentUserId) {
      onRequireAuth();
      return;
    }
    if (liking) return;
    registerView();
    setLiking(true);
    const optimisticLiked = !isLiked;
    const optimisticCount = Math.max(0, post.likes_count + (optimisticLiked ? 1 : -1));
    onLikeToggled(post.id, optimisticLiked, optimisticCount);

    const res = await toggleUserPostLike(post.id);
    if (res) {
      onLikeToggled(post.id, res.liked, res.likesCount);
    } else {
      // Revert if failed
      onLikeToggled(post.id, isLiked, post.likes_count);
    }
    setLiking(false);
  };

  const handleToggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next) {
      registerView();
      setCommentsLoading(true);
      const rows = await fetchUserPostComments(post.id);
      setComments(rows);
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireAuth();
      return;
    }
    const clean = commentDraft.trim();
    if (!clean || sendingComment) return;
    setSendingComment(true);
    const res = await addUserPostComment({
      postId: post.id,
      userId: currentUserId,
      userName: currentUserName || 'Membre',
      userAvatarUrl: currentUserAvatar,
      content: clean,
    });
    if (res.data) {
      setComments((prev) => [...prev, res.data!]);
      setCommentDraft('');
      onCommentCountChanged?.(post.id, 1);
    }
    setSendingComment(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    const res = await deleteUserPostComment(commentId);
    if (!res.error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onCommentCountChanged?.(post.id, -1);
    }
  };

  const handleDeletePost = async () => {
    if (deleting) return;
    setDeleting(true);
    const res = await deleteUserPost(post.id);
    if (!res.error) {
      onDeleted(post.id);
    }
    setDeleting(false);
  };

  return (
    <>
      <article className="bg-white rounded-3xl border border-emerald-900/10 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
        {/* Post Header */}
        <div className="p-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (authorHasStatus && onOpenAuthorStatus) {
                  onOpenAuthorStatus(post.user_id);
                } else if (onOpenAuthorProfile) {
                  onOpenAuthorProfile(post.user_id);
                }
              }}
              className="shrink-0 cursor-pointer"
              title={
                authorHasStatus
                  ? lang === 'fr'
                    ? 'Voir son statut actif (24h)'
                    : 'View active 24h status'
                  : lang === 'fr'
                  ? 'Voir le profil'
                  : 'View profile'
              }
            >
              <UserAvatar
                src={post.user_avatar_url}
                name={post.user_name}
                size="md"
                online={authorOnline}
                statusRing={
                  authorHasStatus ? (authorHasUnviewedStatus ? 'unviewed' : 'viewed') : 'none'
                }
              />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAuthorProfile?.(post.user_id)}
                  className="font-display font-bold text-sm text-slate-900 hover:text-[#007A5E] truncate cursor-pointer text-left"
                >
                  {post.user_name}
                </button>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200/80">
                  {roleMeta.emoji} {lang === 'fr' ? roleMeta.label_fr : roleMeta.label_en}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 text-[#007A5E]" />
                  {post.user_city || 'Cameroun'}
                </span>
                <span>•</span>
                <span>{formatRelativeTime(post.created_at, lang)}</span>
                {authorHasStatus && onOpenAuthorStatus && (
                  <button
                    type="button"
                    onClick={() => onOpenAuthorStatus(post.user_id)}
                    className="text-[10px] font-extrabold text-[#007A5E] bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full hover:bg-emerald-100 cursor-pointer"
                  >
                    ● {lang === 'fr' ? 'Statut actif' : 'Live status'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${catMeta.badgeClass}`}
            >
              {catMeta.emoji} {lang === 'fr' ? catMeta.labelFr : catMeta.labelEn}
            </span>
            {canDelete && (
              <button
                type="button"
                onClick={handleDeletePost}
                disabled={deleting}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#CE1126] hover:bg-rose-50 transition-colors cursor-pointer"
                title={lang === 'fr' ? 'Supprimer ce post' : 'Delete post'}
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Post Body */}
        <div className="px-4 pb-3 space-y-3">
          {isGradientTextPost ? (
            <div
              onClick={registerView}
              className={`rounded-2xl p-6 sm:p-8 min-h-[175px] flex items-center justify-center text-center shadow-inner ${getStatusBgClass(
                post.bg_style
              )}`}
            >
              <p className="font-display font-bold text-lg sm:text-xl text-white leading-relaxed whitespace-pre-wrap break-words max-w-xl">
                {post.content}
              </p>
            </div>
          ) : (
            post.content && (
              <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words">
                {post.content}
              </p>
            )
          )}

          {post.media_type === 'image' && post.image_url && (
            <div
              className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 cursor-zoom-in group"
              onClick={() => {
                registerView();
                setZoomImage(true);
              }}
            >
              <img
                src={post.image_url}
                alt={post.content || post.user_name}
                loading="lazy"
                className="w-full max-h-[420px] object-contain mx-auto"
              />
              <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-bold inline-flex items-center gap-1 opacity-85 group-hover:opacity-100">
                <Maximize2 className="w-3 h-3" />
                {lang === 'fr' ? 'Agrandir' : 'Zoom'}
              </span>
            </div>
          )}

          {post.media_type === 'video' && (post.video_url || post.image_url) && (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">
              <video
                src={post.video_url || post.image_url || undefined}
                controls
                playsInline
                preload="metadata"
                onPlay={registerView}
                className="w-full max-h-[440px] object-contain mx-auto"
              />
              {post.media_duration_seconds ? (
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/75 text-[#FCD116] text-[10px] font-extrabold inline-flex items-center gap-1 pointer-events-none">
                  <Film className="w-3 h-3" />
                  {formatSecs(post.media_duration_seconds)}
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Interactive Footer Bar */}
        <div className="px-4 py-2.5 bg-emerald-50/40 border-t border-emerald-900/8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleToggleLike}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isLiked
                  ? 'bg-rose-50 text-[#CE1126] border border-rose-200'
                  : 'bg-white text-slate-700 hover:bg-rose-50/70 border border-slate-200'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current text-[#CE1126]' : ''}`} />
              <span>{post.likes_count}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleComments}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                showComments
                  ? 'bg-[#007A5E] text-white border border-[#007A5E]'
                  : 'bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{post.comments_count}</span>
              <span className="hidden sm:inline">
                {lang === 'fr' ? 'Commentaires' : 'Comments'}
              </span>
            </button>

            <span className="px-2.5 py-1.5 rounded-xl bg-white/80 border border-slate-200/80 text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#007A5E]" />
              {post.views_count}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {currentUserId !== post.user_id && onMessageAuthor && (
              <button
                type="button"
                onClick={() => {
                  registerView();
                  onMessageAuthor(post.user_id);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#FCD116]" />
                <span>{lang === 'fr' ? 'Contacter' : 'Message'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Comments Section */}
        {showComments && (
          <div className="px-4 py-3 bg-slate-50/90 border-t border-slate-200/80 space-y-3">
            {commentsLoading ? (
              <div className="flex items-center justify-center py-3 text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-1">
                {lang === 'fr'
                  ? 'Aucun commentaire pour le moment. Soyez le premier à réagir !'
                  : 'No comments yet. Be the first to reply!'}
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {comments.map((c) => {
                  const canDelComment = Boolean(
                    currentUserId && (currentUserId === c.user_id || isOwner)
                  );
                  return (
                    <div
                      key={c.id}
                      className="flex items-start gap-2 bg-white p-2.5 rounded-2xl border border-slate-200/80"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenAuthorProfile?.(c.user_id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <UserAvatar src={c.user_avatar_url} name={c.user_name} size="xs" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenAuthorProfile?.(c.user_id)}
                            className="font-bold text-[11px] text-slate-900 hover:text-[#007A5E] truncate cursor-pointer"
                          >
                            {c.user_name}
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-slate-400">
                              {formatRelativeTime(c.created_at, lang)}
                            </span>
                            {canDelComment && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(c.id)}
                                className="text-slate-400 hover:text-[#CE1126] cursor-pointer"
                                title={lang === 'fr' ? 'Supprimer' : 'Delete'}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 mt-0.5 break-words whitespace-pre-wrap">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex items-center gap-2">
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value.slice(0, 400))}
                placeholder={
                  currentUserId
                    ? lang === 'fr'
                      ? 'Écrire un commentaire...'
                      : 'Write a comment...'
                    : lang === 'fr'
                    ? 'Connectez-vous pour commenter...'
                    : 'Sign in to comment...'
                }
                className="flex-1 px-3.5 py-2 rounded-full bg-white border border-slate-200 focus:border-[#007A5E] text-xs outline-none"
              />
              <button
                type="submit"
                disabled={sendingComment || !commentDraft.trim()}
                className="px-3.5 py-2 rounded-full bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {sendingComment ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-[#FCD116]" />
                )}
              </button>
            </form>
          </div>
        )}
      </article>

      {/* Fullscreen Image Lightbox */}
      {zoomImage && post.image_url && (
        <div
          className="fixed inset-0 z-[130] bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomImage(false)}
        >
          <div
            className="w-full max-w-3xl flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar src={post.user_avatar_url} name={post.user_name} size="sm" />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">{post.user_name}</div>
                <div className="text-[11px] text-emerald-300">
                  {formatRelativeTime(post.created_at, lang)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setZoomImage(false)}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={post.image_url}
            alt={post.content || post.user_name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          {post.content && (
            <p className="mt-3 text-sm text-white/90 text-center max-w-2xl px-4">
              {post.content}
            </p>
          )}
        </div>
      )}
    </>
  );
};
