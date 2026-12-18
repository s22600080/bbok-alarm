package kr.bbok.ppyok

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/** 화면 공통 디자인(시안 기준): 크림색 바탕, 보라 포인트, 둥근 모서리, 큰 터치 영역. */
object Ui {
    val BG = 0xFFFBF7F0.toInt()
    val INK = 0xFF2B2433.toInt()
    val MUTED = 0xFF6B6275.toInt()
    val PRIMARY = 0xFF6E4FD0.toInt()
    val PRIMARY_DARK = 0xFF4B33A8.toInt()
    val SOFT = 0xFFEDE7FB.toInt()
    val SOFTER = 0xFFF4F0FD.toInt()
    val CARD = Color.WHITE

    fun dp(c: Context, v: Int): Int = (v * c.resources.displayMetrics.density).toInt()

    fun round(
        c: Context, color: Int, radiusDp: Int,
        strokeColor: Int = 0, strokeDp: Int = 0, dashed: Boolean = false
    ): GradientDrawable = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(c, radiusDp).toFloat()
        if (strokeDp > 0) {
            if (dashed) setStroke(dp(c, strokeDp), strokeColor, dp(c, 6).toFloat(), dp(c, 4).toFloat())
            else setStroke(dp(c, strokeDp), strokeColor)
        }
    }

    fun lp(w: Int, h: Int, weight: Float = 0f) = LinearLayout.LayoutParams(w, h, weight)

    fun text(
        c: Context, parent: ViewGroup?, message: String, sp: Float = 14f,
        color: Int = INK, bold: Boolean = false
    ): TextView = TextView(c).apply {
        text = message
        textSize = sp
        setTextColor(color)
        if (bold) setTypeface(null, Typeface.BOLD)
        setLineSpacing(0f, 1.2f)
        parent?.addView(this)
    }

    private fun buttonBase(c: Context, label: String, bg: Int, fg: Int, heightDp: Int, sp: Float, bold: Boolean, onClick: () -> Unit) =
        Button(c).apply {
            text = label
            textSize = sp
            isAllCaps = false
            setTextColor(fg)
            if (bold) setTypeface(null, Typeface.BOLD)
            background = round(c, bg, 18)
            stateListAnimator = null
            minHeight = dp(c, heightDp)
            minimumHeight = dp(c, heightDp)
            setOnClickListener { onClick() }
        }

    /** 화면마다 하나만 두는 큰 버튼. */
    fun primaryButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, PRIMARY, Color.WHITE, 56, 17f, true, onClick)

    fun softButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, SOFT, PRIMARY_DARK, 52, 15f, true, onClick)

    fun plainButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, CARD, INK, 52, 15f, false, onClick)

    fun disable(b: Button, off: Boolean) {
        b.isEnabled = !off
        b.alpha = if (off) 0.4f else 1f
    }

    fun chip(c: Context, label: String, onClick: () -> Unit) = Button(c).apply {
        text = label
        textSize = 15f
        isAllCaps = false
        setTextColor(INK)
        background = round(c, CARD, 20)
        stateListAnimator = null
        minHeight = dp(c, 40)
        minimumHeight = dp(c, 40)
        minWidth = 0
        minimumWidth = 0
        setPadding(dp(c, 16), 0, dp(c, 16), 0)
        setOnClickListener { onClick() }
    }

    /** 뒤로 가기 + 제목 한 줄. 터치 영역은 48dp. */
    fun header(a: Activity, title: String): View = LinearLayout(a).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        addView(TextView(a).apply {
            text = "‹"
            textSize = 32f
            gravity = Gravity.CENTER
            setTextColor(INK)
            contentDescription = "뒤로"
            layoutParams = lp(dp(a, 48), dp(a, 48))
            setOnClickListener { a.finish() }
        })
        addView(text(a, null, title, 18f, bold = true))
    }

    /** 스크롤되는 화면 틀. 상태 표시줄·내비게이션 막대 밑까지 그려지는 만큼 비운다. */
    fun screen(a: Activity, build: (LinearLayout) -> Unit) {
        val root = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(a, 20), dp(a, 8), dp(a, 20), dp(a, 28))
        }
        build(root)
        val scroll = ScrollView(a).apply {
            setBackgroundColor(BG)
            isFillViewport = true
            addView(root)
        }
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        a.setContentView(scroll)
    }

    fun space(c: Context, heightDp: Int) = View(c).apply { layoutParams = lp(1, dp(c, heightDp)) }
}
