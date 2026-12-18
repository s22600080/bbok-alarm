package kr.bbok.ppyok

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

/** 첫 실행 안내: 무엇을 읽고, 어디에 보관하고, 무엇을 보내지 않는지 먼저 알린다. 동의하기 전에는 알림을 읽지 않는다. */
class OnboardingActivity : Activity() {

    private fun d(v: Int) = Ui.dp(this, v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.screen(this) { root ->
            root.addView(CharacterView(this, Prefs.style(this).copy(imageFile = null)).apply {
                layoutParams = LinearLayout.LayoutParams(d(120), d(120)).apply { gravity = Gravity.CENTER_HORIZONTAL; topMargin = d(16) }
            })
            root.addView(Ui.text(this, null, "뾱이 알림을\n볼 수 있게 해 주세요", 24f, Ui.INK, true).apply {
                gravity = Gravity.CENTER
                setPadding(0, d(16), 0, d(20))
            })
            row(root, "읽는 것", "앱 이름, 알림 제목과 본문, 도착 시각")
            row(root, "보관", "이 기기 안에서 암호화해 7일 동안만")
            row(root, "보내지 않는 것", "알림 내용은 서버나 외부로 가지 않아요. AI로 캐릭터를 만들 때만, 내가 적은 설명이 갑니다")
            row(root, "금융·보안 앱", "알림 내용을 저장하지 않고, 캐릭터도 숨겨요")
            root.addView(Ui.space(this, 20))
            root.addView(Ui.primaryButton(this, "동의하고 시작") {
                Prefs.setOnboarded(this)
                finish()
            })
            root.addView(TextView(this).apply {
                text = "나중에 할게요"
                textSize = 15f
                gravity = Gravity.CENTER
                setTextColor(Ui.MUTED)
                minHeight = d(56)
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, d(56))
                setOnClickListener {
                    Toast.makeText(this@OnboardingActivity, "동의하기 전에는 알림을 읽지 않아요", Toast.LENGTH_SHORT).show()
                    finish()
                }
            })
            root.addView(Ui.text(this, null, "다음 화면부터는 휴대폰 설정이에요. 허용은 거기서 해요.", 13f, Ui.MUTED).apply { gravity = Gravity.CENTER })
        }
    }

    private fun row(root: LinearLayout, title: String, sub: String) {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(d(18), d(14), d(18), d(14))
            background = Ui.round(this@OnboardingActivity, Ui.CARD, 20)
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(10) }
        }
        Ui.text(this, card, title, 16f, Ui.INK, true)
        Ui.text(this, card, sub, 14f, Ui.MUTED)
        root.addView(card)
    }
}
