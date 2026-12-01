package com.attaieproperties.v2

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import okhttp3.Call
import okhttp3.Callback
import okhttp3.FormBody
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okio.ByteString.Companion.decodeBase64
import org.json.JSONObject
import org.json.JSONTokener
import java.io.IOException
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

internal class CustomerApiException(val status: Int, val code: String, message: String) : IOException(message)

internal suspend fun <T> requestWithCustomerCredentials(
    identity: FirebaseIdentity,
    refresh: suspend (FirebaseIdentity) -> FirebaseIdentity,
    invalidate: (FirebaseIdentity) -> Unit,
    request: suspend (FirebaseIdentity) -> T
): T = try {
    request(identity)
} catch (error: CustomerApiException) {
    if (error.status != 401) throw error
    val fresh = refresh(identity)
    try {
        request(fresh)
    } catch (retry: CustomerApiException) {
        if (retry.status == 401 && retry.code == "AUTH_INVALID") invalidate(fresh)
        throw retry
    }
}

internal suspend fun <T> customerResult(block: suspend () -> T): Result<T> = try {
    Result.success(block())
} catch (error: CancellationException) {
    throw error
} catch (error: Exception) {
    Result.failure(error)
}

internal fun json(vararg fields: Pair<String, Any?>) = JSONObject().apply {
    for ((name, value) in fields) put(name, value ?: JSONObject.NULL)
}

internal fun JSONObject.text(name: String) = if (isNull(name)) "" else optString(name)
internal fun JSONObject.jsonBody() = toString().toRequestBody("application/json".toMediaType())

internal fun customerHttpClient() = OkHttpClient.Builder()
    .followRedirects(false)
    .followSslRedirects(false)
    .retryOnConnectionFailure(false)
    .build()

internal class CustomerTransport(private val http: OkHttpClient) {
    suspend fun request(
        url: HttpUrl, method: String = "GET", token: String? = null,
        body: RequestBody? = null, idempotencyKey: String? = null,
        firebase: Boolean = false
    ): JSONObject = requestValue(url, method, token, body, idempotencyKey, firebase) as? JSONObject
        ?: throw IOException("The service returned an invalid response.")

    suspend fun requestValue(
        url: HttpUrl, method: String = "GET", token: String? = null,
        body: RequestBody? = null, idempotencyKey: String? = null,
        firebase: Boolean = false
    ): Any = suspendCancellableCoroutine { continuation ->
        val request = Request.Builder().url(url).method(method, body)
            .header("Accept", "application/json").apply {
                token?.let { header("Authorization", "Bearer " + it) }
                idempotencyKey?.let { header("Idempotency-Key", it) }
            }.build()
        val call = http.newCall(request)
        continuation.invokeOnCancellation { call.cancel() }
        call.enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                continuation.resumeWithException(IOException("Could not connect. Check your connection and try again."))
            }

            override fun onResponse(call: Call, response: Response) {
                try {
                    response.use {
                        val raw = it.body?.string().orEmpty()
                        val payload = try { JSONTokener(raw).nextValue() } catch (_: Exception) { null }
                        if (!it.isSuccessful) {
                            val error = (payload as? JSONObject)?.optJSONObject("error")
                            val code = if (firebase) error?.text("message")?.substringBefore(" : ") else error?.text("code")
                            val safeMessage = if (firebase) firebaseMessage(code) else error?.text("message")
                            throw CustomerApiException(
                                it.code, code.orEmpty(),
                                safeMessage?.takeIf(String::isNotBlank) ?: "The service is unavailable. Try again."
                            )
                        }
                        continuation.resume(payload ?: throw IOException("The service returned an invalid response."))
                    }
                } catch (error: Exception) {
                    continuation.resumeWithException(error)
                }
            }
        })
    }
}

private fun firebaseMessage(code: String?) = when (code) {
    "EMAIL_EXISTS" -> "This email is already registered. Sign in or reset your password."
    "EMAIL_NOT_FOUND", "INVALID_PASSWORD", "INVALID_LOGIN_CREDENTIALS", "INVALID_EMAIL" -> "Check your email and password."
    "USER_DISABLED", "USER_NOT_FOUND", "INVALID_REFRESH_TOKEN", "TOKEN_EXPIRED" -> "Your session has ended. Sign in again."
    "TOO_MANY_ATTEMPTS_TRY_LATER", "QUOTA_EXCEEDED" -> "Too many attempts. Try again later."
    "WEAK_PASSWORD" -> "Choose a stronger password."
    "CREDENTIAL_TOO_OLD_LOGIN_AGAIN", "REQUIRES_RECENT_LOGIN" -> "Sign in again before changing your email address."
    else -> "Firebase Authentication could not complete the request. Try again."
}

