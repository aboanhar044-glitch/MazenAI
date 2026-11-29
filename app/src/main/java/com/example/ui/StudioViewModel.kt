package com.example.ui

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.ai.MarketingAiRepository
import com.example.data.MarketingRequest
import com.example.data.MarketingTemplate
import com.example.data.PresetsCatalog
import com.example.data.ProductionState
import com.example.data.VoiceOverState
import com.example.engine.AudioSynthesizer
import com.example.engine.StoreOverlayRenderer
import com.example.engine.VideoEncoderEngine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class StudioFormState(
    val selectedTemplate: MarketingTemplate = PresetsCatalog.MARKETING_TEMPLATES.first(),
    val storeName: String = "",
    val phone: String = "",
    val address: String = "",
    val displayModeId: String = PresetsCatalog.STORE_DISPLAY_MODES.first().id,
    val productName: String = "",
    val productDetails: String = "",
    val imageUris: List<Uri> = emptyList(),
    val videoStyle: String = PresetsCatalog.MARKETING_TEMPLATES.first().defaultVideoStyle,
    val storeNeed: String = PresetsCatalog.MARKETING_TEMPLATES.first().defaultStoreNeed,
    val voiceId: String = PresetsCatalog.VOICE_PROFILES.first().id,
    val durationSeconds: Int = PresetsCatalog.MARKETING_TEMPLATES.first().recommendedDuration,
    val extraNotes: String = "",
    val voiceoverCopy: String = PresetsCatalog.renderTemplateVoiceoverCopy(
        template = PresetsCatalog.MARKETING_TEMPLATES.first(),
        storeName = "",
        productName = "",
        productDetails = "",
        phone = "",
        address = ""
    ),
    val voiceSpeechRate: Float = 1.0f,
    val voicePitch: Float = 1.0f,
    val includeVoiceoverSfx: Boolean = true,
    val isAiCopyGenerating: Boolean = false,
    val isSavingAudioToMusic: Boolean = false,
    val audioActionFeedback: String? = null,
    val validationError: String? = null,
    val actionFeedback: String? = null,
    val isSavingToGallery: Boolean = false
)

class StudioViewModel(application: Application) : AndroidViewModel(application) {

    private val aiRepository by lazy { MarketingAiRepository(application) }
    private val audioSynthesizer by lazy { AudioSynthesizer(application) }
    private val overlayRenderer by lazy { StoreOverlayRenderer(application) }
    private val videoEngine by lazy {
        VideoEncoderEngine(
            context = application,
            aiRepository = aiRepository,
            audioSynthesizer = audioSynthesizer,
            overlayRenderer = overlayRenderer
        )
    }

    val allStyles: List<String> by lazy { PresetsCatalog.getAllVideoStyles() }
    val templates: List<MarketingTemplate> = PresetsCatalog.MARKETING_TEMPLATES

    private val _formState = MutableStateFlow(StudioFormState())
    val formState: StateFlow<StudioFormState> = _formState.asStateFlow()

    private val _productionState = MutableStateFlow<ProductionState>(ProductionState.Idle)
    val productionState: StateFlow<ProductionState> = _productionState.asStateFlow()

    private val _voiceOverState = MutableStateFlow<VoiceOverState>(VoiceOverState.Idle)
    val voiceOverState: StateFlow<VoiceOverState> = _voiceOverState.asStateFlow()

    private var generationJob: Job? = null
    private var voiceoverJob: Job? = null
    private var timerJob: Job? = null
    private var elapsedSeconds = 0

