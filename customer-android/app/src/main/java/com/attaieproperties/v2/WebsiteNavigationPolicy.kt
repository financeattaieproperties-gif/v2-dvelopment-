package com.attaieproperties.v2

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import java.net.URI
import java.net.URLDecoder
import java.util.Locale

internal enum class WebsiteDestination { IN_APP, CUSTOMER_PORTAL, EXTERNAL, BLOCKED }

/** Only the configured company origin enters the embedded website.
 * Customer authentication and private downloads remain in the browser's website session.
 */
internal class WebsiteNavigationPolicy(homeUrl: String) {
    private val origin: HttpUrl = requireNotNull(webUrl(homeUrl)) { "Website home must be an absolute HTTPS URL." }
        .also {
            require(it.encodedPath == "/" && it.query == null && it.fragment == null) {
                "Website home must be an HTTPS origin without a path, query or fragment."
            }
            require(URI(homeUrl).rawPath.orEmpty() in listOf("", "/")) {
                "Website home must use the origin root."
            }
        }

    val homeUrl: String = origin.toString()

    private val trustedHosts: Set<String> = if (origin.host in MAIN_HOSTS) MAIN_HOSTS else setOf(origin.host)

    fun destination(url: String): WebsiteDestination {
        val uri = safeUri(url) ?: return WebsiteDestination.BLOCKED
        if (uri.scheme.equals("https", ignoreCase = true)) {
            val web = webUrl(url) ?: return WebsiteDestination.BLOCKED
            if (web.host in trustedHosts && web.port != origin.port) return WebsiteDestination.BLOCKED
            if (!matchesOrigin(web)) {
                return if (web.port == 443) WebsiteDestination.EXTERNAL else WebsiteDestination.BLOCKED
            }
            val path = normalizedPath(web)?.lowercase(Locale.ROOT) ?: return WebsiteDestination.BLOCKED
            return if (path == "/customer" || path.startsWith("/customer/") ||
                path == "/workspace" || path.startsWith("/workspace/")
            ) {
                WebsiteDestination.CUSTOMER_PORTAL
            } else {
                WebsiteDestination.IN_APP
            }
        }
        return if (safeContactUri(uri)) WebsiteDestination.EXTERNAL else WebsiteDestination.BLOCKED
    }

    fun isTrusted(url: String): Boolean = webUrl(url)?.let(::matchesOrigin) == true

    fun canDownload(url: String): Boolean = destination(url) == WebsiteDestination.IN_APP

    private fun matchesOrigin(url: HttpUrl): Boolean =
        url.isHttps && url.host in trustedHosts && url.port == origin.port

    /** Decode path segments once, then collapse separators/dots exactly for portal classification.
     * Nested path escapes are ambiguous across proxy/router decoding layers, so fail closed.
     */
    private fun normalizedPath(url: HttpUrl): String? {
        val segments = mutableListOf<String>()
        for (segment in url.pathSegments) {
            if (NESTED_ESCAPE.containsMatchIn(segment)) return null
            for (part in segment.replace('\\', '/').split('/')) {
                when (part) {
                    "", "." -> Unit
                    ".." -> if (segments.isNotEmpty()) segments.removeAt(segments.lastIndex)
                    else -> segments += part
                }
            }
        }
        return "/" + segments.joinToString("/")
    }

    private fun safeContactUri(uri: URI): Boolean {
        if (uri.rawFragment != null || uri.rawUserInfo != null || uri.port != -1) return false
        return when (uri.scheme?.lowercase(Locale.ROOT)) {
            "tel" -> uri.isOpaque && TELEPHONE.matches(decode(uri.rawSchemeSpecificPart) ?: return false)
            "mailto" -> {
                val address = decode(uri.rawSchemeSpecificPart.substringBefore('?')) ?: return false
                uri.isOpaque && EMAIL.matches(address)
            }
            "geo" -> {
                val coordinates = uri.rawSchemeSpecificPart.substringBefore('?').split(',')
                uri.isOpaque && coordinates.size in 2..3 &&
                    coordinates[0].toDoubleOrNull()?.let { it.isFinite() && it in -90.0..90.0 } == true &&
                    coordinates[1].toDoubleOrNull()?.let { it.isFinite() && it in -180.0..180.0 } == true &&
                    (coordinates.size == 2 || coordinates[2].toDoubleOrNull()?.isFinite() == true)
            }
            "whatsapp" -> {
                if (uri.host != "send" || uri.rawPath.orEmpty() !in listOf("", "/")) return false
                val fields = uri.rawQuery.orEmpty().split('&').filter(String::isNotEmpty).map {
                    val key = decode(it.substringBefore('=')) ?: return false
                    val value = decode(it.substringAfter('=', "")) ?: return false
                    key to value
                }
                fields.isNotEmpty() && fields.all { it.first in setOf("phone", "text") } &&
                    fields.count { it.first == "phone" } <= 1 &&
                    fields.filter { it.first == "phone" }.all { PHONE.matches(it.second) }
            }
            else -> false
        }
    }

    private companion object {
        val MAIN_HOSTS = setOf("attaieproperties.com", "www.attaieproperties.com")
        val NESTED_ESCAPE = Regex("%[0-9a-fA-F]{2}")
        val ENCODED_CONTROL = Regex("%(?:00|0a|0d)", RegexOption.IGNORE_CASE)
        val TELEPHONE = Regex("[+]?[0-9][0-9().*# -]{2,30}")
        val PHONE = Regex("[+]?[0-9]{5,20}")
        val EMAIL = Regex("[^\\s<>@]+@[^\\s<>@]+\\.[^\\s<>@]+")

        fun safeUri(value: String): URI? {
            if (value.isBlank() || value != value.trim() || value.any { it.code < 32 || it.code == 127 } ||
                ENCODED_CONTROL.containsMatchIn(value)
            ) return null
            return runCatching { URI(value) }.getOrNull()?.takeIf { it.isAbsolute }
        }

        fun webUrl(value: String): HttpUrl? {
            val uri = safeUri(value) ?: return null
            if (!uri.scheme.equals("https", ignoreCase = true) || uri.isOpaque ||
                uri.rawAuthority == null || uri.rawUserInfo != null
            ) return null
            return value.toHttpUrlOrNull()?.takeIf {
                it.isHttps && it.username.isEmpty() && it.password.isEmpty()
            }
        }

        fun decode(value: String): String? = runCatching {
            URLDecoder.decode(value.replace("+", "%2B"), "UTF-8")
        }.getOrNull()?.takeIf { text -> text.none { it.code < 32 || it.code == 127 } }
    }
}
