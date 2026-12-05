import {
  MarketingTemplate,
  SceneViewingOption,
  TemplateCategory,
  VideoAudioMode,
} from './studioModels';

export interface VoiceProfile {
  id: string;
  name: string;
  dialect: string;
  tone: string;
  sampleText: string;
  label: string;
  localeTag: string;
  pitch: number;
  speechRate: number;
  isFemale: boolean;
}

export interface StoreDisplayMode {
  id: string;
  label: string;
}

export interface AudioModeOption {
  id: VideoAudioMode;
  label: string;
  description: string;
}

export const AUDIO_MODE_OPTIONS: AudioModeOption[] = [
  {
    id: 'voice_only',
    label: 'تعليق صوتي نقي (بدون أي نغمات)',
    description: 'صوت المعلق العربي صافٍ تماماً دون نغمات أو مؤثرات خلفية.',
  },
  {
    id: 'voice_soft_pad',
    label: 'تعليق صوتي + خلفية هادئة ناعمة',
    description: 'خلفية موسيقية هادئة ومنخفضة للغاية لا تؤثر على وضوح الصوت.',
  },
  {
    id: 'voice_soft_chime',
    label: 'تعليق صوتي + لمسة انتقال لطيفة',
    description: 'نغمة بيانو/جرس هادئة وخفيفة جداً عند بداية كل مشهد.',
  },
  {
    id: 'silent',
    label: 'فيديو بصري صامت (بدون صوت)',
    description: 'تصميم ومشاهد وعناوين متحركة للمتجر بدون تعليق صوتي.',
  },
];

export const SCENE_VIEWING_OPTIONS: SceneViewingOption[] = [
  {
    id: 'luxury_marble',
    label: 'منصة رخام وإضاءة استوديو فاخرة',
    description: 'منصة رخامية مع إضاءة علوية مركزة وانعكاس أنيق يناسب المنتجات الراقية.',
    accentHex: '#FBBF24',
  },
  {
    id: 'wooden_lifestyle',
    label: 'طاولة خشبية في ديكور منزلي دافئ',
    description: 'طاولة خشب طبيعي مع إضاءة نافذة دافئة تعطي إحساس الاستخدام الواقعي.',
    accentHex: '#F59E0B',
  },
  {
    id: 'neon_tech',
    label: 'منصة زجاجية داكنة وإضاءة نيون عصرية',
    description: 'خلفية داكنة عاكسة بألوان نيون حيوية مثالية للتقنية والإعلانات السريعة.',
    accentHex: '#38BDF8',
  },
  {
    id: 'nature_sunlight',
    label: 'مشهد طبيعي بإضاءة شمس ذهبية وظلال',
    description: 'حجر طبيعي دافئ مع أشعة شمس ذهبية وظلال أوراق شجر متدرجة.',
    accentHex: '#34D399',
  },
  {
    id: 'silk_pedestal',
    label: 'خلفية حريرية ومنصة عرض مخملية',
    description: 'موجات حريرية ناعمة ومنصة أنيقة تلائم العطور والأزياء والهدايا.',
    accentHex: '#FB7185',
  },
  {
    id: 'kitchen_cafe',
    label: 'سطح رخامي مضيء وأجواء كافيه',
    description: 'أجواء صباحية مشرقة مع بوكيه دافئ يناسب الأغذية والمشروبات والأدوات.',
    accentHex: '#2DD4BF',
  },
  {
    id: 'outdoor_urban',
    label: 'لقطة خارجية عصرية بعمق ميدان',
    description: 'تدرج نهاري معماري وبوكيه ناعم يبرز المنتج في بيئة واقعية مفتوحة.',
    accentHex: '#60A5FA',
  },
  {
    id: 'unboxing_closeup',
    label: 'لقطة مقرّبة سينمائية (Close-Up)',
    description: 'تركيز بصري مقرّب وإبراز لتفاصيل المنتج مع حركة كاميرا ديناميكية.',
    accentHex: '#A78BFA',
  },
  {
    id: 'executive_desk',
    label: 'مكتب إداري عصري وإضاءة دافئة (للأعمال والمديونية)',
    description: 'سطح مكتب تنفيذي أنيق وإضاءة هادئة مناسبة لإشعارات المتجر وسداد المستحقات.',
    accentHex: '#F59E0B',
  },
  {
    id: 'financial_minimal',
    label: 'منصة مالية حديثة وإضاءة احترافية نظيفة',
    description: 'خلفية رقمية راقية بتباين عالٍ مثالية لرسائل الحسابات والفواتير والتذكير بالسداد.',
    accentHex: '#10B981',
  },
];

export const SECTORS: string[] = [
  'تذكير ودي بسداد المديونية',
  'إشعار رسمي لتسوية الحسابات والمستحقات',
  'عرض تسهيلات وجدولة الديون',
  'رسالة شكر وتذكير بالمبالغ المتبقية',
  'مراجعة عميل حقيقي (UGC)',
  'إعلان تيك توك سريع وحماسي',
  'إعلان سينمائي وفخم',
  'أسلوب المشكلة والحل',
  'عروض وتخفيضات نارية',
  'فتح الصندوق (Unboxing)',
  'مقارنة قبل وبعد',
  'طاقة شمسية وبطاريات',
  'إلكترونيات وتقنية',
  'مطاعم وكافيهات ومأكولات',
  'عطور وأزياء وموضة',
  'عناية شخصية وتجميل',
  'أثاث ومنزل وديكور',
  'سيارات وقطع غيار',
  'عقارات ومقاولات',
  'خدمات طبية وصحة',
  'دورات وتعليم ومنصات',
  'متاجر جملة وتجزئة',
  'منتجات حرفية ومحلية',
  'إطلاق منتج جديد حصري',
  'إعلان موسمي وأعياد',
  'إعلان توصيل سريع للباب',
  'إعلان مقارنات الجودة',
  'إعلان قصة نجاح علامة تجارية',
];

