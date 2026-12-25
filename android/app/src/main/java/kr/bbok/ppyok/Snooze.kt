package kr.bbok.ppyok

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * "나중에": 고른 시간이 지나면 캐릭터가 다시 튀어나온다.
 * 정확한 알람 권한은 쓰지 않아서 휴대폰이 쉬는 중이면 몇 분 늦을 수 있다.
 * 다시 켠 뒤에는 알림 접근이 연결될 때(AlarmListener) 이어서 챙긴다.
 */
object Snooze {
    private const val MIN = 60_000L
    val CHOICES = listOf("10분 뒤" to 10, "30분 뒤" to 30, "1시간 뒤" to 60, "3시간 뒤" to 180)
    const val QUICK = 30

    fun set(c: Context, id: Long, minutes: Int) {
        Inbox.setState(c, id, Inbox.WAITING, System.currentTimeMillis() + minutes * MIN)
        schedule(c)
    }

    /** 시각이 된 알림을 깨운다. 방해받고 싶지 않은 때라면 깨우지 않고 뒤로 미룬다. */
    fun wake(c: Context) {
        val now = System.currentTimeMillis()
        val next = Inbox.nextSnooze(c) ?: return
        if (next <= now) {
            val dnd = (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).currentInterruptionFilter
            val busy = dnd > NotificationManager.INTERRUPTION_FILTER_ALL
            if (busy || Quiet.now(c)) {
                schedule(c, if (Quiet.now(c)) Quiet.endsAt(c) else now + 15 * MIN)
                return
            }
            if (Inbox.wakeSnoozed(c, now) > 0) {
                if (Prefs.overlayOn(c)) Overlay.onImportant(c)
                MainActivity.live?.invoke()
            }
        }
        schedule(c)
    }

    private fun schedule(c: Context, at: Long? = Inbox.nextSnooze(c)) {
        val a = c.applicationContext
        val alarms = a.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val go = PendingIntent.getBroadcast(
            a, 1, Intent(a, SnoozeReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        if (at == null) alarms.cancel(go) else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, go)
    }
}

class SnoozeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Snooze.wake(context)
}
