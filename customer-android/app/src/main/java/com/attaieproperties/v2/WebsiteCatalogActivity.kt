package com.attaieproperties.v2

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory

class WebsiteCatalogActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val language = if (intent.getStringExtra("language") == "fa") AppLang.DARI else AppLang.ENGLISH
        setContent {
            NativeConfigurationGate { config ->
                val model = remember(config) {
                    ViewModelProvider(this, viewModelFactory {
                        initializer {
                            val service = WebsiteCatalogApi(config.companyOrigin, CustomerTransport(customerHttpClient()))
                            WebsiteCatalogViewModel(service, createSavedStateHandle())
                        }
                    })[WebsiteCatalogViewModel::class.java]
                }
                AttaieV2Theme {
                    CompositionLocalProvider(LocalLayoutDirection provides if (language.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                        WebsiteCatalogScreen(model, language, onClose = ::finish)
                    }
                }
            }
        }
    }
}

@Composable
internal fun WebsiteCatalogScreen(vm: WebsiteCatalogViewModel, lang: AppLang, onClose: () -> Unit) {
    val state by vm.state.collectAsState()
    val selected = state.listings.find { it.key == state.selected }
    val back = { if (!vm.back()) onClose() }
    BackHandler(onBack = back)
    Scaffold(contentWindowInsets = WindowInsets(0, 0, 0, 0)) { insets ->
        Column(Modifier.fillMaxSize().padding(insets).navigationBarsPadding().imePadding()) {
            AttaieTopBar(tr(lang, "Attaie Website Listings", "ملکیت‌های وب‌سایت عطایی"), onBack = back)
            when {
                state.loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
                state.error -> WebsiteMessage(lang, "Unable to load website listings.", "بارگذاری ملکیت‌های وب‌سایت ممکن نیست.") { vm.reload() }
                state.selected != null && selected == null -> WebsiteMessage(lang, "This listing is unavailable.", "این ملکیت در دسترس نیست.") { vm.reload() }
                selected != null && state.formOpen -> CompanyInquiryForm(state, selected, vm, lang)
                selected != null -> CompanyPropertyDetails(selected, lang, vm::openForm)
                else -> WebsiteInventory(state, vm, lang)
            }
        }
    }
}

@Composable
internal fun WebsiteMessage(lang: AppLang, en: String, da: String, retry: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text(tr(lang, en, da))
        PrimaryActionButton(tr(lang, "Retry", "تلاش دوباره"), onClick = retry)
    }
}

@Composable
private fun WebsiteInventory(state: WebsiteCatalogState, vm: WebsiteCatalogViewModel, lang: AppLang) {
    val matches = state.listings.filter {
        (state.filter == "all" || (state.filter == "units") == (it.projectId != null)) &&
            listOf(it.title, it.location, it.reference, it.category).any { text -> text.contains(state.query.trim(), true) }
    }
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { MinimalField(tr(lang, "Search website listings", "جستجوی ملکیت‌های وب‌سایت"), state.query, vm::search, imeAction = ImeAction.Search) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("all" to tr(lang, "All", "همه"), "properties" to tr(lang, "Properties", "ملکیت‌ها"), "units" to tr(lang, "Apartments", "آپارتمان‌ها")).forEach { (value, label) ->
                    FilterChip(selected = state.filter == value, onClick = { vm.filter(value) }, label = { Text(label) })
                }
            }
        }
        if (matches.isEmpty()) item {
            Text(tr(lang, "No website listings match. Try another search or refresh.", "ملکیتی یافت نشد. دوباره جستجو یا بارگذاری کنید."))
            TextButton(onClick = vm::reload) { Text(tr(lang, "Refresh", "بارگذاری دوباره")) }
        }
        items(matches, key = { it.key }) { listing ->
            CompanyListingCard(listing, lang) { vm.select(listing.key) }
        }
    }
}
