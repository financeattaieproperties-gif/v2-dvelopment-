package com.attaieproperties.v2

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeAppConfigurationTest {
    private val mainCompany = "https://attaieproperties.com/"
    private val mainCustomerApi = "https://attaieproperties.com/customer-api/v1"

    @Test fun productionDefaultsUseMainDomain() {
        val config = configuredNativeAppConfiguration().getOrThrow()
        assertEquals("https://attaieproperties.com/", config.companyOrigin.toString())
        assertEquals("https://attaieproperties.com/customer-api/v1", config.customerApiBase.toString())
        assertEquals("https://attaieproperties.com/customer/properties/id", customerWebsiteUrl("/customer/properties/id"))
    }

    @Test fun rejectsInvalidCompanyOrigins() {
        listOf(
            "http://attaieproperties.com/",
            "https://user:password@attaieproperties.com/",
            "https://@attaieproperties.com/",
            "https://attaieproperties.com/?",
            "https://attaieproperties.com/#",
            "https://attaieproperties.com/company",
            "https://attaieproperties.com/../",
            "https://attaieproperties.com/%2e/",
            "https:/attaieproperties.com/"
        ).forEach { company ->
            assertTrue(company, parseNativeAppConfiguration(company, mainCustomerApi).isFailure)
        }
    }

    @Test fun rejectsInvalidCustomerApiBases() {
        listOf(
            "http://attaieproperties.com/customer-api/v1",
            "https://user:password@attaieproperties.com/customer-api/v1",
            "https://@attaieproperties.com/customer-api/v1",
            "https://attaieproperties.com/customer-api/v1?x=1",
            "https://attaieproperties.com/customer-api/v1#fragment",
            "https://attaieproperties.com/staging/customer-api/v1",
            "https://attaieproperties.com/../customer-api/v1",
            "https://attaieproperties.com/customer-api/v1//",
            "https://attaieproperties.com/customer-api/v2"
        ).forEach { customerApi ->
            assertTrue(customerApi, parseNativeAppConfiguration(mainCompany, customerApi).isFailure)
        }
    }

    @Test fun invalidConfigurationDoesNotFallBackToAnotherOrigin() {
        assertTrue(parseNativeAppConfiguration("not a URL", mainCustomerApi).isFailure)
        assertTrue(parseNativeAppConfiguration(mainCompany, "").isFailure)
    }

    @Test fun explicitTestOverridesKeepCompanyAndCustomerOriginsSeparate() {
        val config = parseNativeAppConfiguration(
            "https://company.example.test:8443",
            "https://customer.example.test:9443/customer-api/v1/"
        ).getOrThrow()

        assertEquals("https://company.example.test:8443/", config.companyOrigin.toString())
        assertEquals("https://customer.example.test:9443/customer-api/v1/", config.customerApiBase.toString())
        assertEquals(
            "https://company.example.test:8443/uploads/project.jpg",
            config.companyUrl("/uploads/project.jpg").toString()
        )
    }

    @Test fun companyLinkCannotSwitchOrigins() {
        val config = parseNativeAppConfiguration(mainCompany, mainCustomerApi).getOrThrow()
        assertThrows(IllegalArgumentException::class.java) {
            config.companyUrl("//company.example.test/uploads/project.jpg")
        }
    }
}