export const CREATIVE_ANGLES: string[] = [
  'بافتتاحية خاطفة للأنظار في أول 3 ثوانٍ',
  'بحوار شخصي عفوي كأنه نصيحة صديق',
  'بإيقاع سريع متزامن مع المؤثرات الصوتية',
  'بإبراز الجودة العالية والضمان الحقيقي',
  'بمقارنة ذكية توضح فرق القيمة والسعر',
  'بأسلوب سرد قصصي مشوق من البداية للنهاية',
  'بتركيز مباشر على سرعة النتائج وتوفير الوقت',
  'بأسلوب عرض احترافي للمواصفات والتفاصيل',
  'بإحساس حماس ومنافسة للعرض المحدود',
  'بأسلوب راقٍ وبسيط يناسب جميع الفئات',
];

export const STORE_NEEDS_OPTIONS: string[] = [
  'تحصيل المديونيات والمبالغ المتأخرة بلباقة واحترافية',
  'تذكير العملاء بمواعيد سداد الأقساط والفواتير المفتوحة',
  'تشجيع السداد المبكر بعروض خصم أو جدولة ميسّرة',
  'زيادة المبيعات المباشرة وتلقي الطلبات فوراً',
  'زيادة رسائل الواتساب والاتصالات الهاتفية للمتجر',
  'جذب الزوار إلى مقر المتجر أو الفرع مباشرة',
  'تحقيق انتشار سريع (Viral) وحفظ ومشاركة عالية',
  'إبراز الضمان والصيانة وخدمة ما بعد البيع',
  'توضيح السعر والعرض المحدود لدفع العميل لقرار سريع',
  'بناء الثقة وإثبات جودة المنتج الحقيقي',
  'التعريف بمنتج جديد لم يسبق للجمهور تجربته',
  'استهداف العملاء الباحثين عن أفضل قيمة مقابل السعر',
  'إبراز التوافر الفوري وسرعة التوصيل أو التركيب',
  'تشجيع العملاء على طلب الجملة أو التوريد',
  'ترسيخ هوية المتجر في ذهن المشاهد على المدى الطويل',
];

