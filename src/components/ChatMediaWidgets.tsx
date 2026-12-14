import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { convertAudioBlobToUniversalWav } from '../lib/audioEncoder';
import {
  CHAT_STICKERS,
  CUSTOM_STICKER_STYLES,
  EMOJI_CATEGORIES,
  formatAudioTime,
  getCustomStickerStyle,
  getRecentEmojis,
  getStickerById,
  rememberRecentEmoji,
  searchEmojis,
  STICKER_CATEGORIES,
  type ChatStickerDef,
  type StickerCategoryId,
} from '../lib/chatStickersAndEmojis';
import {
  createCustomSticker,
  deleteCustomSticker,
  uploadCustomStickerImage,
} from '../lib/socialHub';
import type {
  CustomStickerPayload,
  Language,
  UserCustomStickerItem,
} from '../types';

// ============================================================================
// 1. RICH WHATSAPP-STYLE STICKER BUBBLE (Built-in + Unlimited Custom Text/Photo)
// ============================================================================

interface StickerBubbleProps {
  stickerId?: string | null;
  stickerPayload?: CustomStickerPayload | null;
  fallbackText?: string;
  lang: Language;
  compact?: boolean;
}

export const StickerBubble: React.FC<StickerBubbleProps> = ({
  stickerId,
  stickerPayload,
  fallbackText,
  lang,
  compact = false,
}) => {
  // Custom Photo / GIF Sticker
  if (stickerPayload?.kind === 'image' && stickerPayload.image_url) {
    return (
      <div
        className={`relative select-none rounded-3xl border-[3px] border-white bg-white shadow-lg overflow-hidden transition-transform hover:scale-[1.03] ${
          compact ? 'w-full aspect-square' : 'w-[172px] sm:w-[196px]'
        }`}
      >
        <img
          src={stickerPayload.image_url}
          alt={stickerPayload.label || 'Sticker'}
          className={`w-full object-cover block ${
            compact ? 'h-full' : 'max-h-[196px] min-h-[130px]'
          }`}
        />
        {stickerPayload.label && (
          <div className="absolute bottom-1.5 inset-x-1.5 px-2 py-1 rounded-xl bg-black/75 backdrop-blur-xs text-white font-display font-extrabold text-center leading-tight text-[11px] truncate">
            {stickerPayload.label}
          </div>
        )}
      </div>
    );
  }

  // Custom Text + Emoji Sticker
  if (stickerPayload?.kind === 'text') {
    const style = getCustomStickerStyle(stickerPayload.bg_style);
    return (
      <div
        className={`relative select-none rounded-3xl border-[3px] shadow-lg overflow-hidden transition-transform hover:scale-[1.03] ${
          style.bgClass
        } ${style.borderClass} ${style.textClass} ${
          compact ? 'p-2.5 w-full' : 'px-4 py-3.5 w-[178px] sm:w-[196px]'
        }`}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -top-6 -right-6 w-16 h-16 rounded-full bg-white/15 blur-md"
        />
        <div className="flex items-center justify-between gap-1 relative z-10">
          <span
            className={`px-2 py-0.5 rounded-full font-extrabold tracking-wider uppercase ${
              style.badgeClass
            } ${compact ? 'text-[8px]' : 'text-[9px]'}`}
          >
            CUSTOM
          </span>
          <span className={compact ? 'text-base' : 'text-lg'}>
            {stickerPayload.accent_emoji || '✨'}
          </span>
        </div>
        <div
          className={`text-center relative z-10 leading-none ${
            compact ? 'text-3xl my-1.5' : 'text-5xl my-2 drop-shadow-md'
          }`}
        >
          {stickerPayload.emoji || '🔥'}
        </div>
        <div
          className={`font-display font-extrabold text-center leading-tight relative z-10 break-words ${
            compact ? 'text-[11px]' : 'text-sm'
          }`}
        >
          {stickerPayload.label || fallbackText || 'CAM-E'}
        </div>
      </div>
    );
  }

  // Built-in Catalog Sticker
  const sticker = getStickerById(stickerId);
  if (!sticker) {
    return (
      <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-center">
        <span className="text-4xl block">🎨</span>
        <span className="text-xs font-bold text-slate-700 mt-1 block">
          {fallbackText || 'Sticker'}
        </span>
      </div>
    );
  }

  const label = lang === 'fr' ? sticker.labelFr : sticker.labelEn;
  const sub = lang === 'fr' ? sticker.subFr : sticker.subEn;

  return (
    <div
      className={`relative select-none rounded-3xl border-[3px] shadow-lg overflow-hidden transition-transform hover:scale-[1.03] ${
        sticker.bgClass
      } ${sticker.borderClass} ${sticker.textClass} ${
        compact ? 'p-2.5 w-full' : 'px-4 py-3.5 w-[178px] sm:w-[196px]'
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-6 -right-6 w-16 h-16 rounded-full bg-white/15 blur-md"
      />
      <div className="flex items-center justify-between gap-1 relative z-10">
        {sub ? (
          <span
            className={`px-2 py-0.5 rounded-full font-extrabold tracking-wider uppercase ${
              sticker.badgeClass
            } ${compact ? 'text-[8px]' : 'text-[9px]'}`}
          >
            {sub}
          </span>
        ) : (
          <span />
        )}
        <span className={compact ? 'text-base' : 'text-lg drop-shadow-xs'}>
          {sticker.accentEmoji}
        </span>
      </div>

      <div
        className={`text-center relative z-10 leading-none ${
          compact ? 'text-3xl my-1.5' : 'text-5xl my-2 drop-shadow-md'
        }`}
      >
        {sticker.emoji}
      </div>

      <div
        className={`font-display font-extrabold text-center leading-tight relative z-10 ${
          compact ? 'text-[11px]' : 'text-sm'
        }`}
      >
        {label}
      </div>
    </div>
  );
};

// ============================================================================
// 2. BULLETPROOF CROSS-PLATFORM VOICE MESSAGE PLAYER
// ============================================================================

interface VoiceMessagePlayerProps {
  src?: string | null;
  durationSeconds?: number | null;
  isMine: boolean;
  lang: Language;
  sending?: boolean;
}

const WAVEFORM_BARS = [
  32, 58, 42, 85, 64, 96, 48, 72, 90, 54, 38, 82,
  94, 62, 46, 78, 88, 52, 68, 92, 56, 40, 70, 44,
];

const VOICE_PLAY_EVENT = 'cam-e-voice-play-active';

export const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  src,
  durationSeconds,
  isMine,
  lang,
  sending = false,
}) => {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(src || null);
  const [blobFallbackUrl, setBlobFallbackUrl] = useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState<number>(durationSeconds || 0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [audioErr, setAudioErr] = useState(false);
  const recoveryAttemptedRef = useRef(false);

  useEffect(() => {
    setResolvedSrc(src || null);
    setAudioErr(false);
    recoveryAttemptedRef.current = false;
  }, [src]);

  useEffect(() => {
    return () => {
      if (blobFallbackUrl) URL.revokeObjectURL(blobFallbackUrl);
    };
  }, [blobFallbackUrl]);

  useEffect(() => {
    if (durationSeconds && durationSeconds > 0) {
      setTotalDuration((prev) => (prev > 0 && Number.isFinite(prev) ? prev : durationSeconds));
    }
  }, [durationSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  // Pause automatically if another voice message starts playing
  useEffect(() => {
    const onOtherPlay = (ev: Event) => {
      const ce = ev as CustomEvent<string>;
      if (ce.detail !== playerId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaying(false);
      }
    };
    window.addEventListener(VOICE_PLAY_EVENT, onOtherPlay);
    return () => {
      window.removeEventListener(VOICE_PLAY_EVENT, onOtherPlay);
      audioRef.current?.pause();
    };
  }, [playerId]);

  // Multi-tier fallback: fetch Blob -> try WAV transcode -> replay cleanly
  const attemptBlobRecoveryAndPlay = async (): Promise<boolean> => {
    if (!src || recoveryAttemptedRef.current) return false;
    recoveryAttemptedRef.current = true;
    setLoadingAudio(true);
    try {
      const resp = await fetch(src, { mode: 'cors' });
      if (!resp.ok) return false;
      const rawBlob = await resp.blob();
      // Try converting to universal WAV in case the file is legacy webm/ogg
      const converted = await convertAudioBlobToUniversalWav(rawBlob, totalDuration || 1);
      const localUrl = URL.createObjectURL(converted.blob);
      setBlobFallbackUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localUrl;
      });
      setResolvedSrc(localUrl);
      if (converted.durationSec > 0) setTotalDuration(converted.durationSec);

      const audio = audioRef.current;
      if (!audio) return false;
      audio.src = localUrl;
      audio.load();
      audio.playbackRate = playbackRate;
      await audio.play();
      setAudioErr(false);
      setPlaying(true);
      return true;
    } catch {
      return false;
    } finally {
      setLoadingAudio(false);
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !resolvedSrc || sending || loadingAudio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }

    setAudioErr(false);
    window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, { detail: playerId }));

    try {
      audio.muted = false;
      audio.volume = 1;
      audio.playbackRate = playbackRate;
      await audio.play();
      setPlaying(true);
    } catch {
      // Automatic fallback: download as Blob & transcode to universal WAV if needed
      const recovered = await attemptBlobRecoveryAndPlay();
      if (!recovered) {
        setAudioErr(true);
        setPlaying(false);
      }
    }
  };

  const cycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  const progressRatio = useMemo(() => {
    if (!totalDuration || totalDuration <= 0) return 0;
    return Math.min(1, Math.max(0, currentTime / totalDuration));
  }, [currentTime, totalDuration]);

  const seekToBar = (barIndex: number) => {
    const audio = audioRef.current;
    if (!audio || !totalDuration || !Number.isFinite(totalDuration) || totalDuration <= 0) return;
    const ratio = (barIndex + 0.5) / WAVEFORM_BARS.length;
    const nextTime = ratio * totalDuration;
    try {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[220px] sm:min-w-[255px] py-0.5">
      {resolvedSrc && (
        <audio
          ref={audioRef}
          src={resolvedSrc}
          preload="auto"
          playsInline
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setTotalDuration(d);
            }
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0 && d !== totalDuration) {
              setTotalDuration(d);
            }
          }}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
          }}
          onPause={() => setPlaying(false)}
          onError={() => {
            if (!recoveryAttemptedRef.current && playing) {
              attemptBlobRecoveryAndPlay();
            }
          }}
        />
      )}

      {/* Play / Pause Button */}
      <button
        type="button"
        onClick={togglePlay}
        disabled={!resolvedSrc || sending || loadingAudio}
        className="w-10 h-10 rounded-full bg-[#007A5E] hover:bg-[#005C46] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {sending || loadingAudio ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : playing ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      {/* Interactive Waveform + Duration + Fallback Download */}
      <div className="flex-1 min-w-0 space-y-1">
        <div
          className="flex items-center gap-[2px] h-7 cursor-pointer"
          role="slider"
          aria-label={lang === 'fr' ? 'Progression vocale' : 'Voice progress'}
          aria-valuenow={Math.round(progressRatio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {WAVEFORM_BARS.map((heightPct, i) => {
            const filled = i / WAVEFORM_BARS.length <= progressRatio;
            return (
              <button
                key={i}
                type="button"
                onClick={() => seekToBar(i)}
                className={`flex-1 rounded-full transition-colors cursor-pointer ${
                  filled
                    ? 'bg-[#007A5E]'
                    : isMine
                    ? 'bg-emerald-900/25 hover:bg-emerald-900/45'
                    : 'bg-slate-300 hover:bg-slate-400'
                }`}
                style={{ height: `${Math.max(22, heightPct)}%` }}
                aria-label={`Seek ${i}`}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-600">
          {audioErr && src ? (
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#007A5E] font-bold underline"
            >
              <ExternalLink className="w-3 h-3" />
              {lang === 'fr' ? 'Écouter le fichier audio' : 'Open audio file'}
            </a>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Mic className="w-3 h-3 text-[#007A5E]" />
              {playing || currentTime > 0
                ? `${formatAudioTime(currentTime)} / ${formatAudioTime(totalDuration)}`
                : formatAudioTime(totalDuration)}
            </span>
          )}

          {!audioErr && resolvedSrc && !sending && (
            <button
              type="button"
              onClick={cycleSpeed}
              className="px-1.5 py-0.5 rounded-full bg-black/8 hover:bg-black/15 text-[10px] font-extrabold text-slate-700 cursor-pointer"
              title={lang === 'fr' ? 'Vitesse de lecture' : 'Playback speed'}
            >
              {playbackRate}x
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. UNIVERSAL VOICE NOTE RECORDER (Transcodes to 16kHz Mono WAV — Plays Everywhere!)
// ============================================================================

interface VoiceRecorderBarProps {
  lang: Language;
  onCancel: () => void;
  onSendVoice: (blob: Blob, durationSec: number, mimeType: string) => Promise<void>;
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  // Prefer MP4/AAC first (natively compatible on Safari/iOS & Chrome), then WebM/OGG
  const candidates = [
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

const MAX_RECORD_SECONDS = 180;

export const VoiceRecorderBar: React.FC<VoiceRecorderBarProps> = ({
  lang,
  onCancel,
  onSendVoice,
}) => {
  const [phase, setPhase] = useState<
    'starting' | 'recording' | 'processing' | 'preview' | 'uploading' | 'error'
  >('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(14).fill(24));

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMime, setRecordedMime] = useState<string>('audio/wav');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const sendImmediatelyRef = useRef<boolean>(false);
  const elapsedRef = useRef<number>(0);

  const cleanupHardware = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let cancelled = false;

    const startRecording = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setErrorMsg(
          lang === 'fr'
            ? "Votre navigateur ne supporte pas l'enregistrement vocal."
            : 'Your browser does not support voice recording.'
        );
        setPhase('error');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const chosenMime = pickSupportedAudioMime();
        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;
        chunksRef.current = [];
        const rawMime = recorder.mimeType || chosenMime || 'audio/webm';

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          cleanupHardware();
          const rawBlob = new Blob(chunksRef.current, { type: rawMime });
          const approxDur = Math.max(1, elapsedRef.current);

          if (cancelled || rawBlob.size === 0) return;

          // Transcode into universally playable 16 kHz mono WAV (plays on iPhone, Android, Desktop!)
          setPhase('processing');
          const universal = await convertAudioBlobToUniversalWav(rawBlob, approxDur);
          if (cancelled) return;

          elapsedRef.current = universal.durationSec;
          setElapsedSec(universal.durationSec);

          if (sendImmediatelyRef.current) {
            setPhase('uploading');
            await onSendVoice(universal.blob, universal.durationSec, universal.mimeType);
          } else {
            const url = URL.createObjectURL(universal.blob);
            setRecordedBlob(universal.blob);
            setRecordedMime(universal.mimeType);
            setPreviewUrl(url);
            setPhase('preview');
          }
        };

        // Live Audio Level Visualizer
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            audioCtxRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            const dataArr = new Uint8Array(analyser.frequencyBinCount);

            const draw = () => {
              if (cancelled) return;
              analyser.getByteFrequencyData(dataArr);
              const bars: number[] = [];
              for (let i = 0; i < 14; i++) {
                const raw = dataArr[i % dataArr.length] || 0;
                bars.push(Math.max(18, Math.min(100, Math.round((raw / 255) * 100) + 18)));
              }
              setLevels(bars);
              rafRef.current = window.requestAnimationFrame(draw);
            };
            rafRef.current = window.requestAnimationFrame(draw);
          }
        } catch {
          // fallback static levels
        }

        // Omit timeslice so iOS Safari (audio/mp4) & Android/Chrome produce a clean single container
        recorder.start();
        setPhase('recording');

        const startedAt = Date.now();
        timerRef.current = window.setInterval(() => {
          const secs = Math.floor((Date.now() - startedAt) / 1000);
          elapsedRef.current = secs;
          setElapsedSec(secs);
          if (secs >= MAX_RECORD_SECONDS) {
            sendImmediatelyRef.current = false;
            if (mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
        }, 250);
      } catch (err) {
        cleanupHardware();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg(
            lang === 'fr'
              ? 'Autorisez le microphone dans votre navigateur pour envoyer un message vocal.'
              : 'Please allow microphone access in your browser to send a voice message.'
          );
        } else {
          setErrorMsg(
            lang === 'fr'
              ? 'Impossible de démarrer le microphone.'
              : 'Could not start the microphone.'
          );
        }
        setPhase('error');
      }
    };

    startRecording();

    return () => {
      cancelled = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupHardware();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCancel = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    cleanupHardware();
    onCancel();
  };

  const handleStopToPreview = () => {
    sendImmediatelyRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleInstantSend = () => {
    sendImmediatelyRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSendRecorded = async () => {
    if (!recordedBlob || phase === 'uploading') return;
    setPhase('uploading');
    await onSendVoice(recordedBlob, Math.max(1, elapsedRef.current), recordedMime);
  };

  if (phase === 'error') {
    return (
      <div className="p-3 bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-rose-800">{errorMsg}</span>
        <button
          type="button"
          onClick={handleCancel}
          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          {lang === 'fr' ? 'Fermer' : 'Close'}
        </button>
      </div>
    );
  }

  if (phase === 'processing' || phase === 'uploading') {
    return (
      <div className="p-3 bg-[#F0F2F5] border-t border-slate-200 flex items-center justify-center gap-2 text-xs font-bold text-[#007A5E] shrink-0">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>
          {phase === 'processing'
            ? lang === 'fr'
              ? 'Optimisation audio universelle...'
              : 'Optimizing universal audio...'
            : lang === 'fr'
            ? 'Envoi du message vocal...'
            : 'Sending voice note...'}
        </span>
      </div>
    );
  }

  if (phase === 'preview' && previewUrl) {
    return (
      <div className="p-2.5 sm:p-3 bg-[#F0F2F5] border-t border-slate-200 flex items-center gap-2 shrink-0">
        <audio
          ref={previewAudioRef}
          src={previewUrl}
          playsInline
          onEnded={() => setPreviewPlaying(false)}
          onPause={() => setPreviewPlaying(false)}
        />
        <button
          type="button"
          onClick={handleCancel}
          className="w-10 h-10 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center shrink-0 cursor-pointer"
          title={lang === 'fr' ? 'Supprimer' : 'Discard'}
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 bg-white rounded-full border border-emerald-200 px-3 py-1.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const a = previewAudioRef.current;
              if (!a) return;
              if (previewPlaying) {
                a.pause();
                setPreviewPlaying(false);
              } else {
                a.play().then(() => setPreviewPlaying(true)).catch(() => {});
              }
            }}
            className="w-8 h-8 rounded-full bg-[#007A5E] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {previewPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-800 truncate">
              {lang === 'fr' ? 'Vocal HD universel prêt' : 'Universal HD voice note ready'}
            </div>
            <div className="text-[11px] font-semibold text-[#007A5E]">
              {formatAudioTime(elapsedSec)}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSendRecorded}
          className="w-11 h-11 rounded-full bg-[#007A5E] hover:bg-[#005C46] text-white flex items-center justify-center shadow-md shrink-0 cursor-pointer"
          title={lang === 'fr' ? 'Envoyer le vocal' : 'Send voice note'}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-3 bg-emerald-50/90 border-t border-emerald-200 flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={handleCancel}
        className="w-10 h-10 rounded-full bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
        title={lang === 'fr' ? 'Annuler' : 'Cancel'}
      >
        <Trash2 className="w-4 h-4" />
      </button>

      <div className="flex-1 min-w-0 bg-white rounded-full border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#CE1126] animate-pulse" />
          <span className="font-mono font-extrabold text-xs text-slate-900">
            {formatAudioTime(elapsedSec)}
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center gap-[3px] h-5 max-w-[160px]">
          {levels.map((lv, idx) => (
            <span
              key={idx}
              className="w-1 rounded-full bg-[#007A5E] transition-[height] duration-75"
              style={{ height: `${lv}%` }}
            />
          ))}
        </div>

        <span className="hidden sm:inline text-[10px] font-bold text-[#007A5E] shrink-0">
          {phase === 'starting'
            ? lang === 'fr'
              ? 'Micro...'
              : 'Mic...'
            : lang === 'fr'
            ? 'Enregistrement'
            : 'Recording'}
        </span>
      </div>

      <button
        type="button"
        onClick={handleStopToPreview}
        disabled={phase !== 'recording'}
        className="w-10 h-10 rounded-full bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 flex items-center justify-center shrink-0 cursor-pointer"
        title={lang === 'fr' ? 'Arrêter et écouter' : 'Stop & preview'}
      >
        <Square className="w-3.5 h-3.5 fill-current" />
      </button>

      <button
        type="button"
        onClick={handleInstantSend}
        disabled={phase !== 'recording'}
        className="w-11 h-11 rounded-full bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-40 text-white flex items-center justify-center shadow-md shrink-0 cursor-pointer"
        title={lang === 'fr' ? 'Envoyer directement' : 'Send immediately'}
      >
        <Send className="w-4 h-4" />
      </button>
    </div>
  );
};

// ============================================================================
// 4. UNLIMITED EMOJI (900+ & Searchable) + UNLIMITED STICKER PICKER
// ============================================================================

interface EmojiStickerPickerProps {
  open: boolean;
  initialTab?: 'emojis' | 'stickers';
  lang: Language;
  currentUserId?: string | null;
  customStickers: UserCustomStickerItem[];
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onSelectBuiltInSticker: (sticker: ChatStickerDef) => void;
  onSelectCustomSticker: (sticker: UserCustomStickerItem) => void;
  onOpenCreateSticker: () => void;
  onDeletedCustomSticker: (stickerId: string) => void;
}

export const EmojiStickerPicker: React.FC<EmojiStickerPickerProps> = ({
  open,
  initialTab = 'emojis',
  lang,
  currentUserId,
  customStickers,
  onClose,
  onSelectEmoji,
  onSelectBuiltInSticker,
  onSelectCustomSticker,
  onOpenCreateSticker,
  onDeletedCustomSticker,
}) => {
  const [tab, setTab] = useState<'emojis' | 'stickers'>(initialTab);
  const [emojiCat, setEmojiCat] = useState<string>('smileys');
  const [emojiQuery, setEmojiQuery] = useState('');
  const [stickerCat, setStickerCat] = useState<StickerCategoryId>('cameroon');
  const [stickerQuery, setStickerQuery] = useState('');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => getRecentEmojis());

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [initialTab, open]);

  const emojiSearchHits = useMemo(() => searchEmojis(emojiQuery), [emojiQuery]);

  const myStickers = useMemo(
    () => (currentUserId ? customStickers.filter((s) => s.user_id === currentUserId) : []),
    [customStickers, currentUserId]
  );

  const communityStickers = useMemo(
    () => customStickers.filter((s) => s.is_public),
    [customStickers]
  );

  const searchedBuiltInStickers = useMemo(() => {
    const q = stickerQuery.trim().toLowerCase();
    if (!q) return [];
    return CHAT_STICKERS.filter((s) =>
      `${s.labelFr} ${s.labelEn} ${s.subFr || ''} ${s.subEn || ''} ${s.emoji}`
        .toLowerCase()
        .includes(q)
    );
  }, [stickerQuery]);

  const searchedCustomStickers = useMemo(() => {
    const q = stickerQuery.trim().toLowerCase();
    if (!q) return [];
    return customStickers.filter((s) =>
      `${s.label} ${s.emoji || ''} ${s.creator_name}`.toLowerCase().includes(q)
    );
  }, [customStickers, stickerQuery]);

  if (!open) return null;

  const activeEmojiCategory =
    EMOJI_CATEGORIES.find((c) => c.id === emojiCat) || EMOJI_CATEGORIES[0];

  const visibleBuiltInStickers =
    stickerCat !== 'my_stickers' && stickerCat !== 'community'
      ? CHAT_STICKERS.filter((s) => s.category === stickerCat)
      : [];

  const handlePickEmoji = (em: string) => {
    setRecentEmojis(rememberRecentEmoji(em));
    onSelectEmoji(em);
  };

  const handleDeleteCustom = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const { error } = await deleteCustomSticker(id);
    if (!error) onDeletedCustomSticker(id);
  };

  return (
    <div className="bg-white border-t border-slate-200 shadow-xl shrink-0 max-h-[300px] sm:max-h-[340px] flex flex-col">
      {/* Top Switcher Bar */}
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('emojis')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'emojis'
                ? 'bg-[#007A5E] text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Emojis (900+)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('stickers')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'stickers'
                ? 'bg-[#FCD116] text-slate-950 shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Stickers ({CHAT_STICKERS.length + customStickers.length}+)
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {tab === 'stickers' && (
            <button
              type="button"
              onClick={onOpenCreateSticker}
              className="px-2.5 py-1.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#FCD116]" />
              <span>{lang === 'fr' ? 'Créer Sticker' : 'Create Sticker'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Picker Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {tab === 'emojis' ? (
          <>
            {/* Instant Emoji Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={emojiQuery}
                onChange={(e) => setEmojiQuery(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Rechercher un emoji (amour, rire, lion, foot, argent, cameroun)...'
                    : 'Search any emoji (love, laugh, lion, soccer, money, cameroon)...'
                }
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-100 text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-[#007A5E]/30"
              />
              {emojiQuery && (
                <button
                  type="button"
                  onClick={() => setEmojiQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {emojiQuery.trim() ? (
              emojiSearchHits.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  {lang === 'fr'
                    ? 'Aucun résultat pour ce mot. Essayez : rire, amour, lion, feu, merci, foot...'
                    : 'No matches. Try: laugh, love, lion, fire, thanks, soccer...'}
                </div>
              ) : (
                <div className="grid grid-cols-8 sm:grid-cols-12 gap-1">
                  {emojiSearchHits.map((em) => (
                    <button
                      key={`hit-${em}`}
                      type="button"
                      onClick={() => handlePickEmoji(em)}
                      className="h-9 rounded-lg hover:bg-emerald-50 text-xl flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )
            ) : (
              <>
                {/* All 9 Wrapped Emoji Categories */}
                <div className="flex flex-wrap gap-1">
                  {EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEmojiCat(cat.id)}
                      className={`px-2 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        emojiCat === cat.id
                          ? 'bg-emerald-100 text-[#005C46] border border-emerald-300'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{lang === 'fr' ? cat.labelFr : cat.labelEn}</span>
                    </button>
                  ))}
                </div>

                {/* Recent Emojis */}
                {recentEmojis.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      {lang === 'fr' ? 'Récents' : 'Recent'}
                    </div>
                    <div className="grid grid-cols-8 sm:grid-cols-12 gap-1">
                      {recentEmojis.map((em) => (
                        <button
                          key={`rec-${em}`}
                          type="button"
                          onClick={() => handlePickEmoji(em)}
                          className="h-8 rounded-lg hover:bg-emerald-50 text-xl flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Active Category Full Grid */}
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {lang === 'fr' ? activeEmojiCategory.labelFr : activeEmojiCategory.labelEn} (
                    {activeEmojiCategory.emojis.length})
                  </div>
                  <div className="grid grid-cols-8 sm:grid-cols-12 gap-1">
                    {activeEmojiCategory.emojis.map((em) => (
                      <button
                        key={`${activeEmojiCategory.id}-${em}`}
                        type="button"
                        onClick={() => handlePickEmoji(em)}
                        className="h-9 rounded-lg hover:bg-emerald-50 text-xl flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {/* Sticker Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={stickerQuery}
                onChange={(e) => setStickerQuery(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Rechercher un sticker (bonjour, anniversaire, lions, merci, deal)...'
                    : 'Search stickers (morning, birthday, lions, thanks, deal)...'
                }
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-100 text-xs text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-[#007A5E]/30"
              />
              {stickerQuery && (
                <button
                  type="button"
                  onClick={() => setStickerQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {stickerQuery.trim() ? (
              searchedBuiltInStickers.length === 0 && searchedCustomStickers.length === 0 ? (
                <div className="py-5 text-center space-y-2">
                  <p className="text-xs text-slate-500">
                    {lang === 'fr'
                      ? `Aucun sticker trouvé pour « ${stickerQuery} ».`
                      : `No stickers matching "${stickerQuery}".`}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenCreateSticker}
                    className="px-3.5 py-2 rounded-xl bg-[#007A5E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FCD116]" />
                    {lang === 'fr' ? 'Créer ce sticker maintenant !' : 'Create this sticker now!'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {searchedCustomStickers.map((cs) => (
                    <button
                      key={`sc-${cs.id}`}
                      type="button"
                      onClick={() => {
                        onSelectCustomSticker(cs);
                        onClose();
                      }}
                      className="text-left cursor-pointer"
                    >
                      <StickerBubble
                        stickerPayload={{
                          kind: cs.kind,
                          image_url: cs.image_url,
                          emoji: cs.emoji || '🔥',
                          accent_emoji: cs.accent_emoji || '✨',
                          label: cs.label,
                          bg_style: cs.bg_style,
                        }}
                        lang={lang}
                        compact
                      />
                    </button>
                  ))}
                  {searchedBuiltInStickers.map((st) => (
                    <button
                      key={`sb-${st.id}`}
                      type="button"
                      onClick={() => {
                        onSelectBuiltInSticker(st);
                        onClose();
                      }}
                      className="text-left cursor-pointer"
                    >
                      <StickerBubble stickerId={st.id} lang={lang} compact />
                    </button>
                  ))}
                </div>
              )
            ) : (
              <>
                {/* All 8 Wrapped Sticker Category Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {STICKER_CATEGORIES.map((cat) => {
                    const extraCount =
                      cat.id === 'my_stickers'
                        ? myStickers.length
                        : cat.id === 'community'
                        ? communityStickers.length
                        : null;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setStickerCat(cat.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          stickerCat === cat.id
                            ? 'bg-amber-100 text-amber-950 border border-amber-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{lang === 'fr' ? cat.labelFr : cat.labelEn}</span>
                        {extraCount !== null && (
                          <span className="text-[10px] opacity-75">({extraCount})</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* My Custom Stickers OR Community Stickers */}
                {stickerCat === 'my_stickers' || stickerCat === 'community' ? (
                  (() => {
                    const list = stickerCat === 'my_stickers' ? myStickers : communityStickers;
                    return list.length === 0 ? (
                      <div className="py-5 text-center space-y-2.5 bg-emerald-50/50 rounded-2xl border border-dashed border-emerald-200 px-4">
                        <p className="text-xs font-bold text-slate-800">
                          {stickerCat === 'my_stickers'
                            ? lang === 'fr'
                              ? 'Créez un nombre ILLIMITÉ de stickers personnalisés !'
                              : 'Create UNLIMITED custom stickers!'
                            : lang === 'fr'
                            ? 'Soyez le premier à partager un sticker avec toute la communauté !'
                            : 'Be the first to share a sticker with the community!'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'fr'
                            ? 'Transformez n’importe quelle photo, GIF ou texte + emoji en sticker WhatsApp.'
                            : 'Turn any photo, GIF, or custom emoji + text into a WhatsApp sticker.'}
                        </p>
                        <button
                          type="button"
                          onClick={onOpenCreateSticker}
                          className="px-4 py-2 rounded-xl bg-[#007A5E] hover:bg-[#005C46] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Plus className="w-4 h-4 text-[#FCD116]" />
                          {lang === 'fr' ? 'Créer mon Sticker' : 'Create My Sticker'}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {list.map((cs) => (
                          <div key={cs.id} className="relative group">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectCustomSticker(cs);
                                onClose();
                              }}
                              className="w-full text-left cursor-pointer"
                            >
                              <StickerBubble
                                stickerPayload={{
                                  kind: cs.kind,
                                  image_url: cs.image_url,
                                  emoji: cs.emoji || '🔥',
                                  accent_emoji: cs.accent_emoji || '✨',
                                  label: cs.label,
                                  bg_style: cs.bg_style,
                                }}
                                lang={lang}
                                compact
                              />
                            </button>
                            {currentUserId && cs.user_id === currentUserId && (
                              <button
                                type="button"
                                onClick={(e) => handleDeleteCustom(e, cs.id)}
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer z-20"
                                title={lang === 'fr' ? 'Supprimer ce sticker' : 'Delete sticker'}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {visibleBuiltInStickers.map((sticker) => (
                      <button
                        key={sticker.id}
                        type="button"
                        onClick={() => {
                          onSelectBuiltInSticker(sticker);
                          onClose();
                        }}
                        className="text-left cursor-pointer focus:outline-none"
                        title={
                          lang === 'fr'
                            ? `Envoyer : ${sticker.labelFr}`
                            : `Send: ${sticker.labelEn}`
                        }
                      >
                        <StickerBubble stickerId={sticker.id} lang={lang} compact />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. UNLIMITED CUSTOM STICKER MAKER MODAL (Photo/GIF OR Custom Text+Emoji)
// ============================================================================

interface CreateStickerModalProps {
  open: boolean;
  lang: Language;
  userId: string;
  userName: string;
  onClose: () => void;
  onCreatedAndSend: (sticker: UserCustomStickerItem) => void;
}

const QUICK_STICKER_EMOJIS = [
  '🔥', '😂', '❤️', '🇨🇲', '🦁', '⚽', '🎉', '🙏',
  '😎', '💪', '🚀', '💰', '🎓', '👑', '🥰', '🤯',
  '👏', '🤝', '🌟', '⚡', '💯', '☕', '🍲', '🥳',
];

export const CreateStickerModal: React.FC<CreateStickerModalProps> = ({
  open,
  lang,
  userId,
  userName,
  onClose,
  onCreatedAndSend,
}) => {
  const [kind, setKind] = useState<'text' | 'image'>('text');
  const [emoji, setEmoji] = useState('🔥');
  const [accentEmoji, setAccentEmoji] = useState('✨');
  const [label, setLabel] = useState('');
  const [bgStyle, setBgStyle] = useState('emerald');
  const [isPublic, setIsPublic] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) setError(null);
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!open) return null;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError(
        lang === 'fr'
          ? 'Sélectionnez une image ou un GIF.'
          : 'Please pick an image or animated GIF.'
      );
      return;
    }
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (kind === 'text' && !label.trim()) {
      setError(
        lang === 'fr'
          ? 'Ajoutez un texte court pour votre sticker.'
          : 'Please add a short caption for your sticker.'
      );
      return;
    }
    if (kind === 'image' && !selectedFile) {
      setError(
        lang === 'fr'
          ? 'Sélectionnez une photo ou un GIF à transformer en sticker.'
          : 'Please choose a photo or GIF to turn into a sticker.'
      );
      return;
    }

    setSaving(true);
    try {
      let imageUrl: string | null = null;
      if (kind === 'image' && selectedFile) {
        const up = await uploadCustomStickerImage(userId, selectedFile);
        if (up.error || !up.url) {
          setError(up.error || 'Upload failed');
          setSaving(false);
          return;
        }
        imageUrl = up.url;
      }

      const res = await createCustomSticker({
        userId,
        creatorName: userName,
        kind,
        imageUrl,
        emoji: emoji.trim() || '🔥',
        accentEmoji: accentEmoji.trim() || '✨',
        label: label.trim(),
        bgStyle,
        isPublic,
      });

      if (res.error || !res.data) {
        setError(res.error || 'Could not save sticker');
        setSaving(false);
        return;
      }

      setLabel('');
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      onCreatedAndSend(res.data);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#007A5E] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FCD116]" />
              {lang === 'fr' ? 'Studio Stickers Illimités' : 'Unlimited Sticker Studio'}
            </h3>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              {lang === 'fr'
                ? 'Créez autant de stickers photo, GIF ou texte que vous voulez !'
                : 'Create unlimited photo, GIF, or custom emoji stickers!'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="px-5 pt-4 shrink-0">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setKind('text');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                kind === 'text'
                  ? 'bg-white text-[#007A5E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Type className="w-4 h-4" />
              {lang === 'fr' ? 'Sticker Emoji & Texte' : 'Emoji & Text'}
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('image');
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                kind === 'image'
                  ? 'bg-white text-[#007A5E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              {lang === 'fr' ? 'Photo / GIF Sticker' : 'Photo / GIF Sticker'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Live Sticker Preview */}
          <div className="flex justify-center py-2 bg-slate-50 rounded-2xl border border-slate-200">
            <StickerBubble
              stickerPayload={
                kind === 'image' && previewUrl
                  ? { kind: 'image', image_url: previewUrl, label }
                  : {
                      kind: 'text',
                      emoji,
                      accent_emoji: accentEmoji,
                      label:
                        label ||
                        (lang === 'fr' ? 'Votre texte ici !' : 'Your text here!'),
                      bg_style: bgStyle,
                    }
              }
              lang={lang}
            />
          </div>

          {kind === 'text' ? (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'fr' ? 'Texte du sticker :' : 'Sticker text:'}
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value.slice(0, 42))}
                  placeholder={
                    lang === 'fr'
                      ? 'Ex : RDV à Bastos ! / Trop génial !'
                      : 'e.g. See you soon! / Legendary!'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === 'fr' ? 'Emoji principal :' : 'Main emoji:'}
                  </label>
                  <input
                    type="text"
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value.slice(0, 6))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-center text-xl outline-none focus:border-[#007A5E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === 'fr' ? 'Petit emoji coin :' : 'Corner emoji:'}
                  </label>
                  <input
                    type="text"
                    value={accentEmoji}
                    onChange={(e) => setAccentEmoji(e.target.value.slice(0, 6))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-center text-xl outline-none focus:border-[#007A5E]"
                  />
                </div>
              </div>

              {/* Quick Emoji Picker for Sticker Centerpiece */}
              <div className="grid grid-cols-8 gap-1">
                {QUICK_STICKER_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`h-8 rounded-lg text-lg flex items-center justify-center cursor-pointer ${
                      emoji === em
                        ? 'bg-emerald-100 ring-2 ring-[#007A5E]'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              {/* 10 Color Themes */}
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">
                  {lang === 'fr' ? 'Style & Couleur :' : 'Theme & Color:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {CUSTOM_STICKER_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setBgStyle(st.id)}
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                        bgStyle === st.id
                          ? 'border-slate-900 scale-110 shadow-md'
                          : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: st.hex }}
                      title={lang === 'fr' ? st.labelFr : st.labelEn}
                    >
                      {bgStyle === st.id && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-4 px-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-6 h-6 text-[#007A5E]" />
                <span className="text-xs font-bold text-slate-800">
                  {selectedFile
                    ? lang === 'fr'
                      ? 'Changer la photo / GIF'
                      : 'Change photo / GIF'
                    : lang === 'fr'
                    ? 'Importer une photo ou un GIF animé'
                    : 'Upload any photo or animated GIF'}
                </span>
              </button>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {lang === 'fr' ? 'Légende (optionnelle) :' : 'Caption (optional):'}
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value.slice(0, 42))}
                  placeholder={lang === 'fr' ? 'Ex : LOL ! / Trop stylé' : 'e.g. LOL! / Mood'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#007A5E]"
                />
              </div>
            </>
          )}

          {/* Share with Community Toggle */}
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded accent-[#007A5E] w-4 h-4"
            />
            <Globe className="w-4 h-4 text-[#007A5E] shrink-0" />
            <span className="text-xs text-slate-700 font-medium">
              {lang === 'fr'
                ? 'Partager dans les Stickers Communauté (accessible à tous)'
                : 'Share in Community Stickers (everyone can use it)'}
            </span>
          </label>

          {error && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#007A5E] hover:bg-[#005C46] disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#FCD116]" />
              )}
              {saving
                ? lang === 'fr'
                  ? 'Création...'
                  : 'Creating...'
                : lang === 'fr'
                ? 'Créer & Envoyer'
                : 'Create & Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
