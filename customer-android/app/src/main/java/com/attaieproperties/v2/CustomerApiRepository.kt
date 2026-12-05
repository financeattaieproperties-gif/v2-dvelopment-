package com.attaieproperties.v2

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import okhttp3.HttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.security.MessageDigest
import java.util.Locale
import java.util.UUID

internal fun customerWebsiteUrl(path: String): String =
    configuredNativeAppConfiguration().getOrThrow().companyUrl(path).toString()

internal fun configuredCustomerRepository(context: Context): AttaieRepository {
    val config = configuredNativeAppConfiguration().getOrNull() ?: return UnconfiguredAttaieRepository()
    val apiKey = BuildConfig.FIREBASE_WEB_API_KEY
    val projectId = BuildConfig.FIREBASE_PROJECT_ID
    if (apiKey.isBlank() || !Regex("[a-z][a-z0-9-]+").matches(projectId)) {
        return UnconfiguredAttaieRepository()
    }
    val transport = CustomerTransport(customerHttpClient())
    val app = context.applicationContext
    return CustomerApiRepository(
        app, config.customerApiBase, transport,
        FirebaseCustomerAuth(transport, EncryptedRefreshTokenStore(app, projectId), apiKey, projectId)
    )
}

internal class CustomerApiRepository(
    private val context: Context,
    private val base: HttpUrl,
    private val transport: CustomerTransport,
    private val auth: FirebaseCustomerAuth
) : AttaieRepository {
    override val usesEmailVerification = true
    override val invalidatedSessions = auth.invalidatedSessions
    private val mutations = Mutex()
    private val registrationLock = Any()
    private var registrationPhone: Pair<String, String>? = null
    private val listingPreparations = mutableMapOf<String, PreparedListing>()
    private val agencyPreparations = mutableMapOf<String, PreparedAgency>()
    private val retryKeys = mutableMapOf<String, String>()

    private data class PreparedListing(val fields: String, val sourceVersion: Int, val saved: PropertyListing)
    private data class PreparedAgency(val fields: String, val sourceVersion: Int, val saved: AgencyApplication)

    override fun invalidateSession() {
        try {
            auth.clear()
        } finally {
            synchronized(registrationLock) { registrationPhone = null }
        }
    }

    override suspend fun signOut(sessionToken: String) = customerResult {
        // Local Firebase sign-out is synchronous so an older request cannot restore this session.
        if (runCatching { auth.current().handle }.getOrNull() == sessionToken) invalidateSession()
    }

    override suspend fun restoreSession() = customerResult { auth.restore()?.let { session(it) } }

    override suspend fun signIn(identifier: String, password: String, rememberMe: Boolean) =
        customerResult { session(auth.signIn(identifier, password, rememberMe, create = false)) }

    override suspend fun createAccount(form: RegisterFormState) = customerResult {
        val active = auth.signIn(form.email.trim(), form.password, remember = true, create = true)
        synchronized(registrationLock) {
            auth.ensureCurrent(active)
            registrationPhone = active.handle to form.phone.trim()
        }
        auth.saveDisplayName(active, form.fullName.trim())
        // The verification screen supports retrying a failed initial send.
        try {
            auth.verifyEmail(active)
        } catch (_: IOException) {
            auth.ensureCurrent(active)
        }
        session(active)
    }

    override suspend fun verifyAccount(userId: String, code: String, isOtp: Boolean) = customerResult {
        require(!isOtp) { "Open the verification link in your email first." }
        session(auth.token(auth.current(userId), force = true))
    }

    override suspend fun resendVerification(userId: String, isOtp: Boolean) = customerResult {
        require(!isOtp) { "Verification uses a link sent to your email." }
        auth.verifyEmail(auth.current(userId))
    }

    override suspend fun requestPasswordReset(identifier: String) = customerResult { auth.resetPassword(identifier) }

    override suspend fun selectAccountType(ownerId: String, fullName: String, phone: String, type: AccountType) = customerResult {
        val active = auth.current(ownerId)
        val profile = objectData(
            "profile", "PUT", active,
            json("fullName" to fullName, "phone" to phone, "accountType" to if (type == AccountType.AGENCY) "company" else "individual")
        )
        profile.toSession(active)
    }

    override suspend fun updateCustomerProfile(ownerId: String, fullName: String, phone: String) = customerResult {
        val active = auth.current(ownerId)
        objectData("profile", "PUT", active, json("fullName" to fullName, "phone" to phone)).toSession(active)
    }

    override suspend fun requestEmailChange(ownerId: String, email: String) =
        customerResult { auth.changeEmail(auth.current(ownerId), email) }

    private suspend fun session(active: FirebaseIdentity): AuthSession = try {
        objectData("profile", active = active).toSession(active)
    } catch (error: CustomerApiException) {
        if (error.code != "PROFILE_REQUIRED") throw error
        val firebase = auth.lookup(active)
        val phone = synchronized(registrationLock) { registrationPhone?.takeIf { it.first == active.handle }?.second.orEmpty() }
        AuthSession(
            active.uid, active.handle, firebase.text("displayName"), firebase.getString("email"), phone,
            AccountType.INDIVIDUAL, firebase.optBoolean("emailVerified"), hasProfile = false
        )
    }

    private fun JSONObject.toSession(active: FirebaseIdentity): AuthSession {
        require(getString("uid") == active.uid) { "The service returned a different account." }
        return AuthSession(
            active.uid, active.handle, getString("fullName"), getString("email"), text("phone"),
            if (getString("accountType") == "company") AccountType.AGENCY else AccountType.INDIVIDUAL,
            getBoolean("emailVerified"), hasProfile = true
        )
    }

    override suspend fun fetchPublicListings() = customerResult { page("catalog").map { listing(it, "") } }

    override suspend fun fetchPublicListing(id: String) = customerResult {
        listing(objectData("catalog/" + recordId(id)), "")
    }

    override suspend fun fetchOwnerListings(ownerId: String) = customerResult {
        page("listings", auth.current(ownerId)).map { listing(it, ownerId) }
    }

    override suspend fun fetchOwnerListing(ownerId: String, listingId: String) = customerResult {
        listing(objectData("listings/" + recordId(listingId), active = auth.current(ownerId)), ownerId)
    }

    override suspend fun fetchOwnerInquiries(ownerId: String) = customerResult {
        page("inquiries", auth.current(ownerId)).map { inquiry(it, ownerId) }
    }

    override suspend fun fetchInquiry(ownerId: String, inquiryId: String) = customerResult {
        val id = recordId(inquiryId)
        val active = auth.current(ownerId)
        val first = objectData("inquiries/" + id, active = active)
        val messages = mutableListOf<InquiryMessage>()
        var batch = first.getJSONObject("messages")
        while (true) {
            batch.getJSONArray("items").objects().mapTo(messages) {
                InquiryMessage(it.getString("id"), it.getString("direction") == "owner", it.getString("message"), date(it.text("createdAt")))
            }
            if (batch.isNull("nextOffset")) break
            batch = objectData("inquiries/" + id + "?offset=" + batch.getInt("nextOffset"), active = active).getJSONObject("messages")
        }
        inquiry(first, ownerId).copy(messages = messages)
    }

    override suspend fun fetchNotifications(ownerId: String) = customerResult {
        page("notifications", auth.current(ownerId)).map(::notification)
    }

    override suspend fun markNotificationRead(ownerId: String, id: String) = customerResult {
        objectData("notifications/" + recordId(id) + "/read", "PUT", auth.current(ownerId), json())
        Unit
    }

    override suspend fun fetchFavorites(ownerId: String) = customerResult {
        page("favorites", auth.current(ownerId)).map { listing(it, "") }
    }

    override suspend fun setFavorite(ownerId: String, id: String, saved: Boolean) = customerResult {
        objectData("favorites/" + recordId(id), if (saved) "PUT" else "DELETE", auth.current(ownerId), if (saved) json() else null)
            .getBoolean("saved")
    }

    override suspend fun fetchPreferences(ownerId: String) = customerResult {
        objectData("preferences", active = auth.current(ownerId)).preferences()
    }

    override suspend fun updatePreferences(ownerId: String, language: AppLang?, notificationsEnabled: Boolean?) = customerResult {
        val body = json().apply {
            language?.let { put("language", if (it.isRtl) "fa" else "en") }
            notificationsEnabled?.let { put("notificationsEnabled", it) }
        }
        objectData("preferences", "PUT", auth.current(ownerId), body).preferences()
    }

    private fun JSONObject.preferences() = CustomerPreferences(
        if (getString("language") == "fa") AppLang.DARI else AppLang.ENGLISH,
        getBoolean("notificationsEnabled")
    )

    override suspend fun saveDraftListing(ownerId: String, draft: ListingDraft) = customerResult {
        val active = auth.current(ownerId)
        mutations.withLock { prepareListing(active, draft) }
    }

    override suspend fun submitListingForReview(ownerId: String, draft: ListingDraft) = customerResult {
        val active = auth.current(ownerId)
        mutations.withLock {
            validateCompleteListing(draft)
            val saved = prepareListing(active, draft)
            val version = json("version" to saved.version)
            listing(
                objectData("listings/" + saved.id + "/submit", "POST", active, version, "submit-" + saved.id + "-" + saved.version),
                ownerId
            ).also { listingPreparations.remove(listingKey(active, draft)) }
        }
    }

    private fun listingKey(active: FirebaseIdentity, draft: ListingDraft) =
        active.handle + ":" + (draft.operationId ?: draft.editingListingId ?: "new")

    private suspend fun prepareListing(active: FirebaseIdentity, draft: ListingDraft): PropertyListing {
        auth.ensureCurrent(active)
        val key = listingKey(active, draft)
        val fields = listingFields(draft)
        val files = draft.attachedPhotoUris.filter { it.startsWith("content://") }
        require(draft.photoIds.size + files.size <= 12) { "Attach no more than 12 property photos." }
        val local = files.map { uploadMedia(active, MediaPurpose.LISTING_PHOTO, it).id }
        fields.put("photoIds", JSONArray(draft.photoIds + local))
        val serialized = fields.toString()
        val previous = listingPreparations[key]
        if (previous != null && previous.fields == serialized && previous.sourceVersion == draft.version) return previous.saved
        // An earlier create may have completed while the user was still editing this form.
        val targetId = draft.editingListingId ?: previous?.saved?.id
        val expectedVersion = if (previous != null &&
            (draft.editingListingId == null || draft.version == previous.sourceVersion)) previous.saved.version else draft.version
        val response = if (targetId == null) {
            val requestKey = "draft-" + (draft.operationId ?: UUID.randomUUID().toString())
            objectData("listings", "POST", active, fields, requestKey)
        } else {
            val route = "listings/" + recordId(targetId)
            fields.put("version", expectedVersion)
            try {
                objectData(route, "PATCH", active, fields)
            } catch (error: IOException) {
                if (error is CustomerApiException && error.code != "VERSION_CONFLICT") throw error
                val latest = objectData(route, active = active)
                if (!matchesVersionedWrite(latest, fields, expectedVersion)) throw error
                latest
            }
        }
        val saved = listing(response, active.uid)
        if (targetId != null && saved.id != targetId) throw IOException("The service returned a different listing.")
        listingPreparations[key] = PreparedListing(serialized, draft.version, saved)
        return saved
    }

    private fun listingFields(draft: ListingDraft): JSONObject {
        val english = !draft.editLanguage.isRtl
        fun number(input: String): Int? = input.trim().takeIf(String::isNotEmpty)?.let {
            it.toIntOrNull() ?: throw IllegalArgumentException("Enter a whole number for room and floor fields.")
        }
        fun decimal(input: String): String? = input.trim().takeIf(String::isNotEmpty)?.let {
            require(it.toBigDecimalOrNull() != null) { "Enter a valid price and area." }
            it
        }
        return json(
            "titleEn" to if (english) draft.title else draft.otherTitle, "titleDa" to if (english) draft.otherTitle else draft.title,
            "descriptionEn" to if (english) draft.description else draft.otherDescription,
            "descriptionDa" to if (english) draft.otherDescription else draft.description,
            "cityEn" to if (english) draft.city else draft.otherCity, "cityDa" to if (english) draft.otherCity else draft.city,
            "districtEn" to if (english) draft.district else draft.otherDistrict, "districtDa" to if (english) draft.otherDistrict else draft.district,
            "category" to draft.category.lowercase(Locale.ROOT),
            "dealType" to if (draft.dealType == DealType.RENT) "rent" else "sale",
            "currency" to draft.currency,
            "price" to decimal(draft.priceUsd), "areaSqm" to decimal(draft.areaSqm),
            "beds" to number(draft.beds), "baths" to number(draft.baths), "floor" to number(draft.floor)
        )
    }

    override suspend fun updateListingStatus(ownerId: String, current: PropertyListing, status: ListingStatus) = customerResult {
        val value = when (status) {
            ListingStatus.SOLD -> "sold"
            ListingStatus.RENTED -> "rented"
            ListingStatus.WITHDRAWN -> "withdrawn"
            else -> throw IllegalArgumentException("This listing status cannot be set here.")
        }
        val active = auth.current(ownerId)
        val route = "listings/" + recordId(current.id)
        val body = json("version" to current.version, "status" to value)
        val reply = try {
            objectData(route + "/status", "PATCH", active, body)
        } catch (error: IOException) {
            if (error is CustomerApiException && error.code != "VERSION_CONFLICT") throw error
            val latest = objectData(route, active = active)
            if (!matchesVersionedWrite(latest, body, current.version)) throw error
            latest
        }
        listing(reply, ownerId)
    }

    override suspend fun uploadAgencyDocument(ownerId: String, fileName: String, onProgress: (Float) -> Unit) =
        Result.failure<String>(IllegalArgumentException("Choose the document from Android Files."))

    override suspend fun uploadAgencyMedia(ownerId: String, purpose: MediaPurpose, uri: String, onProgress: (Float) -> Unit) =
        customerResult {
            val active = auth.current(ownerId)
            onProgress(0.15f)
            uploadMedia(active, purpose, uri).also { onProgress(1f) }
        }

    private suspend fun uploadMedia(active: FirebaseIdentity, purpose: MediaPurpose, source: String): UploadedMedia {
        val uri = Uri.parse(source)
        require(uri.scheme == "content") { "Choose a file using Android Files." }
        val file = withContext(Dispatchers.IO) {
            val resolver = context.contentResolver
            val mime = resolver.getType(uri)?.lowercase(Locale.ROOT) ?: "application/octet-stream"
            val safeName = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            }.orEmpty().replace(Regex("[^\\p{L}\\p{N} ._-]"), "_").take(120).ifBlank { "attachment" }
            val input = resolver.openInputStream(uri) ?: throw IOException("Could not open the selected file.")
            val data = input.use { stream ->
                val result = ByteArrayOutputStream()
                val buffer = ByteArray(16 * 1024)
                while (true) {
                    val count = stream.read(buffer)
                    if (count < 0) break
                    require(result.size() + count <= purpose.maxBytes) { "The selected file is too large." }
                    result.write(buffer, 0, count)
                }
                result.toByteArray()
            }
            require(data.isNotEmpty()) { "The selected file is empty." }
            Triple(safeName, mime, data)
        }
        val uploadIntent = listOf(purpose.wire, file.first.trim(), digest(file.third)).joinToString("\n")
        val key = "upload-" + digest(uploadIntent.toByteArray(Charsets.UTF_8))
        val body = MultipartBody.Builder().setType(MultipartBody.FORM)
            .addFormDataPart("purpose", purpose.wire)
            .addFormDataPart("file", file.first, file.third.toRequestBody(file.second.toMediaType()))
            .build()
        val result = requestData("uploads", "POST", active, body, key) as JSONObject
        return UploadedMedia(recordId(result.getString("id")), result.getString("name"))
    }

    override suspend fun refreshAgencyStatus(ownerId: String) = customerResult {
        val active = auth.current(ownerId)
        val result = requestData("agency", active = active)
        if (result === JSONObject.NULL) AgencyApplication() else agency(result as JSONObject)
    }

    override suspend fun saveAgencyDraft(ownerId: String, app: AgencyApplication) = customerResult {
        val active = auth.current(ownerId)
        mutations.withLock { prepareAgency(active, app) }
    }

    override suspend fun submitAgencyApplication(ownerId: String, app: AgencyApplication) = customerResult {
        val active = auth.current(ownerId)
        mutations.withLock {
            val saved = prepareAgency(active, app)
            val response = objectData("agency/submit", "POST", active, json("version" to saved.version),
                "agency-" + saved.id + "-" + saved.version)
            agency(response).also { agencyPreparations.remove(active.handle) }
        }
    }

    private suspend fun prepareAgency(active: FirebaseIdentity, app: AgencyApplication): AgencyApplication {
        val fields = json(
            "businessName" to app.businessName, "registrationNo" to app.registrationNo,
            "businessAddress" to app.businessAddress, "representativeName" to app.representativeName,
            "businessDetails" to app.businessDetails, "businessEmail" to app.businessEmail,
            "businessPhone" to app.businessPhone, "tazkiraId" to app.tazkiraId,
            "portraitId" to app.portraitId, "licenceId" to app.licenceId,
            "registrationId" to app.registrationId
        )
        val serialized = fields.toString()
        val previous = agencyPreparations[active.handle]
        if (previous != null && previous.fields == serialized && previous.sourceVersion == app.version) return previous.saved
        val expectedVersion = if (previous?.sourceVersion == app.version) previous.saved.version else app.version
        fields.put("version", expectedVersion)
        val result = try {
            objectData("agency", "PUT", active, fields)
        } catch (error: IOException) {
            if (error is CustomerApiException && error.code != "VERSION_CONFLICT") throw error
            val latest = requestData("agency", active = active) as? JSONObject ?: throw error
            if (!matchesVersionedWrite(latest, fields, expectedVersion)) throw error
            latest
        }
        return agency(result).copy(
            registrationDocName = app.registrationDocName, licenseDocName = app.licenseDocName,
            tazkiraDocName = app.tazkiraDocName, portraitDocName = app.portraitDocName
        ).also { agencyPreparations[active.handle] = PreparedAgency(serialized, app.version, it) }
    }

    override suspend fun sendBuyerInquiry(propertyId: String, senderName: String, senderPhone: String, message: String) =
        customerResult {
            require(!propertyId.startsWith("website:")) { "Open this property on the Attaie website to inquire." }
            val fields = json("listingId" to recordId(propertyId), "senderName" to senderName, "senderPhone" to senderPhone, "message" to message)
            idempotentMessage("inquiries", fields)
        }

    override suspend fun replyToInquiry(inquiryId: String, replyMessage: String) = customerResult {
        idempotentMessage("inquiries/" + recordId(inquiryId) + "/replies", json("message" to replyMessage))
    }

    private suspend fun idempotentMessage(route: String, fields: JSONObject) {
        val active = auth.current()
        val fingerprint = active.handle + ":" + route + ":" + digest(fields.toString().toByteArray(Charsets.UTF_8))
        mutations.withLock {
            val key = retryKeys.getOrPut(fingerprint) { UUID.randomUUID().toString() }
            objectData(route, "POST", active, fields, key)
            retryKeys.remove(fingerprint)
        }
    }

    private suspend fun page(route: String, active: FirebaseIdentity? = null): List<JSONObject> = buildList {
        var offset = 0
        while (true) {
            val result = objectData(route + "?limit=100&offset=" + offset, active = active)
            addAll(result.getJSONArray("items").objects())
            if (result.isNull("nextOffset")) break
            offset = result.getInt("nextOffset").also { require(it > offset && it <= 10_000) }
        }
    }

    private suspend fun objectData(route: String, method: String = "GET", active: FirebaseIdentity? = null,
        fields: JSONObject? = null, key: String? = null): JSONObject =
        requestData(route, method, active, fields?.jsonBody(), key) as JSONObject

    private suspend fun requestData(route: String, method: String = "GET", active: FirebaseIdentity? = null,
        body: RequestBody? = null, key: String? = null): Any {
        val target = base.resolve(base.encodedPath.trimEnd('/') + "/" + route)
            ?: throw IOException("Invalid customer API route.")
        if (active == null) return transport.request(target, method, body = body, idempotencyKey = key).get("data")
        val current = auth.token(active)
        val response = requestWithCustomerCredentials(current, refresh = { auth.token(it, force = true) }, invalidate = auth::expire) {
            transport.request(target, method, it.idToken, body, key)
        }
        auth.ensureCurrent(active)
        return response.get("data")
    }

    private fun listing(item: JSONObject, ownerId: String): PropertyListing {
        val id = recordId(item.getString("id"))
        val price = item.text("price")
        val currency = item.text("currency")
        val category = item.text("category").replaceFirstChar { it.uppercaseChar() }
        val status = when (item.getString("status")) {
            "draft" -> ListingStatus.DRAFT
            "pending_review" -> ListingStatus.PENDING
            "published" -> ListingStatus.PUBLISHED
            "rejected" -> ListingStatus.REJECTED
            "changes_requested" -> ListingStatus.CHANGES_REQUESTED
            "sold" -> ListingStatus.SOLD
            "rented" -> ListingStatus.RENTED
            "withdrawn" -> ListingStatus.WITHDRAWN
            else -> throw IOException("The service returned an unknown listing status.")
        }
        val images = if (ownerId.isEmpty()) item.optJSONArray("imageUrls").strings().mapNotNull { path ->
            base.resolve(path)?.takeIf { it.isHttps && it.host == base.host && it.port == base.port &&
                it.encodedPath.startsWith(base.encodedPath.trimEnd('/') + "/catalog/media/") }?.toString()
        } else emptyList()
        return PropertyListing(
            id, ownerId, item.text("titleEn"), item.text("titleDa"), item.text("districtEn"), item.text("districtDa"),
            item.text("cityEn"), item.text("cityDa"), if (item.text("dealType") == "rent") DealType.RENT else DealType.BUY,
            if (currency == "USD") price.toBigDecimalOrNull()?.toInt() ?: 0 else 0,
            listOf(currency, price).filter(String::isNotBlank).joinToString(" "),
            category, localizedCategoryLabel(AppLang.DARI, category), item.optInt("beds"), item.optInt("baths"),
            item.text("areaSqm").toBigDecimalOrNull()?.toInt() ?: 0, item.optInt("floor"),
            item.text("floor"), item.text("floor"), 0f, 0f, status, images,
            item.text("descriptionEn"), item.text("descriptionDa"), emptyList(), emptyList(), "", "",
            submittedDate = date(item.text("createdAt")), rejectionNoteEn = item.text("reviewNote").ifBlank { null },
            rejectionNoteDa = item.text("reviewNote").ifBlank { null }, version = item.optInt("version"),
            photoIds = item.optJSONArray("photoIds").strings(), currency = currency, priceValue = price,
            areaValue = item.text("areaSqm"), bedsValue = item.text("beds"), bathsValue = item.text("baths"), floorValue = item.text("floor"),
            hasLocationCoordinates = false
        )
    }

    private fun agencyStatus(status: String) = when (status) {
        "draft" -> AgencyStatus.DRAFT
        "submitted", "pending_review" -> AgencyStatus.PENDING_REVIEW
        "approved" -> AgencyStatus.APPROVED
        "rejected" -> AgencyStatus.REJECTED
        "changes_requested" -> AgencyStatus.CHANGES_REQUESTED
        else -> throw IOException("The service returned an unknown company status.")
    }

    private fun agency(item: JSONObject): AgencyApplication {
        fun evidence(field: String) = item.text(field).ifBlank { null }?.let(::recordId)
        fun state(id: String?) = if (id == null) UploadState.IDLE else UploadState.UPLOADED
        val tazkira = evidence("tazkiraId")
        val portrait = evidence("portraitId")
        val licence = evidence("licenceId")
        val registration = evidence("registrationId")
        val note = item.text("reviewNote")
        return AgencyApplication(
            businessName = item.text("businessName"), registrationNo = item.text("registrationNo"),
            businessAddress = item.text("businessAddress"), representativeName = item.text("representativeName"),
            businessDetails = item.text("businessDetails"), businessEmail = item.text("businessEmail"),
            businessPhone = item.text("businessPhone"), id = recordId(item.getString("id")), version = item.getInt("version"),
            tazkiraId = tazkira, portraitId = portrait, licenceId = licence, registrationId = registration,
            registrationUploadState = state(registration), licenseUploadState = state(licence),
            tazkiraUploadState = state(tazkira), portraitUploadState = state(portrait),
            status = agencyStatus(item.getString("status")), rejectionReasonEn = note, rejectionReasonDa = note,
            history = item.optJSONArray("history").objects().map {
                AgencyRevisionEntry(it.getInt("version"), date(it.text("createdAt")), agencyStatus(it.getString("status")),
                    it.text("note"), it.text("note"))
            }
        )
    }

    private fun inquiry(item: JSONObject, ownerId: String): PropertyInquiry {
        val sent = item.getString("direction") == "sent"
        val label = item.text(if (sent) "listingTitle" else "senderName")
        val replied = item.text("status") == "replied"
        return PropertyInquiry(
            recordId(item.getString("id")), recordId(item.getString("listingId")), ownerId, label, label,
            date(item.text("createdAt")), item.text("message"), item.text("message"),
            unread = false, statusEn = if (replied) "Replied" else if (sent) "Sent" else "Received",
            statusDa = if (replied) "پاسخ داده‌شده" else if (sent) "ارسال‌شده" else "دریافت‌شده",
            directionSent = sent, senderPhone = if (sent) "" else item.text("senderPhone")
        )
    }

    private fun notification(item: JSONObject): AppNotification {
        val kind = item.getString("kind")
        val (en, da, route) = when (kind) {
            "listing_review" -> Triple("Listing review updated", "وضعیت اعلان تغییر کرد", AttaieRoute.LISTING_REVIEW_STATUS)
            "agency_review" -> Triple("Company review updated", "وضعیت شرکت تغییر کرد", AttaieRoute.AGENCY_STATUS)
            "inquiry_received" -> Triple("New property inquiry", "درخواست جدید ملکیت", AttaieRoute.INQUIRY_DETAILS)
            "inquiry_reply" -> Triple("New inquiry reply", "پاسخ جدید به درخواست", AttaieRoute.INQUIRY_DETAILS)
            else -> Triple("Account update", "به‌روزرسانی حساب", AttaieRoute.DASHBOARD)
        }
        return AppNotification(
            recordId(item.getString("id")), en, da, "", "", date(item.text("createdAt")),
            item.isNull("readAt"), route, item.text("targetId").ifBlank { null }?.let(::recordId)
        )
    }

    private fun date(value: String) = value.substringBefore("T")
}

