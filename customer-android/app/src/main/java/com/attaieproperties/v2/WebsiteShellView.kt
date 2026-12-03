package com.attaieproperties.v2

import android.animation.ValueAnimator
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat

/** App-owned loading and recovery only; website content keeps its own design and language. */
internal class WebsiteShellView(
    context: Context,
    onRetry: () -> Unit,
    onOpenWebsite: () -> Unit
) : FrameLayout(context) {
    val content = FrameLayout(context)
    private val blue = Color.rgb(0, 114, 188)
    private val ink = Color.rgb(30, 41, 59)
    private val muted = Color.rgb(71, 85, 105)
    private val canvas = Color.rgb(248, 250, 252)
    private val border = Color.rgb(226, 232, 240)
    private val progressBar = ProgressBar(context, null, android.R.attr.progressBarStyleHorizontal)
    private val errorTitle = text(24f, ink, bold = true)
    private val errorDetail = text(16f, muted)
    private val loadingPanel: ScrollView
    private val recoveryPanel: ScrollView
    private val loadingBrowserAction: Button
    private val retryAction: Button
    private var renderedPhase: WebsiteLoadPhase? = null

    init {
        setBackgroundColor(Color.WHITE)
        addView(content, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))

        val (loadingScroll, loadingColumn) = panel()
        loadingPanel = loadingScroll
        loadingColumn.addView(logo(), LinearLayout.LayoutParams(dp(164), dp(96)))
        loadingColumn.addView(text(22f, ink, bold = true).apply {
            text = context.getString(R.string.app_name)
        }, spaced(16))
        loadingColumn.addView(text(16f, muted).apply {
            text = context.getString(R.string.website_loading)
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        }, spaced(12))
        loadingColumn.addView(text(14f, muted).apply {
            text = context.getString(R.string.website_loading_detail)
        }, spaced(8))
        loadingBrowserAction = action(R.string.website_open_browser, primary = false, onOpenWebsite)
        loadingColumn.addView(loadingBrowserAction, spaced(24))
        addView(loadingPanel, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))

        val (recoveryScroll, recoveryColumn) = panel()
        recoveryPanel = recoveryScroll.apply { id = R.id.website_error }
        recoveryColumn.background = shape(Color.WHITE, border)
        recoveryColumn.addView(logo(), LinearLayout.LayoutParams(dp(164), dp(96)))
        ViewCompat.setAccessibilityHeading(errorTitle, true)
        recoveryColumn.addView(errorTitle, spaced(20))
        errorDetail.accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        recoveryColumn.addView(errorDetail, spaced(12))
        retryAction = action(R.string.website_retry, primary = true, onRetry)
        recoveryColumn.addView(retryAction, spaced(28))
        recoveryColumn.addView(action(R.string.website_open_browser, primary = false, onOpenWebsite), spaced(12))
        recoveryPanel.visibility = View.GONE
        addView(recoveryPanel, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))

        progressBar.apply {
            max = 100
            isIndeterminate = false
            progressTintList = ColorStateList.valueOf(blue)
            progressBackgroundTintList = ColorStateList.valueOf(Color.rgb(230, 242, 250))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        addView(progressBar, LayoutParams(LayoutParams.MATCH_PARENT, dp(3), Gravity.TOP))
    }

    fun render(state: WebsiteLoadState) {
        val securityError = state.phase == WebsiteLoadPhase.SECURITY_ERROR
        val title = context.getString(if (securityError) R.string.website_security_title else R.string.website_error_title)
        val detail = context.getString(if (securityError) R.string.website_security_detail else R.string.website_error_detail)
        if (errorTitle.text.toString() != title) errorTitle.text = title
        if (errorDetail.text.toString() != detail) errorDetail.text = detail
        val covered = state.showLoading || state.hasError
        val wasCovered = content.visibility != View.VISIBLE
        content.importantForAccessibility = if (covered) {
            View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        } else View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        content.descendantFocusability = if (covered) ViewGroup.FOCUS_BLOCK_DESCENDANTS else ViewGroup.FOCUS_AFTER_DESCENDANTS
        if (covered && !wasCovered) content.clearFocus()
        content.visibility = if (covered) View.INVISIBLE else View.VISIBLE
        setLayerVisible(loadingPanel, state.showLoading)
        setLayerVisible(recoveryPanel, state.hasError)
        setLayerVisible(progressBar, state.showProgress)
        progressBar.setProgress(state.progress, animationsEnabled())
        if (renderedPhase != state.phase) {
            when {
                state.hasError -> retryAction.requestFocus()
                state.showLoading -> loadingBrowserAction.requestFocus()
                wasCovered -> content.requestFocus()
            }
        }
        renderedPhase = state.phase
    }

    fun clearAnimations() {
        listOf(loadingPanel, recoveryPanel, progressBar).forEach { it.animate().cancel() }
    }

    private fun setLayerVisible(view: View, visible: Boolean) {
        if (view.tag == visible) return
        view.tag = visible
        view.animate().cancel()
        view.importantForAccessibility = if (visible) View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
            else View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        if (view is ViewGroup) {
            view.descendantFocusability = if (visible) ViewGroup.FOCUS_AFTER_DESCENDANTS else ViewGroup.FOCUS_BLOCK_DESCENDANTS
        }
        if (!visible) view.clearFocus()
        if (visible) {
            view.alpha = 1f
            view.visibility = View.VISIBLE
        } else if (view.visibility == View.VISIBLE && animationsEnabled()) {
            view.animate().alpha(0f).setDuration(160L).withEndAction {
                if (view.tag == false) view.visibility = View.GONE
            }.start()
        } else {
            view.alpha = 0f
            view.visibility = View.GONE
        }
    }

    private fun animationsEnabled(): Boolean = if (Build.VERSION.SDK_INT >= 26) {
        ValueAnimator.areAnimatorsEnabled()
    } else {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f
    }

    private fun panel(): Pair<ScrollView, LinearLayout> {
        val column = object : LinearLayout(context) {
            override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
                val available = if (MeasureSpec.getMode(widthMeasureSpec) == MeasureSpec.UNSPECIFIED) dp(440)
                    else MeasureSpec.getSize(widthMeasureSpec)
                super.onMeasure(
                    MeasureSpec.makeMeasureSpec(minOf(available, dp(440)), MeasureSpec.EXACTLY),
                    heightMeasureSpec
                )
            }
        }.apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(24), dp(28), dp(24), dp(28))
        }
        val frame = FrameLayout(context).apply {
            setPadding(dp(20), dp(24), dp(20), dp(24))
            addView(column, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER))
        }
        return ScrollView(context).apply {
            isFillViewport = true
            setBackgroundColor(canvas)
            addView(frame, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        } to column
    }

    private fun logo() = ImageView(context).apply {
        setImageResource(R.drawable.attaie_logo)
        scaleType = ImageView.ScaleType.FIT_CENTER
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    }

    private fun text(size: Float, color: Int, bold: Boolean = false) = TextView(context).apply {
        textSize = size
        setTextColor(color)
        gravity = Gravity.CENTER
        textDirection = View.TEXT_DIRECTION_LOCALE
        setLineSpacing(dp(3).toFloat(), 1f)
        if (bold) typeface = Typeface.create("sans-serif", Typeface.BOLD)
    }

    private fun action(label: Int, primary: Boolean, click: () -> Unit) = Button(context).apply {
        text = context.getString(label)
        textSize = 16f
        isAllCaps = false
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        minHeight = dp(48)
        minimumHeight = dp(48)
        setPadding(dp(16), dp(12), dp(16), dp(12))
        setTextColor(if (primary) Color.WHITE else blue)
        background = RippleDrawable(
            ColorStateList.valueOf(if (primary) Color.argb(45, 255, 255, 255) else Color.argb(30, 0, 114, 188)),
            shape(if (primary) blue else Color.WHITE, if (primary) blue else border),
            null
        )
        setOnClickListener { click() }
    }

    private fun shape(fill: Int, stroke: Int) = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(16).toFloat()
        setColor(fill)
        setStroke(dp(1), stroke)
    }

    private fun spaced(top: Int) = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { topMargin = dp(top) }

    private fun dp(value: Int) = (value * resources.displayMetrics.density + 0.5f).toInt()
}
