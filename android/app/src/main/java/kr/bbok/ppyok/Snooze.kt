package kr.bbok.ppyok

import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat

/**
 * "나중에": 고른 시간이 지나면 캐릭터가 다시 튀어나온다.
 * 놓친 알림: 확인하지 않은 긴급·중요 알림은 정한 간격으로 [MAX_REMINDS]번까지 다시 튀어나온다.
 * 정확한 알람 권한은 쓰지 않아서 휴대폰이 쉬는 중이면 몇 분 늦을 수 있다.
 * 다시 켠 뒤에는 알림 접근이 연결될 때(AlarmListener) 이어서 챙긴다.
 */
object Snooze {
    private const val MIN = 60_000L
    val CHOICES = listOf("10분 뒤" to 10, "30분 뒤" to 30, "1시간 뒤" to 60, "3시간 뒤" to 180)
    const val QUICK = 30
    const val MAX_REMINDS = 3
    val REMIND_CHOICES = listOf("끄기" to 0, "10분마다" to 10, "30분마다" to 30, "1시간마다" to 60)

    fun set(c: Context, id: Long, minutes: Int) {
        Inbox.setState(c, id, Inbox.WAITING, System.currentTimeMillis() + minutes * MIN)
        schedule(c)
    }

    /** 캐릭터를 띄울 만한 알림이 왔다. 확인하지 않으면 다시 알리도록 예약한다. */
    fun remind(c: Context, id: Long) {
        val every = Prefs.remindEvery(c)
        if (every <= 0 || id < 0) return
        Inbox.armRemind(c, id, System.currentTimeMillis() + every * MIN)
        schedule(c)
    }

    fun setRemindEvery(c: Context, minutes: Int) {
        Prefs.setRemindEvery(c, minutes)
        Inbox.moveReminds(c, if (minutes > 0) System.currentTimeMillis() + minutes * MIN else null)
        schedule(c)
    }

    /**
     * 시각이 된 알림을 깨운다. 방해받고 싶지 않은 때라면 깨우지 않고 뒤로 미룬다.
     * 놓친 알림은 볼 수 있을 때만 다시 알리고 횟수를 쓴다. 화면이 꺼져 있으면 켜서 잠금을 풀 때(AlarmListener) 다시 불린다.
     */
    fun wake(c: Context) {
        val now = System.currentTimeMillis()
        val due = Inbox.nextWake(c) ?: return schedule(c, null)
        if (due > now) return schedule(c, due)
        val notes = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Quiet.now(c)) return schedule(c, Quiet.endsAt(c))
        if (notes.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL) return schedule(c, now + 15 * MIN)
        val every = Prefs.remindEvery(c) * MIN
        val next = if (every > 0) now + every else 0
        val show = Prefs.overlayOn(c) && Settings.canDrawOverlays(c)
        val seen = show && (c.getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive &&
            !(c.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).isKeyguardLocked &&
            c.packageName in NotificationManagerCompat.getEnabledListenerPackages(c)
        // 곧 다시 알릴 것도 한 번에 알려서 몇 분마다 튀어나오지 않게 한다. 미룬 알림은 화면이 꺼져 있어도 약속한 때에 꺼내 둔다.
        val again = if (seen && every > 0) Inbox.takeReminds(c, now + every / 3, next, MAX_REMINDS) else 0
        if (Inbox.wakeSnoozed(c, now, next) + again > 0) {
            if (show) Overlay.onImportant(c)
            MainActivity.live?.invoke()
        }
        schedule(c, Inbox.nextWake(c, now))
    }

    private fun schedule(c: Context, at: Long? = Inbox.nextWake(c)) {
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
