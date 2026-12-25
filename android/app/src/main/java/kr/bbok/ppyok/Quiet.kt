package kr.bbok.ppyok

import android.content.Context
import java.util.Calendar

/** 조용한 시간: 정한 시간에는 긴급(전화·알람)만 튀어나오고 나머지는 모아 두기만 한다. */
object Quiet {
    fun now(c: Context): Boolean {
        if (!Prefs.quietOn(c)) return false
        val t = Calendar.getInstance().run { get(Calendar.HOUR_OF_DAY) * 60 + get(Calendar.MINUTE) }
        return inside(t, Prefs.quietStart(c), Prefs.quietEnd(c))
    }

    /** 자정을 넘기는 시간(예: 23:00~7:30)도 된다. 시작과 끝이 같으면 하루 종일로 본다. */
    fun inside(t: Int, start: Int, end: Int): Boolean =
        if (start < end) t in start until end else t >= start || t < end

    /** 다음에 조용한 시간이 끝나는 시각. */
    fun endsAt(c: Context): Long = Calendar.getInstance().run {
        val end = Prefs.quietEnd(c)
        val now = timeInMillis
        set(Calendar.HOUR_OF_DAY, end / 60); set(Calendar.MINUTE, end % 60); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
        if (timeInMillis <= now) add(Calendar.DAY_OF_YEAR, 1)
        timeInMillis
    }

    fun clock(m: Int): String = "%d:%02d".format(m / 60, m % 60)
}
