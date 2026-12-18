package kr.bbok.ppyok

import android.app.Activity
import android.os.Bundle
import android.text.Editable
import android.text.InputFilter
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

/**
 * AI로 만들기: 설명 쓰기 → 그리는 중 → 결과(이걸로 쓰기 / 다시 만들기 / 설명 고치기).
 * 서버로 가는 것은 적은 설명, 그림 느낌, 익명 기기 토큰뿐이다.
 */
class AiMakeActivity : Activity() {

    private val arts = listOf("soft3d" to "말랑 3D", "line" to "귀여운 선", "watercolor" to "수채화", "pixel" to "픽셀")
    private val ideas = listOf("곰돌이", "고양이", "우주비행사", "마법사", "공룡", "만두", "로봇", "구름")

    private var description = ""
    private var art = "soft3d"
    private var remaining = -1
    private var adopted = false
    private var token = 0 // 화면을 벗어나거나 다시 만들 때, 늦게 온 응답을 버리기 위한 번호

    private fun d(v: Int) = Ui.dp(this, v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Gallery.clearPending(this)
        showForm()
    }

    override fun onDestroy() {
        token++
        if (!adopted) Gallery.clearPending(this)
        super.onDestroy()
    }

    // ---- 1. 설명 쓰기 ----
    private fun showForm() {
        Ui.screen(this) { root ->
            root.addView(Ui.header(this, "AI로 만들기"))

            val top = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
            top.addView(CharacterView(this, Prefs.style(this).copy(imageFile = null)).apply { layoutParams = Ui.lp(d(84), d(84)) })
            val bubble = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(d(16), d(14), d(16), d(14))
                background = Ui.round(this@AiMakeActivity, Ui.CARD, 20)
                layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = d(14) }
            }
            Ui.text(this, bubble, "어떤 모습이 되고 싶어요?", 16f, bold = true)
            Ui.text(this, bubble, "말로 적으면 AI가 그려 줘요", 13f, Ui.MUTED)
            top.addView(bubble)
            root.addView(top)

