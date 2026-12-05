package com.attaieproperties.v2

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.math.BigDecimal

enum class CatalogSource { COMPANY, COMMUNITY }

internal enum class CompanyDestination { HOME, RESULTS, PROJECTS, PROJECT_DETAIL }

internal data class CompanyCatalogFilter(
    val query: String = "",
    val deal: DealType? = null,
    val category: String? = null,
    val minPrice: String = "",
    val maxPrice: String = "",
    val currency: String? = null,
    val projectId: Int? = null
) {
    internal fun validationError(): String? {
        if (projectId != null && projectId <= 0) return "Invalid project."
        if (currency != null && currency != "USD" && currency != "AFN") return "Select USD or AFN."
        if (minPrice.isBlank() && maxPrice.isBlank()) return null
        if (currency == null) return "Select USD or AFN for a price range."
        val min = minPrice.priceOrNull()
        val max = maxPrice.priceOrNull()
        if ((minPrice.isNotBlank() && min == null) || (maxPrice.isNotBlank() && max == null)) {
            return "Enter a valid non-negative price."
        }
        if (min != null && max != null && min > max) return "Minimum price exceeds maximum price."
        return null
    }
}

private fun String.priceOrNull(): BigDecimal? = trim().toBigDecimalOrNull()?.takeIf { it.signum() >= 0 }

internal fun filterCompanyListings(items: List<WebsiteListing>, filters: CompanyCatalogFilter): List<WebsiteListing> {
    if (filters.validationError() != null) return emptyList()
    val query = filters.query.trim()
    val min = filters.minPrice.priceOrNull()
    val max = filters.maxPrice.priceOrNull()
    val deal = when (filters.deal) {
        DealType.BUY -> "sale"
        DealType.RENT -> "rent"
        null -> null
    }
    return items.filter { listing ->
        val priceMatches = if (min == null && max == null) true else {
            val price = listing.price.priceOrNull()
            price != null && (min == null || price >= min) && (max == null || price <= max)
        }
        priceMatches &&
            (filters.currency == null || filters.currency.equals(listing.currency.trim(), ignoreCase = true)) &&
            (deal == null || deal.equals(listing.deal, ignoreCase = true)) &&
            (filters.category.isNullOrBlank() || filters.category.equals(listing.category, ignoreCase = true)) &&
            (filters.projectId == null || (listing.key.startsWith("unit:") && filters.projectId == listing.projectId)) &&
            (query.isEmpty() || listing.title.contains(query, ignoreCase = true) ||
                listing.location.contains(query, ignoreCase = true) || listing.reference.contains(query, ignoreCase = true))
    }
}

internal data class NativeCatalogState(
    val source: CatalogSource = CatalogSource.COMPANY,
    val destination: CompanyDestination = CompanyDestination.HOME,
    val selectedProjectId: Int? = null,
    val filters: CompanyCatalogFilter = CompanyCatalogFilter(),
    val projects: List<CompanyProject> = emptyList(),
    val selectedProject: CompanyProject? = null,
    val loading: Boolean = false,
    val error: String? = null
)

