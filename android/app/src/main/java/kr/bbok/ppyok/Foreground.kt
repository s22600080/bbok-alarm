package kr.bbok.ppyok

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process

/** 사용 기록 접근을 허용한 경우에만 현재 앞에 있는 앱을 알 수 있다. 허용이 없으면 null을 준다. */
object Foreground {
    @Suppress("DEPRECATION")
    fun hasAccess(c: Context): Boolean {
        val ops = c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName) ==
            AppOpsManager.MODE_ALLOWED
    }

    private var lastPkg: String? = null
    private var lastQuery = 0L

    /**
     * 앞에 있는 앱. 사용 기록 이벤트를 마지막 조회 시각부터 이어서 읽어서, 같은 앱에 오래 머물러도 잊지 않는다.
     * 앱이 뒤로 가는 이벤트가 오면 비운다. 허용이 없으면 null.
     */
    @Suppress("DEPRECATION")
    @Synchronized
    fun current(c: Context): String? {
        if (!hasAccess(c)) return null
        val usm = c.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val now = System.currentTimeMillis()
        val stale = lastQuery == 0L || now - lastQuery > 60 * 60 * 1000 || now < lastQuery // 시계를 뒤로 돌렸을 때도 처음부터
        if (stale) lastPkg = null
        val events = usm.queryEvents(if (stale) now - 10 * 60 * 1000 else lastQuery, now)
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            when (event.eventType) {
                UsageEvents.Event.MOVE_TO_FOREGROUND -> lastPkg = event.packageName
                UsageEvents.Event.MOVE_TO_BACKGROUND -> if (event.packageName == lastPkg) lastPkg = null
            }
        }
        lastQuery = now
        return lastPkg
    }
}
