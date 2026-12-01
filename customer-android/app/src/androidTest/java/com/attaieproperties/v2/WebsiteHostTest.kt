package com.attaieproperties.v2

import android.app.Activity
import android.app.Instrumentation
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.SystemClock
import android.webkit.CookieManager
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.action.ViewActions.click
import androidx.test.espresso.matcher.ViewMatchers.withId
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.WebViewFeature
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Synthetic website documents only. Initial activity launch can issue a read-only homepage GET.
 * External portal/file/document launches are blocked by instrumentation monitors.
 */
@RunWith(AndroidJUnit4::class)
class WebsiteHostTest {
    private val instrumentation get() = InstrumentationRegistry.getInstrumentation()
    private val policy get() = WebsiteNavigationPolicy(BuildConfig.WEBSITE_HOME_URL)

    @Suppress("DEPRECATION")
    @Test fun launcherCreatesOfficialWebsiteWithRestrictedWebSettings() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            waitUntil("Initial official website navigation") {
                var requestedUrl: String? = null
                scenario.onActivity { activity ->
                    requestedUrl = activity.findViewById<WebView>(R.id.website_content)?.url
                }
                requestedUrl?.let(policy::isTrusted) == true
            }
            scenario.onActivity { activity ->
                val view = activity.findViewById<WebView>(R.id.website_content)
                assertNotNull("Launcher must create the website instead of native marketplace welcome", view)
                assertNotNull(activity.findViewById<android.view.View>(R.id.website_error))
                assertTrue("Initial navigation must use the configured official origin", policy.isTrusted(view.url.orEmpty()))
                assertEquals("/", Uri.parse(view.url).path)
                assertTrue(view.settings.javaScriptEnabled)
                assertTrue(view.settings.domStorageEnabled)
                assertFalse(view.settings.allowFileAccess)
                assertFalse(view.settings.allowContentAccess)
                assertFalse(view.settings.allowFileAccessFromFileURLs)
                assertFalse(view.settings.allowUniversalAccessFromFileURLs)
                assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, view.settings.mixedContentMode)
                assertFalse(CookieManager.getInstance().acceptThirdPartyCookies(view))
            }
        }
    }

    @Test fun systemBackReturnsThroughPublicWebsiteHistory() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            loadFixture(scenario, """
                <main id="page">Company homepage fixture</main>
                <script>
                  document.body.dataset.page = 'home';
                  window.addEventListener('popstate', function() {
                    document.body.dataset.page = 'home';
                    document.getElementById('page').textContent = 'Company homepage fixture';
                  });
                </script>
            """.trimIndent())
            evaluate(scenario, """
                history.pushState({fixture:true}, '', '/about?fixture=website-host');
                document.body.dataset.page = 'about';
                document.getElementById('page').textContent = 'Company About fixture';
                true;
            """.trimIndent())
            waitUntil("WebView public history entry") {
                evaluate(scenario, "document.body.dataset.page === 'about' && location.pathname === '/about'") == "true"
            }
            scenario.onActivity { activity ->
                assertTrue(activity.findViewById<WebView>(R.id.website_content).canGoBack())
                activity.onBackPressedDispatcher.onBackPressed()
            }
            waitUntil("Back returns to the company fixture") {
                evaluate(scenario, "document.body.dataset.page === 'home' && location.pathname === '/'") == "true"
            }
            assertEquals(Lifecycle.State.RESUMED, scenario.state)
        }
    }

    @Test fun customerListingLinkOpensBrowserBackedPortalWithoutReplacingCompanyPage() {
        val monitor = blockIntent(IntentFilter(Intent.ACTION_VIEW).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
            addCategory(Intent.CATEGORY_DEFAULT)
            addDataScheme("https")
        })
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                loadFixture(scenario, """<a href="/customer/listings/new" id="portal">List your property fixture</a>""")
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("Customer portal browser intent") { monitor.hits == 1 }
                scenario.onActivity { activity ->
                    val current = activity.findViewById<WebView>(R.id.website_content).url.orEmpty()
                    assertEquals(WebsiteDestination.IN_APP, policy.destination(current))
                }
                assertEquals("Only one browser-backed portal launch", 1, monitor.hits)
            }
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }

    @Test fun fileChooserCancellationAllowsASecondAttemptWithoutSelectingAFile() {
        val monitor = blockIntent(IntentFilter().apply {
            addAction(Intent.ACTION_GET_CONTENT)
            addAction(Intent.ACTION_OPEN_DOCUMENT)
            addCategory(Intent.CATEGORY_OPENABLE)
            addCategory(Intent.CATEGORY_DEFAULT)
            addDataType("*/*")
        })
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                loadFixture(scenario, """
                    <input id="upload" type="file" accept="image/png" style="display:none">
                    <button onclick="document.getElementById('upload').click()">Choose fixture photo</button>
                """.trimIndent())
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("First cancelled chooser request") { monitor.hits == 1 }
                waitUntil("Cancelled chooser releases the pending request") {
                    evaluate(scenario, "document.getElementById('upload').files.length === 0") == "true"
                }
                instrumentation.waitForIdleSync()
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("Chooser can open again after cancellation") { monitor.hits == 2 }
                assertEquals("null selection must not manufacture a chosen file", "0",
                    evaluate(scenario, "document.getElementById('upload').files.length"))
            }
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }

    @Test fun trustedHtmlBlobReceiptRequestsDocumentPickerWithoutWritingARealFile() {
        val monitor = blockIntent(IntentFilter(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            addCategory(Intent.CATEGORY_DEFAULT)
            addDataType("text/html")
        })
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                var supported = false
                scenario.onActivity {
                    supported = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)
                }
                assumeTrue("Receipt download requires an updated WebView with origin-aware messaging", supported)
                loadFixture(scenario, """
                    <a id="receipt" download="fictional-receipt.html">Save fictional receipt</a>
                    <script>
                      const receipt = new Blob(
                        ['<!DOCTYPE html><html><body>Fictional Attaie test receipt</body></html>'],
                        {type:'text/html'}
                      );
                      document.getElementById('receipt').href = URL.createObjectURL(receipt);
                    </script>
                """.trimIndent())
                waitUntil("Synthetic receipt Blob is ready") {
                    evaluate(scenario, "document.getElementById('receipt').href.startsWith('blob:')") == "true"
                }
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("HTML receipt save-document request") { monitor.hits == 1 }
                assertEquals("Document UI is blocked and returns cancellation; no real URI is written", 1, monitor.hits)
            }
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }

    @Test fun spaWorkspaceNavigationDispatchesOnceAndReturnsToPublicContext() {
        val monitor = blockIntent(IntentFilter(Intent.ACTION_VIEW).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
            addCategory(Intent.CATEGORY_DEFAULT)
            addDataScheme("https")
        })
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                loadFixture(scenario, """
                    <button onclick="history.pushState({fixture:true}, '', '/workspace')">
                      Open fictional workspace
                    </button>
                """.trimIndent())
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("SPA workspace browser-backed dispatch") { monitor.hits >= 1 }
                waitUntil("SPA workspace returns to public website context") {
                    evaluate(scenario,
                        "location.pathname === '/' && document.body.dataset.fixture === 'website-host'"
                    ) == "true"
                }
                instrumentation.waitForIdleSync()
                assertEquals("A SPA route change must not open duplicate browser tabs", 1, monitor.hits)
                scenario.onActivity { activity ->
                    assertEquals(WebsiteDestination.IN_APP,
                        policy.destination(activity.findViewById<WebView>(R.id.website_content).url.orEmpty()))
                }
            }
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }

    @Test fun navigatingAwayFromUnfinishedBlobPreparationAllowsAFreshReceiptAttempt() {
        val monitor = blockIntent(IntentFilter(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            addCategory(Intent.CATEGORY_DEFAULT)
            addDataType("text/html")
        })
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                var supported = false
                scenario.onActivity {
                    supported = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)
                }
                assumeTrue("Receipt retry requires origin-aware WebMessage support", supported)
                loadFixture(scenario, """
                    <a id="interrupted" download="fictional-interrupted.html">Prepare fictional receipt</a>
                    <script>
                      window.fixtureReceiptFetchStarted = false;
                      const realFetch = window.fetch.bind(window);
                      window.fetch = function(url, options) {
                        if (String(url).startsWith('blob:')) {
                          window.fixtureReceiptFetchStarted = true;
                          return new Promise(function() {});
                        }
                        return realFetch(url, options);
                      };
                      document.getElementById('interrupted').href = URL.createObjectURL(
                        new Blob(['Fictional interrupted receipt'], {type:'text/html'})
                      );
                    </script>
                """.trimIndent())
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("The first Blob preparation really started") {
                    evaluate(scenario, "window.fixtureReceiptFetchStarted === true") == "true"
                }
                assertEquals("The unresolved preparation must not request a document", 0, monitor.hits)

                // A new public document destroys the old pending fetch realm. Its fresh fetch is native.
                loadFixture(scenario, """
                    <a id="retry" download="fictional-retry.html">Save fresh fictional receipt</a>
                    <script>
                      document.getElementById('retry').href = URL.createObjectURL(
                        new Blob(['<!DOCTYPE html><html><body>Fictional retry receipt</body></html>'],
                          {type:'text/html'})
                      );
                    </script>
                """.trimIndent())
                onView(withId(R.id.website_content)).perform(click())
                waitUntil("Fresh receipt can request its save picker after interrupted preparation") {
                    monitor.hits >= 1
                }
                assertEquals("The fresh receipt is cancelled by the monitor without an external write", 1, monitor.hits)
            }
        } finally {
            instrumentation.removeMonitor(monitor)
        }
    }

    private fun blockIntent(filter: IntentFilter): Instrumentation.ActivityMonitor =
        instrumentation.addMonitor(
            filter,
            Instrumentation.ActivityResult(Activity.RESULT_CANCELED, null),
            true
        )

    private fun loadFixture(scenario: ActivityScenario<MainActivity>, body: String) {
        scenario.onActivity { activity ->
            activity.findViewById<WebView>(R.id.website_content).apply {
                stopLoading()
                loadDataWithBaseURL(
                    policy.homeUrl,
                    """
                        <!DOCTYPE html><html><head>
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <style>
                          html,body { margin:0; width:100%; height:100%; }
                          button,a { position:fixed; inset:0; width:100%; height:100%;
                            display:flex; align-items:center; justify-content:center; font-size:24px; }
                        </style></head>
                        <body data-fixture="website-host">$body</body></html>
                    """.trimIndent(),
                    "text/html",
                    "UTF-8",
                    policy.homeUrl
                )
            }
        }
        waitUntil("Trusted synthetic website document") {
            evaluate(scenario,
                "document.readyState === 'complete' && document.body && document.body.dataset.fixture === 'website-host'"
            ) == "true"
        }
    }

    private fun evaluate(scenario: ActivityScenario<MainActivity>, script: String): String {
        val complete = CountDownLatch(1)
        var result: String? = null
        scenario.onActivity { activity ->
            activity.findViewById<WebView>(R.id.website_content).evaluateJavascript(script) {
                result = it
                complete.countDown()
            }
        }
        assertTrue("Timed out evaluating fixture JavaScript", complete.await(5, TimeUnit.SECONDS))
        return result.orEmpty()
    }

    private fun waitUntil(description: String, timeoutMs: Long = 10_000, predicate: () -> Boolean) {
        val deadline = SystemClock.uptimeMillis() + timeoutMs
        do {
            if (predicate()) return
            SystemClock.sleep(50)
        } while (SystemClock.uptimeMillis() < deadline)
        throw AssertionError("Timed out: $description")
    }
}
