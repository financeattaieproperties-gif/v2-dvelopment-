package com.attaieproperties.v2

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import kotlinx.coroutines.launch

class GalleryStudioActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(primary = GalleryBlue, surface = Color.White)) {
                GalleryStudio()
            }
        }
    }
}

private val GalleryBlue = Color(0xFF0072BC)
private val GalleryInk = Color(0xFF142935)
private val GalleryCanvas = Color(0xFFF5F7F8)
private val GalleryLine = Color(0xFFD8E2E8)
private val GalleryMuted = Color(0xFF4E6370)
private val GallerySelected = Color(0xFFE6F2FA)

private data class StudioPhoto(val file: String, val en: String, val da: String)

private val studioPhotos = listOf(
    StudioPhoto("exterior.jpg", "Exterior", "نمای بیرونی"),
    StudioPhoto("living.jpg", "Living room", "اتاق نشیمن"),
    StudioPhoto("kitchen.jpg", "Kitchen", "آشپزخانه"),
    StudioPhoto("bedroom.jpg", "Bedroom", "اتاق خواب"),
)

private data class StudioVariant(val en: String, val da: String, val detailEn: String, val detailDa: String)

private val studioVariants = listOf(
    StudioVariant("Panorama", "پانوراما", "An immersive view for the property's first impression.", "نمای فراگیر برای معرفی ملک."),
    StudioVariant("Filmstrip", "نوار تصاویر", "The next frame stays in view while you swipe.", "هنگام مرور، بخشی از تصویر بعدی دیده می‌شود."),
    StudioVariant("Room Index", "فهرست اتاق‌ها", "Jump straight to the space you came to see.", "مستقیم به فضای مورد نظر بروید."),
)

