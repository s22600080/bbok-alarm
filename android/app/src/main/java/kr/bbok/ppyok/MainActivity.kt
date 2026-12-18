package kr.bbok.ppyok

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.core.app.NotificationManagerCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : Activity() {

    companion object {
        private const val REQ_POST = 1
        private const val PRIVACY_URL = "https://bbok-alarm.vercel.app/privacy.html"
    }

    private lateinit var status: TextView
    private lateinit var inboxBox: LinearLayout
    private lateinit var previewBox: LinearLayout
    private lateinit var characterBox: LinearLayout
    private lateinit var settingsBox: LinearLayout

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(32))
        }
        status = textView(root, "", 13f)
        textView(root, "받은 알림", 16f, bold = true)
        inboxBox = column(root)
        textView(root, "내 캐릭터", 16f, bold = true)
        previewBox = column(root).apply { gravity = Gravity.CENTER_HORIZONTAL }
        characterBox = column(root)
        textView(root, "설정", 16f, bold = true)
        settingsBox = column(root)
        // targetSdk 35+는 화면이 상태 표시줄·내비게이션 막대 밑까지 그려지므로 그만큼 비워 둔다.
        val scroll = ScrollView(this).apply { addView(root) }
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        setContentView(scroll)
        if (!Prefs.onboarded(this)) showOnboarding()
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    private fun refresh() {
        status.text = listOf(
            "알림 접근: ${listenerGranted()} · 연결: ${AlarmListener.connected}",
            "다른 앱 위에 표시: ${Settings.canDrawOverlays(this)} · 캐릭터 표시: ${Prefs.overlayOn(this)}",
            "사용 기록 접근(금융 앱에서 캐릭터 자동 숨김): ${Foreground.hasAccess(this)}"
        ).joinToString("\n")
        renderInbox()
        renderCharacter()
        renderSettings()
    }

    private fun renderInbox() {
        inboxBox.removeAllViews()
        val items = Inbox.list(this)
        if (items.isEmpty()) {
            textView(inboxBox, "아직 받은 알림이 없어요. 알림 접근을 허용하면 중요한 알림이 여기에 모입니다.", 13f)
            return
        }
        for (item in items) {
            val card = column(inboxBox).apply {
                setPadding(dp(12), dp(10), dp(12), dp(10))
                background = cardBackground()
            }
            val count = if (item.count > 1) " · ${item.count}건" else ""
            textView(card, "${gradeLabel(item.grade)} · ${Classifier.label(this, item.pkg)} · ${stateLabel(item.state)}$count", 11f)
            textView(card, item.title, 15f, bold = true)
            if (item.body.isNotEmpty()) textView(card, item.body, 13f)
            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            card.addView(row)
            button(row, "열기") {
                Inbox.setState(this, item.id, Inbox.READ)
                launch(item.pkg)
            }
            button(row, "나중에") { Inbox.setState(this, item.id, Inbox.WAITING) }
            button(row, "완료") { Inbox.setState(this, item.id, Inbox.DONE) }
            button(row, "앱 끄기") {
                Prefs.block(this, item.pkg)
                Inbox.deleteByPkg(this, item.pkg)
                toast("이 앱의 알림은 더 받지 않아요")
            }
        }
    }

    private fun renderCharacter() {
        val style = Prefs.style(this)
        previewBox.removeAllViews()
        previewBox.addView(CharacterView(this, style).apply {
            layoutParams = LinearLayout.LayoutParams(dp(150), dp(150))
        })
        characterBox.removeAllViews()
        val ai = if (style.imageFile != null) " · AI 생성본" else ""
        textView(
            characterBox,
            "색 ${colorName(style.color)} · 표정 ${moodName(style.mood)} · 장식 ${accessoryName(style.accessory)}$ai",
            13f
        )
        button(characterBox, "색 바꾸기") {
            val nextColor = next(CharacterStyle.COLORS.keys.toList(), style.color)
            Prefs.setStyle(this, style.copy(color = nextColor, imageFile = null))
        }
        button(characterBox, "표정 바꾸기") {
            val nextMood = next(CharacterStyle.MOODS, style.mood)
            Prefs.setStyle(this, style.copy(mood = nextMood, imageFile = null))
        }
        button(characterBox, "장식 바꾸기") {
            val nextAccessory = next(CharacterStyle.ACCESSORIES, style.accessory)
            Prefs.setStyle(this, style.copy(accessory = nextAccessory, imageFile = null))
        }
        button(characterBox, "AI로 새로 만들기") { makeAi(style) }
        textView(
            characterBox,
            "AI 생성에는 고른 선택값만 서버로 보냅니다. 알림 내용은 보내지 않습니다. 서버가 준비되지 않으면 기본 캐릭터를 씁니다.",
            12f
        )
    }

    private fun makeAi(style: CharacterStyle) {
        toast("캐릭터를 만드는 중이에요. 잠시 기다려 주세요.")
        CharacterRemote.generate(this, style) { result ->
            if (result == null) {
                toast("서버에서 만들지 못했어요. 기본 캐릭터를 그대로 씁니다.")
            } else {
                Prefs.setStyle(this, result)
            }
            refresh()
        }
    }

    private fun renderSettings() {
        settingsBox.removeAllViews()
        button(settingsBox, "알림 접근 설정 열기") {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
        button(settingsBox, "다른 앱 위에 표시 허용하기") {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        }
        button(settingsBox, "사용 기록 접근 허용하기 (금융 앱에서 캐릭터 자동 숨김)") {
            startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
        }
        button(settingsBox, "알림 표시 권한 요청 (Android 13 이상)") {
            if (Build.VERSION.SDK_INT >= 33) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_POST)
            }
        }
        button(settingsBox, "캐릭터 표시: ${if (Prefs.overlayOn(this)) "켜짐" else "꺼짐"}") {
            val on = !Prefs.overlayOn(this)
            Prefs.setOverlayOn(this, on)
            if (!on) Overlay.hide(this)
        }
        button(settingsBox, "배터리 최적화 설정 열기") {
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }
        button(settingsBox, "개인정보처리방침 보기") {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(PRIVACY_URL)))
        }
        button(settingsBox, "저장된 알림 모두 지우기") { confirmDeleteAll() }
        textView(
            settingsBox,
            "받은 알림은 이 기기 안에서 암호화해 저장하고, 7일이 지나면 자동으로 지웁니다. 알림 내용은 서버나 외부로 보내지 않습니다.",
            12f
        )
    }

    private fun confirmDeleteAll() {
        AlertDialog.Builder(this)
            .setTitle("저장된 알림을 모두 지울까요?")
            .setMessage("뾱알림 안에 저장된 알림 기록이 지워집니다. 원래 앱의 알림은 그대로 남습니다.")
            .setPositiveButton("지우기") { _, _ ->
                Inbox.deleteAll(this)
                Overlay.hide(this)
                refresh()
            }
            .setNegativeButton("취소") { _, _ -> }
            .show()
    }

    private fun showOnboarding() {
        AlertDialog.Builder(this)
            .setTitle("뾱알림을 시작하기 전에")
            .setMessage(
                "· 알림 접근 권한으로 다른 앱의 알림을 읽습니다.\n" +
                    "· 받은 알림은 이 기기 안에서 암호화해 최대 7일 보관합니다.\n" +
                    "· 알림 내용은 서버나 외부로 보내지 않습니다.\n" +
                    "· 원래 앱의 알림은 그대로 두고, 언제든 뾱알림에서 지울 수 있습니다.\n" +
                    "· 금융·보안 앱의 알림은 내용을 저장하지 않습니다."
            )
            .setPositiveButton("동의하고 시작") { _, _ -> Prefs.setOnboarded(this) }
            .setNegativeButton("나중에") { _, _ -> }
            .setCancelable(false)
            .show()
    }

    private fun listenerGranted() =
        NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)

    private fun launch(pkg: String) {
        packageManager.getLaunchIntentForPackage(pkg)?.let { startActivity(it) }
    }

    private fun toast(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
    }

    private fun <T> next(list: List<T>, current: T): T {
        val i = list.indexOf(current)
        return list[(i + 1) % list.size]
    }

    private fun gradeLabel(grade: String) = when (grade) {
        Classifier.A -> "긴급"
        Classifier.B -> "중요"
        Classifier.C -> "일반"
        else -> "낮음"
    }

    private fun stateLabel(state: String) = when (state) {
        Inbox.UNREAD -> "미확인"
        Inbox.READ -> "열람"
        Inbox.WAITING -> "나중에"
        else -> "완료"
    }

    private fun colorName(key: String) = when (key) {
        "lilac" -> "라일락"
        "sage" -> "세이지"
        "peach" -> "살구"
        else -> "하늘"
    }

    private fun moodName(key: String) = when (key) {
        "surprised" -> "놀람"
        "calm" -> "차분"
        else -> "반가움"
    }

    private fun accessoryName(key: String) = when (key) {
        "ear" -> "귀"
        "sparkle" -> "반짝임"
        "bow" -> "리본"
        else -> "없음"
    }

    private fun textView(parent: LinearLayout, message: String, size: Float = 13f, bold: Boolean = false): TextView {
        val view = TextView(this).apply {
            text = message
            textSize = size
            setPadding(0, dp(4), 0, dp(4))
            if (bold) setTypeface(null, Typeface.BOLD)
        }
        parent.addView(view)
        return view
    }

    private fun column(parent: LinearLayout): LinearLayout =
        LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }.also { parent.addView(it) }

    private fun button(parent: LinearLayout, label: String, action: () -> Unit) {
        parent.addView(Button(this).apply {
            text = label
            setOnClickListener {
                action()
                refresh()
            }
        })
    }

    private fun cardBackground() = GradientDrawable().apply {
        setColor(Color.WHITE)
        cornerRadius = dp(14).toFloat()
        setStroke(dp(1), 0xFFE5E6DD.toInt())
    }
}
