package com.attaieproperties.v2

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.URI
import java.net.URISyntaxException
import java.util.UUID

/** Company inventory is deliberately independent of customer listing IDs and authentication. */
internal data class WebsiteListing(
    val key: String, val title: String, val location: String, val description: String,
    val category: String, val status: String, val deal: String, val price: String,
    val currency: String, val beds: String, val baths: String, val area: String,
    val floor: String, val images: List<String>, val reference: String,
    val projectId: Int? = null
)

internal data class WebsiteInquiryDraft(
    val listingKey: String, val propertyName: String, val name: String, val email: String,
    val phone: String, val message: String, val requestId: String = UUID.randomUUID().toString()
) {
    fun valid(): Boolean = Regex("(property|unit):[1-9][0-9]*").matches(listingKey) &&
        name.trim().length in 2..255 && email.trim().length <= 255 &&
        Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+").matches(email.trim()) &&
        phone.trim().length <= 50 && phone.count(Char::isDigit) in 8..15 &&
        phone.all { it.isDigit() || it in "+()- " } && message.trim().length in 5..15000 &&
        propertyName.isNotBlank() && propertyName.length <= 255 &&
        runCatching { UUID.fromString(requestId).toString() == requestId }.getOrDefault(false)
}

internal data class WebsiteInquiryReceipt(val reference: String, val submittedAt: String, val propertyName: String)

internal interface WebsiteCatalogService {
    suspend fun catalog(): List<WebsiteListing>
    suspend fun inquire(draft: WebsiteInquiryDraft): WebsiteInquiryReceipt
}

internal class WebsiteCatalogApi(base: HttpUrl, private val transport: CustomerTransport) : WebsiteCatalogService {
    private val origin = base.newBuilder().encodedPath("/").query(null).fragment(null).build()

    init { require(base.isHttps && base.username.isEmpty() && base.password.isEmpty()) }

    override suspend fun catalog(): List<WebsiteListing> {
        val properties = transport.requestValue(origin.resolve("api/get-properties.php")!!) as? JSONArray
            ?: throw IOException("Invalid website inventory response.")
        val items = properties.objects().map { listing(it, unit = false) }.toMutableList()
        val unitKeys = mutableSetOf<String>()
        var expectedTotal: Int? = null
        for (page in 1..20) {
            val url = origin.resolve("api/get-project-units.php")!!.newBuilder()
                .addQueryParameter("all", "1").addQueryParameter("page", page.toString())
                .addQueryParameter("limit", "100").build()
            val response = transport.request(url)
            val total = response.getInt("total")
            val units = response.getJSONArray("items").objects()
            val more = response.getBoolean("has_more")
            require(response.getInt("page") == page && response.getInt("limit") == 100 && total >= 0 &&
                (expectedTotal == null || expectedTotal == total) && units.size <= 100 && (!more || units.isNotEmpty())) {
                "Incomplete website apartment inventory."
            }
            expectedTotal = total
            for (unit in units) {
                val listing = listing(unit, unit = true)
                require(unitKeys.add(listing.key)) { "Duplicate apartment in website inventory." }
                items += listing
            }
            if (!more) {
                require(unitKeys.size == total) { "Incomplete website apartment inventory." }
                require(items.map { it.key }.distinct().size == items.size) { "Duplicate website listing." }
                return items
            }
            require(unitKeys.size < total) { "Invalid website inventory pagination." }
        }
        throw IOException("Website inventory exceeds the supported page limit.")
    }

