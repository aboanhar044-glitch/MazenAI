package com.example.ui

import android.content.Intent
import android.media.MediaPlayer
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.RecordVoiceOver
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil.compose.AsyncImage
import com.example.R
import com.example.data.PresetsCatalog
import com.example.data.VoiceOverState
import com.example.ui.components.OptionListBottomSheet
import com.example.ui.components.StudioSelectorRow
import com.example.ui.theme.StudioColors
import kotlinx.coroutines.delay
import java.io.File
import java.util.Locale
import kotlin.math.roundToInt

@Composable
fun VoiceOverStudioScreen(
    viewModel: StudioViewModel,
    onNavigateBack: () -> Unit,
    onChangeTemplate: () -> Unit
) {
    val formState by viewModel.formState.collectAsStateWithLifecycle()
    val voiceOverState by viewModel.voiceOverState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val scrollState = rememberScrollState()
    var showVoicePicker by remember { mutableStateOf(false) }

    val shareAudio: (File) -> Unit = { file ->
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "audio/mp4"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "مشاركة ملف التعليق الصوتي"))
    }

    Scaffold(
        containerColor = StudioColors.Background,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = {
            VoiceOverHeader(onNavigateBack = onNavigateBack)
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(scrollState)
                .padding(horizontal = 16.dp, vertical = 12.dp)
                .navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Selected Template Banner
            val accentColor = Color(formState.selectedTemplate.accentHex)
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = accentColor.copy(alpha = 0.12f),
                border = BorderStroke(1.dp, accentColor.copy(alpha = 0.55f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.label_active_template),
                            style = MaterialTheme.typography.labelSmall,
                            color = accentColor
                        )
                        Text(
                            text = formState.selectedTemplate.title,
                            style = MaterialTheme.typography.titleSmall,
                            color = StudioColors.TextPrimary
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    OutlinedButton(
                        onClick = onChangeTemplate,
                        border = BorderStroke(1.dp, accentColor),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = accentColor),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.testTag("voiceover_change_template_button")
                    ) {
                        Text(stringResource(R.string.btn_change_template))
                    }
                }
            }

            // Template Copy Editor Card
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = StudioColors.Surface.copy(alpha = 0.90f),
                border = BorderStroke(1.dp, StudioColors.Border),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.RecordVoiceOver,
                            contentDescription = null,
                            tint = StudioColors.Amber,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "نص القالب التسويقي للتعليق الصوتي",
                            style = MaterialTheme.typography.titleSmall,
                            color = StudioColors.AmberLight
                        )
                    }

                    OutlinedTextField(
                        value = formState.voiceoverCopy,
                        onValueChange = viewModel::updateVoiceoverCopy,
                        minLines = 4,
                        maxLines = 8,
                        placeholder = {
                            Text(
                                text = "اكتب أو عدّل نص التعليق الصوتي المستند إلى القالب...",
                                color = StudioColors.TextMuted
                            )
                        },
                        shape = RoundedCornerShape(14.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = StudioColors.Amber,
                            unfocusedBorderColor = StudioColors.Border,
                            focusedContainerColor = StudioColors.Background,
                            unfocusedContainerColor = StudioColors.Background,
                            focusedTextColor = StudioColors.TextPrimary,
                            unfocusedTextColor = StudioColors.TextPrimary
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("voiceover_copy_input")
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = { viewModel.generateVoiceoverCopyWithAi() },
                            enabled = !formState.isAiCopyGenerating,
                            border = BorderStroke(1.dp, StudioColors.Sky.copy(alpha = 0.7f)),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioColors.Sky),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("ai_rewrite_voiceover_copy_button")
                        ) {
                            if (formState.isAiCopyGenerating) {
                                CircularProgressIndicator(
                                    color = StudioColors.Sky,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("جاري التوليد...")
                            } else {
                                Icon(
                                    imageVector = Icons.Default.AutoAwesome,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(stringResource(R.string.btn_ai_rewrite_copy))
                            }
                        }

                        TextButton(
                            onClick = { viewModel.refreshVoiceoverCopyFromTemplate() },
                            modifier = Modifier.testTag("reset_template_copy_button")
                        ) {
                            Icon(
                                imageVector = Icons.Default.Refresh,
                                contentDescription = null,
                                tint = StudioColors.TextSecondary,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = stringResource(R.string.btn_reset_template_copy),
                                color = StudioColors.TextSecondary
                            )
                        }
                    }
                }
            }

            // Voice Profile & Prosody Controls Card
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = StudioColors.Surface.copy(alpha = 0.90f),
                border = BorderStroke(1.dp, StudioColors.Border),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.GraphicEq,
                            contentDescription = null,
                            tint = StudioColors.Sky,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "إعدادات المعلق ومحرك النطق (TTS)",
                            style = MaterialTheme.typography.titleSmall,
                            color = StudioColors.Sky
                        )
                    }

                    val voiceLabel = PresetsCatalog.VOICE_PROFILES
                        .firstOrNull { it.id == formState.voiceId }?.label
                        ?: PresetsCatalog.VOICE_PROFILES.first().label

                    StudioSelectorRow(
                        label = stringResource(R.string.label_voice),
                        selectedText = voiceLabel,
                        testTag = "voiceover_voice_selector",
                        onClick = { showVoicePicker = true }
                    )

                    Column {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "سرعة الإلقاء",
                                style = MaterialTheme.typography.bodyMedium,
                                color = StudioColors.TextSecondary
                            )
                            Text(
                                text = String.format(Locale.US, "%.2fx", formState.voiceSpeechRate),
                                style = MaterialTheme.typography.labelLarge,
                                color = StudioColors.AmberLight
                            )
                        }
                        Slider(
                            value = formState.voiceSpeechRate,
                            onValueChange = viewModel::updateVoiceSpeechRate,
                            valueRange = 0.75f..1.35f,
                            colors = SliderDefaults.colors(
                                thumbColor = StudioColors.Amber,
                                activeTrackColor = StudioColors.Amber
                            ),
                            modifier = Modifier.testTag("speech_rate_slider")
                        )
                    }

                    Column {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "حدة ونبرة الصوت",
                                style = MaterialTheme.typography.bodyMedium,
                                color = StudioColors.TextSecondary
                            )
                            Text(
                                text = String.format(Locale.US, "%.2f", formState.voicePitch),
                                style = MaterialTheme.typography.labelLarge,
                                color = StudioColors.Sky
                            )
                        }
                        Slider(
                            value = formState.voicePitch,
                            onValueChange = viewModel::updateVoicePitch,
                            valueRange = 0.75f..1.25f,
                            colors = SliderDefaults.colors(
                                thumbColor = StudioColors.Sky,
                                activeTrackColor = StudioColors.Sky
                            ),
                            modifier = Modifier.testTag("voice_pitch_slider")
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "دمج خلفية إيقاعية ومؤثرات استوديو",
                                style = MaterialTheme.typography.bodyMedium,
                                color = StudioColors.TextPrimary
                            )
                            Text(
                                text = "إضافة نبض إعلاني خفيف ومؤثرات انتقال خلف الصوت",
                                style = MaterialTheme.typography.labelSmall,
                                color = StudioColors.TextMuted
                            )
                        }
                        Switch(
                            checked = formState.includeVoiceoverSfx,
                            onCheckedChange = viewModel::updateIncludeVoiceoverSfx,
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = StudioColors.Background,
                                checkedTrackColor = StudioColors.Amber
                            ),
                            modifier = Modifier.testTag("include_sfx_switch")
                        )
                    }
                }
            }

            // Generate Audio CTA
            val isGenerating = voiceOverState is VoiceOverState.Generating
            val ctaBrush = Brush.horizontalGradient(
                colors = listOf(StudioColors.RoseStrong, StudioColors.Amber)
            )
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = Color.Transparent,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(
                        if (isGenerating) Brush.horizontalGradient(listOf(Color(0xFF475569), Color(0xFF334155)))
                        else ctaBrush
                    )
                    .testTag("generate_voiceover_file_button")
                    .clickable(enabled = !isGenerating) {
                        viewModel.generateVoiceoverAudioFile()
                    }
            ) {
                Row(
                    modifier = Modifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    if (isGenerating) {
                        CircularProgressIndicator(
                            color = Color.White,
                            strokeWidth = 2.5.dp,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = (voiceOverState as VoiceOverState.Generating).stage,
                            style = MaterialTheme.typography.titleSmall,
                            color = Color.White
                        )
                    } else {
                        Icon(Icons.Default.GraphicEq, contentDescription = null, tint = Color.White)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = stringResource(R.string.btn_generate_voiceover_file),
                            style = MaterialTheme.typography.titleSmall,
                            color = Color.White
                        )
                    }
                }
            }

            AnimatedVisibility(visible = voiceOverState is VoiceOverState.Error) {
                val err = voiceOverState as? VoiceOverState.Error
                if (err != null) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = StudioColors.RoseStrong.copy(alpha = 0.14f),
                        border = BorderStroke(1.dp, StudioColors.RoseStrong),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = StudioColors.Rose)
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = err.message,
                                style = MaterialTheme.typography.bodyMedium,
                                color = StudioColors.TextPrimary
                            )
                        }
                    }
                }
            }

            if (!formState.audioActionFeedback.isNullOrBlank()) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = StudioColors.Emerald.copy(alpha = 0.14f),
                    border = BorderStroke(1.dp, StudioColors.Emerald.copy(alpha = 0.45f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = formState.audioActionFeedback!!,
                        style = MaterialTheme.typography.bodyMedium,
                        color = StudioColors.TextPrimary,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            }

            AnimatedVisibility(visible = voiceOverState is VoiceOverState.Ready) {
                val ready = voiceOverState as? VoiceOverState.Ready
                if (ready != null) {
                    GeneratedAudioPlayerCard(
                        ready = ready,
                        isSaving = formState.isSavingAudioToMusic,
                        onSaveToDevice = { viewModel.saveVoiceoverAudioToDevice() },
                        onShareAudio = { shareAudio(ready.audioFile) }
                    )
                }
            }
        }
    }

    if (showVoicePicker) {
        OptionListBottomSheet(
            title = stringResource(R.string.label_voice),
            items = PresetsCatalog.VOICE_PROFILES,
            itemLabel = { it.label },
            isSelected = { it.id == formState.voiceId },
            onSelect = { viewModel.updateVoiceId(it.id) },
            onDismiss = { showVoicePicker = false }
        )
    }
}