internal class NativeCatalogViewModel(
    private val service: CompanyProjectService,
    private val saved: SavedStateHandle
) : ViewModel() {
    private val mutable = MutableStateFlow(
        if (saved.get<Any?>("source") == CatalogSource.COMMUNITY.name) {
            NativeCatalogState(source = CatalogSource.COMMUNITY)
        } else restoreCompany()
    )
    val state = mutable.asStateFlow()
    private var load: Job? = null

    init { reloadProjectDestination() }

    fun selectSource(source: CatalogSource) {
        if (state.value.source == source) return
        saved["source"] = source.name
        navigate(if (source == CatalogSource.COMPANY) restoreCompany() else NativeCatalogState(source = source))
    }

    fun updateFilters(transform: (CompanyCatalogFilter) -> CompanyCatalogFilter) {
        val current = state.value
        if (current.source != CatalogSource.COMPANY) return
        val filters = transform(current.filters)
        val error = filters.validationError()
        if (error != null) {
            mutable.value = current.copy(error = error)
            return
        }
        navigate(current.copy(destination = CompanyDestination.RESULTS, filters = filters,
            selectedProjectId = current.selectedProjectId?.takeIf { it == filters.projectId }))
    }

    fun goHome() = open(CompanyDestination.HOME, filters = CompanyCatalogFilter())

    fun openProjects() = open(CompanyDestination.PROJECTS)

    fun openProject(id: Int) {
        if (id > 0) open(CompanyDestination.PROJECT_DETAIL, id)
    }

    fun showProjectUnits(id: Int) {
        if (id > 0) open(CompanyDestination.RESULTS, id, CompanyCatalogFilter(projectId = id))
    }

    fun retry() = reloadProjectDestination()

    fun back(): Boolean {
        val current = state.value
        if (current.source != CatalogSource.COMPANY) return false
        when (current.destination) {
            CompanyDestination.HOME -> return false
            CompanyDestination.PROJECTS -> open(CompanyDestination.HOME)
            CompanyDestination.PROJECT_DETAIL -> openProjects()
            CompanyDestination.RESULTS -> {
                val projectId = current.selectedProjectId
                if (projectId != null) openProject(projectId) else open(CompanyDestination.HOME)
            }
        }
        return true
    }

    private fun open(destination: CompanyDestination, id: Int? = null, filters: CompanyCatalogFilter = state.value.filters) {
        val current = state.value
        if (current.source == CatalogSource.COMPANY) {
            navigate(current.copy(destination = destination, selectedProjectId = id, filters = filters))
        }
    }

    private fun navigate(next: NativeCatalogState) {
        load?.cancel()
        if (next.source == CatalogSource.COMPANY) rememberCompany(next)
        mutable.value = next.copy(loading = false, error = null, selectedProject = null)
        reloadProjectDestination()
    }

    private fun reloadProjectDestination() {
        val current = state.value
        val detail = current.destination == CompanyDestination.PROJECT_DETAIL
        if (!detail && current.destination != CompanyDestination.PROJECTS) return
        load?.cancel()
        mutable.value = current.copy(loading = true, selectedProject = null, error = null)
        load = viewModelScope.launch {
            try {
                if (detail) {
                    val project = service.project(requireNotNull(current.selectedProjectId))
                    ensureActive()
                    mutable.value = state.value.copy(loading = false, selectedProject = project)
                } else {
                    val projects = service.projects()
                    ensureActive()
                    mutable.value = state.value.copy(loading = false, projects = projects)
                }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                ensureActive()
                mutable.value = state.value.copy(loading = false,
                    error = if (detail) "Project unavailable." else "Projects unavailable.")
            }
        }
    }

    // The community ViewModel owns its search and selections. Only company primitives live in this bookmark.
    private fun rememberCompany(current: NativeCatalogState) {
        saved["destination"] = current.destination.name
        saved["selectedProjectId"] = current.selectedProjectId
        val filters = current.filters
        saved["query"] = filters.query
        saved["deal"] = filters.deal?.name
        saved["category"] = filters.category
        saved["minPrice"] = filters.minPrice
        saved["maxPrice"] = filters.maxPrice
        saved["currency"] = filters.currency
        saved["projectId"] = filters.projectId
    }

    private fun restoreCompany(): NativeCatalogState {
        fun string(key: String) = saved.get<Any?>(key) as? String
        fun id(key: String) = (saved.get<Any?>(key) as? Int)?.takeIf { it > 0 }
        val filters = CompanyCatalogFilter(
            query = string("query").orEmpty(),
            deal = DealType.entries.find { it.name == string("deal") },
            category = string("category"),
            minPrice = string("minPrice").orEmpty(),
            maxPrice = string("maxPrice").orEmpty(),
            currency = string("currency")?.takeIf { it == "USD" || it == "AFN" },
            projectId = id("projectId")
        ).takeIf { it.validationError() == null } ?: CompanyCatalogFilter()
        val selected = id("selectedProjectId")
        val destination = CompanyDestination.entries.find { it.name == string("destination") }
            ?.takeUnless { it == CompanyDestination.PROJECT_DETAIL && selected == null }
            ?: CompanyDestination.HOME
        val selectedId = when (destination) {
            CompanyDestination.PROJECT_DETAIL -> selected
            CompanyDestination.RESULTS -> selected?.takeIf { it == filters.projectId }
            else -> null
        }
        return NativeCatalogState(destination = destination, selectedProjectId = selectedId, filters = filters)
    }
}