    fun selectTemplate(template: MarketingTemplate, applyDefaults: Boolean = true) {
        _formState.update { state ->
            val renderedCopy = PresetsCatalog.renderTemplateVoiceoverCopy(
                template = template,
                storeName = state.storeName,
                productName = state.productName,
                productDetails = state.productDetails,
                phone = state.phone,
                address = state.address
            )
            if (applyDefaults) {
                state.copy(
                    selectedTemplate = template,
                    videoStyle = template.defaultVideoStyle,
                    storeNeed = template.defaultStoreNeed,
                    durationSeconds = template.recommendedDuration,
                    voiceoverCopy = renderedCopy,
                    validationError = null,
                    audioActionFeedback = null
                )
            } else {
                state.copy(
                    selectedTemplate = template,
                    voiceoverCopy = renderedCopy,
                    validationError = null
                )
            }
        }
    }

    fun refreshVoiceoverCopyFromTemplate() {
        _formState.update { state ->
            state.copy(
                voiceoverCopy = PresetsCatalog.renderTemplateVoiceoverCopy(
                    template = state.selectedTemplate,
                    storeName = state.storeName,
                    productName = state.productName,
                    productDetails = state.productDetails,
                    phone = state.phone,
                    address = state.address
                ),
                audioActionFeedback = null
            )
        }
    }

    fun updateVoiceoverCopy(copy: String) {
        _formState.update { it.copy(voiceoverCopy = copy, audioActionFeedback = null) }
    }

    fun updateVoiceSpeechRate(rate: Float) {
        _formState.update { it.copy(voiceSpeechRate = rate) }
    }

    fun updateVoicePitch(pitch: Float) {
        _formState.update { it.copy(voicePitch = pitch) }
    }

    fun updateIncludeVoiceoverSfx(include: Boolean) {
        _formState.update { it.copy(includeVoiceoverSfx = include) }
    }

    fun generateVoiceoverCopyWithAi() {
        val state = _formState.value
        if (state.isAiCopyGenerating) return

        viewModelScope.launch {
            _formState.update { it.copy(isAiCopyGenerating = true, audioActionFeedback = null) }
            try {
                val aiCopy = aiRepository.generateVoiceoverCopyForTemplate(
                    template = state.selectedTemplate,
                    storeName = state.storeName,
                    productName = state.productName,
                    productDetails = state.productDetails,
                    phone = state.phone,
                    address = state.address,
                    durationSeconds = state.durationSeconds
                )
                _formState.update {
                    it.copy(
                        voiceoverCopy = aiCopy,
                        isAiCopyGenerating = false,
                        audioActionFeedback = "تم توليد نص صوتي احترافي متوافق مع قالب (${state.selectedTemplate.title})."
                    )
                }
            } catch (e: CancellationException) {
                _formState.update { it.copy(isAiCopyGenerating = false) }
                throw e
            } catch (e: Exception) {
                _formState.update {
                    it.copy(
                        isAiCopyGenerating = false,
                        audioActionFeedback = e.localizedMessage ?: "تعذر توليد النص عبر Gemini."
                    )
                }
            }
        }
    }

    fun generateVoiceoverAudioFile() {
        val state = _formState.value
        val copy = state.voiceoverCopy.trim()
        if (copy.isBlank()) {
            _voiceOverState.value = VoiceOverState.Error("يرجى كتابة أو توليد نص التعليق الصوتي أولاً.")
            return
        }

        voiceoverJob?.cancel()
        voiceoverJob = viewModelScope.launch {
            _formState.update { it.copy(audioActionFeedback = null) }
            _voiceOverState.value = VoiceOverState.Generating("جاري تشغيل محرك النطق (TTS) ومعالجة الصوت...")
            try {
                val result = audioSynthesizer.generateStandaloneVoiceoverFile(
                    text = copy,
                    voiceId = state.voiceId,
                    templateId = state.selectedTemplate.id,
                    pitchMultiplier = state.voicePitch,
                    rateMultiplier = state.voiceSpeechRate,
                    includeSfxBed = state.includeVoiceoverSfx,
                    recommendedDurationSec = state.selectedTemplate.recommendedDuration
                )
                val voiceLabel = PresetsCatalog.VOICE_PROFILES
                    .firstOrNull { it.id == state.voiceId }?.label
                    ?: state.voiceId

                _voiceOverState.value = VoiceOverState.Ready(
                    audioFile = result.audioFile,
                    durationSeconds = result.durationSeconds,
                    usedTtsEngine = result.usedTts,
                    voiceLabel = voiceLabel,
                    templateTitle = state.selectedTemplate.title,
                    includeSfx = state.includeVoiceoverSfx,
                    copyUsed = copy
                )
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _voiceOverState.value = VoiceOverState.Error(
                    e.localizedMessage ?: "تعذر توليد ملف التعليق الصوتي."
                )
            }
        }
    }