    override suspend fun inquire(draft: WebsiteInquiryDraft): WebsiteInquiryReceipt {
        require(draft.valid()) { "Enter your name, valid email, phone and a brief message." }
        val unit = draft.listingKey.startsWith("unit:")
        val id = draft.listingKey.substringAfter(':')
        // Website lead IDs are strings. Prefix apartments exactly like the website inventory cards.
        val fields = json(
            "name" to draft.name.trim(), "email" to draft.email.trim(), "phone" to draft.phone.trim(),
            "message" to (if (unit) "Project apartment #$id\n" else "") + draft.message.trim(),
            "propertyId" to if (unit) "unit-$id" else id, "propertyName" to draft.propertyName,
            "clientRequestId" to draft.requestId
        )
        val result = transport.request(origin.resolve("api/submit-lead.php")!!, "POST", body = fields.jsonBody())
        val receiptId = result.opt("id")
        val positiveIntegerId = (receiptId is Int && receiptId > 0) || (receiptId is Long && receiptId > 0L)
        require(result.opt("success") == true && positiveIntegerId) { "Inquiry was not confirmed." }
        val receipt = result.getJSONObject("receipt")
        val reference = receipt.opt("reference") as? String
        val submittedAt = receipt.opt("submittedAt") as? String
        require(!reference.isNullOrBlank() && !submittedAt.isNullOrBlank() &&
            receipt.opt("customerName") == draft.name.trim() && receipt.opt("propertyName") == draft.propertyName) {
            "Invalid inquiry confirmation. Retry the same inquiry."
        }
        return WebsiteInquiryReceipt(reference, submittedAt, draft.propertyName)
    }

    private fun listing(row: JSONObject, unit: Boolean): WebsiteListing {
        val id = row.positiveCompanyId("id")
        val projectId = if (unit) row.positiveCompanyId("project_id") else null
        val title = row.text("title").ifBlank {
            require(unit) { "Website property title is missing." }
            row.text("project_name") + " — Unit " + row.getString("unit_number")
        }
        val status = row.getString("status")
        require(status in listOf("available", "pending", "reserved", "sold", "rented")) { "Unknown website listing status." }
        return WebsiteListing(
            "${if (unit) "unit" else "property"}:$id", title,
            row.text(if (unit) "project_location" else "location"), row.text("description"),
            if (unit) "Project Apartment" else row.text("type"), status,
            if (unit) "sale" else row.text("listing_type"), row.text("price"),
            row.text("currency"), row.text("beds"), row.text("baths"),
            row.text("area"), row.text("floor"), row.companyImages(origin),
            if (unit) listOf(row.text("project_name"), row.text("unit_number")).filter(String::isNotBlank).joinToString(" - ")
            else row.text("serial_number"), projectId
        )
    }

    private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }
}

internal fun JSONObject.companyInteger(name: String): Int? = opt(name)?.toString()?.toIntOrNull()

internal fun JSONObject.positiveCompanyId(name: String): Int =
    companyInteger(name)?.takeIf { it > 0 } ?: throw IOException("Invalid company inventory identifier.")

internal fun JSONObject.companyImages(origin: HttpUrl): List<String> = buildList {
    origin.resolveCompanyMedia(opt("image_url") as? String)?.let(::add)
    val gallery = when (val value = opt("gallery_images")) {
        is JSONArray -> value
        is String -> runCatching { JSONArray(value) }.getOrNull()
        else -> null
    }
    if (gallery != null) for (index in 0 until gallery.length()) {
        origin.resolveCompanyMedia(gallery.opt(index) as? String)?.let(::add)
    }
}.distinct()

internal fun HttpUrl.resolveCompanyMedia(value: String?): String? {
    val path = value?.trim()?.takeIf(String::isNotEmpty) ?: return null
    val uri = try {
        URI(path.replace(" ", "%20"))
    } catch (_: URISyntaxException) {
        return null
    }
    val absolute = toUri().resolve(uri)
    // Inspect the URI authority before OkHttp normalizes empty user information.
    if (!absolute.scheme.equals("https", ignoreCase = true) ||
        absolute.rawAuthority?.contains('@') != false
    ) return null
    return absolute.toString().toHttpUrlOrNull()
        ?.takeIf { it.isHttps && it.username.isEmpty() && it.password.isEmpty() }
        ?.toString()
}
