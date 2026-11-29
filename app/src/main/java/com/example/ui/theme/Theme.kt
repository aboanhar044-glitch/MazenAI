package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.example.R

object StudioColors {
    val Background = Color(0xFF070B14)
    val Surface = Color(0xFF0F172A)
    val SurfaceElevated = Color(0xFF1E293B)
    val Border = Color(0x2E94A3B8)
    val Amber = Color(0xFFF59E0B)
    val AmberLight = Color(0xFFFBBF24)
    val Rose = Color(0xFFFB7185)
    val RoseStrong = Color(0xFFE11D48)
    val Sky = Color(0xFF38BDF8)
    val Emerald = Color(0xFF10B981)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFFCBD5E1)
    val TextMuted = Color(0xFF94A3B8)
}

val CairoFontFamily = FontFamily(
    Font(R.font.cairo, FontWeight.Normal)
)

private val StudioDarkColorScheme = darkColorScheme(
    primary = StudioColors.Amber,
    onPrimary = Color(0xFF070B14),
    primaryContainer = Color(0xFF3B2A0A),
    onPrimaryContainer = StudioColors.AmberLight,
    secondary = StudioColors.Rose,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFF3F1322),
    onSecondaryContainer = Color(0xFFFECDD3),
    tertiary = StudioColors.Sky,
    onTertiary = Color(0xFF070B14),
    background = StudioColors.Background,
    onBackground = StudioColors.TextPrimary,
    surface = StudioColors.Surface,
    onSurface = StudioColors.TextPrimary,
    surfaceVariant = StudioColors.SurfaceElevated,
    onSurfaceVariant = StudioColors.TextSecondary,
    outline = StudioColors.Border,
    error = StudioColors.RoseStrong,
    onError = Color.White
)

val StudioTypography = Typography(
    headlineSmall = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.Black,
        fontSize = 20.sp,
        lineHeight = 28.sp
    ),
    titleMedium = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 16.sp,
        lineHeight = 24.sp
    ),
    titleSmall = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 20.sp
    ),
    labelLarge = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelSmall = TextStyle(
        fontFamily = CairoFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 16.sp
    )
)

@Composable
fun MarketingStudioTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = StudioDarkColorScheme,
        typography = StudioTypography,
        content = content
    )
}
