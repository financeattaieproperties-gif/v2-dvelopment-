package com.attaieproperties.v2

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.os.Parcel
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.SystemBarStyle
import androidx.activity.result.contract.ActivityResultContracts
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/**
 * Official company website is the app home. The existing native 24-route host remains
 * available in source/tests; it is not substituted for the company website.
 *
 * The customer portal uses a browser-backed in-app tab: its existing Google popup auth,
 * file uploads and authenticated blob downloads stay in the same browser session.
 * No Firebase tokens, cookies or native JavaScript interfaces are exchanged.
 */
abstract class AttaieWebsiteActivity : ComponentActivity() {
    private lateinit var policy: WebsiteNavigationPolicy
    private lateinit var root: WebsiteShellView
    private var loadState = WebsiteLoadState()
    private var loadingPageUrl = ""
    private var pageRevision = 0L
    private var website: WebView? = null
    private var lastPublicUrl = ""
    private var lastBrowserUrl = ""
    private var lastBrowserLaunch = 0L
    private var fileResult: ValueCallback<Array<Uri>>? = null
    private var fullscreen: View? = null
    private var fullscreenResult: WebChromeClient.CustomViewCallback? = null
    private val popupViews = mutableSetOf<WebView>()
    private val receiptDownloads = WebsiteReceiptDownloads(this, ::toast)

