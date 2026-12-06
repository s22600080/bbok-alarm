package kr.bbok.spike

import android.Manifest
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider

class MainActivity : Activity() {

    companion object {
        private const val REQ_POST = 1
        private const val CHANNEL = "spike"
        private const val GROUP = "spike_group"
        private val RESULTS = listOf("표시됨", "표시 차단", "충돌·경고 발생", "판단 보류")
    }

    private lateinit var status: TextView
    private lateinit var overlayButton: Button
    private lateinit var appInput: EditText
    private lateinit var notesInput: EditText
    private lateinit var resultPick: Spinner
    private lateinit var logView: TextView
    private val handler = Handler(Looper.getMainLooper())
    private var notificationId = 1000

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(24))
        }

        status = textView(col)

        heading(col, "1. 권한과 상태")
        button(col, "알림 접근 설정 열기 (S1)") {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
        button(col, "다른 앱 위에 표시 설정 열기 (S4)") {
            startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
        }
        button(col, "알림 표시 권한 요청 (Android 13 이상)") { requestNotificationPermission() }
        button(col, "배터리 최적화 설정 열기 (S1)") {
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }

        heading(col, "2. 시험 알림 (S1·S2)")
        button(col, "테스트 알림 1개 보내기") { sendTest(1) }
        button(col, "그룹 알림 3개 + 요약 보내기 (S2-6)") { sendTest(3) }

        heading(col, "3. 캐릭터 (S4)")
        overlayButton = button(col, "") { toggleOverlay() }
        button(col, "10초 뒤 캐릭터 표시 (S5: 그 사이 금융·보안 앱으로 이동)") {
            SpikeLog.add(this, "S5", "타이머 시작", "10초 뒤 캐릭터 표시")
            val app = applicationContext
            handler.postDelayed({ OverlayController.show(app, "S5 타이머") }, 10_000L)
        }

        heading(col, "4. 금융·보안 앱 관찰 기록 (S5)")
        textView(col, "직접 관찰한 내용만 적어 주세요. 앱이 자동으로 판정하지 않습니다. 계좌·인증번호 등 개인정보는 적지 마세요.")
        appInput = editField(col, "관찰한 앱 이름과 버전 (예: ○○은행 6.2.1)", multiline = false)
        resultPick = Spinner(this).apply {
            adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, RESULTS)
        }
        col.addView(resultPick)
        notesInput = editField(col, "관찰 내용: 경고 문구, 차단·기능 제한, 캐릭터 표시 위치", multiline = true)
        button(col, "관찰 기록 저장") { saveObservation() }

        heading(col, "5. 로그")
        button(col, "새로고침") { }
        button(col, "로그 내보내기 (공유)") { exportLog() }
        button(col, "로그 지우기") { SpikeLog.clear(this) }
        logView = TextView(this).apply {
            textSize = 10f
            typeface = Typeface.MONOSPACE
            setTextIsSelectable(true)
        }
        col.addView(logView)

        setContentView(ScrollView(this).apply { addView(col) })
        SpikeLog.add(this, "APP", "앱 시작", "pid=${Process.myPid()}")
        refresh()
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_POST) {
            val granted = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
            SpikeLog.add(this, "APP", "알림 표시 권한 응답", "허용=$granted")
            refresh()
        }
    }

    private fun refresh() {
        status.text = listOf(
            "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT}) · ${Build.MANUFACTURER} ${Build.MODEL}",
            "알림 접근: ${listenerGranted()} · 리스너 연결: ${SpikeListener.connected}",
            "알림 표시 권한: ${notificationGranted()} · 다른 앱 위에 표시: ${Settings.canDrawOverlays(this)}",
            "배터리 최적화 제외: ${batteryExempt()} · 캐릭터 설정: ${OverlayController.isEnabled(this)}"
        ).joinToString("\n")
        overlayButton.text = if (OverlayController.isEnabled(this)) "캐릭터 설정 끄기 (S4)" else "캐릭터 설정 켜기 (S4)"
        logView.text = SpikeLog.tail(this)
    }

    private fun listenerGranted() = NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)

    private fun notificationGranted() = Build.VERSION.SDK_INT < 33 ||
        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun batteryExempt() =
        (getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(packageName)

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_POST)
        }
    }

    private fun sendTest(count: Int) {
        if (!notificationGranted()) {
            SpikeLog.add(this, "S1", "테스트 알림 실패", "알림 표시 권한 없음")
            Toast.makeText(this, "알림 표시 권한을 먼저 허용해 주세요", Toast.LENGTH_SHORT).show()
            return
        }
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "시험", NotificationManager.IMPORTANCE_DEFAULT))
        val tap = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )

        fun build(title: String, summary: Boolean) = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText("시험용 알림 · 본문 없음")
            .setContentIntent(tap)
            .setAutoCancel(true)
            .apply {
                if (count > 1) {
                    setGroup(GROUP)
                    setGroupSummary(summary)
                }
            }
            .build()

        repeat(count) {
            val id = ++notificationId
            nm.notify(id, build("테스트 $id", false))
            SpikeLog.add(this, "S1", "테스트 알림 발송", "id=$id 그룹=${count > 1}")
        }
        if (count > 1) {
            val id = ++notificationId
            nm.notify(id, build("그룹 요약", true))
            SpikeLog.add(this, "S2", "그룹 요약 발송", "id=$id")
        }
    }

    private fun toggleOverlay() {
        val on = !OverlayController.isEnabled(this)
        if (on && !Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "먼저 '다른 앱 위에 표시'를 허용해 주세요", Toast.LENGTH_LONG).show()
        }
        OverlayController.setEnabled(this, on)
    }

    private fun saveObservation() {
        val app = appInput.text.toString().trim()
        val notes = notesInput.text.toString().trim()
        if (app.isEmpty() || notes.isEmpty()) {
            Toast.makeText(this, "앱 이름과 관찰 내용을 입력해 주세요", Toast.LENGTH_SHORT).show()
            return
        }
        val result = resultPick.selectedItem as String
        SpikeLog.add(this, "S5", "관찰 기록", "앱=$app | 결과=$result | 내용=$notes")
        appInput.text.clear()
        notesInput.text.clear()
        Toast.makeText(this, "관찰 기록을 저장했어요", Toast.LENGTH_SHORT).show()
    }

    private fun exportLog() {
        val file = SpikeLog.export(this)
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
        val send = Intent(Intent.ACTION_SEND)
            .setType("text/tab-separated-values")
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        startActivity(Intent.createChooser(send, "로그 공유"))
    }

    private fun textView(parent: LinearLayout, label: String = ""): TextView {
        val view = TextView(this).apply {
            textSize = 13f
            setPadding(0, dp(6), 0, dp(6))
            text = label
        }
        parent.addView(view)
        return view
    }

    private fun heading(parent: LinearLayout, label: String) {
        parent.addView(TextView(this).apply {
            text = label
            textSize = 15f
            setTypeface(null, Typeface.BOLD)
            setPadding(0, dp(18), 0, dp(4))
        })
    }

    private fun button(parent: LinearLayout, label: String, action: () -> Unit): Button {
        val view = Button(this).apply {
            text = label
            setOnClickListener {
                action()
                refresh()
            }
        }
        parent.addView(view)
        return view
    }

    private fun editField(parent: LinearLayout, hint: String, multiline: Boolean): EditText {
        val view = EditText(this).apply {
            this.hint = hint
            textSize = 13f
            if (multiline) {
                minLines = 3
                gravity = Gravity.TOP
                inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE
            }
        }
        parent.addView(view)
        return view
    }
}
