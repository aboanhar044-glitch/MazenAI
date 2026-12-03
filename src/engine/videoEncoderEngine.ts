import { analyzeProductImages, generateScriptAndDialogue } from '../ai/marketingAiClient';
import { MarketingRequest, MarketingScene } from '../data/studioModels';
import {
  TARGET_SAMPLE_RATE,
  generateSoundEffectsBed,
  mixVoiceAndSfx,
  synthesizeVoiceover,
} from './audioSynthesizer';
import {
  PreparedSceneVisuals,
  buildStaticOverlay,
  prepareSceneVisuals,
  renderFrame,
} from './storeOverlayRenderer';

export interface ProducedVideoResult {
  videoUrl: string;
  videoBlob: Blob;
  fileExtension: string;
  mimeType: string;
  durationSeconds: number;
  voiceoverScript: string;
  visualAnalysis: string;
  layoutMode: number;
  scenesCount: number;
}

const VIDEO_WIDTH = 720;
const VIDEO_HEIGHT = 1280;
const FPS = 20;

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function chooseSupportedVideoMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

function createSafeRecorder(stream: MediaStream, mimeType: string): MediaRecorder {
  try {
    return new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 2_400_000,
      audioBitsPerSecond: 128_000,
    });
  } catch {
    try {
      return new MediaRecorder(stream, { mimeType });
    } catch {
      return new MediaRecorder(stream);
    }
  }
}

async function ensureCairoFontLoaded() {
  try {
    await document.fonts.ready;
    await document.fonts.load('bold 34px Cairo');
  } catch {
    // Proceed with available fallback font if needed
  }
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('تم إلغاء عملية الإنتاج.', 'AbortError');
  }
}

