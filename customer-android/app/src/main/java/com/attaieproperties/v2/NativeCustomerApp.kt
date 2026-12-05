package com.attaieproperties.v2

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.*
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory

class NativeCatalogUi(
    val source: CatalogSource,
    val onSelectSource: (CatalogSource) -> Unit,
    val renders: (AttaieRoute) -> Boolean,
    val onBack: () -> Boolean,
    val content: @Composable (AttaieRoute) -> Unit,
    val showBottomBar: Boolean = true,
    val showSourceSelector: Boolean = true,
    val hasCatalogHistory: Boolean = false,
    val onSelectTab: (BottomTab) -> Unit = {}
)

@Composable
internal fun NativeConfigurationGate(
    resolve: () -> Result<NativeAppConfiguration> = ::configuredNativeAppConfiguration,
    content: @Composable (NativeAppConfiguration) -> Unit
) {
    var configuration by remember { mutableStateOf(resolve()) }
    val valid = configuration.getOrNull()
    if (valid != null) {
        content(valid)
        return
    }
    val locale = LocalConfiguration.current.locales[0].language
    val lang = if (locale == "fa" || locale == "prs") AppLang.DARI else AppLang.ENGLISH
    AttaieV2Theme {
        CompositionLocalProvider(LocalLayoutDirection provides if (lang.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            Column(Modifier.fillMaxSize().safeDrawingPadding()) {
                WebsiteMessage(lang, "Unable to start the app. Check the server configuration.",
                    "برنامه آغاز نشد. تنظیمات سرور را بررسی کنید.") { configuration = resolve() }
            }
        }
    }
}

@Composable
internal fun ComponentActivity.NativeLauncherContent() {
    NativeConfigurationGate { config ->
        val models = remember(this, config) {
            val transport = CustomerTransport(customerHttpClient())
            ViewModelProvider(this, viewModelFactory {
                initializer { AttaieAppViewModel(configuredCustomerRepository(applicationContext)) }
                initializer { WebsiteCatalogViewModel(WebsiteCatalogApi(config.companyOrigin, transport), createSavedStateHandle()) }
                initializer { NativeCatalogViewModel(CompanyProjectApi(config.companyOrigin, transport), createSavedStateHandle()) }
            })
        }
        NativeCustomerApp(models[AttaieAppViewModel::class.java], models[WebsiteCatalogViewModel::class.java],
            models[NativeCatalogViewModel::class.java], R.drawable.attaie_logo)
    }
}

private val companyRoutes = setOf(AttaieRoute.HOME, AttaieRoute.SEARCH, AttaieRoute.SEARCH_RESULTS, AttaieRoute.ADVANCED_FILTERS)

@Composable
internal fun NativeCustomerApp(
    customer: AttaieAppViewModel,
    inventory: WebsiteCatalogViewModel,
    catalog: NativeCatalogViewModel,
    logoResId: Int
) {
    val account by customer.state.collectAsState()
    val listings by inventory.state.collectAsState()
    val company by catalog.state.collectAsState()
    val active = company.source == CatalogSource.COMPANY && account.route in companyRoutes
    val projectPage = company.destination == CompanyDestination.PROJECTS || company.destination == CompanyDestination.PROJECT_DETAIL
    val immersive = active && (listings.selected != null || projectPage)
    val back = {
        when {
            !active -> false
            inventory.back() -> true
            // Editing a search updates RESULTS while the legacy search route still owns Back.
            company.destination == CompanyDestination.RESULTS && company.selectedProjectId == null &&
                account.route != AttaieRoute.HOME -> { catalog.back(); false }
            else -> catalog.back()
        }
    }
    AttaiePropertiesV2App(customer, logoResId, NativeCatalogUi(
        source = company.source,
        onSelectSource = catalog::selectSource,
        renders = { company.source == CatalogSource.COMPANY && it in companyRoutes },
        onBack = back,
        content = { route ->
            Column(Modifier.fillMaxSize()) {
                if (immersive) {
                    val title = when {
                        listings.formOpen -> tr(account.language, "Inquiry", "درخواست")
                        listings.selected != null -> tr(account.language, "Property details", "جزئیات ملکیت")
                        else -> tr(account.language, "Projects", "پروژه‌ها")
                    }
                    AttaieTopBar(title, onBack = { back() })
                }
                CompanyCatalogContent(route, customer, inventory, catalog)
            }
        },
        showBottomBar = !immersive,
        showSourceSelector = !immersive,
        hasCatalogHistory = active && (listings.selected != null || company.destination != CompanyDestination.HOME),
        onSelectTab = { tab -> if (tab == BottomTab.HOME && company.source == CatalogSource.COMPANY) catalog.goHome() }
    ))
}

@Composable
internal fun CatalogSourceSelector(binding: NativeCatalogUi, lang: AppLang) {
    Row(Modifier.fillMaxWidth().testTag("catalog-source").padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        CatalogSource.entries.forEach { source ->
            val label = if (source == CatalogSource.COMPANY) tr(lang, "Attaie catalog", "ملکیت‌های عطایی")
                else tr(lang, "Community listings", "اعلانات کاربران")
            FilterChip(selected = binding.source == source, onClick = { binding.onSelectSource(source) },
                label = { Text(label) }, modifier = Modifier.heightIn(min = 48.dp))
        }
    }
}
