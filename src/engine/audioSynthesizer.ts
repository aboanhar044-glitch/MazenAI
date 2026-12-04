import { synthesizeTtsAudio } from '../ai/marketingAiClient';
import { VOICE_PROFILES } from '../data/presetsCatalog';

export const TARGET_SAMPLE_RATE = 44100;

export interface VoiceAudioResult {
  samples44kMono: Float32Array;
  durationSeconds: number;
  usedTts: boolean;
}

export interface VoiceoverFileResult {
  audioUrl: string;
  audioBlob: Blob;
  fileExtension: string;
  durationSeconds: number;
  usedTts: boolean;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const normalized = base64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const binary = atob(padded);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function tryDecodeWavOrPcm(
  buffer: ArrayBuffer,
  mimeType: string
): { samples: Float32Array; sampleRate: number } | null {
  const view = new DataView(buffer);
  const readTag = (offset: number) =>
    String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3)
    );

  // Check for standard RIFF/WAVE PCM container
  if (buffer.byteLength >= 44 && readTag(0) === 'RIFF' && readTag(8) === 'WAVE') {
    let offset = 12;
    let audioFormat = 1;
    let numChannels = 1;
    let sampleRate = 24000;
    let bitsPerSample = 16;
    let dataOffset = -1;
    let dataSize = 0;

    while (offset + 8 <= buffer.byteLength) {
      const chunkId = readTag(offset);
      const chunkSize = view.getUint32(offset + 4, true);
      const payloadStart = offset + 8;
      if (chunkId === 'fmt ' && payloadStart + 16 <= buffer.byteLength) {
        audioFormat = view.getUint16(payloadStart, true);
        numChannels = Math.max(1, view.getUint16(payloadStart + 2, true));
        sampleRate = view.getUint32(payloadStart + 4, true) || 24000;
        bitsPerSample = view.getUint16(payloadStart + 14, true);
      } else if (chunkId === 'data') {
        dataOffset = payloadStart;
        dataSize = Math.min(chunkSize, Math.max(0, buffer.byteLength - payloadStart));
        break;
      }
      offset = payloadStart + chunkSize + (chunkSize % 2);
    }

    if (dataOffset >= 0 && dataSize > 0 && audioFormat === 1 && bitsPerSample === 16) {
      const frameBytes = numChannels * 2;
      const frameCount = Math.floor(dataSize / frameBytes);
      const samples = new Float32Array(frameCount);
      for (let i = 0; i < frameCount; i++) {
        let sum = 0;
        for (let ch = 0; ch < numChannels; ch++) {
          sum += view.getInt16(dataOffset + i * frameBytes + ch * 2, true) / 32768;
        }
        samples[i] = sum / numChannels;
      }
      return { samples, sampleRate };
    }
  }

  // Handle raw headerless PCM (e.g., audio/l16;rate=24000 or audio/pcm)
  const lowerMime = mimeType.toLowerCase();
  if (lowerMime.includes('l16') || lowerMime.includes('pcm')) {
    const rateMatch = /rate=(\d+)/i.exec(lowerMime);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const sampleCount = Math.floor(buffer.byteLength / 2);
    const samples = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      samples[i] = view.getInt16(i * 2, true) / 32768;
    }
    return { samples, sampleRate };
  }

  return null;
}

function resampleFloat32(
  input: Float32Array,
  srcRate: number,
  dstRate: number,
  speedMultiplier = 1.0
): Float32Array {
  if (input.length === 0) return new Float32Array(0);
  const effectiveRatio = (srcRate / dstRate) * speedMultiplier;
  const outLen = Math.max(1, Math.floor(input.length / effectiveRatio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcPos = i * effectiveRatio;
    const idx0 = Math.min(input.length - 1, Math.max(0, Math.floor(srcPos)));
    const idx1 = Math.min(input.length - 1, idx0 + 1);
    const frac = srcPos - idx0;
    out[i] = input[idx0] * (1 - frac) + input[idx1] * frac;
  }
  return out;
}

function masterVoicePcm(samples: Float32Array): Float32Array {
  if (samples.length === 0) return samples;
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i];
    const absVal = Math.abs(samples[i]);
    if (absVal > peak) peak = absVal;
  }
  const dcOffset = sum / samples.length;
  const targetPeak = 0.88;
  const gain = peak > 0.015 ? Math.min(3.5, targetPeak / peak) : 1.0;

  const fadeInSamples = Math.min(Math.floor(samples.length / 4), Math.floor(0.025 * TARGET_SAMPLE_RATE));
  const fadeOutSamples = Math.min(Math.floor(samples.length / 4), Math.floor(0.075 * TARGET_SAMPLE_RATE));

  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let v = (samples[i] - dcOffset) * gain;
    if (fadeInSamples > 0 && i < fadeInSamples) {
      v *= i / fadeInSamples;
    }
    const fromEnd = samples.length - 1 - i;
    if (fadeOutSamples > 0 && fromEnd < fadeOutSamples) {
      v *= fromEnd / fadeOutSamples;
    }
    out[i] = Math.max(-1, Math.min(1, v));
  }
  return out;
}

