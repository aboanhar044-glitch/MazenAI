import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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

function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

function hasGeminiApiKey(): boolean {
  return Boolean(getGeminiApiKey());
}

function ensureClients(): { ai: GoogleGenAI; ttsAi: GoogleGenAI } {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'مفتاح Gemini API غير مضبوط في إعدادات الخادم (GEMINI_API_KEY). يرجى إضافته من إعدادات متغيرات البيئة.'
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
      message: 'مفتاح Gemini API غير صالح أو يفتقر للصلاحيات. يرجى التحقق من متغير البيئة GEMINI_API_KEY.',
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

function pickVariant<T>(items: T[], seed: number, offset = 0): T {
  const idx = Math.abs(Math.floor(seed) + offset) % items.length;
  return items[idx];
}

function composeKeylessScript(params: {
  storeName: string;
  phone: string;
  address: string;
  productName: string;
  productDetails: string;
  videoStyle: string;
  storeNeed: string;
  durationSeconds: number;
  extraNotes: string;
  templateId: string;
  templateTitle: string;
  isCollection: boolean;
  requestedScenes: string[];
  variationSeed: number;
}) {
  const {
    storeName,
    phone,
    address,
    productName,
    productDetails,
    videoStyle,
    storeNeed,
    durationSeconds,
    extraNotes,
    templateId,
    isCollection,
    requestedScenes,
    variationSeed,
  } = params;

  const cleanPhone = phone.trim() || '777123456';
  const cleanAddress = address.trim() || 'الفرع الرئيسي';
  const cleanDetails =
    productDetails.trim() ||
    (isCollection
      ? 'الرصيد المتبقي والمستحق سداده في الموعد المحدد'
      : 'جودة عالية وتجربة استخدام مميزة بضمان موثوق');
  const noteClause = extraNotes.trim() ? `، مع مراعاة ${extraNotes.trim()}` : '';
  const sceneCount = Math.min(5, Math.max(3, Math.floor(durationSeconds / 6)));

  let fullVoiceover: string;
  let captionPool: string[];
  let badgePool: string[];
  let defaultScenes: string[];

  if (isCollection) {
    const openingsByTemplate: Record<string, string[]> = {
      debt_formal_notice: [
        `إشعار محاسبي محترم من ${storeName} بخصوص ${productName}.`,
        `تحية طيبة من إدارة الحسابات في ${storeName}، نحيطكم علماً بتفاصيل ${productName}.`,
        `رسالة متابعة مالية رسمية من ${storeName} حول تسوية ${productName}.`,
      ],
      debt_installment_offer: [
        `شريكنا العزيز في ${storeName}، نطرح لكم اليوم خياراً ميسراً لإغلاق ${productName}.`,
        `في ${storeName} نقدر ظروف عملائنا، ولذلك نقدم لكم تسهيلات مرنة لـ ${productName}.`,
        `فرصة مريحة من ${storeName} لتسوية ${productName} بكل يسر ومرونة.`,
      ],
      debt_smart_followup: [
        `تذكير سريع ولطيف من ${storeName} بخصوص ${productName}.`,
        `أهلاً بكم من جديد، متابعة ودية مختصرة من ${storeName} حول ${productName}.`,
        `رسالة خاطفة من ${storeName} لنؤكد معكم تفاصيل ${productName}.`,
      ],
      debt_friendly_reminder: [
        `عميلنا الكريم، نعتز دائماً بثقتكم في ${storeName} ونسعد بخدمتكم.`,
        `تحية تقدير وامتنان من فريق ${storeName} لشركائنا الكرام.`,
        `السلام عليكم عميلنا العزيز، يطيب لنا في ${storeName} التواصل معكم بلطف.`,
      ],
    };

    const middles = [
      `نود تذكيركم بأن تفاصيل المستحق تشمل: ${cleanDetails}${noteClause}.`,
      `نرجو التكرم بمراجعة واستكمال سداد ${cleanDetails}${noteClause} لاستمرار حسابكم بسلاسة.`,
      `حرصاً على تحديث كشف حسابكم أولاً بأول، نذكّركم بسداد ${cleanDetails}${noteClause}.`,
      `نأمل المبادرة بتسوية ${cleanDetails}${noteClause} في أقرب وقت يناسبكم.`,
    ];

    const extendedClause =
      durationSeconds >= 40
        ? ` هدفنا دائماً بناء علاقة تعاون مستمرة وتقديم أفضل خدمة عبر ${storeNeed || 'متابعة الحسابات بمرونة واحترافية'}.`
        : '';

    const closings = [
      `لإتمام التحويل السريع أو تأكيد السداد، تواصلوا معنا على الرقم ${cleanPhone}، أو تفضلوا بزيارتنا في ${cleanAddress}. شكراً لتعاونكم الدائم.`,
      `يسعدنا استقبال تأكيد السداد أو أي استفسار عبر الرقم ${cleanPhone}، أو في مقرنا بـ ${cleanAddress}. دمتم بخير وثقة.`,
      `للتسوية الفورية أو التنسيق المالي، يرجى التواصل على ${cleanPhone} أو مراجعة فرعنا في ${cleanAddress}. مقدّرين حسن تعاونكم.`,
    ];

    const openings = openingsByTemplate[templateId] ?? openingsByTemplate.debt_friendly_reminder;
    fullVoiceover = [
      pickVariant(openings, variationSeed, 0),
      pickVariant(middles, variationSeed, 1),
      extendedClause.trim(),
      pickVariant(closings, variationSeed, 2),
    ]
      .filter(Boolean)
      .join(' ');

    captionPool = [
      `إشعار من ${storeName}`,
      productName.slice(0, 34),
      'سداد ميسّر وسريع',
      `تواصل: ${cleanPhone}`,
      cleanAddress.slice(0, 32),
    ];
    badgePool = ['إشعار مالي', 'تذكير ودي', 'سداد مرن', 'تواصل معنا', 'خدمة العملاء'];
    defaultScenes = ['executive_desk', 'financial_minimal', 'luxury_marble', 'wooden_lifestyle', 'silk_pedestal'];
  } else {
    const openingsByTemplate: Record<string, string[]> = {
      sale_announcement: [
        `عرض استثنائي لفترة محدودة من ${storeName} على ${productName}!`,
        `الفرصة التي ينتظرها الجميع وصلت الآن في ${storeName}: تخفيضات قوية على ${productName}.`,
        `لا تفوّتوا أقوى عروض ${storeName} اليوم على ${productName}!`,
      ],
      flash_viral_reel: [
        `تبحث عن التميز؟ اكتشف الآن ${productName} من ${storeName}!`,
        `في ثوانٍ معدودة، شاهد لماذا أصبح ${productName} حديث الجميع في ${storeName}.`,
        `اختيارك الذكي يبدأ مع ${productName} الحصري لدى ${storeName}.`,
      ],
      ugc_customer_review: [
        `من واقع تجربة حقيقية، ${productName} من ${storeName} يستحق التجربة فعلاً!`,
        `كثيرون سألوني عن سر الجودة، واليوم أشارككم تجربتي مع ${productName} من ${storeName}.`,
        `بعد تجربة ${productName} من ${storeName}، الفرق واضح من أول استخدام.`,
      ],
      problem_solution: [
        `هل سئمت من الخيارات التقليدية؟ الحل العملي بين يديك مع ${productName} من ${storeName}.`,
        `ودّع الحيرة واختر الأداء الموثوق مع ${productName} المتوفر الآن في ${storeName}.`,
        `كل ما تحتاجه لنتيجة مضمونة يجمعه لك ${productName} من ${storeName}.`,
      ],
      luxury_brand: [
        `فخامة التفاصيل وروعة الاختيار تجتمع في ${productName} من ${storeName}.`,
        `لأصحاب الذوق الرفيع، يقدم لكم ${storeName} إصدار ${productName} المميز.`,
        `ارتقِ بتجربتك اليومية مع ${productName} بتوقيع ${storeName}.`,
      ],
      fast_delivery_service: [
        `اطلب ${productName} الآن من ${storeName} واستلمه بسرعة وأمان حتى بابك!`,
        `في ${storeName} راحتك أولاً: خدمة توصيل سريعة ومضمونة لـ ${productName}.`,
        `بضغطة زر يصلك ${productName} من ${storeName} بأعلى جودة وأسرع وقت.`,
      ],
      seasonal_event: [
        `احتفل بالموسم بأجمل إطلالة واقتنِ ${productName} من ${storeName}!`,
        `بهجة الموسم تكتمل مع باقة عروض ${storeName} الخاصة على ${productName}.`,
        `هدية مثالية وتجربة لا تُنسى مع ${productName} من ${storeName}.`,
      ],
      product_launch: [
        `وصل حديثاً وبإصدار مميز: ${productName} متوفر الآن لدى ${storeName}!`,
        `نكشف لكم اليوم عن أحدث إضافات ${storeName}: ${productName} بتصميم وأداء متطور.`,
        `بكل فخر يقدم لكم ${storeName} منتج ${productName} الجديد كلياً.`,
      ],
    };

    const middles = [
      `يتميز بـ ${cleanDetails}${noteClause}، ومُصمّم بعناية بأسلوب ${videoStyle || 'احترافي متكامل'}.`,
      `استمتع بمزايا استثنائية تشمل ${cleanDetails}${noteClause}، لتحقيق أفضل قيمة مقابل السعر.`,
      `تم تجهيزه ليلبي احتياجك بدقة عبر ${cleanDetails}${noteClause} مع موثوقية عالية.`,
    ];

    const extendedClause =
      durationSeconds >= 40
        ? ` نحرص في ${storeName} على تقديم تجربة تسوق متكاملة تلبي تطلعاتكم وتمنحكم راحة البال في كل طلب.`
        : '';

    const closings = [
      `اطلب الآن أو استفسر عبر الرقم ${cleanPhone}، أو شرفنا بزيارتك في ${cleanAddress}.`,
      `الكمية محدودة، احجز طلبك فوراً على ${cleanPhone} أو من فرعنا في ${cleanAddress}.`,
      `تواصل معنا الآن على ${cleanPhone}، واكتشف المزيد في ${storeName} – ${cleanAddress}.`,
    ];

    const openings = openingsByTemplate[templateId] ?? openingsByTemplate.product_launch;
    fullVoiceover = [
      pickVariant(openings, variationSeed, 0),
      pickVariant(middles, variationSeed, 1),
      extendedClause.trim(),
      pickVariant(closings, variationSeed, 2),
    ]
      .filter(Boolean)
      .join(' ');

    captionPool = [
      `${productName.slice(0, 30)} من ${storeName}`,
      cleanDetails.split(/[،.]/)[0]?.trim().slice(0, 34) || 'جودة ومواصفات عالية',
      'عرض مميز ومضمون',
      `اطلب الآن: ${cleanPhone}`,
      cleanAddress.slice(0, 32),
    ];
    badgePool = ['حصرياً', 'الأكثر طلباً', 'جودة عالية', 'اطلب الآن', storeName.slice(0, 14)];
    defaultScenes = ['luxury_marble', 'wooden_lifestyle', 'silk_pedestal', 'nature_sunlight', 'neon_tech'];
  }

  const scenePool = requestedScenes.length > 0 ? requestedScenes : defaultScenes;
  const angles = Array.from(VALID_CAMERA_ANGLES);
  const moods = Array.from(VALID_LIGHTING_MOODS);

  const scenes = Array.from({ length: sceneCount }, (_, idx) => ({
    caption: captionPool[idx % captionPool.length] || productName,
    subBadge: badgePool[idx % badgePool.length] || storeName,
    aiMotionPrompt: `Cinematic 9:16 vertical showcase of ${productName} for ${storeName}`,
    sceneType: scenePool[(idx + Math.abs(variationSeed)) % scenePool.length],
    cameraAngle: angles[(idx + Math.abs(variationSeed)) % angles.length],
    lightingMood: moods[(idx + Math.abs(variationSeed)) % moods.length],
  }));

  return { fullVoiceover, scenes };
}

function sanitizeTextForTts(input: string): string {
  return input
    .replace(/[*#_~`>|]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitTextForTts(text: string, maxLen = 165): string[] {
  const clean = sanitizeTextForTts(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const sentences = clean
    .split(/(?<=[.،؟!\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  const pushCurrent = () => {
    if (current.trim()) {
      chunks.push(current.trim());
      current = '';
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      pushCurrent();
      const words = sentence.split(/\s+/);
      for (const word of words) {
        if (!word) continue;
        if (word.length > maxLen) {
          pushCurrent();
          for (let i = 0; i < word.length; i += maxLen) {
            chunks.push(word.slice(i, i + maxLen));
          }
          continue;
        }
        if ((current ? `${current} ${word}` : word).length > maxLen) {
          pushCurrent();
          current = word;
        } else {
          current = current ? `${current} ${word}` : word;
        }
      }
      pushCurrent();
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxLen) {
      pushCurrent();
      current = sentence;
    } else {
      current = candidate;
    }
  }
  pushCurrent();

  return chunks;
}

async function synthesizeFreeArabicTts(text: string): Promise<{
  audioBase64: string;
  audioSegments: string[];
  mimeType: string;
}> {
  const chunks = splitTextForTts(text, 165);
  if (chunks.length === 0) {
    throw new Error('النص المطلوب تحويله إلى صوت فارغ.');
  }

  const segments: string[] = [];
  for (const chunk of chunks) {
    const audioBuf = await withRetry(async () => {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
        chunk
      )}&tl=ar&client=tw-ob`;
      const resp = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (!resp.ok) {
        throw new Error(`Free TTS HTTP ${resp.status}`);
      }
      const arr = await resp.arrayBuffer();
      if (arr.byteLength === 0) {
        throw new Error('Empty audio segment returned from free TTS');
      }
      return Buffer.from(arr).toString('base64');
    }, 2);
    segments.push(audioBuf);
  }

  return {
    audioBase64: segments[0],
    audioSegments: segments,
    mimeType: 'audio/mpeg',
  };
}

export const app = express();

app.use((req: Request, _res: Response, next: NextFunction) => {
  const reqWithBodyFlag = req as Request & { _body?: boolean };
  if (
    req.body &&
    typeof req.body === 'object' &&
    !reqWithBodyFlag._body &&
    req.readableEnded
  ) {
    reqWithBodyFlag._body = true;
  }
  next();
});

app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
});

app.post('/api/ai/analyze-images', async (req: Request, res: Response) => {
  try {
    const { images, productName, extraNotes, template } = (req.body ?? {}) as {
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

    if (safeImages.length === 0 || !hasGeminiApiKey()) {
      res.json({
        visualContext: `Product: ${productName ?? ''}. Template: ${template?.title ?? ''}. Images: ${safeImages.length}. Scene idea: ${extraNotes ?? ''}`.trim(),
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

app.post('/api/ai/generate-script', async (req: Request, res: Response) => {
  try {
    const { request, visualContext, variationSeed } = (req.body ?? {}) as {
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

    if (!hasGeminiApiKey()) {
      const keylessResult = composeKeylessScript({
        storeName: request.storeName.trim(),
        phone: (request.phone ?? '').trim(),
        address: (request.address ?? '').trim(),
        productName: request.productName.trim(),
        productDetails: (request.productDetails ?? '').trim(),
        videoStyle: (request.videoStyle ?? '').trim(),
        storeNeed: (request.storeNeed ?? '').trim(),
        durationSeconds: duration,
        extraNotes: request.extraNotes ?? '',
        templateId: template.id ?? '',
        templateTitle: template.title ?? '',
        isCollection,
        requestedScenes,
        variationSeed: seedVal,
      });
      res.json(keylessResult);
      return;
    }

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
    } = (req.body ?? {}) as {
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

    if (!hasGeminiApiKey()) {
      const keylessResult = composeKeylessScript({
        storeName: safeStore,
        phone: safePhone,
        address: safeAddress,
        productName: safeProduct,
        productDetails: safeDetails,
        videoStyle: '',
        storeNeed: '',
        durationSeconds: duration,
        extraNotes: '',
        templateId: template.id ?? '',
        templateTitle: template.title,
        isCollection,
        requestedScenes: [],
        variationSeed: seedVal,
      });
      res.json({ copy: keylessResult.fullVoiceover });
      return;
    }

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
    const { text, voiceId, templateId } = (req.body ?? {}) as {
      text?: string;
      voiceId?: string;
      templateId?: string;
    };

    const cleanText = text?.trim();
    if (!cleanText) {
      res.status(400).json({ error: 'النص المطلوب تحويله إلى صوت فارغ.' });
      return;
    }

    if (!hasGeminiApiKey()) {
      const freeAudio = await synthesizeFreeArabicTts(cleanText);
      res.json(freeAudio);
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

export default app;
