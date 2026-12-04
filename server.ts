import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEXT_VISION_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

const SUPPORTED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

let cachedApiKey = '';
let sharedAiClient: GoogleGenAI | null = null;
let sharedTtsAiClient: GoogleGenAI | null = null;

function ensureClients(): { ai: GoogleGenAI; ttsAi: GoogleGenAI } {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) {
    throw new Error(
      'مفتاح Gemini API غير مضبوط في إعدادات الخادم (GEMINI_API_KEY). يرجى إضافته من Settings > Secrets.'
    );
  }
  if (apiKey !== cachedApiKey || !sharedAiClient || !sharedTtsAiClient) {
    cachedApiKey = apiKey;
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    // speechMetadata and speechConfig require v1beta (@google/genai >= 3.0.0 defaults to v1).
    sharedTtsAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: sharedAiClient, ttsAi: sharedTtsAiClient };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const statusCode =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : undefined;
      const isNonRetryable =
        msg.includes('GEMINI_API_KEY') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('INVALID_ARGUMENT') ||
        statusCode === 400 ||
        statusCode === 401 ||
        statusCode === 403 ||
        statusCode === 404 ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('404');
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt - 1)));
    }
  }
  throw lastError;
}

async function generateTextWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config?: Record<string, unknown>;
  }
) {
  try {
    return await withRetry(
      () =>
        ai.models.generateContent({
          model: TEXT_VISION_MODEL,
          contents: params.contents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            ...(params.config ?? {}),
          },
        }),
      2
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const statusCode =
      typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : undefined;
    const isTransientOverload =
      statusCode === 503 ||
      statusCode === 504 ||
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('DEADLINE_EXCEEDED') ||
      msg.includes('overloaded');
    if (!isTransientOverload) {
      throw err;
    }
    return withRetry(
      () =>
        ai.models.generateContent({
          model: FALLBACK_TEXT_MODEL,
          contents: params.contents,
          config: params.config,
        }),
      2
    );
  }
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
  if (raw.includes('UNAVAILABLE') || raw.includes('503')) {
    return {
      status: 503,
      message: 'خادم الذكاء الاصطناعي مزدحم مؤقتاً. يرجى إعادة المحاولة بعد لحظات.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'النموذج المطلوب غير متاح حالياً في واجهة Gemini API.',
    };
  }
  if (raw.includes('INVALID_ARGUMENT') || raw.includes('"code":400')) {
    return {
      status: 400,
      message: `${fallbackArabic}: طلب غير صالح لواجهة الذكاء الاصطناعي (${raw})`,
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
  debt_friendly_reminder: 'warm, polite, respectful customer care tone',
  debt_formal_notice: 'clear, dignified, professional accounting notice tone',
  debt_installment_offer: 'encouraging, helpful, cooperative solution-oriented tone',
  debt_smart_followup: 'friendly, concise, brisk WhatsApp reminder tone',
};

const CREATIVE_VARIATION_STRATEGIES: string[] = [
  'ابدأ بتحية تقدير دافئة ثم انتقل بسلاسة إلى المطلوب بأسلوب أخوي مهذب وختام مشجع.',
  'ابدأ بملخص مباشر وواضح للموضوع من الثانية الأولى مع إبراز سهولة التواصل والإجراء الفوري.',
  'استخدم أسلوب الحوار الهادئ الواثق المبني على الشراكة والثقة المتبادلة بين المتجر والعميل.',
  'ركّز على سرعة الإنجاز والمرونة وتوفير الوقت مع عبارات متجددة وغير تقليدية.',
  'اجعل الافتتاحية سؤالاً لطيفاً أو تنبيهاً مهنياً جذاباً ثم قدّم التفاصيل والحلول بوضوح.',
  'استخدم إيقاعاً عصرياً متوازناً يجمع بين اللباقة التجارية والوضوح التام في الأرقام والتواصل.',
];

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+)(?:;[a-zA-Z0-9=_-]+)*;base64,([\s\S]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!SUPPORTED_IMAGE_MIMES.has(mimeType)) return null;
  const cleanedData = match[2].replace(/\s+/g, '');
  if (!cleanedData) return null;
  return { mimeType, data: cleanedData };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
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
        ? images
            .slice(0, 2)
            .map(parseDataUrl)
            .filter((x): x is { mimeType: string; data: string } => x !== null)
        : [];

      if (safeImages.length === 0) {
        res.json({
          visualContext: `Product: ${productName ?? ''}. Template: ${template?.title ?? ''}. Scene idea: ${extraNotes ?? ''}`.trim(),
        });
        return;
      }

      const { ai } = ensureClients();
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

      const response = await generateTextWithFallback(ai, {
        contents: { parts },
      });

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

  const VALID_SCENE_TYPES = new Set([
    'luxury_marble',
    'wooden_lifestyle',
    'neon_tech',
    'nature_sunlight',
    'silk_pedestal',
    'kitchen_cafe',
    'outdoor_urban',
    'unboxing_closeup',
    'executive_desk',
    'financial_minimal',
  ]);
  const VALID_CAMERA_ANGLES = new Set([
    'hero_center',
    'angle_left',
    'angle_right',
    'macro_zoom',
    'floating_showcase',
    'pedestal_rise',
  ]);
  const VALID_LIGHTING_MOODS = new Set([
    'warm_gold',
    'cool_studio',
    'sunset_amber',
    'neon_cyber',
    'soft_daylight',
  ]);

  app.post('/api/ai/generate-script', async (req: Request, res: Response) => {
    try {
      const { request, visualContext, variationSeed } = req.body as {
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
          cutoutEnabled?: boolean;
          selectedSceneTypes?: string[];
          selectedTemplate?: {
            id?: string;
            category?: string;
            title?: string;
            subtitle?: string;
            promptDirective?: string;
          };
        };
        visualContext?: string;
        variationSeed?: number;
      };

      if (!request?.storeName?.trim() || !request?.productName?.trim() || !request?.selectedTemplate?.title) {
        res.status(400).json({ error: 'بيانات المتجر والموضوع والقالب مطلوبة لتأليف السيناريو.' });
        return;
      }

      const duration = Number(request.durationSeconds) || 30;
      const sceneCount = Math.min(5, Math.max(3, Math.floor(duration / 6)));
      const template = request.selectedTemplate;
      const isCollection =
        template.category === 'COLLECTION' || (template.id ?? '').startsWith('debt_');
      const seedVal = Number(variationSeed) || Date.now();
      const strategy =
        CREATIVE_VARIATION_STRATEGIES[
          Math.abs(Math.floor(seedVal)) % CREATIVE_VARIATION_STRATEGIES.length
        ];
      const requestedScenes = Array.isArray(request.selectedSceneTypes)
        ? request.selectedSceneTypes.filter((s) => VALID_SCENE_TYPES.has(s))
        : [];
      const allowedSceneList =
        requestedScenes.length > 0
          ? requestedScenes.join(', ')
          : Array.from(VALID_SCENE_TYPES).join(', ');

      const prompt = [
        isCollection
          ? 'أنت مستشار تواصل تجاري ومؤلف رسائل فيديو احترافية للمتاجر لتحصيل المديونيات وتذكير العملاء بسداد المبالغ المستحقة بلباقة وبطريقة متجددة في كل مرة.'
          : 'أنت مخرج إعلانات ومؤلف حوارات تسويقية احترافية لمنصات TikTok و Reels و Shorts بأسلوب إنتاج سينمائي.',
        isCollection
          ? 'صمم سيناريو رسالة فيديو مهذبة ومؤثرة ومختلفة الصياغة عن القوالب المكررة لطلب سداد المديونية أو المبلغ المستحق لصالح المتجر بناءً على:'
          : 'صمم سيناريو إعلانياً قصصياً واقعياً ومشوّقاً باللغة العربية الفصحى المبسطة أو اللهجة البيضاء الجذابة بناءً على:',
        `- القالب المختار: ${template.title} (${template.subtitle ?? ''})`,
        `- التوجيه الإبداعي الخاص بالقالب (التزم به في بنية النص والمشاهد): ${template.promptDirective ?? ''}`,
        `- أسلوب التنويع المطلوب لهذه المرة تحديداً (مهم للتجديد): ${strategy}`,
        `- رقم التنويع الإبداعي: ${seedVal}`,
        `- اسم المتجر / الشركة: ${request.storeName.trim()}`,
        `- أرقام التواصل / التحويل: ${(request.phone ?? '').trim()}`,
        `- العنوان / الفرع: ${(request.address ?? '').trim()}`,
        `- ${isCollection ? 'موضوع المديونية / الفاتورة' : 'المنتج / الخدمة'}: ${request.productName.trim()}`,
        `- ${isCollection ? 'تفاصيل المبلغ والمستحقات وشروط السداد' : 'مواصفات وتفاصيل المنتج'}: ${(request.productDetails ?? '').trim()}`,
        `- نوع وأسلوب الفيديو: ${(request.videoStyle ?? '').trim()}`,
        `- احتياج صاحب المتجر الأساسي: ${(request.storeNeed ?? '').trim()}`,
        `- تفاصيل وشروط إضافية: ${request.extraNotes?.trim() || 'لا يوجد'}`,
        `- السياق البصري المرافق: ${visualContext?.trim() || request.productName}`,
        `- وضع قص الصورة ووضعها في مشاهد واقعية: ${request.cutoutEnabled !== false ? 'مفعّل' : 'إطار كامل'}`,
        `- أنواع المشاهد والمشاهدة المسموح الاختيار منها: ${allowedSceneList}`,
        `- المدة المستهدفة: ${duration} ثانية (مقسمة إلى ${sceneCount} مشاهد متسلسلة).`,
        '',
        'شروط مهمة:',
        `1. يجب أن يتبع السيناريو والمشاهد التوجيه الإبداعي للقالب المختار (${template.title}) وأسلوب التنويع المحدد أعلاه بحيث يكون النص جديداً ومختلفاً عن أي صياغة سابقة.`,
        `2. يجب أن يذكر النص الصوتي اسم المتجر (${request.storeName.trim()}) و(${request.productName.trim()}) ورقم التواصل (${(request.phone ?? '').trim()}) والعنوان (${(request.address ?? '').trim()}) بشكل واضح وسلس.`,
        `3. أنشئ بالضبط ${sceneCount} مشاهد في قائمة scenes، كل مشهد يحتوي على caption عربي قصير (3 إلى 7 كلمات) و sub_badge عربي قصير (كلمة أو كلمتين) و ai_motion_prompt بالإنجليزية.`,
        `4. لكل مشهد، اختر scene_type من القائمة المسموحة فقط (${allowedSceneList}) بحيث تتنوع المشاهد وتتناسب مع المقطع الموازي من التعليق الصوتي، واختر camera_angle من (hero_center, angle_left, angle_right, macro_zoom, floating_showcase, pedestal_rise) و lighting_mood من (warm_gold, cool_studio, sunset_amber, neon_cyber, soft_daylight).`,
        `5. اضبط طول full_voiceover ليتناسب بشكل طبيعي مع مدة ${duration} ثانية بدون رموز تنسيق أو نجوم.`,
      ].join('\n');

      const { ai } = ensureClients();
      const response = await generateTextWithFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: ['full_voiceover', 'scenes'],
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
                  required: [
                    'caption',
                    'sub_badge',
                    'ai_motion_prompt',
                    'scene_type',
                    'camera_angle',
                    'lighting_mood',
                  ],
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
                    scene_type: {
                      type: Type.STRING,
                      description: `One of: ${allowedSceneList}`,
                    },
                    camera_angle: {
                      type: Type.STRING,
                      description:
                        'One of: hero_center, angle_left, angle_right, macro_zoom, floating_showcase, pedestal_rise',
                    },
                    lighting_mood: {
                      type: Type.STRING,
                      description:
                        'One of: warm_gold, cool_studio, sunset_amber, neon_cyber, soft_daylight',
                    },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'لم يُعد نموذج الذكاء الاصطناعي نص السيناريو.' });
        return;
      }

      let parsed: {
        full_voiceover?: string;
        scenes?: Array<{
          caption?: string;
          sub_badge?: string;
          ai_motion_prompt?: string;
          scene_type?: string;
          camera_angle?: string;
          lighting_mood?: string;
        }>;
      };
      try {
        parsed = JSON.parse(extractJsonString(rawText)) as typeof parsed;
      } catch {
        res.status(502).json({ error: 'تعذر قراءة صيغة السيناريو المستلمة من الذكاء الاصطناعي.' });
        return;
      }

      const fullVoiceover = (parsed.full_voiceover ?? '').trim();
      if (!fullVoiceover) {
        res.status(502).json({ error: 'النص المنطوق المولّد فارغ.' });
        return;
      }

      const storeName = request.storeName.trim();
      const productName = request.productName.trim();
      const fallbackPool =
        requestedScenes.length > 0 ? requestedScenes : Array.from(VALID_SCENE_TYPES);
      const angleFallbacks = Array.from(VALID_CAMERA_ANGLES);
      const moodFallbacks = Array.from(VALID_LIGHTING_MOODS);

      const scenes = (Array.isArray(parsed.scenes) ? parsed.scenes : []).map((item, idx) => {
        const rawScene = item.scene_type?.trim() ?? '';
        const sceneType =
          requestedScenes.length > 0
            ? requestedScenes.includes(rawScene)
              ? rawScene
              : fallbackPool[idx % fallbackPool.length]
            : VALID_SCENE_TYPES.has(rawScene)
              ? rawScene
              : fallbackPool[idx % fallbackPool.length];
        const rawAngle = item.camera_angle?.trim() ?? '';
        const cameraAngle = VALID_CAMERA_ANGLES.has(rawAngle)
          ? rawAngle
          : angleFallbacks[idx % angleFallbacks.length];
        const rawMood = item.lighting_mood?.trim() ?? '';
        const lightingMood = VALID_LIGHTING_MOODS.has(rawMood)
          ? rawMood
          : moodFallbacks[idx % moodFallbacks.length];

        return {
          caption: (item.caption ?? '').trim() || productName,
          subBadge: (item.sub_badge ?? '').trim() || storeName,
          aiMotionPrompt:
            (item.ai_motion_prompt ?? '').trim() || `Cinematic 9:16 showcase of ${productName}`,
          sceneType,
          cameraAngle,
          lightingMood,
        };
      });

      if (scenes.length === 0) {
        scenes.push({
          caption: productName,
          subBadge: storeName,
          aiMotionPrompt: 'Cinematic 9:16 vertical product showcase',
          sceneType: fallbackPool[0],
          cameraAngle: 'hero_center',
          lightingMood: 'warm_gold',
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
      const {
        template,
        storeName,
        productName,
        productDetails,
        phone,
        address,
        durationSeconds,
        variationSeed,
      } = req.body as {
        template?: {
          id?: string;
          category?: string;
          title?: string;
          subtitle?: string;
          promptDirective?: string;
        };
        storeName?: string;
        productName?: string;
        productDetails?: string;
        phone?: string;
        address?: string;
        durationSeconds?: number;
        variationSeed?: number;
      };

      if (!template?.title) {
        res.status(400).json({ error: 'بيانات القالب مطلوبة لتوليد النص الصوتي.' });
        return;
      }

      const isCollection =
        template.category === 'COLLECTION' || (template.id ?? '').startsWith('debt_');
      const safeStore = storeName?.trim() || 'متجر النخبة الحديثة';
      const safeProduct =
        productName?.trim() || (isCollection ? 'الحساب والفاتورة المستحقة' : 'المنتج المميز');
      const safeDetails =
        productDetails?.trim() ||
        (isCollection
          ? 'المبلغ المتبقي والمستحق سداده في الموعد المحدد'
          : 'جودة عالية وسعر منافس وضمان موثوق');
      const safePhone = phone?.trim() || '777123456';
      const safeAddress = address?.trim() || 'الفرع الرئيسي';
      const duration = Number(durationSeconds) || 30;
      const seedVal = Number(variationSeed) || Date.now();
      const strategy =
        CREATIVE_VARIATION_STRATEGIES[
          Math.abs(Math.floor(seedVal)) % CREATIVE_VARIATION_STRATEGIES.length
        ];

      const prompt = [
        isCollection
          ? 'أنت كاتب رسائل صوتية احترافية باللغة العربية لمتاجر تذكير العملاء بسداد المديونيات والمبالغ المستحقة بأساليب راقية ومتجددة في كل مرة.'
          : 'أنت كاتب إعلانات صوتية محترف باللغة العربية.',
        'اكتب نص تعليق صوتي (Voice-over) جاهز للقراءة مباشرة بدون أي رموز أو تنسيق أو عناوين، بصياغة جديدة ومختلفة بناءً على القالب التالي:',
        `- القالب: ${template.title} (${template.subtitle ?? ''})`,
        `- التوجيه الإبداعي: ${template.promptDirective ?? ''}`,
        `- زاوية الصياغة المطلوبة الآن (لتنويع النص): ${strategy}`,
        `- رقم التنويع: ${seedVal}`,
        `- اسم المتجر: ${safeStore}`,
        `- ${isCollection ? 'موضوع المديونية / الفاتورة' : 'المنتج'}: ${safeProduct}`,
        `- ${isCollection ? 'تفاصيل المبلغ والسداد' : 'المميزات والتفاصيل'}: ${safeDetails}`,
        `- رقم التواصل: ${safePhone}`,
        `- العنوان: ${safeAddress}`,
        `- المدة المستهدفة: ${duration} ثانية.`,
        '',
        'أعد النص المنطوق فقط باللغة العربية الواضحة والسلسة مع علامات الترقيم المناسبة للإلقاء الصوتي، وتجنب التكرار الحرفي لصياغات القوالب الجاهزة.',
      ].join('\n');

      const { ai } = ensureClients();
      const response = await generateTextWithFallback(ai, {
        contents: prompt,
      });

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

      const { ttsAi } = ensureClients();
      const response = await withRetry(() =>
        ttsAi.models.generateContent({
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

  // Ensure API errors (like oversized JSON payload or malformed JSON) return clean JSON instead of HTML
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const msg =
      status === 413
        ? 'حجم البيانات المرسلة كبير جداً. يرجى تقليل حجم أو عدد الصور.'
        : err instanceof Error
          ? err.message
          : 'حدث خطأ غير متوقع في الخادم.';
    res.status(status).json({ error: msg });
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
