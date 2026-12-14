import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Film,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Type,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  createUserPost,
  createUserStatus,
  deleteUserStatus,
  fetchStatusViewers,
  formatRelativeTime,
  getStatusBgClass,
  isUserOnline,
  recordStatusView,
  STATUS_BG_PRESETS,
  uploadStatusImage,
  uploadStatusVideo,
} from '../lib/socialHub';
import { UserAvatar } from './UserAvatar';
import { PageExitArrow } from './PageExitArrow';
import type {
  GroupedUserStatus,
  Language,
  UserStatusItem,
  UserStatusView,
} from '../types';

interface StatusStripProps {
  lang: Language;
  currentUserId?: string | null;
  currentUserName?: string | null;
  currentUserAvatar?: string | null;
  groups: GroupedUserStatus[];
  onlineUserIds: Set<string>;
  memberLastSeenMap: Record<string, string | undefined>;
  onOpenCreate: () => void;
  onOpenViewer: (groupIndex: number) => void;
  onRequireAuth: () => void;
  onExit?: () => void;
  onOpenFeed?: () => void;
}

export const StatusStrip: React.FC<StatusStripProps> = ({
  lang,
  currentUserId,
  currentUserName,
  currentUserAvatar,
  groups,
  onlineUserIds,
  memberLastSeenMap,
  onOpenCreate,
  onOpenViewer,
  onRequireAuth,
  onExit,
  onOpenFeed,
}) => {
  const myGroupIndex = currentUserId
    ? groups.findIndex((g) => g.userId === currentUserId)
    : -1;
  const myGroup = myGroupIndex >= 0 ? groups[myGroupIndex] : null;
  const otherGroups = groups
    .map((group, idx) => ({ group, idx }))
    .filter(({ group }) => group.userId !== currentUserId);

  return (
    <div className="bg-white border-b border-slate-200 px-2.5 sm:px-4 py-2 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Page Exit Arrow at the top-left edge */}
          {onExit && <PageExitArrow compact onExit={onExit} />}

          {/* My Status Tile */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!currentUserId) {
                  onRequireAuth();
                  return;
                }
                if (myGroup) {
                  onOpenViewer(myGroupIndex);
                } else {
                  onOpenCreate();
                }
              }}
              className="group flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-full bg-emerald-50/80 hover:bg-emerald-100 border border-emerald-200/80 transition-colors cursor-pointer"
              title={
                myGroup
                  ? lang === 'fr'
                    ? 'Voir mon statut'
                    : 'View my status'
                  : lang === 'fr'
                  ? 'Publier un statut (24h)'
                  : 'Post a 24h status'
              }
            >
              <span className="relative inline-flex">
                <UserAvatar
                  src={currentUserAvatar}
                  name={currentUserName || (lang === 'fr' ? 'Moi' : 'Me')}
                  size="sm"
                  statusRing={myGroup ? 'unviewed' : 'none'}
                />
                {!myGroup ? (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#007A5E] text-white border-2 border-white flex items-center justify-center">
                    <Plus className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : myGroup.statuses.some((s) => s.media_type === 'video') ? (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#CE1126] text-white border-[1.5px] border-white flex items-center justify-center shadow-xs">
                    <Video className="w-2.5 h-2.5" />
                  </span>
                ) : null}
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[11px] font-extrabold text-slate-900">
                  {lang === 'fr' ? 'Mon statut' : 'My Status'}
                </span>
                <span className="block text-[10px] text-[#007A5E] font-semibold">
                  {myGroup
                    ? `${myGroup.statuses.length} ${lang === 'fr' ? 'actif(s)' : 'active'}`
                    : lang === 'fr'
                    ? 'Ajouter (24h)'
                    : 'Add (24h)'}
                </span>
              </span>
            </button>

            {myGroup && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="w-7 h-7 rounded-full bg-[#007A5E] hover:bg-[#005C46] text-white flex items-center justify-center shadow-xs cursor-pointer"
                title={lang === 'fr' ? 'Publier un autre statut' : 'Post another status'}
                aria-label={lang === 'fr' ? 'Publier un statut' : 'Post status'}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            )}
          </div>

          {/* Divider dot if other statuses exist */}
          {otherGroups.length > 0 && (
            <span className="hidden sm:inline-block w-px h-6 bg-slate-200" />
          )}

          {/* Other Users' Active 24h Statuses — Wrapped cleanly (zero horizontal scroll) */}
          {otherGroups.map(({ group, idx }) => {
            const firstName = group.userName.split(' ')[0] || group.userName;
            const online = isUserOnline(
              group.userId,
              memberLastSeenMap[group.userId],
              onlineUserIds
            );
            const hasVideo = group.statuses.some((s) => s.media_type === 'video');
            return (
              <button
                key={group.userId}
                type="button"
                onClick={() => onOpenViewer(idx)}
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition-colors cursor-pointer"
                title={`${group.userName} • ${group.statuses.length} ${
                  lang === 'fr' ? 'statut(s)' : 'status(es)'
                }`}
              >
                <span className="relative inline-flex">
                  <UserAvatar
                    src={group.userAvatarUrl}
                    name={group.userName}
                    size="sm"
                    online={online}
                    statusRing={group.hasUnviewed ? 'unviewed' : 'viewed'}
                  />
                  {hasVideo && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#CE1126] text-white border border-white flex items-center justify-center">
                      <Video className="w-2.5 h-2.5" />
                    </span>
                  )}
                </span>
                <span className="text-left leading-tight max-w-[92px]">
                  <span className="block text-[11px] font-bold text-slate-900 truncate">
                    {firstName}
                  </span>
                  <span className="block text-[9.5px] text-slate-500 truncate">
                    {formatRelativeTime(group.latestAt, lang)}
                  </span>
                </span>
                {group.statuses.length > 1 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#00A884]/15 text-[#005C46] text-[9.5px] font-extrabold">
                    {group.statuses.length}
                  </span>
                )}
              </button>
            );
          })}

          {otherGroups.length === 0 && !myGroup && (
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#007A5E]" />
              {lang === 'fr'
                ? 'Partagez un statut texte, photo ou vidéo visible 24h comme WhatsApp !'
                : 'Share a 24h text, photo, or video status like WhatsApp!'}
            </span>
          )}
        </div>

        {/* Always-Visible Quick Community Posts & Post Status Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenFeed && (
            <button
              type="button"
              onClick={onOpenFeed}
              className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>{lang === 'fr' ? 'Fil Posts' : 'Posts Feed'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!currentUserId) {
                onRequireAuth();
                return;
              }
              onOpenCreate();
            }}
            className="px-3 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#FCD116]" />
            <span>{lang === 'fr' ? 'Publier un statut' : 'Post Status'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CREATE STATUS MODAL (Text Gradients, Photo, OR Video Upload / Live Recording)
// ============================================================================

const MAX_VIDEO_STATUS_SECONDS = 60;
const MAX_VIDEO_STATUS_BYTES = 35 * 1024 * 1024;

function formatVideoSecs(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

interface CreateStatusModalProps {
  open: boolean;
  lang: Language;
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  userRole?: string | null;
  userCity?: string | null;
  onClose: () => void;
  onPublished: (status: UserStatusItem) => void;
}

export const CreateStatusModal: React.FC<CreateStatusModalProps> = ({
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
  const [caption, setCaption] = useState('');
  const [bgStyle, setBgStyle] = useState('emerald');
  const [alsoShareAsPost, setAlsoShareAsPost] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live Camera Video Recording State
  const [recordingLive, setRecordingLive] = useState(false);
  const [liveRecSeconds, setLiveRecSeconds] = useState(0);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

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

  const clearMediaSelection = () => {
    setSelectedFile(null);
    setVideoDurationSec(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleSwitchMode = (next: 'text' | 'image' | 'video') => {
    if (next === mode) return;
    stopLiveCamera();
    clearMediaSelection();
    setError(null);
    setMode(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(
        lang === 'fr'
          ? 'Veuillez sélectionner un fichier image (JPG, PNG, WebP).'
          : 'Please choose an image file (JPG, PNG, WebP).'
      );
      return;
    }
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|3gp|3gpp|ogv)$/i.test(file.name);
    if (!isVideo) {
      setError(
        lang === 'fr'
          ? 'Veuillez sélectionner une vidéo (MP4, WebM, MOV, 3GP).'
          : 'Please choose a video file (MP4, WebM, MOV, 3GP).'
      );
      return;
    }
    if (file.size > MAX_VIDEO_STATUS_BYTES) {
      setError(
        lang === 'fr'
          ? 'Vidéo trop lourde (max 35 Mo). Essayez un clip plus court.'
          : 'Video is too large (max 35 MB). Please choose a shorter clip.'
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

  const startLiveVideoRecording = async () => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(
        lang === 'fr'
          ? 'Caméra non disponible sur cet appareil. Choisissez une vidéo depuis votre galerie.'
          : 'Camera is unavailable on this device. Please select a video from your gallery.'
      );
      return;
    }
    try {
      clearMediaSelection();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      mediaStreamRef.current = stream;
      setRecordingLive(true);
      setLiveRecSeconds(0);

      // Attach viewfinder on next tick once <video> mounts
      window.setTimeout(() => {
        if (liveVideoRef.current && mediaStreamRef.current) {
          liveVideoRef.current.srcObject = mediaStreamRef.current;
          liveVideoRef.current.play().catch(() => {});
        }
      }, 60);

      const candidateMimes = [
        'video/mp4',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
      ];
      const chosenMime =
        typeof MediaRecorder !== 'undefined'
          ? candidateMimes.find((m) => MediaRecorder.isTypeSupported(m)) || ''
          : '';

      recordedChunksRef.current = [];
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 1_400_000 })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const startedAt = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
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
          const recordedFile = new File([blob], `status-live-${Date.now()}.${ext}`, {
            type: finalMime,
          });
          setSelectedFile(recordedFile);
          setVideoDurationSec(elapsed);
          setPreviewUrl(URL.createObjectURL(recordedFile));
        }
      };

      recorder.start(250);
      recTimerRef.current = window.setInterval(() => {
        setLiveRecSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_VIDEO_STATUS_SECONDS) {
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
          ? 'Accès caméra/micro refusé. Autorisez la caméra ou importez une vidéo.'
          : 'Camera/microphone permission denied. Allow access or upload a video file.'
      );
    }
  };

  const handleFinishLiveRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopLiveCamera();
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'text' && !caption.trim()) {
      setError(
        lang === 'fr'
          ? 'Écrivez un texte pour votre statut.'
          : 'Please write a message for your status.'
      );
      return;
    }
    if (mode === 'image' && !selectedFile) {
      setError(
        lang === 'fr'
          ? 'Choisissez une photo à partager dans votre statut.'
          : 'Please select a photo for your status.'
      );
      return;
    }
    if (mode === 'video' && !selectedFile) {
      setError(
        lang === 'fr'
          ? 'Importez ou filmez une vidéo pour votre statut.'
          : 'Please upload or record a video for your status.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;
      let videoUrl: string | null = null;

      if (mode === 'image' && selectedFile) {
        const up = await uploadStatusImage(userId, selectedFile);
        if (up.error || !up.url) {
          setError(up.error || 'Upload error');
          setSubmitting(false);
          return;
        }
        imageUrl = up.url;
      } else if (mode === 'video' && selectedFile) {
        const up = await uploadStatusVideo(userId, selectedFile);
        if (up.error || !up.url) {
          setError(up.error || 'Video upload error');
          setSubmitting(false);
          return;
        }
        videoUrl = up.url;
      }

      const res = await createUserStatus({
        userId,
        userName,
        userAvatarUrl,
        mediaType: mode,
        caption: caption.trim(),
        imageUrl,
        videoUrl,
        mediaDurationSeconds: mode === 'video' ? videoDurationSec : null,
        bgStyle,
      });

      if (res.error || !res.data) {
        setError(res.error || 'Could not publish status');
        setSubmitting(false);
        return;
      }

      if (alsoShareAsPost) {
        await createUserPost({
          userId,
          userName,
          userAvatarUrl,
          userRole: userRole || 'client',
          userCity: userCity || 'Yaoundé',
          category: 'general',
          content: caption.trim(),
          mediaType: mode,
          imageUrl,
          videoUrl,
          mediaDurationSeconds: mode === 'video' ? videoDurationSec : null,
          bgStyle: mode === 'text' ? bgStyle : 'plain',
        });
      }

      setCaption('');
      setAlsoShareAsPost(false);
      clearMediaSelection();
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
        className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#005C46] via-[#007A5E] to-[#0B3A2D] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FCD116]" />
              {lang === 'fr' ? 'Publier un statut' : 'Post a Status'}
            </h3>
            <p className="text-[11px] text-emerald-100 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              {lang === 'fr'
                ? 'Texte, Photo ou Vidéo • Visible 24h par tous'
                : 'Text, Photo or Video • Visible for 24 hours'}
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

        {/* Mode Toggle: Text vs Photo vs Video */}
        <div className="px-5 pt-4 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleSwitchMode('text')}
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
              onClick={() => handleSwitchMode('image')}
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
              onClick={() => handleSwitchMode('video')}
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
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4 overflow-y-auto">
          {mode === 'text' ? (
            <>
              {/* Live WhatsApp-Style Gradient Preview */}
              <div
                className={`rounded-2xl p-6 min-h-[190px] flex flex-col items-center justify-center text-center shadow-inner ${getStatusBgClass(
                  bgStyle
                )}`}
              >
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value.slice(0, 300))}
                  rows={4}
                  placeholder={
                    lang === 'fr'
                      ? 'Écrivez votre statut ici... (Ex : Disponible aujourd’hui à Yaoundé ! 🇨🇲)'
                      : 'Type your status here... (e.g. Available today in Yaoundé! 🇨🇲)'
                  }
                  className="w-full bg-transparent text-white placeholder:text-white/65 text-center font-display font-bold text-lg leading-snug outline-none resize-none"
                />
                <span className="mt-2 text-[10px] font-bold text-white/70">
                  {caption.length} / 300
                </span>
              </div>

              {/* Background Color Picker */}
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-2">
                  {lang === 'fr' ? 'Couleur du fond :' : 'Background style:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_BG_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setBgStyle(preset.id)}
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                        bgStyle === preset.id
                          ? 'border-slate-900 scale-110 shadow-md'
                          : 'border-white shadow-xs hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.previewHex }}
                      title={lang === 'fr' ? preset.labelFr : preset.labelEn}
                    >
                      {bgStyle === preset.id && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : mode === 'image' ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">
                  <img
                    src={previewUrl}
                    alt="Aperçu statut"
                    className="w-full max-h-[260px] object-contain mx-auto"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-black/70 hover:bg-black/85 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Changer' : 'Change'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[190px] rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 flex flex-col items-center justify-center gap-2 p-6 text-center cursor-pointer transition-colors"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#007A5E] text-[#FCD116] flex items-center justify-center shadow-sm">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-sm text-slate-800">
                    {lang === 'fr' ? 'Choisir une photo' : 'Choose a photo'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'fr'
                      ? 'JPG, PNG, WebP ou GIF • Optimisé automatiquement'
                      : 'JPG, PNG, WebP or GIF • Automatically optimized'}
                  </div>
                </button>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'fr' ? 'Légende (optionnelle) :' : 'Caption (optional):'}
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value.slice(0, 200))}
                  placeholder={
                    lang === 'fr'
                      ? 'Ajoutez une légende à votre photo...'
                      : 'Add a caption to your photo...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
            </>
          ) : (
            <>
              {/* VIDEO STATUS TAB: File Upload OR Live Camera Video Recording */}
              <input
                ref={videoFileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/3gpp,video/ogg,video/*"
                onChange={handleVideoFileChange}
                className="hidden"
              />

              {recordingLive ? (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-[#CE1126] shadow-lg">
                  <video
                    ref={liveVideoRef}
                    muted
                    playsInline
                    autoPlay
                    className="w-full max-h-[260px] object-cover mx-auto"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#CE1126] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    REC {formatVideoSecs(liveRecSeconds)} / 1:00
                  </div>
                  <div className="p-3 bg-slate-950/90 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={handleFinishLiveRecording}
                      className="px-5 py-2 rounded-full bg-[#CE1126] hover:bg-[#A50D1E] text-white font-extrabold text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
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
                      const dur = ev.currentTarget.duration;
                      if (Number.isFinite(dur) && dur > 0) {
                        setVideoDurationSec(Math.round(dur));
                      }
                    }}
                    className="w-full max-h-[260px] object-contain mx-auto"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 text-[#FCD116] text-[11px] font-extrabold inline-flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    {videoDurationSec ? formatVideoSecs(videoDurationSec) : 'Vidéo'}
                  </div>
                  <button
                    type="button"
                    onClick={() => videoFileInputRef.current?.click()}
                    className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black text-white text-[11px] font-bold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Changer' : 'Change'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => videoFileInputRef.current?.click()}
                    className="w-full min-h-[148px] rounded-2xl border-2 border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60 hover:from-emerald-50 hover:to-amber-50 flex flex-col items-center justify-center gap-2 p-5 text-center cursor-pointer transition-colors"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007A5E] to-[#CE1126] text-[#FCD116] flex items-center justify-center shadow-md">
                      <Film className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {lang === 'fr' ? 'Importer une vidéo depuis l’appareil' : 'Upload a video from device'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'fr'
                        ? 'MP4, WebM, MOV ou 3GP • Jusqu’à 35 Mo (recommandé ≤ 60s)'
                        : 'MP4, WebM, MOV or 3GP • Up to 35 MB (recommended ≤ 60s)'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={startLiveVideoRecording}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#CE1126] font-extrabold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    {lang === 'fr' ? 'Filmer un statut vidéo en direct' : 'Record a live video status'}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'fr' ? 'Légende vidéo (optionnelle) :' : 'Video caption (optional):'}
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value.slice(0, 200))}
                  placeholder={
                    lang === 'fr'
                      ? 'Ajoutez une légende à votre vidéo...'
                      : 'Add a caption to your video...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
            </>
          )}

          {/* Optional Cross-Post as Permanent Community Post */}
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alsoShareAsPost}
              onChange={(e) => setAlsoShareAsPost(e.target.checked)}
              className="w-4 h-4 accent-[#007A5E] rounded cursor-pointer"
            />
            <span className="text-[11px] font-semibold text-emerald-950 leading-snug">
              {lang === 'fr'
                ? 'Publier aussi en Post permanent dans le Fil Communauté (visible après 24h)'
                : 'Also share as a permanent Community Post (stays visible after 24h)'}
            </span>
          </label>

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
                ? mode === 'video'
                  ? lang === 'fr'
                    ? 'Envoi vidéo...'
                    : 'Uploading video...'
                  : lang === 'fr'
                  ? 'Publication...'
                  : 'Publishing...'
                : lang === 'fr'
                ? 'Publier (24h)'
                : 'Publish (24h)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// IMMERSIVE WHATSAPP-STYLE STATUS VIEWER MODAL
