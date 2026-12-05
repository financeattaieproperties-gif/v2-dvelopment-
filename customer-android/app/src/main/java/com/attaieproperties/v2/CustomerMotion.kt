package com.attaieproperties.v2

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer

/** Presentation only: navigation and authentication remain owned by the ViewModel. */
internal data class CustomerRouteFrame(
    val route: AttaieRoute,
    val backStack: List<AttaieRoute>
)

internal enum class CustomerRouteMotion { FORWARD, BACK, REPLACE }

private val customerTabRoots = setOf(
    AttaieRoute.HOME, AttaieRoute.SEARCH, AttaieRoute.SAVED,
    AttaieRoute.DASHBOARD, AttaieRoute.PROFILE
)

internal fun customerRouteMotion(from: CustomerRouteFrame, to: CustomerRouteFrame): CustomerRouteMotion =
    when {
        from.route in customerTabRoots && to.route in customerTabRoots -> CustomerRouteMotion.REPLACE
        to.backStack.size > from.backStack.size && to.backStack.lastOrNull() == from.route ->
            CustomerRouteMotion.FORWARD
        to.backStack.size < from.backStack.size && from.backStack.lastOrNull() == to.route ->
            CustomerRouteMotion.BACK
        else -> CustomerRouteMotion.REPLACE
    }

internal fun CustomerRouteMotion.horizontalSign(isRtl: Boolean): Int {
    val logicalSign = when (this) {
        CustomerRouteMotion.FORWARD -> 1
        CustomerRouteMotion.BACK -> -1
        CustomerRouteMotion.REPLACE -> 0
    }
    return if (isRtl) -logicalSign else logicalSign
}

internal fun AnimatedContentTransitionScope<CustomerRouteFrame>.customerRouteTransition(
    isRtl: Boolean,
    travelPx: Int
): ContentTransform {
    val sign = customerRouteMotion(initialState, targetState).horizontalSign(isRtl)
    val enter = fadeIn(tween(220, delayMillis = 40)) +
        slideInHorizontally(tween(260, easing = FastOutSlowInEasing)) { sign * travelPx }
    val exit = fadeOut(tween(120)) +
        slideOutHorizontally(tween(200, easing = FastOutSlowInEasing)) { -sign * travelPx / 2 }
    return (enter togetherWith exit).using(null)
}

/** Uses the button's own interaction source so ripple, keyboard and accessibility clicks stay native.
 * Compose animations follow the system animator duration scale, including zero motion.
 */
@Composable
internal fun Modifier.customerPressFeedback(interactionSource: MutableInteractionSource): Modifier {
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.985f else 1f,
        animationSpec = tween(durationMillis = 100, easing = FastOutSlowInEasing),
        label = "CustomerActionPress"
    )
    return graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
}
