package com.attaieproperties.v2

import kotlinx.coroutines.test.runTest
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Protocol
import okhttp3.Request
import okhttp3.Response
import okhttp3.ResponseBody.Companion.toResponseBody
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.ArrayDeque

class WebsiteCatalogApiTest {
    private val requests = mutableListOf<Request>()
    private val replies = ArrayDeque<Pair<Int, String>>()
    private val api = WebsiteCatalogApi(
        "https://website.attaieproperties.com/customer-api/v1".toHttpUrl(),
        CustomerTransport(OkHttpClient.Builder().addInterceptor { chain ->
            requests += chain.request()
            val (code, body) = replies.removeFirst()
            Response.Builder().request(chain.request()).protocol(Protocol.HTTP_1_1)
                .code(code).message("Fixture").body(body.toResponseBody()).build()
        }.build())
    )

    @Test fun combinesPropertiesAndEveryApartmentPageWithSeparateIds() = runTest {
        replies += 200 to """[{"id":7,"title":"House","location":"Kabul","price":125000.50,"currency":"USD","status":"available","listing_type":"sale","image_url":"/uploads/house.jpg"}]"""
        replies += 200 to unitPage(1, true, 7)
        replies += 200 to unitPage(2, false, 8)
        val items = api.catalog()
        assertEquals(listOf("property:7", "unit:7", "unit:8"), items.map { it.key })
        assertEquals(0, "125000.50".toBigDecimal().compareTo(items[0].price.toBigDecimal()))
        assertEquals("https://website.attaieproperties.com/uploads/house.jpg", items[0].images.single())
        assertEquals("/api/get-properties.php", requests[0].url.encodedPath)
        assertEquals("1", requests[1].url.queryParameter("all"))
        assertEquals("2", requests[2].url.queryParameter("page"))
        assertTrue(requests.all { it.method == "GET" && it.body == null })
        assertTrue(requests.all { it.header("Authorization") == null && it.header("Cookie") == null })
    }

    @Test fun missingListingValuesStayUnknown() = runTest {
        replies += 200 to """
            [{"id":7,"title":"House","status":"available","price":null,"beds":null,"baths":null,"area":null}]
        """.trimIndent()
        replies += 200 to """
            {"items":[{"id":7,"project_id":2,"project_name":"Tower","unit_number":"A7","status":"available",
                "price":null,"beds":null,"baths":null,"area":null,"currency":null}],
                "page":1,"limit":100,"total":1,"has_more":false}
        """.trimIndent()

        val items = api.catalog()

        assertEquals(listOf("property:7", "unit:7"), items.map { it.key })
        items.forEach { listing ->
            assertEquals("", listing.price)
            assertEquals("", listing.beds)
            assertEquals("", listing.baths)
            assertEquals("", listing.area)
            assertEquals("", listing.currency)
        }
    }

    @Test fun catalogRejectsMalformedPropertyAndApartmentIds() = runTest {
        for (id in listOf("0", "-7", "7.5", "4294967303", "null")) {
            replies += 200 to """[{"id":$id,"title":"House","status":"available"}]"""
            replies += 200 to emptyUnitPage()
            assertTrue("Invalid property ID was accepted: $id", runCatching { api.catalog() }.isFailure)
            replies.clear()

            replies += 200 to "[]"
            replies += 200 to singleUnitPage(id = id)
            assertTrue("Invalid unit ID was accepted: $id", runCatching { api.catalog() }.isFailure)
        }
    }

    @Test fun catalogRejectsMalformedApartmentProjectId() = runTest {
        for (id in listOf("0", "-2", "2.5", "4294967298", "null")) {
            replies += 200 to "[]"
            replies += 200 to singleUnitPage(projectId = id)
            assertTrue("Invalid project ID was accepted: $id", runCatching { api.catalog() }.isFailure)
        }
    }

    @Test fun catalogResolvesOnlySafeMediaStrings() = runTest {
        replies += 200 to """
            [{"id":7,"title":"House","status":"available","image_url":"/uploads/house.jpg",
            "gallery_images":[null,12,"http://media.example.invalid/house.jpg","javascript:alert(1)",
                "https://user@media.example.invalid/house.jpg","https://@media.example.invalid/house.jpg",
                "uploads/house.jpg","https://media.example.invalid/detail.jpg"]}]
        """.trimIndent()
        replies += 200 to emptyUnitPage()

        assertEquals(listOf(
            "https://website.attaieproperties.com/uploads/house.jpg",
            "https://media.example.invalid/detail.jpg"
        ), api.catalog().single().images)
    }