export const VOICE_PROFILES: VoiceProfile[] = [
  // 8 Male Voices
  {
    id: 'ar-SA-HamedNeural',
    name: 'حامد',
    dialect: 'سعودي / خليجي',
    tone: 'حماسي ومقنع للإعلانات السريعة',
    sampleText: 'يا هلا بكم! عرض اليوم من متجرنا لا يتفوّت، جودة عالية وسعر يرضيكم.',
    label: 'حامد — رجالي سعودي/خليجي حماسي ومقنع',
    localeTag: 'ar-SA',
    pitch: 0.94,
    speechRate: 1.05,
    isFemale: false,
  },
  {
    id: 'ar-AE-HamdanNeural',
    name: 'حمدان',
    dialect: 'إماراتي / خليجي',
    tone: 'فخم وواثق للعلامات الراقية',
    sampleText: 'أهلاً بكم في عالم الفخامة والأصالة، تفاصيل متقنة صُممت خصيصاً لذوقكم الرفيع.',
    label: 'حمدان — رجالي إماراتي فخم وواثق',
    localeTag: 'ar-AE',
    pitch: 0.87,
    speechRate: 0.97,
    isFemale: false,
  },
  {
    id: 'ar-EG-ShakirNeural',
    name: 'شاكر',
    dialect: 'مصري',
    tone: 'حيوي وقريب للناس للتفاعل والمبيعات',
    sampleText: 'أهلاً بيكم! لو بتدور على الجودة والسعر الصح، يبقى لازم تشوف العرض ده دلوقتي.',
    label: 'شاكر — رجالي مصري حيوي وقريب للناس',
    localeTag: 'ar-EG',
    pitch: 0.98,
    speechRate: 1.07,
    isFemale: false,
  },
  {
    id: 'ar-JO-TaimNeural',
    name: 'تيم',
    dialect: 'فصحى / أردني',
    tone: 'واضح ورصين للشرح والمواصفات',
    sampleText: 'مرحباً بكم، نستعرض معكم اليوم أبرز المواصفات والمزايا العملية لهذا المنتج الموثوق.',
    label: 'تيم — رجالي عربي واضح ومناسب للشرح',
    localeTag: 'ar-JO',
    pitch: 0.95,
    speechRate: 1.0,
    isFemale: false,
  },
  {
    id: 'ar-LB-RamiNeural',
    name: 'رامي',
    dialect: 'لبناني',
    tone: 'عصري ومرن للمنتجات الشبابية والتقنية',
    sampleText: 'مرحبا! جربنا تصميم عصري وأداء سريع بيغيّر يومك بالكامل، اطلبوه هلق.',
    label: 'رامي — رجالي لبناني عصري ومرن',
    localeTag: 'ar-LB',
    pitch: 1.02,
    speechRate: 1.05,
    isFemale: false,
  },
  {
    id: 'ar-KW-FahedNeural',
    name: 'فهد',
    dialect: 'كويتي / خليجي',
    tone: 'سريع وحماسي للعروض المحدودة',
    sampleText: 'لحقوا على أقوى خصم هالأسبوع! الكمية محدودة والتوصيل سريع لباب بيتك.',
    label: 'فهد — رجالي كويتي سريع للعروض النارية',
    localeTag: 'ar-KW',
    pitch: 1.0,
    speechRate: 1.11,
    isFemale: false,
  },
  {
    id: 'ar-SY-LaithNeural',
    name: 'ليث',
    dialect: 'شامي / فخم',
    tone: 'جهوري وعميق لإطلاق المنتجات الكبرى',
    sampleText: 'نكشف اليوم عن الإصدار الأحدث كلياً، قوة في الأداء وفخامة في كل تفصيل.',
    label: 'ليث — رجالي جهوري لإطلاق المنتجات',
    localeTag: 'ar-SY',
    pitch: 0.84,
    speechRate: 0.96,
    isFemale: false,
  },
  {
    id: 'ar-MA-JamalNeural',
    name: 'جمال',
    dialect: 'مغاربي / عربي',
    tone: 'دافئ وهادئ للسرد القصصي وبناء الثقة',
    sampleText: 'تجربة حقيقية تستحق الثقة، نرافقكم بخدمة ممتازة وضمان شامل بعد البيع.',
    label: 'جمال — رجالي دافئ وهادئ لبناء الثقة',
    localeTag: 'ar-MA',
    pitch: 0.91,
    speechRate: 0.95,
    isFemale: false,
  },
  // 8 Female Voices
  {
    id: 'ar-SA-ZariyahNeural',
    name: 'زارية',
    dialect: 'سعودية / خليجية',
    tone: 'جذابة وواضحة ومقنعة',
    sampleText: 'حياكم الله! اخترنا لكم اليوم منتج يجمع بين الأناقة والعملية وبضمان يطمنكم.',
    label: 'زارية — نسائي سعودي/خليجي جذاب وواضح',
    localeTag: 'ar-SA',
    pitch: 1.09,
    speechRate: 1.02,
    isFemale: true,
  },
  {
    id: 'ar-EG-SalmaNeural',
    name: 'سلمى',
    dialect: 'مصرية',
    tone: 'طبيعية وعفوية لتجارب العملاء',
    sampleText: 'بصراحة من أحلى الحاجات اللي جربتها الفترة دي، خامة ممتازة وسعر مناسب جداً.',
    label: 'سلمى — نسائي مصري طبيعي وسلس',
    localeTag: 'ar-EG',
    pitch: 1.06,
    speechRate: 1.0,
    isFemale: true,
  },
  {
    id: 'ar-QA-AmalNeural',
    name: 'أمل',
    dialect: 'قطرية / خليجية',
    tone: 'راقية ومؤثرة للعطور والفخامة',
    sampleText: 'تألقي باختيار استثنائي يليق بذوقك، جودة فاخرة وتغليف أنيق يصلك أينما كنتِ.',
    label: 'أمل — نسائي قطري/خليجي راقٍ ومؤثر',
    localeTag: 'ar-QA',
    pitch: 0.99,
    speechRate: 0.96,
    isFemale: true,
  },
  {
    id: 'ar-LB-LaylaNeural',
    name: 'ليلى',
    dialect: 'لبنانية',
    tone: 'عصرية وحيوية للأزياء والتجميل',
    sampleText: 'أهلاً صبايا! إطلالة متجددة ولمسة جمال بتفرق من أول استخدام، لا تفوتوها.',
    label: 'ليلى — نسائي لبناني عصري وحيوي',
    localeTag: 'ar-LB',
    pitch: 1.12,
    speechRate: 1.05,
    isFemale: true,
  },
  {
    id: 'ar-AE-FatimaNeural',
    name: 'فاطمة',
    dialect: 'إماراتية / خليجية',
    tone: 'واثقة ودافئة للخدمات والعناية',
    sampleText: 'نوفر لكم خدمة متكاملة بأعلى معايير الجودة، تواصلوا معنا الآن للحجز الفوري.',
    label: 'فاطمة — نسائي إماراتي دافئ وواثق',
    localeTag: 'ar-AE',
    pitch: 1.02,
    speechRate: 0.98,
    isFemale: true,
  },
  {
    id: 'ar-JO-SanaNeural',
    name: 'سناء',
    dialect: 'فصحى / أردنية',
    tone: 'واضحة ومنظمة للشرح والتعليم',
    sampleText: 'أهلاً بكم، في هذا العرض السريع نتعرف معاً على أهم ثلاث مزايا تجعل اختيارك أسهل.',
    label: 'سناء — نسائي فصحى واضح للشرح',
    localeTag: 'ar-JO',
    pitch: 1.0,
    speechRate: 1.0,
    isFemale: true,
  },
  {
    id: 'ar-KW-NouraNeural',
    name: 'نورة',
    dialect: 'كويتية / خليجية',
    tone: 'مبهجة وسريعة للريلز والتخفيضات',
    sampleText: 'وقفوا لحظة وشوفوا المفاجأة! خصومات نارية لفترة محدودة جداً، اطلبوا الحين.',
    label: 'نورة — نسائي كويتي سريع ومبهج للريلز',
    localeTag: 'ar-KW',
    pitch: 1.14,
    speechRate: 1.09,
    isFemale: true,
  },
  {
    id: 'ar-MA-MounaNeural',
    name: 'منى',
    dialect: 'مغاربية / عربية',
    tone: 'ناعمة وودودة للمنزل والديكور',
    sampleText: 'اجعلوا مساحتكم أكثر دفئاً وراحة مع تشكيلتنا الجديدة المصنوعة بعناية فائقة.',
    label: 'منى — نسائي ناعم وودود للمنزل',
    localeTag: 'ar-MA',
    pitch: 1.04,
    speechRate: 0.97,
    isFemale: true,
  },
];

