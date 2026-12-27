package kr.bbok.ppyok

import android.app.Activity
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast

/** 직접 꾸미기: 파츠를 골라 겹치고, 색을 정하고, 스티커를 붙인다. 인터넷이 필요 없다. */
class DecorateActivity : Activity() {

    private val tabs = listOf(
        "모양" to listOf("shape" to "몸 모양", "pattern" to "무늬", "wings" to "날개"),
        "얼굴" to listOf("eyes" to "눈", "mouth" to "입", "cheeks" to "볼", "face" to "얼굴 꾸밈"),
        "머리" to listOf("ears" to "귀", "top" to "머리 위"),
        "꾸미기" to listOf("neck" to "목 꾸밈", "fx" to "분위기"),
        "색" to listOf("body" to "몸", "color2" to "무늬", "accent" to "꾸밈"),
        "스티커" to listOf("sticker" to "스티커")
    )

    private var parts = Parts.DEFAULT
    private val undo = ArrayList<Parts>()
    private var tab = 1
    private val sub = IntArray(tabs.size)

    private lateinit var preview: FrameLayout
    private lateinit var previewView: CharacterView
    private lateinit var tabsRow: LinearLayout
    private lateinit var subsRow: LinearLayout
    private lateinit var content: LinearLayout

    private fun d(v: Int) = Ui.dp(this, v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        parts = Prefs.style(this).parts
        Ui.screen(this) { root ->
            root.addView(headerRow())

            preview = FrameLayout(this).apply {
                background = Ui.craft(this@DecorateActivity, Ui.SOFT)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(236)).apply { topMargin = d(4) }
                setOnTouchListener { v, ev -> moveSticker(v, ev) }
            }
            previewView = CharacterView(this, CharacterStyle(parts)).apply {
                layoutParams = FrameLayout.LayoutParams(d(190), d(190), Gravity.CENTER)
                contentDescription = "만드는 중인 캐릭터"
            }
            preview.addView(previewView)
            root.addView(preview)

            tabsRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, d(12), 0, 0) }
            root.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(tabsRow) })
            subsRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(d(4), d(4), 0, 0) }
            root.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(subsRow) })
            content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, d(8), 0, 0) }
            root.addView(content)

            root.addView(Ui.space(this, 24))
            root.addView(Ui.primaryButton(this, "이 모습으로 저장") { save() })
        }
        renderAll()
    }

    // ---- 위쪽 ----

    private fun headerRow(): View = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        addView(TextView(this@DecorateActivity).apply {
            text = "‹"; textSize = 32f; gravity = Gravity.CENTER; setTextColor(Ui.INK); contentDescription = "뒤로"
            layoutParams = Ui.lp(d(48), d(48))
            setOnClickListener { finish() }
        })
        addView(Ui.text(this@DecorateActivity, null, "직접 꾸미기", 18f, bold = true).apply { layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) })
        addView(TextView(this@DecorateActivity).apply {
            text = "↶"; textSize = 24f; gravity = Gravity.CENTER; setTextColor(Ui.INK); contentDescription = "되돌리기"
            layoutParams = Ui.lp(d(48), d(48))
            setOnClickListener { undoOnce() }
        })
        addView(Ui.softButton(this@DecorateActivity, "섞기") { shuffle() }.apply {
            textSize = 15f
            minHeight = d(44); minimumHeight = d(44); minWidth = 0; minimumWidth = 0
            setPadding(d(16), 0, d(16), 0)
            layoutParams = Ui.lp(LinearLayout.LayoutParams.WRAP_CONTENT, d(44))
            contentDescription = "랜덤으로 섞기"
        })
    }

    private fun renderAll() {
        renderTabs()
        renderSubs()
        renderContent()
        previewView.setStyle(CharacterStyle(parts))
    }

    private fun renderTabs() {
        tabsRow.removeAllViews()
        tabs.forEachIndexed { i, (name, _) ->
            val on = i == tab
            tabsRow.addView(Button(this).apply {
                text = name
                textSize = 15f
                isAllCaps = false
                stateListAnimator = null
                setTextColor(if (on) Ui.BG else Ui.INK)
                setTypeface(null, if (on) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
                background = Ui.round(this@DecorateActivity, if (on) Ui.INK else Ui.CARD, 20)
                minHeight = d(48); minimumHeight = d(48); minWidth = 0; minimumWidth = 0
                setPadding(d(18), 0, d(18), 0)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = d(8) }
                contentDescription = name + if (on) ", 선택됨" else ""
                setOnClickListener { tab = i; renderTabs(); renderSubs(); renderContent() }
            })
        }
    }

    private fun renderSubs() {
        subsRow.removeAllViews()
        val items = tabs[tab].second
        if (items.size < 2) return
        items.forEachIndexed { i, (_, name) ->
            val on = i == sub[tab]
            subsRow.addView(TextView(this).apply {
                text = name
                textSize = 15f
                gravity = Gravity.CENTER
                setTextColor(if (on) Ui.INK else Ui.MUTED)
                setTypeface(null, if (on) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
                minHeight = d(44)
                setPadding(d(4), 0, d(4), 0)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.WRAP_CONTENT, d(44)).apply { marginEnd = d(18) }
                if (on) paint.isUnderlineText = true
                setOnClickListener { sub[tab] = i; renderSubs(); renderContent() }
            })
        }
    }

    // ---- 아래쪽 내용 ----

    private fun renderContent() {
        content.removeAllViews()
        val key = tabs[tab].second[sub[tab]].first
        when (key) {
            "body", "color2", "accent" -> renderColors(key)
            "sticker" -> { renderGrid("sticker"); renderStickerControls() }
            else -> renderGrid(key)
        }
    }

    /** 고르는 칸의 기준 모습: 다른 파츠는 비우고, 지금 고른 색만 따라간다. */
    private fun tileBase(): Parts = Parts(
        shape = "round", color = parts.color, color2 = parts.color2, accent = parts.accent,
        eyes = "shiny", mouth = "smile", cheeks = "blush", top = "none"
    )

    private fun renderGrid(cat: String) {
        val opts = PartsData.OPTIONS.getValue(cat)
        val names = PartsData.NAMES.getValue(cat)
        val columns = ((resources.displayMetrics.widthPixels / resources.displayMetrics.density - 40) / 88).toInt().coerceIn(2, 4)
        for (rowOpts in opts.chunked(columns)) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(8) }
            }
            for (opt in rowOpts) row.addView(optionCell(cat, opt, names[opt] ?: opt))
            repeat(columns - rowOpts.size) { row.addView(View(this).apply { layoutParams = Ui.lp(0, 1, 1f) }) }
            content.addView(row)
        }
    }

    private fun optionCell(cat: String, opt: String, label: String): View {
        val on = parts.get(cat) == opt
        var shown = tileBase().with(cat, opt)
        if (cat == "sticker") shown = shown.copy(stkx = 88f, stky = 48f, stks = 1f, stkr = 0f)
        val cell = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val box = FrameLayout(this).apply {
            background = Ui.round(this@DecorateActivity, if (on) Ui.SOFTER else Ui.CARD, 22, if (on) Ui.PRIMARY else 0, 3)
            outlineProvider = ViewOutlineProvider.BACKGROUND
            clipToOutline = true
            layoutParams = Ui.lp(d(77), d(77))
            contentDescription = label + if (on) ", 선택됨" else ""
            setOnClickListener { change { it.with(cat, opt) } }
        }
        box.addView(PartTileView(this, shown, cat).apply { layoutParams = FrameLayout.LayoutParams(d(77), d(77)) })
        cell.addView(box)
        cell.addView(Ui.text(this, null, label, 12f, if (on) Ui.PRIMARY_DARK else Ui.MUTED, on).apply {
            gravity = Gravity.CENTER
            maxLines = 2
            setPadding(0, d(4), 0, 0)
        })
        return cell
    }

    // ---- 색 ----

    private fun targetColor(key: String) = when (key) { "body" -> parts.color; "color2" -> parts.color2; else -> parts.accent }
    private fun withColor(p: Parts, key: String, c: Int) = when (key) { "body" -> p.copy(color = c); "color2" -> p.copy(color2 = c); else -> p.copy(accent = c) }

    private fun renderColors(key: String) {
        val cur = targetColor(key)
        for (rowSw in Parts.SWATCHES.chunked(6)) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(10) }
            }
            for ((name, c) in rowSw) {
                val on = c == cur
                row.addView(FrameLayout(this).apply {
                    layoutParams = Ui.lp(0, d(48), 1f)
                    addView(TextView(this@DecorateActivity).apply {
                        text = if (on) "✓" else ""
                        textSize = 18f
                        gravity = Gravity.CENTER
                        setTextColor(if (Color.luminance(c) > 0.3f) 0xFF2B2433.toInt() else Color.WHITE)
                        background = Ui.round(this@DecorateActivity, c, 24, if (on) Ui.PRIMARY else 0xFFE4DDF3.toInt(), if (on) 3 else 1)
                        contentDescription = name + if (on) ", 선택됨" else ""
                        layoutParams = FrameLayout.LayoutParams(d(48), d(48), Gravity.CENTER)
                        setOnClickListener { change { withColor(it, key, c) } }
                    })
                })
            }
            content.addView(row)
        }

        val hsv = FloatArray(3).also { Color.colorToHSV(cur, it) }
        val t0 = ((hsv[1] - 0.15f) / 0.6f).coerceIn(0f, 1f)
        val title = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, d(12), 0, 0)
        }
        title.addView(Ui.text(this, null, "직접 고르기", 15f, bold = true).apply { layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) })
        title.addView(Ui.text(this, null, String.format("#%06X", cur and 0xFFFFFF), 14f, Ui.MUTED))
        content.addView(title)

        val hue = seek("색깔", 360, hsv[0].toInt(), gradient = intArrayOf(
            0xFFF0A0A0.toInt(), 0xFFF0D08A.toInt(), 0xFFB7E09A.toInt(), 0xFF8ADCD0.toInt(), 0xFF8AB8F0.toInt(), 0xFFB49AF0.toInt(), 0xFFF0A0D8.toInt(), 0xFFF0A0A0.toInt()
        ))
        val strong = seek("진하기", 100, (t0 * 100).toInt(), gradient = intArrayOf(0xFFF1EBFB.toInt(), 0xFFC6B2E7.toInt(), 0xFF8E7BB8.toInt()))
        var h = hsv[0]
        var t = t0
        fun refreshColor(commit: Boolean) {
            val c = Color.HSVToColor(floatArrayOf(h, 0.15f + 0.6f * t, 1f - 0.15f * t))
            parts = withColor(parts, key, c)
            previewView.setStyle(CharacterStyle(parts))
            if (commit) renderContent()
        }
        hue.setOnSeekBarChangeListener(sliderListener(onStart = { pushUndo() }, onChange = { h = it.toFloat(); refreshColor(false) }, onStop = { refreshColor(true) }))
        strong.setOnSeekBarChangeListener(sliderListener(onStart = { pushUndo() }, onChange = { t = it / 100f; refreshColor(false) }, onStop = { refreshColor(true) }))
    }

    private fun seek(label: String, max: Int, progress: Int, gradient: IntArray? = null): SeekBar {
        content.addView(Ui.text(this, null, label, 14f, Ui.MUTED).apply { setPadding(0, d(12), 0, d(4)) })
        val bar = SeekBar(this).apply {
            this.max = max
            this.progress = progress
            thumbTintList = ColorStateList.valueOf(Ui.PRIMARY)
            if (gradient != null) {
                progressDrawable = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, gradient).apply { cornerRadius = d(10).toFloat(); setSize(1, d(20)) }
                progressTintList = null
            } else {
                progressTintList = ColorStateList.valueOf(Ui.PRIMARY)
            }
            splitTrack = false
            layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(48))
            contentDescription = label
        }
        content.addView(bar)
        return bar
    }

    private fun sliderListener(onStart: () -> Unit, onChange: (Int) -> Unit, onStop: () -> Unit) = object : SeekBar.OnSeekBarChangeListener {
        override fun onProgressChanged(s: SeekBar?, value: Int, fromUser: Boolean) { if (fromUser) onChange(value) }
        override fun onStartTrackingTouch(s: SeekBar?) = onStart()
        override fun onStopTrackingTouch(s: SeekBar?) = onStop()
    }

    // ---- 스티커 ----

    private fun renderStickerControls() {
        if (parts.sticker == "none") return
        val size = seek("크기", 100, ((parts.stks - 0.4f) / 2.1f * 100).toInt())
        val tilt = seek("기울기", 360, (parts.stkr + 180f).toInt())
        size.setOnSeekBarChangeListener(sliderListener({ pushUndo() }, { parts = parts.copy(stks = 0.4f + 2.1f * it / 100f); previewView.setStyle(CharacterStyle(parts)) }, {}))
        tilt.setOnSeekBarChangeListener(sliderListener({ pushUndo() }, { parts = parts.copy(stkr = it - 180f); previewView.setStyle(CharacterStyle(parts)) }, {}))
        content.addView(Ui.text(this, null, "위의 캐릭터를 손가락으로 끌면 스티커가 따라와요.", 13f, Ui.MUTED).apply { setPadding(0, d(10), 0, 0) })
    }

    /** 미리보기를 누르거나 끌면 스티커를 그 자리로 옮긴다. */
    private fun moveSticker(v: View, ev: MotionEvent): Boolean {
        if (parts.sticker == "none") return false
        if (ev.actionMasked == MotionEvent.ACTION_DOWN) {
            pushUndo()
            v.parent?.requestDisallowInterceptTouchEvent(true)
        }
        if (ev.actionMasked == MotionEvent.ACTION_DOWN || ev.actionMasked == MotionEvent.ACTION_MOVE) {
            val box = previewView.width.toFloat()
            val size = box * 0.84f
            val ox = previewView.left + (box - size) / 2f
            val oy = previewView.top + (previewView.height - size) / 2f + box * 0.04f
            parts = parts.copy(
                stkx = ((ev.x - ox) / size * 120f).coerceIn(0f, 120f),
                stky = ((ev.y - oy) / size * 120f).coerceIn(0f, 120f)
            )
            previewView.setStyle(CharacterStyle(parts))
        }
        return true
    }

    // ---- 바꾸기, 되돌리기, 저장 ----

    private fun pushUndo() {
        if (undo.lastOrNull() != parts) undo.add(parts)
        if (undo.size > 30) undo.removeAt(0)
    }

    private fun change(f: (Parts) -> Parts) {
        pushUndo()
        parts = f(parts)
        renderContent()
        previewView.setStyle(CharacterStyle(parts))
    }

    private fun undoOnce() {
        // 지금 모습과 같은 기록은 건너뛰고, 실제로 달라지는 것까지 되돌린다.
        while (undo.isNotEmpty() && undo.last() == parts) undo.removeAt(undo.lastIndex)
        if (undo.isEmpty()) {
            Toast.makeText(this, "되돌릴 게 없어요", Toast.LENGTH_SHORT).show()
            return
        }
        parts = undo.removeAt(undo.lastIndex)
        renderAll()
    }

    private fun shuffle() {
        pushUndo()
        val r = Parts.random()
        parts = r.copy(sticker = parts.sticker, stkx = parts.stkx, stky = parts.stky, stks = parts.stks, stkr = parts.stkr)
        renderAll()
    }

    private fun save() {
        Prefs.setStyle(this, CharacterStyle(parts))
        Overlay.restyle(this)
        Toast.makeText(this, "이 모습으로 바꿨어요", Toast.LENGTH_SHORT).show()
        finish()
    }
}
