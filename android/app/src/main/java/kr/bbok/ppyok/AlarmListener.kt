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
    }

    override fun onListenerDisconnected() {
        connected = false
        requestRebind(ComponentName(this, AlarmListener::class.java))
    }

    override fun onNotificationPosted(sbn: StatusBarNotification, rankingMap: RankingMap) {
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

    private fun text(n: Notification, key: String): String =
        n.extras.getCharSequence(key)?.toString().orEmpty()
}
