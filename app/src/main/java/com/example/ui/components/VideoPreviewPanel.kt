package com.example.ui.components

import android.net.Uri
import android.widget.VideoView
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import coil.compose.AsyncImage
import com.example.R
import com.example.data.ProductionState
import com.example.ui.theme.StudioColors
import java.io.File

@Composable
fun VideoPreviewPanel(
    productionState: ProductionState,
    isSavingToGallery: Boolean,
    actionFeedback: String?,
    onCancelGeneration: () -> Unit,
    onRetryGeneration: () -> Unit,
    onSaveToGallery: () -> Unit,
    onShareVideo: (File) -> Unit,
    modifier: Modifier = Modifier
) {
    val clipboard = LocalClipboardManager.current
    var copiedNotice by remember { mutableStateOf(false) }

    Surface(
        shape = RoundedCornerShape(22.dp),
        color = StudioColors.Surface.copy(alpha = 0.92f),
        border = BorderStroke(1.dp, StudioColors.Border),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = stringResource(R.string.preview_title),
                style = MaterialTheme.typography.titleSmall,
                color = StudioColors.TextPrimary,
                modifier = Modifier.padding(bottom = 14.dp)
            )

            AnimatedVisibility(visible = productionState is ProductionState.Processing) {
                val processing = productionState as? ProductionState.Processing
                if (processing != null) {
                    ProcessingStatusCard(
                        state = processing,
                        onCancel = onCancelGeneration,
                        modifier = Modifier.padding(bottom = 14.dp)
                    )
                }
            }

            AnimatedVisibility(visible = productionState is ProductionState.Error) {
                val err = productionState as? ProductionState.Error
                if (err != null) {
                    ErrorStatusCard(
                        state = err,
                        onRetry = onRetryGeneration,
                        modifier = Modifier.padding(bottom = 14.dp)
                    )
                }
            }

            // 9:16 Vertical Preview Frame
            Surface(
                shape = RoundedCornerShape(26.dp),
                color = Color(0xFF030712),
                border = BorderStroke(2.dp, Color(0xFF1E293B)),
                modifier = Modifier
                    .widthIn(max = 280.dp)
                    .fillMaxWidth()
                    .aspectRatio(9f / 16f)
            ) {
                when (productionState) {
                    is ProductionState.Completed -> {
                        StudioVideoPlayer(
                            videoFile = productionState.videoFile,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                    else -> {
                        Box(
                            modifier = Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) {
                            AsyncImage(
                                model = R.drawable.img_studio_hero,
                                contentDescription = null,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .alpha(0.24f)
                            )
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(20.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.VideoLibrary,
                                    contentDescription = null,
                                    tint = StudioColors.Amber.copy(alpha = 0.75f),
                                    modifier = Modifier.size(44.dp)
                                )
                                Spacer(modifier = Modifier.height(12.dp))
                                Text(
                                    text = stringResource(R.string.preview_empty),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = StudioColors.TextSecondary,
                                    textAlign = TextAlign.Center
                                )
                            }
                        }
                    }
                }
            }

            if (productionState is ProductionState.Completed) {
                Spacer(modifier = Modifier.height(14.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = StudioColors.SurfaceElevated,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            text = "المدة: ${productionState.durationSeconds} ث",
                            style = MaterialTheme.typography.labelSmall,
                            color = StudioColors.AmberLight,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(vertical = 8.dp, horizontal = 6.dp)
                        )
                    }
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = StudioColors.SurfaceElevated,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            text = "المشاهد: ${productionState.scenesCount} • نمط ${productionState.layoutMode + 1}",
                            style = MaterialTheme.typography.labelSmall,
                            color = StudioColors.Sky,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(vertical = 8.dp, horizontal = 6.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                Button(
                    onClick = onSaveToGallery,
                    enabled = !isSavingToGallery,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = StudioColors.Emerald,
                        contentColor = Color.White
                    ),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                        .testTag("save_video_button")
                ) {
                    if (isSavingToGallery) {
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
                        Text(stringResource(R.string.btn_save_video))
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                OutlinedButton(
                    onClick = { onShareVideo(productionState.videoFile) },
                    border = BorderStroke(1.dp, StudioColors.Amber.copy(alpha = 0.6f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioColors.AmberLight),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("share_video_button")
                ) {
                    Icon(Icons.Default.Share, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(stringResource(R.string.btn_share_video))
                }

                if (!actionFeedback.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = StudioColors.Emerald.copy(alpha = 0.14f),
                        border = BorderStroke(1.dp, StudioColors.Emerald.copy(alpha = 0.4f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = actionFeedback,
                            style = MaterialTheme.typography.bodyMedium,
                            color = StudioColors.TextPrimary,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = StudioColors.Background,
                    border = BorderStroke(1.dp, StudioColors.Border),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = stringResource(R.string.label_generated_script),
                                style = MaterialTheme.typography.labelLarge,
                                color = StudioColors.Amber
                            )
                            TextButton(
                                onClick = {
                                    clipboard.setText(AnnotatedString(productionState.voiceoverScript))
                                    copiedNotice = true
                                },
                                modifier = Modifier.testTag("copy_script_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Default.ContentCopy,
                                    contentDescription = stringResource(R.string.btn_copy_script),
                                    tint = StudioColors.Sky,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = if (copiedNotice) "تم النسخ" else stringResource(R.string.btn_copy_script),
                                    color = StudioColors.Sky
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = productionState.voiceoverScript,
                            style = MaterialTheme.typography.bodyMedium,
                            color = StudioColors.TextSecondary
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ProcessingStatusCard(
    state: ProductionState.Processing,
    onCancel: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = StudioColors.Amber.copy(alpha = 0.12f),
        border = BorderStroke(1.dp, StudioColors.Amber.copy(alpha = 0.35f)),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = state.stage,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = StudioColors.AmberLight,
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "${state.progress}%",
                    style = MaterialTheme.typography.labelLarge,
                    color = StudioColors.Amber
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            LinearProgressIndicator(
                progress = { (state.progress / 100f).coerceIn(0f, 1f) },
                color = StudioColors.Amber,
                trackColor = StudioColors.Background,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(4.dp))
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "الوقت المنقضي: ${state.elapsedSeconds}s",
                    style = MaterialTheme.typography.labelSmall,
                    color = StudioColors.TextSecondary
                )
                TextButton(
                    onClick = onCancel,
                    modifier = Modifier.testTag("cancel_generation_button")
                ) {
                    Icon(
                        imageVector = Icons.Default.Close,
                        contentDescription = "إلغاء",
                        tint = StudioColors.Rose,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("إلغاء", color = StudioColors.Rose)
                }
            }
        }
    }
}

@Composable
private fun ErrorStatusCard(
    state: ProductionState.Error,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = StudioColors.RoseStrong.copy(alpha = 0.14f),
        border = BorderStroke(1.dp, StudioColors.RoseStrong.copy(alpha = 0.45f)),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Default.ErrorOutline,
                    contentDescription = null,
                    tint = StudioColors.Rose
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "تعذر إتمام إنتاج الفيديو (${state.elapsedSeconds}s)",
                    style = MaterialTheme.typography.labelLarge,
                    color = StudioColors.Rose
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = state.message,
                style = MaterialTheme.typography.bodyMedium,
                color = StudioColors.TextPrimary
            )
            Spacer(modifier = Modifier.height(8.dp))
            OutlinedButton(
                onClick = onRetry,
                border = BorderStroke(1.dp, StudioColors.Rose),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioColors.Rose),
                modifier = Modifier.testTag("retry_generation_button")
            ) {
                Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("إعادة المحاولة")
            }
        }
    }
}

@Composable
private fun StudioVideoPlayer(
    videoFile: File,
    modifier: Modifier = Modifier
) {
    var videoViewRef by remember { mutableStateOf<VideoView?>(null) }
    var isPlaying by remember(videoFile.absolutePath) { mutableStateOf(true) }

    Box(modifier = modifier.background(Color.Black)) {
        AndroidView(
            factory = { ctx ->
                VideoView(ctx).apply {
                    setVideoURI(Uri.fromFile(videoFile))
                    setOnPreparedListener { mp ->
                        mp.isLooping = true
                        start()
                        isPlaying = true
                    }
                    setOnErrorListener { _, _, _ ->
                        isPlaying = false
                        true
                    }
                    videoViewRef = this
                }
            },
            update = { view ->
                if (view.tag != videoFile.absolutePath) {
                    view.tag = videoFile.absolutePath
                    view.setVideoURI(Uri.fromFile(videoFile))
                    view.start()
                    isPlaying = true
                }
            },
            modifier = Modifier.fillMaxSize()
        )

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Transparent, Color.Transparent, Color.Black.copy(alpha = 0.45f))
                    )
                )
        )

        IconButton(
            onClick = {
                val view = videoViewRef ?: return@IconButton
                if (view.isPlaying) {
                    view.pause()
                    isPlaying = false
                } else {
                    view.start()
                    isPlaying = true
                }
            },
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 14.dp)
                .size(48.dp)
                .clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.6f))
                .testTag("video_play_pause_button")
        ) {
            Icon(
                imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                contentDescription = if (isPlaying) "إيقاف مؤقت" else "تشغيل",
                tint = Color.White
            )
        }
    }
}
