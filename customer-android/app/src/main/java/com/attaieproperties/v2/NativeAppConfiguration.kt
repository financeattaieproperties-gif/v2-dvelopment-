package com.attaieproperties.v2

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import java.net.URI
import java.net.URISyntaxException

internal data class NativeAppConfiguration(
    val companyOrigin: HttpUrl,
    val customerApiBase: HttpUrl
) {
    fun companyUrl(path: String): HttpUrl {
        val url = requireNotNull(companyOrigin.resolve(path)) { "Invalid company website link." }
        require(
            url.isHttps && url.host == companyOrigin.host && url.port == companyOrigin.port &&
                url.username.isEmpty() && url.password.isEmpty()
        ) { "Company website links must stay on the configured origin." }
        return url
    }
}

internal fun parseNativeAppConfiguration(
    websiteHome: String,
    customerApiBase: String
): Result<NativeAppConfiguration> = runCatching {
    NativeAppConfiguration(
        parseHttpsEndpoint(websiteHome, "Company website URL", "", "/"),
        parseHttpsEndpoint(customerApiBase, "Customer API URL", "/customer-api/v1", "/customer-api/v1/")
    )
}

internal fun configuredNativeAppConfiguration(): Result<NativeAppConfiguration> =
    parseNativeAppConfiguration(BuildConfig.WEBSITE_HOME_URL, BuildConfig.CUSTOMER_API_BASE_URL)

private fun parseHttpsEndpoint(value: String, label: String, vararg allowedPaths: String): HttpUrl {
    val uri = try {
        URI(value)
    } catch (_: URISyntaxException) {
        throw IllegalArgumentException("$label must be an absolute HTTPS URL.")
    }
    require(uri.scheme.equals("https", ignoreCase = true) && uri.host != null) {
        "$label must be an absolute HTTPS URL."
    }
    require(uri.rawUserInfo == null && uri.rawQuery == null && uri.rawFragment == null) {
        "$label must omit credentials, queries and fragments."
    }
    // Check the supplied path before OkHttp normalizes dot segments.
    require(uri.rawPath in allowedPaths) { "$label has an unexpected path." }
    return requireNotNull(value.toHttpUrlOrNull()) { "$label must be a valid HTTPS URL." }
}
