package kr.bbok.ppyok

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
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
                toast("이 앱의 알림은 더 받지 않아요. 설정에서 다시 켤 수 있어요")
            }
            val row2 = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            card.addView(row2)
            button(row2, "금융·보안 앱으로 지정") {
                Prefs.addSecure(this, item.pkg)
                Inbox.deleteByPkg(this, item.pkg)
                toast("이 앱의 알림은 내용을 저장하지 않아요")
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
            applyStyle(style.copy(color = nextColor, imageFile = null))
        }
        button(characterBox, "표정 바꾸기") {
            val nextMood = next(CharacterStyle.MOODS, style.mood)
            applyStyle(style.copy(mood = nextMood, imageFile = null))
        }
        button(characterBox, "장식 바꾸기") {
            val nextAccessory = next(CharacterStyle.ACCESSORIES, style.accessory)
            applyStyle(style.copy(accessory = nextAccessory, imageFile = null))
        }
        button(characterBox, "AI로 새로 만들기") { askDescription(style) }
        textView(
            characterBox,
            "AI 생성에는 내가 적은 캐릭터 설명과 이 설치를 구분하는 익명 번호만 서버로 보냅니다. 알림 내용은 보내지 않습니다. 하루 3번까지 만들 수 있고, 서버가 준비되지 않으면 지금 캐릭터를 씁니다.",
            12f
        )
    }

    private val artStyles = listOf("soft3d" to "말랑 3D", "line" to "귀여운 선", "watercolor" to "수채화", "pixel" to "픽셀")

    /** 원하는 모습을 말로 적고 그림 느낌을 고르게 한다. 이 두 가지만 서버로 간다. */
    private fun askDescription(style: CharacterStyle) {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), 0)
        }
        val input = android.widget.EditText(this).apply {
            hint = "예: 졸린 얼굴의 갈색 곰이고, 파란 비니를 쓰고 있어요"
            filters = arrayOf(android.text.InputFilter.LengthFilter(100))
            minLines = 3
            gravity = Gravity.TOP
        }
        box.addView(input)
        textView(box, "이름·연락처 같은 개인 정보는 적지 마세요. 적은 글은 그림을 만들 때만 쓰이고 저장되지 않아요.", 12f)
        val group = android.widget.RadioGroup(this).apply { orientation = android.widget.RadioGroup.VERTICAL }
        artStyles.forEachIndexed { i, (_, label) ->
            group.addView(android.widget.RadioButton(this).apply { id = i + 1; text = label; isChecked = i == 0 })
        }
        box.addView(group)
        AlertDialog.Builder(this)
            .setTitle("어떤 모습이 되고 싶어요?")
            .setView(ScrollView(this).apply { addView(box) })
            .setPositiveButton("만들기") { _, _ ->
                val text = input.text.toString().trim()
                if (text.length < 2) {
                    toast("설명을 두 글자 이상 적어 주세요")
                } else {
                    makeAi(text, artStyles[(group.checkedRadioButtonId - 1).coerceIn(0, artStyles.lastIndex)].first, style)
                }
            }
            .setNegativeButton("취소", null)
            .show()
    }

    private fun makeAi(description: String, art: String, style: CharacterStyle) {
        toast("캐릭터를 그리는 중이에요. 잠시 기다려 주세요.")
        Api.generate(this, description, art, style) { outcome ->
            when (outcome) {
                is Api.Outcome.Generated -> {
                    applyStyle(outcome.style)
                    if (outcome.remaining >= 0) toast("완성! 오늘 ${outcome.remaining}번 더 만들 수 있어요")
                }
                is Api.Outcome.Failed -> toast(outcome.message)
            }
            refresh()
        }
    }

    private fun applyStyle(style: CharacterStyle) {
        Prefs.setStyle(this, style)
        Overlay.restyle(this)
    }

    /** 첫 실행 안내에 동의하기 전에는 권한 화면으로 보내지 않는다. 동의했으면 권한마다 쓰임새를 먼저 알린다. */
    private fun disclose(title: String, message: String, action: () -> Unit) {
        if (!Prefs.onboarded(this)) {
            showOnboarding()
            return
        }
        AlertDialog.Builder(this)
            .setTitle(title)
            .setMessage(message)
            .setPositiveButton("계속") { _, _ -> action() }
            .setNegativeButton("취소") { _, _ -> }
            .show()
    }

    private fun renderSettings() {
        settingsBox.removeAllViews()
        button(settingsBox, "알림 접근 설정 열기") {
            disclose(
                "알림 접근",
                "다른 앱에서 도착한 알림의 앱 이름, 제목, 본문, 시각을 읽어 중요한 알림을 골라 이 기기 안에 암호화해 저장합니다. 서버로 보내지 않습니다. 금융·보안 앱은 제목과 본문을 저장하지 않습니다."
            ) { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        }
        button(settingsBox, "다른 앱 위에 표시 허용하기") {
            disclose(
                "다른 앱 위에 표시",
                "중요한 알림이 오면 다른 앱 화면 위에 캐릭터와 받은 알림 목록을 띄우기 위해 사용합니다."
            ) { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) }
        }
        button(settingsBox, "사용 기록 접근 허용하기 (금융 앱에서 캐릭터 자동 숨김)") {
            disclose(
                "사용 기록 접근",
                "지금 화면 앞에 있는 앱이 무엇인지 확인해서, 금융·보안 앱이 앞에 있을 때 캐릭터를 숨기기 위해서만 사용합니다. 허용하지 않으면 캐릭터가 금융·보안 앱 위에도 표시됩니다. 사용 기록은 저장하거나 보내지 않습니다."
            ) { startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) }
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
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.PRIVACY_URL)))
        }
        button(settingsBox, "저장된 알림 모두 지우기") { confirmDeleteAll() }
        button(settingsBox, "서버에 있는 내 데이터 지우기") { confirmDeleteServerData() }
        for (pkg in Prefs.blocked(this).sorted()) {
            button(settingsBox, "알림 다시 받기: ${Classifier.label(this, pkg)}") { Prefs.unblock(this, pkg) }
        }
        for (pkg in Prefs.extraSecure(this).sorted()) {
            button(settingsBox, "금융·보안 앱 지정 해제: ${Classifier.label(this, pkg)}") { Prefs.removeSecure(this, pkg) }
        }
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

    private fun confirmDeleteServerData() {
        AlertDialog.Builder(this)
            .setTitle("서버에 있는 데이터를 지울까요?")
            .setMessage("AI 캐릭터를 만들 때 서버에 등록된 익명 번호와 사용 기록이 지워집니다. 이 기기에 저장된 알림과 캐릭터는 그대로입니다.")
            .setPositiveButton("지우기") { _, _ ->
                Api.deleteServerData(this) { ok ->
                    toast(if (ok) "서버 데이터를 지웠어요" else "지우지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요")
                }
            }
            .setNegativeButton("취소") { _, _ -> }
            .show()
    }

    private fun showOnboarding() {
        AlertDialog.Builder(this)
            .setTitle("뾱알림을 시작하기 전에")
            .setMessage(
                    "· 알림 접근 권한으로 다른 앱의 알림을 읽습니다.\n" +
                    "· 다른 앱 위에 캐릭터와 알림 목록을 띄웁니다.\n" +
                    "· 사용 기록 접근은 금융·보안 앱에서 캐릭터를 숨기는 데만 씁니다.\n" +
                    "· 받은 알림은 이 기기 안에서 암호화해 최대 7일 보관합니다.\n" +
                    "· 알림 내용은 서버나 외부로 보내지 않습니다. AI 캐릭터를 만들 때만 고른 선택값과 익명 번호가 서버로 갑니다.\n" +
                    "· 원래 앱의 알림은 그대로 두고, 언제든 뾱알림에서 지울 수 있습니다.\n" +
                    "· 금융·보안 앱의 알림은 내용을 저장하지 않습니다."
            )
            .setPositiveButton("동의하고 시작") { _, _ -> Prefs.setOnboarded(this) }
            .setNegativeButton("나중에") { _, _ -> toast("동의하기 전에는 알림을 읽지 않아요") }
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