export const STORE_DISPLAY_MODES: StoreDisplayMode[] = [
  { id: 'auto', label: 'تلقائي متجدد (يتغير بين 10 تصاميم في كل مرة)' },
  { id: '0', label: 'التصميم 1: شريط علوي بإطار نيون + بطاقة تواصل مدمجة' },
  { id: '1', label: 'التصميم 2: شارة متجر بارزة + شريط معلومات عصري' },
  { id: '2', label: 'التصميم 3: بطاقة متجر كلاسيكية + بطاقتان منفصلتان للرقم والعنوان' },
  { id: '3', label: 'التصميم 4: شريط علوي مضيء + بطاقة تواصل بارزة' },
  { id: '4', label: 'التصميم 5: إطار متجر أنيق + فصل بصري للهاتف والعنوان' },
  { id: '5', label: 'التصميم 6: تباين داكن-مضيء احترافي للمنصات القصيرة' },
  { id: '6', label: 'التصميم 7: تصميم زجاجي شفاف (Glassmorphism) بلمسة فاخرة' },
  { id: '7', label: 'التصميم 8: بطاقة إشعار وفاتورة رسمية بإطار ذهبي' },
  { id: '8', label: 'التصميم 9: شريط عرض جانبي متدرج + تذييل حديث' },
  { id: '9', label: 'التصميم 10: تصميم VIP ملكي بإطار مزدوج وتباين عالٍ' },
];

export const DURATION_OPTIONS: number[] = [15, 30, 45, 60];

