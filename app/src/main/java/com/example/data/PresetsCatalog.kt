package com.example.data

data class VoiceProfile(
    val id: String,
    val label: String,
    val localeTag: String,
    val pitch: Float,
    val speechRate: Float,
    val isFemale: Boolean
)

data class StoreDisplayMode(
    val id: String,
    val label: String
)

object PresetsCatalog {

    val SECTORS = listOf(
        "مراجعة عميل حقيقي (UGC)",
        "إعلان تيك توك سريع وحماسي",
        "إعلان سينمائي وفخم",
        "أسلوب المشكلة والحل",
        "عروض وتخفيضات نارية",
        "فتح الصندوق (Unboxing)",
        "مقارنة قبل وبعد",
        "طاقة شمسية وبطاريات",
        "إلكترونيات وتقنية",
        "مطاعم وكافيهات ومأكولات",
        "عطور وأزياء وموضة",
        "عناية شخصية وتجميل",
        "أثاث ومنزل وديكور",
        "سيارات وقطع غيار",
        "عقارات ومقاولات",
        "خدمات طبية وصحة",
        "دورات وتعليم ومنصات",
        "متاجر جملة وتجزئة",
        "منتجات حرفية ومحلية",
        "إطلاق منتج جديد حصري",
        "إعلان موسمي وأعياد",
        "إعلان توصيل سريع للباب",
        "إعلان مقارنات الجودة",
        "إعلان قصة نجاح علامة تجارية"
    )

    val CREATIVE_ANGLES = listOf(
        "بافتتاحية خاطفة للأنظار في أول 3 ثوانٍ",
        "بحوار شخصي عفوي كأنه نصيحة صديق",
        "بإيقاع سريع متزامن مع المؤثرات الصوتية",
        "بإبراز الجودة العالية والضمان الحقيقي",
        "بمقارنة ذكية توضح فرق القيمة والسعر",
        "بأسلوب سرد قصصي مشوق من البداية للنهاية",
        "بتركيز مباشر على سرعة النتائج وتوفير الوقت",
        "بأسلوب عرض احترافي للمواصفات والتفاصيل",
        "بإحساس حماس ومنافسة للعرض المحدود",
        "بأسلوب راقٍ وبسيط يناسب جميع الفئات"
    )

    val STORE_NEEDS_OPTIONS = listOf(
        "زيادة المبيعات المباشرة وتلقي الطلبات فوراً",
        "زيادة رسائل الواتساب والاتصالات الهاتفية للمتجر",
        "جذب الزوار إلى مقر المتجر أو الفرع مباشرة",
        "تحقيق انتشار سريع (Viral) وحفظ ومشاركة عالية",
        "إبراز الضمان والصيانة وخدمة ما بعد البيع",
        "توضيح السعر والعرض المحدود لدفع العميل لقرار سريع",
        "بناء الثقة وإثبات جودة المنتج الحقيقي",
        "التعريف بمنتج جديد لم يسبق للجمهور تجربته",
        "استهداف العملاء الباحثين عن أفضل قيمة مقابل السعر",
        "إبراز التوافر الفوري وسرعة التوصيل أو التركيب",
        "تشجيع العملاء على طلب الجملة أو التوريد",
        "ترسيخ هوية المتجر في ذهن المشاهد على المدى الطويل"
    )

    val VOICE_PROFILES = listOf(
        VoiceProfile(
            id = "ar-SA-HamedNeural",
            label = "حامد — رجالي سعودي/خليجي حماسي ومقنع",
            localeTag = "ar-SA",
            pitch = 0.92f,
            speechRate = 1.05f,
            isFemale = false
        ),
        VoiceProfile(
            id = "ar-SA-ZariyahNeural",
            label = "زارية — نسائي سعودي/خليجي جذاب وواضح",
            localeTag = "ar-SA",
            pitch = 1.16f,
            speechRate = 1.02f,
            isFemale = true
        ),
        VoiceProfile(
            id = "ar-EG-ShakirNeural",
            label = "شاكر — رجالي مصري حيوي وقريب للناس",
            localeTag = "ar-EG",
            pitch = 0.95f,
            speechRate = 1.08f,
            isFemale = false
        ),
        VoiceProfile(
            id = "ar-EG-SalmaNeural",
            label = "سلمى — نسائي مصري طبيعي وسلس",
            localeTag = "ar-EG",
            pitch = 1.14f,
            speechRate = 1.00f,
            isFemale = true
        ),
        VoiceProfile(
            id = "ar-AE-HamdanNeural",
            label = "حمدان — رجالي إماراتي فخم وواثق",
            localeTag = "ar-AE",
            pitch = 0.88f,
            speechRate = 0.98f,
            isFemale = false
        ),
        VoiceProfile(
            id = "ar-JO-TaimNeural",
            label = "تيم — رجالي عربي واضح ومناسب للشرح",
            localeTag = "ar-JO",
            pitch = 0.96f,
            speechRate = 1.00f,
            isFemale = false
        ),
        VoiceProfile(
            id = "ar-LB-RamiNeural",
            label = "رامي — رجالي لبناني عصري ومرن",
            localeTag = "ar-LB",
            pitch = 1.00f,
            speechRate = 1.06f,
            isFemale = false
        ),
        VoiceProfile(
            id = "ar-QA-AmalNeural",
            label = "أمل — نسائي قطري/خليجي راقٍ ومؤثر",
            localeTag = "ar-QA",
            pitch = 1.12f,
            speechRate = 0.97f,
            isFemale = true
        )
    )

