package com.attaieproperties.v2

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

    @Test fun inlineCatalogHidesChromeOnDetailsAndInquiryThenRestoresResults() {
        val listing = WebsiteListing("property:7", "Fixture home", "Kabul", "Fixture description", "House",
            "available", "sale", "100000", "USD", "", "", "", "", emptyList(), "F7", null)
        val service = object : WebsiteCatalogService {
            override suspend fun catalog() = listOf(listing)
            override suspend fun inquire(draft: WebsiteInquiryDraft): WebsiteInquiryReceipt = error("No submission expected")
        }
        val projects = object : CompanyProjectService {
            override suspend fun projects() = emptyList<CompanyProject>()
            override suspend fun project(id: Int): CompanyProject = error("No project selected")
        }
        compose.setContent {
            val customer = androidx.compose.runtime.remember { AttaieAppViewModel(UnconfiguredAttaieRepository()) }
            val inventory = androidx.compose.runtime.remember { WebsiteCatalogViewModel(service, SavedStateHandle()) }
            val catalog = androidx.compose.runtime.remember { NativeCatalogViewModel(projects, SavedStateHandle()) }
            NativeCustomerApp(customer, inventory, catalog, R.drawable.attaie_logo)
        }
        compose.onNodeWithText("Explore Properties").performScrollTo().performClick()
        compose.onNodeWithText("Browse listings").performScrollTo().performClick()
        compose.onNodeWithTag("catalog-source").assertIsDisplayed()
        compose.onNode(hasScrollAction() and hasAnyDescendant(hasText("Filters"))).performScrollToNode(hasText("Fixture home"))
        compose.onNodeWithText("Fixture home").performClick()
        compose.onNodeWithTag("catalog-source").assertDoesNotExist()
        compose.onNodeWithText("Home").assertDoesNotExist()
        compose.onNodeWithText("Inquire with Attaie").performClick()
        compose.onNodeWithText("Your Name").performClick().performTextInput("Fixture")
        compose.waitUntil(10_000) {
            compose.runOnUiThread {
                androidx.core.view.ViewCompat.getRootWindowInsets(compose.activity.window.decorView)
                    ?.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime()) == true
            }
        }
        compose.onNodeWithText("Send Inquiry").assertIsDisplayed()
        androidx.test.espresso.Espresso.closeSoftKeyboard()
        compose.onNodeWithTag("catalog-source").assertDoesNotExist()
        compose.onNodeWithText("Home").assertDoesNotExist()
        compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }
        compose.onNodeWithText("Inquire with Attaie").assertExists()
        compose.runOnIdle { compose.activity.onBackPressedDispatcher.onBackPressed() }
        compose.onNodeWithText("Search listings").assertExists()
        compose.onNodeWithTag("catalog-source").assertIsDisplayed()
        compose.onNodeWithText("Home").performClick()
        compose.onNodeWithText("Browse listings").assertExists()
    }

    @Test fun invalidConfigurationShowsRetryBeforeCreatingContent() {
        var attempts = 0
        var created = false
        compose.setContent {
            NativeConfigurationGate(resolve = {
                attempts++
                parseNativeAppConfiguration(if (attempts == 1) "http://fixture.invalid/" else "https://fixture.invalid/",
                    "https://fixture.invalid/customer-api/v1")
            }) {
                androidx.compose.runtime.SideEffect { created = true }
                androidx.compose.material3.Text("Configured content")
            }
        }
        compose.onNodeWithText("Retry").assertIsDisplayed()
        compose.runOnIdle { assertFalse(created) }
        compose.onNodeWithText("Retry").performClick()
        compose.onNodeWithText("Configured content").assertIsDisplayed()
        compose.runOnIdle { assertTrue(created) }
    }
    @Test fun malformedReceiptFieldsNeverConfirmDelivery() {
        val draft = WebsiteInquiryDraft("unit:7", "Apartment", "Synthetic Buyer", "buyer@example.invalid", "0700000000", "Please contact me.")
        fun envelope(): JSONObject {
            val receipt = JSONObject().put("reference", "INQ-FIXTURE").put("submittedAt", "2026-12-02T00:00:00Z")
                .put("customerName", draft.name).put("propertyName", draft.propertyName)
            return JSONObject().put("id", 11).put("success", true).put("receipt", receipt)
        }
        fun confirmed(response: JSONObject): Boolean {
            val transport = CustomerTransport(OkHttpClient.Builder().addInterceptor { chain ->
                Response.Builder().request(chain.request()).protocol(Protocol.HTTP_1_1).code(200).message("Fixture")
                    .body(response.toString().toResponseBody()).build()
            }.build())
            val api = WebsiteCatalogApi("https://catalog.example.invalid/".toHttpUrl(), transport)
            return kotlinx.coroutines.runBlocking { runCatching { api.inquire(draft) }.isSuccess }
        }
        assertTrue(confirmed(envelope()))
        assertTrue(confirmed(envelope().put("id", Int.MAX_VALUE.toLong() + 1)))
        val invalid = mutableListOf<String>()
        for ((field, value) in listOf("success" to "true", "id" to 1.5, "id" to "11", "id" to 0, "id" to -1)) {
            if (confirmed(envelope().put(field, value))) invalid += "$field=$value"
        }
        for (field in listOf("reference", "submittedAt", "customerName", "propertyName")) {
            for (value in listOf(JSONObject.NULL, 123)) {
                val response = envelope()
                response.getJSONObject("receipt").put(field, value)
                if (confirmed(response)) invalid += "$field=$value"
            }
        }
        assertTrue("Malformed receipts accepted: $invalid", invalid.isEmpty())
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
                    else if (attempts == 2) """{"success":true,"id":11,"receipt":{"reference":"INQ-WRONG","submittedAt":"2026-12-01T00:00:00Z","customerName":"Different Buyer","propertyName":"Fictional Website Apartment"}}"""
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
        compose.onNodeWithText(tr(lang, "Inquire with Attaie", "ارسال درخواست به عطایی")).assertIsDisplayed().performClick()
        fun fill(en: String, da: String, value: String) = compose.onNodeWithText(tr(lang, en, da)).performScrollTo().performTextInput(value)
        compose.onNodeWithText(tr(lang, "Send Inquiry", "ارسال درخواست")).assertIsDisplayed().performClick()
        compose.onNodeWithText(tr(lang, "Enter your name, valid email, phone and a brief message.", "نام، ایمیل معتبر، شماره تماس و پیام کوتاه را وارد کنید.")).assertIsDisplayed()
        fill("Your Name", "نام شما", "Synthetic Buyer")
        fill("Email Address", "آدرس ایمیل", "buyer@example.invalid")
        fill("Phone Number", "شماره تماس", "0700000000")
        fill("Message", "پیام شما", "Please contact me about this apartment.")
        compose.onNodeWithText(tr(lang, "Send Inquiry", "ارسال درخواست")).assertIsDisplayed().performClick()
        compose.waitUntil(15_000) { vm.state.value.sendError }
        assertEquals("", vm.state.value.receipt)
        compose.onNodeWithText(tr(lang, "Retry Inquiry", "تلاش دوباره")).assertIsDisplayed().performClick()
        compose.waitUntil(15_000) { attempts == 2 && vm.state.value.sendError }
        compose.onNodeWithText("INQ-WRONG").assertDoesNotExist()
        assertEquals("", vm.state.value.receipt)
        compose.onNodeWithText(tr(lang, "Retry Inquiry", "تلاش دوباره")).assertIsDisplayed().performClick()
        compose.waitUntil(15_000) { vm.state.value.receipt.isNotEmpty() }
        compose.onNodeWithText(tr(lang, "Inquiry received by Attaie.", "درخواست شما به عطایی رسید.")).assertIsDisplayed()
        assertEquals(3, attempts)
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
