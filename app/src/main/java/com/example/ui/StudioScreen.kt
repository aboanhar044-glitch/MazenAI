package com.example.ui

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddPhotoAlternate
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MovieCreation
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.example.R
import com.example.data.PresetsCatalog
import com.example.data.ProductionState
import com.example.ui.components.OptionListBottomSheet
import com.example.ui.components.StudioSelectorRow
import com.example.ui.components.VideoPreviewPanel
import com.example.ui.components.VideoStylePickerBottomSheet
import com.example.ui.theme.StudioColors
import kotlinx.coroutines.launch
import java.io.File

private enum class ActiveSheet {
    NONE,
    DISPLAY_MODE,
    VIDEO_STYLE,
    STORE_NEED,
    VOICE_PROFILE
}

@Composable
fun StudioScreen(
    viewModel: StudioViewModel = viewModel(),
    onChangeTemplate: () -> Unit = {},
    onOpenVoiceOverStudio: () -> Unit = {}
) {
    val formState by viewModel.formState.collectAsStateWithLifecycle()
    val productionState by viewModel.productionState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val scrollState = rememberScrollState()

    var activeSheet by remember { mutableStateOf(ActiveSheet.NONE) }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickMultipleVisualMedia(maxItems = 8)
    ) { uris ->
        if (uris.isNotEmpty()) {
            viewModel.setImages(uris)
        }
    }

    val shareVideo: (File) -> Unit = { file ->
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "video/mp4"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "مشاركة الفيديو التسويقي"))
    }

    Scaffold(
        containerColor = StudioColors.Background,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = { StudioTopHeader() }
    ) { innerPadding ->
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            val isWideScreen = maxWidth >= 840.dp

            if (isWideScreen) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(20.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .weight(7f)
                            .verticalScroll(scrollState)
                            .navigationBarsPadding(),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        ActiveTemplateBanner(
                            templateTitle = formState.selectedTemplate.title,
                            templateSubtitle = formState.selectedTemplate.subtitle,
                            accentColor = Color(formState.selectedTemplate.accentHex),
                            onChangeTemplate = onChangeTemplate,
                            onOpenVoiceOverStudio = onOpenVoiceOverStudio
                        )
                        StudioFormContent(
                            formState = formState,
                            isGenerating = productionState is ProductionState.Processing,
                            viewModel = viewModel,
                            onPickImages = {
                                photoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                )
                            },
                            onOpenSheet = { activeSheet = it },
                            onGenerate = { viewModel.generateVideo() }
                        )
                    }
                    Column(
                        modifier = Modifier
                            .weight(5f)
                            .verticalScroll(rememberScrollState())
                            .navigationBarsPadding()
                    ) {
                        VideoPreviewPanel(
                            productionState = productionState,
                            isSavingToGallery = formState.isSavingToGallery,
                            actionFeedback = formState.actionFeedback,
                            onCancelGeneration = { viewModel.cancelGeneration() },
                            onRetryGeneration = { viewModel.generateVideo() },
                            onSaveToGallery = { viewModel.saveCompletedVideoToGallery() },
                            onShareVideo = shareVideo
                        )
                    }
                }
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(scrollState)
                        .padding(horizontal = 16.dp, vertical = 12.dp)
                        .navigationBarsPadding(),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    ActiveTemplateBanner(
                        templateTitle = formState.selectedTemplate.title,
                        templateSubtitle = formState.selectedTemplate.subtitle,
                        accentColor = Color(formState.selectedTemplate.accentHex),
                        onChangeTemplate = onChangeTemplate,
                        onOpenVoiceOverStudio = onOpenVoiceOverStudio
                    )
                    StudioFormContent(
                        formState = formState,
                        isGenerating = productionState is ProductionState.Processing,
                        viewModel = viewModel,
                        onPickImages = {
                            photoPickerLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        },
                        onOpenSheet = { activeSheet = it },
                        onGenerate = {
                            val isFormReady = formState.storeName.isNotBlank() &&
                                formState.phone.isNotBlank() &&
                                formState.address.isNotBlank() &&
                                formState.productName.isNotBlank() &&
                                formState.productDetails.isNotBlank() &&
                                formState.imageUris.isNotEmpty()
                            viewModel.generateVideo()
                            if (isFormReady) {
                                scope.launch {
                                    scrollState.animateScrollTo(scrollState.maxValue)
                                }
                            }
                        }
                    )

                    VideoPreviewPanel(
                        productionState = productionState,
                        isSavingToGallery = formState.isSavingToGallery,
                        actionFeedback = formState.actionFeedback,
                        onCancelGeneration = { viewModel.cancelGeneration() },
                        onRetryGeneration = { viewModel.generateVideo() },
                        onSaveToGallery = { viewModel.saveCompletedVideoToGallery() },
                        onShareVideo = shareVideo
                    )
                }
            }
        }
    }

    when (activeSheet) {
        ActiveSheet.DISPLAY_MODE -> {
            OptionListBottomSheet(
                title = stringResource(R.string.label_display_mode),
                items = PresetsCatalog.STORE_DISPLAY_MODES,
                itemLabel = { it.label },
                isSelected = { it.id == formState.displayModeId },
                onSelect = { viewModel.updateDisplayMode(it.id) },
                onDismiss = { activeSheet = ActiveSheet.NONE }
            )
        }
        ActiveSheet.VIDEO_STYLE -> {
            VideoStylePickerBottomSheet(
                allStyles = viewModel.allStyles,
                selectedStyle = formState.videoStyle,
                onSelectStyle = { viewModel.updateVideoStyle(it) },
                onDismiss = { activeSheet = ActiveSheet.NONE }
            )
        }
        ActiveSheet.STORE_NEED -> {
            OptionListBottomSheet(
                title = stringResource(R.string.label_store_need),
                items = PresetsCatalog.STORE_NEEDS_OPTIONS,
                itemLabel = { it },
                isSelected = { it == formState.storeNeed },
                onSelect = { viewModel.updateStoreNeed(it) },
                onDismiss = { activeSheet = ActiveSheet.NONE }
            )
        }
        ActiveSheet.VOICE_PROFILE -> {
            OptionListBottomSheet(
                title = stringResource(R.string.label_voice),
                items = PresetsCatalog.VOICE_PROFILES,
                itemLabel = { it.label },
                isSelected = { it.id == formState.voiceId },
                onSelect = { viewModel.updateVoiceId(it.id) },
                onDismiss = { activeSheet = ActiveSheet.NONE }
            )
        }
        ActiveSheet.NONE -> Unit
    }
}