    val STORE_DISPLAY_MODES = listOf(
        StoreDisplayMode("auto", "تلقائي متجدد (يتغير في كل مرة)"),
        StoreDisplayMode("0", "النمط 1: شريط علوي بإطار نيون + بطاقة تواصل مدمجة"),
        StoreDisplayMode("1", "النمط 2: شارة متجر بارزة + شريط معلومات عصري"),
        StoreDisplayMode("2", "النمط 3: بطاقة متجر كلاسيكية + بطاقتان منفصلتان للرقم والعنوان"),
        StoreDisplayMode("3", "النمط 4: شريط علوي مضيء + بطاقة تواصل بارزة"),
        StoreDisplayMode("4", "النمط 5: إطار متجر أنيق + فصل بصري للهاتف والعنوان"),
        StoreDisplayMode("5", "النمط 6: تباين داكن-مضيء احترافي للمنصات القصيرة")
    )

    val DURATION_OPTIONS = listOf(15, 30, 45, 60)

    val MARKETING_TEMPLATES = listOf(
        MarketingTemplate(
            id = "product_launch",
            title = "إطلاق منتج جديد حصري",
            subtitle = "تشويق وافتتاحية سينمائية تُبرز الابتكار والمواصفات الجديدة وتدفع للطلب المبكر.",
            badge = "الأكثر طلباً",
            category = TemplateCategory.LAUNCH,
            recommendedDuration = 30,
            defaultVideoStyle = "إطلاق منتج جديد حصري — بافتتاحية خاطفة للأنظار في أول 3 ثوانٍ",
            defaultStoreNeed = "التعريف بمنتج جديد لم يسبق للجمهور تجربته",
            promptDirective = "ابدأ بجملة تشويقية تثير الفضول حول المنتج الجديد، ثم استعرض أبرز 3 مزايا حصرية بلهجة حماسية واثقة، واختتم بدعوة للسبق في الطلب قبل نفاد الدفعة الأولى.",
            defaultVoiceoverCopy = "أخيراً وصل الإصدار الجديد كلياً إلى {store}! نقدم لكم {product} بتصميم مبتكر وأداء استثنائي، {details}. كن من أوائل الحاصلين عليه قبل نفاد الدفعة الأولى، تواصل معنا الآن على {phone} أو تفضل بزيارتنا في {address}.",
            accentHex = 0xFFF59E0B,
            iconKey = "rocket"
        ),
        MarketingTemplate(
            id = "sale_announcement",
            title = "إعلان تخفيضات وعروض نارية",
            subtitle = "إيقاع سريع ومباشر يركز على السعر، نسبة الخصم، وندرة العرض لتحقيق مبيعات فورية.",
            badge = "مبيعات فورية",
            category = TemplateCategory.SALES,
            recommendedDuration = 15,
            defaultVideoStyle = "عروض وتخفيضات نارية — بإحساس حماس ومنافسة للعرض المحدود",
            defaultStoreNeed = "توضيح السعر والعرض المحدود لدفع العميل لقرار سريع",
            promptDirective = "ابدأ بتنبيه عاجل حول العرض أو الخصم المحدود في أول ثانيتين، وأبرز القيمة مقابل السعر والوفر المالي بوضوح، واختتم بدعوة فورية للتواصل على الواتساب أو زيارة المتجر اليوم.",
            defaultVoiceoverCopy = "فرصة لا تتكرر لفترة محدودة! في {store} أطلقنا أقوى عرض على {product}، {details}. الكمية محدودة جداً، احجز طلبك الآن عبر الرقم {phone} أو زرنا اليوم في {address}.",
            accentHex = 0xFFFB7185,
            iconKey = "offer"
        ),
        MarketingTemplate(
            id = "flash_viral_reel",
            title = "ريلز وتيك توك سريع (Viral)",
            subtitle = "خطاف بصري وكلامي سريع في 3 ثوانٍ مع جمل قصيرة متزامنة لرفع المشاركة والحفظ.",
            badge = "انتشار سريع",
            category = TemplateCategory.VIRAL,
            recommendedDuration = 15,
            defaultVideoStyle = "إعلان تيك توك سريع وحماسي — بإيقاع سريع متزامن مع المؤثرات الصوتية",
            defaultStoreNeed = "تحقيق انتشار سريع (Viral) وحفظ ومشاركة عالية",
            promptDirective = "استخدم جمل قصيرة إيقاعية عالية الطاقة مناسبة للريلز والشورتس، مع خطاف مفاجئ في البداية يوقف التمرير، وانتقل بسرعة بين المزايا بأسلوب حيوي وعصري.",
            defaultVoiceoverCopy = "توقّف ثانية وشاهد الفرق! هذا {product} من {store} سيغيّر تجربتك اليومية بالكامل، {details}. لا تفوّت الفرصة، اطلبه الآن على {phone} — موقعنا {address}.",
            accentHex = 0xFF38BDF8,
            iconKey = "flash"
        ),
        MarketingTemplate(
            id = "ugc_customer_review",
            title = "تجربة ومراجعة عميل (UGC)",
            subtitle = "أسلوب عفوي قريب للناس كأنه نصيحة صديق مجرّب لبناء ثقة حقيقية بالمنتج.",
            badge = "ثقة ومصداقية",
            category = TemplateCategory.VIRAL,
            recommendedDuration = 30,
            defaultVideoStyle = "مراجعة عميل حقيقي (UGC) — بحوار شخصي عفوي كأنه نصيحة صديق",
            defaultStoreNeed = "بناء الثقة وإثبات جودة المنتج الحقيقية",
            promptDirective = "اكتب النص بصيغة تجربة شخصية صادقة وعفوية ('بصراحة جربت...' أو 'لو كنت محتار...')، واشرح كيف حل المنتج مشكلة يومية بواقعية، مع ترشيح المتجر بكل ثقة.",
            defaultVoiceoverCopy = "بصراحة لو كنت تبحث عن {product} يعتمد عليه وقت الحاجة، أنصحك بتجربته من {store}. عن تجربة حقيقية: {details}. تعامل راقٍ وتوفر فوري، تواصل معهم على {phone} أو زر فرعهم في {address}.",
            accentHex = 0xFF34D399,
            iconKey = "voice"
        ),
        MarketingTemplate(
            id = "problem_solution",
            title = "المشكلة والحل المقنع",
            subtitle = "يعرض معاناة العميل أولاً ثم يقدم منتجك كالحل العملي المضمون خطوة بخطوة.",
            badge = "إقناع عالٍ",
            category = TemplateCategory.SALES,
            recommendedDuration = 30,
            defaultVideoStyle = "أسلوب المشكلة والحل — بتركيز مباشر على سرعة النتائج وتوفير الوقت",
            defaultStoreNeed = "زيادة المبيعات المباشرة وتلقي الطلبات فوراً",
            promptDirective = "قسّم السيناريو بوضوح إلى: (1) طرح مشكلة يواجهها العميل يومياً، (2) تقديم المنتج كحل ذكي وعملي، (3) إظهار النتيجة والضمان، (4) دعوة واضحة للطلب المباشر.",
            defaultVoiceoverCopy = "هل تعبت من الحلول المؤقتة وتبحث عن نتيجة مضمونة؟ الحل العملي بين يديك الآن مع {product} من {store}، {details}. وفّر وقتك وجهدك واطلب الآن عبر {phone} أو تفضل في {address}.",
            accentHex = 0xFFA78BFA,
            iconKey = "fix"
        ),
        MarketingTemplate(
            id = "luxury_brand",
            title = "عرض سينمائي فاخر للعلامة",
            subtitle = "لغة راقية وهادئة تبرز الفخامة، الخامة المتقنة، والهوية الاحترافية لمتجرك.",
            badge = "فخامة وهوية",
            category = TemplateCategory.LAUNCH,
            recommendedDuration = 45,
            defaultVideoStyle = "إعلان سينمائي وفخم — بأسلوب راقٍ وبسيط يناسب جميع الفئات",
            defaultStoreNeed = "ترسيخ هوية المتجر في ذهن المشاهد على المدى الطويل",
            promptDirective = "استخدم لغة عربية فخمة وواثقة وإيقاعاً هادئاً رصيناً يركز على جودة الخامات والتفاصيل الراقية والذوق الرفيع الذي يقدمه المتجر.",
            defaultVoiceoverCopy = "لأن الفخامة تبدأ من التفاصيل المتقنة، يقدم لك {store} تجربة استثنائية مع {product}، {details}. جودة تدوم وذوق يليق بك، نسعد بخدمتكم عبر {phone} وفي مقرنا في {address}.",
            accentHex = 0xFFFBBF24,
            iconKey = "diamond"
        ),
        MarketingTemplate(
            id = "fast_delivery_service",
            title = "توصيل سريع وضمان وخدمة",
            subtitle = "يطمئن المشتري بالضمان الحقيقي، التوفر الفوري، وسرعة التوصيل لباب المنزل.",
            badge = "طلب واتساب",
            category = TemplateCategory.SALES,
            recommendedDuration = 30,
            defaultVideoStyle = "إعلان توصيل سريع للباب — بإبراز الجودة العالية والضمان الحقيقي",
            defaultStoreNeed = "زيادة رسائل الواتساب والاتصالات الهاتفية للمتجر",
            promptDirective = "ركّز في النص والمشاهد على سهولة الطلب، التوصيل السريع لباب العميل، والضمان الموثوق وخدمة ما بعد البيع من المتجر، مع إبراز رقم التواصل بوضوح.",
            defaultVoiceoverCopy = "اطلب الآن ويصلك إلى باب منزلك بأسرع وقت! يوفر لكم {store} منتج {product} بضمان موثوق وخدمة ما بعد البيع، {details}. راسلنا أو اتصل على {phone}، عنواننا {address}.",
            accentHex = 0xFF2DD4BF,
            iconKey = "shipping"
        ),
        MarketingTemplate(
            id = "seasonal_event",
            title = "حملة موسمية ومناسبات خاصة",
            subtitle = "صياغة احتفالية دافئة مناسبة لمواسم الأعياد، العودة، والمناسبات الخاصة.",
            badge = "موسمي",
            category = TemplateCategory.LAUNCH,
            recommendedDuration = 30,
            defaultVideoStyle = "إعلان موسمي وأعياد — بأسلوب سرد قصصي مشوق من البداية للنهاية",
            defaultStoreNeed = "جذب الزوار إلى مقر المتجر أو الفرع مباشرة",
            promptDirective = "استخدم نبرة دافئة واحتفالية تربط المنتج بأجواء الموسم والهدايا والتجمعات، مع دعوة لزيارة فروع المتجر والاستفادة من باقة الموسم.",
            defaultVoiceoverCopy = "احتفل بالموسم بأجمل اختيار لك ولمن تحب! في {store} جهزنا لكم باقة مميزة من {product}، {details}. شاركونا الفرحة وتفضلوا بزيارتنا في {address} أو احجزوا عبر {phone}.",
            accentHex = 0xFFF43F5E,
            iconKey = "celebration"
        )
    )

    fun renderTemplateVoiceoverCopy(
        template: MarketingTemplate,
        storeName: String,
        productName: String,
        productDetails: String,
        phone: String,
        address: String
    ): String {
        val store = storeName.trim().ifBlank { "متجر النخبة الحديثة" }
        val product = productName.trim().ifBlank { "المنتج المميز" }
        val details = productDetails.trim().ifBlank { "بجودة عالية ومواصفات عملية وضمان شامل" }
        val contact = phone.trim().ifBlank { "777123456" }
        val loc = address.trim().ifBlank { "فرعنا الرئيسي" }

        return template.defaultVoiceoverCopy
            .replace("{store}", store)
            .replace("{product}", product)
            .replace("{details}", details)
            .replace("{phone}", contact)
            .replace("{address}", loc)
    }

    fun getAllVideoStyles(): List<String> = buildList(SECTORS.size * CREATIVE_ANGLES.size) {
        for (sector in SECTORS) {
            for (angle in CREATIVE_ANGLES) {
                add("$sector — $angle")
            }
        }
    }
}
