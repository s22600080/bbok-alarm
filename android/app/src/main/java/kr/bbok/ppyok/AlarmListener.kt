package kr.bbok.ppyok

import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * 원본 알림은 건드리지 않는다(설계서 2.4 A안). 알림을 읽어 등급을 매기고 인박스에 저장한다.
 * 금융·보안 앱의 알림은 제목·본문을 저장하지 않는다(8.2).
 */
class AlarmListener : NotificationListenerService() {

    companion object {
        @Volatile
        var connected = false
    }

    override fun onListenerConnected() {
        connected = true
        Inbox.purgeExpired(this)
    }

    override fun onListenerDisconnected() {
        connected = false
        requestRebind(ComponentName(this, AlarmListener::class.java))
    }

    override fun onNotificationPosted(sbn: StatusBarNotification, rankingMap: RankingMap) {
        // 첫 실행 안내에 동의하기 전에는 아무것도 읽거나 저장하지 않는다.
        if (!Prefs.onboarded(this)) return
        val pkg = sbn.packageName
        if (pkg == packageName || pkg in Prefs.blocked(this)) return

        val n = sbn.notification
        val grade = Classifier.grade(n) ?: return
        val ranking = Ranking()
        val importance = if (rankingMap.getRanking(sbn.key, ranking)) {
            ranking.importance
        } else {
            NotificationManager.IMPORTANCE_DEFAULT
        }

        val secure = Classifier.isSecure(this, pkg)
        val title = if (secure) "금융·보안 앱 알림" else text(n, Notification.EXTRA_TITLE)
        val body = if (secure) "" else text(n, Notification.EXTRA_TEXT)

        Inbox.upsert(this, pkg, sbn.key, title, body, grade)

        if (!secure && Prefs.overlayOn(this) && Classifier.canShowCharacter(grade, importance)) {
            Overlay.onImportant(this)
        } else {
            Overlay.refresh()
        }
    }

    /**
     * 원래 앱에서 알림을 눌러 열었거나 앱이 스스로 거두면 처리된 것으로 보고 완료로 바꾼다.
     * 사용자가 밀어서 지운 알림은 읽지 않았을 수 있으니 인박스에 남긴다.
     */
    override fun onNotificationRemoved(sbn: StatusBarNotification, rankingMap: RankingMap, reason: Int) {
        if (reason == REASON_CLICK || reason == REASON_APP_CANCEL) {
            Inbox.markDoneByKey(this, sbn.key)
            Overlay.refresh()
        }
    }

    private fun text(n: Notification, key: String): String =
        n.extras.getCharSequence(key)?.toString().orEmpty()
}
