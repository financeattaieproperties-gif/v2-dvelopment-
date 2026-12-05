package com.attaieproperties.v2

import androidx.lifecycle.SavedStateHandle
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import java.io.IOException

@OptIn(ExperimentalCoroutinesApi::class)
class WebsiteCatalogViewModelTest {
    private val dispatcher = StandardTestDispatcher()
    @Before fun before() { Dispatchers.setMain(dispatcher) }
    @After fun after() { Dispatchers.resetMain() }

    @Test fun duplicateTapsOnlySubmitOnceAndBackWaitsForSubmission() = runTest(dispatcher) {
        val wait = CompletableDeferred<WebsiteInquiryReceipt>()
        val service = Fixture().apply { send = { wait.await() } }
        val vm = WebsiteCatalogViewModel(service, SavedStateHandle())
        runCurrent(); fill(vm); vm.send(); vm.send(); runCurrent()
        assertEquals(1, service.sent.size)
        assertTrue(vm.back()); assertTrue(vm.state.value.formOpen)
        wait.complete(WebsiteInquiryReceipt("INQ-1", "2026-12-01T00:00:00Z", "House")); runCurrent()
        assertEquals("INQ-1", vm.state.value.receipt)
        vm.send(); runCurrent(); assertEquals(1, service.sent.size)
    }

    @Test fun recreationAndChangedCatalogKeepOriginalRequestPayload() = runTest(dispatcher) {
        val saved = SavedStateHandle()
        val service = Fixture()
        val vm = WebsiteCatalogViewModel(service, saved)
        runCurrent(); fill(vm); vm.send(); runCurrent()
        val original = service.sent.single()
        service.title = "Changed by staff after first attempt"
        val restored = WebsiteCatalogViewModel(service, SavedStateHandle(saved.keys().associateWith { saved.get<Any?>(it) }))
        runCurrent(); restored.send(); runCurrent()
        assertEquals(original, service.sent.last())
    }

    @Test fun navigatingAwayAndBackRetainsUnconfirmedInquiryIdentity() = runTest(dispatcher) {
        val service = Fixture()
        val vm = WebsiteCatalogViewModel(service, SavedStateHandle())
        runCurrent(); fill(vm); vm.send(); runCurrent()
        val original = service.sent.single()
        vm.back(); vm.back(); vm.select("property:7"); vm.openForm(); vm.send(); runCurrent()
        assertEquals(2, service.sent.size)
        assertEquals(original, service.sent.last())
    }

    @Test fun anotherListingAndRecreationPreserveEveryFieldOfTheFirstInquiry() = runTest(dispatcher) {
        val saved = SavedStateHandle()
        val service = Fixture()
        val vm = WebsiteCatalogViewModel(service, saved)
        runCurrent()
        fill(vm)
        vm.send()
        vm.send()
        runCurrent()
        val original = service.sent.single()
        assertTrue(vm.state.value.sendError)
        vm.back()
        vm.back()
        vm.select("unit:7")
        vm.openForm()
        vm.edit("name", "Another Buyer")
        vm.edit("message", "Different apartment inquiry.")
        assertTrue(vm.state.value.requestId.isEmpty())
        vm.back()
        vm.back()
        service.title = "Changed house title"
        val restored = WebsiteCatalogViewModel(service, SavedStateHandle(saved.keys().associateWith { saved.get<Any?>(it) }))
        runCurrent()
        restored.select("property:7")
        restored.openForm()
        restored.edit("email", "changed@example.invalid")
        assertEquals(original.name, restored.state.value.name)
        assertEquals(original.email, restored.state.value.email)
        assertEquals(original.phone, restored.state.value.phone)
        assertEquals(original.message, restored.state.value.message)
        assertEquals(original.requestId, restored.state.value.requestId)
        assertTrue(restored.state.value.receipt.isEmpty())
        restored.send()
        restored.send()
        runCurrent()
        assertEquals(listOf(original, original), service.sent)
        assertTrue(restored.state.value.receipt.isEmpty())
    }

    @Test fun invalidFormAndLoadFailureDoNotCreateFalseSuccess() = runTest(dispatcher) {
        val service = Fixture()
        val vm = WebsiteCatalogViewModel(service, SavedStateHandle())
        runCurrent(); vm.select("property:7"); vm.openForm(); vm.send(); runCurrent()
        assertTrue(vm.state.value.invalid); assertTrue(service.sent.isEmpty()); assertEquals("", vm.state.value.receipt)
        service.failLoad = true; vm.reload(); runCurrent()
        assertTrue(vm.state.value.error); assertFalse(vm.state.value.loading)
        service.failLoad = false; vm.reload(); runCurrent()
        assertFalse(vm.state.value.error)
    }

    private fun fill(vm: WebsiteCatalogViewModel) {
        vm.select("property:7"); vm.openForm()
        vm.edit("name", "Synthetic Buyer"); vm.edit("email", "buyer@example.invalid")
        vm.edit("phone", "0700000000"); vm.edit("message", "Please contact me.")
    }

    private class Fixture : WebsiteCatalogService {
        var title = "House"
        var failLoad = false
        val sent = mutableListOf<WebsiteInquiryDraft>()
        var send: suspend (WebsiteInquiryDraft) -> WebsiteInquiryReceipt = { throw IOException("Fixture lost response") }
        override suspend fun catalog(): List<WebsiteListing> {
            if (failLoad) throw IOException("Fixture offline")
            val house = WebsiteListing("property:7", title, "Kabul", "Fixture house", "House", "available", "sale", "1000", "USD", "2", "1", "100", "1", emptyList(), "H7")
            return listOf(house, house.copy(key = "unit:7", title = "Fixture apartment", projectId = 2))
        }
        override suspend fun inquire(draft: WebsiteInquiryDraft): WebsiteInquiryReceipt { sent += draft; return send(draft) }
    }
}