@Composable
private fun ActiveTemplateBanner(
    templateTitle: String,
    templateSubtitle: String,
    accentColor: Color,
    onChangeTemplate: () -> Unit,
    onOpenVoiceOverStudio: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = accentColor.copy(alpha = 0.12f),
        border = BorderStroke(1.dp, accentColor.copy(alpha = 0.55f)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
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
                        text = templateTitle,
                        style = MaterialTheme.typography.titleSmall,
                        color = StudioColors.TextPrimary
                    )
                    Text(
                        text = templateSubtitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = StudioColors.TextSecondary,
                        maxLines = 2
                    )
                }
                Spacer(modifier = Modifier.width(10.dp))
                androidx.compose.material3.OutlinedButton(
                    onClick = onChangeTemplate,
                    border = BorderStroke(1.dp, accentColor),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = accentColor),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.testTag("change_template_button")
                ) {
                    Text(stringResource(R.string.btn_change_template))
                }
            }

            androidx.compose.material3.OutlinedButton(
                onClick = onOpenVoiceOverStudio,
                border = BorderStroke(1.dp, StudioColors.Sky.copy(alpha = 0.7f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = StudioColors.Sky),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("open_voiceover_from_studio_button")
            ) {
                Text(stringResource(R.string.btn_open_voiceover_studio))
            }
        }
    }
}