            val counter = Ui.text(this, null, "${description.length} / 100", 13f, Ui.MUTED).apply { gravity = Gravity.END }
            val input = EditText(this).apply {
                setText(description)
                setSelection(text.length)
                hint = "예: 졸린 얼굴의 갈색 곰이고, 파란 비니를 쓰고 있어요"
                textSize = 16f
                setTextColor(Ui.INK)
                setHintTextColor(0xFF9A93A3.toInt())
                minLines = 4
                gravity = Gravity.TOP
                filters = arrayOf(InputFilter.LengthFilter(100))
                setPadding(d(16), d(14), d(16), d(14))
                background = Ui.round(this@AiMakeActivity, Ui.CARD, 20, Ui.PRIMARY, 3)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(16) }
            }
            root.addView(input)
            root.addView(counter)

            // 아이디어 칩 (누르면 설명에 덧붙인다)
            for (rowItems in ideas.chunked(4)) {
                val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, d(4), 0, d(4)) }
                for (w in rowItems) {
                    row.addView(Ui.chip(this, w) {
                        val cur = input.text.toString().trim()
                        val add = if (cur.isEmpty()) w else "$cur, $w"
                        if (add.length <= 100) {
                            input.setText(add)
                            input.setSelection(add.length)
                        }
                    }.apply { layoutParams = Ui.lp(LinearLayout.LayoutParams.WRAP_CONTENT, d(40)).apply { marginEnd = d(8) } })
                }
                root.addView(HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false; addView(row) })
            }

            Ui.text(this, root, "그림 느낌", 14f, Ui.MUTED).apply { setPadding(0, d(16), 0, d(8)) }
            val artRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            val artButtons = mutableListOf<Pair<String, Button>>()
            fun paintArts() {
                for ((key, b) in artButtons) {
                    val on = key == art
                    b.background = Ui.round(this, if (on) Ui.SOFTER else Ui.CARD, 18, if (on) Ui.PRIMARY else 0, 3)
                    b.setTextColor(if (on) Ui.PRIMARY_DARK else Ui.INK)
                    b.setTypeface(null, if (on) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
                    b.contentDescription = arts.first { it.first == key }.second + if (on) ", 선택됨" else ""
                }
            }
            for ((key, label) in arts) {
                val b = Button(this).apply {
                    text = label
                    textSize = 14f
                    isAllCaps = false
                    stateListAnimator = null
                    minHeight = d(64)
                    minimumHeight = d(64)
                    minWidth = 0
                    minimumWidth = 0
                    setPadding(0, 0, 0, 0)
                    layoutParams = Ui.lp(0, d(64), 1f).apply { marginEnd = d(8) }
                    setOnClickListener { art = key; paintArts() }
                }
                artButtons.add(key to b)
                artRow.addView(b)
            }
            paintArts()
            root.addView(artRow)

            val notice = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(d(16), d(12), d(16), d(12))
                background = Ui.round(this@AiMakeActivity, Ui.SOFT, 18)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(16) }
            }
            Ui.text(
                this, notice,
                "적은 설명만 서버로 가요. 알림 내용은 가지 않아요. 이름·연락처 같은 개인 정보는 적지 마세요. 하루 3번까지 만들 수 있어요.",
                13f, Ui.PRIMARY_DARK
            )
            root.addView(notice)

            root.addView(Ui.space(this, 20))
            val go = Ui.primaryButton(this, "만들기") {
                description = input.text.toString().trim()
                startMake()
            }
            Ui.disable(go, description.trim().length < 2)
            root.addView(go)

            input.addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, a: Int) {}
                override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {}
                override fun afterTextChanged(s: Editable?) {
                    val n = s?.toString()?.trim()?.length ?: 0
                    counter.text = "${s?.length ?: 0} / 100"
                    Ui.disable(go, n < 2)
                    description = s?.toString().orEmpty()
                }
            })
        }
    }

    // ---- 2. 그리는 중 ----
    private fun startMake() {
        val mine = ++token
        showLoading()
        Api.generate(this, description.trim(), art) { outcome ->
            if (mine != token || isFinishing || isDestroyed) return@generate
            when (outcome) {
                is Api.Outcome.Generated -> {
                    remaining = outcome.remaining
                    showResult()
                }
                is Api.Outcome.Failed -> {
                    Toast.makeText(this, outcome.message, Toast.LENGTH_LONG).show()
                    showForm()
                }
            }
        }
    }

    private fun showLoading() {
        Ui.screen(this) { root ->
            root.addView(Ui.header(this, "그리는 중"))
            val box = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(420))
            }
            box.addView(CharacterView(this, Prefs.style(this).copy(imageFile = null)).apply { layoutParams = Ui.lp(d(120), d(120)) })
            box.addView(ProgressBar(this).apply { layoutParams = Ui.lp(d(40), d(40)).apply { topMargin = d(16) } })
            box.addView(Ui.text(this, null, "캐릭터를 그리고 있어요", 18f, bold = true).apply { setPadding(0, d(16), 0, d(4)) })
            box.addView(Ui.text(this, null, "보통 10~30초 걸려요. 화면을 켜 두세요.", 13f, Ui.MUTED))
            root.addView(box)
        }
    }

    // ---- 3. 결과 ----
    private fun showResult() {
        Ui.screen(this) { root ->
            root.addView(Ui.header(this, "이렇게 나왔어요"))

            val card = FrameLayout(this).apply {
                background = Ui.round(this@AiMakeActivity, Ui.CARD, 32)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(300)).apply { topMargin = d(4) }
            }
            card.addView(CharacterView(this, Prefs.style(this).copy(imageFile = Gallery.PENDING)).apply {
                layoutParams = FrameLayout.LayoutParams(d(220), d(220), Gravity.CENTER)
                contentDescription = "AI가 그린 캐릭터"
            })
            root.addView(card)

            Ui.text(this, root, "다른 앱 위에서는 이렇게 보여요", 14f, Ui.MUTED).apply { setPadding(0, d(18), 0, d(8)) }
            val strip = FrameLayout(this).apply {
                background = Ui.round(this@AiMakeActivity, 0xFFE8EAF0.toInt(), 20)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(92))
            }
            strip.addView(View(this).apply {
                background = Ui.round(this@AiMakeActivity, Ui.CARD, 9)
                layoutParams = FrameLayout.LayoutParams(d(150), d(18), Gravity.TOP or Gravity.START).apply { setMargins(d(16), d(18), 0, 0) }
            })
            strip.addView(View(this).apply {
                background = Ui.round(this@AiMakeActivity, Ui.CARD, 9)
                layoutParams = FrameLayout.LayoutParams(d(110), d(18), Gravity.TOP or Gravity.START).apply { setMargins(d(16), d(46), 0, 0) }
            })
            strip.addView(CharacterView(this, Prefs.style(this).copy(imageFile = Gallery.PENDING)).apply {
                layoutParams = FrameLayout.LayoutParams(d(64), d(64), Gravity.END or Gravity.TOP).apply { setMargins(0, d(14), d(20), 0) }
            })
            strip.addView(TextView(this).apply {
                text = "3"
                textSize = 14f
                setTextColor(android.graphics.Color.WHITE)
                setTypeface(null, android.graphics.Typeface.BOLD)
                gravity = Gravity.CENTER
                background = Ui.round(this@AiMakeActivity, 0xFFC8401F.toInt(), 13)
                layoutParams = FrameLayout.LayoutParams(d(26), d(26), Gravity.END or Gravity.TOP).apply { setMargins(0, d(10), d(16), 0) }
            })
            root.addView(strip)

            root.addView(Ui.space(this, 24))
            root.addView(Ui.primaryButton(this, "이걸로 쓰기") { adopt() })
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(10) }
            }
            val again = Ui.softButton(this, if (remaining == 0) "오늘은 모두 썼어요" else if (remaining > 0) "다시 만들기 · ${remaining}번 남음" else "다시 만들기") { startMake() }
            again.layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = d(10) }
            Ui.disable(again, remaining == 0)
            row.addView(again)
            row.addView(Ui.plainButton(this, "설명 고치기") { showForm() }.apply { layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) })
            root.addView(row)
        }
    }

    private fun adopt() {
        val entry = Gallery.adopt(this, description.trim())
        if (entry == null) {
            Toast.makeText(this, "그림을 저장하지 못했어요. 다시 만들어 주세요.", Toast.LENGTH_LONG).show()
            return
        }
        adopted = true
        Prefs.setStyle(this, Prefs.style(this).copy(imageFile = entry.file))
        Overlay.restyle(this)
        Toast.makeText(this, "이제 이 캐릭터가 알림을 알려 줘요", Toast.LENGTH_SHORT).show()
        finish()
    }
}