    private val filePicker = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = fileResult
        fileResult = null
        val chosen = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
            ?.filter { it.scheme == "content" }?.toTypedArray()?.takeIf { it.isNotEmpty() }
        callback?.onReceiveValue(chosen)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        styleSystemBars(dark = false)
        policy = WebsiteNavigationPolicy(BuildConfig.WEBSITE_HOME_URL)
        lastPublicUrl = savedInstanceState?.getString("publicUrl")
            ?.takeIf { policy.destination(it) == WebsiteDestination.IN_APP } ?: policy.homeUrl
        loadingPageUrl = lastPublicUrl
        createShell()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    fullscreen != null -> hideFullscreen()
                    website?.canGoBack() == true -> website?.goBack()
                    else -> finish()
                }
            }
        })
        createWebsite()
        val restored = savedInstanceState?.getBundle("websiteState")?.let { website?.restoreState(it) }
        val restoredUrl = restored?.currentItem?.url?.takeIf { policy.destination(it) == WebsiteDestination.IN_APP }
        if (restoredUrl != null) {
            lastPublicUrl = restoredUrl
            loadingPageUrl = restoredUrl
        } else {
            website?.loadUrl(lastPublicUrl)
        }
    }

    private fun createShell() {
        root = WebsiteShellView(
            this,
            onRetry = {
                if (website == null) createWebsite()
                website?.let { view ->
                    pageRevision++
                    loadingPageUrl = lastPublicUrl
                    updateShell(loadState.start())
                    view.loadUrl(lastPublicUrl)
                }
            },
            onOpenWebsite = { openBrowser(lastPublicUrl) }
        )
        root.render(loadState)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val safe = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            )
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
            insets
        }
        setContentView(root)
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Suppress("DEPRECATION")
    private fun createWebsite() {
        try {
            val view = WebView(this)
            website = view
            view.id = R.id.website_content
            view.isSaveEnabled = false
            view.setBackgroundColor(Color.WHITE)
            with(view.settings) {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                allowFileAccessFromFileURLs = false
                allowUniversalAccessFromFileURLs = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                setSupportMultipleWindows(true)
                javaScriptCanOpenWindowsAutomatically = false
                builtInZoomControls = true
                displayZoomControls = false
                useWideViewPort = true
                loadWithOverviewMode = true
                mediaPlaybackRequiresUserGesture = true
                if (Build.VERSION.SDK_INT >= 26) safeBrowsingEnabled = true
            }
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(view, false)
            view.webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (!request.isForMainFrame) return false
                    return route(request.url.toString())
                }

                override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                    if (url == null) return
                    receiptDownloads.cancelPreparation()
                    if (policy.destination(url) != WebsiteDestination.IN_APP) {
                        view.stopLoading()
                        route(url)
                        view.loadUrl(lastPublicUrl)
                        return
                    }
                    lastPublicUrl = url
                    loadingPageUrl = url
                    pageRevision++
                    updateShell(loadState.start())
                    view.visibility = View.VISIBLE
                }

                override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                    if (url == null || url == "about:blank") return
                    when (policy.destination(url)) {
                        WebsiteDestination.IN_APP -> lastPublicUrl = url
                        else -> {
                            receiptDownloads.cancelPreparation()
                            route(url)
                            view.post {
                                if (view === website && view.url?.let(policy::destination) != WebsiteDestination.IN_APP) {
                                    val history = view.copyBackForwardList()
                                    val previous = if (history.currentIndex > 0) history.getItemAtIndex(history.currentIndex - 1).url else null
                                    if (previous?.let(policy::destination) == WebsiteDestination.IN_APP) view.goBack()
                                    else view.loadUrl(lastPublicUrl)
                                }
                            }
                        }
                    }
                }

                override fun onPageCommitVisible(view: WebView, url: String?) {
                    if (view === website && url == loadingPageUrl) updateShell(loadState.finish())
                }

                override fun onPageFinished(view: WebView, url: String?) {
                    if (view !== website || url != loadingPageUrl || loadState.hasError) return
                    val revision = pageRevision
                    // A finished network load need not have a drawable frame yet.
                    view.postVisualStateCallback(revision, object : WebView.VisualStateCallback() {
                        override fun onComplete(requestId: Long) {
                            if (view === website && requestId == pageRevision && url == loadingPageUrl && !isDestroyed) {
                                updateShell(loadState.finish())
                            }
                        }
                    })
                }

                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    if (request.isForMainFrame) showError()
                }

                override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                    if (request.isForMainFrame && response.statusCode >= 400) showError()
                }

                override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
                    handler.cancel()
                    if (error.url == view.url || error.url == lastPublicUrl) {
                        showError(secure = true)
                    }
                }

                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    cancelFilePicker()
                    receiptDownloads.detach(view)
                    root.content.removeView(view)
                    view.destroy()
                    if (website === view) website = null
                    showError()
                    return true
                }
            }
            view.webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView, newProgress: Int) {
                    if (view === website) updateShell(loadState.updateProgress(newProgress))
                }

                override fun onShowFileChooser(
                    webView: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams
                ): Boolean {
                    if (fileResult != null) {
                        callback.onReceiveValue(null)
                        return true
                    }
                    if (webView.url?.let { policy.destination(it) } != WebsiteDestination.IN_APP) {
                        callback.onReceiveValue(null)
                        return true
                    }
                    fileResult = callback
                    try {
                        filePicker.launch(params.createIntent().apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        })
                    } catch (_: ActivityNotFoundException) {
                        cancelFilePicker()
                        toast("No file picker is available. / انتخاب فایل در دسترس نیست.")
                    }
                    return true
                }

                override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, message: Message): Boolean {
                    if (!isUserGesture) return false
                    val popup = WebView(this@AttaieWebsiteActivity)
                    popupViews.add(popup)
                    popup.webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                            if (request.url.toString() == "about:blank") return false
                            val url = request.url.toString()
                            if (!route(url)) website?.loadUrl(url)
                            view.post {
                                popupViews.remove(view)
                                view.destroy()
                            }
                            return true
                        }
                    }
                    (message.obj as WebView.WebViewTransport).webView = popup
                    message.sendToTarget()
                    return true
                }

                override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                    if (fullscreen != null) {
                        callback.onCustomViewHidden()
                        return
                    }
                    fullscreen = view
                    fullscreenResult = callback
                    root.addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
                    styleSystemBars(dark = true)
                }

                override fun onHideCustomView() = hideFullscreen()
            }
            receiptDownloads.attach(view, policy)
            view.setDownloadListener { url, _, _, _, _ ->
                if (receiptDownloads.handle(view, url)) return@setDownloadListener
                if (policy.canDownload(url)) openBrowser(url)
                else toast("Open this document from its website page.\nسند را از صفحه وب‌سایت باز کنید.")
            }
            root.content.addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        } catch (_: RuntimeException) {
            website?.let { root.content.removeView(it); it.destroy() }
            website = null
            showError()
        }
    }

    private fun route(url: String): Boolean = when (policy.destination(url)) {
        WebsiteDestination.IN_APP -> false
        WebsiteDestination.CUSTOMER_PORTAL -> {
            val now = SystemClock.uptimeMillis()
            if (url != lastBrowserUrl || now - lastBrowserLaunch > 1000) {
                lastBrowserUrl = url
                lastBrowserLaunch = now
                openBrowser(url)
            }
            true
        }
        WebsiteDestination.EXTERNAL -> {
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)) }
            catch (_: ActivityNotFoundException) { toast("No app can open this link. / برنامه‌ای برای باز کردن لینک یافت نشد.") }
            true
        }
        WebsiteDestination.BLOCKED -> { toast("This link cannot be opened. / این لینک قابل باز کردن نیست."); true }
    }

    private fun openBrowser(url: String) {
        if (!policy.isTrusted(url)) return
        try {
            val tab = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .setDefaultColorSchemeParams(CustomTabColorSchemeParams.Builder().setToolbarColor(Color.WHITE).build())
                .build()
            CustomTabsClient.getPackageName(this, null)?.let { tab.intent.setPackage(it) }
            tab.launchUrl(this, Uri.parse(url))
        } catch (_: ActivityNotFoundException) {
            toast("Install or enable a browser to open the customer portal.\nبرای باز کردن حساب مشتری یک مرورگر فعال کنید.")
        }
    }

    private fun updateShell(state: WebsiteLoadState) {
        loadState = state
        root.render(state)
    }

    private fun showError(secure: Boolean = false) {
        updateShell(loadState.fail(secure))
    }

    private fun styleSystemBars(dark: Boolean) {
        enableEdgeToEdge(
            statusBarStyle = if (dark) SystemBarStyle.dark(Color.TRANSPARENT)
                else SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = if (dark) SystemBarStyle.dark(Color.BLACK)
                else SystemBarStyle.light(Color.WHITE, Color.rgb(30, 41, 59))
        )
        if (::root.isInitialized) root.setBackgroundColor(if (dark) Color.BLACK else Color.WHITE)
    }

    private fun hideFullscreen() {
        fullscreen?.let(root::removeView)
        fullscreen = null
        fullscreenResult?.onCustomViewHidden()
        fullscreenResult = null
        styleSystemBars(dark = false)
    }

    private fun cancelFilePicker() {
        fileResult?.onReceiveValue(null)
        fileResult = null
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putString("publicUrl", lastPublicUrl)
        website?.let { view ->
            val state = Bundle()
            view.saveState(state)
            val parcel = Parcel.obtain()
            try {
                parcel.writeBundle(state)
                if (parcel.dataSize() <= 256 * 1024) outState.putBundle("websiteState", state)
            } finally { parcel.recycle() }
        }
        super.onSaveInstanceState(outState)
    }

    override fun onPause() {
        website?.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        website?.onResume()
    }

    override fun onDestroy() {
        cancelFilePicker()
        hideFullscreen()
        popupViews.forEach(WebView::destroy)
        popupViews.clear()
        website?.let { receiptDownloads.detach(it); root.content.removeView(it); it.destroy() }
        website = null
        root.clearAnimations()
        super.onDestroy()
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()
}