@Composable
private fun StudioTopHeader() {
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
                    .alpha(0.16f)
            )
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.MovieCreation,
                        contentDescription = null,
                        tint = StudioColors.Amber,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = stringResource(R.string.studio_header_title),
                        style = MaterialTheme.typography.titleMedium,
                        color = StudioColors.AmberLight
                    )
                }
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = stringResource(R.string.studio_header_subtitle),
                    style = MaterialTheme.typography.labelSmall,
                    color = StudioColors.TextMuted
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StudioFormContent(
    formState: StudioFormState,
    isGenerating: Boolean,
    viewModel: StudioViewModel,
    onPickImages: () -> Unit,
    onOpenSheet: (ActiveSheet) -> Unit,
    onGenerate: () -> Unit
) {
    // Section 1: Store Details
    StudioSectionCard(
        title = stringResource(R.string.section_store_title),
        titleColor = StudioColors.Rose,
        icon = Icons.Default.Storefront
    ) {
        StudioTextField(
            value = formState.storeName,
            onValueChange = viewModel::updateStoreName,
            label = stringResource(R.string.label_store_name),
            placeholder = stringResource(R.string.hint_store_name),
            testTag = "store_name_input"
        )
        StudioTextField(
            value = formState.phone,
            onValueChange = viewModel::updatePhone,
            label = stringResource(R.string.label_phone),
            placeholder = stringResource(R.string.hint_phone),
            testTag = "phone_input"
        )
        StudioTextField(
            value = formState.address,
            onValueChange = viewModel::updateAddress,
            label = stringResource(R.string.label_address),
            placeholder = stringResource(R.string.hint_address),
            testTag = "address_input"
        )
        val displayLabel = PresetsCatalog.STORE_DISPLAY_MODES
            .firstOrNull { it.id == formState.displayModeId }?.label
            ?: PresetsCatalog.STORE_DISPLAY_MODES.first().label
        StudioSelectorRow(
            label = stringResource(R.string.label_display_mode),
            selectedText = displayLabel,
            testTag = "display_mode_selector",
            onClick = { onOpenSheet(ActiveSheet.DISPLAY_MODE) }
        )
    }

    // Section 2: Product & Images
    StudioSectionCard(
        title = stringResource(R.string.section_product_title),
        titleColor = StudioColors.AmberLight,
        icon = Icons.Default.AddPhotoAlternate
    ) {
        StudioTextField(
            value = formState.productName,
            onValueChange = viewModel::updateProductName,
            label = stringResource(R.string.label_product_name),
            placeholder = stringResource(R.string.hint_product_name),
            testTag = "product_name_input"
        )
        StudioTextField(
            value = formState.productDetails,
            onValueChange = viewModel::updateProductDetails,
            label = stringResource(R.string.label_product_details),
            placeholder = stringResource(R.string.hint_product_details),
            singleLine = false,
            minLines = 3,
            testTag = "product_details_input"
        )

        Column(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = stringResource(R.string.label_pick_images),
                style = MaterialTheme.typography.bodyMedium,
                color = StudioColors.TextSecondary,
                modifier = Modifier.padding(bottom = 8.dp)
            )
            Button(
                onClick = onPickImages,
                colors = ButtonDefaults.buttonColors(
                    containerColor = StudioColors.Amber,
                    contentColor = StudioColors.Background
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("pick_images_button")
            ) {
                Icon(Icons.Default.AddPhotoAlternate, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = if (formState.imageUris.isEmpty()) {
                        stringResource(R.string.btn_pick_images)
                    } else {
                        "إضافة صور أخرى (${formState.imageUris.size}/8)"
                    }
                )
            }

            if (formState.imageUris.isNotEmpty()) {
                Spacer(modifier = Modifier.height(12.dp))
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    contentPadding = PaddingValues(vertical = 2.dp)
                ) {
                    items(formState.imageUris) { uri ->
                        Box(modifier = Modifier.size(84.dp)) {
                            AsyncImage(
                                model = uri,
                                contentDescription = "صورة المنتج",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .clip(RoundedCornerShape(12.dp))
                            )
                            IconButton(
                                onClick = { viewModel.removeImage(uri) },
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .padding(2.dp)
                                    .size(26.dp)
                                    .clip(CircleShape)
                                    .background(Color.Black.copy(alpha = 0.72f))
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Close,
                                    contentDescription = "حذف الصورة",
                                    tint = Color.White,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Section 3: Video Options & Store Needs
    StudioSectionCard(
        title = stringResource(R.string.section_options_title),
        titleColor = StudioColors.Sky,
        icon = Icons.Default.Tune
    ) {
        StudioSelectorRow(
            label = stringResource(R.string.label_video_style),
            selectedText = formState.videoStyle,
            testTag = "video_style_selector",
            onClick = { onOpenSheet(ActiveSheet.VIDEO_STYLE) }
        )
        StudioSelectorRow(
            label = stringResource(R.string.label_store_need),
            selectedText = formState.storeNeed,
            testTag = "store_need_selector",
            onClick = { onOpenSheet(ActiveSheet.STORE_NEED) }
        )

        val voiceLabel = PresetsCatalog.VOICE_PROFILES
            .firstOrNull { it.id == formState.voiceId }?.label
            ?: PresetsCatalog.VOICE_PROFILES.first().label
        StudioSelectorRow(
            label = stringResource(R.string.label_voice),
            selectedText = voiceLabel,
            testTag = "voice_selector",
            onClick = { onOpenSheet(ActiveSheet.VOICE_PROFILE) }
        )

        Column(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = stringResource(R.string.label_duration),
                style = MaterialTheme.typography.bodyMedium,
                color = StudioColors.TextSecondary,
                modifier = Modifier.padding(bottom = 6.dp)
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                PresetsCatalog.DURATION_OPTIONS.forEach { sec ->
                    val selected = formState.durationSeconds == sec
                    FilterChip(
                        selected = selected,
                        onClick = { viewModel.updateDuration(sec) },
                        label = { Text("$sec ثانية") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = StudioColors.Amber,
                            selectedLabelColor = StudioColors.Background
                        ),
                        modifier = Modifier.testTag("duration_${sec}_chip")
                    )
                }
            }
        }

        StudioTextField(
            value = formState.extraNotes,
            onValueChange = viewModel::updateExtraNotes,
            label = stringResource(R.string.label_extra_notes),
            placeholder = stringResource(R.string.hint_extra_notes),
            testTag = "extra_notes_input"
        )
    }

    if (!formState.validationError.isNullOrBlank()) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = StudioColors.RoseStrong.copy(alpha = 0.16f),
            border = BorderStroke(1.dp, StudioColors.RoseStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = formState.validationError,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Bold,
                color = StudioColors.Rose,
                modifier = Modifier.padding(14.dp)
            )
        }
    }

    // Primary Gradient Generate CTA
    val ctaBrush = Brush.horizontalGradient(
        colors = listOf(StudioColors.RoseStrong, StudioColors.Amber)
    )
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = Color.Transparent,
        shadowElevation = 8.dp,
        modifier = Modifier
            .fillMaxWidth()
            .height(58.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(if (isGenerating) Brush.horizontalGradient(listOf(Color(0xFF475569), Color(0xFF334155))) else ctaBrush)
            .testTag("generate_video_button")
            .clickable(enabled = !isGenerating, onClick = onGenerate)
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
                    text = stringResource(R.string.btn_generating_video),
                    style = MaterialTheme.typography.titleSmall,
                    color = Color.White
                )
            } else {
                Icon(
                    imageVector = Icons.Default.AutoAwesome,
                    contentDescription = null,
                    tint = Color.White
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = stringResource(R.string.btn_generate_video),
                    style = MaterialTheme.typography.titleSmall,
                    color = Color.White
                )
            }
        }
    }
}

