package kr.bbok.spike

import android.app.Notification
import android.content.ComponentName
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * S1(수신·연결·생존)과 S2(제거 사유)를 기록한다. 원본 알림은 건드리지 않는다(2.4 A안).
 * 자기 앱의 시험 알림도 기록하되 self=true로 구분한다. 외부 앱 알림과 섞지 않도록 하기 위해서다.
 */
class SpikeListener : NotificationListenerService() {

    companion object {
        @Volatile
        var connected = false
        private const val HEARTBEAT_MS = 15 * 60 * 1000L
    }

    private val handler = Handler(Looper.getMainLooper())

    private val heartbeat = object : Runnable {
        override fun run() {
            SpikeLog.add(this@SpikeListener, "S1", "하트비트", "연결=$connected 활성 알림=${activeCount()}건")
            handler.postDelayed(this, HEARTBEAT_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        SpikeLog.add(this, "S1", "서비스 생성", "pid=${Process.myPid()}")
    }

    override fun onListenerConnected() {
        connected = true
        SpikeLog.add(this, "S1", "리스너 연결", "활성 알림 ${activeCount()}건")
        handler.removeCallbacks(heartbeat)
        handler.post(heartbeat)
    }

    override fun onListenerDisconnected() {
        connected = false
        handler.removeCallbacks(heartbeat)
        SpikeLog.add(this, "S1", "리스너 끊김", "재연결 요청")
        requestRebind(ComponentName(this, SpikeListener::class.java))
    }

    override fun onDestroy() {
        connected = false
        handler.removeCallbacks(heartbeat)
        SpikeLog.add(this, "S1", "서비스 종료", "")
        super.onDestroy()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val self = sbn.packageName == packageName
        SpikeLog.add(this, "S1", "수신", describe(sbn) + "|self=$self")
        if (OverlayController.isEnabled(this)) OverlayController.onNotification(this, sbn.packageName)
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification, rankingMap: RankingMap, reason: Int) {
        // 사유 코드를 그대로 남기고, 확인 완료로 해석하지 않는다(7.5).
        SpikeLog.add(this, "S2", "제거", "${describe(sbn)}|reason=$reason(${reasonName(reason)})")
    }

    private fun activeCount(): Int = try {
        activeNotifications?.size ?: 0
    } catch (e: Exception) {
        -1
    }

    private fun describe(sbn: StatusBarNotification): String {
        val n = sbn.notification
        val summary = (n.flags and Notification.FLAG_GROUP_SUMMARY) != 0
        return "pkg=${sbn.packageName}|id=${sbn.id}|key=${Integer.toHexString(sbn.key.hashCode())}" +
            "|group=${n.group ?: "-"}|summary=$summary|ongoing=${sbn.isOngoing}|cat=${n.category ?: "-"}"
    }

    private fun reasonName(r: Int) = when (r) {
        REASON_CLICK -> "CLICK(열람 가능성)"
        REASON_CANCEL -> "CANCEL(사용자 밀기)"
        REASON_CANCEL_ALL -> "CANCEL_ALL(전체 지우기)"
        REASON_APP_CANCEL -> "APP_CANCEL(앱 취소)"
        REASON_APP_CANCEL_ALL -> "APP_CANCEL_ALL"
        REASON_TIMEOUT -> "TIMEOUT"
        REASON_GROUP_SUMMARY_CANCELED -> "GROUP_SUMMARY_CANCELED"
        REASON_LISTENER_CANCEL -> "LISTENER_CANCEL"
        else -> "OTHER"
    }
}
