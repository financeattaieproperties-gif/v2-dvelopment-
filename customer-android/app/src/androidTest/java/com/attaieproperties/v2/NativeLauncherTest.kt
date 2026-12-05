package com.attaieproperties.v2

import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeLauncherTest {
    @get:Rule val compose = createAndroidComposeRule<MainActivity>()

    @Test fun launchRendersNativeRoot() {
        compose.onNodeWithTag("native-root").assertIsDisplayed()
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val filter = IntentFilter(Intent.ACTION_VIEW).apply {
            addDataScheme("http")
            addDataScheme("https")
            addCategory(Intent.CATEGORY_BROWSABLE)
        }
        val views = instrumentation.addMonitor(filter, null, true)
        try {
            assertTrue(ComponentActivity::class.java.isAssignableFrom(MainActivity::class.java))
            compose.runOnIdle { assertFalse(hasWebView(compose.activity.window.decorView)) }
            compose.onNodeWithText("Sign In").performScrollTo().performClick()
            compose.onNodeWithText("Password").assertExists()
            back()
            compose.onNodeWithText("Explore Properties").performScrollTo().performClick()
            compose.onNodeWithTag("catalog-source").assertIsDisplayed()
            compose.onNodeWithText("Browse listings").performScrollTo().performClick()
            compose.onNodeWithText("Search listings").assertExists()
            compose.runOnIdle { assertFalse(hasWebView(compose.activity.window.decorView)) }
            assertEquals("Native navigation handed off a URL", 0, views.hits)

            // Confirm the same blocking monitor intercepts both browser and Custom Tabs launches.
            val controls = listOf(
                CustomTabsIntent.Builder().build().intent.apply {
                    data = Uri.parse("https://launcher-control.invalid/catalog")
                    addCategory(Intent.CATEGORY_BROWSABLE)
                },
                Intent(Intent.ACTION_VIEW, Uri.parse("http://launcher-control.invalid/account"))
            )
            controls.forEachIndexed { index, intent ->
                // Fail before dispatch if the monitor cannot block this test-only URL.
                assertTrue("Monitor must match ${intent.data}", filter.match(
                    compose.activity.contentResolver, intent, false, "NativeLauncherTest"
                ) >= 0)
                compose.runOnIdle { compose.activity.startActivity(intent) }
                assertEquals("Monitor must block ${intent.data}", index + 1, views.hits)
            }
        } finally {
            instrumentation.removeMonitor(views)
        }
    }

    @Test fun companyBookmarksSurviveSourceSwitchAndHomeResetsResults() {
        compose.onNodeWithText("Explore Properties").performScrollTo().performClick()
        for (tab in BottomTab.entries) compose.onNodeWithText(tab.en).assertExists()
        compose.onNodeWithText("Browse listings").performScrollTo().performClick()
        compose.onNodeWithText("Search listings").assertExists()
        compose.onNodeWithText("Community listings").performClick()
        compose.onNodeWithText("Explore Afghanistan Real Estate").assertExists()
        compose.onNodeWithText("Browse listings").assertDoesNotExist()
        compose.onNodeWithText("Attaie catalog").performClick()
        compose.onNodeWithText("Search listings").assertExists()
        compose.onNodeWithText("Home").performClick()
        compose.onNodeWithText("Browse listings").assertExists()
        compose.onNodeWithText("Search").performClick()
        compose.onNodeWithText("Search listings").performTextInput("Fixture district")
        androidx.test.espresso.Espresso.closeSoftKeyboard()
        compose.onNodeWithText("Home").performClick()
        compose.onNodeWithText("Browse listings").assertExists()
    }

    @Test fun guestBackFromAccountTabsReturnsHome() {
        compose.onNodeWithText("Explore Properties").performScrollTo().performClick()
        for ((tab, heading) in mapOf("Saved" to "Saved Properties", "Dashboard" to "Welcome Back",
            "Profile" to "Sign In / Create Account")) {
            compose.onNodeWithText(tab).performClick()
            compose.onNodeWithText(heading).assertExists()
            compose.onNodeWithTag("catalog-source").assertDoesNotExist()
            back()
            compose.onNodeWithText("Browse listings").assertExists()
        }
    }

    private fun back() = compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }

    private fun hasWebView(view: View): Boolean = view is WebView ||
        (view is ViewGroup && (0 until view.childCount).any { hasWebView(view.getChildAt(it)) })
}