internal fun validateCompleteListing(draft: ListingDraft) {
    require(draft.hasTitle && draft.hasLocation && draft.hasDescription) {
        "Enter a title, description, city and district in English or Dari."
    }
    require(draft.priceUsd.trim().toBigDecimalOrNull()?.signum() == 1 &&
        draft.areaSqm.trim().toBigDecimalOrNull()?.signum() == 1
    ) { "Enter a positive asking price and floor area." }
    require(draft.photoIds.isNotEmpty() || draft.attachedPhotoUris.isNotEmpty()) { "Attach at least one property photo." }
}

internal fun recordId(value: String): String = value.also {
    require(it.length == 32 && it.all { char -> char in '0'..'9' || char in 'a'..'f' }) { "Invalid customer record ID." }
}

private fun JSONArray?.objects() = if (this == null) emptyList() else List(length()) { getJSONObject(it) }
private fun JSONArray?.strings() = if (this == null) emptyList() else List(length()) { getString(it) }

private fun digest(data: ByteArray): String =
    MessageDigest.getInstance("SHA-256").digest(data).joinToString("") { "%02x".format(it) }

internal fun matchesVersionedWrite(record: JSONObject, requested: JSONObject, expectedVersion: Int): Boolean {
    if (record.optInt("version") != expectedVersion + 1) return false
    return requested.keys().asSequence().filter { it != "version" }.all { key ->
        val actual = record.text(key)
        val sent = requested.text(key).trim()
        if (key == "price" || key == "areaSqm") {
            val value = actual.toBigDecimalOrNull()
            val expected = sent.toBigDecimalOrNull()
            if (value != null && expected != null) value.compareTo(expected) == 0 else actual == sent
        } else actual == sent
    }
}