export const MARKETING_TEMPLATES: MarketingTemplate[] = [
  {
    id: 'product_launch',
    title: 'إطلاق منتج جديد حصري',
    subtitle: 'تشويق وافتتاحية سينمائية تُبرز الابتكار والمواصفات الجديدة وتدفع للطلب المبكر.',
    badge: 'الأكثر طلباً',
    category: TemplateCategory.LAUNCH,
    recommendedDuration: 30,
    defaultVideoStyle: 'إطلاق منتج جديد حصري — بافتتاحية خاطفة للأنظار في أول 3 ثوانٍ',
    defaultStoreNeed: 'التعريف بمنتج جديد لم يسبق للجمهور تجربته',
    promptDirective:
      'ابدأ بجملة تشويقية تثير الفضول حول المنتج الجديد، ثم استعرض أبرز 3 مزايا حصرية بلهجة حماسية واثقة، واختتم بدعوة للسبق في الطلب قبل نفاد الدفعة الأولى.',
    defaultVoiceoverCopy:
      'أخيراً وصل الإصدار الجديد كلياً إلى {store}! نقدم لكم {product} بتصميم مبتكر وأداء استثنائي، {details}. كن من أوائل الحاصلين عليه قبل نفاد الدفعة الأولى، تواصل معنا الآن على {phone} أو تفضل بزيارتنا في {address}.',
    accentHex: '#F59E0B',
    iconKey: 'rocket',
  },
  {
    id: 'sale_announcement',
    title: 'إعلان تخفيضات وعروض نارية',
    subtitle: 'إيقاع سريع ومباشر يركز على السعر، نسبة الخصم، وندرة العرض لتحقيق مبيعات فورية.',
    badge: 'مبيعات فورية',
    category: TemplateCategory.SALES,
    recommendedDuration: 15,
    defaultVideoStyle: 'عروض وتخفيضات نارية — بإحساس حماس ومنافسة للعرض المحدود',
    defaultStoreNeed: 'توضيح السعر والعرض المحدود لدفع العميل لقرار سريع',
    promptDirective:
      'ابدأ بتنبيه عاجل حول العرض أو الخصم المحدود في أول ثانيتين، وأبرز القيمة مقابل السعر والوفر المالي بوضوح، واختتم بدعوة فورية للتواصل على الواتساب أو زيارة المتجر اليوم.',
    defaultVoiceoverCopy:
      'فرصة لا تتكرر لفترة محدودة! في {store} أطلقنا أقوى عرض على {product}، {details}. الكمية محدودة جداً، احجز طلبك الآن عبر الرقم {phone} أو زرنا اليوم في {address}.',
    accentHex: '#FB7185',
    iconKey: 'offer',
  },
  {
    id: 'flash_viral_reel',
    title: 'ريلز وتيك توك سريع (Viral)',
    subtitle: 'خطاف بصري وكلامي سريع في 3 ثوانٍ مع جمل قصيرة متزامنة لرفع المشاركة والحفظ.',
    badge: 'انتشار سريع',
    category: TemplateCategory.VIRAL,
    recommendedDuration: 15,
    defaultVideoStyle: 'إعلان تيك توك سريع وحماسي — بإيقاع سريع متزامن مع المؤثرات الصوتية',
    defaultStoreNeed: 'تحقيق انتشار سريع (Viral) وحفظ ومشاركة عالية',
    promptDirective:
      'استخدم جمل قصيرة إيقاعية عالية الطاقة مناسبة للريلز والشورتس، مع خطاف مفاجئ في البداية يوقف التمرير، وانتقل بسرعة بين المزايا بأسلوب حيوي وعصري.',
    defaultVoiceoverCopy:
      'توقّف ثانية وشاهد الفرق! هذا {product} من {store} سيغيّر تجربتك اليومية بالكامل، {details}. لا تفوّت الفرصة، اطلبه الآن على {phone} — موقعنا {address}.',
    accentHex: '#38BDF8',
    iconKey: 'flash',
  },
  {
    id: 'ugc_customer_review',
    title: 'تجربة ومراجعة عميل (UGC)',
    subtitle: 'أسلوب عفوي قريب للناس كأنه نصيحة صديق مجرّب لبناء ثقة حقيقية بالمنتج.',
    badge: 'ثقة ومصداقية',
    category: TemplateCategory.VIRAL,
    recommendedDuration: 30,
    defaultVideoStyle: 'مراجعة عميل حقيقي (UGC) — بحوار شخصي عفوي كأنه نصيحة صديق',
    defaultStoreNeed: 'بناء الثقة وإثبات جودة المنتج الحقيقي',
    promptDirective:
      "اكتب النص بصيغة تجربة شخصية صادقة وعفوية ('بصراحة جربت...' أو 'لو كنت محتار...')، واشرح كيف حل المنتج مشكلة يومية بواقعية، مع ترشيح المتجر بكل ثقة.",
    defaultVoiceoverCopy:
      'بصراحة لو كنت تبحث عن {product} يعتمد عليه وقت الحاجة، أنصحك بتجربته من {store}. عن تجربة حقيقية: {details}. تعامل راقٍ وتوفر فوري، تواصل معهم على {phone} أو زر فرعهم في {address}.',
    accentHex: '#34D399',
    iconKey: 'voice',
  },
  {
    id: 'problem_solution',
    title: 'المشكلة والحل المقنع',
    subtitle: 'يعرض معاناة العميل أولاً ثم يقدم منتجك كالحل العملي المضمون خطوة بخطوة.',
    badge: 'إقناع عالٍ',
    category: TemplateCategory.SALES,
    recommendedDuration: 30,
    defaultVideoStyle: 'أسلوب المشكلة والحل — بتركيز مباشر على سرعة النتائج وتوفير الوقت',
    defaultStoreNeed: 'زيادة المبيعات المباشرة وتلقي الطلبات فوراً',
    promptDirective:
      'قسّم السيناريو بوضوح إلى: (1) طرح مشكلة يواجهها العميل يومياً، (2) تقديم المنتج كحل ذكي وعملي، (3) إظهار النتيجة والضمان، (4) دعوة واضحة للطلب المباشر.',
    defaultVoiceoverCopy:
      'هل تعبت من الحلول المؤقتة وتبحث عن نتيجة مضمونة؟ الحل العملي بين يديك الآن مع {product} من {store}، {details}. وفّر وقتك وجهدك واطلب الآن عبر {phone} أو تفضل في {address}.',
    accentHex: '#A78BFA',
    iconKey: 'fix',
  },
  {
    id: 'luxury_brand',
    title: 'عرض سينمائي فاخر للعلامة',
    subtitle: 'لغة راقية وهادئة تبرز الفخامة، الخامة المتقنة، والهوية الاحترافية لمتجرك.',
    badge: 'فخامة وهوية',
    category: TemplateCategory.LAUNCH,
    recommendedDuration: 45,
    defaultVideoStyle: 'إعلان سينمائي وفخم — بأسلوب راقٍ وبسيط يناسب جميع الفئات',
    defaultStoreNeed: 'ترسيخ هوية المتجر في ذهن المشاهد على المدى الطويل',
    promptDirective:
      'استخدم لغة عربية فخمة وواثقة وإيقاعاً هادئاً رصيناً يركز على جودة الخامات والتفاصيل الراقية والذوق الرفيع الذي يقدمه المتجر.',
    defaultVoiceoverCopy:
      'لأن الفخامة تبدأ من التفاصيل المتقنة، يقدم لك {store} تجربة استثنائية مع {product}، {details}. جودة تدوم وذوق يليق بك، نسعد بخدمتكم عبر {phone} وفي مقرنا في {address}.',
    accentHex: '#FBBF24',
    iconKey: 'diamond',
  },
  {
    id: 'fast_delivery_service',
    title: 'توصيل سريع وضمان وخدمة',
    subtitle: 'يطمئن المشتري بالضمان الحقيقي، التوفر الفوري، وسرعة التوصيل لباب المنزل.',
    badge: 'طلب واتساب',
    category: TemplateCategory.SALES,
    recommendedDuration: 30,
    defaultVideoStyle: 'إعلان توصيل سريع للباب — بإبراز الجودة العالية والضمان الحقيقي',
    defaultStoreNeed: 'زيادة رسائل الواتساب والاتصالات الهاتفية للمتجر',
    promptDirective:
      'ركّز في النص والمشاهد على سهولة الطلب، التوصيل السريع لباب العميل، والضمان الموثوق وخدمة ما بعد البيع من المتجر، مع إبراز رقم التواصل بوضوح.',
    defaultVoiceoverCopy:
      'اطلب الآن ويصلك إلى باب منزلك بأسرع وقت! يوفر لكم {store} منتج {product} بضمان موثوق وخدمة ما بعد البيع، {details}. راسلنا أو اتصل على {phone}، عنواننا {address}.',
    accentHex: '#2DD4BF',
    iconKey: 'shipping',
  },
  {
    id: 'seasonal_event',
    title: 'حملة موسمية ومناسبات خاصة',
    subtitle: 'صياغة احتفالية دافئة مناسبة لمواسم الأعياد، العودة، والمناسبات الخاصة.',
    badge: 'موسمي',
    category: TemplateCategory.LAUNCH,
    recommendedDuration: 30,
    defaultVideoStyle: 'إعلان موسمي وأعياد — بأسلوب سرد قصصي مشوق من البداية للنهاية',
    defaultStoreNeed: 'جذب الزوار إلى مقر المتجر أو الفرع مباشرة',
    promptDirective:
      'استخدم نبرة دافئة واحتفالية تربط المنتج بأجواء الموسم والهدايا والتجمعات، مع دعوة لزيارة فروع المتجر والاستفادة من باقة الموسم.',
    defaultVoiceoverCopy:
      'احتفل بالموسم بأجمل اختيار لك ولمن تحب! في {store} جهزنا لكم باقة مميزة من {product}، {details}. شاركونا الفرحة وتفضلوا بزيارتنا في {address} أو احجزوا عبر {phone}.',
    accentHex: '#F43F5E',
    iconKey: 'celebration',
  },
  {
    id: 'debt_friendly_reminder',
    title: 'تذكير ودي عام بسداد المستحقات',
    subtitle: 'رسالة راقية ولطيفة لعملاء المتجر تذكّرهم بتسوية حساباتهم الآجلة مع الحفاظ على الود والثقة.',
    badge: 'تحصيل ودي',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 30,
    defaultVideoStyle: 'تذكير ودي بسداد المديونية — بأسلوب راقٍ وبسيط يناسب جميع الفئات',
    defaultStoreNeed: 'تحصيل المديونيات والمبالغ المتأخرة بلباقة واحترافية',
    promptDirective:
      'صمم رسالة فيديو عامة موجهة لجميع عملاء المتجر أصحاب الحسابات الآجلة دون ذكر أسماء أشخاص أو أرقام فواتير أو مبالغ محددة، بأسلوب دافئ ومحترم يشكرهم على ثقتهم ويدعوهم بلطف للمبادرة بالسداد.',
    defaultVoiceoverCopy:
      'عملاءنا الكرام، نعتز دائماً بثقتكم في {store} ونسعد بخدمتكم. نذكّركم بلطف بمراجعة وتسوية رصيد حساباتكم المستحقة، فالتزامكم المستمر يساعدنا على تقديم أفضل خدمة دائماً.{contactClause}',
    accentHex: '#10B981',
    iconKey: 'handshake',
  },
  {
    id: 'debt_formal_notice',
    title: 'إشعار دوري لإقفال الحسابات',
    subtitle: 'تصميم محاسبي احترافي ومهذب لتنبيه عملاء المتجر بمواعيد تسوية الحسابات المفتوحة.',
    badge: 'إشعار محاسبي',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 30,
    defaultVideoStyle: 'إشعار رسمي لتسوية الحسابات والمستحقات — بأسلوب عرض احترافي للمواصفات والتفاصيل',
    defaultStoreNeed: 'تذكير العملاء بمواعيد سداد الأقساط والفواتير المفتوحة',
    promptDirective:
      'استخدم لغة تجارية مهذبة وواضحة ومعمّمة لجميع عملاء المتجر دون تحديد عميل أو مبلغ معين، توضح أهمية تسوية الأرصدة المفتوحة لتحديث الحسابات واستمرار التسهيلات.',
    defaultVoiceoverCopy:
      'إشعار عام من قسم الحسابات في {store}. نرجو من عملائنا الكرام المبادرة بتسوية أرصدتهم المفتوحة ومستحقاتهم الدورية في مواعيدها، حرصاً على تحديث السجلات واستمرار التسهيلات.{contactClause}',
    accentHex: '#F59E0B',
    iconKey: 'receipt',
  },
  {
    id: 'debt_installment_offer',
    title: 'تسهيلات وجدولة سداد مرنة',
    subtitle: 'دعوة إيجابية لعملاء المتجر للاستفادة من حلول السداد الميسرة وترتيب الدفعات.',
    badge: 'حلول مرنة',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 30,
    defaultVideoStyle: 'عرض تسهيلات وجدولة الديون — بأسلوب راقٍ وبسيط يناسب جميع الفئات',
    defaultStoreNeed: 'تشجيع السداد المبكر بعروض خصم أو جدولة ميسّرة',
    promptDirective:
      'خاطب عملاء المتجر بشكل عام دون أسماء أو مبالغ، مع إبراز مرونة المتجر واستعداده لترتيب دفعات ميسّرة وتسهيل إقفال الحسابات بكل يسر وتعاون.',
    defaultVoiceoverCopy:
      'في {store} نحرص دائماً على راحتكم واستمرار شراكتنا معكم. نرحب بتواصلكم لترتيب وتسوية أي أرصدة مستحقة بخطط سداد مرنة ومريحة تناسبكم.{contactClause}',
    accentHex: '#38BDF8',
    iconKey: 'wallet',
  },
  {
    id: 'debt_smart_followup',
    title: 'متابعة سريعة للنشر والواتساب',
    subtitle: 'فيديو قصير ومباشر بصيغة عامة يذكّر عملاء المتجر بسهولة التحويل والسداد السريع.',
    badge: 'رسالة سريعة',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 15,
    defaultVideoStyle: 'رسالة شكر وتذكير بالمبالغ المتبقية — بأسلوب راقٍ وبسيط يناسب جميع الفئات',
    defaultStoreNeed: 'تحصيل المديونيات والمبالغ المتأخرة بلباقة واحترافية',
    promptDirective:
      'اجعل الرسالة قصيرة وعامة لعملاء المتجر دون أي أرقام فواتير أو مبالغ محددة، تركز على سرعة وسهولة السداد والتواصل مع إدارة المتجر.',
    defaultVoiceoverCopy:
      'تحية طيبة من {store}! تذكير لطيف وسريع لعملائنا الكرام بالمبادرة إلى تسوية حساباتهم المستحقة بكل سهولة ويسر.{contactClause}',
    accentHex: '#A78BFA',
    iconKey: 'flash',
  },
  {
    id: 'debt_monthly_closing',
    title: 'تذكير نهاية الشهر والمطابقة',
    subtitle: 'رسالة أنيقة مخصصة لإغلاق الشهر المالي ومطابقة الأرصدة مع جميع العملاء.',
    badge: 'إغلاق شهري',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 30,
    defaultVideoStyle: 'إشعار رسمي لتسوية الحسابات والمستحقات — بأسلوب سرد قصصي مشوق من البداية للنهاية',
    defaultStoreNeed: 'تذكير العملاء بمواعيد سداد الأقساط والفواتير المفتوحة',
    promptDirective:
      'صغ رسالة مهذبة موجهة لعملاء المتجر بمناسبة إقفال الحسابات الشهرية ومطابقة الأرصدة دون ذكر أي أسماء أو مبالغ شخصية.',
    defaultVoiceoverCopy:
      'مع اقتراب موعد الإقفال الشهري للحسابات في {store}، نرجو من جميع عملائنا الكرام مراجعة أرصدتهم واستكمال السداد في أقرب وقت لضمان دقة كشوفاتكم واستمرار المزايا.{contactClause}',
    accentHex: '#2DD4BF',
    iconKey: 'receipt',
  },
  {
    id: 'debt_appreciation_sync',
    title: 'رسالة تقدير وتشجيع السداد',
    subtitle: 'تجمع بين شكر العملاء الملتزمين وتشجيع تسوية الحسابات بأسلوب إيجابي محفز.',
    badge: 'تقدير وثقة',
    category: TemplateCategory.COLLECTION,
    recommendedDuration: 30,
    defaultVideoStyle: 'رسالة شكر وتذكير بالمبالغ المتبقية — بحوار شخصي عفوي كأنه نصيحة صديق',
    defaultStoreNeed: 'تحصيل المديونيات والمبالغ المتأخرة بلباقة واحترافية',
    promptDirective:
      'ابدأ بشكر عملاء المتجر على التزامهم وثقتهم، ثم وجّه دعوة عامة محفزة لتصفية أي حسابات متبقية لتسهيل معاملاتهم القادمة.',
    defaultVoiceoverCopy:
      'شكراً لكل عميل يضع ثقته في {store} ويلتزم بمواعيده. يسعدنا تذكير عملائنا الكرام بتسوية أي حسابات متبقية للاستمتاع الدائم بأفضل العروض والتسهيلات.{contactClause}',
    accentHex: '#FB7185',
    iconKey: 'handshake',
  },
];

