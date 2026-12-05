package com.attaieproperties.v2

import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.os.Build
import android.os.ParcelFileDescriptor
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.ExternalResource
import org.junit.rules.RuleChain
import org.junit.runner.RunWith
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class CustomerScreenCoverageTest {
    private val compose = createAndroidComposeRule<ComponentActivity>()
    private val awakeDisplay = object : ExternalResource() {
        override fun before() {
            val automation = InstrumentationRegistry.getInstrumentation().uiAutomation
            for (command in listOf("input keyevent KEYCODE_WAKEUP", "wm dismiss-keyguard")) {
                ParcelFileDescriptor.AutoCloseInputStream(automation.executeShellCommand(command)).use { it.readBytes() }
            }
        }
    }

    @get:Rule val rules: RuleChain = RuleChain.outerRule(awakeDisplay).around(compose)

    @Test fun capturesEveryEnglishScreen() = captureScreens(AppLang.ENGLISH)

    @Test fun capturesEveryDariScreen() = captureScreens(AppLang.DARI)

    @Test fun englishGuestNavigationSettlesAfterForwardAndBackMotion() =
        exerciseGuestNavigation(AppLang.ENGLISH)

    @Test fun dariGuestNavigationSettlesAfterForwardAndBackMotion() =
        exerciseGuestNavigation(AppLang.DARI)

    @Test fun loadingActionKeepsItsLabelAndDisablesSubmission() {
        compose.setContent {
            AttaieV2Theme {
                PrimaryActionButton(text = "Send inquiry", loading = true) {}
            }
        }
        compose.onNodeWithText("Send inquiry").assertIsDisplayed().assertIsNotEnabled()
    }

    @Test fun myPropertiesAddHasReadableDarkText() {
        showContrastFixture(AttaieRoute.MY_PROPERTIES)
        assertRenderedTextContrast("+ Add")
    }

    @Test fun myPropertiesWithdrawHasReadableDarkText() {
        val model = showContrastFixture(AttaieRoute.MY_PROPERTIES)
        compose.waitUntil(10_000) { model.state.value.ownerListings.isNotEmpty() }
        assertRenderedTextContrast("Withdraw Listing")
    }

    @Test fun profileLogoutHasReadableDarkText() {
        showContrastFixture(AttaieRoute.PROFILE)
        compose.onNode(hasScrollAction()).performScrollToNode(hasText("Log Out"))
        assertRenderedTextContrast("Log Out")
    }

    @Test fun welcomeTitleIsReadableInLightTheme() {
        showContrastFixture(AttaieRoute.WELCOME, darkTheme = false)
        assertRenderedTextContrast("Find your next property")
    }

    @Test fun welcomeTitleIsReadableInDarkTheme() {
        showContrastFixture(AttaieRoute.WELCOME)
        assertRenderedTextContrast("Find your next property")
    }

    private fun showContrastFixture(route: AttaieRoute, darkTheme: Boolean = true): AttaieAppViewModel {
        val repository = ScreenFixtures(AppLang.ENGLISH)
        val session = repository.session.takeUnless { route == AttaieRoute.WELCOME }
        val model = AttaieAppViewModel(repository, initialSession = session)
        model.navigate(route, clearBackStack = true)
        compose.setContent {
            val configuration = Configuration(LocalConfiguration.current).apply {
                val nightMode = if (darkTheme) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO
                uiMode = (uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or nightMode
            }
            CompositionLocalProvider(LocalConfiguration provides configuration) {
                AttaiePropertiesV2App(model, R.drawable.attaie_logo)
            }
        }
        return model
    }

    private fun assertRenderedTextContrast(label: String) {
        // Capture only the unmerged text bounds so a button icon cannot satisfy the text contrast check.
        val pixels = compose.onNodeWithText(label, useUnmergedTree = true)
            .assertIsDisplayed()
            .captureToImage()
            .toPixelMap()
        val counts = mutableMapOf<Color, Int>()
        for (y in 0 until pixels.height) {
            for (x in 0 until pixels.width) {
                val color = pixels[x, y]
                counts[color] = counts.getOrDefault(color, 0) + 1
            }
        }
        // The backdrop is the dominant color. Ignore isolated pixels when sampling the glyphs.
        val background = counts.maxBy { it.value }.key.luminance()
        val glyphLuminances = counts.filterValues { it >= 4 }.keys.map { it.luminance() }
        val lightest = maxOf(background, glyphLuminances.max())
        val darkest = minOf(background, glyphLuminances.min())
        val contrast = (lightest + 0.05f) / (darkest + 0.05f)
        assertTrue("$label rendered at ${contrast}:1", contrast >= 4.5f)
    }

    private fun exerciseGuestNavigation(language: AppLang) {
        val model = AttaieAppViewModel(ScreenFixtures(language))
        if (language.isRtl) model.toggleLanguage()
        compose.setContent { AttaiePropertiesV2App(model, R.drawable.attaie_logo) }
        compose.onNodeWithText(tr(language, "Sign In", "ورود")).performScrollTo().performClick()
        compose.waitForIdle()
        assertEquals(AttaieRoute.LOGIN, model.state.value.route)
        compose.onNodeWithText(tr(language, "Welcome Back", "خوش آمدید")).assertIsDisplayed()
        compose.onNodeWithText(tr(language, "Create Account", "ایجاد حساب")).performScrollTo().performClick()
        compose.waitForIdle()
        assertEquals(AttaieRoute.CREATE_ACCOUNT, model.state.value.route)
        compose.onNodeWithText(tr(language, "Email Address", "آدرس ایمیل")).assertIsDisplayed()
        compose.runOnUiThread { compose.activity.onBackPressedDispatcher.onBackPressed() }
        compose.waitForIdle()
        assertEquals(AttaieRoute.LOGIN, model.state.value.route)
        compose.onNodeWithText(tr(language, "Welcome Back", "خوش آمدید")).assertIsDisplayed()
        compose.runOnUiThread { compose.activity.onBackPressedDispatcher.onBackPressed() }
        compose.waitForIdle()
        assertEquals(AttaieRoute.WELCOME, model.state.value.route)
        compose.onNodeWithText(tr(language, "Find your next property", "ملکیت بعدی خود را پیدا کنید")).assertIsDisplayed()
    }

    private fun captureScreens(language: AppLang) {
        val activity = compose.activity
        compose.runOnUiThread {
            activity.enableEdgeToEdge()
            activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        compose.waitUntil(10_000) { compose.runOnUiThread { activity.hasWindowFocus() } }
        val repository = ScreenFixtures(language)
        val active = mutableStateOf<AttaieAppViewModel?>(null)
        val screens = listOf(
            Screen(AttaieRoute.WELCOME, "Find your next property", "ملکیت بعدی خود را پیدا کنید"),
            Screen(AttaieRoute.LOGIN, "Welcome Back", "خوش آمدید"),
            Screen(AttaieRoute.CREATE_ACCOUNT, "Email Address", "آدرس ایمیل"),
            Screen(AttaieRoute.VERIFICATION, "Verify Email Address", "تایید آدرس ایمیل"),
            Screen(AttaieRoute.ACCOUNT_TYPE, "Choose Account Type", "انتخاب نوع حساب"),
            Screen(AttaieRoute.HOME, "Explore Afghanistan Real Estate", "کشف ملکیت‌های برتر افغانستان"),
            Screen(AttaieRoute.SEARCH, "Search Properties", "جستجوی ملکیت"),
            Screen(AttaieRoute.SEARCH_RESULTS, "Search Results", "نتایج جستجو"),
            Screen(AttaieRoute.ADVANCED_FILTERS, "Advanced Filters", "فلترهای پیشرفته"),
            Screen(AttaieRoute.PROPERTY_DETAILS, repository.publicListing.titleEn, repository.publicListing.titleDa),
            Screen(AttaieRoute.SAVED, "Saved Properties", "ملکیت‌های ذخیره‌شده"),
            Screen(AttaieRoute.DASHBOARD, "Customer Dashboard", "داشبورد مشتری"),
            Screen(AttaieRoute.MY_PROPERTIES, "My Properties", "ملکیت‌های من"),
            Screen(AttaieRoute.ADD_EDIT_PROPERTY, "Add Property", "ثبت ملکیت"),
            Screen(AttaieRoute.LISTING_REVIEW_STATUS, "Listing Review Status", "وضعیت بررسی اعلان"),
            Screen(AttaieRoute.AGENCY_REGISTRATION, "Agency Registration", "ثبت رهنمای معاملات"),
            Screen(AttaieRoute.AGENCY_CONTACTS, "Agency Business Contacts", "معلومات تماس رهنمای معاملات"),
            Screen(AttaieRoute.AGENCY_DOCUMENTS, "Agency Document Upload", "آپلود اسناد رهنمای معاملات"),
            Screen(AttaieRoute.AGENCY_STATUS, "Agency Verification Status", "وضعیت تایید رهنمای معاملات"),
            Screen(AttaieRoute.AGENCY_CORRECTION, "Correction & Resubmission", "اصلاح و ارسال مجدد"),
            Screen(AttaieRoute.INQUIRIES, "Inquiries", "درخواست‌ها و پیام‌ها"),
            Screen(AttaieRoute.INQUIRY_DETAILS, "Inquiry Details", "جزئیات درخواست"),
            Screen(AttaieRoute.NOTIFICATIONS, "Notifications", "اعلان‌ها"),
            Screen(AttaieRoute.PROFILE, "Edit Profile", "ویرایش پروفایل")
        )
        assertEquals(AttaieRoute.entries.toList(), screens.map { it.route })
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val output = File(screenshotRoot(instrumentation.targetContext), if (language.isRtl) "fa" else "en")
        assertTrue(output.isDirectory || output.mkdirs())
        compose.setContent {
            active.value?.let { AttaiePropertiesV2App(it, R.drawable.attaie_logo) }
        }
        val models = compose.runOnIdle {
            val guest = AttaieAppViewModel(repository)
            val verification = AttaieAppViewModel(repository, repository.session.copy(isVerified = false, hasProfile = false))
            val accountType = AttaieAppViewModel(repository, repository.session.copy(hasProfile = false))
            val customer = AttaieAppViewModel(repository, repository.session)
            if (language == AppLang.DARI) {
                listOf(guest, verification, accountType).forEach(AttaieAppViewModel::toggleLanguage)
            }
            verification.updateVerificationForm { it.copy(isOtpMode = false, destinationLabel = repository.session.email) }
            listOf(guest, verification, accountType, customer)
        }
        compose.waitUntil(10_000) {
            models[3].state.value.run { ownerListings.isNotEmpty() && inquiries.isNotEmpty() && this.language == language }
        }
        screens.forEach { screen ->
            val vm = when (screen.route) {
                AttaieRoute.WELCOME, AttaieRoute.LOGIN, AttaieRoute.CREATE_ACCOUNT -> models[0]
                AttaieRoute.VERIFICATION -> models[1]
                AttaieRoute.ACCOUNT_TYPE -> models[2]
                else -> models[3]
            }
            compose.runOnIdle {
                active.value = vm
                when (screen.route) {
                    AttaieRoute.PROPERTY_DETAILS -> vm.openProperty(repository.publicListing.id)
                    AttaieRoute.ADD_EDIT_PROPERTY -> vm.startNewListing()
                    AttaieRoute.LISTING_REVIEW_STATUS -> vm.openListingReview(repository.ownerListing.id)
                    AttaieRoute.INQUIRY_DETAILS -> vm.openInquiry(repository.inquiry.id)
                    else -> vm.navigate(screen.route, clearBackStack = true)
                }
            }
            compose.waitForIdle()
            assertEquals(screen.route, vm.state.value.route)
            assertEquals(language, vm.state.value.language)
            compose.onNodeWithText(tr(language, screen.en, screen.da)).assertIsDisplayed()
            // Semantics can update before the route crossfade reaches the display.
            compose.mainClock.advanceTimeBy(350L)
            compose.waitForIdle()
            awaitPresentedFrame(activity)
            val name = "${screen.route.screenNumber}-${screen.route.name.lowercase()}.png"
            val bitmap = checkNotNull(instrumentation.uiAutomation.takeScreenshot()) { "Could not capture $name" }
            try {
                File(output, name).outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
            } finally {
                bitmap.recycle()
            }
        }
    }

    private fun screenshotRoot(targetContext: Context): File {
        val cached = File(targetContext.cacheDir, "test-screens")
        val arguments = InstrumentationRegistry.getArguments()
        val outputName = arguments.getString("screensOutput") ?: return cached
        val external = checkNotNull(targetContext.getExternalFilesDir(null))
        val safeName = Regex("[a-z0-9-]+")

        fun namedOutput(name: String): File {
            require(safeName.matches(name)) { "Screenshot output must be a directory name." }
            return File(external, name)
        }

        arguments.getString("exportCachedScreens")?.let { cachedName ->
            require(cachedName != outputName) { "Cached and current screenshots require separate directories." }
            val backup = namedOutput(cachedName)
            if (!backup.isDirectory) {
                check(cached.isDirectory && cached.copyRecursively(backup)) {
                    "Could not export cached fixture screenshots."
                }
            }
        }
        return namedOutput(outputName)
    }

    private fun awaitPresentedFrame(activity: ComponentActivity) {
        val presented = CountDownLatch(1)
        compose.runOnUiThread {
            val decor = activity.window.decorView
            val afterCommit = Runnable {
                decor.postOnAnimation { decor.postOnAnimation { presented.countDown() } }
            }
            if (Build.VERSION.SDK_INT >= 29 && decor.isHardwareAccelerated) {
                decor.viewTreeObserver.registerFrameCommitCallback(afterCommit)
                decor.invalidate()
            } else {
                decor.postOnAnimation(afterCommit)
            }
        }
        assertTrue("Timed out waiting for the screen to render", presented.await(10, TimeUnit.SECONDS))
    }

    private data class Screen(val route: AttaieRoute, val en: String, val da: String)
}

/** Fictional visual fixtures, available only to the instrumentation test APK. */
private class ScreenFixtures(private val language: AppLang) : AttaieRepository by UnconfiguredAttaieRepository() {
    override val usesEmailVerification = true
    val session = AuthSession("fixture-owner", "fixture-token", "Sample Customer", "customer@example.test", "", AccountType.AGENCY, true)
    val publicListing = PropertyListing(
        id = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", ownerId = "", titleEn = "Fictional Garden Apartment", titleDa = "اپارتمان نمونه باغ",
        districtEn = "Wazir Akbar Khan", districtDa = "وزیر اکبر خان", cityEn = "Kabul", cityDa = "کابل",
        dealType = DealType.BUY, priceUsd = 125_000, priceDisplay = "USD 125,000", categoryEn = "Apartment", categoryDa = "اپارتمان",
        beds = 3, baths = 2, areaSqm = 155, floorNumber = 2, floorInfoEn = "Floor 2", floorInfoDa = "منزل ۲",
        mapXFraction = 0.5f, mapYFraction = 0.5f, status = ListingStatus.PUBLISHED,
        descriptionEn = "Fictional property for screenshot verification.", descriptionDa = "ملکیت نمونه برای بررسی صفحه.",
        amenitiesEn = emptyList(), amenitiesDa = emptyList(), sellerLabelEn = "", sellerLabelDa = "", submittedDate = "2026-11-28"
    )
    val ownerListing = publicListing.copy(
        id = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", ownerId = session.userId, titleEn = "Fictional Listing Draft",
        titleDa = "پیش‌نویس اعلان نمونه", status = ListingStatus.CHANGES_REQUESTED, version = 3,
        rejectionNoteEn = "Update the listing photos.", rejectionNoteDa = "تصاویر اعلان را تازه کنید."
    )
    val inquiry = PropertyInquiry(
        id = "cccccccccccccccccccccccccccccccc", propertyId = ownerListing.id, ownerId = session.userId,
        customerLabelEn = "Sample Buyer", customerLabelDa = "خریدار نمونه", dateLabel = "2026-11-28",
        messageEn = "Could I schedule a viewing?", messageDa = "آیا می‌توانم ملکیت را ببینم؟", unread = false,
        statusEn = "Received", statusDa = "دریافت‌شده"
    )
    override suspend fun restoreSession() = Result.success<AuthSession?>(null)
    override suspend fun fetchPublicListings() = Result.success(listOf(publicListing))
    override suspend fun fetchPublicListing(id: String) = Result.success(publicListing)
    override suspend fun fetchOwnerListings(ownerId: String) = Result.success(listOf(ownerListing))
    override suspend fun fetchOwnerInquiries(ownerId: String) = Result.success(listOf(inquiry))
    override suspend fun fetchInquiry(ownerId: String, inquiryId: String) = Result.success(inquiry)
    override suspend fun fetchFavorites(ownerId: String) = Result.success(listOf(publicListing))
    override suspend fun fetchPreferences(ownerId: String) = Result.success(CustomerPreferences(language, true))
    override suspend fun refreshAgencyStatus(ownerId: String) = Result.success(
        AgencyApplication(
            id = "dddddddddddddddddddddddddddddddd", businessName = "Sample Estate Agency", businessAddress = "Sample street, Kabul",
            representativeName = "Sample Representative", businessDetails = "Fictional agency for screen verification.",
            status = AgencyStatus.CHANGES_REQUESTED, rejectionReasonEn = "Upload a clearer copy of the licence.",
            rejectionReasonDa = "کاپی واضح‌تر جواز را آپلود کنید.", version = 3
        )
    )
    override suspend fun fetchNotifications(ownerId: String) = Result.success(
        listOf(AppNotification("eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", "Listing review updated", "وضعیت اعلان تغییر کرد",
            "", "", "2026-11-28", true, AttaieRoute.LISTING_REVIEW_STATUS, ownerListing.id))
    )
}
