import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  Mic,
  Pause,
  Play,
  Send,
  Smile,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHAT_STICKERS,
  EMOJI_CATEGORIES,
  formatAudioTime,
  getRecentEmojis,
  getStickerById,
  rememberRecentEmoji,
  STICKER_CATEGORIES,
  type ChatStickerDef,
  type StickerCategoryId,
} from '../lib/chatStickersAndEmojis';
import type { Language } from '../types';

// ============================================================================
// 1. RICH WHATSAPP-STYLE STICKER BUBBLE
// ============================================================================

interface StickerBubbleProps {
  stickerId?: string | null;
  fallbackText?: string;
  lang: Language;
  compact?: boolean;
}

export const StickerBubble: React.FC<StickerBubbleProps> = ({
  stickerId,
  fallbackText,
  lang,
  compact = false,
}) => {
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
      {/* Subtle decorative corner glow */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-6 -right-6 w-16 h-16 rounded-full bg-white/15 blur-md"
      />

      {/* Top micro-badge + floating accent emoji */}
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

      {/* Main bold centerpiece emoji */}
      <div
        className={`text-center relative z-10 leading-none ${
          compact ? 'text-3xl my-1.5' : 'text-5xl my-2 drop-shadow-md'
        }`}
      >
        {sticker.emoji}
      </div>

      {/* Punchy sticker text */}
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
// 2. WHATSAPP-STYLE VOICE MESSAGE AUDIO PLAYER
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

export const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  src,
  durationSeconds,
  isMine,
  lang,
  sending = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState<number>(durationSeconds || 0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [audioErr, setAudioErr] = useState(false);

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

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !src || sending) return;
    setAudioErr(false);
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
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
      // ignore if stream not yet seekable
    }
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[215px] sm:min-w-[250px] py-0.5">
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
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
            setAudioErr(true);
            setPlaying(false);
          }}
        />
      )}

      {/* Play / Pause Button */}
      <button
        type="button"
        onClick={togglePlay}
        disabled={!src || sending}
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer disabled:opacity-60 ${
          isMine
            ? 'bg-[#007A5E] hover:bg-[#005C46] text-white'
            : 'bg-[#007A5E] hover:bg-[#005C46] text-white'
        }`}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {sending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : playing ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      {/* Interactive Waveform + Duration */}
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
          <span className="inline-flex items-center gap-1">
            <Mic className="w-3 h-3 text-[#007A5E]" />
            {audioErr
              ? lang === 'fr'
                ? 'Audio indisponible'
                : 'Audio unavailable'
              : playing || currentTime > 0
              ? `${formatAudioTime(currentTime)} / ${formatAudioTime(totalDuration)}`
              : formatAudioTime(totalDuration)}
          </span>

          {!audioErr && src && !sending && (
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
// 3. LIVE VOICE NOTE RECORDER BAR (Cross-Browser MediaRecorder + Preview)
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
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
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
  const [phase, setPhase] = useState<'starting' | 'recording' | 'preview' | 'uploading' | 'error'>(
    'starting'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(14).fill(24));

  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMime, setRecordedMime] = useState<string>('audio/webm');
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
        const finalMime = recorder.mimeType || chosenMime || 'audio/webm';
        setRecordedMime(finalMime);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          cleanupHardware();
          const blob = new Blob(chunksRef.current, { type: finalMime });
          const duration = Math.max(1, elapsedRef.current);

          if (cancelled || blob.size === 0) return;

          if (sendImmediatelyRef.current) {
            setPhase('uploading');
            await onSendVoice(blob, duration, finalMime);
          } else {
            const url = URL.createObjectURL(blob);
            setRecordedBlob(blob);
            setPreviewUrl(url);
            setPhase('preview');
          }
        };

        // Live Audio Level Visualizer (optional — graceful fallback if blocked)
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

        recorder.start(250);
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

  if (phase === 'uploading') {
    return (
      <div className="p-3 bg-[#F0F2F5] border-t border-slate-200 flex items-center justify-center gap-2 text-xs font-bold text-[#007A5E] shrink-0">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{lang === 'fr' ? 'Envoi du message vocal...' : 'Sending voice note...'}</span>
      </div>
    );
  }

  if (phase === 'preview' && previewUrl) {
    return (
      <div className="p-2.5 sm:p-3 bg-[#F0F2F5] border-t border-slate-200 flex items-center gap-2 shrink-0">
        <audio
          ref={previewAudioRef}
          src={previewUrl}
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
              {lang === 'fr' ? 'Aperçu vocal prêt' : 'Voice note ready'}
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

      {/* Live Recording Pill with Waveform */}
      <div className="flex-1 min-w-0 bg-white rounded-full border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#CE1126] animate-pulse" />
          <span className="font-mono font-extrabold text-xs text-slate-900">
            {formatAudioTime(elapsedSec)}
          </span>
        </div>

        {/* Live Animated Audio Levels */}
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

      {/* Stop & Listen Preview */}
      <button
        type="button"
        onClick={handleStopToPreview}
        disabled={phase !== 'recording'}
        className="w-10 h-10 rounded-full bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 flex items-center justify-center shrink-0 cursor-pointer"
        title={lang === 'fr' ? 'Arrêter et écouter' : 'Stop & preview'}
      >
        <Square className="w-3.5 h-3.5 fill-current" />
      </button>

      {/* Instant Send Voice Note */}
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
// 4. EMOJI & STICKER PICKER PANEL (Zero Horizontal Scroll — Flex-Wrap Tabs)
// ============================================================================

interface EmojiStickerPickerProps {
  open: boolean;
  initialTab?: 'emojis' | 'stickers';
  lang: Language;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onSelectSticker: (sticker: ChatStickerDef) => void;
}

export const EmojiStickerPicker: React.FC<EmojiStickerPickerProps> = ({
  open,
  initialTab = 'emojis',
  lang,
  onClose,
  onSelectEmoji,
  onSelectSticker,
}) => {
  const [tab, setTab] = useState<'emojis' | 'stickers'>(initialTab);
  const [emojiCat, setEmojiCat] = useState<string>('smileys');
  const [stickerCat, setStickerCat] = useState<StickerCategoryId>('cameroon');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => getRecentEmojis());

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [initialTab, open]);

  if (!open) return null;

  const activeEmojiCategory =
    EMOJI_CATEGORIES.find((c) => c.id === emojiCat) || EMOJI_CATEGORIES[0];
  const visibleStickers = CHAT_STICKERS.filter((s) => s.category === stickerCat);

  return (
    <div className="bg-white border-t border-slate-200 shadow-lg shrink-0 max-h-[260px] sm:max-h-[290px] flex flex-col">
      {/* Top Switcher Bar: Emojis vs Stickers */}
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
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
            <span>Emojis</span>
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
            <span>Stickers</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Picker Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {tab === 'emojis' ? (
          <>
            {/* Wrapped Category Pills */}
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setEmojiCat(cat.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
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
                      onClick={() => {
                        setRecentEmojis(rememberRecentEmoji(em));
                        onSelectEmoji(em);
                      }}
                      className="h-9 rounded-lg hover:bg-emerald-50 text-xl flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category Emoji Grid */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                {lang === 'fr' ? activeEmojiCategory.labelFr : activeEmojiCategory.labelEn}
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-12 gap-1">
                {activeEmojiCategory.emojis.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setRecentEmojis(rememberRecentEmoji(em));
                      onSelectEmoji(em);
                    }}
                    className="h-9 rounded-lg hover:bg-emerald-50 text-xl flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Wrapped Sticker Category Pills */}
            <div className="flex flex-wrap gap-1.5">
              {STICKER_CATEGORIES.map((cat) => (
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
                </button>
              ))}
            </div>

            {/* Tap-to-Send Visual Sticker Gallery */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {visibleStickers.map((sticker) => (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => {
                    onSelectSticker(sticker);
                    onClose();
                  }}
                  className="text-left cursor-pointer focus:outline-none"
                  title={lang === 'fr' ? `Envoyer : ${sticker.labelFr}` : `Send: ${sticker.labelEn}`}
                >
                  <StickerBubble stickerId={sticker.id} lang={lang} compact />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
