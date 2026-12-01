package com.attaieproperties.v2

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.UUID

internal data class WebsiteCatalogState(
    val loading: Boolean = true, val listings: List<WebsiteListing> = emptyList(),
    val error: Boolean = false, val selected: String? = null, val formOpen: Boolean = false,
    val query: String = "", val filter: String = "all", val name: String = "", val email: String = "",
    val phone: String = "", val message: String = "", val requestId: String = "",
    val sending: Boolean = false, val sendError: Boolean = false, val invalid: Boolean = false,
    val receipt: String = "", val submittedAt: String = ""
)

/** Retains a submission identity across retries and configuration/process recreation. */
internal class WebsiteCatalogViewModel(
    private val service: WebsiteCatalogService, private val saved: SavedStateHandle
) : ViewModel() {
    private val mutable = MutableStateFlow(WebsiteCatalogState(
        selected = saved["selected"], formOpen = saved["form"] ?: false,
        query = saved["query"] ?: "", filter = saved["filter"] ?: "all",
        name = saved["name"] ?: "", email = saved["email"] ?: "", phone = saved["phone"] ?: "",
        message = saved["message"] ?: "", requestId = saved["requestId"] ?: "",
        receipt = saved["receipt"] ?: "", submittedAt = saved["submittedAt"] ?: ""
    ))
    val state = mutable.asStateFlow()

    init { reload() }

    fun reload() {
        if (!mutable.value.loading) mutable.update { it.copy(loading = true, error = false) }
        viewModelScope.launch {
            try {
                val listings = service.catalog()
                mutable.update { it.copy(loading = false, error = false, listings = listings) }
            } catch (cancelled: CancellationException) { throw cancelled
            } catch (_: Exception) { mutable.update { it.copy(loading = false, error = true) } }
        }
    }

    fun search(query: String) { saved["query"] = query; mutable.update { it.copy(query = query) } }
    fun filter(value: String) { saved["filter"] = value; mutable.update { it.copy(filter = value) } }

    fun select(key: String) {
        if (mutable.value.selected != key) {
            val previous = pending(key)
            val receipt: String = saved["receipt:$key"] ?: ""
            val submitted: String = saved["submitted:$key"] ?: ""
            saved["requestId"] = previous?.requestId ?: ""
            saved["receipt"] = receipt
            saved["submittedAt"] = submitted
            saved["message"] = previous?.message ?: ""
            if (previous != null) {
                saved["name"] = previous.name; saved["email"] = previous.email; saved["phone"] = previous.phone
            }
            mutable.update { it.copy(
                requestId = previous?.requestId ?: "", receipt = receipt, submittedAt = submitted,
                name = previous?.name ?: it.name, email = previous?.email ?: it.email,
                phone = previous?.phone ?: it.phone, message = previous?.message ?: "", invalid = false, sendError = false
            ) }
        }
        saved["selected"] = key
        mutable.update { it.copy(selected = key) }
    }

    fun openForm() { saved["form"] = true; mutable.update { it.copy(formOpen = true) } }

    /** Returns false when Back should close the activity. A running request keeps its screen. */
    fun back(): Boolean {
        val s = mutable.value
        if (s.sending) return true
        if (s.formOpen) {
            saved["form"] = false
            mutable.update { it.copy(formOpen = false) }
            return true
        }
        if (s.selected != null) {
            saved["selected"] = null
            mutable.update { it.copy(selected = null) }
            return true
        }
        return false
    }

    fun edit(field: String, value: String) {
        // Once submitted, keep the exact payload for safe retry, including after a lost response.
        if (mutable.value.sending || mutable.value.requestId.isNotEmpty()) return
        val max = when (field) { "message" -> 15000; "phone" -> 50; else -> 255 }
        val limited = value.take(max)
        saved[field] = limited
        mutable.update { when (field) {
            "name" -> it.copy(name = limited, invalid = false)
            "email" -> it.copy(email = limited, invalid = false)
            "phone" -> it.copy(phone = limited, invalid = false)
            "message" -> it.copy(message = limited, invalid = false)
            else -> it
        } }
    }

    fun send() {
        val s = mutable.value
        if (s.sending || s.receipt.isNotBlank()) return
        val listing = s.listings.find { it.key == s.selected } ?: return
        val draft = pending(listing.key) ?: WebsiteInquiryDraft(listing.key, listing.title.take(255), s.name, s.email, s.phone, s.message,
            s.requestId.ifEmpty { UUID.randomUUID().toString() })
        if (!draft.valid()) { mutable.update { it.copy(invalid = true) }; return }
        // Save before the HTTP call. On rotation or retry the body and UUID remain identical.
        saved["requestId"] = draft.requestId
        saved["pending:${listing.key}"] = json(
            "listingKey" to draft.listingKey, "propertyName" to draft.propertyName, "name" to draft.name,
            "email" to draft.email, "phone" to draft.phone, "message" to draft.message, "requestId" to draft.requestId
        ).toString()
        mutable.update { it.copy(sending = true, sendError = false, invalid = false, requestId = draft.requestId) }
        viewModelScope.launch {
            try {
                val receipt = service.inquire(draft)
                saved["receipt"] = receipt.reference
                saved["submittedAt"] = receipt.submittedAt
                saved["receipt:${listing.key}"] = receipt.reference
                saved["submitted:${listing.key}"] = receipt.submittedAt
                mutable.update { it.copy(sending = false, receipt = receipt.reference, submittedAt = receipt.submittedAt) }
            } catch (cancelled: CancellationException) { throw cancelled
            } catch (error: Exception) {
                if (error is CustomerApiException && error.status in listOf(400, 422)) {
                    // These responses reject input before any lead is saved. Allow a corrected submission.
                    saved["pending:${listing.key}"] = null
                    saved["requestId"] = ""
                    mutable.update { it.copy(sending = false, invalid = true, requestId = "") }
                } else mutable.update { it.copy(sending = false, sendError = true) }
            }
        }
    }

    private fun pending(key: String): WebsiteInquiryDraft? {
        val raw: String = saved["pending:$key"] ?: return null
        val item = JSONObject(raw)
        return WebsiteInquiryDraft(item.getString("listingKey"), item.getString("propertyName"), item.getString("name"),
            item.getString("email"), item.getString("phone"), item.getString("message"), item.getString("requestId"))
    }
}
