package com.attaieproperties.v2

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import coil.compose.SubcomposeAsyncImage

@Composable
internal fun CompanyHeading(text: String) {
    Text(text, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
}

@Composable
internal fun CompanyPhoto(url: String, description: String, lang: AppLang, modifier: Modifier, scale: ContentScale = ContentScale.Crop) {
    SubcomposeAsyncImage(model = url, contentDescription = description, modifier = modifier, contentScale = scale,
        loading = { Surface(color = MaterialTheme.colorScheme.surfaceVariant) {} },
        error = {
            Surface(color = MaterialTheme.colorScheme.surfaceVariant) {
                Box(contentAlignment = Alignment.Center) {
                    Text(tr(lang, "Photo unavailable", "عکس در دسترس نیست"), Modifier.padding(8.dp))
                }
            }
        })
}

@Composable
internal fun CompanyGallery(images: List<String>, title: String, lang: AppLang) {
    if (images.isEmpty()) {
        Text(tr(lang, "No photos available", "عکسی موجود نیست"), style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
        return
    }
    key(images) {
        val pager = rememberPagerState { images.size }
        Box {
            HorizontalPager(state = pager, modifier = Modifier.fillMaxWidth().clip(MaterialTheme.shapes.large).testTag("company-gallery")) { page ->
                CompanyPhoto(images[page], tr(lang, "$title, photo ${page + 1}", "$title، عکس ${page + 1}"), lang,
                    Modifier.fillMaxWidth().aspectRatio(1.55f), ContentScale.Fit)
            }
            if (images.size > 1) Surface(Modifier.align(Alignment.BottomEnd).padding(12.dp), shape = MaterialTheme.shapes.small) {
                Text("${pager.currentPage + 1} / ${images.size}", Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                    style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

private fun companyPrice(listing: WebsiteListing, lang: AppLang): String {
    if (listing.price.isBlank()) return tr(lang, "Price on request", "قیمت با تماس")
    val amount = if (listing.currency.isBlank()) listing.price + tr(lang, " · Currency unknown", " · واحد پول نامشخص")
        else "${listing.currency} ${listing.price}"
    return if (listing.deal == "rent") amount + tr(lang, " / month", " / ماه") else amount
}

private fun companyStatus(status: String, lang: AppLang): String = when (status) {
    "available" -> tr(lang, "Available", "موجود")
    "sold" -> tr(lang, "Sold", "فروخته‌شده")
    "rented" -> tr(lang, "Rented", "کرایه داده‌شده")
    "reserved" -> tr(lang, "Reserved", "رزروشده")
    "pending" -> tr(lang, "Pending", "در انتظار")
    else -> tr(lang, "Status unknown", "وضعیت نامشخص")
}

@Composable
internal fun CompanyListingCard(listing: WebsiteListing, lang: AppLang, onClick: () -> Unit) {
    OutlinedCard(onClick = onClick, modifier = Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large,
        colors = CardDefaults.outlinedCardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        listing.images.firstOrNull()?.let { CompanyPhoto(it, listing.title, lang, Modifier.fillMaxWidth().aspectRatio(2.1f)) }
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(companyStatus(listing.status, lang), style = MaterialTheme.typography.labelMedium,
                color = if (listing.status == "available") MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurfaceVariant)
            Text(listing.title, style = MaterialTheme.typography.titleLarge)
            if (listing.location.isNotBlank()) Text(listing.location, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(companyPrice(listing, lang), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
        }
    }
}

@Composable
internal fun CompanyActionBar(content: @Composable () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surface) {
        Column {
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Box(Modifier.padding(horizontal = 24.dp, vertical = 8.dp)) { content() }
        }
    }
}

@Composable
internal fun CompanyPropertyDetails(listing: WebsiteListing, lang: AppLang, inquire: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (listing.images.isNotEmpty()) CompanyGallery(listing.images, listing.title, lang)
            Text(companyStatus(listing.status, lang), style = MaterialTheme.typography.labelLarge,
                color = if (listing.status == "available") MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurfaceVariant)
            CompanyHeading(listing.title)
            if (listing.location.isNotBlank()) Text(listing.location, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(companyPrice(listing, lang), style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.primary)
            val facts = listOfNotNull(
                when (listing.deal) {
                    "rent" -> tr(lang, "For rent", "کرایی")
                    "sale" -> tr(lang, "For sale", "فروشی")
                    else -> null
                },
                listing.beds.takeIf(String::isNotBlank)?.let { tr(lang, if (it == "1") "1 bed" else "$it beds", "$it اتاق خواب") },
                listing.baths.takeIf(String::isNotBlank)?.let { tr(lang, if (it == "1") "1 bath" else "$it baths", "$it حمام") },
                listing.area.takeIf(String::isNotBlank)?.let { tr(lang, "$it m²", "$it متر مربع") },
                listing.floor.takeIf(String::isNotBlank)?.let { tr(lang, "Floor $it", "منزل $it") }
            )
            if (facts.isNotEmpty()) Text(facts.joinToString(" · "))
            if (listing.reference.isNotBlank()) Text(tr(lang, "Reference · ", "شماره مرجع · ") + listing.reference,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (listing.description.isNotBlank()) {
                HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                Text(listing.description)
            }
            if (listing.images.isEmpty()) CompanyGallery(listing.images, listing.title, lang)
        }
        CompanyActionBar { PrimaryActionButton(tr(lang, "Inquire with Attaie", "ارسال درخواست به عطایی"), onClick = inquire) }
    }
}

@Composable
internal fun CompanyInquiryForm(state: WebsiteCatalogState, listing: WebsiteListing, vm: WebsiteCatalogViewModel, lang: AppLang) {
    key(listing.key, state.receipt) {
        val focus = LocalFocusManager.current
        val enabled = state.requestId.isEmpty()
        Column(Modifier.fillMaxSize()) {
            Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)) {
                CompanyHeading(listing.title)
                if (state.receipt.isNotBlank()) {
                    Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = MaterialTheme.shapes.medium) {
                        Column(Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(tr(lang, "Inquiry received by Attaie.", "درخواست شما به عطایی رسید."), style = MaterialTheme.typography.titleMedium)
                            Text(tr(lang, "Receipt", "شماره رسید"), style = MaterialTheme.typography.labelMedium)
                            Text(state.receipt, style = MaterialTheme.typography.titleLarge)
                            Text(state.submittedAt)
                        }
                    }
                } else {
                    Text(tr(lang, "Attaie will contact you using the details below.", "عطایی با استفاده از معلومات زیر با شما تماس می‌گیرد."))
                    MinimalField(tr(lang, "Your Name", "نام شما"), state.name, { vm.edit("name", it) }, enabled = enabled)
                    MinimalField(tr(lang, "Email Address", "آدرس ایمیل"), state.email, { vm.edit("email", it) },
                        enabled = enabled, forceLtrText = true, keyboardType = KeyboardType.Email)
                    MinimalField(tr(lang, "Phone Number", "شماره تماس"), state.phone, { vm.edit("phone", it) },
                        enabled = enabled, forceLtrText = true, keyboardType = KeyboardType.Phone)
                    MinimalField(tr(lang, "Message", "پیام شما"), state.message, { vm.edit("message", it) },
                        enabled = enabled, singleLine = false, imeAction = ImeAction.Done)
                }
            }
            if (state.receipt.isEmpty()) CompanyActionBar {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    val error = when {
                        state.invalid -> tr(lang, "Enter your name, valid email, phone and a brief message.", "نام، ایمیل معتبر، شماره تماس و پیام کوتاه را وارد کنید.")
                        state.sendError || (!enabled && !state.sending) -> tr(lang,
                            "Delivery is unconfirmed. Retry this inquiry to check delivery without sending a duplicate.",
                            "رسیدن درخواست تایید نشده است. برای بررسی و جلوگیری از ثبت تکراری، دوباره تلاش کنید.")
                        else -> null
                    }
                    if (error != null) Text(error, Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
                    val label = if (enabled || state.sending) tr(lang, "Send Inquiry", "ارسال درخواست") else tr(lang, "Retry Inquiry", "تلاش دوباره")
                    PrimaryActionButton(label, loading = state.sending) {
                        focus.clearFocus()
                        vm.send()
                    }
                }
            }
        }
    }
}
