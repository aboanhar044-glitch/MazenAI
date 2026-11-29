package com.example.engine

import android.content.ContentValues
import android.content.Context
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.util.Log
import com.example.data.PresetsCatalog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Locale
import kotlin.coroutines.coroutineContext
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.random.Random

private const val TAG = "AudioSynthesizer"
const val TARGET_SAMPLE_RATE = 44100
private const val AUDIO_BITRATE = 128_000

data class VoiceAudioResult(
    val samples44kMono: ShortArray,
    val durationSeconds: Double,
    val usedTts: Boolean
)

data class VoiceoverFileResult(
    val audioFile: File,
    val durationSeconds: Double,
    val usedTts: Boolean
)

class AudioSynthesizer(private val context: Context) {

    suspend fun synthesizeVoiceover(
        text: String,
        voiceId: String,
        requestedDurationSec: Int,
        tempDir: File,
        pitchMultiplier: Float = 1.0f,
        rateMultiplier: Float = 1.0f
    ): VoiceAudioResult = withContext(Dispatchers.IO) {
        val profile = PresetsCatalog.VOICE_PROFILES.firstOrNull { it.id == voiceId }
            ?: PresetsCatalog.VOICE_PROFILES.first()

        val finalPitch = (profile.pitch * pitchMultiplier).coerceIn(0.65f, 1.45f)
        val finalRate = (profile.speechRate * rateMultiplier).coerceIn(0.65f, 1.50f)

        val ttsWav = File(tempDir, "tts_${System.currentTimeMillis()}.wav")
        val synthesized = trySynthesizeWithTts(
            text = text,
            localeTag = profile.localeTag,
            isFemale = profile.isFemale,
            pitch = finalPitch,
            speechRate = finalRate,
            outFile = ttsWav
        )

        if (synthesized && ttsWav.exists() && ttsWav.length() > 1000L) {
            try {
                val decoded = readAndResampleWavTo44kMono(ttsWav)
                ttsWav.delete()
                if (decoded.size > TARGET_SAMPLE_RATE / 2) {
                    val mastered = masterVoicePcm(decoded)
                    val dur = mastered.size.toDouble() / TARGET_SAMPLE_RATE
                    return@withContext VoiceAudioResult(mastered, dur, usedTts = true)
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w(TAG, "Failed to decode TTS wav, falling back to harmonic bed", e)
            }
        }
        ttsWav.delete()

        val estimatedWordSec = (text.split(Regex("\\s+")).filter { it.isNotBlank() }.size / (2.3 * finalRate))
            .coerceIn(6.0, 60.0)
        val fallbackSec = maxOf(estimatedWordSec, requestedDurationSec.toDouble().coerceIn(8.0, 60.0))
        val fallbackPcm = masterVoicePcm(generateFallbackVoiceBed(fallbackSec))
        VoiceAudioResult(fallbackPcm, fallbackSec, usedTts = false)
    }

    suspend fun generateStandaloneVoiceoverFile(
        text: String,
        voiceId: String,
        templateId: String,
        pitchMultiplier: Float,
        rateMultiplier: Float,
        includeSfxBed: Boolean,
        recommendedDurationSec: Int
    ): VoiceoverFileResult = withContext(Dispatchers.Default) {
        val workDir = File(context.cacheDir, "studio_voiceovers").apply { mkdirs() }

        val (templateRateMod, templatePitchMod) = when (templateId) {
            "sale_announcement", "flash_viral_reel" -> 1.06f to 1.02f
            "luxury_brand" -> 0.92f to 0.96f
            "ugc_customer_review" -> 1.00f to 1.00f
            else -> 1.02f to 1.00f
        }

        val voiceResult = synthesizeVoiceover(
            text = text,
            voiceId = voiceId,
            requestedDurationSec = recommendedDurationSec,
            tempDir = workDir,
            pitchMultiplier = (pitchMultiplier * templatePitchMod).coerceIn(0.7f, 1.4f),
            rateMultiplier = (rateMultiplier * templateRateMod).coerceIn(0.7f, 1.4f)
        )

        val finalPcm = if (includeSfxBed) {
            val sfxBed = generateSoundEffectsBed(voiceResult.durationSeconds)
            mixVoiceAndSfx(
                voice = voiceResult.samples44kMono,
                sfx = sfxBed,
                targetDurationSec = voiceResult.durationSeconds,
                sfxGain = 0.45f
            )
        } else {
            voiceResult.samples44kMono
        }

        val outM4a = File(workDir, "voiceover_${templateId}_${System.currentTimeMillis()}.m4a")
        encodePcmToM4a(finalPcm, outM4a)

        VoiceoverFileResult(
            audioFile = outM4a,
            durationSeconds = (voiceResult.durationSeconds * 10.0).roundToInt() / 10.0,
            usedTts = voiceResult.usedTts
        )
    }

    fun generateSoundEffectsBed(durationSec: Double): ShortArray {
        val totalSamples = (durationSec * TARGET_SAMPLE_RATE).toInt().coerceAtLeast(TARGET_SAMPLE_RATE)
        val out = ShortArray(totalSamples)

        val bpm = 112.0
        val beatPeriod = 60.0 / bpm
        val rng = Random(42)

        val whooshCenters = generateSequence(0.0) { it + 5.0 }
            .takeWhile { it < durationSec }
            .toList()

        for (i in 0 until totalSamples) {
            val t = i.toDouble() / TARGET_SAMPLE_RATE
            val beatPhase = (t % beatPeriod) / beatPeriod
            val kickEnv = exp(-beatPhase * 18.0)
            val kickFreq = 52.0 + 55.0 * exp(-beatPhase * 24.0)
            val subPulse = 0.03 * kickEnv * sin(2.0 * PI * kickFreq * t)

            var whoosh = 0.0
            for (center in whooshCenters) {
                val delta = t - center
                if (abs(delta) < 0.22) {
                    val ratio = delta / 0.08
                    val localEnv = exp(-(ratio * ratio))
                    val freqMod = 0.5 + 0.5 * sin(2.0 * PI * 10.0 * delta)
                    val noise = rng.nextDouble(-1.0, 1.0)
                    whoosh += 0.045 * localEnv * noise * freqMod
                }
            }

            val mix = (subPulse + whoosh).coerceIn(-0.6, 0.6)
            out[i] = (mix * 32767.0).toInt().toShort()
        }
        return out
    }

    fun mixVoiceAndSfx(
        voice: ShortArray,
        sfx: ShortArray,
        targetDurationSec: Double,
        sfxGain: Float = 0.55f
    ): ShortArray {
        val targetSamples = (targetDurationSec * TARGET_SAMPLE_RATE).toInt().coerceAtLeast(TARGET_SAMPLE_RATE)
        val mixed = ShortArray(targetSamples)
        for (i in 0 until targetSamples) {
            val v = if (i < voice.size) voice[i] * 1.18f else 0f
            val s = if (i < sfx.size) sfx[i] * sfxGain else 0f
            val sum = (v + s).toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
            mixed[i] = sum.toShort()
        }
        return mixed
    }

    suspend fun encodePcmToM4a(pcmSamples: ShortArray, outFile: File) = withContext(Dispatchers.Default) {
        val format = MediaFormat.createAudioFormat(
            MediaFormat.MIMETYPE_AUDIO_AAC,
            TARGET_SAMPLE_RATE,
            1
        ).apply {
            setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
            setInteger(MediaFormat.KEY_BIT_RATE, AUDIO_BITRATE)
            setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16384)
        }

        val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
        codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
        codec.start()

        val muxer = MediaMuxer(outFile.absolutePath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        var trackIndex = -1
        var muxerStarted = false
        val bufferInfo = MediaCodec.BufferInfo()

        try {
            val samplesPerChunk = 1024
            var sampleOffset = 0
            var inputDone = false
            var outputDone = false

            while (!outputDone) {
                coroutineContext.ensureActive()

                if (!inputDone) {
                    val inIdx = codec.dequeueInputBuffer(10_000L)
                    if (inIdx >= 0) {
                        val inBuf = codec.getInputBuffer(inIdx)!!
                        inBuf.clear()
                        if (sampleOffset >= pcmSamples.size) {
                            val ptsUs = (sampleOffset.toLong() * 1_000_000L) / TARGET_SAMPLE_RATE
                            codec.queueInputBuffer(inIdx, 0, 0, ptsUs, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                            inputDone = true
                        } else {
                            val remaining = pcmSamples.size - sampleOffset
                            val count = minOf(samplesPerChunk, remaining, inBuf.capacity() / 2)
                            inBuf.order(ByteOrder.LITTLE_ENDIAN)
                            for (i in 0 until count) {
                                inBuf.putShort(pcmSamples[sampleOffset + i])
                            }
                            val ptsUs = (sampleOffset.toLong() * 1_000_000L) / TARGET_SAMPLE_RATE
                            codec.queueInputBuffer(inIdx, 0, count * 2, ptsUs, 0)
                            sampleOffset += count
                        }
                    }
                }

                val outIdx = codec.dequeueOutputBuffer(bufferInfo, 10_000L)
                when {
                    outIdx == MediaCodec.INFO_TRY_AGAIN_LATER -> Unit
                    outIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
                        if (!muxerStarted) {
                            trackIndex = muxer.addTrack(codec.outputFormat)
                            muxer.start()
                            muxerStarted = true
                        }
                    }
                    outIdx >= 0 -> {
                        val outBuf = codec.getOutputBuffer(outIdx)!!
                        if ((bufferInfo.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) {
                            bufferInfo.size = 0
                        }
                        if (bufferInfo.size > 0 && muxerStarted) {
                            outBuf.position(bufferInfo.offset)
                            outBuf.limit(bufferInfo.offset + bufferInfo.size)
                            muxer.writeSampleData(trackIndex, outBuf, bufferInfo)
                        }
                        codec.releaseOutputBuffer(outIdx, false)
                        if ((bufferInfo.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) {
                            outputDone = true
                        }
                    }
                }
            }
        } finally {
            try {
                codec.stop()
            } catch (_: Exception) {
            }
            codec.release()
            try {
                if (muxerStarted) muxer.stop()
            } catch (_: Exception) {
            }
            muxer.release()
        }
    }

    suspend fun saveAudioToDeviceMusic(sourceFile: File, displayName: String): String =
        withContext(Dispatchers.IO) {
            val resolver = context.contentResolver
            val cleanName = displayName.replace(Regex("[^a-zA-Z0-9_\\-\\u0600-\\u06FF ]"), "_")
                .ifBlank { "MarketingVoiceover" }
            val fileName = "${cleanName}_${System.currentTimeMillis()}.m4a"

            val values = ContentValues().apply {
                put(MediaStore.Audio.Media.DISPLAY_NAME, fileName)
                put(MediaStore.Audio.Media.MIME_TYPE, "audio/mp4")
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    put(MediaStore.Audio.Media.RELATIVE_PATH, Environment.DIRECTORY_MUSIC + "/MarketingStudio")
                    put(MediaStore.Audio.Media.IS_PENDING, 1)
                }
            }

            val uri = resolver.insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("تعذر إنشاء ملف الصوت في ذاكرة الجهاز.")

            resolver.openOutputStream(uri)?.use { out ->
                sourceFile.inputStream().use { input ->
                    input.copyTo(out)
                }
            } ?: throw IllegalStateException("تعذر فتح مسار حفظ الملف الصوتي.")

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val doneValues = ContentValues().apply {
                    put(MediaStore.Audio.Media.IS_PENDING, 0)
                }
                resolver.update(uri, doneValues, null, null)
            }
            fileName
        }

    private fun masterVoicePcm(samples: ShortArray): ShortArray {
        if (samples.isEmpty()) return samples
        var sum = 0L
        var peak = 0
        for (s in samples) {
            sum += s.toLong()
            val a = abs(s.toInt())
            if (a > peak) peak = a
        }
        val dcOffset = (sum / samples.size).toInt()
        val targetPeak = 29000f
        val gain = if (peak > 400) (targetPeak / peak).coerceAtMost(3.5f) else 1.0f

        val fadeInSamples = (0.025 * TARGET_SAMPLE_RATE).toInt().coerceAtMost(samples.size / 4)
        val fadeOutSamples = (0.075 * TARGET_SAMPLE_RATE).toInt().coerceAtMost(samples.size / 4)

        val out = ShortArray(samples.size)
        for (i in samples.indices) {
            var v = (samples[i].toInt() - dcOffset) * gain
            if (i < fadeInSamples && fadeInSamples > 0) {
                v *= i.toFloat() / fadeInSamples
            }
            val fromEnd = samples.size - 1 - i
            if (fromEnd < fadeOutSamples && fadeOutSamples > 0) {
                v *= fromEnd.toFloat() / fadeOutSamples
            }
            out[i] = v.roundToInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        return out
    }

    private fun generateFallbackVoiceBed(durationSec: Double): ShortArray {
        val totalSamples = (durationSec * TARGET_SAMPLE_RATE).toInt().coerceAtLeast(TARGET_SAMPLE_RATE)
        val out = ShortArray(totalSamples)
        for (i in 0 until totalSamples) {
            val t = i.toDouble() / TARGET_SAMPLE_RATE
            val envelope = 0.5 + 0.5 * sin(2.0 * PI * 2.0 * t)
            val wave = 0.08 * envelope * (sin(2.0 * PI * 196.0 * t) + 0.4 * sin(2.0 * PI * 293.66 * t))
            out[i] = (wave.coerceIn(-0.6, 0.6) * 32767.0).toInt().toShort()
        }
        return out
    }

    private suspend fun trySynthesizeWithTts(
        text: String,
        localeTag: String,
        isFemale: Boolean,
        pitch: Float,
        speechRate: Float,
        outFile: File
    ): Boolean {
        val initDeferred = CompletableDeferred<Boolean>()
        var tts: TextToSpeech? = null
        try {
            tts = TextToSpeech(context.applicationContext) { status ->
                initDeferred.complete(status == TextToSpeech.SUCCESS)
            }
            val ready = withTimeoutOrNull(6_000L) { initDeferred.await() } ?: false
            if (!ready) {
                Log.w(TAG, "TTS engine failed to initialize or timed out.")
                return false
            }

            val preferredLocale = Locale.forLanguageTag(localeTag)
            val fallbackArabic = Locale("ar")
            val selectedVoice = selectBestArabicVoice(tts, preferredLocale, isFemale)
            val langResult = when {
                selectedVoice != null -> {
                    tts.voice = selectedVoice
                    true
                }
                tts.isLanguageAvailable(preferredLocale) >= TextToSpeech.LANG_AVAILABLE -> {
                    tts.language = preferredLocale
                    true
                }
                tts.isLanguageAvailable(fallbackArabic) >= TextToSpeech.LANG_AVAILABLE -> {
                    tts.language = fallbackArabic
                    true
                }
                else -> {
                    Log.w(TAG, "Arabic TTS language not installed on device; using studio audio bed fallback.")
                    false
                }
            }
            if (!langResult) return false

            tts.setPitch(pitch)
            tts.setSpeechRate(speechRate)

            val doneDeferred = CompletableDeferred<Boolean>()
            val utteranceId = "studio_voice_${System.currentTimeMillis()}"
            tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String?) {}
                override fun onDone(id: String?) {
                    if (id == utteranceId) doneDeferred.complete(true)
                }
                @Deprecated("Deprecated in Java")
                override fun onError(id: String?) {
                    if (id == utteranceId) doneDeferred.complete(false)
                }
                override fun onError(id: String?, errorCode: Int) {
                    if (id == utteranceId) doneDeferred.complete(false)
                }
            })

            val params = Bundle()
            val enqueue = tts.synthesizeToFile(text, params, outFile, utteranceId)
            if (enqueue != TextToSpeech.SUCCESS) {
                return false
            }
            return withTimeoutOrNull(25_000L) { doneDeferred.await() } ?: false
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.w(TAG, "TTS synthesis error", e)
            return false
        } finally {
            try {
                tts?.stop()
                tts?.shutdown()
            } catch (_: Exception) {
            }
        }
    }

    private fun selectBestArabicVoice(
        tts: TextToSpeech,
        preferredLocale: Locale,
        isFemale: Boolean
    ): Voice? {
        return try {
            val voices = tts.voices ?: return null
            val arabicVoices = voices.filter { v ->
                v.locale?.language.equals("ar", ignoreCase = true) && !v.isNetworkConnectionRequired
            }.ifEmpty {
                voices.filter { v -> v.locale?.language.equals("ar", ignoreCase = true) }
            }
            if (arabicVoices.isEmpty()) return null

            arabicVoices.maxByOrNull { voice ->
                var score = 0
                if (voice.locale?.country.equals(preferredLocale.country, ignoreCase = true)) score += 10
                if (voice.quality >= Voice.QUALITY_HIGH) score += 5
                val lowerName = voice.name.lowercase(Locale.ROOT)
                val looksFemale = lowerName.contains("female") || lowerName.contains("-f") || lowerName.contains("zariyah") || lowerName.contains("salma")
                if (isFemale == looksFemale) score += 3
                score
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun readAndResampleWavTo44kMono(wavFile: File): ShortArray {
        RandomAccessFile(wavFile, "r").use { raf ->
            val bytes = ByteArray(raf.length().toInt())
            raf.readFully(bytes)
            if (bytes.size < 44) return ShortArray(0)

            var pos = 12
            var channels = 1
            var sampleRate = TARGET_SAMPLE_RATE
            var bitsPerSample = 16
            var dataOffset = -1
            var dataSize = 0

            while (pos + 8 <= bytes.size) {
                val chunkId = String(bytes, pos, 4, Charsets.US_ASCII)
                val chunkSize = ByteBuffer.wrap(bytes, pos + 4, 4)
                    .order(ByteOrder.LITTLE_ENDIAN)
                    .int
                val payloadStart = pos + 8
                if (chunkId == "fmt " && payloadStart + 16 <= bytes.size) {
                    val fmtBuf = ByteBuffer.wrap(bytes, payloadStart, 16)
                        .order(ByteOrder.LITTLE_ENDIAN)
                    fmtBuf.short
                    channels = fmtBuf.short.toInt().coerceAtLeast(1)
                    sampleRate = fmtBuf.int.coerceAtLeast(8000)
                    fmtBuf.int
                    fmtBuf.short
                    bitsPerSample = fmtBuf.short.toInt()
                } else if (chunkId == "data") {
                    dataOffset = payloadStart
                    dataSize = chunkSize.coerceAtMost(bytes.size - payloadStart)
                    break
                }
                val paddedSize = if (chunkSize % 2 == 1) chunkSize + 1 else chunkSize
                pos = payloadStart + paddedSize.coerceAtLeast(0)
            }

            if (dataOffset < 0 || dataSize <= 0 || bitsPerSample != 16) {
                return ShortArray(0)
            }

            val bytesPerFrame = channels * 2
            val frameCount = dataSize / bytesPerFrame
            if (frameCount <= 0) return ShortArray(0)

            val monoSrc = ShortArray(frameCount)
            val dataBuf = ByteBuffer.wrap(bytes, dataOffset, dataSize).order(ByteOrder.LITTLE_ENDIAN)
            for (f in 0 until frameCount) {
                var sum = 0
                for (c in 0 until channels) {
                    sum += dataBuf.short.toInt()
                }
                monoSrc[f] = (sum / channels).toShort()
            }

            if (sampleRate == TARGET_SAMPLE_RATE) {
                return monoSrc
            }

            val ratio = sampleRate.toDouble() / TARGET_SAMPLE_RATE.toDouble()
            val outLen = (frameCount / ratio).toInt().coerceAtLeast(1)
            val resampled = ShortArray(outLen)
            for (i in 0 until outLen) {
                val srcPos = i * ratio
                val idx0 = srcPos.toInt().coerceIn(0, frameCount - 1)
                val idx1 = (idx0 + 1).coerceIn(0, frameCount - 1)
                val frac = srcPos - idx0
                val sample = monoSrc[idx0] * (1.0 - frac) + monoSrc[idx1] * frac
                resampled[i] = sample.toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
            }
            return resampled
        }
    }
}
