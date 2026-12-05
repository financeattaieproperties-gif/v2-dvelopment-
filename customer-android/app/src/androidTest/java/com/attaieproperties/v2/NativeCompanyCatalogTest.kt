package com.attaieproperties.v2

import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.Surface
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.SavedStateHandle
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import kotlinx.coroutines.CompletableDeferred
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeCompanyCatalogTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    private val unit = WebsiteListing("unit:7", "Apartment A7", "Kabul", "West-facing apartment.", "Project Apartment",
        "available", "sale", "", "", "2", "1", "92", "4", emptyList(), "Tower · A7", 2)
    private val house = unit.copy(key = "property:7", title = "House Seven", price = "125000", projectId = null)
    private val tower = CompanyProject(2, "Tower Gardens", "Kabul", "Residential project.", "In Progress",
        null, null, null, emptyList(), null)
    private val empty = tower.copy(id = 3, name = "Courtyard")
    private val projects = object : CompanyProjectService {
        override suspend fun projects() = listOf(tower, empty)
        override suspend fun project(id: Int) = projects().single { it.id == id }
    }
    private val confirmation = CompletableDeferred<WebsiteInquiryReceipt>()
    private var listed = listOf(unit, house)
    private val service = object : WebsiteCatalogService {
        override suspend fun catalog() = listed
        override suspend fun inquire(draft: WebsiteInquiryDraft): WebsiteInquiryReceipt {
            assertEquals(unit.key, draft.listingKey)
            assertEquals(unit.title, draft.propertyName)
            return confirmation.await()
        }
    }
    private lateinit var inventory: WebsiteCatalogViewModel
    private lateinit var catalog: NativeCatalogViewModel
    private var lang = AppLang.ENGLISH

    private fun launch(language: AppLang) {
        lang = language
        val customer = compose.runOnIdle {
            inventory = WebsiteCatalogViewModel(service, SavedStateHandle())
            catalog = NativeCatalogViewModel(projects, SavedStateHandle())
            AttaieAppViewModel(UnconfiguredAttaieRepository()).apply {
                if (language.isRtl) toggleLanguage()
            }
        }
        compose.setContent {
            AttaieV2Theme {
                CompositionLocalProvider(LocalLayoutDirection provides if (lang.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Surface {
                        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
                            CompanyCatalogContent(AttaieRoute.HOME, customer, inventory, catalog)
                        }
                    }
                }
            }
        }
    }

    @Test fun projectUnitInquiryShowsConfirmedReceipt() = projectFlow(AppLang.ENGLISH)
    @Test fun dariProjectUnitInquiryShowsConfirmedReceipt() = projectFlow(AppLang.DARI)

    private fun node(en: String, da: String) = compose.onNodeWithText(tr(lang, en, da))

    private fun projectFlow(language: AppLang) {
        launch(language)
        node("View projects", "مشاهده پروژه‌ها").assertIsDisplayed()
        capture("home")
        node("View projects", "مشاهده پروژه‌ها").performScrollTo().performClick()
        compose.onNodeWithText(tower.name).assertIsDisplayed()
        capture("projects")
        compose.onNodeWithText(tower.name).performClick()
        compose.onNodeWithText(tower.description).assertIsDisplayed()
        capture("project")
        node("View apartments", "مشاهده آپارتمان‌ها").assertIsDisplayed().performClick()
        compose.onNodeWithText(house.title).assertDoesNotExist()
        compose.onNodeWithText(unit.title).assertIsDisplayed()
        capture("apartments")
        compose.onNodeWithText(unit.title).performScrollTo().performClick()
        node("Price on request", "قیمت با تماس").assertIsDisplayed()
        node("No photos available", "عکسی موجود نیست").assertIsDisplayed()
        node("For sale · 2 beds · 1 bath · 92 m² · Floor 4", "فروشی · 2 اتاق خواب · 1 حمام · 92 متر مربع · منزل 4").assertIsDisplayed()
        capture("detail")
        node("Inquire with Attaie", "ارسال درخواست به عطایی").performClick()
        fun fill(en: String, da: String, value: String) = node(en, da).performScrollTo().performTextInput(value)
        fill("Your Name", "نام شما", "Synthetic Buyer")
        fill("Email Address", "آدرس ایمیل", "buyer@example.invalid")
        fill("Phone Number", "شماره تماس", "0700000000")
        fill("Message", "پیام شما", "Please contact me.")
        node("Send Inquiry", "ارسال درخواست").performClick()
        compose.onNodeWithText("INQ-NATIVE-FIXTURE").assertDoesNotExist()
        assertTrue(inventory.state.value.sending)
        confirmation.complete(WebsiteInquiryReceipt("INQ-NATIVE-FIXTURE", "2026-12-02T00:00:00Z", unit.title))
        compose.waitUntil(10_000) { inventory.state.value.receipt.isNotEmpty() }
        compose.onNodeWithText("INQ-NATIVE-FIXTURE").assertIsDisplayed()
        capture("receipt")
    }

    @Test fun emptyProjectAndUnavailableSelectionHaveDistinctStates() {
        launch(AppLang.DARI)
        node("View projects", "مشاهده پروژه‌ها").performScrollTo().performClick()
        compose.onNodeWithText(empty.name).performScrollTo().performClick()
        node("View apartments", "مشاهده آپارتمان‌ها").assertIsDisplayed().performClick()
        node("No apartments listed for this project.", "برای این پروژه آپارتمانی ثبت نشده است.").assertIsDisplayed()
        compose.runOnIdle { inventory.select("unit:999") }
        node("This listing is unavailable.", "این ملکیت در دسترس نیست.").assertIsDisplayed()
    }

    @Test fun filterValidationAndMissingCurrencyAreLocalized() {
        launch(AppLang.DARI)
        node("Browse listings", "مشاهده ملکیت‌ها").performScrollTo().performClick()
        node("125000 · Currency unknown", "125000 · واحد پول نامشخص").performScrollTo().assertIsDisplayed()
        node("Filters", "فیلترها").performScrollTo().performClick()
        node("Minimum price", "کمترین قیمت").performScrollTo().performTextInput("500")
        node("Apply filters", "اعمال فیلترها").assertIsDisplayed().performClick()
        node("Select USD or AFN for a price range.", "برای محدوده قیمت، دالر یا افغانی را انتخاب کنید.").assertIsDisplayed()
    }

    @Test fun gallerySwipesThroughReturnedImages() {
        // Local Android drawables exercise gallery paging without contacting any image host.
        listed = listOf(unit.copy(images = listOf("android.resource://android/drawable/ic_menu_gallery",
            "android.resource://android/drawable/ic_menu_camera")))
        launch(AppLang.ENGLISH)
        compose.runOnIdle { inventory.select(unit.key) }
        compose.onNodeWithText("1 / 2").assertIsDisplayed()
        compose.onNodeWithTag("company-gallery").performTouchInput { swipeLeft() }
        compose.onNodeWithText("2 / 2").assertIsDisplayed()
    }

    private fun capture(screen: String) {
        compose.waitForIdle()
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val dir = File(instrumentation.targetContext.getExternalFilesDir(null), "task-5").apply { mkdirs() }
        val bitmap = compose.onRoot().captureToImage().asAndroidBitmap()
        try {
            File(dir, "$screen-${if (lang.isRtl) "fa" else "en"}.png").outputStream().use {
                check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
            }
        } finally { bitmap.recycle() }
    }
}
