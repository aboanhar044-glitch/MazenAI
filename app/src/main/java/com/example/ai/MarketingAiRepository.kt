package com.example.ai

import android.content.Context
import android.graphics.Bitmap
import android.util.Log
import com.example.data.MarketingRequest
import com.example.data.MarketingScene
import com.example.data.MarketingScript
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

private const val TAG = "MarketingAiRepo"
private const val DEFAULT_MODEL = "gemini-3.8-flash"

class MarketingAiRepository(context: Context) {

    private val appContext = context.applicationContext

    private val visionModel by lazy {
        Firebase.ai.generativeModel(modelName = DEFAULT_MODEL)
    }

    private val scriptSchema = Schema.obj(
        properties = mapOf(
            "full_voiceover" to Schema.string(
                description = "نص تعليق صوتي وحوار تسويقي مترابط وطبيعي باللغة العربية يضم اسم المتجر والمنتج ورقم التواصل والعنوان"
            ),
            "scenes" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "caption" to Schema.string(
                            description = "جملة قصيرة واضحة للعرض على الفيديو من 3 إلى 7 كلمات باللغة العربية"
                        ),
                        "sub_badge" to Schema.string(
                            description = "وسم مختصر من كلمة إلى كلمتين مثل: عرض خاص، الجودة، اطلب الآن"
                        ),
                        "ai_motion_prompt" to Schema.string(
                            description = "Detailed cinematic vertical 9:16 video motion description in English"
                        )
                    )
                ),
                description = "قائمة المشاهد التسويقية المتسلسلة"
            )
        )
    )

    private val scriptModel by lazy {
        Firebase.ai.generativeModel(
            modelName = DEFAULT_MODEL,
            generationConfig = generationConfig {
                responseMimeType = "application/json"
                responseSchema = scriptSchema
            }
        )
    }

    suspend fun analyzeProductImages(
        bitmaps: List<Bitmap>,
        productName: String,
        extraNotes: String,
        template: com.example.data.MarketingTemplate
    ): String {
        val sampleBitmaps = bitmaps.take(2).map { scaleForAi(it, 512) }
        if (sampleBitmaps.isEmpty()) {
            return "Product: $productName. Template: ${template.title}. Scene idea: $extraNotes".trim()
        }

        val prompt = """
            Analyze the uploaded product image(s) carefully for a 9:16 vertical commercial video.
            Product name: $productName
            Marketing template: ${template.title} (${template.subtitle})
            User scene / notes: ${extraNotes.ifBlank { "None" }}

            Describe concisely in English:
            1. Exact visual appearance of the product (type, shape, dominant colors, any visible labels/logos/style).
            2. Best realistic commercial scenes and angles that fit the product, the marketing template goal, and user notes.
            Keep it factual to the image.
        """.trimIndent()

        return try {
            FirebaseInitializer.ensureInitialized(appContext)
            val response = withTimeout(60_000L) {
                visionModel.generateContent(
                    content {
                        text(prompt)
                        for (bmp in sampleBitmaps) {
                            image(bmp)
                        }
                    }
                )
            }
            val text = response.text?.trim()
            if (text.isNullOrBlank()) {
                throw IllegalStateException("لم يُعد نموذج الذكاء الاصطناعي وصفاً بصرياً للمنتج.")
            }
            text
        } catch (e: TimeoutCancellationException) {
            Log.e(TAG, "Vision analysis timed out", e)
            throw IllegalStateException("انتهت مهلة تحليل صور المنتج بالذكاء الاصطناعي (60 ثانية). يرجى المحاولة مجدداً.", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Vision analysis failed", e)
            throw IllegalStateException(
                "تعذر تحليل صور المنتج بالذكاء الاصطناعي: ${e.localizedMessage ?: "خطأ غير معروف"}",
                e
            )
        }
    }

    suspend fun generateScriptAndDialogue(
        request: MarketingRequest,
        visualContext: String
    ): MarketingScript {
        val sceneCount = (request.durationSeconds / 6).coerceIn(3, 5)
        val template = request.selectedTemplate
        val prompt = """
            أنت مخرج إعلانات ومؤلف حوارات تسويقية احترافية لمنصات TikTok و Reels و Shorts بأسلوب إنتاج سينمائي.
            صمم سيناريو إعلانياً قصصياً واقعياً ومشوّقاً باللغة العربية الفصحى المبسطة أو اللهجة البيضاء الجذابة بناءً على:
            - القالب التسويقي المختار: ${template.title} (${template.subtitle})
            - التوجيه الإبداعي الخاص بالقالب (التزم به في بنية النص والمشاهد): ${template.promptDirective}
            - اسم المتجر / الشركة: ${request.storeName.trim()}
            - أرقام التواصل: ${request.phone.trim()}
            - العنوان: ${request.address.trim()}
            - المنتج / الخدمة: ${request.productName.trim()}
            - مواصفات وتفاصيل المنتج: ${request.productDetails.trim()}
            - نوع وأسلوب الفيديو: ${request.videoStyle.trim()}
            - احتياج صاحب المتجر الأساسي: ${request.storeNeed.trim()}
            - تفاصيل وشروط إضافية: ${request.extraNotes.trim().ifBlank { "لا يوجد" }}
            - التحليل البصري للمنتج من الصور: ${visualContext.ifBlank { request.productName }}
            - المدة المستهدفة: ${request.durationSeconds} ثانية (مقسمة إلى $sceneCount مشاهد متسلسلة).

            شروط مهمة:
            1. يجب أن يتبع السيناريو والمشاهد التوجيه الإبداعي للقالب المختار (${template.title}) بدقة.
            2. يجب أن يذكر النص الصوتي اسم المتجر (${request.storeName.trim()}) واسم المنتج (${request.productName.trim()}) ورقم التواصل (${request.phone.trim()}) والعنوان (${request.address.trim()}) بشكل واضح وسلس.
            3. أنشئ بالضبط $sceneCount مشاهد في قائمة scenes، كل مشهد يحتوي على caption عربي قصير (3 إلى 7 كلمات) و sub_badge عربي قصير (كلمة أو كلمتين) و ai_motion_prompt بالإنجليزية.
            4. اضبط طول full_voiceover ليتناسب بشكل طبيعي مع مدة ${request.durationSeconds} ثانية.
        """.trimIndent()

        return try {
            FirebaseInitializer.ensureInitialized(appContext)
            val response = withTimeout(60_000L) {
                scriptModel.generateContent(prompt)
            }
            val jsonString = response.text
                ?: throw IllegalStateException("لم يُعد نموذج الذكاء الاصطناعي نص السيناريو.")

            val json = JSONObject(jsonString)
            val fullVoiceover = json.optString("full_voiceover").trim()
            if (fullVoiceover.isBlank()) {
                throw IllegalStateException("النص المنطوق المولّد فارغ.")
            }

            val scenesArray = json.optJSONArray("scenes")
            val parsedScenes = mutableListOf<MarketingScene>()
            if (scenesArray != null) {
                for (i in 0 until scenesArray.length()) {
                    val item = scenesArray.optJSONObject(i) ?: continue
                    val caption = item.optString("caption").trim()
                        .ifBlank { request.productName.trim() }
                    val subBadge = item.optString("sub_badge").trim()
                        .ifBlank { request.storeName.trim() }
                    val motionPrompt = item.optString("ai_motion_prompt").trim()
                        .ifBlank { "Cinematic 9:16 showcase of ${request.productName}" }
                    parsedScenes.add(
                        MarketingScene(
                            caption = caption,
                            subBadge = subBadge,
                            aiMotionPrompt = motionPrompt
                        )
                    )
                }
            }

            if (parsedScenes.isEmpty()) {
                parsedScenes.add(
                    MarketingScene(
                        caption = request.productName.trim(),
                        subBadge = request.storeName.trim(),
                        aiMotionPrompt = "Cinematic 9:16 vertical product showcase"
                    )
                )
            }

            MarketingScript(
                fullVoiceover = fullVoiceover,
                scenes = parsedScenes
            )
        } catch (e: TimeoutCancellationException) {
            Log.e(TAG, "Script generation timed out", e)
            throw IllegalStateException("انتهت مهلة تأليف السيناريو التسويقي (60 ثانية). يرجى المحاولة مجدداً.", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Script generation failed", e)
            throw IllegalStateException(
                "تعذر تأليف السيناريو بالذكاء الاصطناعي: ${e.localizedMessage ?: "خطأ غير معروف"}",
                e
            )
        }
    }

    suspend fun generateVoiceoverCopyForTemplate(
        template: com.example.data.MarketingTemplate,
        storeName: String,
        productName: String,
        productDetails: String,
        phone: String,
        address: String,
        durationSeconds: Int
    ): String {
        val safeStore = storeName.trim().ifBlank { "متجر النخبة الحديثة" }
        val safeProduct = productName.trim().ifBlank { "المنتج المميز" }
        val safeDetails = productDetails.trim().ifBlank { "جودة عالية وسعر منافس وضمان موثوق" }
        val safePhone = phone.trim().ifBlank { "777123456" }
        val safeAddress = address.trim().ifBlank { "الفرع الرئيسي" }

        val prompt = """
            أنت كاتب إعلانات صوتية محترف باللغة العربية.
            اكتب نص تعليق صوتي (Voice-over) جاهز للقراءة مباشرة بدون أي رموز أو تنسيق أو عناوين، بناءً على القالب التسويقي التالي:
            - القالب: ${template.title} (${template.subtitle})
            - التوجيه الإبداعي: ${template.promptDirective}
            - اسم المتجر: $safeStore
            - المنتج: $safeProduct
            - المميزات والتفاصيل: $safeDetails
            - رقم التواصل: $safePhone
            - العنوان: $safeAddress
            - المدة المستهدفة: $durationSeconds ثانية.

            أعد النص المنطوق فقط باللغة العربية الواضحة والسلسة مع علامات الترقيم المناسبة للإلقاء الصوتي.
        """.trimIndent()

        return try {
            FirebaseInitializer.ensureInitialized(appContext)
            val response = withTimeout(60_000L) {
                visionModel.generateContent(prompt)
            }
            val text = response.text?.trim()
            if (text.isNullOrBlank()) {
                throw IllegalStateException("لم يُعد نموذج الذكاء الاصطناعي نص التعليق الصوتي.")
            }
            text
        } catch (e: TimeoutCancellationException) {
            Log.e(TAG, "Voiceover copy generation timed out", e)
            throw IllegalStateException("انتهت مهلة توليد النص الصوتي (60 ثانية). يرجى المحاولة مجدداً.", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Voiceover copy generation failed", e)
            throw IllegalStateException(
                "تعذر توليد النص الصوتي بالذكاء الاصطناعي: ${e.localizedMessage ?: "خطأ غير معروف"}",
                e
            )
        }
    }

    private fun scaleForAi(source: Bitmap, maxDim: Int): Bitmap {
        val w = source.width
        val h = source.height
        if (w <= maxDim && h <= maxDim) return source
        val scale = maxDim.toFloat() / maxOf(w, h)
        val newW = (w * scale).toInt().coerceAtLeast(1)
        val newH = (h * scale).toInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(source, newW, newH, true)
    }
}
