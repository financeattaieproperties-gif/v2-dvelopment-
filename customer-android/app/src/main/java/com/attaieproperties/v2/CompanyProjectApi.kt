package com.attaieproperties.v2

import okhttp3.HttpUrl
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException

internal data class CompanyProject(
    val id: Int,
    val name: String,
    val location: String,
    val description: String,
    val status: String,
    val deliveryDate: String?,
    val totalUnits: Int?,
    val availableUnits: Int?,
    val images: List<String>,
    val masterplanUrl: String?
)

internal interface CompanyProjectService {
    suspend fun projects(): List<CompanyProject>
    suspend fun project(id: Int): CompanyProject
}

internal class CompanyProjectApi(
    private val origin: HttpUrl,
    private val transport: CustomerTransport
) : CompanyProjectService {
    init {
        require(origin.isHttps && origin.username.isEmpty() && origin.password.isEmpty() &&
            origin.encodedPath == "/" && origin.query == null && origin.fragment == null
        ) { "Expected an HTTPS company website origin." }
    }

    override suspend fun projects(): List<CompanyProject> {
        val projects = mutableListOf<CompanyProject>()
        val ids = mutableSetOf<Int>()
        val endpoint = origin.resolve("/api/get-projects.php")!!
        for (page in 1..MAX_PAGES) {
            val url = endpoint.newBuilder()
                .addQueryParameter("page", page.toString())
                .addQueryParameter("limit", PAGE_SIZE.toString())
                .build()
            val rows = transport.requestValue(url) as? JSONArray
                ?: throw IOException("Invalid company projects response.")
            if (rows.length() > PAGE_SIZE) throw IOException("Invalid company projects page size.")
            for (index in 0 until rows.length()) {
                val project = parseProject(rows.getJSONObject(index))
                if (!ids.add(project.id)) throw IOException("Duplicate company project in inventory.")
                projects += project
            }
            if (rows.length() < PAGE_SIZE) return projects
        }
        throw IOException("Company projects exceed the supported page limit.")
    }

    override suspend fun project(id: Int): CompanyProject {
        require(id > 0) { "The company project ID must be positive." }
        val url = origin.resolve("/api/get-project.php")!!.newBuilder()
            .addQueryParameter("id", id.toString())
            .build()
        val project = parseProject(transport.request(url))
        if (project.id != id) throw IOException("The service returned a different company project.")
        return project
    }

    private fun parseProject(row: JSONObject): CompanyProject {
        val id = row.positiveCompanyId("id")
        val name = (row.opt("name") as? String)?.takeIf(String::isNotBlank)
            ?: throw IOException("Company project name is missing.")
        val status = row.opt("status") as? String
        return CompanyProject(
            id = id,
            name = name,
            location = (row.opt("location") as? String).orEmpty(),
            description = (row.opt("description") as? String).orEmpty(),
            status = PROJECT_STATUSES.firstOrNull { it.equals(status?.trim(), ignoreCase = true) } ?: "Unknown",
            deliveryDate = (row.opt("delivery_date") as? String)?.takeIf(String::isNotBlank),
            totalUnits = row.companyInteger("total_units")?.takeIf { it >= 0 },
            availableUnits = row.companyInteger("available_units")?.takeIf { it >= 0 },
            images = row.companyImages(origin),
            masterplanUrl = origin.resolveCompanyMedia(row.opt("masterplan_image") as? String)
        )
    }

    private companion object {
        const val PAGE_SIZE = 100
        const val MAX_PAGES = 20
        val PROJECT_STATUSES = listOf("Coming Soon", "In Progress", "Sold Out", "Under Construction", "Ready")
    }
}
