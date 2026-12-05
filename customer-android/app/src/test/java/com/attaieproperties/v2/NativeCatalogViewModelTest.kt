package com.attaieproperties.v2

import androidx.lifecycle.SavedStateHandle
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlinx.coroutines.withContext
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import java.io.IOException

@OptIn(ExperimentalCoroutinesApi::class)
class NativeCatalogViewModelTest {
    private val dispatcher = StandardTestDispatcher()
    private val saved = SavedStateHandle()
    private val service = Projects()

    @Before fun before() { Dispatchers.setMain(dispatcher) }
    @After fun after() { Dispatchers.resetMain() }

    @Test fun defaultsToCompany() {
        val vm = NativeCatalogViewModel(service, saved)
        assertEquals(CatalogSource.COMPANY, vm.state.value.source)
        assertEquals(CompanyDestination.HOME, vm.state.value.destination)
        assertFalse(vm.back())
    }

    @Test fun switchingSourceHidesCompanyFiltersAndRestoresCompanyHistory() = runTest(dispatcher) {
        val vm = NativeCatalogViewModel(service, saved)
        vm.updateFilters { it.copy(query = "Kabul") }
        vm.openProjects()
        vm.openProject(7)
        runCurrent()
        vm.selectSource(CatalogSource.COMMUNITY)
        assertEquals(NativeCatalogState(source = CatalogSource.COMMUNITY), vm.state.value)
        assertFalse(vm.back())
        vm.updateFilters { it.copy(query = "Community query") }
        val restored = recreate()
        assertEquals(CatalogSource.COMMUNITY, restored.state.value.source)
        restored.selectSource(CatalogSource.COMPANY)
        runCurrent()
        assertEquals("Kabul", restored.state.value.filters.query)
        assertEquals(7, restored.state.value.selectedProject?.id)
        val sameNumber = listOf(listing("property:7"), listing("unit:7"))
        assertEquals(sameNumber, filterCompanyListings(sameNumber, restored.state.value.filters))
    }

    @Test fun detailIdentityAndBackSurviveRecreation() = runTest(dispatcher) {
        val vm = NativeCatalogViewModel(service, saved)
        vm.openProjects()
        runCurrent()
        assertEquals(listOf(service.record(7)), vm.state.value.projects)
        vm.openProject(7)
        runCurrent()
        val restored = recreate()
        assertEquals(7, restored.state.value.selectedProjectId)
        runCurrent()
        assertEquals(service.record(7), restored.state.value.selectedProject)
        assertTrue(restored.back())
        assertEquals(CompanyDestination.PROJECTS, restored.state.value.destination)
        assertNull(restored.state.value.selectedProject)
        assertTrue(restored.back())
        assertEquals(CompanyDestination.HOME, restored.state.value.destination)
        assertFalse(restored.back())
    }

    @Test fun projectUnitsStartWithOnlyThatProjectAndReturnToDetail() = runTest(dispatcher) {
        val vm = NativeCatalogViewModel(service, saved)
        vm.updateFilters { it.copy(query = "Old query", deal = DealType.RENT) }
        vm.openProject(7)
        runCurrent()
        vm.showProjectUnits(7)
        assertEquals(CompanyDestination.RESULTS, vm.state.value.destination)
        assertEquals(CompanyCatalogFilter(projectId = 7), vm.state.value.filters)
        val restored = recreate()
        assertTrue(restored.back())
        runCurrent()
        assertEquals(service.record(7), restored.state.value.selectedProject)
    }

    @Test fun delayedDetailCannotOverwriteNewerSelection() = runTest(dispatcher) {
        val old = CompletableDeferred<Unit>()
        service.detail = { id ->
            if (id == 1) withContext(NonCancellable) { old.await() }
            service.record(id)
        }
        val vm = NativeCatalogViewModel(service, saved)
        vm.openProject(1)
        runCurrent()
        vm.openProject(2)
        runCurrent()
        assertEquals(2, vm.state.value.selectedProject?.id)
        old.complete(Unit)
        runCurrent()
        assertEquals(2, vm.state.value.selectedProject?.id)
        assertNull(vm.state.value.error)
    }

    @Test fun deletedProjectClearsDetailAndRetryReloads() = runTest(dispatcher) {
        val vm = NativeCatalogViewModel(service, saved)
        vm.openProject(7)
        runCurrent()
        service.detail = { throw IOException("Fixture deleted") }
        vm.retry()
        runCurrent()
        assertNull(vm.state.value.selectedProject)
        assertFalse(vm.state.value.loading)
        assertFalse(vm.state.value.error.isNullOrBlank())
        service.detail = service::record
        vm.retry()
        runCurrent()
        assertEquals(7, vm.state.value.selectedProject?.id)
        assertNull(vm.state.value.error)
    }

