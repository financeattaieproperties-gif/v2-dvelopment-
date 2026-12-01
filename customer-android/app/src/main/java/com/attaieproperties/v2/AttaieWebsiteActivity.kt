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
import android.view.Gravity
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
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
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
    private lateinit var root: FrameLayout
    private lateinit var progress: ProgressBar
    private lateinit var errorPanel: LinearLayout
    private lateinit var errorMessage: TextView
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
        enableEdgeToEdge()
        policy = WebsiteNavigationPolicy(BuildConfig.WEBSITE_HOME_URL)
        lastPublicUrl = savedInstanceState?.getString("publicUrl")
            ?.takeIf { policy.destination(it) == WebsiteDestination.IN_APP } ?: policy.homeUrl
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
        if (restored == null) website?.loadUrl(lastPublicUrl)
    }

    private fun createShell() {
        root = FrameLayout(this).apply { setBackgroundColor(Color.WHITE) }
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            isIndeterminate = false
            progressTintList = android.content.res.ColorStateList.valueOf(Color.rgb(0, 114, 188))
        }
        errorPanel = LinearLayout(this).apply {
            id = R.id.website_error
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(28), dp(24), dp(28), dp(24))
            setBackgroundColor(Color.WHITE)
            visibility = View.GONE
        }
        errorPanel.addView(ImageView(this).apply {
            setImageResource(R.drawable.attaie_logo)
            contentDescription = getString(R.string.app_name)
            scaleType = ImageView.ScaleType.FIT_CENTER
        }, LinearLayout.LayoutParams(dp(180), dp(100)))
        errorPanel.addView(TextView(this).apply {
            text = getString(R.string.app_name)
            textSize = 22f
            setTextColor(Color.rgb(30, 41, 59))
            gravity = Gravity.CENTER
        })
        errorMessage = TextView(this).apply {
            textSize = 16f
            gravity = Gravity.CENTER
            setPadding(0, dp(20), 0, dp(20))
            setTextColor(Color.rgb(71, 85, 105))
        }
        errorPanel.addView(errorMessage)
        errorPanel.addView(Button(this).apply {
            text = "Retry / تلاش دوباره"
            setOnClickListener {
                if (website == null) createWebsite()
                errorPanel.visibility = View.GONE
                website?.visibility = View.VISIBLE
                website?.loadUrl(lastPublicUrl)
            }
        })
        errorPanel.addView(Button(this).apply {
            text = "Open website / باز کردن وب‌سایت"
            setOnClickListener { openBrowser(lastPublicUrl) }
        })
        root.addView(progress, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3), Gravity.TOP))
        root.addView(errorPanel, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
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
                    progress.visibility = View.VISIBLE
                    errorPanel.visibility = View.GONE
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

                override fun onPageFinished(view: WebView, url: String?) {
                    progress.visibility = View.GONE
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
                        showError("A secure connection could not be established.\nاتصال امن برقرار نشد.")
                    }
                }

                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                    cancelFilePicker()
                    receiptDownloads.detach(view)
                    root.removeView(view)
                    view.destroy()
                    if (website === view) website = null
                    showError()
                    return true
                }
            }
            view.webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView, newProgress: Int) {
                    progress.progress = newProgress
                    if (newProgress == 100) progress.visibility = View.GONE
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
                }

                override fun onHideCustomView() = hideFullscreen()
            }
            receiptDownloads.attach(view, policy)
            view.setDownloadListener { url, _, _, _, _ ->
                if (receiptDownloads.handle(view, url)) return@setDownloadListener
                if (policy.canDownload(url)) openBrowser(url)
                else toast("Open this document from its website page.\nسند را از صفحه وب‌سایت باز کنید.")
            }
            root.addView(view, 0, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        } catch (_: RuntimeException) {
            website?.let { root.removeView(it); it.destroy() }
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

    private fun showError(message: String = "Unable to load the Attaie website. Check your connection and retry.\nوب‌سایت عطایی بارگذاری نشد. اتصال انترنت را بررسی و دوباره تلاش کنید.") {
        progress.visibility = View.GONE
        errorMessage.text = message
        errorPanel.visibility = View.VISIBLE
    }

    private fun hideFullscreen() {
        fullscreen?.let(root::removeView)
        fullscreen = null
        fullscreenResult?.onCustomViewHidden()
        fullscreenResult = null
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
        website?.let { receiptDownloads.detach(it); root.removeView(it); it.destroy() }
        website = null
        super.onDestroy()
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()
}
