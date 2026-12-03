package com.attaieproperties.v2

internal enum class WebsiteLoadPhase { LOADING, CONTENT, ERROR, SECURITY_ERROR }

/** Loading feedback is independent of WebView's navigation and authentication policy. */
internal data class WebsiteLoadState(
    val phase: WebsiteLoadPhase = WebsiteLoadPhase.LOADING,
    val hasVisiblePage: Boolean = false,
    val progress: Int = 0
) {
    val hasError get() = phase == WebsiteLoadPhase.ERROR || phase == WebsiteLoadPhase.SECURITY_ERROR
    val showLoading get() = phase == WebsiteLoadPhase.LOADING && !hasVisiblePage
    val showProgress get() = phase == WebsiteLoadPhase.LOADING

    fun start() = WebsiteLoadState(hasVisiblePage = hasVisiblePage && !hasError)
    fun updateProgress(value: Int) = if (showProgress) copy(progress = value.coerceIn(0, 100)) else this

    // WebView can report progress/finish after its main-frame error callback.
    // Only an explicit new navigation or Retry can leave recovery.
    fun finish() = if (hasError) this else copy(
        phase = WebsiteLoadPhase.CONTENT, hasVisiblePage = true, progress = 100
    )

    fun fail(secure: Boolean = false) = copy(
        phase = if (secure || phase == WebsiteLoadPhase.SECURITY_ERROR) WebsiteLoadPhase.SECURITY_ERROR else WebsiteLoadPhase.ERROR,
        hasVisiblePage = false
    )
}
