package com.attaieproperties.v2

import androidx.compose.runtime.Composable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.viewinterop.AndroidView

/** Local, network-free previews of the real Android loading and recovery views. */
@Preview(name = "Website loading", widthDp = 360, heightDp = 740, showBackground = true)
@Composable
fun WebsiteLoadingPreview() {
    AndroidView(modifier = Modifier.fillMaxSize(), factory = { context ->
        WebsiteShellView(context, onRetry = {}, onOpenWebsite = {}).apply {
            render(WebsiteLoadState().updateProgress(35))
        }
    })
}

@Preview(name = "Connection recovery", widthDp = 360, heightDp = 740, showBackground = true)
@Composable
fun WebsiteRecoveryPreview() {
    AndroidView(modifier = Modifier.fillMaxSize(), factory = { context ->
        WebsiteShellView(context, onRetry = {}, onOpenWebsite = {}).apply {
            render(WebsiteLoadState().fail())
        }
    })
}

@Preview(name = "Dari large text landscape", locale = "fa", fontScale = 1.6f, widthDp = 640, heightDp = 360)
@Composable
fun WebsiteDariRecoveryPreview() {
    AndroidView(modifier = Modifier.fillMaxSize(), factory = { context ->
        WebsiteShellView(context, onRetry = {}, onOpenWebsite = {}).apply {
            render(WebsiteLoadState().fail(secure = true))
        }
    })
}
