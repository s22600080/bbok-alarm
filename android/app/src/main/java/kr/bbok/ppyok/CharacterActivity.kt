package kr.bbok.ppyok

import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.Toast

/** 내 캐릭터 고르기: 준비된 캐릭터를 누르면 바로 바뀌고, 고른 것을 더 꾸밀 수 있다. */
class CharacterActivity : Activity() {

    private val ready: List<Pair<String, Parts>> = run {
        fun c(v: Long) = v.toInt()
        listOf(
            "뾱이" to Parts.DEFAULT,
            "새싹이" to Parts(shape = "drop", color = c(0xFFB7C8A1), eyes = "arc", top = "sprout", pattern = "belly"),
            "냥이" to Parts(color = c(0xFFE9BD9F), eyes = "cat", mouth = "cat", ears = "cat", top = "none", neck = "bell"),
            "토토" to Parts(shape = "tall", color = c(0xFFF3B6CE), eyes = "shiny", ears = "bunny", top = "none", neck = "ribbon", accent = c(0xFFFFFFFF)),
            "구름이" to Parts(shape = "cloud", color = c(0xFFA9CBE8), eyes = "sleepy", mouth = "flat", top = "none", fx = "bubbles"),
            "임금님" to Parts(shape = "wide", color = c(0xFFF5E08E), eyes = "round", mouth = "grin", top = "crown", neck = "bowtie", accent = c(0xFFE07A5F)),
            "천사" to Parts(color = c(0xFFFFFFFF), eyes = "shiny", mouth = "o", top = "halo", wings = "angel"),
            "꼬마 악마" to Parts(shape = "square", color = c(0xFF9B7FD6), eyes = "wink", mouth = "tongue", ears = "horn", top = "none", wings = "bat"),
            "겨울이" to Parts(shape = "bean", color = c(0xFFA8DEC9), eyes = "dot", top = "beanie", neck = "scarf", fx = "snow", accent = c(0xFFF0A28F)),
            "졸린 곰" to Parts(color = c(0xFFE9BD9F), eyes = "sleepy", mouth = "flat", cheeks = "round", ears = "bear", top = "beanie", neck = "scarf", accent = c(0xFF6B8FD4)),
            "힙한 주먹밥" to Parts(shape = "tri", color = c(0xFFA8DEC9), eyes = "dot", mouth = "flat", face = "sun", top = "starant", fx = "notes"),
            "나비 요정" to Parts(shape = "wide", color = c(0xFFA9CBE8), eyes = "round", mouth = "o", cheeks = "freckle", top = "flower", neck = "bowtie", wings = "butterfly", fx = "bubbles", accent = c(0xFFF0A28F)),
            "새침냥" to Parts(color = c(0xFFE9BD9F), eyes = "curious", mouth = "smirk", ears = "cat", top = "none", neck = "bell", accent = c(0xFFC92A3E)),
            "달빛시인" to Parts(shape = "cloud", color = c(0xFFC6B2E7), eyes = "sparkle", mouth = "wavy", top = "halo", fx = "sparkle", sticker = "moon", stkx = 90f, stky = 44f, stkr = -12f)
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) fromWeb(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        fromWeb(intent)
    }

    /** 웹에서 꾸민 캐릭터가 오면 보여 주고, 바꿀지 물어본다. 묻지 않고 바꾸지 않는다. */
    private fun fromWeb(i: Intent?) {
        if (i?.data == null) return
        val parts = Share.read(i.data)
        if (parts == null) {
            Toast.makeText(this, "캐릭터 링크를 읽지 못했어요", Toast.LENGTH_LONG).show()
            return
        }
        AlertDialog.Builder(this)
            .setTitle("이 캐릭터로 바꿀까요?")
            .setView(FrameLayout(this).apply {
                addView(CharacterView(this@CharacterActivity, CharacterStyle(parts)).apply {
                    layoutParams = FrameLayout.LayoutParams(d(180), d(180), Gravity.CENTER)
                    contentDescription = "웹에서 온 캐릭터"
                })
            })
            .setPositiveButton("바꾸기") { _, _ -> use(parts) }
            .setNegativeButton("그대로 두기", null)
            .show()
    }

    private fun use(parts: Parts) {
        Prefs.setStyle(this, CharacterStyle(parts))
        Overlay.restyle(this)
        render()
    }

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun d(v: Int) = Ui.dp(this, v)

    private fun render() {
        val now = Prefs.style(this).parts
        val tone = Prefs.tone(this)
        Ui.screen(this) { root ->
            root.addView(Ui.header(this, "내 캐릭터"))
            root.addView(FrameLayout(this).apply {
                background = Ui.craft(this@CharacterActivity, Ui.SOFT)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(220)).apply { topMargin = d(4) }
                addView(CharacterView(this@CharacterActivity, CharacterStyle(now)).apply {
                    layoutParams = FrameLayout.LayoutParams(d(180), d(180), Gravity.CENTER)
                    contentDescription = "지금 캐릭터"
                })
            })
            root.addView(Ui.space(this, 16))
            root.addView(Ui.primaryButton(this, "직접 꾸미기") { startActivity(Intent(this, DecorateActivity::class.java)) })
            root.addView(Ui.text(this, null, "웹에서 꾸미기", 15f, Ui.PRIMARY_DARK, true).apply {
                gravity = Gravity.CENTER
                minHeight = d(48)
                contentDescription = "웹에서 꾸미기, 브라우저로 열림"
                setOnClickListener {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Share.link(Prefs.style(this@CharacterActivity).parts)).addCategory(Intent.CATEGORY_BROWSABLE))
                    } catch (e: ActivityNotFoundException) {
                        Toast.makeText(this@CharacterActivity, "브라우저가 없어요", Toast.LENGTH_LONG).show()
                    }
                }
            })
            root.addView(Ui.text(this, null, "현재 말투 미리보기", 13f, Ui.MUTED, true).apply { setPadding(d(4), d(16), 0, d(4)) })
            root.addView(Ui.text(this, null, tone?.let { "예: " + it.line(3, false) } ?: "말투를 고르면 알림 문장을 여기에서 미리 볼 수 있어요.", 14f).apply {
                setPadding(d(12), d(12), d(12), d(12))
                background = Ui.round(this@CharacterActivity, Ui.CARD, 14, Ui.MUTED, 1)
            })
            root.addView(Ui.text(this, null, "바로 쓰는 캐릭터", 16f, bold = true).apply { setPadding(d(4), d(24), 0, d(10)) })
            for (three in ready.chunked(3)) {
                val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                for ((name, parts) in three) row.addView(tile(name, parts, parts == now))
                repeat(3 - three.size) { row.addView(View(this).apply { layoutParams = Ui.lp(0, 1, 1f).apply { setMargins(d(4), 0, d(4), 0) } }) }
                root.addView(row)
            }
            root.addView(Ui.text(this, null, "말투", 16f, bold = true).apply { setPadding(d(4), d(16), 0, d(4)) })
            root.addView(Ui.text(this, null, "알림 목록 위에 캐릭터가 한마디 건네요", 13f, Ui.MUTED).apply { setPadding(d(4), 0, 0, d(10)) })
            for (two in (listOf<Tone?>(null) + Tone.values()).chunked(2)) {
                val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                for (t in two) row.addView(toneChip(t, t == tone))
                repeat(2 - two.size) { row.addView(View(this).apply { layoutParams = Ui.lp(0, 1, 1f).apply { setMargins(d(4), 0, d(4), 0) } }) }
                root.addView(row)
            }
        }
    }

    private fun toneChip(tone: Tone?, on: Boolean): View {
        val label = tone?.label ?: "말 없이"
        return Ui.text(this, null, label, 14f, if (on) Ui.PRIMARY_DARK else Ui.MUTED, on).apply {
            gravity = Gravity.CENTER
            minHeight = d(48)
            background = Ui.round(this@CharacterActivity, Ui.CARD, 18, if (on) Ui.PRIMARY else 0, 3)
            layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { setMargins(d(4), 0, d(4), d(8)) }
            contentDescription = label + if (on) ", 선택됨" else ""
            setOnClickListener {
                Prefs.setTone(this@CharacterActivity, tone)
                render()
            }
        }
    }

    private fun tile(name: String, parts: Parts, on: Boolean): View = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
        background = Ui.round(this@CharacterActivity, Ui.CARD, 22, if (on) Ui.PRIMARY else 0, 3)
        layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { setMargins(d(4), 0, d(4), d(8)) }
        setPadding(d(4), d(10), d(4), d(10))
        contentDescription = name + if (on) ", 사용 중" else ""
        setOnClickListener {
            use(parts)
        }
        addView(CharacterView(this@CharacterActivity, CharacterStyle(parts)).apply { layoutParams = Ui.lp(d(76), d(76)) })
        addView(Ui.text(this@CharacterActivity, null, name, 13f, if (on) Ui.PRIMARY_DARK else Ui.MUTED, on).apply { gravity = Gravity.CENTER })
    }
}
