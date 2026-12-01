package com.attaieproperties.v2

import org.junit.Assert.assertEquals
import org.junit.Test

class CustomerMotionTest {
    private fun frame(route: AttaieRoute, vararg history: AttaieRoute) =
        CustomerRouteFrame(route, history.toList())

    @Test fun pushAndPopFollowHistoryRatherThanScreenNumber() {
        val profile = frame(AttaieRoute.PROFILE, AttaieRoute.HOME)
        val login = frame(AttaieRoute.LOGIN, AttaieRoute.HOME, AttaieRoute.PROFILE)
        assertEquals(CustomerRouteMotion.FORWARD, customerRouteMotion(profile, login))
        assertEquals(CustomerRouteMotion.BACK, customerRouteMotion(login, profile))
    }

    @Test fun tabAndRootReplacementsStayNeutral() {
        val home = frame(AttaieRoute.HOME)
        val search = frame(AttaieRoute.SEARCH, AttaieRoute.HOME)
        assertEquals(CustomerRouteMotion.REPLACE, customerRouteMotion(home, search))
        assertEquals(CustomerRouteMotion.REPLACE, customerRouteMotion(search, home))
        assertEquals(
            CustomerRouteMotion.REPLACE,
            customerRouteMotion(frame(AttaieRoute.SEARCH, AttaieRoute.HOME),
                frame(AttaieRoute.PROFILE, AttaieRoute.HOME))
        )
        assertEquals(
            CustomerRouteMotion.REPLACE,
            customerRouteMotion(frame(AttaieRoute.CREATE_ACCOUNT, AttaieRoute.WELCOME, AttaieRoute.LOGIN),
                frame(AttaieRoute.HOME))
        )
    }

    @Test fun directionMirrorsForDari() {
        assertEquals(1, CustomerRouteMotion.FORWARD.horizontalSign(isRtl = false))
        assertEquals(-1, CustomerRouteMotion.FORWARD.horizontalSign(isRtl = true))
        assertEquals(-1, CustomerRouteMotion.BACK.horizontalSign(isRtl = false))
        assertEquals(1, CustomerRouteMotion.BACK.horizontalSign(isRtl = true))
        assertEquals(0, CustomerRouteMotion.REPLACE.horizontalSign(isRtl = true))
    }
}
