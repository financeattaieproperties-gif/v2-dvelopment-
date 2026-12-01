package com.attaieproperties.v2

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WebsiteNavigationPolicyTest {
    private val policy = WebsiteNavigationPolicy("https://attaieproperties.com/")

    @Test fun startsAtOfficialRootAndKeepsCompanyPagesInApp() {
        assertEquals("https://attaieproperties.com/", policy.homeUrl)
        listOf("/", "/properties", "/projects/tower-7", "/about?tab=careers", "/contact#form").forEach {
            assertEquals(it, WebsiteDestination.IN_APP, policy.destination("https://attaieproperties.com$it"))
        }
        assertTrue(policy.isTrusted("https://www.attaieproperties.com/properties"))
        assertEquals(WebsiteDestination.IN_APP, policy.destination("https://www.attaieproperties.com/projects"))
    }

    @Test fun websiteCustomerPortalIncludesLoginRegistrationAndOwnerListingFlows() {
        listOf("/customer", "/customer/", "/customer/login", "/customer/register",
            "/customer/listings/new?returnTo=%2Fcustomer%2Flistings",
            "/customer/listings/fixture-id/edit").forEach {
            assertEquals(it, WebsiteDestination.CUSTOMER_PORTAL, policy.destination("https://attaieproperties.com$it"))
        }
        assertEquals(WebsiteDestination.IN_APP, policy.destination("https://attaieproperties.com/customer-service"))
    }

    @Test fun workspaceAuthenticationUsesBrowserForRootNestedAndNormalizedRoutes() {
        listOf("/workspace", "/workspace/", "/workspace/login", "/workspace/sales?returnTo=%2Fworkspace",
            "/company/../workspace", "/%77orkspace/login", "/company%2F..%2Fworkspace/profile",
            "/WORKSPACE", "/WorkSpace/notifications", "/CUSTOMER/login").forEach {
            assertEquals(it, WebsiteDestination.CUSTOMER_PORTAL, policy.destination("https://attaieproperties.com$it"))
        }
        assertEquals(WebsiteDestination.IN_APP, policy.destination("https://attaieproperties.com/workspace-projects"))
        assertEquals(WebsiteDestination.IN_APP, policy.destination("https://attaieproperties.com/workspace/../about"))
        assertEquals(WebsiteDestination.BLOCKED, policy.destination("https://attaieproperties.com/workspace%252Flogin"))
        assertFalse(policy.canDownload("https://attaieproperties.com/workspace/private/document"))
    }

    @Test fun normalizesEncodedAndDotPathsBeforeDecidingPortalBoundary() {
        listOf("/cus%74omer/listings/new", "/company/../customer/login", "/%63ustomer/./register",
            "/customer%2Flistings/new", "/company%2F..%2Fcustomer/login").forEach {
            assertEquals(it, WebsiteDestination.CUSTOMER_PORTAL, policy.destination("https://attaieproperties.com$it"))
        }
        assertEquals(WebsiteDestination.IN_APP, policy.destination("https://attaieproperties.com/customer/../about"))
        assertEquals(WebsiteDestination.BLOCKED, policy.destination("https://attaieproperties.com/customer%252Flogin"))
    }

    @Test fun hostConfusionNeverEntersTrustedWebsiteOrNativeDownloads() {
        listOf("https://attaieproperties.com.evil.test/customer/login",
            "https://evil-attaieproperties.com/customer/login",
            "https://attaieproperties.com@evil.test/customer/login",
            "https://evil.test@attaieproperties.com/customer/login",
            "https://sub.attaieproperties.com/customer/login").forEach {
            assertFalse(it, policy.isTrusted(it))
            assertFalse(it, policy.canDownload(it))
            assertTrue(it, policy.destination(it) in setOf(WebsiteDestination.EXTERNAL, WebsiteDestination.BLOCKED))
        }
        assertEquals(WebsiteDestination.BLOCKED, policy.destination("https://attaieproperties.com:8443/customer/login"))
        assertEquals(WebsiteDestination.BLOCKED, policy.destination("https://www.attaieproperties.com:8443/"))
    }

    @Test fun onlyTrustedPublicHttpsFilesEnterNativeDownloadPath() {
        assertTrue(policy.canDownload("https://attaieproperties.com/uploads/brochure.pdf"))
        assertTrue(policy.canDownload("https://www.attaieproperties.com/plans/fixture.pdf"))
        listOf("https://attaieproperties.com/customer/private/file",
            "https://cdn.example.test/brochure.pdf", "http://attaieproperties.com/brochure.pdf",
            "blob:https://attaieproperties.com/fixture", "file:///sdcard/private.pdf").forEach {
            assertFalse(it, policy.canDownload(it))
        }
    }

    @Test fun externalHttpsAndSupportedContactLinksStayExternal() {
        listOf("https://wa.me/93782222279", "https://maps.google.com/?q=Kabul",
            "tel:+93782222279", "mailto:info@attaieproperties.com?subject=Property%20inquiry",
            "geo:34.5553,69.2075?q=Kabul", "whatsapp://send?phone=93782222279&text=Hello%20Attaie").forEach {
            assertEquals(it, WebsiteDestination.EXTERNAL, policy.destination(it))
        }
    }

    @Test fun dangerousMalformedAndUnsupportedNavigationIsBlocked() {
        listOf("", " /properties", "/properties", "https:attaieproperties.com",
            "http://attaieproperties.com/", "javascript:alert(1)", "data:text/html,hello",
            "file:///data/data/com.attaieproperties.v2/private", "content://fixture/private",
            "intent://anything#Intent;scheme=https;end", "blob:https://attaieproperties.com/fixture",
            "https://user:pass@attaieproperties.com/", "https://@attaieproperties.com/",
            "https://attaieproperties.com/\ncustomer/login",
            "https://attaieproperties.com/%0Acustomer",
            "https://attaieproperties.com/%invalid", "https://evil.test:8443/",
            "tel:javascript", "tel:+93782222279;anything", "mailto:invalid",
            "mailto:info@example.test%0d%0abcc:someone@example.test",
            "geo:999,999", "whatsapp://other-app?phone=93782222279",
            "whatsapp://send?phone=invalid", "whatsapp://send?phone=93782222279&action=anything"
        ).forEach { assertEquals(it, WebsiteDestination.BLOCKED, policy.destination(it)) }
    }

    @Test fun stagingOriginNeverTrustsMainOrSiblingDomains() {
        val staging = WebsiteNavigationPolicy("https://website.attaieproperties.com")
        assertEquals("https://website.attaieproperties.com/", staging.homeUrl)
        assertTrue(staging.isTrusted("https://website.attaieproperties.com/projects"))
        assertFalse(staging.isTrusted("https://attaieproperties.com/projects"))
        assertFalse(staging.isTrusted("https://www.website.attaieproperties.com/projects"))
        assertEquals(WebsiteDestination.CUSTOMER_PORTAL, staging.destination("https://website.attaieproperties.com/customer/login"))
        assertEquals(WebsiteDestination.CUSTOMER_PORTAL, staging.destination("https://website.attaieproperties.com/workspace/login"))
    }

    @Test fun invalidConfiguredOriginFailsClosed() {
        listOf("http://attaieproperties.com", "https://user:pass@attaieproperties.com/",
            "https://attaieproperties.com/customer", "https://attaieproperties.com/?anything=1",
            "https://attaieproperties.com/#fragment", "https://attaieproperties.com/../",
            "file:///website", "not a URL").forEach { input ->
            assertTrue(input, runCatching { WebsiteNavigationPolicy(input) }.isFailure)
        }
    }
}
