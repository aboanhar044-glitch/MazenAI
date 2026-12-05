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

export type AmbientBedMode = 'none' | 'soft_pad' | 'soft_chime';

export function generateSoundEffectsBed(
  durationSec: number,
  mode: AmbientBedMode = 'soft_pad'
): Float32Array {
  const totalSamples = Math.max(TARGET_SAMPLE_RATE, Math.floor(durationSec * TARGET_SAMPLE_RATE));
  const out = new Float32Array(totalSamples);
  if (mode === 'none') {
    return out;
  }

  const fadeEdge = Math.min(totalSamples / 4, Math.floor(0.8 * TARGET_SAMPLE_RATE));

  if (mode === 'soft_chime') {
    // Gentle warm harmonic bell chime at scene intervals (every 6 seconds) — zero noise
    const chimeNotes = [523.25, 659.25, 783.99, 587.33]; // C5, E5, G5, D5
    const intervalSec = 6.0;
    for (let c = 0; c * intervalSec < durationSec - 0.5; c++) {
      const startSample = Math.floor(c * intervalSec * TARGET_SAMPLE_RATE);
      const lenSamples = Math.min(totalSamples - startSample, Math.floor(2.2 * TARGET_SAMPLE_RATE));
      const f0 = chimeNotes[c % chimeNotes.length];
      for (let j = 0; j < lenSamples; j++) {
        const tLocal = j / TARGET_SAMPLE_RATE;
        const attack = Math.min(1, tLocal / 0.04);
        const decay = Math.exp(-tLocal * 2.1);
        const tone =
          0.7 * Math.sin(2 * Math.PI * f0 * tLocal) +
          0.25 * Math.sin(2 * Math.PI * f0 * 2.0 * tLocal) * Math.exp(-tLocal * 3.5);
        out[startSample + j] += 0.032 * attack * decay * tone;
      }
    }
    return out;
  }

  // 'soft_pad': ultra-smooth low-volume warm triad sine pad (C4-E4-G4)
  const padFreqs = [261.63, 329.63, 392.0];
  for (let i = 0; i < totalSamples; i++) {
    const t = i / TARGET_SAMPLE_RATE;
    const breath = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.14 * t);
    let edgeEnv = 1;
    if (i < fadeEdge) edgeEnv = i / fadeEdge;
    else if (totalSamples - 1 - i < fadeEdge) edgeEnv = (totalSamples - 1 - i) / fadeEdge;

    let sample = 0;
    for (let f = 0; f < padFreqs.length; f++) {
      sample += Math.sin(2 * Math.PI * padFreqs[f] * t);
    }
    out[i] = 0.014 * breath * edgeEnv * (sample / padFreqs.length);
  }

  return out;
}