    @Test fun sendsWebsiteLeadAndRetainsSamePayloadOnAmbiguousRetry() = runTest {
        val draft = WebsiteInquiryDraft("property:7", "House", "Synthetic Buyer", "buyer@example.invalid", "+93700000000", "Please contact me.")
        replies += 503 to """{"error":"Unavailable"}"""
        assertTrue(runCatching { api.inquire(draft) }.isFailure)
        replies += 200 to receipt()
        assertEquals("INQ-FIXTURE", api.inquire(draft).reference)
        fun payload(index: Int) = JSONObject(okio.Buffer().also { requests[index].body!!.writeTo(it) }.readUtf8())
        assertEquals(payload(0).toString(), payload(1).toString())
        assertEquals(draft.requestId, payload(1).getString("clientRequestId"))
        assertEquals("7", payload(1).getString("propertyId"))
        assertEquals("buyer@example.invalid", payload(1).getString("email"))
        assertTrue(requests.all { it.url.encodedPath == "/api/submit-lead.php" && it.method == "POST" })
    }

    @Test fun unitInquiryUsesWebsiteApartmentLabelAndPrefixedId() = runTest {
        replies += 200 to receipt("Tower - A7")
        api.inquire(WebsiteInquiryDraft("unit:7", "Tower - A7", "Synthetic Buyer", "buyer@example.invalid", "+93700000000", "Please contact me."))
        val body = JSONObject(okio.Buffer().also { requests.single().body!!.writeTo(it) }.readUtf8())
        assertEquals("unit-7", body.getString("propertyId"))
        assertEquals("Tower - A7", body.getString("propertyName"))
        assertTrue(body.getString("message").contains("Project apartment #7"))
    }

    @Test fun incompleteInventoryFailsInsteadOfShowingPartialSuccess() = runTest {
        replies += 200 to "[]"
        replies += 200 to unitPage(1, false, 7)
        assertTrue(runCatching { api.catalog() }.isFailure)
    }

    @Test fun falseOrMalformedConfirmationNeverReportsSent() = runTest {
        val draft = WebsiteInquiryDraft("property:7", "House", "Synthetic Buyer", "buyer@example.invalid", "+93700000000", "Please contact me.")
        for (body in listOf("{}", """{"success":false}""", """{"success":true,"id":1,"receipt":{}}""", receipt("Wrong property"))) {
            replies += 200 to body
            assertTrue(runCatching { api.inquire(draft) }.isFailure)
        }
    }

    @Test fun invalidContactOrCustomerIdentifierNeverSendsRequest() = runTest {
        for (draft in listOf(
            WebsiteInquiryDraft("property:7", "House", "Buyer", "invalid", "0700000000", "Hello there"),
            WebsiteInquiryDraft("customer:7", "House", "Buyer", "buyer@example.invalid", "0700000000", "Hello there")
        )) assertTrue(runCatching { api.inquire(draft) }.isFailure)
        assertTrue(requests.isEmpty())
    }

    private fun emptyUnitPage() = """{"items":[],"page":1,"limit":100,"total":0,"has_more":false}"""

    private fun singleUnitPage(id: String = "7", projectId: String = "2") = """
        {"items":[{"id":$id,"project_id":$projectId,"project_name":"Tower","unit_number":"A7","status":"available"}],
         "page":1,"limit":100,"total":1,"has_more":false}
    """.trimIndent()

    private fun unitPage(page: Int, more: Boolean, id: Int) = """{"items":[{"id":$id,"project_id":2,"project_name":"Tower","unit_number":"A$id","status":"available","price":null,"currency":"USD"}],"page":$page,"limit":100,"total":2,"has_more":$more}"""
    private fun receipt(property: String = "House") = """{"success":true,"id":11,"receipt":{"reference":"INQ-FIXTURE","submittedAt":"2026-12-01T00:00:00Z","customerName":"Synthetic Buyer","propertyName":"$property"}}"""
}
