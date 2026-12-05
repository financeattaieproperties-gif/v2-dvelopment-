package com.attaieproperties.v2

import android.os.ParcelFileDescriptor
import androidx.activity.ComponentActivity
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.CompletableDeferred
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.ExternalResource
import org.junit.rules.RuleChain
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeAccountFlowTest {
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

    @Test fun guestBrowseDoesNotAuthenticate() {
        val repository = AccountFlowFixture()
        val model = show(repository)

        click("Explore Properties")

        assertNull(model.state.value.session)
        assertEquals(AttaieRoute.HOME, model.state.value.route)
        assertEquals(0, repository.signInCalls)
    }

    @Test fun invalidLoginFocusesFirstFieldAndShowsInlineError() {
        val repository = AccountFlowFixture()
        show(repository, route = AttaieRoute.LOGIN)

        click("Sign In")

        field("Email Address").assertIsFocused()
        compose.onNodeWithText("Enter a valid email address.").assertIsDisplayed()
        assertEquals(0, repository.signInCalls)
    }

    @Test fun invalidRegistrationFocusesFirstFieldAndShowsInlineError() {
        val repository = AccountFlowFixture()
        show(repository, route = AttaieRoute.CREATE_ACCOUNT)

        click("Create Account")

        field("Full Name").assertIsFocused()
        compose.onNodeWithText("Enter your full name.").assertIsDisplayed()
        assertEquals(0, repository.registrationCalls)
    }

    @Test fun dariLoginUsesPasswordVisibilityImeAndPendingState() {
        val completion = CompletableDeferred<AuthSession>()
        val repository = AccountFlowFixture(loginCompletion = completion)
        val model = show(repository, AppLang.DARI, AttaieRoute.LOGIN)
        compose.onNodeWithText("Google", substring = true).assertDoesNotExist()
        enter("آدرس ایمیل", repository.session.email)
        field("آدرس ایمیل").performImeAction()
        field("رمز عبور").assertIsFocused().performTextInput(FIXTURE_PASSWORD)

        field("رمز عبور").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Password))
        compose.onNodeWithContentDescription("نمایش رمز عبور").performClick()
        field("رمز عبور").assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.Password))
        compose.onNodeWithContentDescription("پنهان کردن رمز عبور").performClick()
        field("رمز عبور").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Password))
        field("رمز عبور").performImeAction()

        compose.waitUntil(5_000) { model.state.value.isAuthLoading }
        compose.onNode(hasText("ورود به حساب") and hasClickAction()).assertIsNotEnabled()
        assertEquals(1, repository.signInCalls)

        completion.complete(repository.session)
        awaitRoute(model, AttaieRoute.HOME)
        assertEquals(repository.session.userId, model.state.value.session?.userId)
        assertEquals("", model.state.value.loginForm.password)
    }

    @Test fun englishRegistrationEmailVerificationAndProfileGate() =
        exerciseRegistration(AppLang.ENGLISH)

    @Test fun dariRegistrationEmailVerificationAndProfileGate() =
        exerciseRegistration(AppLang.DARI)

    private fun exerciseRegistration(lang: AppLang) {
        val repository = AccountFlowFixture()
        val model = show(repository, lang, AttaieRoute.CREATE_ACCOUNT)
        fun label(en: String, da: String) = tr(lang, en, da)
        val verify = label("Verify & Continue", "تایید و ادامه")

        compose.onNodeWithText("Google", substring = true).assertDoesNotExist()
        enter(label("Full Name", "نام و تخلص"), repository.session.fullName)
        enter(label("Email Address", "آدرس ایمیل"), repository.session.email)
        enter(label("Phone Number", "شماره تماس"), repository.session.phone)
        enter(label("Password", "رمز عبور"), FIXTURE_PASSWORD)
        enter(label("Confirm Password", "تایید رمز عبور"), FIXTURE_PASSWORD)
        click(label("I accept the Terms of Service and Privacy Policy.", "با شرایط استفاده و حریم خصوصی موافقت می‌کنم."))
        click(label("Create Account", "ایجاد حساب"))
        awaitRoute(model, AttaieRoute.VERIFICATION)

        assertFalse(model.state.value.session!!.isVerified)
        assertEquals("", model.state.value.registerForm.password)
        compose.runOnIdle { model.navigate(AttaieRoute.DASHBOARD) }
        awaitRoute(model, AttaieRoute.VERIFICATION)
        compose.onNodeWithText(label("Verify Email Address", "تایید آدرس ایمیل")).assertIsDisplayed()
        compose.onNodeWithText(label("Phone OTP", "کود موبایل")).assertDoesNotExist()
        compose.onNodeWithText(label("6-Digit Code", "کود ۶ رقمی")).assertDoesNotExist()
        compose.onNodeWithText("Google", substring = true).assertDoesNotExist()
        assertEquals(1, repository.registrationCalls)

        click(label("Resend Verification", "ارسال دوباره ایمیل تایید"))
        compose.waitUntil(5_000) { repository.resendCalls == 1 }
        assertFalse(model.state.value.session!!.isVerified)

        click(verify)
        compose.onNodeWithText(label(
            "Open the link in your email, then try again.",
            "لینک تایید را در ایمیل خود باز کنید و دوباره کوشش کنید."
        )).assertIsDisplayed()
        assertFalse(model.state.value.session!!.isVerified)
        assertEquals(AttaieRoute.VERIFICATION, model.state.value.route)

        repository.returnWrongUid = true
        click(verify)
        compose.onNodeWithText(label(
            "Verification response was not valid for this account.",
            "پاسخ تایید برای این حساب معتبر نبود."
        )).assertIsDisplayed()
        assertEquals(repository.session.userId, model.state.value.session!!.userId)
        assertFalse(model.state.value.session!!.isVerified)
        assertEquals(AttaieRoute.VERIFICATION, model.state.value.route)

        repository.returnWrongUid = false
        repository.emailLinkOpened = true
        click(verify)
        awaitRoute(model, AttaieRoute.ACCOUNT_TYPE)
        assertTrue(model.state.value.session!!.isVerified)
        assertFalse(model.state.value.session!!.hasProfile)
        compose.runOnIdle { model.navigate(AttaieRoute.DASHBOARD) }
        awaitRoute(model, AttaieRoute.ACCOUNT_TYPE)
        click(label("Continue", "ادامه"))
        awaitRoute(model, AttaieRoute.HOME)
        assertTrue(model.state.value.session!!.hasProfile)
        assertEquals(1, repository.setupCalls)
    }

    @Test fun resendFailureLeavesVerificationActionAvailableForRetry() {
        val repository = AccountFlowFixture(resendFails = true)
        val model = show(repository)
        compose.runOnIdle {
            model.navigate(AttaieRoute.LOGIN)
            model.updateLoginForm { it.copy(identifier = repository.session.email, password = FIXTURE_PASSWORD) }
            repository.loginUnverified = true
            model.performLogin()
        }
        awaitRoute(model, AttaieRoute.VERIFICATION)

        click("Resend Verification")
        compose.onNodeWithText("Email could not be sent. Try again.").assertIsDisplayed()
        compose.onNodeWithText("Resend Verification").assertIsEnabled()
        click("Resend Verification")
        compose.waitUntil(5_000) { repository.resendCalls == 2 }
        assertFalse(model.state.value.session!!.isVerified)
    }

    @Test fun resetFailureKeepsEnteredEmailAndCanRetry() {
        val repository = AccountFlowFixture()
        val model = show(repository, route = AttaieRoute.LOGIN)
        enter("Email Address", repository.session.email)
        click("Forgot password?")
        compose.onNodeWithText("Reset email could not be sent. Try again.").assertIsDisplayed()
        assertEquals(repository.session.email, model.state.value.loginForm.identifier)
        click("Forgot password?")
        compose.waitUntil(5_000) { repository.resetCalls == 2 }
        assertNull(model.state.value.session)
    }

    private fun show(
        repository: AccountFlowFixture,
        language: AppLang = AppLang.ENGLISH,
        route: AttaieRoute = AttaieRoute.WELCOME
    ): AttaieAppViewModel {
        val model = compose.runOnUiThread {
            AttaieAppViewModel(repository).apply {
                if (language.isRtl) toggleLanguage()
                navigate(route, clearBackStack = true)
            }
        }
        compose.setContent { AttaiePropertiesV2App(model, R.drawable.attaie_logo) }
        return model
    }

    private fun click(label: String) =
        compose.onNode(hasText(label) and hasClickAction()).performScrollTo().performClick()

    private fun enter(label: String, text: String) =
        field(label).performScrollTo().performTextInput(text)

    private fun field(label: String) = compose.onNode(hasSetTextAction() and hasText(label))

    private fun awaitRoute(model: AttaieAppViewModel, route: AttaieRoute) {
        compose.waitUntil(5_000) { model.state.value.route == route && !model.state.value.isAuthLoading }
        compose.waitForIdle()
    }
}

