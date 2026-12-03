import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEXT_VISION_MODEL = 'gemini-4-hydrogen';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'مفتاح Gemini API غير مضبوط في إعدادات الخادم (GEMINI_API_KEY). يرجى إضافته من Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        msg.includes('GEMINI_API_KEY') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('404');
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastError;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function formatGeminiError(err: unknown, fallbackArabic: string): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'مفتاح Gemini API غير صالح أو يفتقر للصلاحيات. يرجى التحقق من Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الاستخدام المسموح حالياً لخدمة Gemini. يرجى المحاولة بعد قليل.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'النموذج المطلوب غير متاح حالياً في واجهة Gemini API.',
    };
  }
  return {
    status: 500,
    message: `${fallbackArabic}: ${raw || 'خطأ غير معروف'}`,
  };
}

interface VoiceTtsMapping {
  voiceName: string;
  style: string;
}

const VOICE_TTS_MAP: Record<string, VoiceTtsMapping> = {
  'ar-SA-HamedNeural': {
    voiceName: 'Fenrir',
    style: 'Enthusiastic, persuasive Saudi Gulf Arabic male commercial narrator',
  },
  'ar-SA-ZariyahNeural': {
    voiceName: 'Kore',
    style: 'Clear, engaging Saudi Gulf Arabic female commercial narrator',
  },
  'ar-EG-ShakirNeural': {
    voiceName: 'Puck',
    style: 'Energetic, friendly Egyptian Arabic male commercial host',
  },
  'ar-EG-SalmaNeural': {
    voiceName: 'Zephyr',
    style: 'Warm, natural Egyptian Arabic female commercial narrator',
  },
  'ar-AE-HamdanNeural': {
    voiceName: 'Charon',
    style: 'Confident, luxurious Emirati Gulf Arabic male brand voice',
  },
  'ar-JO-TaimNeural': {
    voiceName: 'Charon',
    style: 'Clear, articulate Modern Standard Arabic male presenter',
  },
  'ar-LB-RamiNeural': {
    voiceName: 'Puck',
    style: 'Modern, smooth Levantine Arabic male commercial narrator',
  },
  'ar-QA-AmalNeural': {
    voiceName: 'Kore',
    style: 'Refined, expressive Qatari Gulf Arabic female narrator',
  },
};

