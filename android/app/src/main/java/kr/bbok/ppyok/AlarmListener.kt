package kr.bbok.ppyok

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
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
        private var live: AlarmListener? = null

        /** 원래 알림이 아직 남아 있으면 그 알림이 여는 화면(예: 그 대화방)을 돌려준다. */
        fun target(keyHash: String): PendingIntent? = runCatching {
            live?.activeNotifications?.firstOrNull { Inbox.hash(it.key) == keyHash }?.notification?.contentIntent
        }.getOrNull()
    }

    override fun onListenerConnected() {
        live = this
        Inbox.purgeExpired(this)
        Snooze.wake(this)
    }

    override fun onListenerDisconnected() {
        live = null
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
        val ranked = rankingMap.getRanking(sbn.key, ranking)
        val importance = if (ranked) ranking.importance else NotificationManager.IMPORTANCE_DEFAULT
        // 방해 금지 중이면 모아 두기만 하고 튀어나오지 않는다.
        val quiet = (ranked && !ranking.matchesInterruptionFilter()) || (grade != Classifier.A && Quiet.now(this))

        val secure = Classifier.isSecure(this, pkg)
        val title = if (secure) "금융·보안 앱 알림" else text(n, Notification.EXTRA_TITLE)
        val words = if (secure) "" else text(n, Notification.EXTRA_TEXT)
        val body = if (Classifier.hasCode("$title $words")) "인증번호 알림이라 내용은 저장하지 않았어요" else words

        val id = Inbox.upsert(this, pkg, sbn.key, title, body, grade)
        if (id == Inbox.SNOOZED) return
        // 지금 방해 금지나 조용한 시간이어도 예약은 해 둔다. 그 시간이 끝난 뒤에 알린다.
        val important = !secure && Prefs.overlayOn(this) && Classifier.canShowCharacter(grade, importance)
        if (important) Snooze.remind(this, id)
        Snooze.wake(this) // 휴대폰이 알람을 늦췄어도 다른 알림이 온 김에 챙긴다

        if (important && !quiet) {
            Overlay.onImportant(this)
        } else {
            Overlay.refresh()
        }
        MainActivity.live?.invoke()
    }

    /**
     * 원래 앱에서 알림을 눌러 열었거나 앱이 스스로 거두면 처리된 것으로 보고 완료로 바꾼다.
     * 사용자가 밀어서 지운 알림은 읽지 않았을 수 있으니 인박스에 남긴다.
     */
    override fun onNotificationRemoved(sbn: StatusBarNotification, rankingMap: RankingMap, reason: Int) {
        if (reason == REASON_CLICK || reason == REASON_APP_CANCEL) {
            Inbox.markDoneByKey(this, sbn.key)
            Overlay.refresh()
            MainActivity.live?.invoke()
        }
    }

    private fun text(n: Notification, key: String): String =
        n.extras.getCharSequence(key)?.toString().orEmpty()
}
