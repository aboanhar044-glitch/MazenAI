package com.example.engine

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Rect
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import com.example.ai.MarketingAiRepository
import com.example.data.MarketingRequest
import com.example.data.MarketingScene
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.coroutines.coroutineContext
import kotlin.math.roundToInt
import kotlin.random.Random

data class ProducedVideoResult(
    val finalMp4: File,
    val durationSeconds: Double,
    val voiceoverScript: String,
    val visualAnalysis: String,
    val layoutMode: Int,
    val scenesCount: Int
)

class VideoEncoderEngine(
    private val context: Context,
    private val aiRepository: MarketingAiRepository,
    private val audioSynthesizer: AudioSynthesizer,
    private val overlayRenderer: StoreOverlayRenderer
) {

    companion object {
        private const val VIDEO_WIDTH = 720
        private const val VIDEO_HEIGHT = 1280
        private const val FPS = 20
        private const val VIDEO_BITRATE = 2_400_000
        private const val I_FRAME_INTERVAL = 2
        private const val AUDIO_BITRATE = 128_000
    }

    suspend fun produceMarketingVideo(
        request: MarketingRequest,
        onProgress: (progress: Int, stage: String) -> Unit
    ): ProducedVideoResult = withContext(Dispatchers.Default) {
        val workDir = File(context.cacheDir, "studio_jobs").apply { mkdirs() }
        val jobId = "job_${System.currentTimeMillis()}"

        val bitmaps = loadProductBitmaps(request.imageUris)
        try {
            onProgress(18, "تحليل صور المنتج بالذكاء الاصطناعي...")
            val visualContext = aiRepository.analyzeProductImages(
                bitmaps = bitmaps,
                productName = request.productName,
                extraNotes = request.extraNotes,
                template = request.selectedTemplate
            )

            coroutineContext.ensureActive()
            onProgress(38, "تأليف السيناريو والحوار التسويقي...")
            val script = aiRepository.generateScriptAndDialogue(
                request = request,
                visualContext = visualContext
            )

            coroutineContext.ensureActive()
            onProgress(56, "توليد التعليق الصوتي والمؤثرات الصوتية...")
            val voiceResult = audioSynthesizer.synthesizeVoiceover(
                text = script.fullVoiceover,
                voiceId = request.voiceId,
                requestedDurationSec = request.durationSeconds,
                tempDir = workDir
            )

            val requestedMax = request.durationSeconds.toDouble().coerceIn(10.0, 60.0)
            val totalDuration = maxOf(
                8.0,
                minOf(60.0, maxOf(voiceResult.durationSeconds + 0.6, minOf(requestedMax, voiceResult.durationSeconds + 1.5)))
            )

            val sfxSamples = audioSynthesizer.generateSoundEffectsBed(totalDuration)
            val mixedPcm = audioSynthesizer.mixVoiceAndSfx(
                voice = voiceResult.samples44kMono,
                sfx = sfxSamples,
                targetDurationSec = totalDuration
            )

            val baseLayout = request.displayModeId.toIntOrNull()?.rem(6) ?: Random.nextInt(0, 6)
            val scenes = script.scenes.ifEmpty {
                listOf(
                    MarketingScene(
                        caption = request.productName,
                        subBadge = request.storeName,
                        aiMotionPrompt = request.productName
                    )
                )
            }

            coroutineContext.ensureActive()
            onProgress(70, "توليد المشاهد المتحركة وتصميم بطاقات المتجر...")
            val silentMp4 = File(workDir, "${jobId}_silent.mp4")
            val audioM4a = File(workDir, "${jobId}_audio.m4a")
            val finalMp4 = File(workDir, "marketing_${jobId}.mp4")

            encodeVideoTrack(
                outFile = silentMp4,
                scenes = scenes,
                bitmaps = bitmaps,
                request = request,
                baseLayout = baseLayout,
                totalDurationSec = totalDuration,
                onSceneProgress = { sceneIndex, totalScenes ->
                    val pct = 70 + (((sceneIndex + 1).toFloat() / totalScenes.coerceAtLeast(1)) * 20f).roundToInt()
                    onProgress(pct.coerceAtMost(90), "معالجة المشهد ${sceneIndex + 1} من $totalScenes...")
                }
            )

            coroutineContext.ensureActive()
            onProgress(92, "ترميز الصوت والمؤثرات الصوتية...")
            audioSynthesizer.encodePcmToM4a(pcmSamples = mixedPcm, outFile = audioM4a)

            coroutineContext.ensureActive()
            onProgress(96, "دمج الصوت والمؤثرات وإخراج ملف MP4 النهائي...")
            muxVideoAndAudio(silentMp4, audioM4a, finalMp4)

            silentMp4.delete()
            audioM4a.delete()

            onProgress(100, "اكتمل إنتاج الفيديو بنجاح")
            ProducedVideoResult(
                finalMp4 = finalMp4,
                durationSeconds = (totalDuration * 10.0).roundToInt() / 10.0,
                voiceoverScript = script.fullVoiceover,
                visualAnalysis = visualContext,
                layoutMode = baseLayout,
                scenesCount = scenes.size
            )
        } finally {
            for (bmp in bitmaps) {
                if (!bmp.isRecycled) bmp.recycle()
            }
        }
    }

    suspend fun saveVideoToDeviceGallery(sourceFile: File, displayName: String): String =
        withContext(Dispatchers.IO) {
            val resolver = context.contentResolver
            val cleanName = displayName.replace(Regex("[^a-zA-Z0-9_\\-\\u0600-\\u06FF ]"), "_")
                .ifBlank { "MarketingStudio" }
            val fileName = "${cleanName}_${System.currentTimeMillis()}.mp4"

            val values = ContentValues().apply {
                put(MediaStore.Video.Media.DISPLAY_NAME, fileName)
                put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/MarketingStudio")
                    put(MediaStore.Video.Media.IS_PENDING, 1)
                }
            }

            val uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("تعذر إنشاء ملف الفيديو في معرض الجهاز.")

            resolver.openOutputStream(uri)?.use { out ->
                sourceFile.inputStream().use { input ->
                    input.copyTo(out)
                }
            } ?: throw IllegalStateException("تعذر فتح مسار الحفظ في المعرض.")

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val doneValues = ContentValues().apply {
                    put(MediaStore.Video.Media.IS_PENDING, 0)
                }
                resolver.update(uri, doneValues, null, null)
            }
            fileName
        }

    private suspend fun encodeVideoTrack(
        outFile: File,
        scenes: List<MarketingScene>,
        bitmaps: List<Bitmap>,
        request: MarketingRequest,
        baseLayout: Int,
        totalDurationSec: Double,
        onSceneProgress: (Int, Int) -> Unit
    ) {
        val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, VIDEO_WIDTH, VIDEO_HEIGHT).apply {
            setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface)
            setInteger(MediaFormat.KEY_BIT_RATE, VIDEO_BITRATE)
            setInteger(MediaFormat.KEY_FRAME_RATE, FPS)
            setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, I_FRAME_INTERVAL)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                setInteger(MediaFormat.KEY_MAX_B_FRAMES, 0)
            }
        }

        val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
        codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
        val inputSurface = codec.createInputSurface()
        codec.start()

        val muxer = MediaMuxer(outFile.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        var trackIndex = -1
        var muxerStarted = false
        var encodedFrameCount = 0L

        val bufferInfo = MediaCodec.BufferInfo()
        val frameBitmap = Bitmap.createBitmap(VIDEO_WIDTH, VIDEO_HEIGHT, Bitmap.Config.ARGB_8888)

        try {
            val sceneDuration = (totalDurationSec / scenes.size.coerceAtLeast(1)).toFloat()
            val framesPerScene = (sceneDuration * FPS).roundToInt().coerceAtLeast(1)

            for ((sceneIdx, scene) in scenes.withIndex()) {
                coroutineContext.ensureActive()
                onSceneProgress(sceneIdx, scenes.size)

                val sourceBmp = if (bitmaps.isNotEmpty()) bitmaps[sceneIdx % bitmaps.size] else null
                val visuals = overlayRenderer.prepareSceneVisuals(sourceBmp, VIDEO_WIDTH, VIDEO_HEIGHT)
                val layoutMode = baseLayout + sceneIdx
                val overlay = overlayRenderer.buildStaticOverlay(
                    width = VIDEO_WIDTH,
                    height = VIDEO_HEIGHT,
                    caption = scene.caption,
                    badgeText = scene.subBadge,
                    storeName = request.storeName,
                    phone = request.phone,
                    address = request.address,
                    layoutMode = layoutMode
                )

                try {
                    for (f in 0 until framesPerScene) {
                        coroutineContext.ensureActive()
                        val tLocal = f.toFloat() / FPS.toFloat()
                        overlayRenderer.renderFrame(
                            targetBitmap = frameBitmap,
                            visuals = visuals,
                            overlay = overlay,
                            width = VIDEO_WIDTH,
                            height = VIDEO_HEIGHT,
                            tLocal = tLocal,
                            sceneDuration = sceneDuration,
                            layoutMode = layoutMode
                        )

                        val canvas: Canvas = inputSurface.lockCanvas(null)
                        try {
                            canvas.drawBitmap(
                                frameBitmap,
                                Rect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT),
                                Rect(0, 0, canvas.width, canvas.height),
                                null
                            )
                        } finally {
                            inputSurface.unlockCanvasAndPost(canvas)
                        }

                        val drainResult = drainEncoder(
                            codec = codec,
                            muxer = muxer,
                            bufferInfo = bufferInfo,
                            trackIndex = trackIndex,
                            muxerStarted = muxerStarted,
                            encodedFrameCount = encodedFrameCount,
                            endOfStream = false
                        )
                        trackIndex = drainResult.trackIndex
                        muxerStarted = drainResult.muxerStarted
                        encodedFrameCount = drainResult.encodedFrameCount
                    }
                } finally {
                    visuals.background.recycle()
                    visuals.foreground?.recycle()
                    overlay.recycle()
                }
            }

            codec.signalEndOfInputStream()
            drainEncoder(
                codec = codec,
                muxer = muxer,
                bufferInfo = bufferInfo,
                trackIndex = trackIndex,
                muxerStarted = muxerStarted,
                encodedFrameCount = encodedFrameCount,
                endOfStream = true
            )
        } finally {
            frameBitmap.recycle()
            try {
                codec.stop()
            } catch (_: Exception) {
            }
            codec.release()
            inputSurface.release()
            try {
                if (muxerStarted) muxer.stop()
            } catch (_: Exception) {
            }
            muxer.release()
        }
    }

    private data class DrainState(
        val trackIndex: Int,
        val muxerStarted: Boolean,
        val encodedFrameCount: Long
    )

    private fun drainEncoder(
        codec: MediaCodec,
        muxer: MediaMuxer,
        bufferInfo: MediaCodec.BufferInfo,
        trackIndex: Int,
        muxerStarted: Boolean,
        encodedFrameCount: Long,
        endOfStream: Boolean
    ): DrainState {
        var currentTrack = trackIndex
        var started = muxerStarted
        var frameCount = encodedFrameCount
        val timeoutUs = if (endOfStream) 10_000L else 0L
        val frameDurationUs = 1_000_000L / FPS

        while (true) {
            val outIdx = codec.dequeueOutputBuffer(bufferInfo, timeoutUs)
            when {
                outIdx == MediaCodec.INFO_TRY_AGAIN_LATER -> {
                    if (!endOfStream) break
                }
                outIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
                    if (!started) {
                        currentTrack = muxer.addTrack(codec.outputFormat)
                        muxer.start()
                        started = true
                    }
                }
                outIdx >= 0 -> {
                    val outBuf = codec.getOutputBuffer(outIdx)!!
                    if ((bufferInfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) {
                        bufferInfo.size = 0
                    }
                    if (bufferInfo.size > 0 && started) {
                        bufferInfo.presentationTimeUs = frameCount * frameDurationUs
                        frameCount++
                        outBuf.position(bufferInfo.offset)
                        outBuf.limit(bufferInfo.offset + bufferInfo.size)
                        muxer.writeSampleData(currentTrack, outBuf, bufferInfo)
                    }
                    codec.releaseOutputBuffer(outIdx, false)
                    if ((bufferInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) {
                        break
                    }
                }
            }
        }
        return DrainState(currentTrack, started, frameCount)
    }

    private fun muxVideoAndAudio(silentMp4: File, audioM4a: File, finalMp4: File) {
        val videoExtractor = MediaExtractor()
        val audioExtractor = MediaExtractor()
        val muxer = MediaMuxer(finalMp4.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        var muxerStarted = false

        try {
            videoExtractor.setDataSource(silentMp4.absolutePath)
            var srcVideoTrack = -1
            var videoFormat: MediaFormat? = null
            for (i in 0 until videoExtractor.trackCount) {
                val fmt = videoExtractor.getTrackFormat(i)
                if (fmt.getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true) {
                    srcVideoTrack = i
                    videoFormat = fmt
                    break
                }
            }

            audioExtractor.setDataSource(audioM4a.absolutePath)
            var srcAudioTrack = -1
            var audioFormat: MediaFormat? = null
            for (i in 0 until audioExtractor.trackCount) {
                val fmt = audioExtractor.getTrackFormat(i)
                if (fmt.getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true) {
                    srcAudioTrack = i
                    audioFormat = fmt
                    break
                }
            }

            if (srcVideoTrack < 0 || videoFormat == null) {
                throw IllegalStateException("فشل استخراج مسار الفيديو.")
            }

            videoExtractor.selectTrack(srcVideoTrack)
            val dstVideoTrack = muxer.addTrack(videoFormat)

            val dstAudioTrack = if (srcAudioTrack >= 0 && audioFormat != null) {
                audioExtractor.selectTrack(srcAudioTrack)
                muxer.addTrack(audioFormat)
            } else {
                -1
            }

            muxer.start()
            muxerStarted = true

            val buf = ByteBuffer.allocate(512 * 1024)
            val info = MediaCodec.BufferInfo()

            while (true) {
                val sampleSize = videoExtractor.readSampleData(buf, 0)
                if (sampleSize < 0) break
                info.offset = 0
                info.size = sampleSize
                info.presentationTimeUs = videoExtractor.sampleTime
                info.flags = videoExtractor.sampleFlags
                muxer.writeSampleData(dstVideoTrack, buf, info)
                videoExtractor.advance()
            }

            if (dstAudioTrack >= 0) {
                while (true) {
                    val sampleSize = audioExtractor.readSampleData(buf, 0)
                    if (sampleSize < 0) break
                    info.offset = 0
                    info.size = sampleSize
                    info.presentationTimeUs = audioExtractor.sampleTime
                    info.flags = audioExtractor.sampleFlags
                    muxer.writeSampleData(dstAudioTrack, buf, info)
                    audioExtractor.advance()
                }
            }
        } finally {
            videoExtractor.release()
            audioExtractor.release()
            try {
                if (muxerStarted) muxer.stop()
            } catch (_: Exception) {
            }
            muxer.release()
        }
    }

    private fun loadProductBitmaps(uris: List<Uri>): List<Bitmap> {
        val loaded = mutableListOf<Bitmap>()
        for (uri in uris) {
            try {
                val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                context.contentResolver.openInputStream(uri)?.use {
                    BitmapFactory.decodeStream(it, null, bounds)
                }
                var sampleSize = 1
                while (bounds.outWidth / sampleSize > 1440 || bounds.outHeight / sampleSize > 1440) {
                    sampleSize *= 2
                }
                val opts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
                val bmp = context.contentResolver.openInputStream(uri)?.use {
                    BitmapFactory.decodeStream(it, null, opts)
                }
                if (bmp != null) loaded.add(bmp)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
            }
        }
        return loaded
    }
}