const TEMPLATE_COPY_VARIATIONS: Record<string, string[]> = {
  debt_friendly_reminder: [
    'عملاءنا الكرام، نعتز دائماً بثقتكم في {store} ونسعد بخدمتكم. نذكّركم بلطف بمراجعة وتسوية رصيد حساباتكم المستحقة، فالتزامكم المستمر يساعدنا على تقديم أفضل خدمة دائماً.{contactClause}',
    'أهلاً بكم دائماً في {store}. تقديراً لعلاقتنا المميزة مع عملائنا، نذكركم بكل ود بالمبادرة إلى تسوية حساباتكم الآجلة في مواعيدها.{contactClause}',
    'تحية تقدير من أسرة {store}! نلفت عناية عملائنا الكرام إلى أهمية متابعة وتسوية الأرصدة المستحقة أولاً بأول لاستمرار خدماتنا لكم بكل يسر.{contactClause}',
    'شركاءنا الأعزاء في {store}، ثقتكم هي رأس مالنا. نذكّركم بلطف بمراجعة حساباتكم وإتمام السداد الدوري للحفاظ على تميّز تعاملنا معكم.{contactClause}',
  ],
  debt_formal_notice: [
    'إشعار عام من قسم الحسابات في {store}. نرجو من عملائنا الكرام المبادرة بتسوية أرصدتهم المفتوحة ومستحقاتهم الدورية في مواعيدها، حرصاً على تحديث السجلات واستمرار التسهيلات.{contactClause}',
    'تنبيه مالي محترم من إدارة {store}: حرصاً على انتظام الحسابات الآجلة، نرجو من جميع العملاء الكرام استكمال تسوية المستحقات المستحقة قبل إقفال الدورة الحالية.{contactClause}',
    'إلى عملائنا الكرام في {store}: نود إشعاركم بأهمية تصفية الحسابات المفتوحة ومراجعة قسم المحاسبة لإبقاء التسهيلات الائتمانية مفعّلة دون انقطاع.{contactClause}',
  ],
  debt_installment_offer: [
    'في {store} نحرص دائماً على راحتكم واستمرار شراكتنا معكم. نرحب بتواصلكم لترتيب وتسوية أي أرصدة مستحقة بخطط سداد مرنة ومريحة تناسبكم.{contactClause}',
    'حلول سداد ميسّرة من {store}! نساعد عملاءنا الكرام على إنهاء حساباتهم المفتوحة بكل مرونة وتفاهم، بادر بالتواصل لترتيب خطة السداد المناسبة.{contactClause}',
    'عميلنا الكريم، يهمنا استمرار تعاملنا المثمر في {store}. لتسهيل إغلاق الحسابات المتبقية، نفتح لكم باب التسوية المرنة والتنسيق المباشر مع الإدارة.{contactClause}',
  ],
  debt_smart_followup: [
    'تحية طيبة من {store}! تذكير لطيف وسريع لعملائنا الكرام بالمبادرة إلى تسوية حساباتهم المستحقة بكل سهولة ويسر.{contactClause}',
    'تذكير سريع وراقٍ من {store}: لراحتكم، يمكنكم إتمام تسوية حساباتكم المستحقة الآن بكل سلاسة، نشكر التزامكم وتعاونكم الدائم!{contactClause}',
    'مساء الخير من {store}! رسالة تذكير ودية لعملائنا الأعزاء بمراجعة أرصدتهم وإتمام السداد في الوقت المحدد.{contactClause}',
  ],
  debt_monthly_closing: [
    'مع اقتراب موعد الإقفال الشهري للحسابات في {store}، نرجو من جميع عملائنا الكرام مراجعة أرصدتهم واستكمال السداد في أقرب وقت لضمان دقة كشوفاتكم واستمرار المزايا.{contactClause}',
    'عملاء {store} الكرام، حرصاً على إقفال المطابقة الشهرية بسلاسة، ندعوكم لتسوية حساباتكم الدورية وتأكيد الإيداع أو التحويل قبل نهاية الشهر.{contactClause}',
  ],
  debt_appreciation_sync: [
    'شكراً لكل عميل يضع ثقته في {store} ويلتزم بمواعيده. يسعدنا تذكير عملائنا الكرام بتسوية أي حسابات متبقية للاستمتاع الدائم بأفضل العروض والتسهيلات.{contactClause}',
    'في {store} نُقدّر وفاء عملائنا والتزامهم، ونذكّركم بكل ود بمبادرة سداد الأرصدة المستحقة لتستمر شراكتنا الناجحة دائماً.{contactClause}',
  ],
};

