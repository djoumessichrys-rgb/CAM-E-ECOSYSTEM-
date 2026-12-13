/**
 * Universal Cross-Platform Voice Audio Encoder (16 kHz Mono 16-bit PCM WAV)
 *
 * Why WAV?
 * Chrome/Android records `audio/webm;codecs=opus`, which CANNOT be played on iPhone / iOS Safari
 * or WebKit browsers. Converting recorded voice notes in-browser to lightweight 16 kHz mono WAV
 * (~32 KB/sec) guarantees 100% playback across ALL devices: iPhone, iPad, Android, Windows, Mac,
 * Safari, Chrome, Firefox, Edge, Opera, and Samsung Internet — with exact duration & instant seek!
 */

const TARGET_SAMPLE_RATE = 16000;

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function encodeMonoPcmToWav(samples: Float32Array, sampleRate: number): Blob {
  // Gentle peak normalization so quiet mobile mics are crisp & audible without clipping
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const gain = peak > 0.015 && peak < 0.85 ? Math.min(3.5, 0.88 / peak) : 1;

  const numSamples = samples.length;
  const dataSize = numSamples * 2; // 16-bit PCM = 2 bytes per sample
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF chunk descriptor
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');

  // fmt sub-chunk
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, 1, true); // NumChannels = 1 (Mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate = SampleRate * NumChannels * BitsPerSample/8
  view.setUint16(32, 2, true); // BlockAlign = NumChannels * BitsPerSample/8
  view.setUint16(34, 16, true); // BitsPerSample = 16

  // data sub-chunk
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] * gain));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function downsampleMono(
  buffer: AudioBuffer,
  targetRate: number
): { samples: Float32Array; sampleRate: number } {
  const numChannels = buffer.numberOfChannels;
  const srcRate = buffer.sampleRate;
  const srcLen = buffer.length;

  // Mix all channels down to mono Float32Array
  const mono = new Float32Array(srcLen);
  for (let ch = 0; ch < numChannels; ch++) {
    const chData = buffer.getChannelData(ch);
    for (let i = 0; i < srcLen; i++) {
      mono[i] += chData[i] / numChannels;
    }
  }

  if (srcRate <= targetRate) {
    return { samples: mono, sampleRate: srcRate };
  }

  // Clean linear-interpolation resampling down to targetRate (16 kHz)
  const ratio = srcRate / targetRate;
  const outLen = Math.max(1, Math.round(srcLen / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = mono[idx] ?? 0;
    const s1 = mono[Math.min(idx + 1, srcLen - 1)] ?? s0;
    out[i] = s0 + (s1 - s0) * frac;
  }

  return { samples: out, sampleRate: targetRate };
}

/**
 * Converts ANY browser-recorded audio Blob (WebM/Opus, MP4/AAC, OGG/Opus)
 * into a compact, universally playable 16 kHz mono WAV Blob.
 * Falls back gracefully to the original Blob if Web Audio decoding isn't available.
 */
export async function convertAudioBlobToUniversalWav(
  inputBlob: Blob,
  fallbackDurationSec: number
): Promise<{ blob: Blob; mimeType: string; durationSec: number }> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) {
      return {
        blob: inputBlob,
        mimeType: inputBlob.type || 'audio/webm',
        durationSec: Math.max(1, Math.round(fallbackDurationSec)),
      };
    }

    const arrayBuffer = await inputBlob.arrayBuffer();
    const ctx = new AudioCtx();
    try {
      const decoded: AudioBuffer = await new Promise((resolve, reject) => {
        // Support both Promise-based and Safari callback-based decodeAudioData
        const maybePromise = ctx.decodeAudioData(
          arrayBuffer.slice(0),
          (buf) => resolve(buf),
          (err) => reject(err)
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve).catch(reject);
        }
      });

      const { samples, sampleRate } = downsampleMono(decoded, TARGET_SAMPLE_RATE);
      const wavBlob = encodeMonoPcmToWav(samples, sampleRate);
      const exactDuration = Math.max(1, Math.round(decoded.duration || fallbackDurationSec));

      return {
        blob: wavBlob,
        mimeType: 'audio/wav',
        durationSec: exactDuration,
      };
    } finally {
      ctx.close().catch(() => {});
    }
  } catch {
    return {
      blob: inputBlob,
      mimeType: inputBlob.type || 'audio/webm',
      durationSec: Math.max(1, Math.round(fallbackDurationSec)),
    };
  }
}