private const val FIXTURE_PASSWORD = "Fixture-only-password-01"

private class AccountFlowFixture(
    private val loginCompletion: CompletableDeferred<AuthSession>? = null,
    private val resendFails: Boolean = false
) : AttaieRepository by UnconfiguredAttaieRepository() {
    override val usesEmailVerification = true
    val session = AuthSession(
        userId = "fixture-account",
        sessionToken = "fixture-session",
        fullName = "Sample Customer",
        email = "customer@example.test",
        phone = "+93700000000",
        accountType = AccountType.INDIVIDUAL,
        isVerified = true
    )
    private val unverified = session.copy(isVerified = false, hasProfile = false)
    @Volatile var emailLinkOpened = false
    @Volatile var returnWrongUid = false
    @Volatile var loginUnverified = false
    @Volatile var signInCalls = 0
        private set
    @Volatile var registrationCalls = 0
        private set
    @Volatile var resendCalls = 0
        private set
    @Volatile var setupCalls = 0
        private set
    @Volatile var resetCalls = 0
        private set

    override suspend fun fetchPublicListings() = Result.success(emptyList<PropertyListing>())
    override suspend fun fetchOwnerListings(ownerId: String) = Result.success(emptyList<PropertyListing>())
    override suspend fun fetchOwnerInquiries(ownerId: String) = Result.success(emptyList<PropertyInquiry>())
    override suspend fun fetchNotifications(ownerId: String) = Result.success(emptyList<AppNotification>())
    override suspend fun updatePreferences(ownerId: String, language: AppLang?, notificationsEnabled: Boolean?) =
        Result.success(CustomerPreferences(language ?: AppLang.ENGLISH, notificationsEnabled ?: true))

    override suspend fun signIn(identifier: String, password: String, rememberMe: Boolean): Result<AuthSession> {
        assertEquals(session.email, identifier)
        assertEquals(FIXTURE_PASSWORD, password)
        signInCalls++
        return Result.success(loginCompletion?.await() ?: if (loginUnverified) unverified else session)
    }

    override suspend fun createAccount(form: RegisterFormState): Result<AuthSession> {
        assertEquals(session.email, form.email)
        assertEquals(FIXTURE_PASSWORD, form.password)
        assertTrue(form.agreedToTerms)
        registrationCalls++
        return Result.success(unverified)
    }

    override suspend fun verifyAccount(userId: String, code: String, isOtp: Boolean): Result<AuthSession> {
        assertEquals(session.userId, userId)
        assertFalse(isOtp)
        assertEquals("", code)
        return Result.success(
            if (returnWrongUid) unverified.copy(userId = "different-fixture-account", isVerified = true)
            else unverified.copy(isVerified = emailLinkOpened)
        )
    }

    override suspend fun resendVerification(userId: String, isOtp: Boolean): Result<Unit> {
        assertEquals(session.userId, userId)
        assertFalse(isOtp)
        resendCalls++
        return if (resendFails) Result.failure(IllegalStateException("Email could not be sent. Try again."))
        else Result.success(Unit)
    }

    override suspend fun requestPasswordReset(identifier: String): Result<Unit> {
        assertEquals(session.email, identifier)
        resetCalls++
        return Result.failure(IllegalStateException("Reset email could not be sent. Try again."))
    }

    override suspend fun selectAccountType(ownerId: String, fullName: String, phone: String, type: AccountType): Result<AuthSession> {
        assertEquals(session.userId, ownerId)
        assertEquals(session.fullName, fullName)
        assertEquals(session.phone, phone)
        assertEquals(AccountType.INDIVIDUAL, type)
        setupCalls++
        return Result.success(session)
    }
}