@Composable
private fun GalleryStudio() {
    var selectedVariant by rememberSaveable { mutableIntStateOf(0) }
    var dari by rememberSaveable { mutableStateOf(false) }
    var expanded by rememberSaveable { mutableStateOf(false) }
    val pager = rememberPagerState { studioPhotos.size }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val photo = studioPhotos[pager.currentPage]
    fun tr(en: String, da: String) = if (dari) da else en
    fun navigate(index: Int) {
        if (index !in studioPhotos.indices) return
        scope.launch {
            val duration = android.provider.Settings.Global.getFloat(
                context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f,
            )
            if (duration == 0f) pager.scrollToPage(index) else pager.animateScrollToPage(index)
        }
    }

    CompositionLocalProvider(LocalLayoutDirection provides if (dari) LayoutDirection.Rtl else LayoutDirection.Ltr) {
        Surface(color = GalleryCanvas, contentColor = GalleryInk) {
            Column(
                modifier = Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Image(painterResource(R.drawable.attaie_logo), contentDescription = null, modifier = Modifier.size(38.dp))
                    Text("Attaie Properties", Modifier.weight(1f).padding(horizontal = 8.dp), fontWeight = FontWeight.Bold)
                    TextButton(onClick = { dari = !dari }) { Text(tr("دری", "English")) }
                }
                Text(tr("Property Gallery Studio", "استودیوی تصاویر ملک"), fontSize = 30.sp, lineHeight = 34.sp, fontWeight = FontWeight.Bold)
                Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    studioVariants.forEachIndexed { index, variant ->
                        val selected = selectedVariant == index
                        Box(
                            Modifier.weight(1f).heightIn(min = 48.dp).clip(RoundedCornerShape(8.dp))
                                .background(if (selected) GalleryInk else Color.White)
                                .selectable(selected, role = Role.Tab, onClick = { selectedVariant = index })
                                .padding(horizontal = 4.dp, vertical = 6.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(tr(variant.en, variant.da), color = if (selected) Color.White else GalleryInk,
                                textAlign = TextAlign.Center, fontSize = 13.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal)
                        }
                    }
                }

                val card = RoundedCornerShape(14.dp)
                Column(
                    Modifier.fillMaxWidth().clip(card).background(Color.White).border(1.dp, GalleryLine, card).padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(7.dp),
                ) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Bottom) {
                        Column(Modifier.weight(1f)) {
                            Text(tr("Kabul · Demo listing", "کابل · آگهی آزمایشی"), color = GalleryMuted, fontSize = 12.sp)
                            Text(tr("The Courtyard Residence", "اقامتگاه حویلی"), fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        }
                        Text(tr("4 photos", "۴ تصویر"), color = GalleryMuted, fontSize = 12.sp)
                    }
                    BoxWithConstraints {
                        val peek = if (selectedVariant == 1) 48.dp else 0.dp
                        val photoHeight = (maxWidth * if (selectedVariant == 0) 1.02f else .73f)
                            .coerceIn(210.dp, 420.dp)
                        HorizontalPager(
                            state = pager,
                            modifier = Modifier.fillMaxWidth().height(photoHeight).clip(RoundedCornerShape(10.dp)),
                            contentPadding = PaddingValues(end = peek),
                            pageSpacing = if (selectedVariant == 1) 8.dp else 0.dp,
                        ) { index ->
                            val item = studioPhotos[index]
                            val modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(10.dp))
                            StudioImage(item, tr(item.en, item.da), modifier)
                        }
                        IconButton(
                            onClick = { expanded = true },
                            modifier = Modifier.align(Alignment.TopEnd).padding(top = 7.dp, end = peek + 7.dp)
                                .background(Color.White, CircleShape),
                        ) {
                            Icon(Icons.Default.Fullscreen, tr("Expand image", "بزرگ‌نمایی تصویر"), tint = GalleryInk)
                        }
                        if (selectedVariant == 0) {
                            Row(
                                Modifier.align(Alignment.BottomCenter).fillMaxWidth().clip(RoundedCornerShape(bottomStart = 10.dp, bottomEnd = 10.dp))
                                    .background(Brush.verticalGradient(listOf(Color.Transparent, GalleryInk))).padding(start = 12.dp, end = 5.dp, top = 22.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(tr(photo.en, photo.da), Modifier.weight(1f), fontWeight = FontWeight.Bold, color = Color.White)
                                StudioNavigation(pager.currentPage, ::navigate, dari, Color.White)
                            }
                        }
                    }
                    if (selectedVariant == 2) {
                        Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            studioPhotos.forEachIndexed { index, item ->
                                val selected = pager.currentPage == index
                                val shape = RoundedCornerShape(7.dp)
                                Column(
                                    Modifier.weight(1f).clip(shape).background(if (selected) GallerySelected else Color.White)
                                        .border(1.dp, if (selected) GalleryBlue else GalleryLine, shape)
                                        .selectable(selected, role = Role.Button, onClick = { navigate(index) }).padding(4.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                ) {
                                    StudioImage(item, null, Modifier.fillMaxWidth().height(35.dp).clip(RoundedCornerShape(3.dp)))
                                    Text(tr(item.en, item.da), textAlign = TextAlign.Center, fontSize = 10.sp, lineHeight = 12.sp)
                                }
                            }
                        }
                    }
                    if (selectedVariant != 0) {
                        Row(Modifier.fillMaxWidth().padding(start = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(tr(photo.en, photo.da), Modifier.weight(1f), fontWeight = FontWeight.Bold)
                            StudioNavigation(pager.currentPage, ::navigate, dari, GalleryInk)
                        }
                    }
                    if (selectedVariant != 2) {
                        Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                            studioPhotos.forEachIndexed { index, item ->
                                val selected = pager.currentPage == index
                                Box(
                                    Modifier.weight(1f).height(48.dp)
                                        .selectable(selected, role = Role.Button, onClick = { navigate(index) })
                                        .semantics { contentDescription = tr(item.en, item.da) },
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Box(Modifier.fillMaxWidth().height(3.dp).clip(CircleShape).background(if (selected) GalleryBlue else GalleryLine))
                                }
                            }
                        }
                    }
                }
                Text(tr(studioVariants[selectedVariant].detailEn, studioVariants[selectedVariant].detailDa), color = GalleryMuted, fontSize = 14.sp)
            }
        }
        if (expanded) {
            Dialog(onDismissRequest = { expanded = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
                Column(
                    Modifier.fillMaxWidth().padding(12.dp).clip(RoundedCornerShape(13.dp))
                        .background(GalleryInk).padding(10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(tr(photo.en, photo.da), Modifier.weight(1f).padding(start = 8.dp), color = Color.White)
                        IconButton(onClick = { expanded = false }) { Icon(Icons.Default.Close, tr("Close photo", "بستن تصویر"), tint = Color.White) }
                    }
                    StudioImage(photo, tr(photo.en, photo.da), Modifier.fillMaxWidth().heightIn(max = 430.dp).aspectRatio(1f), ContentScale.Fit)
                    StudioNavigation(pager.currentPage, ::navigate, dari, Color.White)
                }
            }
        }
    }
}

@Composable
private fun StudioImage(item: StudioPhoto, label: String?, modifier: Modifier, contentScale: ContentScale = ContentScale.Crop) {
    AsyncImage(
        model = "file:///android_asset/${item.file}",
        contentDescription = label,
        modifier = modifier.background(GalleryCanvas),
        contentScale = contentScale,
    )
}

@Composable
private fun StudioNavigation(index: Int, navigate: (Int) -> Unit, dari: Boolean, tint: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = { navigate(index - 1) }, enabled = index > 0) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, if (dari) "تصویر قبلی" else "Previous photo", tint = tint.copy(alpha = if (index > 0) 1f else .45f))
        }
        Text("${index + 1} / ${studioPhotos.size}", Modifier.semantics { liveRegion = LiveRegionMode.Polite }, fontSize = 12.sp, color = tint)
        IconButton(onClick = { navigate(index + 1) }, enabled = index < studioPhotos.lastIndex) {
            Icon(Icons.AutoMirrored.Filled.ArrowForward, if (dari) "تصویر بعدی" else "Next photo", tint = tint.copy(alpha = if (index < studioPhotos.lastIndex) 1f else .45f))
        }
    }
}
