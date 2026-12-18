package kr.bbok.ppyok

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.TextView

/** 내 캐릭터 고르기: 기본 캐릭터, AI로 만든 캐릭터 모음, 간단하게 꾸미기. */
class CharacterActivity : Activity() {

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun d(v: Int) = Ui.dp(this, v)

    private fun render() {
        val style = Prefs.style(this)
        val items = Gallery.list(this)
        val usingAi = style.imageFile != null
        Ui.screen(this) { root ->
            root.addView(Ui.header(this, "내 캐릭터"))

            // 미리보기
            val preview = FrameLayout(this).apply {
                background = Ui.round(this@CharacterActivity, Ui.SOFT, 32)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(236)).apply { topMargin = d(4) }
            }
            preview.addView(CharacterView(this, style).apply {
                layoutParams = FrameLayout.LayoutParams(d(190), d(190), Gravity.CENTER)
                contentDescription = "지금 캐릭터"
            })
            preview.addView(TextView(this).apply {
                text = if (usingAi) "사용 중 · AI 캐릭터" else "사용 중 · 기본 캐릭터"
                textSize = 13f
                setTextColor(Ui.PRIMARY_DARK)
                setTypeface(null, android.graphics.Typeface.BOLD)
                gravity = Gravity.CENTER
                setPadding(d(12), 0, d(12), 0)
                background = Ui.round(this@CharacterActivity, Ui.CARD, 15)
                layoutParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, d(30), Gravity.TOP or Gravity.START)
                    .apply { setMargins(d(16), d(16), 0, 0) }
            })
            root.addView(preview)

            // 기본 캐릭터
            val base = style.copy(imageFile = null)
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(d(16), 0, d(16), 0)
                background = Ui.round(this@CharacterActivity, Ui.CARD, 22, if (!usingAi) Ui.PRIMARY else 0, 3)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(76)).apply { topMargin = d(12) }
                setOnClickListener { choose(base) }
            }
            row.addView(CharacterView(this, base).apply { layoutParams = Ui.lp(d(48), d(48)) })
            val col = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(d(14), 0, 0, 0)
                layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            Ui.text(this, col, "기본 캐릭터", 16f, bold = true)
            Ui.text(this, col, "아무것도 안 해도 바로 써요", 13f, Ui.MUTED)
            row.addView(col)
            if (!usingAi) row.addView(Ui.text(this, null, "✓", 18f, Ui.PRIMARY, true))
            root.addView(row)

            // AI로 만든 내 캐릭터
            val titleRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(20) }
            }
            titleRow.addView(Ui.text(this, null, "AI로 만든 내 캐릭터", 16f, bold = true).apply { layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) })
            titleRow.addView(Ui.text(this, null, "${items.size} / ${Gallery.MAX}", 13f, Ui.MUTED))
            root.addView(titleRow)

            val tiles = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, d(10), 0, 0) }
            for (e in items) tiles.addView(tile(e, style.imageFile == e.file, style))
            tiles.addView(newTile())
            root.addView(HorizontalScrollView(this).apply {
                isHorizontalScrollBarEnabled = false
                addView(tiles)
            })
            if (items.isNotEmpty()) {
                root.addView(Ui.text(this, null, "길게 누르면 지울 수 있어요", 12f, Ui.MUTED).apply { setPadding(0, d(6), 0, 0) })
            }

            // 직접 꾸미기 (AI 없이)
            val decorate = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(d(16), 0, d(16), 0)
                background = Ui.round(this@CharacterActivity, Ui.CARD, 22)
                layoutParams = Ui.lp(LinearLayout.LayoutParams.MATCH_PARENT, d(68)).apply { topMargin = d(20) }
                setOnClickListener { startActivity(Intent(this@CharacterActivity, DecorateActivity::class.java)) }
            }
            val dc = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutParams = Ui.lp(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) }
            Ui.text(this, dc, "직접 꾸미기", 16f, bold = true)
            Ui.text(this, dc, "AI 없이 파츠를 골라 조합해요", 13f, Ui.MUTED)
            decorate.addView(dc)
            decorate.addView(Ui.text(this, null, "›", 22f, Ui.MUTED))
            root.addView(decorate)

            root.addView(Ui.space(this, 24))
            root.addView(Ui.primaryButton(this, "AI로 새 캐릭터 만들기") { openMake() })
        }
    }

    private fun tile(e: Gallery.Entry, selected: Boolean, style: CharacterStyle): View {
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            layoutParams = Ui.lp(d(84), LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = d(10) }
        }
        val box = FrameLayout(this).apply {
            background = Ui.round(this@CharacterActivity, Ui.CARD, 24, if (selected) Ui.PRIMARY else 0, 3)
            layoutParams = Ui.lp(d(84), d(84))
            contentDescription = "AI 캐릭터 ${e.label}" + if (selected) ", 사용 중" else ""
            setOnClickListener { choose(style.copy(imageFile = e.file)) }
            setOnLongClickListener { confirmRemove(e); true }
        }
        box.addView(CharacterView(this, style.copy(imageFile = e.file)).apply {
            layoutParams = FrameLayout.LayoutParams(d(64), d(64), Gravity.CENTER)
        })
        col.addView(box)
        col.addView(Ui.text(this, null, e.label, 12f, Ui.MUTED).apply {
            maxLines = 1
            gravity = Gravity.CENTER
            setPadding(0, d(4), 0, 0)
        })
        return col
    }

    private fun newTile(): View {
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            layoutParams = Ui.lp(d(84), LinearLayout.LayoutParams.WRAP_CONTENT)
        }
        col.addView(FrameLayout(this).apply {
            background = Ui.round(this@CharacterActivity, Ui.SOFTER, 24, Ui.PRIMARY, 2, dashed = true)
            layoutParams = Ui.lp(d(84), d(84))
            contentDescription = "AI로 새 캐릭터 만들기"
            addView(Ui.text(this@CharacterActivity, null, "+", 30f, Ui.PRIMARY, true).apply {
                layoutParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER)
            })
            setOnClickListener { openMake() }
        })
        col.addView(Ui.text(this, null, "새로 만들기", 12f, Ui.PRIMARY_DARK, true).apply {
            gravity = Gravity.CENTER
            setPadding(0, d(4), 0, 0)
        })
        return col
    }

    private fun openMake() = startActivity(Intent(this, AiMakeActivity::class.java))

    private fun choose(style: CharacterStyle) {
        Prefs.setStyle(this, style)
        Overlay.restyle(this)
        render()
    }

    private fun confirmRemove(e: Gallery.Entry) {
        AlertDialog.Builder(this)
            .setTitle("이 캐릭터를 지울까요?")
            .setMessage("기기에 저장된 그림이 지워져요. 지금 쓰고 있다면 기본 캐릭터로 돌아가요.")
            .setPositiveButton("지우기") { _, _ ->
                val cur = Prefs.style(this)
                if (cur.imageFile == e.file) {
                    Prefs.setStyle(this, cur.copy(imageFile = null))
                    Overlay.restyle(this)
                }
                Gallery.remove(this, e.id)
                render()
            }
            .setNegativeButton("취소", null)
            .show()
    }
}