function buildOptionalContactClause(phone: string, address: string): string {
  const p = phone.trim();
  const a = address.trim();
  if (p && a) {
    return ` للتواصل أو تأكيد السداد يرجى الاتصال على ${p}، أو زيارتنا في ${a}.`;
  }
  if (p) {
    return ` للتواصل أو تأكيد السداد يرجى الاتصال على ${p}.`;
  }
  if (a) {
    return ` يسعدنا استقبالكم في مقرنا بـ ${a}.`;
  }
  return '';
}

export function renderTemplateVoiceoverCopy(params: {
  template: MarketingTemplate;
  storeName: string;
  productName: string;
  productDetails: string;
  phone: string;
  address: string;
  variationIndex?: number;
}): string {
  const isCollection = params.template.category === TemplateCategory.COLLECTION;
  const store = params.storeName.trim() || 'متجرنا';
  const product = params.productName.trim() || 'منتجنا المميز';
  const details = params.productDetails.trim() || 'بجودة عالية ومواصفات عملية وضمان شامل';
  const contact = params.phone.trim();
  const loc = params.address.trim();
  const contactClause = buildOptionalContactClause(contact, loc);

  const variations = TEMPLATE_COPY_VARIATIONS[params.template.id];
  const rawTemplate =
    variations && variations.length > 0
      ? variations[
          params.variationIndex !== undefined
            ? ((params.variationIndex % variations.length) + variations.length) % variations.length
            : Math.floor(Math.random() * variations.length)
        ]
      : params.template.defaultVoiceoverCopy;

  if (isCollection) {
    return rawTemplate
      .replaceAll('{store}', store)
      .replaceAll('{contactClause}', contactClause)
      .replace(/\s+/g, ' ')
      .trim();
  }

  let output = rawTemplate
    .replaceAll('{store}', store)
    .replaceAll('{product}', product)
    .replaceAll('{details}', details);

  if (contact) {
    output = output.replaceAll('{phone}', contact);
  } else {
    output = output
      .replace(/،?\s*(عبر الرقم|على الرقم|عبر|على|معهم على|اتصل على|احجزوا عبر)\s*\{phone\}/g, '')
      .replaceAll('{phone}', '');
  }

  if (loc) {
    output = output.replaceAll('{address}', loc);
  } else {
    output = output
      .replace(/،?\s*(أو زرنا اليوم في|أو تفضل بزيارتنا في|— موقعنا|أو زر فرعهم في|أو تفضل في|وفي مقرنا في|عنواننا|تفضلوا بزيارتنا في|في)\s*\{address\}/g, '')
      .replaceAll('{address}', '');
  }

  return output.replace(/\s{2,}/g, ' ').trim();
}

export function getAllVideoStyles(): string[] {
  const result: string[] = [];
  for (const sector of SECTORS) {
    for (const angle of CREATIVE_ANGLES) {
      result.push(`${sector} — ${angle}`);
    }
  }
  return result;
}
