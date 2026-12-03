package com.attaieproperties.v2

import org.junit.Assert.*
import org.junit.Test

class WebsiteLoadStateTest {
    @Test fun firstPageHasLoadingFeedbackUntilContentIsReady() {
        val loading = WebsiteLoadState().updateProgress(45)
        assertTrue(loading.showLoading)
        assertTrue(loading.showProgress)
        assertEquals(45, loading.progress)
        val ready = loading.finish()
        assertFalse(ready.showLoading)
        assertFalse(ready.showProgress)
        assertTrue(ready.hasVisiblePage)
    }

    @Test fun navigationKeepsThePreviousPageWhileShowingProgress() {
        val navigating = WebsiteLoadState().finish().start().updateProgress(30)
        assertFalse(navigating.showLoading)
        assertTrue(navigating.showProgress)
        assertTrue(navigating.hasVisiblePage)
    }

    @Test fun terminalCallbacksCannotDismissRecoveryAfterFailure() {
        val failed = WebsiteLoadState().fail().updateProgress(100).finish()
        assertTrue(failed.hasError)
        assertFalse(failed.showLoading)
        assertFalse(failed.showProgress)
    }

    @Test fun retryShowsLoadingAgainAfterAnErrorOnAnExistingPage() {
        val retry = WebsiteLoadState().finish().start().fail().start()
        assertFalse(retry.hasError)
        assertTrue(retry.showLoading)
        assertTrue(retry.showProgress)
        assertFalse(retry.hasVisiblePage)
        assertEquals(0, retry.progress)
    }

    @Test fun secureConnectionFailureRetainsItsSpecificRecoveryMessage() {
        val failed = WebsiteLoadState().fail(secure = true).finish()
        assertEquals(WebsiteLoadPhase.SECURITY_ERROR, failed.phase)
        assertTrue(failed.hasError)
    }

    @Test fun tlsCancellationFollowedByNetworkErrorKeepsSecureRecovery() {
        val failed = WebsiteLoadState().fail(secure = true).fail().updateProgress(100).finish()
        assertEquals(WebsiteLoadPhase.SECURITY_ERROR, failed.phase)
        assertTrue(failed.hasError)
    }

    @Test fun firstLoadFailureCanRetryAndReachContent() {
        val retry = WebsiteLoadState().fail().start()
        assertTrue(retry.showLoading)
        assertFalse(retry.hasError)
        assertTrue(retry.finish().hasVisiblePage)
    }

    @Test fun aNewAttemptClearsThePreviousSecurityError() {
        val ready = WebsiteLoadState().fail(secure = true).start().finish()
        assertFalse(ready.hasError)
        assertFalse(ready.showLoading)
        assertTrue(ready.hasVisiblePage)
    }

    @Test fun progressIsBoundedAndCannotReviveCompletedLoading() {
        assertEquals(0, WebsiteLoadState().updateProgress(-5).progress)
        assertEquals(100, WebsiteLoadState().updateProgress(200).progress)
        val ready = WebsiteLoadState().finish().updateProgress(20)
        assertFalse(ready.showProgress)
        assertEquals(100, ready.progress)
    }
}
