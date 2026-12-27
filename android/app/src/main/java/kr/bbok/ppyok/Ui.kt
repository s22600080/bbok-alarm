package kr.bbok.ppyok

import android.app.Activity
import android.content.Context
import android.content.res.Configuration
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/** 화면 공통 디자인(시안 기준): 팝아트 크림 바탕, 잉크 테두리, 단단한 그림자, 큰 터치 영역. */
object Ui {
    private var dark = false

    /** 휴대폰의 밝은·어두운 화면 설정을 따른다. 화면이나 창을 그리기 전에 부른다. */
    fun follow(c: Context) {
        dark = c.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    }

    private fun pick(light: Long, night: Long) = (if (dark) night else light).toInt()

    val BG get() = pick(0xFFFFFAF0, 0xFF211D25)
    val INK get() = pick(0xFF211D25, 0xFFFFFAF0)
    val MUTED get() = pick(0xFF514957, 0xFFDDD4E3)
    val PRIMARY get() = pick(0xFF7C6CFF, 0xFFB8AAFF)
    /** 옅은 바탕 위의 보라 글자. 어두운 화면에서는 밝은 보라가 된다. */
    val PRIMARY_DARK get() = pick(0xFF5543B8, 0xFFD9D0FF)
    val SOFT get() = pick(0xFFE7FF6E, 0xFF455022)
    val SOFTER get() = pick(0xFFE5DFFF, 0xFF42365F)
    val CARD get() = pick(0xFFFFFDF7, 0xFF302936)

    fun dp(c: Context, v: Int): Int = (v * c.resources.displayMetrics.density).toInt()

    fun round(
        c: Context, color: Int, radiusDp: Int,
        strokeColor: Int = 0, strokeDp: Int = 0, dashed: Boolean = false
    ): GradientDrawable = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(c, minOf(radiusDp, 14)).toFloat()
        setStroke(dp(c, 2), INK)
        if (strokeDp > 0 && strokeColor != 0) {
            if (dashed) setStroke(dp(c, strokeDp), strokeColor, dp(c, 6).toFloat(), dp(c, 4).toFloat())
            else setStroke(dp(c, strokeDp), strokeColor)
        }
    }

    /** 4dp offset shadow stays inside the view bounds, including small screens. */
    fun craft(c: Context, color: Int, radiusDp: Int = 12): LayerDrawable {
        val offset = dp(c, 4)
        val shadow = round(c, Color.rgb(33, 29, 37), radiusDp, Color.rgb(33, 29, 37), 2)
        return LayerDrawable(arrayOf(shadow, round(c, color, radiusDp))).apply {
            setPaddingMode(LayerDrawable.PADDING_MODE_STACK)
            setLayerInset(0, offset, offset, 0, 0)
            setLayerInset(1, 0, 0, offset, offset)
        }
    }

    /** Decorative indicator only. The existing settings row owns the click. */
    fun toggleIndicator(c: Context, checked: Boolean): View = object : View(c) {
        private val brush = Paint(Paint.ANTI_ALIAS_FLAG)
        init {
            layoutParams = lp(dp(c, 48), dp(c, 48))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val u = resources.displayMetrics.density
            canvas.save()
            canvas.scale(u, u)
            brush.color = Color.rgb(33, 29, 37)
            canvas.drawRoundRect(5f, 15f, 47f, 37f, 5f, 5f, brush)
            brush.color = if (checked) SOFT else CARD
            canvas.drawRoundRect(2f, 12f, 44f, 34f, 5f, 5f, brush)
            brush.style = Paint.Style.STROKE; brush.strokeWidth = 2f; brush.color = INK
            canvas.drawRoundRect(2f, 12f, 44f, 34f, 5f, 5f, brush)
            brush.style = Paint.Style.FILL; brush.color = INK
            val x = if (checked) 25f else 6f
            canvas.drawRoundRect(x, 16f, x + 15f, 30f, 3f, 3f, brush)
            canvas.restore()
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
            background = craft(c, bg)
            setPadding(dp(c, 12), dp(c, 8), dp(c, 16), dp(c, 12))
            stateListAnimator = null
            minHeight = dp(c, heightDp)
            minimumHeight = dp(c, heightDp)
            setOnClickListener { onClick() }
        }

    /** 화면마다 하나만 두는 큰 버튼. */
    fun primaryButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, PRIMARY, Color.rgb(33, 29, 37), 56, 17f, true, onClick)

    fun softButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, SOFT, INK, 52, 15f, true, onClick)

    fun plainButton(c: Context, label: String, onClick: () -> Unit) =
        buttonBase(c, label, CARD, INK, 52, 15f, false, onClick)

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
        follow(a)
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