    fun saveVoiceoverAudioToDevice() {
        val ready = _voiceOverState.value as? VoiceOverState.Ready ?: return
        if (_formState.value.isSavingAudioToMusic) return

        viewModelScope.launch {
            _formState.update { it.copy(isSavingAudioToMusic = true, audioActionFeedback = null) }
            try {
                val nameHint = _formState.value.productName.ifBlank { ready.templateTitle }
                val savedName = audioSynthesizer.saveAudioToDeviceMusic(ready.audioFile, nameHint)
                _formState.update {
                    it.copy(
                        isSavingAudioToMusic = false,
                        audioActionFeedback = "تم حفظ الملف الصوتي في الجهاز (Music/MarketingStudio): $savedName"
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _formState.update {
                    it.copy(
                        isSavingAudioToMusic = false,
                        audioActionFeedback = "تعذر حفظ الملف الصوتي: ${e.localizedMessage ?: "خطأ غير معروف"}"
                    )
                }
            }
        }
    }

    fun updateStoreName(value: String) {
        _formState.update { it.copy(storeName = value, validationError = null) }
    }

    fun updatePhone(value: String) {
        _formState.update { it.copy(phone = value, validationError = null) }
    }

    fun updateAddress(value: String) {
        _formState.update { it.copy(address = value, validationError = null) }
    }

    fun updateDisplayMode(modeId: String) {
        _formState.update { it.copy(displayModeId = modeId) }
    }

    fun updateProductName(value: String) {
        _formState.update { it.copy(productName = value, validationError = null) }
    }

    fun updateProductDetails(value: String) {
        _formState.update { it.copy(productDetails = value, validationError = null) }
    }

    fun setImages(uris: List<Uri>) {
        if (uris.isEmpty()) return
        _formState.update { state ->
            val merged = (state.imageUris + uris).distinct().take(8)
            state.copy(imageUris = merged, validationError = null)
        }
    }

    fun removeImage(uri: Uri) {
        _formState.update { state ->
            state.copy(imageUris = state.imageUris.filterNot { it == uri })
        }
    }

    fun updateVideoStyle(style: String) {
        _formState.update { it.copy(videoStyle = style) }
    }

    fun updateStoreNeed(need: String) {
        _formState.update { it.copy(storeNeed = need) }
    }

    fun updateVoiceId(voiceId: String) {
        _formState.update { it.copy(voiceId = voiceId) }
    }

    fun updateDuration(seconds: Int) {
        _formState.update { it.copy(durationSeconds = seconds) }
    }

    fun updateExtraNotes(value: String) {
        _formState.update { it.copy(extraNotes = value) }
    }

    fun clearFeedback() {
        _formState.update { it.copy(actionFeedback = null, validationError = null, audioActionFeedback = null) }
    }

    fun generateVideo() {
        val state = _formState.value
        val error = validateForm(state)
        if (error != null) {
            _formState.update { it.copy(validationError = error) }
            return
        }

        generationJob?.cancel()
        timerJob?.cancel()
        elapsedSeconds = 0

        val request = MarketingRequest(
            storeName = state.storeName.trim(),
            phone = state.phone.trim(),
            address = state.address.trim(),
            displayModeId = state.displayModeId,
            productName = state.productName.trim(),
            productDetails = state.productDetails.trim(),
            imageUris = state.imageUris,
            videoStyle = state.videoStyle,
            storeNeed = state.storeNeed,
            voiceId = state.voiceId,
            durationSeconds = state.durationSeconds,
            extraNotes = state.extraNotes.trim(),
            selectedTemplate = state.selectedTemplate
        )

        _formState.update { it.copy(validationError = null, actionFeedback = null) }
        _productionState.value = ProductionState.Processing(
            progress = 8,
            stage = "تم استلام الطلب وبدء تجهيز المشاهد...",
            elapsedSeconds = 0
        )

        timerJob = viewModelScope.launch {
            while (isActive) {
                delay(1000L)
                elapsedSeconds += 1
                val current = _productionState.value
                if (current is ProductionState.Processing) {
                    _productionState.value = current.copy(elapsedSeconds = elapsedSeconds)
                }
            }
        }

        generationJob = viewModelScope.launch {
            try {
                val result = videoEngine.produceMarketingVideo(
                    request = request,
                    onProgress = { pct, stage ->
                        _productionState.value = ProductionState.Processing(
                            progress = pct,
                            stage = stage,
                            elapsedSeconds = elapsedSeconds
                        )
                    }
                )
                timerJob?.cancel()
                _productionState.value = ProductionState.Completed(
                    videoFile = result.finalMp4,
                    durationSeconds = result.durationSeconds,
                    voiceoverScript = result.voiceoverScript,
                    visualAnalysis = result.visualAnalysis,
                    layoutMode = result.layoutMode,
                    scenesCount = result.scenesCount
                )
            } catch (e: CancellationException) {
                timerJob?.cancel()
                throw e
            } catch (e: Exception) {
                timerJob?.cancel()
                _productionState.value = ProductionState.Error(
                    message = e.localizedMessage ?: "تعذر إتمام إنتاج الفيديو.",
                    elapsedSeconds = elapsedSeconds
                )
            }
        }
    }

    fun cancelGeneration() {
        generationJob?.cancel()
        timerJob?.cancel()
        _productionState.value = ProductionState.Idle
    }

    fun saveCompletedVideoToGallery() {
        val completed = _productionState.value as? ProductionState.Completed ?: return
        if (_formState.value.isSavingToGallery) return

        viewModelScope.launch {
            _formState.update { it.copy(isSavingToGallery = true, actionFeedback = null) }
            try {
                val savedName = videoEngine.saveVideoToDeviceGallery(
                    sourceFile = completed.videoFile,
                    displayName = _formState.value.productName.ifBlank { "MarketingStudio" }
                )
                _formState.update {
                    it.copy(
                        isSavingToGallery = false,
                        actionFeedback = "تم حفظ الفيديو في المعرض (Movies/MarketingStudio): $savedName"
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _formState.update {
                    it.copy(
                        isSavingToGallery = false,
                        actionFeedback = "تعذر حفظ الفيديو: ${e.localizedMessage ?: "خطأ غير معروف"}"
                    )
                }
            }
        }
    }

    private fun validateForm(state: StudioFormState): String? {
        return when {
            state.storeName.isBlank() -> "يرجى إدخال اسم المتجر أو الشركة."
            state.phone.isBlank() -> "يرجى إدخال رقم التواصل أو الواتساب."
            state.address.isBlank() -> "يرجى إدخال عنوان المتجر أو الفرع."
            state.productName.isBlank() -> "يرجى إدخال اسم أو نوع المنتج."
            state.productDetails.isBlank() -> "يرجى كتابة وصف ومميزات المنتج."
            state.imageUris.isEmpty() -> "يرجى اختيار صورة واحدة على الأقل للمنتج من المعرض."
            else -> null
        }
    }

    override fun onCleared() {
        super.onCleared()
        generationJob?.cancel()
        voiceoverJob?.cancel()
        timerJob?.cancel()
    }
}
