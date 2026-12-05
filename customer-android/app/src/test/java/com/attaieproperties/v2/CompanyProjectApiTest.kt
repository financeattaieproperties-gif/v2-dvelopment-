package com.attaieproperties.v2

import kotlinx.coroutines.test.runTest
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Protocol
import okhttp3.Request
import okhttp3.Response
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.ArrayDeque

class CompanyProjectApiTest {
    private val requests = mutableListOf<Request>()
    private val replies = ArrayDeque<Pair<Int, String>>()
    private val api = CompanyProjectApi(
        "https://attaieproperties.com/".toHttpUrl(),
        CustomerTransport(OkHttpClient.Builder().addInterceptor { chain ->
            val request = chain.request()
            requests += request
            val (code, body) = replies.removeFirst()
            Response.Builder().request(request).protocol(Protocol.HTTP_1_1)
                .code(code).message("Fixture").body(body.toResponseBody()).build()
        }.build())
    )

    @Test fun projectsIncludeEveryPage() = runTest {
        replies += 200 to page(1..100)
        replies += 200 to page(101..101)

        val projects = api.projects()

        assertEquals(101, projects.size)
        assertEquals((1..101).toList(), projects.map { it.id })
        assertEquals(listOf(
            "https://attaieproperties.com/api/get-projects.php?page=1&limit=100",
            "https://attaieproperties.com/api/get-projects.php?page=2&limit=100"
        ), requests.map { it.url.toString() })
        requests.forEach(::assertPublicGet)
    }

    @Test fun shortEmptyPageConfirmsCatalogWithExactlyOneFullPage() = runTest {
        replies += 200 to page(1..100)
        replies += 200 to "[]"

        assertEquals(100, api.projects().size)
        assertEquals(2, requests.size)
    }

    @Test fun projectsRejectRepeatedIdsAcrossPages() = runTest {
        replies += 200 to page(1..100)
        replies += 200 to page(100..100)

        assertTrue(runCatching { api.projects() }.isFailure)
        assertEquals(2, requests.size)
    }

    @Test fun projectsRejectOverLimitPage() = runTest {
        replies += 200 to page(1..101)

        assertTrue(runCatching { api.projects() }.isFailure)
        assertEquals(1, requests.size)
    }

    @Test fun projectsFailWhenCompletenessWouldRequirePageTwentyOne() = runTest {
        for (page in 0 until 20) {
            replies += 200 to page((page * 100 + 1)..(page * 100 + 100))
        }

        assertTrue(runCatching { api.projects() }.isFailure)
        assertEquals(20, requests.size)
        assertEquals("20", requests.last().url.queryParameter("page"))
    }

    @Test fun detailUsesRequestedIdAndMapsPublicFields() = runTest {
        replies += 200 to """
            {
              "id":2,"name":"Fixture Tower","location":"Kabul","description":"Fixture description",
              "status":"Under Construction","delivery_date":"2028-05-30",
              "total_units":9,"available_units":0,"image_url":"/uploads/tower.jpg",
              "gallery_images":["uploads/gallery.jpg","https://images.example.invalid/tower.jpg","/uploads/tower.jpg"],
              "masterplan_image":"uploads/tower-plan.png"
            }
        """.trimIndent()

        val project = api.project(2)

        assertEquals(CompanyProject(
            2, "Fixture Tower", "Kabul", "Fixture description", "Under Construction", "2028-05-30", 9, 0,
            listOf(
                "https://attaieproperties.com/uploads/tower.jpg",
                "https://attaieproperties.com/uploads/gallery.jpg",
                "https://images.example.invalid/tower.jpg"
            ),
            "https://attaieproperties.com/uploads/tower-plan.png"
        ), project)
        val request = requests.single()
        assertEquals("https://attaieproperties.com/api/get-project.php?id=2", request.url.toString())
        assertPublicGet(request)
    }

    @Test fun absentProjectFieldsStayUnknownAndInvalidMediaIsDropped() = runTest {
        replies += 200 to """
            {
              "id":2,"name":"Fixture Tower","location":null,"description":null,"status":"Unfamiliar",
              "delivery_date":null,"total_units":null,"image_url":"http://images.example.invalid/tower.jpg",
              "gallery_images":["javascript:alert(1)","file:///tmp/photo.jpg","https://user@images.example.invalid/photo.jpg",
                "//user:password@images.example.invalid/photo.jpg","https://@images.example.invalid/photo.jpg",
                null,17,"/uploads/valid.jpg"],
              "masterplan_image":"https://user@images.example.invalid/plan.jpg"
            }
        """.trimIndent()

        val project = api.project(2)

        assertEquals("Unknown", project.status)
        assertEquals("", project.description)
        assertEquals("", project.location)
        assertNull(project.deliveryDate)
        assertNull(project.totalUnits)
        assertNull(project.availableUnits)
        assertNull(project.masterplanUrl)
        assertEquals(listOf("https://attaieproperties.com/uploads/valid.jpg"), project.images)
    }

    @Test fun projectListParsesLegacyJsonStringGallery() = runTest {
        replies += 200 to """[{"id":2,"name":"Fixture Tower","gallery_images":"[\"/uploads/encoded.jpg\"]"}]"""

        assertEquals(listOf("https://attaieproperties.com/uploads/encoded.jpg"), api.projects().single().images)
    }

    @Test fun rejectsMissingInvalidAndMismatchedProjectIds() = runTest {
        val invalidRows = listOf(
            """{"name":"Fixture Tower"}""",
            """{"id":null,"name":"Fixture Tower"}""",
            """{"id":0,"name":"Fixture Tower"}""",
            """{"id":-2,"name":"Fixture Tower"}""",
            """{"id":2.01,"name":"Fixture Tower"}""",
            """{"id":4294967298,"name":"Fixture Tower"}""",
            """{"id":"invalid","name":"Fixture Tower"}"""
        )
        for (row in invalidRows) {
            replies += 200 to row
            assertTrue("Invalid detail ID was accepted: $row", runCatching { api.project(2) }.isFailure)
            replies += 200 to "[$row]"
            assertTrue("Invalid list ID was accepted: $row", runCatching { api.projects() }.isFailure)
        }
        replies += 200 to """{"id":3,"name":"Another Fixture Tower"}"""
        assertTrue(runCatching { api.project(2) }.isFailure)
    }

    @Test fun nonpositiveRequestedIdsFailLocally() = runTest {
        for (id in listOf(0, -1)) assertTrue(runCatching { api.project(id) }.exceptionOrNull() is IllegalArgumentException)

        assertTrue(requests.isEmpty())
    }

    @Test fun project404RemainsAnUnavailableFailure() = runTest {
        replies += 404 to """{"error":"Not found"}"""

        val error = runCatching { api.project(2) }.exceptionOrNull() as? CustomerApiException

        assertEquals(404, error?.status)
        assertPublicGet(requests.single())
        assertFalse(requests.single().url.queryParameterNames.contains("token"))
    }

    private fun page(ids: IntRange) = ids.joinToString(",", "[", "]") { id ->
        """{"id":$id,"name":"Fixture project $id"}"""
    }

    private fun assertPublicGet(request: Request) {
        assertEquals("GET", request.method)
        assertNull(request.header("Authorization"))
        assertNull(request.header("Cookie"))
        assertNull(request.body)
    }
}