    @Test fun malformedSavedPrimitivesFallBackToCompanyHome() = runTest(dispatcher) {
        val vm = NativeCatalogViewModel(service, saved)
        vm.updateFilters { it.copy(query = "search", minPrice = "1", currency = "USD") }
        vm.openProject(7)
        val malformed = SavedStateHandle(saved.keys().associateWith { true })
        val restored = NativeCatalogViewModel(service, malformed)
        assertEquals(NativeCatalogState(), restored.state.value)
        runCurrent()
    }

    @Test fun queryMatchesTitleLocationOrReferenceIgnoringCase() {
        val house = listing()
        for (query in listOf("villa", "  KABUL ", "ref-7")) {
            assertEquals(listOf(house), filterCompanyListings(listOf(house), CompanyCatalogFilter(query = query)))
        }
        assertTrue(filterCompanyListings(listOf(house), CompanyCatalogFilter(query = "elsewhere")).isEmpty())
    }

    @Test fun dealCategoryAndProjectFiltersIntersect() {
        val house = listing()
        val unit = listing("unit:7").copy(projectId = 12, category = "Project Apartment", deal = "rent")
        val other = unit.copy(key = "unit:8", projectId = 13)
        val rows = listOf(house, unit, other)
        assertEquals(listOf(house), filterCompanyListings(rows, CompanyCatalogFilter(deal = DealType.BUY)))
        assertEquals(listOf(unit), filterCompanyListings(rows,
            CompanyCatalogFilter(deal = DealType.RENT, category = "project apartment", projectId = 12)))
        assertTrue(filterCompanyListings(rows, CompanyCatalogFilter(category = "Office")).isEmpty())
    }

    @Test fun decimalRangeUsesInclusiveExactPricesInTheSelectedCurrency() {
        val lower = listing().copy(price = "9007199254740992.01")
        val upper = lower.copy(key = "property:8", price = "9007199254740992.02")
        val rows = listOf(lower, upper, lower.copy(price = "9007199254740992.009"),
            upper.copy(price = "9007199254740992.021"), lower.copy(price = ""), lower.copy(price = "unknown"),
            lower.copy(currency = ""), lower.copy(currency = "EUR"), lower.copy(currency = "AFN"))
        val range = CompanyCatalogFilter(minPrice = lower.price, maxPrice = upper.price, currency = "USD")
        assertEquals(listOf(lower, upper), filterCompanyListings(rows, range))
        val afn = listing().copy(price = "0", currency = "AFN")
        val afnRange = CompanyCatalogFilter(maxPrice = "0", currency = "AFN")
        assertEquals(listOf(afn), filterCompanyListings(listOf(afn, afn.copy(price = "")), afnRange))
    }

    @Test fun invalidRangesReportErrorAndLeaveAppliedFiltersIntact() {
        val vm = NativeCatalogViewModel(service, saved)
        val previous = CompanyCatalogFilter(query = "house")
        vm.updateFilters { previous }
        for (bad in listOf(previous.copy(minPrice = "0"), previous.copy(minPrice = "1", currency = "EUR"),
            previous.copy(minPrice = "bad", currency = "USD"), previous.copy(maxPrice = "-1", currency = "USD"),
            previous.copy(minPrice = "1.01", maxPrice = "1.00", currency = "AFN"))) {
            vm.updateFilters { bad }
            assertFalse(vm.state.value.error.isNullOrBlank())
            assertEquals(previous, vm.state.value.filters)
            assertTrue(filterCompanyListings(listOf(listing()), bad).isEmpty())
        }
        vm.updateFilters { it.copy(minPrice = "0", currency = "USD") }
        assertNull(vm.state.value.error)
        assertEquals("0", vm.state.value.filters.minPrice)
    }

    private fun recreate() = NativeCatalogViewModel(service,
        SavedStateHandle(saved.keys().associateWith { saved.get<Any?>(it) }))

    private fun listing(key: String = "property:7") = WebsiteListing(key, "Fixture Villa", "Kabul",
        "", "House", "available", "sale", "100", "USD", "", "", "", "", emptyList(), "REF-7")

    private class Projects : CompanyProjectService {
        fun record(id: Int) = CompanyProject(id, "Fixture $id", "", "", "Ready", null, null, null, emptyList(), null)
        var detail: suspend (Int) -> CompanyProject = { record(it) }
        override suspend fun projects() = listOf(record(7))
        override suspend fun project(id: Int) = detail(id)
    }
}