@Composable
private fun StudioSectionCard(
    title: String,
    titleColor: Color,
    icon: ImageVector,
    content: @Composable () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = StudioColors.Surface.copy(alpha = 0.88f),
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
                    imageVector = icon,
                    contentDescription = null,
                    tint = titleColor,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = titleColor
                )
            }
            content()
        }
    }
}

@Composable
private fun StudioTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    placeholder: String,
    testTag: String,
    singleLine: Boolean = true,
    minLines: Int = 1
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = StudioColors.TextSecondary,
            modifier = Modifier.padding(bottom = 6.dp)
        )
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            placeholder = {
                Text(
                    text = placeholder,
                    style = MaterialTheme.typography.bodyMedium,
                    color = StudioColors.TextMuted
                )
            },
            singleLine = singleLine,
            minLines = minLines,
            shape = RoundedCornerShape(14.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = StudioColors.Amber,
                unfocusedBorderColor = StudioColors.Border,
                focusedContainerColor = StudioColors.Surface,
                unfocusedContainerColor = StudioColors.Surface,
                focusedTextColor = StudioColors.TextPrimary,
                unfocusedTextColor = StudioColors.TextPrimary,
                cursorColor = StudioColors.Amber
            ),
            modifier = Modifier
                .fillMaxWidth()
                .testTag(testTag)
        )
    }
}
