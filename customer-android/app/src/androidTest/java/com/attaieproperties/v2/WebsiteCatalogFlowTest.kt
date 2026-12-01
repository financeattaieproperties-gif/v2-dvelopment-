package com.attaieproperties.v2

import android.app.Activity
import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.SavedStateHandle
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Protocol
import okhttp3.Response
import okhttp3.ResponseBody.Companion.toResponseBody
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File

@RunWith(AndroidJUnit4::class)
class WebsiteCatalogFlowTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    @Test fun englishCatalogDetailsInquiryRetryAndBack() = flow(AppLang.ENGLISH)
    @Test fun dariCatalogDetailsInquiryRetryAndBack() = flow(AppLang.DARI)

    @Test fun exploreOpensExplicitCustomerActivityInsteadOfBrowser() {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val monitor = instrumentation.addMonitor(WebsiteCatalogActivity::class.java.name, Activity.RESULT_OK.let { android.app.Instrumentation.ActivityResult(it, null) }, true)
        try {
            val vm = AttaieAppViewModel(UnconfiguredAttaieRepository())
            compose.runOnIdle { vm.navigate(AttaieRoute.HOME, clearBackStack = true) }
            compose.setContent { AttaiePropertiesV2App(vm) }
            compose.onNodeWithText("Browse Attaie website listings").performScrollTo().performClick()
            compose.runOnIdle { assertEquals(1, monitor.hits) }
            assertEquals(AttaieRoute.HOME, vm.state.value.route)
        } finally { instrumentation.removeMonitor(monitor) }
    }

    private fun flow(lang: AppLang) {
        val received = mutableMapOf<String, JSONObject>()
        var attempts = 0
        val transport = CustomerTransport(OkHttpClient.Builder().addInterceptor { chain ->
            val request = chain.request()
            var code = 200
            val body = when (request.url.encodedPath) {
                "/api/get-properties.php" -> """[{"id":7,"title":"Fictional Website House","location":"Kabul","description":"Fictional house for native catalog tests.","price":125000,"currency":"USD","status":"available","listing_type":"sale"}]"""
                "/api/get-project-units.php" -> """{"items":[{"id":7,"project_id":2,"project_name":"Fictional Tower","unit_number":"A7","title":"Fictional Website Apartment","status":"available","price":null}],"page":1,"limit":100,"total":1,"has_more":false}"""
                "/api/submit-lead.php" -> {
                    val input = JSONObject(okio.Buffer().also { request.body!!.writeTo(it) }.readUtf8())
                    val uuid = input.getString("clientRequestId")
                    synchronized(received) {
                        val previous = received[uuid]
                        if (previous != null) assertEquals(previous.toString(), input.toString())
                        received[uuid] = input
                    }
                    attempts++
                    if (attempts == 1) { code = 503; """{"error":"Fixture lost response after save"}""" }
                    else """{"success":true,"id":11,"receipt":{"reference":"INQ-NATIVE-FIXTURE","submittedAt":"2026-12-01T00:00:00Z","customerName":"Synthetic Buyer","propertyName":"Fictional Website Apartment"}}"""
                }
                else -> error("Unexpected endpoint: " + request.url.encodedPath)
            }
            assertNull(request.header("Authorization"))
            Response.Builder().request(request).protocol(Protocol.HTTP_1_1).code(code).message("Fixture")
                .body(body.toResponseBody()).build()
        }.build())
        val vm = compose.runOnIdle { WebsiteCatalogViewModel(WebsiteCatalogApi("https://website.attaieproperties.com/".toHttpUrl(), transport), SavedStateHandle()) }
        var closed = false
        compose.setContent {
            AttaieV2Theme {
                CompositionLocalProvider(LocalLayoutDirection provides if (lang.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    WebsiteCatalogScreen(vm, lang) { closed = true }
                }
            }
        }
        compose.waitUntil(15_000) { !vm.state.value.loading }
        assertFalse(vm.state.value.error)
        compose.onNodeWithText(tr(lang, "Apartments", "آپارتمان‌ها")).performClick()
        compose.onNodeWithText(tr(lang, "Search website listings", "جستجوی ملکیت‌های وب‌سایت")).performTextInput("Fictional")
        compose.onAllNodesWithText("Fictional Website Apartment").onFirst().performScrollTo().performClick()
        compose.onNodeWithText(tr(lang, "Inquire with Attaie", "ارسال درخواست به عطایی")).performScrollTo().performClick()
        fun fill(en: String, da: String, value: String) = compose.onNodeWithText(tr(lang, en, da)).performScrollTo().performTextInput(value)
        compose.onNodeWithText(tr(lang, "Send Inquiry", "ارسال درخواست")).performScrollTo().performClick()
        compose.onNodeWithText(tr(lang, "Enter your name, valid email, phone and a brief message.", "نام، ایمیل معتبر، شماره تماس و پیام کوتاه را وارد کنید.")).performScrollTo().assertIsDisplayed()
        fill("Your Name", "نام شما", "Synthetic Buyer")
        fill("Email Address", "آدرس ایمیل", "buyer@example.invalid")
        fill("Phone Number", "شماره تماس", "0700000000")
        fill("Message", "پیام شما", "Please contact me about this apartment.")
        compose.onNodeWithText(tr(lang, "Send Inquiry", "ارسال درخواست")).performScrollTo().performClick()
        compose.waitUntil(15_000) { vm.state.value.sendError }
        assertEquals("", vm.state.value.receipt)
        compose.onNodeWithText(tr(lang, "Retry Inquiry", "تلاش دوباره")).performScrollTo().performClick()
        compose.waitUntil(15_000) { vm.state.value.receipt.isNotEmpty() }
        compose.onNodeWithText(tr(lang, "Inquiry received by Attaie.", "درخواست شما به عطایی رسید.")).assertIsDisplayed()
        assertEquals(2, attempts)
        synchronized(received) {
            assertEquals(1, received.size)
            assertEquals("unit-7", received.values.single().getString("propertyId"))
        }
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val folder = File(instrumentation.targetContext.cacheDir, "website-catalog-tests").apply { mkdirs() }
        instrumentation.uiAutomation.takeScreenshot()?.let { bitmap ->
            File(folder, "receipt-${if (lang.isRtl) "fa" else "en"}.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
        compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }
        assertFalse(vm.state.value.formOpen)
        compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }
        assertNull(vm.state.value.selected)
        compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }
        assertTrue(closed)
    }
}
