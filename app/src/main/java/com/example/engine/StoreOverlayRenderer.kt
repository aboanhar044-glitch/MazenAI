package com.example.engine

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.core.content.res.ResourcesCompat
import com.example.R
import kotlin.math.roundToInt

data class PreparedSceneVisuals(
    val background: Bitmap,
    val foreground: Bitmap?
)

class StoreOverlayRenderer(context: Context) {

    private val appContext = context.applicationContext

    private val cairoTypeface: Typeface by lazy {
        runCatching { ResourcesCompat.getFont(appContext, R.font.cairo) }.getOrNull()
            ?: Typeface.DEFAULT_BOLD
    }

    fun prepareSceneVisuals(source: Bitmap?, width: Int, height: Int): PreparedSceneVisuals {
        if (source == null) {
            val bg = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bg)
            val gradPaint = Paint().apply {
                shader = LinearGradient(
                    0f, 0f, width.toFloat(), height.toFloat(),
                    intArrayOf(0xFF0E1422.toInt(), 0xFF17253B.toInt(), 0xFF0A0F1C.toInt()),
                    null,
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), gradPaint)
            return PreparedSceneVisuals(bg, null)
        }

        val bgRatio = maxOf(width.toFloat() / source.width, height.toFloat() / source.height)
        val scaledW = (source.width * bgRatio).roundToInt().coerceAtLeast(width)
        val scaledH = (source.height * bgRatio).roundToInt().coerceAtLeast(height)
        val bgScaled = Bitmap.createScaledBitmap(source, scaledW, scaledH, true)
        val cropX = ((scaledW - width) / 2).coerceAtLeast(0)
        val cropY = ((scaledH - height) / 2).coerceAtLeast(0)
        val bgCropped = Bitmap.createBitmap(bgScaled, cropX, cropY, width, height)
        if (bgScaled != bgCropped) bgScaled.recycle()

        val blurredBg = fastBlur(bgCropped, width, height)
        if (bgCropped != blurredBg) bgCropped.recycle()

        val bgCanvas = Canvas(blurredBg)
        bgCanvas.drawColor(Color.argb(110, 8, 12, 22))

        val fgMaxW = width * 0.88f
        val fgMaxH = height * 0.54f
        val fgRatio = minOf(fgMaxW / source.width, fgMaxH / source.height)
        val fgW = (source.width * fgRatio).roundToInt().coerceAtLeast(1)
        val fgH = (source.height * fgRatio).roundToInt().coerceAtLeast(1)
        val fgBitmap = Bitmap.createScaledBitmap(source, fgW, fgH, true)