export async function produceMarketingVideo(params: {
  request: MarketingRequest;
  onProgress: (progress: number, stage: string) => void;
  signal?: AbortSignal;
}): Promise<ProducedVideoResult> {
  const { request, onProgress, signal } = params;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('المتصفح الحالي لا يدعم ترميز الفيديو عبر MediaRecorder.');
  }

  throwIfAborted(signal);
  await ensureCairoFontLoaded();

  const loadedImages = (
    await Promise.all(request.images.map((item) => loadImageElement(item.dataUrl)))
  ).filter((img): img is HTMLImageElement => img !== null);

  throwIfAborted(signal);
  onProgress(18, 'تحليل صور المنتج بالذكاء الاصطناعي...');
  const visualContext = await analyzeProductImages({
    imageDataUrls: request.images.map((i) => i.dataUrl),
    productName: request.productName,
    extraNotes: request.extraNotes,
    template: request.selectedTemplate,
    signal,
  });

  throwIfAborted(signal);
  onProgress(38, 'تأليف السيناريو والحوار التسويقي...');
  const script = await generateScriptAndDialogue({
    request,
    visualContext,
    signal,
  });

  throwIfAborted(signal);
  onProgress(56, 'توليد التعليق الصوتي والمؤثرات الصوتية...');
  const voiceResult = await synthesizeVoiceover({
    text: script.fullVoiceover,
    voiceId: request.voiceId,
    templateId: request.selectedTemplate.id,
    signal,
  });

  throwIfAborted(signal);
  const requestedMax = Math.max(10, Math.min(60, request.durationSeconds));
  const totalDuration = Math.max(
    8,
    Math.min(
      60,
      Math.max(
        voiceResult.durationSeconds + 0.6,
        Math.min(requestedMax, voiceResult.durationSeconds + 1.5)
      )
    )
  );

  const sfxSamples = generateSoundEffectsBed(totalDuration);
  const mixedPcm = mixVoiceAndSfx(voiceResult.samples44kMono, sfxSamples, totalDuration);

  const parsedDisplayMode = Number.parseInt(request.displayModeId, 10);
  const baseLayout = Number.isNaN(parsedDisplayMode)
    ? Math.floor(Math.random() * 6)
    : ((parsedDisplayMode % 6) + 6) % 6;

  const scenes: MarketingScene[] =
    script.scenes.length > 0
      ? script.scenes
      : [
          {
            caption: request.productName,
            subBadge: request.storeName,
            aiMotionPrompt: request.productName,
          },
        ];

  onProgress(68, 'توليد المشاهد المتحركة وتصميم بطاقات المتجر...');

  const preparedScenes: Array<{
    visuals: PreparedSceneVisuals;
    overlay: HTMLCanvasElement;
    layoutMode: number;
  }> = scenes.map((scene, idx) => {
    const sourceImg = loadedImages.length > 0 ? loadedImages[idx % loadedImages.length] : null;
    const visuals = prepareSceneVisuals(sourceImg, VIDEO_WIDTH, VIDEO_HEIGHT);
    const layoutMode = baseLayout + idx;
    const overlay = buildStaticOverlay({
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
      caption: scene.caption,
      badgeText: scene.subBadge,
      storeName: request.storeName,
      phone: request.phone,
      address: request.address,
      layoutMode,
    });
    return { visuals, overlay, layoutMode };
  });

  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const sceneDuration = totalDuration / scenes.length;
  renderFrame({
    ctx,
    visuals: preparedScenes[0].visuals,
    overlay: preparedScenes[0].overlay,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    tLocal: 0,
    sceneDuration,
    layoutMode: preparedScenes[0].layoutMode,
  });

  const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const audioBuffer = audioCtx.createBuffer(1, mixedPcm.length, TARGET_SAMPLE_RATE);
  audioBuffer.getChannelData(0).set(mixedPcm);

  const audioSource = audioCtx.createBufferSource();
  audioSource.buffer = audioBuffer;
  const audioDest = audioCtx.createMediaStreamDestination();
  audioSource.connect(audioDest);

  const videoStream = canvas.captureStream(FPS);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const { mimeType, ext } = chooseSupportedVideoMimeType();
  const recorder = createSafeRecorder(combinedStream, mimeType);
  const resolvedMime = (recorder.mimeType || mimeType).split(';')[0];
  const resolvedExt = resolvedMime.includes('mp4') ? 'mp4' : ext;

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: resolvedMime }));
    };
    recorder.onerror = () => {
      reject(new Error('تعذر ترميز مسار الفيديو في المتصفح.'));
    };
  });

  let rafId = 0;
  let intervalId: number | null = null;
  let lastReportedScene = -1;

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (intervalId !== null) window.clearInterval(intervalId);
    try {
      audioSource.stop();
    } catch {
      // ignore
    }
    videoStream.getTracks().forEach((t) => t.stop());
    audioDest.stream.getTracks().forEach((t) => t.stop());
    void audioCtx.close().catch(() => {});
    for (const s of preparedScenes) {
      s.visuals.background.width = 0;
      s.visuals.background.height = 0;
      if (s.visuals.foreground) {
        s.visuals.foreground.width = 0;
        s.visuals.foreground.height = 0;
      }
      s.overlay.width = 0;
      s.overlay.height = 0;
    }
    canvas.width = 0;
    canvas.height = 0;
  };

  const onAbort = () => {
    try {
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      // ignore
    }
    cleanup();
  };
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    recorder.start(250);
    audioSource.start();
    const startTime = performance.now();

    await new Promise<void>((resolve, reject) => {
      const tick = () => {
        if (signal?.aborted) {
          reject(new DOMException('تم إلغاء عملية الإنتاج.', 'AbortError'));
          return;
        }
        const elapsedSec = (performance.now() - startTime) / 1000;
        if (elapsedSec >= totalDuration) {
          resolve();
          return;
        }
        const sceneIdx = Math.min(scenes.length - 1, Math.floor(elapsedSec / sceneDuration));
        const tLocal = elapsedSec - sceneIdx * sceneDuration;

        if (sceneIdx !== lastReportedScene) {
          lastReportedScene = sceneIdx;
          const pct = Math.min(
            94,
            70 + Math.round(((sceneIdx + 1) / Math.max(1, scenes.length)) * 22)
          );
          onProgress(pct, `معالجة المشهد ${sceneIdx + 1} من ${scenes.length}...`);
        }

        const active = preparedScenes[sceneIdx];
        renderFrame({
          ctx,
          visuals: active.visuals,
          overlay: active.overlay,
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          tLocal,
          sceneDuration,
          layoutMode: active.layoutMode,
        });

        rafId = requestAnimationFrame(tick);
      };

      intervalId = window.setInterval(() => {
        if (signal?.aborted) return;
        const elapsedSec = (performance.now() - startTime) / 1000;
        if (elapsedSec >= totalDuration) {
          resolve();
        }
      }, 150);

      rafId = requestAnimationFrame(tick);
    });

    throwIfAborted(signal);
    onProgress(96, 'دمج الصوت والمؤثرات وإخراج ملف الفيديو النهائي...');
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    const videoBlob = await recordingFinished;
    const videoUrl = URL.createObjectURL(videoBlob);

    onProgress(100, 'اكتمل إنتاج الفيديو بنجاح');

    return {
      videoUrl,
      videoBlob,
      fileExtension: resolvedExt,
      mimeType: resolvedMime,
      durationSeconds: Math.round(totalDuration * 10) / 10,
      voiceoverScript: script.fullVoiceover,
      visualAnalysis: visualContext,
      layoutMode: baseLayout,
      scenesCount: scenes.length,
    };
  } finally {
    signal?.removeEventListener('abort', onAbort);
    cleanup();
  }
}
