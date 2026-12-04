import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateVoiceoverCopyForTemplate } from '../ai/marketingAiClient';
import {
  MARKETING_TEMPLATES,
  STORE_DISPLAY_MODES,
  VOICE_PROFILES,
  getAllVideoStyles,
  renderTemplateVoiceoverCopy,
} from '../data/presetsCatalog';
import {
  MarketingRequest,
  MarketingTemplate,
  ProductImageItem,
  ProductionState,
  StudioFormState,
  TemplateCategory,
  VoiceOverState,
} from '../data/studioModels';
import { generateStandaloneVoiceoverFile } from '../engine/audioSynthesizer';
import { generateProductCutoutPreview } from '../engine/productCutoutEngine';
import { produceMarketingVideo } from '../engine/videoEncoderEngine';

const initialTemplate = MARKETING_TEMPLATES[0];

const INITIAL_FORM_STATE: StudioFormState = {
  selectedTemplate: initialTemplate,
  storeName: '',
  phone: '',
  address: '',
  displayModeId: STORE_DISPLAY_MODES[0].id,
  productName: '',
  productDetails: '',
  images: [],
  cutoutEnabled: true,
  cutoutSensitivity: 0.5,
  selectedSceneTypes: [],
  videoStyle: initialTemplate.defaultVideoStyle,
  storeNeed: initialTemplate.defaultStoreNeed,
  voiceId: VOICE_PROFILES[0].id,
  durationSeconds: initialTemplate.recommendedDuration,
  extraNotes: '',
  voiceoverCopy: renderTemplateVoiceoverCopy({
    template: initialTemplate,
    storeName: '',
    productName: '',
    productDetails: '',
    phone: '',
    address: '',
  }),
  voiceSpeechRate: 1.0,
  voicePitch: 1.0,
  includeVoiceoverSfx: true,
  isAiCopyGenerating: false,
  isSavingAudioToDevice: false,
  audioActionFeedback: null,
  validationError: null,
  actionFeedback: null,
  isSavingToGallery: false,
};