        return PreparedSceneVisuals(blurredBg, fgBitmap)
    }

    fun buildStaticOverlay(
        width: Int,
        height: Int,
        caption: String,
        badgeText: String,
        storeName: String,
        phone: String,
        address: String,
        layoutMode: Int
    ): Bitmap {
        val overlay = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(overlay)
        val mode = ((layoutMode % 6) + 6) % 6

        // Top & bottom atmospheric gradient vignettes
        val topPaint = Paint().apply {
            shader = LinearGradient(
                0f, 0f, 0f, height * 0.22f,
                Color.argb(215, 7, 11, 20),
                Color.TRANSPARENT,
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, width.toFloat(), height * 0.22f, topPaint)

        val bottomPaint = Paint().apply {
            shader = LinearGradient(
                0f, height * 0.66f, 0f, height.toFloat(),
                Color.TRANSPARENT,
                Color.argb(235, 7, 11, 20),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, height * 0.66f, width.toFloat(), height.toFloat(), bottomPaint)

        val accentPrimary = when (mode) {
            0 -> 0xFFF59E0B.toInt() // Amber Gold
            1 -> 0xFFFB7185.toInt() // Rose
            2 -> 0xFFFBBF24.toInt() // Warm Gold
            3 -> 0xFF38BDF8.toInt() // Sky Neon
            4 -> 0xFF34D399.toInt() // Emerald
            else -> 0xFFF43F5E.toInt() // Crimson Rose
        }

        // Top store branding by display mode
        drawStoreHeader(canvas, width, height, storeName, badgeText, mode, accentPrimary)

        // Scene caption in lower third
        drawSceneCaption(canvas, width, height, caption)

        // Bottom contact info card(s) by display mode
        drawContactFooter(canvas, width, height, phone, address, mode, accentPrimary)

        return overlay
    }

    fun renderFrame(
        targetBitmap: Bitmap,
        visuals: PreparedSceneVisuals,
        overlay: Bitmap,
        width: Int,
        height: Int,
        tLocal: Float,
        sceneDuration: Float,
        layoutMode: Int
    ) {
        val canvas = Canvas(targetBitmap)
        val progress = (tLocal / sceneDuration.coerceAtLeast(0.1f)).coerceIn(0f, 1f)
        val smoothEase = progress * progress * (3f - 2f * progress)
        val motionType = ((layoutMode % 4) + 4) % 4

        val zoomBg: Float
        val panX: Float
        val panY: Float
        when (motionType) {
            0 -> {
                zoomBg = 1.03f + 0.05f * smoothEase
                panX = 18f * (smoothEase - 0.5f)
                panY = 10f * (smoothEase - 0.5f)
            }
            1 -> {
                zoomBg = 1.08f - 0.04f * smoothEase
                panX = -18f * (smoothEase - 0.5f)
                panY = -10f * (smoothEase - 0.5f)
            }
            2 -> {
                zoomBg = 1.04f + 0.03f * smoothEase
                panX = 24f * (smoothEase - 0.5f)
                panY = 0f
            }
            else -> {
                zoomBg = 1.05f + 0.03f * smoothEase
                panX = -24f * (smoothEase - 0.5f)
                panY = 8f * (smoothEase - 0.5f)
            }
        }

        val bw = width * zoomBg
        val bh = height * zoomBg
        val bx = -((bw - width) / 2f + panX).coerceIn(0f, (bw - width).coerceAtLeast(0f))
        val by = -((bh - height) / 2f + panY).coerceIn(0f, (bh - height).coerceAtLeast(0f))

        val bgSrcRect = Rect(0, 0, visuals.background.width, visuals.background.height)
        val bgDstRect = RectF(bx, by, bx + bw, by + bh)
        val bitmapPaint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
        canvas.drawBitmap(visuals.background, bgSrcRect, bgDstRect, bitmapPaint)

        // Foreground product frame with soft shadow + rounded frame
        val fg = visuals.foreground
        if (fg != null) {
            val fgScale = 0.97f + 0.045f * smoothEase
            val fw = fg.width * fgScale
            val fh = fg.height * fgScale
            val fx = ((width - fw) / 2f + panX * 0.35f).coerceIn(24f, (width - fw - 24f).coerceAtLeast(24f))
            val minFy = height * 0.155f
            val maxFy = (height * 0.675f - fh).coerceAtLeast(minFy)
            val fy = ((height / 2f - height * 0.035f) - fh / 2f + panY * 0.35f).coerceIn(minFy, maxFy)

            val cardRect = RectF(fx, fy, fx + fw, fy + fh)

            val shadowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(120, 0, 0, 0)
                setShadowLayer(26f, 0f, 12f, Color.argb(170, 0, 0, 0))
            }
            canvas.drawRoundRect(cardRect, 28f, 28f, shadowPaint)

            canvas.save()
            val clipPath = Path().apply { addRoundRect(cardRect, 28f, 28f, Path.Direction.CW) }
            canvas.clipPath(clipPath)
            canvas.drawBitmap(fg, Rect(0, 0, fg.width, fg.height), cardRect, bitmapPaint)
            canvas.restore()

            val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                strokeWidth = 3f
                color = Color.argb(95, 255, 255, 255)
            }
            canvas.drawRoundRect(cardRect, 28f, 28f, borderPaint)
        }

        // Static overlay composite
        canvas.drawBitmap(overlay, 0f, 0f, bitmapPaint)
    }

    private fun drawStoreHeader(
        canvas: Canvas,
        width: Int,
        height: Int,
        storeName: String,
        badgeText: String,
        mode: Int,
        accentColor: Int
    ) {
        val storePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(cairoTypeface, Typeface.BOLD)
            color = if (mode == 5) Color.WHITE else 0xFFFFD859.toInt()
            textSize = 32f
        }
        val badgePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(cairoTypeface, Typeface.BOLD)
            color = Color.WHITE
            textSize = 21f
        }

        val cardBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = when (mode) {
                0, 3 -> Color.argb(200, 15, 23, 42)
                5 -> Color.argb(230, 10, 14, 24)
                else -> Color.argb(185, 17, 24, 39)
            }
        }
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = if (mode == 0 || mode == 3) 3.2f else 2f
            color = accentColor
        }

        val topBox = RectF(44f, height * 0.042f, width - 44f, height * 0.112f)
        val cornerRadius = if (mode == 2) 18f else 36f
        canvas.drawRoundRect(topBox, cornerRadius, cornerRadius, cardBg)
        canvas.drawRoundRect(topBox, cornerRadius, cornerRadius, borderPaint)

        drawCenteredTextLayout(
            canvas = canvas,
            text = storeName,
            paint = storePaint,
            maxWidth = (width - 120),
            centerX = width / 2f,
            centerY = topBox.centerY()
        )

        if (badgeText.isNotBlank()) {
            val badgeWidth = (badgePaint.measureText(badgeText) + 46f).coerceIn(140f, width * 0.65f)
            val badgeTop = topBox.bottom + 12f
            val badgeRect = RectF(
                (width - badgeWidth) / 2f,
                badgeTop,
                (width + badgeWidth) / 2f,
                badgeTop + 42f
            )
            val badgeBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(225, Color.red(accentColor), Color.green(accentColor), Color.blue(accentColor))
            }
            if (mode == 1 || mode == 3 || mode == 5) {
                badgePaint.color = 0xFF070B14.toInt()
                canvas.drawRoundRect(badgeRect, 21f, 21f, badgeBg)
            } else {
                badgePaint.color = accentColor
                canvas.drawRoundRect(badgeRect, 21f, 21f, cardBg)
                canvas.drawRoundRect(badgeRect, 21f, 21f, borderPaint)
            }
            drawCenteredTextLayout(
                canvas = canvas,
                text = badgeText,
                paint = badgePaint,
                maxWidth = badgeWidth.toInt() - 20,
                centerX = badgeRect.centerX(),
                centerY = badgeRect.centerY()
            )
        }
    }

    private fun drawSceneCaption(
        canvas: Canvas,
        width: Int,
        height: Int,
        caption: String
    ) {
        val capPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(cairoTypeface, Typeface.BOLD)
            color = Color.WHITE
            textSize = 36f
            setShadowLayer(10f, 0f, 3f, Color.argb(210, 0, 0, 0))
        }
        drawCenteredTextLayout(
            canvas = canvas,
            text = caption,
            paint = capPaint,
            maxWidth = width - 84,
            centerX = width / 2f,
            centerY = height * 0.748f
        )
    }

    private fun drawContactFooter(
        canvas: Canvas,
        width: Int,
        height: Int,
        phone: String,
        address: String,
        mode: Int,
        accentColor: Int
    ) {
        val textPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Typeface.create(cairoTypeface, Typeface.BOLD)
            color = 0xFFE2E8F0.toInt()
            textSize = 23f
        }
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(210, 15, 23, 42)
        }
        val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 2.2f
            color = Color.argb(170, Color.red(accentColor), Color.green(accentColor), Color.blue(accentColor))
        }

        if (mode == 2 || mode == 4) {
            // Two separate cards for phone & address
            val phoneRect = RectF(48f, height * 0.818f, width - 48f, height * 0.875f)
            val addrRect = RectF(48f, height * 0.887f, width - 48f, height * 0.946f)
            val radius = if (mode == 2) 18f else 28f

            canvas.drawRoundRect(phoneRect, radius, radius, bgPaint)
            canvas.drawRoundRect(phoneRect, radius, radius, strokePaint)
            drawCenteredTextLayout(
                canvas, "📞 $phone", textPaint, width - 120, phoneRect.centerX(), phoneRect.centerY()
            )

            canvas.drawRoundRect(addrRect, radius, radius, bgPaint)
            canvas.drawRoundRect(addrRect, radius, radius, strokePaint)
            drawCenteredTextLayout(
                canvas, "📍 $address", textPaint, width - 120, addrRect.centerX(), addrRect.centerY()
            )
        } else {
            // Unified compact contact card
            val cardRect = RectF(42f, height * 0.822f, width - 42f, height * 0.942f)
            val radius = if (mode == 5) 20f else 28f
            canvas.drawRoundRect(cardRect, radius, radius, bgPaint)
            canvas.drawRoundRect(cardRect, radius, radius, strokePaint)

            val phonePaint = TextPaint(textPaint).apply {
                color = accentColor
                textSize = 26f
            }
            drawCenteredTextLayout(
                canvas, "📞 $phone", phonePaint, width - 110, cardRect.centerX(), cardRect.top + cardRect.height() * 0.34f
            )
            drawCenteredTextLayout(
                canvas, "📍 $address", textPaint, width - 110, cardRect.centerX(), cardRect.top + cardRect.height() * 0.72f
            )
        }
    }

    private fun drawCenteredTextLayout(
        canvas: Canvas,
        text: String,
        paint: TextPaint,
        maxWidth: Int,
        centerX: Float,
        centerY: Float
    ) {
        val safeWidth = maxWidth.coerceAtLeast(40)
        val layout = StaticLayout.Builder
            .obtain(text, 0, text.length, paint, safeWidth)
            .setAlignment(Layout.Alignment.ALIGN_CENTER)
            .setIncludePad(false)
            .setMaxLines(3)
            .build()
        canvas.save()
        canvas.translate(centerX - safeWidth / 2f, centerY - layout.height / 2f)
        layout.draw(canvas)
        canvas.restore()
    }

    private fun fastBlur(source: Bitmap, outW: Int, outH: Int): Bitmap {
        val smallW = (outW / 8).coerceAtLeast(16)
        val smallH = (outH / 8).coerceAtLeast(16)
        val tiny = Bitmap.createScaledBitmap(source, smallW, smallH, true)
        val pixels = IntArray(smallW * smallH)
        tiny.getPixels(pixels, 0, smallW, 0, 0, smallW, smallH)

        val temp = IntArray(pixels.size)
        val radius = 3
        val div = radius * 2 + 1

        // Horizontal pass
        for (y in 0 until smallH) {
            val rowOffset = y * smallW
            for (x in 0 until smallW) {
                var r = 0
                var g = 0
                var b = 0
                for (dx in -radius..radius) {
                    val sx = (x + dx).coerceIn(0, smallW - 1)
                    val c = pixels[rowOffset + sx]
                    r += (c shr 16) and 0xFF
                    g += (c shr 8) and 0xFF
                    b += c and 0xFF
                }
                temp[rowOffset + x] = (0xFF shl 24) or ((r / div) shl 16) or ((g / div) shl 8) or (b / div)
            }
        }
        // Vertical pass
        for (x in 0 until smallW) {
            for (y in 0 until smallH) {
                var r = 0
                var g = 0
                var b = 0
                for (dy in -radius..radius) {
                    val sy = (y + dy).coerceIn(0, smallH - 1)
                    val c = temp[sy * smallW + x]
                    r += (c shr 16) and 0xFF
                    g += (c shr 8) and 0xFF
                    b += c and 0xFF
                }
                pixels[y * smallW + x] = (0xFF shl 24) or ((r / div) shl 16) or ((g / div) shl 8) or (b / div)
            }
        }

        tiny.setPixels(pixels, 0, smallW, 0, 0, smallW, smallH)
        val result = Bitmap.createScaledBitmap(tiny, outW, outH, true)
        tiny.recycle()
        return result
    }
}