// ============================================================================

interface StatusViewerModalProps {
  groups: GroupedUserStatus[];
  initialGroupIndex: number | null;
  lang: Language;
  currentUserId?: string | null;
  onlineUserIds: Set<string>;
  memberLastSeenMap: Record<string, string | undefined>;
  onClose: () => void;
  onViewed: (statusId: string, newCount: number | null) => void;
  onDeleted: (statusId: string) => void;
  onOpenCreate: () => void;
  onOpenProfile?: (userId: string) => void;
  onReplyToStatus: (status: UserStatusItem, replyText: string) => Promise<boolean>;
}

const STATUS_DURATION_MS = 6500;

export const StatusViewerModal: React.FC<StatusViewerModalProps> = ({
  groups,
  initialGroupIndex,
  lang,
  currentUserId,
  onlineUserIds,
  memberLastSeenMap,
  onClose,
  onViewed,
  onDeleted,
  onOpenCreate,
  onOpenProfile,
  onReplyToStatus,
}) => {
  const [groupIdx, setGroupIdx] = useState<number>(initialGroupIndex ?? 0);
  const [statusIdx, setStatusIdx] = useState<number>(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [videoBuffering, setVideoBuffering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);
  const [replySentFlash, setReplySentFlash] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState<UserStatusView[]>([]);
  const [viewersLoading, setViewersLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (initialGroupIndex !== null) {
      setGroupIdx(initialGroupIndex);
      setStatusIdx(0);
      setProgress(0);
      setPaused(false);
      setMuted(false);
      setVideoBuffering(false);
      setShowViewers(false);
      setReplyText('');
      setReplySentFlash(false);
    }
  }, [initialGroupIndex]);

  const currentGroup =
    initialGroupIndex !== null && groups[groupIdx] ? groups[groupIdx] : null;
  const currentStatus = currentGroup?.statuses[statusIdx] || null;
  const isMine = Boolean(currentStatus && currentUserId && currentStatus.user_id === currentUserId);
  const videoSrc =
    currentStatus?.media_type === 'video'
      ? currentStatus.video_url || currentStatus.image_url || null
      : null;
  const isVideoStatus = Boolean(videoSrc);

  // Record view whenever a status opens
  useEffect(() => {
    if (!currentStatus) return;
    let active = true;
    recordStatusView(currentStatus.id, currentUserId).then((cnt) => {
      if (active) onViewed(currentStatus.id, cnt);
    });
    return () => {
      active = false;
    };
  }, [currentStatus?.id, currentUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load viewers list when author opens viewers drawer
  useEffect(() => {
    if (!showViewers || !currentStatus || !isMine) return;
    let active = true;
    setViewersLoading(true);
    fetchStatusViewers(currentStatus.id).then((list) => {
      if (active) {
        setViewers(list);
        setViewersLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [showViewers, currentStatus?.id, isMine]); // eslint-disable-line react-hooks/exhaustive-deps

  const goNext = () => {
    if (!currentGroup) return;
    setShowViewers(false);
    setReplySentFlash(false);
    if (statusIdx < currentGroup.statuses.length - 1) {
      setStatusIdx((i) => i + 1);
      setProgress(0);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStatusIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (!currentGroup) return;
    setShowViewers(false);
    setReplySentFlash(false);
    if (statusIdx > 0) {
      setStatusIdx((i) => i - 1);
      setProgress(0);
    } else if (groupIdx > 0) {
      const prevG = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStatusIdx(Math.max(0, prevG.statuses.length - 1));
      setProgress(0);
    }
  };

  // Auto-advance timer for TEXT & IMAGE statuses (VIDEO statuses advance smoothly via <video> timeupdate/ended)
  const shouldPause = paused || showViewers || replyText.trim().length > 0 || replySending;
  useEffect(() => {
    if (!currentStatus || shouldPause || isVideoStatus) return;
    const stepMs = 80;
    const increment = (stepMs / STATUS_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          window.setTimeout(goNext, 0);
          return 100;
        }
        return prev + increment;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [currentStatus?.id, shouldPause, isVideoStatus, groupIdx, statusIdx, groups.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync play/pause & smart unmuted autoplay fallback for VIDEO statuses
  useEffect(() => {
    if (!isVideoStatus) {
      setVideoBuffering(false);
      return;
    }
    const vid = videoRef.current;
    if (!vid) return;
    if (shouldPause) {
      vid.pause();
      return;
    }
    vid.muted = muted;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Browser blocked unmuted autoplay -> fall back smoothly to muted playback
        vid.muted = true;
        setMuted(true);
        vid.play().catch(() => {});
      });
    }
  }, [currentStatus?.id, isVideoStatus, shouldPause, muted]);

  // Keyboard navigation
  useEffect(() => {
    if (!currentStatus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && document.activeElement?.tagName !== 'INPUT') goNext();
      if (e.key === 'ArrowLeft' && document.activeElement?.tagName !== 'INPUT') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (initialGroupIndex === null || !currentGroup || !currentStatus) return null;

  const authorOnline = isUserOnline(
    currentGroup.userId,
    memberLastSeenMap[currentGroup.userId],
    onlineUserIds
  );

  const handleDeleteCurrent = async () => {
    if (deleting) return;
    setDeleting(true);
    const { error } = await deleteUserStatus(currentStatus.id);
    setDeleting(false);
    if (!error) {
      onDeleted(currentStatus.id);
      if (currentGroup.statuses.length <= 1) {
        onClose();
      } else {
        setStatusIdx((prev) => Math.max(0, Math.min(prev, currentGroup.statuses.length - 2)));
        setProgress(0);
      }
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text || replySending) return;
    setReplySending(true);
    const ok = await onReplyToStatus(currentStatus, text);
    setReplySending(false);
    if (ok) {
      setReplyText('');
      setReplySentFlash(true);
      window.setTimeout(() => setReplySentFlash(false), 2600);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/95 flex items-center justify-center p-0 sm:p-4">
      {/* Desktop Prev User Arrow */}
      {(groupIdx > 0 || statusIdx > 0) && (
        <button
          type="button"
          onClick={goPrev}
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer z-20"
          aria-label="Statut précédent"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* Status Story Frame */}
      <div className="relative w-full h-full sm:h-[88dvh] sm:max-w-[430px] sm:rounded-3xl overflow-hidden bg-slate-950 flex flex-col shadow-2xl border border-white/10">
        {/* Progress Bars */}
        <div className="absolute top-0 inset-x-0 z-20 p-3 pt-3.5 bg-gradient-to-b from-black/75 via-black/40 to-transparent">
          <div className="flex gap-1 mb-3">
            {currentGroup.statuses.map((st, idx) => (
              <div
                key={st.id}
                className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-[width] duration-75"
                  style={{
                    width:
                      idx < statusIdx ? '100%' : idx === statusIdx ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Author Bar */}
          <div className="flex items-center justify-between gap-2 text-white">
            <button
              type="button"
              onClick={() => {
                if (onOpenProfile && currentGroup.userId !== currentUserId) {
                  onClose();
                  onOpenProfile(currentGroup.userId);
                }
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <UserAvatar
                src={currentGroup.userAvatarUrl}
                name={currentGroup.userName}
                size="sm"
                online={authorOnline}
                className="ring-2 ring-white/50"
              />
              <div className="min-w-0">
                <div className="font-bold text-sm truncate leading-tight">
                  {isMine
                    ? lang === 'fr'
                      ? 'Mon statut'
                      : 'My Status'
                    : currentGroup.userName}
                </div>
                <div className="text-[11px] text-white/80 flex items-center gap-1.5">
                  <span>{formatRelativeTime(currentStatus.created_at, lang)}</span>
                  {authorOnline && !isMine && (
                    <>
                      <span>•</span>
                      <span className="text-emerald-300 font-semibold">
                        {lang === 'fr' ? 'En ligne' : 'Online'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {isVideoStatus && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="p-2 rounded-full hover:bg-white/15 cursor-pointer"
                  title={muted ? (lang === 'fr' ? 'Activer le son' : 'Unmute') : (lang === 'fr' ? 'Couper le son' : 'Mute')}
                >
                  {muted ? <VolumeX className="w-4 h-4 text-[#FCD116]" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="p-2 rounded-full hover:bg-white/15 cursor-pointer"
                title={paused ? 'Play' : 'Pause'}
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              {isMine && (
                <button
                  type="button"
                  onClick={handleDeleteCurrent}
                  disabled={deleting}
                  className="p-2 rounded-full hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                  title={lang === 'fr' ? 'Supprimer ce statut' : 'Delete status'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-white/15 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Status Visual Body */}
        <div
          className={`flex-1 relative flex items-center justify-center overflow-hidden ${
            currentStatus.media_type === 'text'
              ? getStatusBgClass(currentStatus.bg_style)
              : 'bg-black'
          }`}
        >
          {/* Left / Right Invisible Tap Zones for Fast WhatsApp-style Navigation */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Précédent"
            className="absolute inset-y-20 left-0 w-1/3 z-10 cursor-pointer"
          />
          <button
            type="button"
            onClick={goNext}
            aria-label="Suivant"
            className="absolute inset-y-20 right-0 w-2/3 z-10 cursor-pointer"
          />

          {isVideoStatus && videoSrc ? (
            <>
              <video
                key={currentStatus.id}
                ref={videoRef}
                src={videoSrc}
                playsInline
                autoPlay
                muted={muted}
                onLoadStart={() => setVideoBuffering(true)}
                onCanPlay={() => setVideoBuffering(false)}
                onPlaying={() => setVideoBuffering(false)}
                onWaiting={() => setVideoBuffering(true)}
                onTimeUpdate={(ev) => {
                  const vid = ev.currentTarget;
                  if (Number.isFinite(vid.duration) && vid.duration > 0) {
                    setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
                  }
                }}
                onEnded={goNext}
                className="w-full h-full object-contain select-none"
              />
              {videoBuffering && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-15">
                  <div className="w-11 h-11 rounded-full bg-black/60 backdrop-blur-xs flex items-center justify-center text-[#FCD116]">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                </div>
              )}
              {muted && !videoBuffering && (
                <button
                  type="button"
                  onClick={() => setMuted(false)}
                  className="absolute top-20 right-3 z-20 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5 text-[#FCD116]" />
                  {lang === 'fr' ? 'Activer le son' : 'Tap for sound'}
                </button>
              )}
              {currentStatus.caption && (
                <div className="absolute bottom-20 inset-x-4 z-15 bg-black/65 backdrop-blur-xs text-white text-center text-sm font-medium px-4 py-2.5 rounded-2xl">
                  {currentStatus.caption}
                </div>
              )}
            </>
          ) : currentStatus.media_type === 'image' && currentStatus.image_url ? (
            <>
              <img
                src={currentStatus.image_url}
                alt={currentStatus.caption || currentGroup.userName}
                className="w-full h-full object-contain select-none"
              />
              {currentStatus.caption && (
                <div className="absolute bottom-20 inset-x-4 z-15 bg-black/65 backdrop-blur-xs text-white text-center text-sm font-medium px-4 py-2.5 rounded-2xl">
                  {currentStatus.caption}
                </div>
              )}
            </>
          ) : (
            <div className="px-8 py-12 text-center">
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-white leading-snug whitespace-pre-wrap break-words drop-shadow-sm">
                {currentStatus.caption}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Interaction Bar */}
        <div className="relative z-20 px-4 py-3 bg-gradient-to-t from-black/90 via-black/75 to-transparent">
          {isMine ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowViewers((v) => !v)}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-[#FCD116]" />
                <span>
                  {currentStatus.views_count}{' '}
                  {lang === 'fr'
                    ? currentStatus.views_count > 1
                      ? 'vues'
                      : 'vue'
                    : currentStatus.views_count === 1
                    ? 'view'
                    : 'views'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreate();
                }}
                className="px-4 py-2 rounded-full bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'fr' ? 'Nouveau statut' : 'Add Status'}
              </button>
            </div>
          ) : currentUserId ? (
            <div className="space-y-1.5">
              {replySentFlash && (
                <div className="text-center text-xs font-bold text-emerald-300">
                  ✓ {lang === 'fr' ? 'Réponse envoyée dans le chat direct !' : 'Reply sent to direct chat!'}
                </div>
              )}
              <form onSubmit={handleSendReply} className="flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    lang === 'fr'
                      ? `Répondre au statut de ${currentGroup.userName.split(' ')[0]}...`
                      : `Reply to ${currentGroup.userName.split(' ')[0]}'s status...`
                  }
                  className="flex-1 px-4 py-2.5 rounded-full bg-white/15 placeholder:text-white/70 text-white text-xs outline-none border border-white/20 focus:border-[#FCD116]"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || replySending}
                  className="w-10 h-10 rounded-full bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {replySending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center text-xs text-white/70">
              {lang === 'fr'
                ? 'Connectez-vous pour publier un statut ou répondre.'
                : 'Sign in to post a status or reply.'}
            </div>
          )}
        </div>

        {/* Viewers Drawer (for own status) */}
        {showViewers && isMine && (
          <div className="absolute inset-x-0 bottom-0 z-30 bg-white rounded-t-3xl max-h-[60%] flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#007A5E]" />
                {lang === 'fr' ? 'Vu par' : 'Viewed by'} ({viewers.length})
              </div>
              <button
                type="button"
                onClick={() => setShowViewers(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {viewersLoading ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  {lang === 'fr' ? 'Chargement...' : 'Loading...'}
                </div>
              ) : viewers.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  {lang === 'fr'
                    ? "Personne n'a encore vu ce statut."
                    : 'No views yet.'}
                </div>
              ) : (
                viewers.map((v) => (
                  <div key={v.viewer_id} className="px-3 py-2.5 flex items-center gap-3">
                    <UserAvatar
                      src={v.viewer_avatar_url}
                      name={v.viewer_name}
                      size="sm"
                      online={isUserOnline(
                        v.viewer_id,
                        memberLastSeenMap[v.viewer_id],
                        onlineUserIds
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {v.viewer_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatRelativeTime(v.viewed_at, lang)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Next User Arrow */}
      {(groupIdx < groups.length - 1 || statusIdx < currentGroup.statuses.length - 1) && (
        <button
          type="button"
          onClick={goNext}
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center cursor-pointer z-20"
          aria-label="Statut suivant"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  );
};
