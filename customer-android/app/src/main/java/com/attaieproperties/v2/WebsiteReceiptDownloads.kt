package com.attaieproperties.v2

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.AtomicFile
import android.util.Base64
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.util.UUID

/** Public HTML receipts only. The origin-aware top-frame bridge exposes no native file-read
 * API or credentials. A bounded, temporary private payload survives document-picker recreation.
 */
internal class WebsiteReceiptDownloads(
    private val activity: ComponentActivity,
    private val notify: (String) -> Unit
) {
    private var activeView: WebView? = null
    private var policy: WebsiteNavigationPolicy? = null
    private var pendingToken: String? = null
    private var pendingFile: String? = null
    private var preparingFile = false
    private var restored = false
    private val handler = Handler(Looper.getMainLooper())
    private val preparationTimeout = Runnable {
        if (pendingToken != null) {
            pendingToken = null
            notify("Receipt preparation timed out. Retry its download.\nآماده‌سازی رسید پایان نیافت؛ دوباره دانلود کنید.")
        }
    }
    private val directory get() = File(activity.cacheDir, "website-receipts")

    private val saveDocument = activity.registerForActivityResult(ActivityResultContracts.CreateDocument("text/html")) { uri ->
        val name = pendingFile
        pendingFile = null
        if (name != null) {
            activity.lifecycleScope.launch {
                val saved = runCatching {
                    withContext(Dispatchers.IO) {
                        val file = receiptFile(name)
                        try {
                            if (uri == null) return@withContext false
                            check(uri.scheme == "content" && file.isFile && file.length() in 1..MAX_RECEIPT_BYTES.toLong())
                            file.inputStream().use { input ->
                                checkNotNull(activity.contentResolver.openOutputStream(uri)).use { output -> input.copyTo(output) }
                            }
                            true
                        } finally { file.delete() }
                    }
                }.getOrDefault(false)
                if (uri != null) notify(
                    if (saved) "Receipt saved. / رسید ذخیره شد."
                    else "Receipt save was interrupted. Please download it again.\nذخیره رسید قطع شد؛ دوباره دانلود کنید."
                )
            }
        } else if (uri != null) {
            notify("Receipt save was interrupted. Please download it again.\nذخیره رسید قطع شد؛ دوباره دانلود کنید.")
        }
    }

    init {
        activity.savedStateRegistry.registerSavedStateProvider(STATE_KEY) {
            Bundle().apply { putString("pendingFile", pendingFile) }
        }
    }

    fun attach(view: WebView, navigation: WebsiteNavigationPolicy) {
        activeView = view
        policy = navigation
        if (!restored) {
            restored = true
            pendingFile = activity.savedStateRegistry.consumeRestoredStateForKey(STATE_KEY)
                ?.getString("pendingFile")?.takeIf { FILE_NAME.matches(it) }
            activity.lifecycleScope.launch(Dispatchers.IO) {
                directory.listFiles()?.filter { FILE_NAME.matches(it.name) && it.name != pendingFile &&
                    System.currentTimeMillis() - it.lastModified() > 24 * 60 * 60 * 1000L
                }?.forEach(File::delete)
            }
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        val origins = mutableSetOf(navigation.homeUrl.trimEnd('/'))
        if (navigation.isTrusted("https://www.attaieproperties.com/")) origins.add("https://www.attaieproperties.com")
        if (navigation.isTrusted("https://attaieproperties.com/")) origins.add("https://attaieproperties.com")
        WebViewCompat.addWebMessageListener(view, BRIDGE, origins) { source, message, origin, isMainFrame, _ ->
            val currentPolicy = policy ?: return@addWebMessageListener
            if (source !== activeView || !isMainFrame || !currentPolicy.isTrusted(origin.toString()) ||
                source.url?.let(currentPolicy::destination) != WebsiteDestination.IN_APP ||
                message.type != WebMessageCompat.TYPE_STRING) return@addWebMessageListener
            val token = pendingToken ?: return@addWebMessageListener
            val raw = message.data ?: return@addWebMessageListener
            if (raw.length > MAX_MESSAGE_CHARS) {
                cancelPreparation()
                notify("Receipt is too large to save. / حجم رسید بیش از حد است.")
                return@addWebMessageListener
            }
            try {
                val payload = JSONObject(raw)
                if (payload.optString("token") != token) return@addWebMessageListener
                cancelPreparation()
                check(payload.optString("mime").substringBefore(';').trim() == "text/html")
                val bytes = Base64.decode(payload.getString("data"), Base64.NO_WRAP)
                check(bytes.isNotEmpty() && bytes.size <= MAX_RECEIPT_BYTES)
                preparingFile = true
                activity.lifecycleScope.launch {
                    val name = "receipt-${UUID.randomUUID()}.html"
                    val prepared = runCatching {
                        withContext(Dispatchers.IO) {
                            check(directory.isDirectory || directory.mkdirs())
                            val target = AtomicFile(receiptFile(name))
                            val stream = target.startWrite()
                            try { stream.write(bytes); target.finishWrite(stream) }
                            catch (error: Exception) { target.failWrite(stream); throw error }
                        }
                    }.isSuccess
                    preparingFile = false
                    if (prepared) {
                        pendingFile = name
                        try {
                            saveDocument.launch("Attaie-receipt.html")
                        } catch (_: RuntimeException) {
                            pendingFile = null
                            withContext(Dispatchers.IO) { receiptFile(name).delete() }
                            notify("No document picker is available. Enable Files and retry.\nانتخاب‌گر سند در دسترس نیست؛ برنامه فایل‌ها را فعال و دوباره تلاش کنید.")
                        }
                    } else notify("Could not prepare receipt. Please retry its download.\nآماده‌سازی رسید ممکن نشد؛ دوباره دانلود کنید.")
                }
            } catch (_: Exception) {
                preparingFile = false
                notify("Could not prepare receipt. Please retry its download.\nآماده‌سازی رسید ممکن نشد؛ دوباره دانلود کنید.")
            }
        }
    }

    fun handle(view: WebView, url: String): Boolean {
        if (!url.startsWith("blob:")) return false
        val navigation = policy
        if (navigation == null || view !== activeView || !navigation.isTrusted(url.removePrefix("blob:")) ||
            view.url?.let(navigation::destination) != WebsiteDestination.IN_APP) {
            notify("This receipt download was blocked. / دانلود این رسید مجاز نیست.")
            return true
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            notify("Update Android System WebView to save receipts.\nبرای ذخیره رسید، Android System WebView را به‌روز کنید.")
            return true
        }
        if (pendingToken != null || pendingFile != null || preparingFile) return true
        val token = UUID.randomUUID().toString()
        pendingToken = token
        handler.postDelayed(preparationTimeout, 15_000)
        val script = """
            (async function() {
              const token = ${JSONObject.quote(token)};
              try {
                const response = await fetch(${JSONObject.quote(url)});
                const blob = await response.blob();
                if (blob.size > ${MAX_RECEIPT_BYTES} || blob.type.split(';')[0] !== 'text/html') throw new Error();
                const reader = new FileReader();
                reader.onload = function() {
                  window.${BRIDGE}.postMessage(JSON.stringify({
                    token: token, mime: blob.type, data: String(reader.result).split(',')[1]
                  }));
                };
                reader.onerror = function() { window.${BRIDGE}.postMessage(JSON.stringify({token: token})); };
                reader.readAsDataURL(blob);
              } catch (e) {
                window.${BRIDGE}.postMessage(JSON.stringify({token: token}));
              }
            })();
        """.trimIndent()
        view.evaluateJavascript(script, null)
        return true
    }

    fun cancelPreparation() {
        pendingToken = null
        handler.removeCallbacks(preparationTimeout)
    }

    fun detach(view: WebView) {
        if (view !== activeView) return
        cancelPreparation()
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.removeWebMessageListener(view, BRIDGE)
        }
        activeView = null
        policy = null
        if (activity.isFinishing) {
            pendingFile?.let { name -> activity.lifecycleScope.launch(Dispatchers.IO) { receiptFile(name).delete() } }
            pendingFile = null
        }
    }

    private fun receiptFile(name: String): File {
        require(FILE_NAME.matches(name))
        return File(directory, name)
    }

    companion object {
        private const val BRIDGE = "AttaieReceiptDownload"
        private const val STATE_KEY = "attaie.website.receipt"
        private const val MAX_RECEIPT_BYTES = 2 * 1024 * 1024
        private const val MAX_MESSAGE_CHARS = 3 * 1024 * 1024
        private val FILE_NAME = Regex("receipt-[0-9a-f-]{36}\\.html")
    }
}