export function mixVoiceAndSfx(
  voice: Float32Array,
  sfx: Float32Array,
  targetDurationSec: number,
  sfxGain = 0.65
): Float32Array {
  const targetSamples = Math.max(TARGET_SAMPLE_RATE, Math.floor(targetDurationSec * TARGET_SAMPLE_RATE));
  const mixed = new Float32Array(targetSamples);
  let voiceEnvelope = 0;

  for (let i = 0; i < targetSamples; i++) {
    const rawVoice = i < voice.length ? voice[i] : 0;
    const absV = Math.abs(rawVoice);
    // Smooth sidechain envelope so ambience ducks gently under speech
    voiceEnvelope = absV > voiceEnvelope ? voiceEnvelope * 0.96 + absV * 0.04 : voiceEnvelope * 0.9992;
    const duckFactor = Math.max(0.28, 1 - voiceEnvelope * 2.2);
    const v = rawVoice * 1.05;
    const s = i < sfx.length ? sfx[i] * sfxGain * duckFactor : 0;
    mixed[i] = Math.max(-0.96, Math.min(0.96, v + s));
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

function timeScaleWsola(
  input: Float32Array,
  sampleRate: number,
  speedRatio: number
): Float32Array {
  if (input.length === 0 || Math.abs(speedRatio - 1) < 0.015) {
    return input;
  }

  const winLen = Math.max(256, Math.round(sampleRate * 0.042));
  const synHop = Math.floor(winLen / 2);
  const analysisHop = Math.max(32, synHop * speedRatio);
  const searchRadius = Math.max(16, Math.round(sampleRate * 0.008));

  const targetLen = Math.max(winLen, Math.round(input.length / speedRatio));
  const output = new Float32Array(targetLen);
  const hann = new Float32Array(winLen);
  for (let i = 0; i < winLen; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / winLen));
  }

  // Copy initial half-window cleanly
  const firstCopy = Math.min(winLen, input.length, targetLen);
  for (let i = 0; i < firstCopy; i++) {
    output[i] = input[i] * hann[i];
  }

  let prevNaturalPos = Math.round(analysisHop);
  let outCursor = synHop;
  let step = 1;

  while (outCursor + winLen < targetLen) {
    const nominalPos = Math.round(step * analysisHop);
    const minSearch = Math.max(0, nominalPos - searchRadius);
    const maxSearch = Math.min(input.length - winLen - 1, nominalPos + searchRadius);

    let bestPos = Math.max(0, Math.min(input.length - winLen - 1, nominalPos));
    if (maxSearch > minSearch && prevNaturalPos + synHop + winLen < input.length) {
      let bestScore = -Infinity;
      const refStart = prevNaturalPos;
      for (let cand = minSearch; cand <= maxSearch; cand += 2) {
        let dot = 0;
        let energyRef = 0;
        let energyCand = 0;
        for (let k = 0; k < synHop; k += 4) {
          const r = input[refStart + k];
          const c = input[cand + k];
          dot += r * c;
          energyRef += r * r;
          energyCand += c * c;
        }
        const denom = Math.sqrt(energyRef * energyCand) + 1e-6;
        const score = dot / denom;
        if (score > bestScore) {
          bestScore = score;
          bestPos = cand;
        }
      }
    }

    for (let i = 0; i < winLen; i++) {
      output[outCursor + i] += input[bestPos + i] * hann[i];
    }

    prevNaturalPos = bestPos + synHop;
    outCursor += synHop;
    step += 1;
  }

  return output;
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
  const finalRate = Math.max(0.7, Math.min(1.45, (params.rateMultiplier ?? 1.0) * profile.speechRate));
  const finalPitch = Math.max(0.75, Math.min(1.3, (params.pitchMultiplier ?? 1.0) * profile.pitch));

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

  // Step 1: resample at finalPitch to shift vocal pitch cleanly
  const pitchShifted = resampleFloat32(channelData, sourceSampleRate, TARGET_SAMPLE_RATE, finalPitch);
  // Step 2: WSOLA time-scale so playback speed matches finalRate independently of pitch
  const tempoAdjusted = timeScaleWsola(pitchShifted, TARGET_SAMPLE_RATE, finalRate / finalPitch);
  const mastered = masterVoicePcm(tempoAdjusted);
  const durationSeconds = mastered.length / TARGET_SAMPLE_RATE;

  return {
    samples44kMono: mastered,
    durationSeconds,
    usedTts: true,
  };
}

const previewAudioCache = new Map<string, string>();

export async function generateVoicePreviewAudioUrl(params: {
  voiceId: string;
  signal?: AbortSignal;
}): Promise<string> {
  const cached = previewAudioCache.get(params.voiceId);
  if (cached) return cached;

  const profile = VOICE_PROFILES.find((v) => v.id === params.voiceId) ?? VOICE_PROFILES[0];
  const voiceResult = await synthesizeVoiceover({
    text: profile.sampleText,
    voiceId: profile.id,
    templateId: 'product_launch',
    signal: params.signal,
  });

  const wavBlob = encodePcmToWavBlob(voiceResult.samples44kMono, TARGET_SAMPLE_RATE);
  const audioUrl = URL.createObjectURL(wavBlob);
  previewAudioCache.set(params.voiceId, audioUrl);
  return audioUrl;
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
