package com.attaieproperties.v2

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// =============================================================================
// 1. OFFICIAL BRAND PALETTE & MATERIAL 3 THEME (WCAG AA CONTRAST SAFE)
// =============================================================================

object BrandPalette {
    // Official brand hues for icons, borders, and non-text accents.
    val Blue = Color(0xFF0072BC)
    val BlueSoft = Color(0xFFE6F2FA)
    val Green = Color(0xFF14A850)
    val GreenSoft = Color(0xFFE8F7EE)
    val Gray = Color(0xFF818285)

    // WCAG 2.1 AA (>= 4.5:1) darkened brand tones for normal-size white text & text-on-white.
    val BlueAccessible = Color(0xFF005E9B)
    val GreenAccessible = Color(0xFF0F7139)

    val Ink = Color(0xFF1E293B)
    val CanvasLight = Color(0xFFF8FAFC)
    val SurfaceLight = Color.White
    val BorderLight = Color(0xFFE2E8F0)

    val CanvasDark = Color(0xFF121923)
    val SurfaceDark = Color(0xFF17212E)
    val BorderDark = Color(0xFF334155)

    val Danger = Color(0xFF991B1B)
    val DangerSoft = Color(0xFFFDECEC)
}

internal object CustomerDimensions {
    val touchTarget = 48.dp
    val actionHeight = 52.dp
    val spacing = 8.dp
    val gutter = 24.dp
}

private val CustomerShapes = Shapes(
    extraSmall = RoundedCornerShape(12.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(20.dp)
)

private val AttaieTypography = Typography(
    headlineLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 30.sp, lineHeight = 38.sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 24.sp, lineHeight = 32.sp),
    headlineSmall = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 22.sp, lineHeight = 30.sp),
    titleLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 20.sp, lineHeight = 28.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 18.sp, lineHeight = 26.sp),
    titleSmall = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 24.sp),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodySmall = TextStyle(fontSize = 14.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 24.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 20.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.Medium, fontSize = 12.sp, lineHeight = 18.sp)
)

internal val LightColors = lightColorScheme(
    primary = BrandPalette.Blue,
    onPrimary = Color.White,
    primaryContainer = BrandPalette.BlueSoft,
    onPrimaryContainer = Color(0xFF005384),
    secondary = BrandPalette.GreenAccessible,
    onSecondary = Color.White,
    secondaryContainer = BrandPalette.GreenSoft,
    onSecondaryContainer = BrandPalette.GreenAccessible,
    tertiary = BrandPalette.GreenAccessible,
    onTertiary = Color.White,
    tertiaryContainer = BrandPalette.GreenSoft,
    onTertiaryContainer = BrandPalette.GreenAccessible,
    background = BrandPalette.CanvasLight,
    onBackground = BrandPalette.Ink,
    surface = BrandPalette.SurfaceLight,
    onSurface = BrandPalette.Ink,
    surfaceVariant = Color(0xFFEEF2F7),
    onSurfaceVariant = Color(0xFF475569),
    surfaceTint = BrandPalette.Blue,
    inverseSurface = BrandPalette.SurfaceDark,
    inverseOnSurface = Color(0xFFE5EDF6),
    inversePrimary = Color(0xFF8DCCF7),
    surfaceContainerLowest = BrandPalette.SurfaceLight,
    surfaceContainerLow = BrandPalette.CanvasLight,
    surfaceContainer = Color(0xFFEEF2F7),
    surfaceContainerHigh = Color(0xFFE7EDF4),
    surfaceContainerHighest = BrandPalette.BorderLight,
    outline = Color(0xFF677589),
    outlineVariant = BrandPalette.BorderLight,
    error = BrandPalette.Danger,
    onError = Color.White,
    errorContainer = BrandPalette.DangerSoft,
    onErrorContainer = BrandPalette.Danger
)

internal val DarkColors = darkColorScheme(
    primary = Color(0xFF8DCCF7),
    onPrimary = Color(0xFF003251),
    primaryContainer = Color(0xFF123D5A),
    onPrimaryContainer = Color(0xFFC7E7FF),
    secondary = Color(0xFF75D999),
    onSecondary = Color(0xFF00391B),
    secondaryContainer = Color(0xFF153E29),
    onSecondaryContainer = Color(0xFF9DE8B8),
    tertiary = Color(0xFF75D999),
    onTertiary = Color(0xFF00391B),
    tertiaryContainer = Color(0xFF153E29),
    onTertiaryContainer = Color(0xFF9DE8B8),
    background = BrandPalette.CanvasDark,
    onBackground = Color(0xFFE5EDF6),
    surface = BrandPalette.SurfaceDark,
    onSurface = Color(0xFFE5EDF6),
    surfaceVariant = Color(0xFF222F3E),
    onSurfaceVariant = Color(0xFFB7C4D3),
    surfaceTint = Color(0xFF8DCCF7),
    inverseSurface = Color(0xFFE5EDF6),
    inverseOnSurface = BrandPalette.Ink,
    inversePrimary = BrandPalette.Blue,
    surfaceContainerLowest = Color(0xFF0C121A),
    surfaceContainerLow = Color(0xFF151E2A),
    surfaceContainer = Color(0xFF1D2938),
    surfaceContainerHigh = Color(0xFF222F3E),
    surfaceContainerHighest = Color(0xFF2B394A),
    outline = Color(0xFF94A3B8),
    outlineVariant = BrandPalette.BorderDark,
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF5E1515),
    errorContainer = Color(0xFF522528),
    onErrorContainer = Color(0xFFFFDAD7)
)

@Composable
fun AttaieV2Theme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = AttaieTypography,
        shapes = CustomerShapes,
        content = content
    )
}