internal interface RefreshTokenStore {
    fun read(): String?
    fun write(token: String?)
}

internal class EncryptedRefreshTokenStore(context: Context, projectId: String) : RefreshTokenStore {
    private val prefs = context.getSharedPreferences("customer-firebase-session", Context.MODE_PRIVATE)
    private val alias = "customer-firebase-refresh-" + projectId
    private val aad = alias.toByteArray(Charsets.UTF_8)

    private fun key(): SecretKey {
        val keys = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        return (keys.getKey(alias, null) as? SecretKey) ?: KeyGenerator
            .getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
                init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build())
            }.generateKey()
    }

    override fun read(): String? = try {
        prefs.getString(alias, null)?.let {
            val bytes = Base64.decode(it, Base64.NO_WRAP)
            require(bytes.size > 12)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes.copyOf(12)))
            cipher.updateAAD(aad)
            cipher.doFinal(bytes.copyOfRange(12, bytes.size)).toString(Charsets.UTF_8)
        }
    } catch (_: Exception) {
        prefs.edit().remove(alias).commit()
        null
    }

    override fun write(token: String?) {
        val editor = prefs.edit()
        if (token == null) {
            check(editor.remove(alias).commit()) { "Could not clear the saved sign-in." }
            return
        }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        cipher.updateAAD(aad)
        val bytes = cipher.iv + cipher.doFinal(token.toByteArray(Charsets.UTF_8))
        check(editor.putString(alias, Base64.encodeToString(bytes, Base64.NO_WRAP)).commit()) {
            "Could not save the sign-in."
        }
    }
}

/** A credential is scoped to a single login even when the same person signs in again. */
internal data class FirebaseIdentity(
    val handle: String, val uid: String, val idToken: String, val refreshToken: String,
    val expiresAtMillis: Long, val remember: Boolean
)