@Composable
private fun VoiceOverHeader(onNavigateBack: () -> Unit) {
    Surface(
        color = Color(0xE6020617),
        border = BorderStroke(1.dp, StudioColors.Border)
    ) {
        Box(modifier = Modifier.fillMaxWidth()) {
            AsyncImage(
                model = R.drawable.img_studio_hero,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .matchParentSize()
                    .alpha(0.18f)
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onNavigateBack,
                    modifier = Modifier.testTag("voiceover_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "رجوع",
                        tint = StudioColors.AmberLight
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.voiceover_screen_title),
                        style = MaterialTheme.typography.titleMedium,
                        color = StudioColors.AmberLight
                    )
                    Text(
                        text = stringResource(R.string.voiceover_screen_subtitle),
                        style = MaterialTheme.typography.labelSmall,
                        color = StudioColors.TextMuted
                    )
                }
            }
        }
    }
}

@Composable
private fun GeneratedAudioPlayerCard(
    ready: VoiceOverState.Ready,
    isSaving: Boolean,
    onSaveToDevice: () -> Unit,
    onShareAudio: () -> Unit
) {
    var mediaPlayer by remember { mutableStateOf<MediaPlayer?>(null) }
    var isPlaying by remember(ready.audioFile.absolutePath) { mutableStateOf(false) }
    var durationMs by remember(ready.audioFile.absolutePath) {
        mutableIntStateOf((ready.durationSeconds * 1000).roundToInt().coerceAtLeast(1000))
    }
    var positionMs by remember(ready.audioFile.absolutePath) { mutableIntStateOf(0) }

    DisposableEffect(ready.audioFile.absolutePath) {
        val player = MediaPlayer().apply {
            setDataSource(ready.audioFile.absolutePath)
            prepare()
            durationMs = duration.coerceAtLeast(1000)
            setOnCompletionListener {
                isPlaying = false
                positionMs = 0
                seekTo(0)
            }
        }
        mediaPlayer = player

        onDispose {
            try {
                if (player.isPlaying) player.stop()
                player.release()
            } catch (_: Exception) {
            }
            mediaPlayer = null
        }
    }

    LaunchedEffect(isPlaying, ready.audioFile.absolutePath) {
        while (isPlaying) {
            val player = mediaPlayer
            if (player != null && player.isPlaying) {
                positionMs = player.currentPosition.coerceIn(0, durationMs)
            }
            delay(200L)
        }
    }

    Surface(
        shape = RoundedCornerShape(20.dp),
        color = StudioColors.Surface.copy(alpha = 0.95f),
        border = BorderStroke(1.dp, StudioColors.Emerald.copy(alpha = 0.55f)),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("generated_audio_player_card")
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "الملف الصوتي الجاهز (M4A)",
                    style = MaterialTheme.typography.titleSmall,
                    color = StudioColors.Emerald
                )
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = if (ready.usedTtsEngine) StudioColors.Emerald.copy(alpha = 0.16f) else StudioColors.Amber.copy(alpha = 0.16f)
                ) {
                    Text(
                        text = if (ready.usedTtsEngine) "محرك النطق العربي (TTS)" else "خلفية صوتية بديلة",
                        style = MaterialTheme.typography.labelSmall,
                        color = if (ready.usedTtsEngine) StudioColors.Emerald else StudioColors.AmberLight,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                IconButton(
                    onClick = {
                        val player = mediaPlayer ?: return@IconButton
                        if (player.isPlaying) {
                            player.pause()
                            isPlaying = false
                        } else {
                            player.start()
                            isPlaying = true
                        }
                    },
                    modifier = Modifier
                        .size(52.dp)
                        .clip(CircleShape)
                        .background(StudioColors.Emerald)
                        .testTag("audio_play_pause_button")
                ) {
                    Icon(
                        imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                        contentDescription = if (isPlaying) "إيقاف مؤقت" else "تشغيل الصوت",
                        tint = Color.White,
                        modifier = Modifier.size(28.dp)
                    )
                }

                Column(modifier = Modifier.weight(1f)) {
                    Slider(
                        value = positionMs.toFloat(),
                        onValueChange = { newPos ->
                            positionMs = newPos.roundToInt()
                            mediaPlayer?.seekTo(positionMs)
                        },
                        valueRange = 0f..durationMs.toFloat().coerceAtLeast(1f),
                        colors = SliderDefaults.colors(
                            thumbColor = StudioColors.Emerald,
                            activeTrackColor = StudioColors.Emerald
                        )
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = formatAudioTime(positionMs),
                            style = MaterialTheme.typography.labelSmall,
                            color = StudioColors.TextSecondary
                        )
                        Text(
                            text = formatAudioTime(durationMs),
                            style = MaterialTheme.typography.labelSmall,
                            color = StudioColors.TextSecondary
                        )
                    }
                }
            }

            Text(
                text = "القالب: ${ready.templateTitle} • المعلق: ${ready.voiceLabel}",
                style = MaterialTheme.typography.labelSmall,
                color = StudioColors.TextMuted
            )

            Button(
                onClick = onSaveToDevice,
                enabled = !isSaving,
                colors = ButtonDefaults.buttonColors(
                    containerColor = StudioColors.Emerald,
                    contentColor = Color.White
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("save_audio_file_button")
            ) {
                if (isSaving) {
                    CircularProgressIndicator(
                        color = Color.White,
                        strokeWidth = 2.dp,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("جاري الحفظ...")
                } else {
                    Icon(Icons.Default.Download, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(stringResource(R.string.btn_save_audio))
                }
            }

            OutlinedButton(
                onClick = onShareAudio,
                border = BorderStroke(1.dp, StudioColors.Amber.copy(alpha = 0.7f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioColors.AmberLight),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("share_audio_file_button")
            ) {
                Icon(Icons.Default.Share, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text(stringResource(R.string.btn_share_audio))
            }
        }
    }
}

private fun formatAudioTime(ms: Int): String {
    val totalSec = (ms / 1000).coerceAtLeast(0)
    val mins = totalSec / 60
    val secs = totalSec % 60
    return String.format(Locale.US, "%02d:%02d", mins, secs)
}
