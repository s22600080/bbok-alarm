package kr.bbok.ppyok

import android.app.Activity
import android.app.AlertDialog
import android.app.TimePickerDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.Toast
import android.widget.TextClock
import android.graphics.Typeface
import androidx.core.app.NotificationManagerCompat

/** 홈: 놓친 알림, 필요한 설정 한 가지, 받은 알림, 내 캐릭터, 설정. */
class MainActivity : Activity() {

    companion object {
        /** 이 화면을 보고 있을 때 새 알림이 오면 목록을 다시 그린다. */
        var live: (() -> Unit)? = null
    }

    private lateinit var holder: LinearLayout

    private fun d(v: Int) = Ui.dp(this, v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.screen(this) { holder = it }
        if (savedInstanceState == null && !Prefs.onboarded(this)) showOnboarding()
    }

    override fun onResume() {
        super.onResume()
        AlarmListener.reconnect(this)
        Snooze.wake(this)
        refresh()
        live = { refresh() }
    }

    override fun onPause() {
        live = null
        super.onPause()
    }

    private fun refresh() {
        holder.removeAllViews()
        val items = Inbox.list(this)
        val missed = items.count { it.state == Inbox.UNREAD || it.state == Inbox.WAITING }

        // 제목
        holder.addView(Ui.text(this, null, "뾱알림", 20f, Ui.PRIMARY_DARK, true).apply { setPadding(d(4), d(8), 0, d(4)) })

        holder.addView(TextClock(this).apply {
            format12Hour = "HH:mm"; format24Hour = "HH:mm"
            textSize = 44f; typeface = Typeface.MONOSPACE
            setTextColor(0xFFE7FF6E.toInt())
            gravity = Gravity.CENTER
            background = Ui.craft(this@MainActivity, 0xFF211D25.toInt())
            setPadding(d(12), d(8), d(16), d(12))
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(8) }
        })

        // 캐릭터와 놓친 알림 수
        holder.addView(CharacterView(this, Prefs.style(this)).apply {
            layoutParams = LinearLayout.LayoutParams(d(150), d(150)).apply { gravity = Gravity.CENTER_HORIZONTAL; topMargin = d(12) }
            contentDescription = "내 캐릭터"
        })
        holder.addView(Ui.text(this, null, if (missed > 0) "놓친 알림이 ${missed}개 있어요" else "놓친 알림이 없어요", 24f, bold = true).apply {
            gravity = Gravity.CENTER
            setPadding(0, d(12), 0, d(4))
        })
        holder.addView(Ui.text(this, null, if (missed > 0) "아래에서 하나씩 확인해 보세요" else "새 알림이 오면 캐릭터가 튀어나와요", 14f, Ui.MUTED).apply { gravity = Gravity.CENTER })

        // 지금 필요한 설정 한 가지
        setupCard()?.let { holder.addView(it) }

        // 받은 알림
        holder.addView(section("받은 알림"))
        if (items.isEmpty()) {
            holder.addView(Ui.text(this, null, "아직 받은 알림이 없어요. 알림 접근을 허용하면 중요한 알림이 여기에 모여요.", 14f, Ui.MUTED).apply { setPadding(d(4), d(4), d(4), d(4)) })
        }
        for (item in items) holder.addView(inboxCard(item))

        // 내 캐릭터
        holder.addView(section("내 캐릭터"))
        holder.addView(row("캐릭터 바꾸기", "고르거나 직접 꾸며요", thumb = true) {
            startActivity(Intent(this, CharacterActivity::class.java))
        })

