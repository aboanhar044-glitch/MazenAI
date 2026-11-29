package com.example.data

import android.net.Uri
import java.io.File

enum class TemplateCategory(val label: String) {
    ALL("الكل"),
    SALES("مبيعات وعروض"),
    LAUNCH("إطلاق وتميز"),
    VIRAL("محتوى سريع وثقة")
}

data class MarketingTemplate(
    val id: String,
    val title: String,
    val subtitle: String,
    val badge: String,
    val category: TemplateCategory,
    val recommendedDuration: Int,
    val defaultVideoStyle: String,
    val defaultStoreNeed: String,
    val promptDirective: String,
    val defaultVoiceoverCopy: String,
    val accentHex: Long,
    val iconKey: String
)

data class MarketingRequest(
    val storeName: String,
    val phone: String,
    val address: String,
    val displayModeId: String,
    val productName: String,
    val productDetails: String,
    val imageUris: List<Uri>,
    val videoStyle: String,
    val storeNeed: String,
    val voiceId: String,
    val durationSeconds: Int,
    val extraNotes: String,
    val selectedTemplate: MarketingTemplate
)

data class MarketingScene(
    val caption: String,
    val subBadge: String,
    val aiMotionPrompt: String
)

data class MarketingScript(
    val fullVoiceover: String,
    val scenes: List<MarketingScene>
)

sealed interface ProductionState {
    data object Idle : ProductionState

    data class Processing(
        val progress: Int,
        val stage: String,
        val elapsedSeconds: Int
    ) : ProductionState

    data class Completed(
        val videoFile: File,
        val durationSeconds: Double,
        val voiceoverScript: String,
        val visualAnalysis: String,
        val layoutMode: Int,
        val scenesCount: Int
    ) : ProductionState

    data class Error(
        val message: String,
        val elapsedSeconds: Int
    ) : ProductionState
}

sealed interface VoiceOverState {
    data object Idle : VoiceOverState
    data class Generating(val stage: String) : VoiceOverState
    data class Ready(
        val audioFile: File,
        val durationSeconds: Double,
        val usedTtsEngine: Boolean,
        val voiceLabel: String,
        val templateTitle: String,
        val includeSfx: Boolean,
        val copyUsed: String
    ) : VoiceOverState
    data class Error(val message: String) : VoiceOverState
}
