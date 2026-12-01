package com.attaieproperties.v2

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import coil.compose.AsyncImage
import okhttp3.HttpUrl.Companion.toHttpUrl

class WebsiteCatalogActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val service = WebsiteCatalogApi(customerWebsiteUrl("/").toHttpUrl(), CustomerTransport(customerHttpClient()))
        val model = ViewModelProvider(this, viewModelFactory {
            initializer { WebsiteCatalogViewModel(service, createSavedStateHandle()) }
        })[WebsiteCatalogViewModel::class.java]
        val language = if (intent.getStringExtra("language") == "fa") AppLang.DARI else AppLang.ENGLISH
        setContent {
            AttaieV2Theme {
                CompositionLocalProvider(LocalLayoutDirection provides if (language.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    WebsiteCatalogScreen(model, language, onClose = ::finish)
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
    Scaffold { insets ->
        Column(Modifier.fillMaxSize().padding(insets).imePadding()) {
            AttaieTopBar(tr(lang, "Attaie Website Listings", "ملکیت‌های وب‌سایت عطایی"), onBack = back)
            when {
                state.loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
                state.error -> WebsiteMessage(lang, "Unable to load website listings.", "بارگذاری ملکیت‌های وب‌سایت ممکن نیست.") { vm.reload() }
                state.selected != null && selected == null -> WebsiteMessage(lang, "This listing is unavailable.", "این ملکیت در دسترس نیست.") { vm.reload() }
                selected != null && state.formOpen -> WebsiteInquiryForm(state, selected, vm, lang)
                selected != null -> WebsiteDetails(selected, lang, vm::openForm)
                else -> WebsiteInventory(state, vm, lang)
            }
        }
    }
}

@Composable
private fun WebsiteMessage(lang: AppLang, en: String, da: String, retry: () -> Unit) {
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
            OutlinedCard(Modifier.fillMaxWidth().clickable { vm.select(listing.key) }) {
                WebsitePhoto(listing.images.firstOrNull(), listing.title, Modifier.fillMaxWidth().height(170.dp))
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(listing.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    if (listing.location.isNotBlank()) Text(listing.location)
                    Text(websitePrice(listing, lang), color = MaterialTheme.colorScheme.primary)
                    Text(websiteStatus(listing.status, lang), style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
private fun WebsiteDetails(listing: WebsiteListing, lang: AppLang, inquire: () -> Unit) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            val pager = rememberPagerState { listing.images.size.coerceAtLeast(1) }
            HorizontalPager(pager) { index ->
                WebsitePhoto(listing.images.getOrNull(index), listing.title, Modifier.fillMaxWidth().height(240.dp))
            }
            if (listing.images.size > 1) Text("${pager.currentPage + 1} / ${listing.images.size}")
        }
        item { Text(listing.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold) }
        if (listing.reference.isNotBlank()) item { Text(listing.reference) }
        item { Text(websitePrice(listing, lang), style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary) }
        item { Text(websiteStatus(listing.status, lang) + " · " + tr(lang, if (listing.deal == "rent") "For rent" else "For sale", if (listing.deal == "rent") "کرایی" else "فروشی")) }
        if (listing.location.isNotBlank()) item { Text(listing.location) }
        item {
            Text(listOf(
                listing.beds.takeIf(String::isNotBlank)?.let { tr(lang, "$it beds", "$it اتاق خواب") },
                listing.baths.takeIf(String::isNotBlank)?.let { tr(lang, "$it baths", "$it حمام") },
                listing.area.takeIf(String::isNotBlank)?.let { tr(lang, "$it m²", "$it متر مربع") },
                listing.floor.takeIf(String::isNotBlank)?.let { tr(lang, "Floor $it", "منزل $it") }
            ).filterNotNull().joinToString(" · "))
        }
        if (listing.description.isNotBlank()) item { Text(listing.description) }
        item { PrimaryActionButton(tr(lang, "Inquire with Attaie", "ارسال درخواست به عطایی"), onClick = inquire) }
    }
}

@Composable
private fun WebsiteInquiryForm(state: WebsiteCatalogState, listing: WebsiteListing, vm: WebsiteCatalogViewModel, lang: AppLang) {
    LazyColumn(contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { Text(listing.title, style = MaterialTheme.typography.titleLarge) }
        if (state.receipt.isNotBlank()) {
            item { Text(tr(lang, "Inquiry received by Attaie.", "درخواست شما به عطایی رسید."), color = BrandPalette.GreenAccessible) }
            item { Text(tr(lang, "Receipt: ", "شماره رسید: ") + state.receipt) }
            item { Text(state.submittedAt) }
        } else {
            item { Text(tr(lang, "Attaie will contact you using the details below.", "عطایی با استفاده از معلومات زیر با شما تماس می‌گیرد.")) }
            item { MinimalField(tr(lang, "Your Name", "نام شما"), state.name, { vm.edit("name", it) }, enabled = state.requestId.isEmpty()) }
            item { MinimalField(tr(lang, "Email Address", "آدرس ایمیل"), state.email, { vm.edit("email", it) }, enabled = state.requestId.isEmpty(), forceLtrText = true, keyboardType = KeyboardType.Email) }
            item { MinimalField(tr(lang, "Phone Number", "شماره تماس"), state.phone, { vm.edit("phone", it) }, enabled = state.requestId.isEmpty(), forceLtrText = true, keyboardType = KeyboardType.Phone) }
            item { MinimalField(tr(lang, "Message", "پیام شما"), state.message, { vm.edit("message", it) }, enabled = state.requestId.isEmpty(), singleLine = false, imeAction = ImeAction.Done) }
            if (state.invalid) item { Text(tr(lang, "Enter your name, valid email, phone and a brief message.", "نام، ایمیل معتبر، شماره تماس و پیام کوتاه را وارد کنید."), color = MaterialTheme.colorScheme.error) }
            if (state.sendError || (state.requestId.isNotEmpty() && !state.sending)) item {
                Text(tr(lang, "Delivery is unconfirmed. Retry this inquiry to check delivery without sending a duplicate.", "رسیدن درخواست تایید نشده است. برای بررسی و جلوگیری از ثبت تکراری، دوباره تلاش کنید."), color = MaterialTheme.colorScheme.error)
            }
            item {
                PrimaryActionButton(tr(lang, if (state.requestId.isEmpty()) "Send Inquiry" else "Retry Inquiry", if (state.requestId.isEmpty()) "ارسال درخواست" else "تلاش دوباره"), loading = state.sending, onClick = vm::send)
            }
        }
    }
}

@Composable
private fun WebsitePhoto(url: String?, title: String, modifier: Modifier) {
    if (url == null) Surface(modifier, color = MaterialTheme.colorScheme.surfaceVariant) {
        Box(contentAlignment = Alignment.Center) { Text(title, Modifier.padding(16.dp)) }
    } else AsyncImage(model = url, contentDescription = title, modifier = modifier, contentScale = ContentScale.Crop)
}

private fun websitePrice(listing: WebsiteListing, lang: AppLang): String = if (listing.price.isBlank())
    tr(lang, "Price on request", "قیمت با تماس") else "${listing.currency} ${listing.price}" + if (listing.deal == "rent") tr(lang, " / month", " / ماه") else ""

private fun websiteStatus(status: String, lang: AppLang): String = when (status) {
    "available" -> tr(lang, "Available", "موجود")
    "sold" -> tr(lang, "Sold", "فروخته‌شده")
    "rented" -> tr(lang, "Rented", "کرایه داده‌شده")
    else -> tr(lang, "Reserved / pending", "رزروشده / در انتظار")
}