        // 설정
        holder.addView(section("설정"))
        holder.addView(row("알림 접근", if (listenerGranted()) "켜짐" else "꺼짐") {
            disclose(
                "알림 접근",
                "다른 앱에서 도착한 알림의 앱 이름, 제목, 본문, 시각을 읽어 중요한 알림을 골라 이 기기 안에 암호화해 저장합니다. 밖으로 보내지 않습니다. 기본 목록에 있는 금융·보안 앱과 인증번호가 든 내용은 저장하지 않지만, 모든 금융·보안 앱을 자동으로 찾지는 못합니다. 받은 알림에서 ⋯를 눌러 앱을 금융·보안 앱으로 지정하거나 차단할 수 있습니다."
            ) { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        })
        holder.addView(row("다른 앱 위에 표시", if (Settings.canDrawOverlays(this)) "켜짐" else "꺼짐") {
            disclose(
                "다른 앱 위에 표시",
                "중요한 알림이 오면 다른 앱 화면 위에 캐릭터와 받은 알림 목록을 띄우기 위해 사용합니다."
            ) { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) }
        })
        holder.addView(row("금융 앱에서 캐릭터 숨기기", if (Foreground.hasAccess(this)) "켜짐" else "꺼짐 (선택)") {
            disclose(
                "사용 기록 접근",
                "지금 화면 앞에 있는 앱이 무엇인지 확인해서, 금융·보안 앱이 앞에 있을 때 캐릭터를 숨기기 위해서만 사용합니다. 허용하지 않으면 캐릭터가 금융·보안 앱 위에도 표시됩니다. 사용 기록은 저장하거나 보내지 않습니다."
            ) { startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) }
        })
        holder.addView(row("캐릭터 표시", if (Prefs.overlayOn(this)) "켜짐" else "꺼짐") {
            val on = !Prefs.overlayOn(this)
            Prefs.setOverlayOn(this, on)
            if (!on) Overlay.hide(this)
            refresh()
        })
        val quiet = if (Prefs.quietOn(this)) "${Quiet.clock(Prefs.quietStart(this))}~${Quiet.clock(Prefs.quietEnd(this))}" else "꺼짐"
        holder.addView(row("조용한 시간", quiet) { quietDialog() })
        val every = Snooze.REMIND_CHOICES.firstOrNull { it.second == Prefs.remindEvery(this) } ?: Snooze.REMIND_CHOICES[0]
        holder.addView(row("놓친 알림 다시 알리기", if (every.second == 0) "꺼짐" else every.first) { remindDialog() })
        val must = Prefs.must(this).size
        holder.addView(row("꼭 알려 줄 앱", if (must == 0) "없음" else "${must}개") { mustDialog() })
        if (Settings.canDrawOverlays(this)) holder.addView(row("시험 알림 띄워 보기", "") {
            Prefs.setOverlayOn(this, true)
            Inbox.upsert(this, packageName, "test", "뾱! 이렇게 튀어나와요", "나를 끌어서 옮기거나, 누르면 받은 알림이 열려요", Classifier.B)
            Overlay.onImportant(this)
            refresh()
        })
        holder.addView(row("배터리 최적화 설정", "알림을 놓치지 않게") {
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        })
        for (pkg in Prefs.blocked(this).sorted()) {
            holder.addView(row("알림 다시 받기", Classifier.label(this, pkg)) { Prefs.unblock(this, pkg); refresh() })
        }
        for (pkg in Prefs.extraSecure(this).sorted()) {
            holder.addView(row("금융·보안 앱 지정 해제", Classifier.label(this, pkg)) { Prefs.removeSecure(this, pkg); refresh() })
        }

        holder.addView(section("내 데이터"))
        holder.addView(row("개인정보처리방침", "") {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.PRIVACY_URL)))
        })
        holder.addView(row("저장된 알림 모두 지우기", "") { confirmDeleteAll() })
        holder.addView(Ui.text(this, null, "받은 알림은 이 기기 안에서 암호화해 저장해요. 7일 지난 기록은 앱을 열거나 새 알림이 올 때 정리돼요. 이 앱은 인터넷을 쓰지 않아서 아무것도 밖으로 나가지 않아요.", 12f, Ui.MUTED).apply {
            setPadding(d(4), d(12), d(4), 0)
        })
    }

    // ---- 조각들 ----

    private fun section(title: String) = Ui.text(this, null, title, 16f, bold = true).apply { setPadding(d(4), d(24), 0, d(8)) }

    /** 글자 두 줄 + 오른쪽 값/화살표가 있는 한 줄 카드. 터치 영역 56dp 이상. */
    private fun row(title: String, sub: String, thumb: Boolean = false, onClick: () -> Unit): View {
        val r = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = d(60)
            setPadding(d(16), d(10), d(16), d(10))
            background = Ui.craft(this@MainActivity, Ui.CARD)
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(8) }
            setOnClickListener { onClick() }
        }
        if (thumb) r.addView(CharacterView(this, Prefs.style(this)).apply {
            layoutParams = LinearLayout.LayoutParams(d(44), d(44)).apply { marginEnd = d(12) }
        })
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        Ui.text(this, col, title, 16f, bold = true)
        if (sub.isNotEmpty()) Ui.text(this, col, sub, 13f, Ui.MUTED)
        r.addView(col)
        if (title == "캐릭터 표시") r.addView(Ui.toggleIndicator(this, Prefs.overlayOn(this)))
        r.addView(Ui.text(this, null, "›", 22f, Ui.MUTED).apply { setPadding(d(10), 0, 0, 0) })
        return r
    }

    /** 아직 안 켠 필수 설정 중 첫 번째 하나만 크게 보여 준다. */
    private fun setupCard(): View? {
        val (title, sub, action) = when {
            !Prefs.onboarded(this) -> return null
            !listenerGranted() -> Triple("알림 접근을 켜 주세요", "다른 앱의 알림을 읽어 중요한 것만 모아요", {
                disclose("알림 접근", "다른 앱에서 도착한 알림의 앱 이름, 제목, 본문, 시각을 읽어 중요한 알림을 골라 이 기기 안에 암호화해 저장합니다. 밖으로 보내지 않습니다. 금융·보안 앱의 제목과 본문, 인증번호가 든 내용은 저장하지 않습니다.") {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                }
            })
            !Settings.canDrawOverlays(this) -> Triple("다른 앱 위에 표시를 켜 주세요", "그래야 캐릭터가 다른 앱 위로 튀어나와요", {
                disclose("다른 앱 위에 표시", "중요한 알림이 오면 다른 앱 화면 위에 캐릭터와 받은 알림 목록을 띄우기 위해 사용합니다.") {
                    startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                }
            })
            else -> return null
        }
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(d(20), d(18), d(20), d(18))
            background = Ui.craft(this@MainActivity, Ui.SOFT)
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(20) }
        }
        Ui.text(this, card, title, 17f, Ui.INK, true)
        Ui.text(this, card, sub, 14f, Ui.MUTED).apply { setPadding(0, d(2), 0, d(12)) }
        card.addView(Ui.primaryButton(this, "허용하기") { action() })
        return card
    }

    private fun inboxCard(item: Inbox.Item): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(d(16), d(14), d(16), d(14))
            background = Ui.craft(this@MainActivity, Ui.CARD)
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(10) }
        }
        val count = if (item.count > 1) " · ${item.count}건" else ""
        val head = LinearLayout(this).apply { orientation = if (resources.configuration.fontScale > 1.2f) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        head.addView(Ui.text(this, null, "${Classifier.label(this, item.pkg)} · ${gradeLabel(item.grade)}$count", 13f, Ui.MUTED).apply {
            layoutParams = if (resources.configuration.fontScale > 1.2f) LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT) else LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })
        head.addView(Ui.text(this, null, "${ago(item.posted)} · ${if (item.snoozed) again(item.snoozeUntil) else stateLabel(item.state)}", 13f, if (item.state == Inbox.UNREAD) Ui.PRIMARY_DARK else Ui.MUTED, item.state == Inbox.UNREAD))
        card.addView(head)
        if (item.title.isNotBlank()) Ui.text(this, card, item.title, 16f, bold = true).apply { setPadding(0, d(4), 0, 0) }
        if (item.body.isNotEmpty()) Ui.text(this, card, item.body, 14f)
        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(12) }
        }
        fun act(label: String, soft: Boolean, run: () -> Unit) {
            val b = (if (soft) Ui.softButton(this, label) { run(); Overlay.refresh(); refresh() } else Ui.plainButton(this, label) { run(); Overlay.refresh(); refresh() })
            b.background = Ui.craft(this, if (soft) Ui.SOFT else Ui.BG)
            b.textSize = if (resources.configuration.fontScale > 1.2f) 12f else 14f
            b.layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = d(8) }
            actions.addView(b)
        }
        act("열기", true) { Inbox.setState(this, item.id, Inbox.READ); if (!Opener.open(this, item)) toast("이 앱은 여기서 열 수 없어요") }
        act("나중에", false) { snoozeDialog(item) }
        act("완료", false) { Inbox.setState(this, item.id, Inbox.DONE) }
        // 자주 쓰지 않는 두 가지는 한 번 더 눌러야 나온다.
        val more = Ui.text(this, null, "⋯", 22f, Ui.MUTED, true).apply {
            gravity = Gravity.CENTER
            contentDescription = "더 보기"
            layoutParams = LinearLayout.LayoutParams(d(48), d(48))
            setOnClickListener { moreDialog(item) }
        }
        actions.addView(more)
        card.addView(actions)
        return card
    }

    private fun snoozeDialog(item: Inbox.Item) {
        AlertDialog.Builder(this)
            .setTitle("언제 다시 알려 줄까요?")
            .setItems(Snooze.CHOICES.map { it.first }.toTypedArray()) { _, i ->
                Snooze.set(this, item.id, Snooze.CHOICES[i].second)
                toast("${Snooze.CHOICES[i].first}에 다시 알려 줄게요")
                Overlay.refresh()
                refresh()
            }
            .setNegativeButton("취소", null)
            .show()
    }

    /** 확인하지 않은 알림을 얼마마다 다시 알릴지 정한다. */
    private fun remindDialog() {
        val choices = Snooze.REMIND_CHOICES
        AlertDialog.Builder(this)
            .setTitle("확인할 때까지 ${Snooze.MAX_REMINDS}번 다시 알려요")
            .setSingleChoiceItems(choices.map { it.first }.toTypedArray(), choices.indexOfFirst { it.second == Prefs.remindEvery(this) }) { box, i ->
                Snooze.setRemindEvery(this, choices[i].second)
                box.dismiss()
                refresh()
            }
            .setNegativeButton("취소", null)
            .show()
    }

    /** 은행이나 택배처럼 저절로는 튀어나오지 않는 앱 가운데 꼭 알려 줄 앱을 고른다. */
    private fun mustDialog() {
        val chosen = HashSet(Prefs.must(this))
        val apps = (Inbox.senders(this) + chosen.sorted()).distinct().filter { it != packageName }
        val box = AlertDialog.Builder(this).setTitle("꼭 알려 줄 앱")
        if (apps.isEmpty()) box.setMessage("알림을 보낸 앱이 여기에 나와요. 알림이 몇 개 온 뒤에 다시 열어 주세요.").setPositiveButton("확인", null).show()
        else box.setMultiChoiceItems(apps.map { Classifier.label(this, it) }.toTypedArray(), apps.map { it in chosen }.toBooleanArray()) { _, i, on ->
            if (on) chosen.add(apps[i]) else chosen.remove(apps[i])
        }.setPositiveButton("저장") { _, _ -> Prefs.setMust(this, chosen); refresh() }.setNegativeButton("취소", null).show()
    }

    /** 조용한 시간을 켜고 끄고, 시작과 끝을 정한다. */
    private fun quietDialog() {
        val on = Prefs.quietOn(this)
        val start = Prefs.quietStart(this)
        val end = Prefs.quietEnd(this)
        fun pick(now: Int, save: (Int) -> Unit) =
            TimePickerDialog(this, { _, h, m -> save(h * 60 + m); refresh() }, now / 60, now % 60, false).show()
        AlertDialog.Builder(this)
            .setTitle("조용한 시간")
            .setItems(arrayOf(if (on) "끄기" else "켜기", "시작 시각 (${Quiet.clock(start)})", "끝 시각 (${Quiet.clock(end)})")) { _, i ->
                when (i) {
                    0 -> { Prefs.setQuiet(this, !on); refresh() }
                    1 -> pick(start) { Prefs.setQuiet(this, true, start = it) }
                    else -> pick(end) { Prefs.setQuiet(this, true, end = it) }
                }
            }
            .setNegativeButton("취소", null)
            .show()
    }

    private fun moreDialog(item: Inbox.Item) {
        val app = Classifier.label(this, item.pkg)
        AlertDialog.Builder(this)
            .setTitle(app)
            .setItems(arrayOf("이 앱 알림 더 받지 않기", "금융·보안 앱으로 지정 (내용 저장 안 함)")) { _, which ->
                if (which == 0) {
                    Prefs.block(this, item.pkg)
                    Inbox.deleteByPkg(this, item.pkg)
                    toast("이 앱의 알림은 더 받지 않아요. 설정에서 다시 켤 수 있어요")
                } else {
                    Prefs.addSecure(this, item.pkg)
                    Inbox.deleteByPkg(this, item.pkg)
                    toast("이 앱의 알림은 내용을 저장하지 않아요")
                }
                Overlay.refresh()
                refresh()
            }
            .setNegativeButton("취소", null)
            .show()
    }

    // ---- 동의와 확인 ----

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
        startActivity(Intent(this, OnboardingActivity::class.java))
    }

    // ---- 도우미 ----

    private fun listenerGranted() =
        NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)

    private fun toast(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
    }

    private fun ago(posted: Long): String {
        val min = (System.currentTimeMillis() - posted) / 60_000
        return when {
            min < 1 -> "방금"
            min < 60 -> "${min}분 전"
            min < 24 * 60 -> "${min / 60}시간 전"
            else -> "${min / (24 * 60)}일 전"
        }
    }

    private fun again(at: Long): String {
        val min = (at - System.currentTimeMillis() + 59_999) / 60_000
        return if (min < 60) "${min}분 뒤 다시" else "${(min + 30) / 60}시간 뒤 다시"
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
}