const TEMPLATE_TTS_STYLE: Record<string, string> = {
  product_launch: 'exciting product launch tone with confident pacing',
  sale_announcement: 'urgent high-energy promotional sale tone',
  flash_viral_reel: 'fast-paced punchy social reel energy',
  ugc_customer_review: 'authentic warm friend-to-friend recommendation tone',
  problem_solution: 'empathetic problem-solving then reassuring confident tone',
  luxury_brand: 'calm, refined, luxurious brand storytelling pace',
  fast_delivery_service: 'helpful, trustworthy, reassuring customer service tone',
  seasonal_event: 'warm celebratory festive commercial tone',
};

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/analyze-images', async (req: Request, res: Response) => {
    try {
      const { images, productName, extraNotes, template } = req.body as {
        images?: string[];
        productName?: string;
        extraNotes?: string;
        template?: { title?: string; subtitle?: string };
      };

      const safeImages = Array.isArray(images)
        ? images.slice(0, 2).map(parseDataUrl).filter((x): x is { mimeType: string; data: string } => x !== null)
        : [];

      if (safeImages.length === 0) {
        res.json({
          visualContext: `Product: ${productName ?? ''}. Template: ${template?.title ?? ''}. Scene idea: ${extraNotes ?? ''}`.trim(),
        });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        'Analyze the uploaded product image(s) carefully for a 9:16 vertical commercial video.',
        `Product name: ${productName ?? ''}`,
        `Marketing template: ${template?.title ?? ''} (${template?.subtitle ?? ''})`,
        `User scene / notes: ${extraNotes?.trim() ? extraNotes.trim() : 'None'}`,
        '',
        'Describe concisely in English:',
        '1. Exact visual appearance of the product (type, shape, dominant colors, any visible labels/logos/style).',
        '2. Best realistic commercial scenes and angles that fit the product, the marketing template goal, and user notes.',
        'Keep it factual to the image.',
      ].join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: prompt },
        ...safeImages.map((parsed) => ({ inlineData: parsed })),
      ];

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: TEXT_VISION_MODEL,
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({ error: 'لم يُعد نموذج الذكاء الاصطناعي وصفاً بصرياً للمنتج.' });
        return;
      }

      res.json({ visualContext: text });
    } catch (err) {
      const { status, message } = formatGeminiError(err, 'تعذر تحليل صور المنتج بالذكاء الاصطناعي');
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/generate-script', async (req: Request, res: Response) => {
    try {
      const { request, visualContext } = req.body as {
        request?: {
          storeName?: string;
          phone?: string;
          address?: string;
          productName?: string;
          productDetails?: string;
          videoStyle?: string;
          storeNeed?: string;
          durationSeconds?: number;
          extraNotes?: string;
          selectedTemplate?: {
            title?: string;
            subtitle?: string;
            promptDirective?: string;
          };
        };
        visualContext?: string;
      };

      if (!request?.storeName?.trim() || !request?.productName?.trim() || !request?.selectedTemplate?.title) {
        res.status(400).json({ error: 'بيانات المتجر والمنتج والقالب مطلوبة لتأليف السيناريو.' });
        return;
      }

      const duration = Number(request.durationSeconds) || 30;
      const sceneCount = Math.min(5, Math.max(3, Math.floor(duration / 6)));
      const template = request.selectedTemplate;

      const prompt = [
        'أنت مخرج إعلانات ومؤلف حوارات تسويقية احترافية لمنصات TikTok و Reels و Shorts بأسلوب إنتاج سينمائي.',
        'صمم سيناريو إعلانياً قصصياً واقعياً ومشوّقاً باللغة العربية الفصحى المبسطة أو اللهجة البيضاء الجذابة بناءً على:',
        `- القالب التسويقي المختار: ${template.title} (${template.subtitle ?? ''})`,
        `- التوجيه الإبداعي الخاص بالقالب (التزم به في بنية النص والمشاهد): ${template.promptDirective ?? ''}`,
        `- اسم المتجر / الشركة: ${request.storeName.trim()}`,
        `- أرقام التواصل: ${(request.phone ?? '').trim()}`,
        `- العنوان: ${(request.address ?? '').trim()}`,
        `- المنتج / الخدمة: ${request.productName.trim()}`,
        `- مواصفات وتفاصيل المنتج: ${(request.productDetails ?? '').trim()}`,
        `- نوع وأسلوب الفيديو: ${(request.videoStyle ?? '').trim()}`,
        `- احتياج صاحب المتجر الأساسي: ${(request.storeNeed ?? '').trim()}`,
        `- تفاصيل وشروط إضافية: ${request.extraNotes?.trim() || 'لا يوجد'}`,
        `- التحليل البصري للمنتج من الصور: ${visualContext?.trim() || request.productName}`,
        `- المدة المستهدفة: ${duration} ثانية (مقسمة إلى ${sceneCount} مشاهد متسلسلة).`,
        '',
        'شروط مهمة:',
        `1. يجب أن يتبع السيناريو والمشاهد التوجيه الإبداعي للقالب المختار (${template.title}) بدقة.`,
        `2. يجب أن يذكر النص الصوتي اسم المتجر (${request.storeName.trim()}) واسم المنتج (${request.productName.trim()}) ورقم التواصل (${(request.phone ?? '').trim()}) والعنوان (${(request.address ?? '').trim()}) بشكل واضح وسلس.`,
        `3. أنشئ بالضبط ${sceneCount} مشاهد في قائمة scenes، كل مشهد يحتوي على caption عربي قصير (3 إلى 7 كلمات) و sub_badge عربي قصير (كلمة أو كلمتين) و ai_motion_prompt بالإنجليزية.`,
        `4. اضبط طول full_voiceover ليتناسب بشكل طبيعي مع مدة ${duration} ثانية بدون رموز تنسيق أو نجوم.`,
      ].join('\n');

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: TEXT_VISION_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                full_voiceover: {
                  type: Type.STRING,
                  description:
                    'نص تعليق صوتي وحوار تسويقي مترابط وطبيعي باللغة العربية يضم اسم المتجر والمنتج ورقم التواصل والعنوان',
                },
                scenes: {
                  type: Type.ARRAY,
                  description: 'قائمة المشاهد التسويقية المتسلسلة',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      caption: {
                        type: Type.STRING,
                        description: 'جملة قصيرة واضحة للعرض على الفيديو من 3 إلى 7 كلمات باللغة العربية',
                      },
                      sub_badge: {
                        type: Type.STRING,
                        description: 'وسم مختصر من كلمة إلى كلمتين مثل: عرض خاص، الجودة، اطلب الآن',
                      },
                      ai_motion_prompt: {
                        type: Type.STRING,
                        description: 'Detailed cinematic vertical 9:16 video motion description in English',
                      },
                    },
                  },
                },
              },
            },
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'لم يُعد نموذج الذكاء الاصطناعي نص السيناريو.' });
        return;
      }

      const parsed = JSON.parse(extractJsonString(rawText)) as {
        full_voiceover?: string;
        scenes?: Array<{ caption?: string; sub_badge?: string; ai_motion_prompt?: string }>;
      };

      const fullVoiceover = (parsed.full_voiceover ?? '').trim();
      if (!fullVoiceover) {
        res.status(502).json({ error: 'النص المنطوق المولّد فارغ.' });
        return;
      }

      const storeName = request.storeName.trim();
      const productName = request.productName.trim();
      const scenes = (Array.isArray(parsed.scenes) ? parsed.scenes : []).map((item) => ({
        caption: (item.caption ?? '').trim() || productName,
        subBadge: (item.sub_badge ?? '').trim() || storeName,
        aiMotionPrompt:
          (item.ai_motion_prompt ?? '').trim() || `Cinematic 9:16 showcase of ${productName}`,
      }));

      if (scenes.length === 0) {
        scenes.push({
          caption: productName,
          subBadge: storeName,
          aiMotionPrompt: 'Cinematic 9:16 vertical product showcase',
        });
      }

      res.json({ fullVoiceover, scenes });
    } catch (err) {
      const { status, message } = formatGeminiError(err, 'تعذر تأليف السيناريو بالذكاء الاصطناعي');
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/voiceover-copy', async (req: Request, res: Response) => {
    try {
      const { template, storeName, productName, productDetails, phone, address, durationSeconds } =
        req.body as {
          template?: { title?: string; subtitle?: string; promptDirective?: string };
          storeName?: string;
          productName?: string;
          productDetails?: string;
          phone?: string;
          address?: string;
          durationSeconds?: number;
        };

      if (!template?.title) {
        res.status(400).json({ error: 'بيانات القالب مطلوبة لتوليد النص الصوتي.' });
        return;
      }

      const safeStore = storeName?.trim() || 'متجر النخبة الحديثة';
      const safeProduct = productName?.trim() || 'المنتج المميز';
      const safeDetails = productDetails?.trim() || 'جودة عالية وسعر منافس وضمان موثوق';
      const safePhone = phone?.trim() || '777123456';
      const safeAddress = address?.trim() || 'الفرع الرئيسي';
      const duration = Number(durationSeconds) || 30;

      const prompt = [
        'أنت كاتب إعلانات صوتية محترف باللغة العربية.',
        'اكتب نص تعليق صوتي (Voice-over) جاهز للقراءة مباشرة بدون أي رموز أو تنسيق أو عناوين، بناءً على القالب التسويقي التالي:',
        `- القالب: ${template.title} (${template.subtitle ?? ''})`,
        `- التوجيه الإبداعي: ${template.promptDirective ?? ''}`,
        `- اسم المتجر: ${safeStore}`,
        `- المنتج: ${safeProduct}`,
        `- المميزات والتفاصيل: ${safeDetails}`,
        `- رقم التواصل: ${safePhone}`,
        `- العنوان: ${safeAddress}`,
        `- المدة المستهدفة: ${duration} ثانية.`,
        '',
        'أعد النص المنطوق فقط باللغة العربية الواضحة والسلسة مع علامات الترقيم المناسبة للإلقاء الصوتي.',
      ].join('\n');

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: TEXT_VISION_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({ error: 'لم يُعد نموذج الذكاء الاصطناعي نص التعليق الصوتي.' });
        return;
      }

      res.json({ copy: text });
    } catch (err) {
      const { status, message } = formatGeminiError(err, 'تعذر توليد النص الصوتي بالذكاء الاصطناعي');
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      const { text, voiceId, templateId } = req.body as {
        text?: string;
        voiceId?: string;
        templateId?: string;
      };

      const cleanText = text?.trim();
      if (!cleanText) {
        res.status(400).json({ error: 'النص المطلوب تحويله إلى صوت فارغ.' });
        return;
      }

      const voiceCfg = VOICE_TTS_MAP[voiceId ?? ''] ?? VOICE_TTS_MAP['ar-SA-HamedNeural'];
      const templateTone = TEMPLATE_TTS_STYLE[templateId ?? ''] ?? 'confident clear commercial tone';
      const stylePrompt = `${voiceCfg.style}, ${templateTone}, natural Arabic pronunciation`;

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: TTS_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: stylePrompt,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceCfg.voiceName,
                },
              },
            },
          },
        })
      );

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      let base64Audio: string | undefined;
      let mimeType = 'audio/wav';
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          mimeType = part.inlineData.mimeType || 'audio/wav';
          break;
        }
      }

      if (!base64Audio) {
        res.status(502).json({ error: 'لم يُعد محرك النطق ملفاً صوتياً.' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType });
    } catch (err) {
      const { status, message } = formatGeminiError(err, 'تعذر توليد التعليق الصوتي');
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
