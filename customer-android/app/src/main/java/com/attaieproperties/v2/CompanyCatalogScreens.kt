package com.attaieproperties.v2

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

/** The app shell owns system insets, tabs, the source selector and Back precedence. */
@Composable
internal fun CompanyCatalogContent(
    route: AttaieRoute,
    customer: AttaieAppViewModel,
    inventory: WebsiteCatalogViewModel,
    catalog: NativeCatalogViewModel
) {
    val account by customer.state.collectAsState()
    val listings by inventory.state.collectAsState()
    val company by catalog.state.collectAsState()
    val lang = account.language
    if (listings.selected != null) {
        val selected = listings.listings.find { it.key == listings.selected }
        when {
            listings.loading -> CompanyLoading()
            listings.error -> WebsiteMessage(lang, "Unable to load website listings.", "بارگذاری ملکیت‌های وب‌سایت ممکن نیست.", inventory::reload)
            selected == null -> WebsiteMessage(lang, "This listing is unavailable.", "این ملکیت در دسترس نیست.", inventory::reload)
            listings.formOpen -> CompanyInquiryForm(listings, selected, inventory, lang)
            else -> CompanyPropertyDetails(selected, lang, inventory::openForm)
        }
        return
    }
    when (company.destination) {
        CompanyDestination.PROJECTS, CompanyDestination.PROJECT_DETAIL -> when {
            company.loading -> CompanyLoading()
            company.error != null -> {
                if (company.destination == CompanyDestination.PROJECTS)
                    WebsiteMessage(lang, "Projects unavailable.", "پروژه‌ها در دسترس نیستند.", catalog::retry)
                else WebsiteMessage(lang, "Project unavailable.", "این پروژه در دسترس نیست.", catalog::retry)
            }
            company.destination == CompanyDestination.PROJECTS -> CompanyProjects(company.projects, lang, catalog::openProject)
            else -> company.selectedProject?.let { project ->
                CompanyProjectDetails(project, lang) { catalog.showProjectUnits(project.id) }
            }
        }
        else -> if (company.destination == CompanyDestination.RESULTS || route in listOf(AttaieRoute.SEARCH,
            AttaieRoute.SEARCH_RESULTS, AttaieRoute.ADVANCED_FILTERS)) {
            CompanyResults(company.filters, listings, catalog, inventory, lang, route == AttaieRoute.ADVANCED_FILTERS)
        } else {
            CompanyHome(listings, lang, catalog::openProjects, { catalog.updateFilters { CompanyCatalogFilter() } },
                inventory::select, inventory::reload)
        }
    }
}

@Composable
private fun CompanyLoading() {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
}

