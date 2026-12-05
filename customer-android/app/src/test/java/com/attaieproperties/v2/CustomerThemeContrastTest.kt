package com.attaieproperties.v2

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import org.junit.Assert.assertTrue
import org.junit.Test

class CustomerThemeContrastTest {
    @Test
    fun lightControlsMeetContrastThresholds() = assertControlContrast("Light", LightColors)

    @Test
    fun darkControlsMeetContrastThresholds() = assertControlContrast("Dark", DarkColors)

    private fun assertControlContrast(appearance: String, colors: ColorScheme) {
        val textPairs = mapOf(
            "canvas text" to (colors.onBackground to colors.background),
            "field text" to (colors.onSurface to colors.surface),
            "field caption" to (colors.onSurfaceVariant to colors.surface),
            "field error" to (colors.error to colors.surface),
            "error banner" to (colors.onErrorContainer to colors.errorContainer),
            "filled action" to (colors.onPrimary to colors.primary),
            "outlined action" to (colors.primary to colors.surface),
            "outlined action on canvas" to (colors.primary to colors.background),
            "disabled action" to (colors.onSurfaceVariant to colors.surfaceVariant),
            "selected chip" to (colors.onPrimaryContainer to colors.primaryContainer),
            "positive status" to (colors.onSecondaryContainer to colors.secondaryContainer)
        )
        textPairs.forEach { (role, pair) ->
            assertContrast("$appearance $role", pair.first, pair.second, minimum = 4.5f)
        }
        assertContrast("$appearance unfocused field outline", colors.outline, colors.surface, minimum = 3f)
        assertContrast("$appearance focused field outline", colors.primary, colors.surface, minimum = 3f)
    }

    private fun assertContrast(label: String, text: Color, background: Color, minimum: Float) {
        val first = text.luminance()
        val second = background.luminance()
        val ratio = (maxOf(first, second) + 0.05f) / (minOf(first, second) + 0.05f)
        assertTrue("$label contrast was ${ratio}:1, expected at least ${minimum}:1", ratio >= minimum)
    }
}
