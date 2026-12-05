package com.attaieproperties.v2

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeComponentTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    @Test
    fun loadingActionKeepsItsLabel() {
        compose.setContent {
            AttaieV2Theme {
                PrimaryActionButton(text = "Send inquiry", loading = true) {
                    error("A loading action must not submit again.")
                }
            }
        }
        compose.onNodeWithText("Send inquiry").assertIsDisplayed().assertIsNotEnabled()
    }

    @Test
    fun filterChipExposesSelectionAndTouchTarget() {
        compose.setContent {
            AttaieV2Theme {
                Column {
                    FilterPill("Buy", selected = true) {}
                    FilterPill("Rent", selected = false) {}
                }
            }
        }
        compose.onNodeWithText("Buy").assertIsSelected().assertHasClickAction()
            .assertHeightIsAtLeast(48.dp).assertWidthIsAtLeast(48.dp)
        compose.onNodeWithText("Rent").assertIsNotSelected().assertHasClickAction()
    }

    @Test
    fun darkDariFieldShowsAndAnnouncesItsError() {
        val validation = "نشانی ایمیل را بررسی کنید."
        compose.setContent {
            AttaieV2Theme(darkTheme = true) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Surface {
                        MinimalField(
                            label = "ایمیل",
                            value = "bad",
                            onValueChange = {},
                            modifier = Modifier.padding(24.dp),
                            errorMessage = validation,
                            forceLtrText = true
                        )
                    }
                }
            }
        }
        compose.onNodeWithText(validation, useUnmergedTree = true).assertIsDisplayed()
        val field = compose.onNode(hasSetTextAction())
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.Error, validation))
        val pixels = field.captureToImage().toPixelMap()
        assertEquals(DarkColors.surface.toArgb(), pixels[pixels.width / 12, pixels.height / 3].toArgb())
    }

    @Test
    fun primaryActionIsFilledAndSecondaryActionUsesTheSurface() {
        compose.setContent {
            AttaieV2Theme(darkTheme = false) {
                Surface(color = MaterialTheme.colorScheme.surface) {
                    Column(
                        modifier = Modifier.width(280.dp).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        PrimaryActionButton(text = "Send inquiry") {}
                        SecondaryBlueButton(text = "Back") {}
                    }
                }
            }
        }
        val primary = compose.onNodeWithText("Send inquiry").assertHeightIsAtLeast(48.dp)
            .captureToImage().toPixelMap()
        val secondary = compose.onNodeWithText("Back").assertHeightIsAtLeast(48.dp)
            .captureToImage().toPixelMap()
        assertEquals(LightColors.primary.toArgb(), primary[primary.width / 10, primary.height / 2].toArgb())
        assertEquals(LightColors.surface.toArgb(), secondary[secondary.width / 10, secondary.height / 2].toArgb())
    }

    @Test
    fun loginPasswordVisibilityCanBeToggled() {
        val model = AttaieAppViewModel(UnconfiguredAttaieRepository())
        model.navigate(AttaieRoute.LOGIN, clearBackStack = true)
        compose.setContent { AttaiePropertiesV2App(model) }
        compose.onNodeWithContentDescription("Show password").assertIsDisplayed()
            .assertHeightIsAtLeast(48.dp).assertWidthIsAtLeast(48.dp).performClick()
        compose.onNodeWithContentDescription("Hide password").assertIsDisplayed()
        compose.runOnIdle { assertTrue(model.state.value.loginForm.passwordVisible) }
    }
}