@Composable
private fun CompanyHome(
    listings: WebsiteCatalogState, lang: AppLang, projects: () -> Unit,
    browse: () -> Unit, select: (String) -> Unit, retry: () -> Unit
) {
    val featured = remember(listings.listings) {
        listings.listings.sortedByDescending { it.images.isNotEmpty() }.take(3)
    }
    val lead = featured.firstOrNull { it.images.isNotEmpty() }
    LazyColumn(contentPadding = PaddingValues(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { CompanyHeading(tr(lang, "Explore properties", "ملکیت‌ها را ببینید")) }
        if (!listings.loading && !listings.error && lead != null) item(key = lead.key) {
            CompanyListingCard(lead, lang) { select(lead.key) }
        }
        item { PrimaryActionButton(tr(lang, "Browse listings", "مشاهده ملکیت‌ها"), onClick = browse) }
        item { SecondaryBlueButton(tr(lang, "View projects", "مشاهده پروژه‌ها"), onClick = projects) }
        if (listings.loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
        else if (listings.error) item {
            WebsiteMessage(lang, "Unable to load website listings.", "بارگذاری ملکیت‌های وب‌سایت ممکن نیست.", retry)
        }
        else if (featured.isEmpty()) item { Text(tr(lang, "No company listings available.", "ملکیتی از شرکت در دسترس نیست.")) }
        else if (featured.any { it.key != lead?.key }) {
            item { Text(tr(lang, "Company listings", "ملکیت‌های شرکت"), style = MaterialTheme.typography.titleLarge) }
            items(featured.filter { it.key != lead?.key }, key = { it.key }) { CompanyListingCard(it, lang) { select(it.key) } }
        }
    }
}

@Composable
private fun CompanyProjects(projects: List<CompanyProject>, lang: AppLang, open: (Int) -> Unit) {
    LazyVerticalGrid(columns = GridCells.Adaptive(260.dp), contentPadding = PaddingValues(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        item(span = { GridItemSpan(maxLineSpan) }) { CompanyHeading(tr(lang, "Projects", "پروژه‌ها")) }
        if (projects.isEmpty()) item(span = { GridItemSpan(maxLineSpan) }) {
            Text(tr(lang, "No projects available.", "پروژه‌ای در دسترس نیست."))
        }
        items(projects, key = { it.id }) { project ->
            OutlinedCard(onClick = { open(project.id) }, modifier = Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large,
                colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                project.images.firstOrNull()?.let {
                    CompanyPhoto(it, project.name, lang, Modifier.fillMaxWidth().aspectRatio(1.85f))
                }
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (project.status != "Unknown") Text(projectStatus(project.status, lang),
                        style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(project.name, style = MaterialTheme.typography.titleLarge)
                    if (project.location.isNotBlank()) Text(project.location, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

private fun projectStatus(status: String, lang: AppLang) = when (status) {
    "Coming Soon" -> tr(lang, status, "به‌زودی")
    "In Progress" -> tr(lang, status, "در حال پیشرفت")
    "Sold Out" -> tr(lang, status, "فروخته‌شده")
    "Under Construction" -> tr(lang, status, "در حال ساخت")
    "Ready" -> tr(lang, status, "آماده")
    else -> tr(lang, "Status unknown", "وضعیت نامشخص")
}

@Composable
private fun CompanyProjectDetails(project: CompanyProject, lang: AppLang, apartments: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (project.images.isNotEmpty()) CompanyGallery(project.images, project.name, lang)
            if (project.status != "Unknown") Text(projectStatus(project.status, lang),
                style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
            CompanyHeading(project.name)
            if (project.location.isNotBlank()) Text(project.location, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (project.description.isNotBlank()) Text(project.description)
            project.deliveryDate?.let { Text(tr(lang, "Delivery · $it", "تاریخ تحویل · $it")) }
            project.totalUnits?.let { Text(tr(lang, "Total units · $it", "مجموع واحدها · $it")) }
            project.availableUnits?.let { Text(tr(lang, "Available units · $it", "واحدهای موجود · $it")) }
            project.masterplanUrl?.let {
                Text(tr(lang, "Master plan", "ماستر پلان"), style = MaterialTheme.typography.titleLarge)
                CompanyPhoto(it, tr(lang, "Master plan", "ماستر پلان"), lang, Modifier.fillMaxWidth().aspectRatio(1.45f), ContentScale.Fit)
            }
        }
        CompanyActionBar { PrimaryActionButton(tr(lang, "View apartments", "مشاهده آپارتمان‌ها"), onClick = apartments) }
    }
}

@Composable
private fun CompanyResults(
    filters: CompanyCatalogFilter, listings: WebsiteCatalogState, catalog: NativeCatalogViewModel,
    inventory: WebsiteCatalogViewModel, lang: AppLang, showFiltersInitially: Boolean
) {
    var showFilters by rememberSaveable(showFiltersInitially) { mutableStateOf(showFiltersInitially) }
    val matches = remember(listings.listings, filters) { filterCompanyListings(listings.listings, filters) }
    val focus = LocalFocusManager.current
    LazyColumn(contentPadding = PaddingValues(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { CompanyHeading(if (filters.projectId == null) tr(lang, "Company listings", "ملکیت‌های شرکت")
            else tr(lang, "Project apartments", "آپارتمان‌های پروژه")) }
        item {
            MinimalField(tr(lang, "Search listings", "جستجوی ملکیت‌ها"), filters.query,
                { value -> catalog.updateFilters { it.copy(query = value) } }, imeAction = ImeAction.Search,
                onImeAction = { focus.clearFocus() })
        }
        item { SecondaryBlueButton(tr(lang, "Filters", "فیلترها"), onClick = { showFilters = true }) }
        when {
            listings.loading -> item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
            listings.error -> item { WebsiteMessage(lang, "Unable to load website listings.", "بارگذاری ملکیت‌های وب‌سایت ممکن نیست.", inventory::reload) }
            matches.isEmpty() -> item {
                val hasUnits = listings.listings.any { it.key.startsWith("unit:") && it.projectId == filters.projectId }
                Text(if (filters.projectId != null && !hasUnits)
                    tr(lang, "No apartments listed for this project.", "برای این پروژه آپارتمانی ثبت نشده است.")
                else tr(lang, "No listings match these filters.", "با این فیلترها ملکیتی یافت نشد."))
            }
            else -> items(matches, key = { it.key }) { listing -> CompanyListingCard(listing, lang) { inventory.select(listing.key) } }
        }
    }
    if (showFilters) CompanyFilterDialog(filters, listings.listings.map { it.category }.filter(String::isNotBlank).distinct(),
        lang, onClose = { showFilters = false }, apply = { next ->
            catalog.updateFilters { next }
            showFilters = false
        })
}

private fun filterError(error: String, lang: AppLang): String = when (error) {
    "Invalid project." -> tr(lang, error, "پروژه نامعتبر است.")
    "Select USD or AFN." -> tr(lang, error, "دالر یا افغانی را انتخاب کنید.")
    "Select USD or AFN for a price range." -> tr(lang, error, "برای محدوده قیمت، دالر یا افغانی را انتخاب کنید.")
    "Enter a valid non-negative price." -> tr(lang, error, "یک قیمت معتبر و غیرمنفی وارد کنید.")
    "Minimum price exceeds maximum price." -> tr(lang, error, "کمترین قیمت از بیشترین قیمت بیشتر است.")
    else -> tr(lang, "Check your filters.", "فیلترها را بررسی کنید.")
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CompanyFilterDialog(
    filters: CompanyCatalogFilter, categories: List<String>, lang: AppLang,
    onClose: () -> Unit, apply: (CompanyCatalogFilter) -> Unit
) {
    var deal by rememberSaveable { mutableStateOf(filters.deal) }
    var category by rememberSaveable { mutableStateOf(filters.category) }
    var minimum by rememberSaveable { mutableStateOf(filters.minPrice) }
    var maximum by rememberSaveable { mutableStateOf(filters.maxPrice) }
    var currency by rememberSaveable { mutableStateOf(filters.currency) }
    var attempted by rememberSaveable { mutableStateOf(false) }
    val next = filters.copy(deal = deal, category = category, minPrice = minimum, maxPrice = maximum, currency = currency)
    val error = next.validationError()
    val focus = LocalFocusManager.current
    AlertDialog(onDismissRequest = onClose, title = { Text(tr(lang, "Filters", "فیلترها")) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(tr(lang, "Deal type", "نوع معامله"), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(null, DealType.BUY, DealType.RENT).forEach { value ->
                    val label = when (value) {
                        DealType.BUY -> tr(lang, "Buy", "خرید")
                        DealType.RENT -> tr(lang, "Rent", "کرایه")
                        null -> tr(lang, "All", "همه")
                    }
                    FilterPill(label, deal == value) { deal = value }
                }
            }
            if (categories.isNotEmpty()) {
                Text(tr(lang, "Category", "نوع ملکیت"), style = MaterialTheme.typography.titleSmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    categories.forEach { value ->
                        val label = if (value == "Project Apartment") tr(lang, "Project apartment", "آپارتمان پروژه")
                            else localizedCategoryLabel(lang, value)
                        FilterPill(label, category == value) { category = value.takeUnless { it == category } }
                    }
                }
            }
            Text(tr(lang, "Currency", "واحد پول"), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("USD", "AFN").forEach { value -> FilterPill(value, currency == value) { currency = value.takeUnless { it == currency } } }
            }
            MinimalField(tr(lang, "Minimum price", "کمترین قیمت"), minimum, { minimum = it },
                keyboardType = KeyboardType.Decimal, forceLtrText = true)
            MinimalField(tr(lang, "Maximum price", "بیشترین قیمت"), maximum, { maximum = it },
                keyboardType = KeyboardType.Decimal, forceLtrText = true, imeAction = ImeAction.Done)
        }
    }, confirmButton = {
        Column {
            if (attempted && error != null) Text(filterError(error, lang), style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error)
            TextButton(onClick = {
                focus.clearFocus()
                attempted = true
                if (error == null) apply(next)
            }) { Text(tr(lang, "Apply filters", "اعمال فیلترها")) }
        }
    }, dismissButton = { TextButton(onClick = onClose) { Text(tr(lang, "Cancel", "لغو")) } })
}
