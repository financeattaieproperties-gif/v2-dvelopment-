package com.attaieproperties.v2

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class SessionSafetyTest {
    private val dispatcher = StandardTestDispatcher()

    @Before fun setUp() { Dispatchers.setMain(dispatcher) }
    @After fun tearDown() { Dispatchers.resetMain() }

    @Test fun logoutClearsPrivateStateBeforeRemoteSignOutCompletes() = runTest(dispatcher) {
        val revoke = CompletableDeferred<Result<Unit>>()
        val repository = FakeRepository().apply {
            signOutResult = { revoke.await() }
            ownerResult = { Result.success(listOf(listing(it))) }
        }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.updateLoginForm { it.copy(password = "synthetic-secret") }
        vm.updateRegisterForm { it.copy(fullName = "Synthetic person", password = "synthetic-secret") }
        vm.updateDraft { it.copy(title = "Private draft", attachedPhotoUris = listOf("private://photo")) }
        vm.updateAgencyApp { it.copy(businessName = "Private agency") }
        vm.logout()

        assertNull(vm.state.value.session)
        assertTrue(vm.state.value.ownerListings.isEmpty())
        assertTrue(vm.state.value.inquiries.isEmpty())
        assertTrue(vm.state.value.notifications.isEmpty())
        assertEquals(LoginFormState(), vm.state.value.loginForm)
        assertEquals(RegisterFormState(), vm.state.value.registerForm)
        assertEquals(ListingDraft(), vm.state.value.draft)
        assertEquals(AgencyApplication(), vm.state.value.agencyApp)
        assertEquals(AttaieRoute.WELCOME, vm.state.value.route)
        runCurrent()
        assertFalse(revoke.isCompleted)
        revoke.complete(Result.failure(IllegalStateException("Synthetic revoke failure")))
        runCurrent()
        assertNull(vm.state.value.session)
    }

    @Test fun delayedOwnerResponseCannotRestoreDataAfterLogout() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<List<PropertyListing>>>()
        val repository = FakeRepository().apply { ownerResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        assertTrue(vm.state.value.isOwnerDataLoading)
        vm.logout()
        response.complete(Result.success(listOf(listing("user-a"))))
        runCurrent()
        assertTrue(vm.state.value.ownerListings.isEmpty())
        assertTrue(vm.state.value.notifications.isEmpty())
        assertFalse(vm.state.value.isOwnerDataLoading)
        assertNull(vm.state.value.session)
        assertEquals(0, repository.inquiryCalls)
        assertEquals(0, repository.notificationCalls)
    }

    @Test fun ownerResultFailureIsReportedAndLoadingEnds() = runTest(dispatcher) {
        val repository = FakeRepository().apply {
            ownerResult = { Result.failure(IllegalStateException("Synthetic owner failure")) }
        }
        val vm = AttaieAppViewModel(repository, session())
        val messages = mutableListOf<String>()
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) {
            vm.snackbar.collect { messages += it }
        }
        runCurrent()
        assertTrue(messages.contains("Some account data could not be loaded."))
        assertFalse(vm.state.value.isOwnerDataLoading)
    }

    @Test fun delayedAuthenticationCannotRestoreSessionAfterLogout() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<AuthSession>>()
        val repository = FakeRepository().apply { loginResult = { response.await() } }
        val vm = AttaieAppViewModel(repository)
        login(vm)
        runCurrent()
        assertTrue(vm.state.value.isAuthLoading)
        vm.logout()
        response.complete(Result.success(session()))
        runCurrent()
        assertNull(vm.state.value.session)
        assertEquals(AttaieRoute.WELCOME, vm.state.value.route)
        assertFalse(vm.state.value.isAuthLoading)
        assertEquals(0, repository.ownerCalls)
    }

    @Test fun sameUserReloginRejectsOldGenerationOwnerResponse() = runTest(dispatcher) {
        val oldResponse = CompletableDeferred<Result<List<PropertyListing>>>()
        val repository = FakeRepository()
        repository.ownerResult = {
            if (repository.ownerCalls == 1) oldResponse.await() else Result.success(emptyList())
        }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.logout()
        login(vm)
        runCurrent()
        assertEquals("user-a", vm.state.value.session?.userId)
        assertEquals(2, repository.ownerCalls)
        oldResponse.complete(Result.success(listOf(listing("user-a"))))
        runCurrent()
        assertTrue(vm.state.value.ownerListings.isEmpty())
        assertEquals(AttaieRoute.HOME, vm.state.value.route)
    }

    @Test fun revocationClearsOnlyTheMatchingLoginAndDiscardsItsInFlightDraft() = runTest(dispatcher) {
        val oldLogin = session()
        val currentLogin = oldLogin.copy(sessionToken = "synthetic-new-token")
        val pendingDraft = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply {
            loginResult = { Result.success(currentLogin) }
            ownerResult = { Result.success(listOf(listing(it))) }
            draftResult = { pendingDraft.await() }
        }
        val vm = AttaieAppViewModel(repository, oldLogin)
        runCurrent()
        vm.logout()
        login(vm)
        runCurrent()
        vm.updateDraft { it.copy(title = "Private listing draft") }
        vm.saveListingDraft()
        runCurrent()

        assertTrue(repository.invalidatedSessions.tryEmit(oldLogin.sessionToken))
        runCurrent()
        assertEquals(currentLogin, vm.state.value.session)
        assertTrue(vm.state.value.ownerListings.isNotEmpty())
        assertTrue(vm.state.value.isSubmittingListing)

        assertTrue(repository.invalidatedSessions.tryEmit(currentLogin.sessionToken))
        runCurrent()
        pendingDraft.complete(Result.success(listing(currentLogin.userId)))
        runCurrent()
        assertNull(vm.state.value.session)
        assertTrue(vm.state.value.ownerListings.isEmpty())
        assertEquals(ListingDraft(), vm.state.value.draft)
        assertFalse(vm.state.value.isSubmittingListing)
        assertEquals(AttaieRoute.LOGIN, vm.state.value.route)
    }

    @Test fun listingEditorAndSubmissionAcceptACompleteSingleLanguageDraft() = runTest(dispatcher) {
        val vm = AttaieAppViewModel(FakeRepository(), session())
        runCurrent()
        vm.startNewListing()
        vm.updateDraft {
            it.copy(
                title = "", description = "", city = "", district = "",
                otherTitle = "خانه", otherDescription = "خانه دارای باغچه",
                otherCity = "کابل", otherDistrict = "شهر نو",
                priceUsd = "18800.25", areaSqm = "177.5", photoIds = listOf("photo-fixture")
            )
        }
        vm.advanceDraftStep()
        assertEquals(2, vm.state.value.draft.step)
        vm.advanceDraftStep()
        assertEquals(3, vm.state.value.draft.step)
        val draft = vm.state.value.draft
        validateCompleteListing(draft)
        val inDari = draft.editIn(AppLang.DARI)
        assertEquals("خانه", inDari.title)
        assertEquals(draft, inDari.editIn(AppLang.ENGLISH))
        validateCompleteListing(inDari)
        assertTrue(runCatching { validateCompleteListing(draft.copy(otherDescription = "")) }.isFailure)
    }

    @Test fun priceRangesAndSortingUseDecimalsWithinTheirCurrencies() = runTest(dispatcher) {
        val vm = AttaieAppViewModel(FakeRepository())
        runCurrent()
        val base = listing("fixture")
        val usdLow = base.copy(id = "usd-low", priceUsd = 0, priceValue = "100.10")
        val usdHigh = base.copy(id = "usd-high", priceUsd = 0, priceValue = "100.18")
        val afnLow = base.copy(id = "afn-low", priceUsd = 0, priceValue = "7050.89", currency = "AFN")
        val afnHigh = base.copy(id = "afn-high", priceUsd = 0, priceValue = "7050.91", currency = "AFN")
        val state = AttaieAppState(publicListings = listOf(afnHigh, usdHigh, afnLow, usdLow))

        fun ids(current: AttaieAppState) = vm.filteredAndSortedPublicListings(current).map { it.id }
        assertEquals(listOf("usd-low", "usd-high", "afn-low", "afn-high"), ids(state.copy(sortOption = SortOption.PRICE_ASC)))
        assertEquals(listOf("usd-high", "usd-low", "afn-high", "afn-low"), ids(state.copy(sortOption = SortOption.PRICE_DESC)))
        assertEquals(listOf("afn-high"), ids(state.copy(appliedFilters = FilterState(minPrice = "7050.90", priceCurrency = "AFN"))))
        assertEquals(listOf("usd-low"), ids(state.copy(appliedFilters = FilterState(maxPrice = "100.15", priceCurrency = "USD"))))
    }

    @Test fun delayedDraftMutationCannotRestorePrivateRecordsAfterLogout() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply { draftResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.saveListingDraft()
        runCurrent()
        vm.logout()
        response.complete(Result.success(listing("user-a")))
        runCurrent()
        assertTrue(vm.state.value.ownerListings.isEmpty())
        assertEquals(ListingDraft(), vm.state.value.draft)
        assertFalse(vm.state.value.isSubmittingListing)
    }

    @Test fun uploadProgressAndCompletionCannotRestoreDocumentsAfterLogout() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<String>>()
        val repository = FakeRepository().apply { uploadResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.uploadAgencyDoc(true, "synthetic.pdf")
        runCurrent()
        vm.logout()
        repository.uploadProgress?.invoke(0.9f)
        response.complete(Result.success("synthetic-upload"))
        runCurrent()
        assertEquals(AgencyApplication(), vm.state.value.agencyApp)
    }

    @Test fun unverifiedLoginRoutesToVerificationAndCannotAccessOwnerOperations() = runTest(dispatcher) {
        val repository = FakeRepository().apply { loginResult = { Result.success(session(verified = false)) } }
        val vm = AttaieAppViewModel(repository)
        login(vm)
        runCurrent()
        assertFalse(vm.state.value.isAuthenticated)
        assertEquals(AttaieRoute.VERIFICATION, vm.state.value.route)
        vm.navigate(AttaieRoute.DASHBOARD)
        assertEquals(AttaieRoute.VERIFICATION, vm.state.value.route)
        vm.selectBottomTab(BottomTab.DASHBOARD)
        assertEquals(AttaieRoute.VERIFICATION, vm.state.value.route)
        vm.refreshOwnerWorkspace("user-a")
        vm.saveListingDraft()
        vm.submitListing()
        vm.uploadAgencyDoc(true, "synthetic.pdf")
        vm.refreshAgencyStatus()
        vm.sendBuyerInquiry("listing-a", "Synthetic person", "0700000000", "Synthetic message")
        vm.sendInquiryReply("inquiry-a", "Synthetic reply")
        runCurrent()
        assertEquals(0, repository.ownerCalls)
        assertEquals(0, repository.mutationCalls)
    }

    @Test fun verificationRejectsDifferentUserAndUnverifiedResults() = runTest(dispatcher) {
        for (invalid in listOf(session("user-b"), session(verified = false))) {
            val repository = FakeRepository().apply { verificationResult = { Result.success(invalid) } }
            val vm = AttaieAppViewModel(repository, session(verified = false))
            vm.navigate(AttaieRoute.VERIFICATION)
            vm.updateVerificationForm { it.copy(otpCode = "123456") }
            vm.submitVerification()
            runCurrent()
            assertEquals("user-a", vm.state.value.session?.userId)
            assertFalse(vm.state.value.isAuthenticated)
            assertFalse(vm.state.value.verificationForm.verified)
            assertNotNull(vm.state.value.verificationForm.error)
            assertEquals(AttaieRoute.VERIFICATION, vm.state.value.route)
            assertEquals(0, repository.ownerCalls)
        }
    }

    @Test fun delayedVerificationCannotRestoreSessionAfterLogout() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<AuthSession>>()
        val repository = FakeRepository().apply { verificationResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session(verified = false))
        vm.updateVerificationForm { it.copy(otpCode = "123456") }
        vm.submitVerification()
        runCurrent()
        vm.logout()
        response.complete(Result.success(session()))
        runCurrent()
        assertNull(vm.state.value.session)
        assertFalse(vm.state.value.verificationForm.verified)
        assertEquals(AttaieRoute.WELCOME, vm.state.value.route)
    }

    @Test fun unavailablePersistenceDoesNotAlterServerOwnedIdentityOrListingStatus() = runTest(dispatcher) {
        val repository = FakeRepository().apply { ownerResult = { Result.success(listOf(listing(it))) } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        val originalSession = vm.state.value.session
        val originalListings = vm.state.value.ownerListings
        vm.selectAccountType(AccountType.AGENCY)
        vm.updateProfile("Changed", "changed@example.invalid", "0700000001")
        vm.markOwnerListingStatus("listing-a", ListingStatus.SOLD)
        assertEquals(originalSession, vm.state.value.session)
        assertEquals(originalListings, vm.state.value.ownerListings)
    }

    @Test fun verifiedMatchingVerificationEnablesProtectedWorkspace() = runTest(dispatcher) {
        val repository = FakeRepository()
        val vm = AttaieAppViewModel(repository, session(verified = false))
        vm.updateVerificationForm { it.copy(otpCode = "123456") }
        vm.submitVerification()
        runCurrent()
        assertTrue(vm.state.value.isAuthenticated)
        assertTrue(vm.state.value.verificationForm.verified)
        assertEquals(AttaieRoute.ACCOUNT_TYPE, vm.state.value.route)
        assertEquals(1, repository.ownerCalls)
    }

    @Test fun delayedSaveDoesNotAttachOldIdToNewDraft() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply { draftResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.startNewListing()
        vm.updateDraft { it.copy(title = "Draft A") }
        vm.saveListingDraft()
        runCurrent()
        vm.startNewListing()
        vm.updateDraft { it.copy(title = "Draft B") }
        response.complete(Result.success(listing("user-a").copy(id = "saved-a")))
        runCurrent()
        assertEquals("Draft B", vm.state.value.draft.title)
        assertNull(vm.state.value.draft.editingListingId)
        assertEquals(AttaieRoute.ADD_EDIT_PROPERTY, vm.state.value.route)
        repository.draftResult = { Result.success(listing("user-a").copy(id = "saved-b")) }
        vm.saveListingDraft()
        runCurrent()
        assertEquals(2, repository.draftRequests.size)
        assertNull(repository.draftRequests.last().editingListingId)
        assertEquals("Draft B", repository.draftRequests.last().title)
    }

    @Test fun delayedSubmitPreservesNewDraftAndNavigation() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply { submissionResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.startNewListing()
        vm.updateDraft { it.copy(title = "Draft A") }
        vm.submitListing()
        runCurrent()
        vm.startNewListing()
        vm.updateDraft { it.copy(title = "Draft B") }
        val newDraft = vm.state.value.draft
        val newStack = vm.state.value.backStack
        response.complete(Result.success(listing("user-a").copy(id = "submitted-a")))
        runCurrent()
        assertEquals(newDraft, vm.state.value.draft)
        assertEquals(AttaieRoute.ADD_EDIT_PROPERTY, vm.state.value.route)
        assertEquals(newStack, vm.state.value.backStack)
        assertNull(vm.state.value.selectedReviewListingId)
        assertEquals("submitted-a", vm.state.value.ownerListings.single().id)
    }

    @Test fun delayedSaveRecognizesNewWorkflowEvenWithIdenticalDraftValues() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply { draftResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.startNewListing()
        vm.saveListingDraft()
        runCurrent()
        vm.startNewListing()
        response.complete(Result.success(listing("user-a")))
        runCurrent()
        assertEquals(ListingDraft(), vm.state.value.draft)
    }

    @Test fun delayedSubmitDoesNotNavigateAfterUserChangesDestination() = runTest(dispatcher) {
        val response = CompletableDeferred<Result<PropertyListing>>()
        val repository = FakeRepository().apply { submissionResult = { response.await() } }
        val vm = AttaieAppViewModel(repository, session())
        runCurrent()
        vm.startNewListing()
        vm.submitListing()
        runCurrent()
        vm.navigate(AttaieRoute.HOME)
        val currentStack = vm.state.value.backStack
        response.complete(Result.success(listing("user-a")))
        runCurrent()
        assertEquals(AttaieRoute.HOME, vm.state.value.route)
        assertEquals(currentStack, vm.state.value.backStack)
    }

    @Test fun editSaveAndSubmitRejectDifferentSameOwnerListingId() = runTest(dispatcher) {
        for (submit in listOf(false, true)) {
            val response = CompletableDeferred<Result<PropertyListing>>()
            val repository = FakeRepository().apply {
                ownerResult = { Result.success(listOf(listing(it))) }
                draftResult = { response.await() }
                submissionResult = { response.await() }
            }
            val vm = AttaieAppViewModel(repository, session())
            runCurrent()
            vm.startEditListing("listing-a")
            vm.updateDraft { it.copy(title = "Edited A") }
            val expectedDraft = vm.state.value.draft
            val expectedListings = vm.state.value.ownerListings
            if (submit) vm.submitListing() else vm.saveListingDraft()
            runCurrent()
            response.complete(Result.success(listing("user-a").copy(id = "wrong-same-owner-id")))
            runCurrent()
            assertEquals(expectedDraft, vm.state.value.draft)
            assertEquals(expectedListings, vm.state.value.ownerListings)
            assertEquals(AttaieRoute.ADD_EDIT_PROPERTY, vm.state.value.route)
            assertFalse(vm.state.value.isSubmittingListing)
        }
    }

    private fun login(vm: AttaieAppViewModel) {
        // Valid phone takes the pure Kotlin validation path, avoiding Android Patterns in local JVM tests.
        vm.updateLoginForm { it.copy(identifier = "0700000000", password = "synthetic-password") }
        vm.performLogin()
    }

    private fun session(userId: String = "user-a", verified: Boolean = true) =
        AuthSession(userId, "synthetic-token", "Synthetic person", "person@example.invalid",
            "0700000000", AccountType.INDIVIDUAL, verified)

    private fun listing(ownerId: String) = PropertyListing(
        id = "listing-a", ownerId = ownerId, titleEn = "Synthetic listing", titleDa = "Synthetic",
        districtEn = "Synthetic district", districtDa = "Synthetic", cityEn = "Synthetic city",
        cityDa = "Synthetic", dealType = DealType.BUY, priceUsd = 100, priceDisplay = "$100",
        categoryEn = "House", categoryDa = "Synthetic", beds = 1, baths = 1, areaSqm = 10,
        floorNumber = 1, floorInfoEn = "1", floorInfoDa = "1", mapXFraction = 0.5f,
        mapYFraction = 0.5f, status = ListingStatus.PUBLISHED, descriptionEn = "Synthetic",
        descriptionDa = "Synthetic", amenitiesEn = emptyList(), amenitiesDa = emptyList(),
        sellerLabelEn = "Synthetic", sellerLabelDa = "Synthetic"
    )

    private inner class FakeRepository : AttaieRepository by UnconfiguredAttaieRepository() {
        override val invalidatedSessions = MutableSharedFlow<String>(extraBufferCapacity = 1)
        var ownerCalls = 0
        var inquiryCalls = 0
        var notificationCalls = 0
        var mutationCalls = 0
        var ownerResult: suspend (String) -> Result<List<PropertyListing>> = { Result.success(emptyList()) }
        var loginResult: suspend () -> Result<AuthSession> = { Result.success(session()) }
        var verificationResult: suspend () -> Result<AuthSession> = { Result.success(session()) }
        var signOutResult: suspend () -> Result<Unit> = { Result.success(Unit) }
        var draftResult: suspend () -> Result<PropertyListing> = { Result.success(listing("user-a")) }
        var submissionResult: suspend () -> Result<PropertyListing> = { Result.success(listing("user-a")) }
        val draftRequests = mutableListOf<ListingDraft>()
        var uploadResult: suspend () -> Result<String> = { Result.success("synthetic-upload") }
        var uploadProgress: ((Float) -> Unit)? = null
        override suspend fun fetchPublicListings() = Result.success(emptyList<PropertyListing>())
        override suspend fun fetchOwnerListings(ownerId: String): Result<List<PropertyListing>> {
            ownerCalls++
            return ownerResult(ownerId)
        }
        override suspend fun fetchOwnerInquiries(ownerId: String): Result<List<PropertyInquiry>> {
            inquiryCalls++
            return Result.success(emptyList())
        }
        override suspend fun fetchNotifications(ownerId: String): Result<List<AppNotification>> {
            notificationCalls++
            return Result.success(emptyList())
        }
        override suspend fun signIn(identifier: String, password: String, rememberMe: Boolean) = loginResult()
        override suspend fun verifyAccount(userId: String, code: String, isOtp: Boolean) = verificationResult()
        override suspend fun signOut(sessionToken: String) = signOutResult()
        override suspend fun saveDraftListing(ownerId: String, draft: ListingDraft): Result<PropertyListing> {
            mutationCalls++
            draftRequests += draft
            return draftResult()
        }
        override suspend fun submitListingForReview(ownerId: String, draft: ListingDraft): Result<PropertyListing> {
            mutationCalls++
            return submissionResult()
        }
        override suspend fun uploadAgencyDocument(ownerId: String, fileName: String, onProgress: (Float) -> Unit): Result<String> {
            mutationCalls++
            uploadProgress = onProgress
            return uploadResult()
        }
        override suspend fun refreshAgencyStatus(ownerId: String): Result<AgencyApplication> {
            mutationCalls++
            return Result.success(AgencyApplication())
        }
        override suspend fun sendBuyerInquiry(propertyId: String, senderName: String, senderPhone: String, message: String): Result<Unit> {
            mutationCalls++
            return Result.success(Unit)
        }
        override suspend fun replyToInquiry(inquiryId: String, replyMessage: String): Result<Unit> {
            mutationCalls++
            return Result.success(Unit)
        }
    }
}