function readAndNormalizeImage(file: File, maxDim = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error(`تعذر قراءة أبعاد الصورة: ${file.name}`));
          return;
        }
        if (w <= maxDim && h <= maxDim && file.type === 'image/jpeg') {
          resolve(rawDataUrl);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, 0.9));
      };
      img.onerror = () => reject(new Error(`تعذر تحميل الصورة: ${file.name}`));
      img.src = rawDataUrl;
    };
    reader.onerror = () => reject(new Error(`تعذر قراءة الملف: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function sanitizeFileName(name: string, fallback: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9_\-\u0600-\u06FF ]/g, '_').trim();
  return cleaned || fallback;
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const SYNCED_FIELDS = new Set<keyof StudioFormState>([
  'storeName',
  'productName',
  'productDetails',
  'phone',
  'address',
]);

export function useStudioStore() {
  const [formState, setFormState] = useState<StudioFormState>(INITIAL_FORM_STATE);
  const [productionState, setProductionState] = useState<ProductionState>({ status: 'idle' });
  const [voiceOverState, setVoiceOverState] = useState<VoiceOverState>({ status: 'idle' });

  const allStyles = useMemo(() => getAllVideoStyles(), []);
  const templates = MARKETING_TEMPLATES;

  const isVoiceoverCopyDirtyRef = useRef(false);
  const videoAbortRef = useRef<AbortController | null>(null);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const copyAbortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const formStateRef = useRef(formState);
  formStateRef.current = formState;

  const productionUrlRef = useRef<string | null>(null);
  const voiceUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      videoAbortRef.current?.abort();
      voiceAbortRef.current?.abort();
      copyAbortRef.current?.abort();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (productionUrlRef.current) URL.revokeObjectURL(productionUrlRef.current);
      if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
    };
  }, []);

  // Re-generate cutout previews smoothly if user adjusts cutout sensitivity
  useEffect(() => {
    if (!formState.cutoutEnabled || formState.images.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const snapshot = formStateRef.current.images;
        const sensitivity = formStateRef.current.cutoutSensitivity;
        const updated = await Promise.all(
          snapshot.map(async (item) => {
            try {
              const res = await generateProductCutoutPreview(item.dataUrl, sensitivity);
              return { ...item, cutoutPreviewUrl: res.previewDataUrl };
            } catch {
              return item;
            }
          })
        );
        if (cancelled) return;
        setFormState((prev) => ({
          ...prev,
          images: prev.images.map((cur) => {
            const match = updated.find((u) => u.id === cur.id);
            return match ? { ...cur, cutoutPreviewUrl: match.cutoutPreviewUrl } : cur;
          }),
        }));
      })();
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [formState.cutoutSensitivity, formState.cutoutEnabled, formState.images.length]);

  const selectTemplate = useCallback((template: MarketingTemplate, applyDefaults = true) => {
    copyAbortRef.current?.abort();
    isVoiceoverCopyDirtyRef.current = false;
    setFormState((prev) => {
      const renderedCopy = renderTemplateVoiceoverCopy({
        template,
        storeName: prev.storeName,
        productName: prev.productName,
        productDetails: prev.productDetails,
        phone: prev.phone,
        address: prev.address,
      });
      if (applyDefaults) {
        return {
          ...prev,
          selectedTemplate: template,
          videoStyle: template.defaultVideoStyle,
          storeNeed: template.defaultStoreNeed,
          durationSeconds: template.recommendedDuration,
          voiceoverCopy: renderedCopy,
          validationError: null,
          audioActionFeedback: null,
        };
      }
      return {
        ...prev,
        selectedTemplate: template,
        voiceoverCopy: renderedCopy,
        validationError: null,
      };
    });
  }, []);

  const copyVariationCounterRef = useRef(0);

  const refreshVoiceoverCopyFromTemplate = useCallback(() => {
    isVoiceoverCopyDirtyRef.current = false;
    copyVariationCounterRef.current += 1;
    const variationIdx = copyVariationCounterRef.current;
    setFormState((prev) => ({
      ...prev,
      voiceoverCopy: renderTemplateVoiceoverCopy({
        template: prev.selectedTemplate,
        storeName: prev.storeName,
        productName: prev.productName,
        productDetails: prev.productDetails,
        phone: prev.phone,
        address: prev.address,
        variationIndex: variationIdx,
      }),
      audioActionFeedback: null,
    }));
  }, []);

  const updateField = useCallback(
    <K extends keyof StudioFormState>(key: K, value: StudioFormState[K]) => {
      if (key === 'voiceoverCopy') {
        isVoiceoverCopyDirtyRef.current = true;
      }
      setFormState((prev) => {
        const next: StudioFormState = {
          ...prev,
          [key]: value,
          validationError: null,
        };
        if (SYNCED_FIELDS.has(key) && !isVoiceoverCopyDirtyRef.current) {
          next.voiceoverCopy = renderTemplateVoiceoverCopy({
            template: next.selectedTemplate,
            storeName: next.storeName,
            productName: next.productName,
            productDetails: next.productDetails,
            phone: next.phone,
            address: next.address,
          });
        }
        return next;
      });
    },
    []
  );

  const addImages = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileArray.length === 0) {
      setFormState((prev) => ({
        ...prev,
        validationError: 'يرجى اختيار ملفات صور صالحة (JPG / PNG / WebP).',
      }));
      return;
    }

    const currentCount = formStateRef.current.images.length;
    const remainingSlots = Math.max(0, 8 - currentCount);
    if (remainingSlots === 0) {
      setFormState((prev) => ({
        ...prev,
        validationError: 'تم الوصول للحد الأقصى (8 صور). احذف صورة لإضافة أخرى.',
      }));
      return;
    }

    const toProcess = fileArray.slice(0, remainingSlots);

    try {
      const sensitivity = formStateRef.current.cutoutSensitivity;
      const newItems: ProductImageItem[] = await Promise.all(
        toProcess.map(async (file, idx) => {
          const dataUrl = await readAndNormalizeImage(file, 1440);
          let cutoutPreviewUrl: string | undefined;
          try {
            const cutoutRes = await generateProductCutoutPreview(dataUrl, sensitivity);
            cutoutPreviewUrl = cutoutRes.previewDataUrl;
          } catch {
            cutoutPreviewUrl = undefined;
          }
          return {
            id: `${Date.now()}_${idx}_${file.name}`,
            name: file.name,
            previewUrl: dataUrl,
            dataUrl,
            cutoutPreviewUrl,
          };
        })
      );

      setFormState((prev) => ({
        ...prev,
        images: [...prev.images, ...newItems].slice(0, 8),
        validationError: null,
      }));
    } catch (err) {
      setFormState((prev) => ({
        ...prev,
        validationError:
          err instanceof Error ? err.message : 'تعذر تحميل إحدى الصور المختارة.',
      }));
    }
  }, []);

  const removeImage = useCallback((id: string) => {
    setFormState((prev) => ({
      ...prev,
      images: prev.images.filter((img) => img.id !== id),
    }));
  }, []);

  const generateVoiceoverCopyWithAi = useCallback(async () => {
    const state = formStateRef.current;
    if (state.isAiCopyGenerating) return;

    copyAbortRef.current?.abort();
    const controller = new AbortController();
    copyAbortRef.current = controller;

    setFormState((prev) => ({
      ...prev,
      isAiCopyGenerating: true,
      audioActionFeedback: null,
    }));

    try {
      const aiCopy = await generateVoiceoverCopyForTemplate({
        template: state.selectedTemplate,
        storeName: state.storeName,
        productName: state.productName,
        productDetails: state.productDetails,
        phone: state.phone,
        address: state.address,
        durationSeconds: state.durationSeconds,
        signal: controller.signal,
      });

      isVoiceoverCopyDirtyRef.current = true;
      setFormState((prev) => ({
        ...prev,
        voiceoverCopy: aiCopy,
        isAiCopyGenerating: false,
        audioActionFeedback: `تم توليد نص صوتي احترافي متوافق مع قالب (${state.selectedTemplate.title}).`,
      }));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setFormState((prev) => ({ ...prev, isAiCopyGenerating: false }));
        return;
      }
      setFormState((prev) => ({
        ...prev,
        isAiCopyGenerating: false,
        audioActionFeedback:
          err instanceof Error ? err.message : 'تعذر توليد النص عبر Gemini.',
      }));
    }
  }, []);

  const generateVoiceoverAudioFile = useCallback(async () => {
    const state = formStateRef.current;
    const copy = state.voiceoverCopy.trim();
    if (!copy) {
      setVoiceOverState({
        status: 'error',
        message: 'يرجى كتابة أو توليد نص التعليق الصوتي أولاً.',
      });
      return;
    }

    voiceAbortRef.current?.abort();
    const controller = new AbortController();
    voiceAbortRef.current = controller;

    setFormState((prev) => ({ ...prev, audioActionFeedback: null }));
    setVoiceOverState({
      status: 'generating',
      stage: 'جاري تشغيل محرك النطق الذكي ومعالجة الصوت...',
    });

    try {
      const result = await generateStandaloneVoiceoverFile({
        text: copy,
        voiceId: state.voiceId,
        templateId: state.selectedTemplate.id,
        pitchMultiplier: state.voicePitch,
        rateMultiplier: state.voiceSpeechRate,
        includeSfxBed: state.includeVoiceoverSfx,
        signal: controller.signal,
      });

      if (voiceUrlRef.current) URL.revokeObjectURL(voiceUrlRef.current);
      voiceUrlRef.current = result.audioUrl;

      const voiceLabel =
        VOICE_PROFILES.find((v) => v.id === state.voiceId)?.label ?? state.voiceId;

      setVoiceOverState({
        status: 'ready',
        audioUrl: result.audioUrl,
        audioBlob: result.audioBlob,
        fileExtension: result.fileExtension,
        durationSeconds: result.durationSeconds,
        usedTtsEngine: result.usedTts,
        voiceLabel,
        templateTitle: state.selectedTemplate.title,
        includeSfx: state.includeVoiceoverSfx,
        copyUsed: copy,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setVoiceOverState({
        status: 'error',
        message: err instanceof Error ? err.message : 'تعذر توليد ملف التعليق الصوتي.',
      });
    }
  }, []);

  const saveVoiceoverAudioToDevice = useCallback(() => {
    if (voiceOverState.status !== 'ready') return;
    const nameHint = sanitizeFileName(
      formStateRef.current.productName || voiceOverState.templateTitle,
      'MarketingVoiceover'
    );
    const filename = `${nameHint}_${Date.now()}.${voiceOverState.fileExtension}`;
    triggerBlobDownload(voiceOverState.audioBlob, filename);
    setFormState((prev) => ({
      ...prev,
      audioActionFeedback: `تم تنزيل الملف الصوتي بنجاح: ${filename}`,
    }));
  }, [voiceOverState]);

  const shareVoiceoverAudio = useCallback(async () => {
    if (voiceOverState.status !== 'ready') return;
    const nameHint = sanitizeFileName(
      formStateRef.current.productName || voiceOverState.templateTitle,
      'MarketingVoiceover'
    );
    const filename = `${nameHint}.${voiceOverState.fileExtension}`;
    const file = new File([voiceOverState.audioBlob], filename, {
      type: voiceOverState.audioBlob.type || 'audio/wav',
    });

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: 'ملف التعليق الصوتي التسويقي',
          files: [file],
        });
        return;
      } catch {
        // User cancelled or share unsupported, fall back to download
      }
    }
    triggerBlobDownload(voiceOverState.audioBlob, filename);
    setFormState((prev) => ({
      ...prev,
      audioActionFeedback: `تم تجهيز وتنزيل الملف الصوتي للمشاركة: ${filename}`,
    }));
  }, [voiceOverState]);

  const validateForm = (state: StudioFormState): string | null => {
    const isCollection = state.selectedTemplate.category === TemplateCategory.COLLECTION;
    if (!state.storeName.trim()) return 'يرجى إدخال اسم المتجر أو الشركة.';
    if (!state.phone.trim()) return 'يرجى إدخال رقم التواصل أو الواتساب.';
    if (!state.address.trim()) return 'يرجى إدخال عنوان المتجر أو الفرع.';
    if (!state.productName.trim()) {
      return isCollection
        ? 'يرجى إدخال موضوع المديونية أو اسم الفاتورة/الحساب.'
        : 'يرجى إدخال اسم أو نوع المنتج.';
    }
    if (!state.productDetails.trim()) {
      return isCollection
        ? 'يرجى كتابة تفاصيل المبلغ المستحق وطريقة السداد.'
        : 'يرجى كتابة وصف ومميزات المنتج.';
    }
    if (!isCollection && state.images.length === 0) {
      return 'يرجى اختيار صورة واحدة على الأقل للمنتج.';
    }
    return null;
  };

  const generateVideo = useCallback(async (): Promise<boolean> => {
    const state = formStateRef.current;
    const error = validateForm(state);
    if (error) {
      setFormState((prev) => ({ ...prev, validationError: error }));
      return false;
    }

    videoAbortRef.current?.abort();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);

    const controller = new AbortController();
    videoAbortRef.current = controller;
    elapsedRef.current = 0;

    const request: MarketingRequest = {
      storeName: state.storeName.trim(),
      phone: state.phone.trim(),
      address: state.address.trim(),
      displayModeId: state.displayModeId,
      productName: state.productName.trim(),
      productDetails: state.productDetails.trim(),
      images: state.images,
      videoStyle: state.videoStyle,
      storeNeed: state.storeNeed,
      voiceId: state.voiceId,
      durationSeconds: state.durationSeconds,
      extraNotes: state.extraNotes.trim(),
      selectedTemplate: state.selectedTemplate,
      cutoutEnabled: state.cutoutEnabled,
      cutoutSensitivity: state.cutoutSensitivity,
      selectedSceneTypes: state.selectedSceneTypes,
    };

    setFormState((prev) => ({ ...prev, validationError: null, actionFeedback: null }));
    setProductionState({
      status: 'processing',
      progress: 8,
      stage: 'تم استلام الطلب وبدء تجهيز المشاهد...',
      elapsedSeconds: 0,
    });

    timerRef.current = window.setInterval(() => {
      elapsedRef.current += 1;
      setProductionState((prev) =>
        prev.status === 'processing'
          ? { ...prev, elapsedSeconds: elapsedRef.current }
          : prev
      );
    }, 1000);

    try {
      const result = await produceMarketingVideo({
        request,
        signal: controller.signal,
        onProgress: (progress, stage) => {
          setProductionState({
            status: 'processing',
            progress,
            stage,
            elapsedSeconds: elapsedRef.current,
          });
        },
      });

      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (productionUrlRef.current) URL.revokeObjectURL(productionUrlRef.current);
      productionUrlRef.current = result.videoUrl;

      setProductionState({
        status: 'completed',
        videoUrl: result.videoUrl,
        videoBlob: result.videoBlob,
        fileExtension: result.fileExtension,
        mimeType: result.mimeType,
        durationSeconds: result.durationSeconds,
        voiceoverScript: result.voiceoverScript,
        visualAnalysis: result.visualAnalysis,
        layoutMode: result.layoutMode,
        scenesCount: result.scenesCount,
      });
      return true;
    } catch (err) {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setProductionState({ status: 'idle' });
        return false;
      }
      setProductionState({
        status: 'error',
        message: err instanceof Error ? err.message : 'تعذر إتمام إنتاج الفيديو.',
        elapsedSeconds: elapsedRef.current,
      });
      return false;
    }
  }, []);

  const cancelGeneration = useCallback(() => {
    videoAbortRef.current?.abort();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setProductionState({ status: 'idle' });
  }, []);

  const saveCompletedVideoToDevice = useCallback(() => {
    if (productionState.status !== 'completed') return;
    const cleanName = sanitizeFileName(formStateRef.current.productName, 'MarketingStudio');
    const filename = `${cleanName}_${Date.now()}.${productionState.fileExtension}`;
    triggerBlobDownload(productionState.videoBlob, filename);
    setFormState((prev) => ({
      ...prev,
      actionFeedback: `تم حفظ الفيديو بنجاح: ${filename}`,
    }));
  }, [productionState]);

  const shareCompletedVideo = useCallback(async () => {
    if (productionState.status !== 'completed') return;
    const cleanName = sanitizeFileName(formStateRef.current.productName, 'MarketingStudio');
    const filename = `${cleanName}.${productionState.fileExtension}`;
    const file = new File([productionState.videoBlob], filename, {
      type: productionState.mimeType,
    });

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: 'الفيديو التسويقي',
          files: [file],
        });
        return;
      } catch {
        // fallback to download
      }
    }
    triggerBlobDownload(productionState.videoBlob, filename);
    setFormState((prev) => ({
      ...prev,
      actionFeedback: `تم تنزيل الفيديو للمشاركة: ${filename}`,
    }));
  }, [productionState]);

  return {
    formState,
    productionState,
    voiceOverState,
    allStyles,
    templates,
    selectTemplate,
    refreshVoiceoverCopyFromTemplate,
    updateField,
    addImages,
    removeImage,
    generateVoiceoverCopyWithAi,
    generateVoiceoverAudioFile,
    saveVoiceoverAudioToDevice,
    shareVoiceoverAudio,
    generateVideo,
    cancelGeneration,
    saveCompletedVideoToDevice,
    shareCompletedVideo,
  };
}
