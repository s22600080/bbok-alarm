package kr.ppyok.spike

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var status: TextView
    private lateinit var logView: TextView

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12), dp(12), dp(12), dp(12)) }
        status = TextView(this); col.addView(status)
        fun btn(t: String, a: () -> Unit) = col.addView(Button(this).apply { text = t; setOnClickListener { a(); refresh() } })

        btn("1. 알림 접근 설정 열기") { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        btn("2. 다른 앱 위에 표시 설정 열기") {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        }
        btn("3. 사용 기록 접근 설정 열기 (S5 포그라운드 기록용)") { startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) }
        btn("4. 알림 권한 요청 (Android 13+)") {
            if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        }
        btn("배터리 최적화 설정 열기 (S1)") { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) }
        btn("S1/S2: 테스트 알림 1개 보내기") { sendTest(1) }
        btn("S2-6: 그룹 알림 3개 + 요약 보내기") { sendTest(3) }
        btn("S2-4: 테스트 알림 앱에서 취소") { cancelTests() }
        btn("S2-5: 10초 뒤 자동으로 사라지는 알림") { sendTest(1, timeoutMs = 10_000) }
        btn("S4: 캐릭터 표시") { Overlay.showCharacter(this, "manual") }
        btn("S4: 캐릭터 숨기기") { Overlay.hideAll(this) }
        btn("S5: 10초 뒤 캐릭터 표시 (그 사이 금융앱으로 이동)") { Overlay.showAfterDelay(this, 10) }
        for (m in listOf("경고없음", "경고있음", "차단·기능제한")) {
            // 메모를 누를 때는 이 앱이 앞에 있으므로, 10초 타이머가 표시를 시도한 시점의 앱을 대상으로 남긴다.
            btn("S5 메모: $m") { SpikeLog.e("S5_NOTE", "result" to m, "target" to (Overlay.lastS5Target ?: "unknown")) }
        }
        btn("로그 새로고침") {}
        btn("로그 파일로 저장 (시험 결과 제출용)") { chooseLogFile() }
        btn("최근 로그 복사") { copyRecentLog() }
        btn("로그 지우기") { confirmClear() }
        logView = TextView(this).apply { textSize = 10f; typeface = android.graphics.Typeface.MONOSPACE; setTextIsSelectable(true) }
        col.addView(logView)
        setContentView(ScrollView(this).apply { fitsSystemWindows = true; addView(col) })
    }

    override fun onResume() {
        super.onResume()
        SpikeLog.e("PERM_STATE", "listenerEnabled" to listenerEnabled(), "connected" to SpikeListener.connected,
            "overlay" to Overlay.canDraw(this), "usage" to Overlay.usageAllowed(this),
            "notify" to notifyEnabled(), "batteryExempt" to batteryExempt())
        refresh()
    }

    private fun listenerEnabled(): Boolean {
        val s = Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: return false
        return s.contains(packageName)
    }

    private fun notifyEnabled() = getSystemService(NotificationManager::class.java).areNotificationsEnabled()

    private fun batteryExempt() = getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

    /** 설계서 10.10 결과 기록 양식에 필요한 기기·앱·권한·배터리 정보. */
    private fun deviceInfo() = "기기=${Build.MANUFACTURER} ${Build.MODEL} | Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})" +
        " | 앱=${packageManager.getPackageInfo(packageName, 0).versionName}" +
        " | 알림접근=${listenerEnabled()} 알림표시=${notifyEnabled()} 오버레이=${Overlay.canDraw(this)} 사용기록=${Overlay.usageAllowed(this)}" +
        " | 배터리최적화제외=${batteryExempt()}"

    private fun fullReport() = deviceInfo() + "\n" + SpikeLog.all()

    /** 저장 위치를 고르게 한다. 저장 권한은 필요 없다. */
    @Suppress("DEPRECATION")
    private fun chooseLogFile() {
        val name = "spike_log_" + SimpleDateFormat("yyyyMMdd_HHmm", Locale.KOREA).format(Date()) + ".txt"
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("text/plain")
            .putExtra(Intent.EXTRA_TITLE, name)
        try {
            startActivityForResult(intent, SAVE_LOG)
        } catch (e: Exception) {
            Toast.makeText(this, "파일 저장 화면을 열 수 없습니다.", Toast.LENGTH_LONG).show()
        }
    }

    @Deprecated("Deprecated in Java")
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != SAVE_LOG || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        val saved = try {
            contentResolver.openOutputStream(uri)?.use { it.write(fullReport().toByteArray()); true } ?: false
        } catch (e: Exception) {
            SpikeLog.e("LOG_SAVE_FAIL", "err" to e.javaClass.simpleName)
            false
        }
        Toast.makeText(this, if (saved) "저장했습니다." else "저장하지 못했습니다. 다시 시도해 주세요.", Toast.LENGTH_LONG).show()
    }

    /** 클립보드는 큰 글을 담지 못하므로 끝부분만 복사한다. 전체는 파일 저장을 쓴다. */
    private fun copyRecentLog() {
        val all = SpikeLog.all()
        val cut = all.length > CLIP_LIMIT
        val body = if (cut) all.takeLast(CLIP_LIMIT).substringAfter('\n') else all
        (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
            .setPrimaryClip(ClipData.newPlainText("spike_log", deviceInfo() + "\n" + body))
        Toast.makeText(this, if (cut) "최근 부분만 복사했습니다. 전체는 파일로 저장하세요." else "복사됨", Toast.LENGTH_LONG).show()
    }

    private fun confirmClear() {
        AlertDialog.Builder(this)
            .setMessage("로그를 모두 지울까요? 되돌릴 수 없습니다.")
            .setNegativeButton("취소", null)
            .setPositiveButton("지우기") { _, _ -> SpikeLog.clear(); refresh() }
            .show()
    }

    private fun refresh() {
        status.text = "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT}) ${Build.MANUFACTURER} ${Build.MODEL}\n" +
            "알림 접근: ${listenerEnabled()} / 리스너 연결: ${SpikeListener.connected}\n" +
            "오버레이: ${Overlay.canDraw(this)} / 사용기록: ${Overlay.usageAllowed(this)}\n" +
            "알림 표시: ${notifyEnabled()} / 배터리 최적화 제외: ${batteryExempt()}"
        logView.text = SpikeLog.tail(80)
    }

    /** 하나씩 취소해야 APP_CANCEL이 된다. cancelAll()은 APP_CANCEL_ALL. */
    private fun cancelTests() {
        val nm = getSystemService(NotificationManager::class.java)
        val active = nm.activeNotifications
        if (active.isEmpty()) {
            Toast.makeText(this, "취소할 테스트 알림이 없습니다. 먼저 알림을 보내 주세요.", Toast.LENGTH_SHORT).show()
            return
        }
        active.forEach {
            SpikeLog.e("CANCEL_REQUEST", "id" to it.id)
            nm.cancel(it.tag, it.id)
        }
    }

    /** 앱을 다시 켜거나 화면을 돌려도 ID가 겹치지 않도록 저장한다. */
    private fun nextId(): Int {
        val prefs = getSharedPreferences("spike", Context.MODE_PRIVATE)
        val id = prefs.getInt("nid", 1000) + 1
        prefs.edit().putInt("nid", id).apply()
        return id
    }

    private fun sendTest(count: Int, timeoutMs: Long = 0) {
        val nm = getSystemService(NotificationManager::class.java)
        // 알림이 꺼진 상태에서 SENT를 남기면 S1의 수신 기록률이 틀어진다.
        if (!nm.areNotificationsEnabled()) {
            SpikeLog.e("SEND_BLOCKED", "reason" to "notifications_disabled")
            Toast.makeText(this, "알림이 꺼져 있습니다. 4번 버튼이나 설정에서 허용해 주세요.", Toast.LENGTH_LONG).show()
            return
        }
        nm.createNotificationChannel(NotificationChannel("spike", "Spike 테스트", NotificationManager.IMPORTANCE_DEFAULT))
        // 앱 알림은 켜져 있어도 이 채널만 꺼 둘 수 있다.
        if (nm.getNotificationChannel("spike")?.importance == NotificationManager.IMPORTANCE_NONE) {
            SpikeLog.e("SEND_BLOCKED", "reason" to "channel_disabled")
            Toast.makeText(this, "'Spike 테스트' 알림 채널이 꺼져 있습니다. 설정에서 켜 주세요.", Toast.LENGTH_LONG).show()
            return
        }
        val pi = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        fun build(title: String, group: Boolean, summary: Boolean = false) =
            Notification.Builder(this, "spike")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title).setContentText("spike test")
                .setContentIntent(pi).setAutoCancel(true)
                .apply { if (group) setGroup("spike_g"); if (summary) setGroupSummary(true); if (timeoutMs > 0) setTimeoutAfter(timeoutMs) }
                .build()
        for (i in 1..count) {
            val id = nextId()
            nm.notify(id, build("테스트 $id", count > 1))
            SpikeLog.e("SENT", "id" to id, "grouped" to (count > 1), "timeoutMs" to timeoutMs)
        }
        if (count > 1) {
            val id = nextId()
            nm.notify(id, build("그룹 요약", true, true))
            SpikeLog.e("SENT", "id" to id, "summary" to true)
        }
    }

    private companion object {
        const val SAVE_LOG = 2
        const val CLIP_LIMIT = 100_000
    }
}