export function generateSoundEffectsBed(durationSec: number): Float32Array {
  const totalSamples = Math.max(TARGET_SAMPLE_RATE, Math.floor(durationSec * TARGET_SAMPLE_RATE));
  const out = new Float32Array(totalSamples);

  const bpm = 112.0;
  const beatPeriod = 60.0 / bpm;

  const whooshCenters: number[] = [];
  for (let c = 0; c < durationSec; c += 5.0) {
    whooshCenters.push(c);
  }

  // Deterministic PRNG matching Android Random(42) aesthetic
  let seed = 42;
  const nextNoise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / TARGET_SAMPLE_RATE;
    const beatPhase = (t % beatPeriod) / beatPeriod;
    const kickEnv = Math.exp(-beatPhase * 18.0);
    const kickFreq = 52.0 + 55.0 * Math.exp(-beatPhase * 24.0);
    const subPulse = 0.03 * kickEnv * Math.sin(2.0 * Math.PI * kickFreq * t);

    let whoosh = 0;
    for (let w = 0; w < whooshCenters.length; w++) {
      const delta = t - whooshCenters[w];
      if (Math.abs(delta) < 0.22) {
        const ratio = delta / 0.08;
        const localEnv = Math.exp(-(ratio * ratio));
        const freqMod = 0.5 + 0.5 * Math.sin(2.0 * Math.PI * 10.0 * delta);
        whoosh += 0.045 * localEnv * nextNoise() * freqMod;
      }
    }

    out[i] = Math.max(-0.6, Math.min(0.6, subPulse + whoosh));
  }

  return out;
}

export function mixVoiceAndSfx(
  voice: Float32Array,
  sfx: Float32Array,
  targetDurationSec: number,
  sfxGain = 0.55
): Float32Array {
  const targetSamples = Math.max(TARGET_SAMPLE_RATE, Math.floor(targetDurationSec * TARGET_SAMPLE_RATE));
  const mixed = new Float32Array(targetSamples);
  for (let i = 0; i < targetSamples; i++) {
    const v = i < voice.length ? voice[i] * 1.15 : 0;
    const s = i < sfx.length ? sfx[i] * sfxGain : 0;
    mixed[i] = Math.max(-0.98, Math.min(0.98, v + s));
  }
  return mixed;
}

