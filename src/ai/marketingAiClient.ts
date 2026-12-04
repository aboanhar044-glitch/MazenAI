import { MarketingRequest, MarketingScript, MarketingTemplate } from '../data/studioModels';

function isGeminiSupportedImageDataUrl(dataUrl: string): boolean {
  return /^data:image\/(?:jpeg|png|webp);base64,/i.test(dataUrl);
}

async function scaleImageDataUrl(dataUrl: string, maxDim = 512): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w <= maxDim && h <= maxDim && isGeminiSupportedImageDataUrl(dataUrl)) {
        resolve(dataUrl);
        return;
      }
      if (!w || !h) {
        resolve(dataUrl);
        return;
      }
      const scale = maxDim / Math.max(w, h);
      const nw = Math.max(1, Math.round(w * scale));
      const nh = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = nw;
      canvas.height = nh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, nw, nh);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(payload.error || `خطأ في الاتصال بالخادم (${res.status}).`);
  }
  return payload;
}

export async function analyzeProductImages(params: {
  imageDataUrls: string[];
  productName: string;
  extraNotes: string;
  template: MarketingTemplate;
  signal?: AbortSignal;
}): Promise<string> {
  const sampleImages = await Promise.all(
    params.imageDataUrls.slice(0, 2).map((url) => scaleImageDataUrl(url, 512))
  );

  if (sampleImages.length === 0) {
    return `Product: ${params.productName}. Template: ${params.template.title}. Scene idea: ${params.extraNotes}`.trim();
  }

  const data = await postJson<{ visualContext: string }>(
    '/api/ai/analyze-images',
    {
      images: sampleImages,
      productName: params.productName,
      extraNotes: params.extraNotes,
      template: {
        title: params.template.title,
        subtitle: params.template.subtitle,
      },
    },
    params.signal
  );

  return data.visualContext;
}

export async function generateScriptAndDialogue(params: {
  request: MarketingRequest;
  visualContext: string;
  signal?: AbortSignal;
}): Promise<MarketingScript> {
  const { request, visualContext, signal } = params;
  return postJson<MarketingScript>(
    '/api/ai/generate-script',
    {
      request: {
        storeName: request.storeName,
        phone: request.phone,
        address: request.address,
        productName: request.productName,
        productDetails: request.productDetails,
        videoStyle: request.videoStyle,
        storeNeed: request.storeNeed,
        durationSeconds: request.durationSeconds,
        extraNotes: request.extraNotes,
        cutoutEnabled: request.cutoutEnabled,
        selectedSceneTypes: request.selectedSceneTypes,
        selectedTemplate: {
          id: request.selectedTemplate.id,
          category: request.selectedTemplate.category,
          title: request.selectedTemplate.title,
          subtitle: request.selectedTemplate.subtitle,
          promptDirective: request.selectedTemplate.promptDirective,
        },
      },
      visualContext,
      variationSeed: Date.now() + Math.floor(Math.random() * 10000),
    },
    signal
  );
}

export async function generateVoiceoverCopyForTemplate(params: {
  template: MarketingTemplate;
  storeName: string;
  productName: string;
  productDetails: string;
  phone: string;
  address: string;
  durationSeconds: number;
  signal?: AbortSignal;
}): Promise<string> {
  const data = await postJson<{ copy: string }>(
    '/api/ai/voiceover-copy',
    {
      template: {
        id: params.template.id,
        category: params.template.category,
        title: params.template.title,
        subtitle: params.template.subtitle,
        promptDirective: params.template.promptDirective,
      },
      storeName: params.storeName,
      productName: params.productName,
      productDetails: params.productDetails,
      phone: params.phone,
      address: params.address,
      durationSeconds: params.durationSeconds,
      variationSeed: Date.now() + Math.floor(Math.random() * 10000),
    },
    params.signal
  );
  return data.copy;
}

export async function synthesizeTtsAudio(params: {
  text: string;
  voiceId: string;
  templateId: string;
  signal?: AbortSignal;
}): Promise<{ audioBase64: string; audioSegments?: string[]; mimeType: string }> {
  return postJson<{ audioBase64: string; audioSegments?: string[]; mimeType: string }>(
    '/api/ai/tts',
    {
      text: params.text,
      voiceId: params.voiceId,
      templateId: params.templateId,
    },
    params.signal
  );
}