internal class FirebaseCustomerAuth(
    private val transport: CustomerTransport,
    private val store: RefreshTokenStore,
    private val apiKey: String,
    private val projectId: String
) {
    private val lock = Any()
    private val renewal = Mutex()
    private val _invalidatedSessions = MutableSharedFlow<String>(extraBufferCapacity = 1)
    val invalidatedSessions = _invalidatedSessions.asSharedFlow()
    private var epoch = 0L
    private var identity: FirebaseIdentity? = null

    fun clear() = synchronized(lock) {
        epoch++
        identity = null
        store.write(null)
    }

    fun current(ownerId: String? = null): FirebaseIdentity = synchronized(lock) {
        identity?.takeIf { ownerId == null || it.uid == ownerId }
            ?: throw CustomerApiException(401, "SESSION_REQUIRED", "Sign in to continue.")
    }

    fun ensureCurrent(expected: FirebaseIdentity) {
        if (current().handle != expected.handle) throw CancellationException("The session changed.")
    }

    fun expire(expected: FirebaseIdentity): Unit = synchronized(lock) {
        if (identity?.handle == expected.handle) {
            try {
                clear()
            } finally {
                _invalidatedSessions.tryEmit(expected.handle)
            }
        }
    }

    private fun beginAttempt(): Long = synchronized(lock) {
        epoch++
        identity = null
        store.write(null)
        epoch
    }

    private fun adopt(generation: Long, next: FirebaseIdentity): FirebaseIdentity = synchronized(lock) {
        if (epoch != generation) throw CancellationException("The session changed.")
        if (next.remember) store.write(next.refreshToken)
        identity = next
        next
    }

    private fun url(endpoint: String): HttpUrl =
        "https://identitytoolkit.googleapis.com/v1/accounts:".plus(endpoint).toHttpUrl()
            .newBuilder().addQueryParameter("key", apiKey).build()

    private suspend fun firebase(endpoint: String, body: JSONObject) =
        transport.request(url(endpoint), "POST", body = body.jsonBody(), firebase = true)

    suspend fun signIn(email: String, password: String, remember: Boolean, create: Boolean): FirebaseIdentity {
        require('@' in email) { "Enter the email address linked to your account." }
        val attempt = beginAttempt()
        val reply = firebase(
            if (create) "signUp" else "signInWithPassword",
            json("email" to email, "password" to password, "returnSecureToken" to true)
        )
        val uid = reply.getString("localId")
        val token = reply.getString("idToken")
        checkFirebaseTokenProject(token, projectId, uid)
        return adopt(attempt, FirebaseIdentity(
            UUID.randomUUID().toString(), uid, token,
            reply.getString("refreshToken"), expiresAt(reply.getLong("expiresIn")), remember
        ))
    }

    suspend fun restore(): FirebaseIdentity? {
        val (attempt, refreshToken) = synchronized(lock) { epoch to store.read() }
        if (refreshToken == null) return null
        val refreshed = try {
            exchange(refreshToken)
        } catch (error: CustomerApiException) {
            if (!error.isRevokedSession()) throw error
            synchronized(lock) { if (attempt == epoch) clear() }
            return null
        }
        return adopt(attempt, FirebaseIdentity(
            UUID.randomUUID().toString(), refreshed.getString("user_id"), refreshed.getString("id_token"),
            refreshed.getString("refresh_token"), expiresAt(refreshed.getLong("expires_in")), true
        ))
    }

    suspend fun token(expected: FirebaseIdentity, force: Boolean = false): FirebaseIdentity = renewal.withLock {
        val active = current(expected.uid)
        if (active.handle != expected.handle) throw CancellationException("The session changed.")
        if (active.expiresAtMillis > System.currentTimeMillis() + 60_000 && (!force || active.idToken != expected.idToken)) {
            return@withLock active
        }
        val reply = try {
            exchange(active.refreshToken)
        } catch (error: CustomerApiException) {
            if (error.isRevokedSession()) expire(active)
            throw error
        }
        synchronized(lock) {
            ensureCurrent(active)
            require(reply.getString("user_id") == active.uid) { "Firebase returned a different account." }
            active.copy(
                idToken = reply.getString("id_token"),
                refreshToken = reply.getString("refresh_token"),
                expiresAtMillis = expiresAt(reply.getLong("expires_in"))
            ).also {
                identity = it
                if (it.remember) store.write(it.refreshToken)
            }
        }
    }

    private suspend fun exchange(refreshToken: String): JSONObject {
        val endpoint = "https://securetoken.googleapis.com/v1/token".toHttpUrl().newBuilder()
            .addQueryParameter("key", apiKey).build()
        val body = FormBody.Builder().add("grant_type", "refresh_token").add("refresh_token", refreshToken).build()
        val reply = transport.request(endpoint, "POST", body = body, firebase = true)
        checkFirebaseTokenProject(reply.getString("id_token"), projectId, reply.getString("user_id"))
        return reply
    }

    suspend fun lookup(expected: FirebaseIdentity): JSONObject {
        val active = token(expected)
        return firebase("lookup", json("idToken" to active.idToken))
            .getJSONArray("users").getJSONObject(0).also {
                ensureCurrent(active)
                require(it.getString("localId") == active.uid) { "Firebase returned a different account." }
            }
    }

    suspend fun saveDisplayName(expected: FirebaseIdentity, displayName: String) {
        val active = token(expected)
        firebase("update", json("idToken" to active.idToken, "displayName" to displayName))
        ensureCurrent(active)
    }

    suspend fun verifyEmail(expected: FirebaseIdentity) {
        val active = token(expected)
        firebase("sendOobCode", json("requestType" to "VERIFY_EMAIL", "idToken" to active.idToken))
        ensureCurrent(active)
    }

    suspend fun changeEmail(expected: FirebaseIdentity, newEmail: String) {
        val active = token(expected)
        firebase("sendOobCode", json("requestType" to "VERIFY_AND_CHANGE_EMAIL", "idToken" to active.idToken, "newEmail" to newEmail))
        ensureCurrent(active)
    }

    suspend fun resetPassword(email: String) {
        require('@' in email) { "Enter the email address linked to your account." }
        try {
            firebase("sendOobCode", json("requestType" to "PASSWORD_RESET", "email" to email))
        } catch (error: CustomerApiException) {
            if (error.code != "EMAIL_NOT_FOUND") throw error
        }
    }

    private fun expiresAt(seconds: Long) = System.currentTimeMillis() + seconds * 1_000
    private fun CustomerApiException.isRevokedSession() =
        code in setOf("INVALID_REFRESH_TOKEN", "USER_DISABLED", "USER_NOT_FOUND", "TOKEN_EXPIRED")
}

// This checks HTTPS response configuration. The customer API verifies the JWT signature.
internal fun checkFirebaseTokenProject(token: String, projectId: String, uid: String) {
    val claims = token.split('.').takeIf { it.size == 3 }
        ?.get(1)?.decodeBase64()?.utf8()?.let(::JSONObject)
    require(claims != null && claims.text("aud") == projectId &&
        claims.text("iss") == "https://securetoken.google.com/$projectId" &&
        claims.text("sub") == uid
    ) { "Firebase configuration does not match this application." }
}