export function encodePcmToWavBlob(samples: Float32Array, sampleRate = TARGET_SAMPLE_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function synthesizeVoiceover(params: {
  text: string;
  voiceId: string;
  templateId?: string;
  rateMultiplier?: number;
  pitchMultiplier?: number;
  signal?: AbortSignal;
}): Promise<VoiceAudioResult> {
  const profile = VOICE_PROFILES.find((v) => v.id === params.voiceId) ?? VOICE_PROFILES[0];
  const finalRate = Math.max(0.7, Math.min(1.45, (params.rateMultiplier ?? 1.0) * (profile.speechRate / 1.0)));

  const ttsResult = await synthesizeTtsAudio({
    text: params.text,
    voiceId: params.voiceId,
    templateId: params.templateId ?? 'product_launch',
    signal: params.signal,
  });

  const segments =
    Array.isArray(ttsResult.audioSegments) && ttsResult.audioSegments.length > 0
      ? ttsResult.audioSegments
      : [ttsResult.audioBase64];

  let channelData: Float32Array;
  let sourceSampleRate: number;

  if (segments.length === 1) {
    const audioBytes = base64ToArrayBuffer(segments[0]);
    const directDecoded = tryDecodeWavOrPcm(audioBytes, ttsResult.mimeType);
    if (directDecoded && directDecoded.samples.length > 0) {
      channelData = directDecoded.samples;
      sourceSampleRate = directDecoded.sampleRate;
    } else {
      const decodeCtx = new AudioContext();
      try {
        const decoded = await decodeCtx.decodeAudioData(audioBytes);
        channelData = decoded.getChannelData(0);
        sourceSampleRate = decoded.sampleRate;
      } finally {
        await decodeCtx.close().catch(() => {});
      }
    }
  } else {
    const decodeCtx = new AudioContext();
    try {
      const decodedChunks: Float32Array[] = [];
      let detectedRate = 24000;
      for (const segB64 of segments) {
        const segBytes = base64ToArrayBuffer(segB64);
        const direct = tryDecodeWavOrPcm(segBytes, ttsResult.mimeType);
        if (direct && direct.samples.length > 0) {
          decodedChunks.push(direct.samples);
          detectedRate = direct.sampleRate;
        } else {
          const decoded = await decodeCtx.decodeAudioData(segBytes);
          detectedRate = decoded.sampleRate;
          decodedChunks.push(new Float32Array(decoded.getChannelData(0)));
        }
      }
      const gapSamples = Math.floor(detectedRate * 0.085);
      const totalLen =
        decodedChunks.reduce((acc, c) => acc + c.length, 0) +
        Math.max(0, decodedChunks.length - 1) * gapSamples;
      const merged = new Float32Array(totalLen);
      let cursor = 0;
      for (let i = 0; i < decodedChunks.length; i++) {
        merged.set(decodedChunks[i], cursor);
        cursor += decodedChunks[i].length;
        if (i < decodedChunks.length - 1) {
          cursor += gapSamples;
        }
      }
      channelData = merged;
      sourceSampleRate = detectedRate;
    } finally {
      await decodeCtx.close().catch(() => {});
    }
  }

  // Apply subtle speaker pitch & speed adjustment through resampling factor
  const profilePitchMod = 1 + (profile.pitch - 1) * 0.4;
  const pitchShift = Math.max(0.85, Math.min(1.2, (params.pitchMultiplier ?? 1.0) * profilePitchMod));
  const combinedRate = Math.max(0.72, Math.min(1.4, finalRate * (1 + (pitchShift - 1) * 0.25)));
  const resampled = resampleFloat32(channelData, sourceSampleRate, TARGET_SAMPLE_RATE, combinedRate);
  const mastered = masterVoicePcm(resampled);
  const durationSeconds = mastered.length / TARGET_SAMPLE_RATE;

  return {
    samples44kMono: mastered,
    durationSeconds,
    usedTts: true,
  };
}

export async function generateStandaloneVoiceoverFile(params: {
  text: string;
  voiceId: string;
  templateId: string;
  pitchMultiplier: number;
  rateMultiplier: number;
  includeSfxBed: boolean;
  signal?: AbortSignal;
}): Promise<VoiceoverFileResult> {
  let templateRateMod = 1.02;
  let templatePitchMod = 1.0;
  if (params.templateId === 'sale_announcement' || params.templateId === 'flash_viral_reel') {
    templateRateMod = 1.06;
    templatePitchMod = 1.02;
  } else if (params.templateId === 'luxury_brand') {
    templateRateMod = 0.92;
    templatePitchMod = 0.96;
  } else if (params.templateId === 'ugc_customer_review') {
    templateRateMod = 1.0;
    templatePitchMod = 1.0;
  }

  const voiceResult = await synthesizeVoiceover({
    text: params.text,
    voiceId: params.voiceId,
    templateId: params.templateId,
    rateMultiplier: Math.max(0.7, Math.min(1.4, params.rateMultiplier * templateRateMod)),
    pitchMultiplier: Math.max(0.7, Math.min(1.4, params.pitchMultiplier * templatePitchMod)),
    signal: params.signal,
  });

  const finalPcm = params.includeSfxBed
    ? mixVoiceAndSfx(
        voiceResult.samples44kMono,
        generateSoundEffectsBed(voiceResult.durationSeconds),
        voiceResult.durationSeconds,
        0.45
      )
    : voiceResult.samples44kMono;

  const wavBlob = encodePcmToWavBlob(finalPcm, TARGET_SAMPLE_RATE);
  const audioUrl = URL.createObjectURL(wavBlob);

  return {
    audioUrl,
    audioBlob: wavBlob,
    fileExtension: 'wav',
    durationSeconds: Math.round(voiceResult.durationSeconds * 10) / 10,
    usedTts: voiceResult.usedTts,
  };
}
