package kr.bbok.ppyok

import android.content.Context

object Prefs {
    private const val NAME = "ppyok"

    private fun sp(c: Context) = c.applicationContext.getSharedPreferences(NAME, Context.MODE_PRIVATE)

    fun onboarded(c: Context): Boolean = sp(c).getBoolean("onboarded", false)

    fun setOnboarded(c: Context) {
        sp(c).edit().putBoolean("onboarded", true).apply()
    }

    fun overlayOn(c: Context): Boolean = sp(c).getBoolean("overlay_on", true)

    fun setOverlayOn(c: Context, on: Boolean) {
        sp(c).edit().putBoolean("overlay_on", on).apply()
    }

    fun blocked(c: Context): Set<String> =
        HashSet(sp(c).getStringSet("blocked", emptySet()) ?: emptySet())

    fun block(c: Context, pkg: String) {
        val next = blocked(c) + pkg
        sp(c).edit().putStringSet("blocked", next).apply()
    }

    fun unblock(c: Context, pkg: String) {
        sp(c).edit().putStringSet("blocked", blocked(c) - pkg).apply()
    }

    fun addSecure(c: Context, pkg: String) {
        sp(c).edit().putStringSet("secure_extra", extraSecure(c) + pkg).apply()
    }

    fun removeSecure(c: Context, pkg: String) {
        sp(c).edit().putStringSet("secure_extra", extraSecure(c) - pkg).apply()
    }

    fun extraSecure(c: Context): Set<String> =
        HashSet(sp(c).getStringSet("secure_extra", emptySet()) ?: emptySet())

    /** 꼭 알려 달라고 고른 앱. 종류가 "일반"이거나 금융·보안 앱이어도 캐릭터가 나온다. */
    fun must(c: Context): Set<String> =
        HashSet(sp(c).getStringSet("must", emptySet()) ?: emptySet())

    fun setMust(c: Context, pkgs: Set<String>) {
        sp(c).edit().putStringSet("must", HashSet(pkgs)).apply()
    }

    /** 떠 있는 캐릭터의 자리(화면 오른쪽 아래에서 떨어진 거리, dp). */
    fun spot(c: Context): Pair<Int, Int> = sp(c).getInt("spot_x", 16) to sp(c).getInt("spot_y", 120)

    fun setSpot(c: Context, x: Int, y: Int) {
        sp(c).edit().putInt("spot_x", x).putInt("spot_y", y).apply()
    }

    fun quietOn(c: Context): Boolean = sp(c).getBoolean("quiet_on", false)
    fun quietStart(c: Context): Int = sp(c).getInt("quiet_start", 23 * 60)
    fun quietEnd(c: Context): Int = sp(c).getInt("quiet_end", 7 * 60 + 30)

    fun setQuiet(c: Context, on: Boolean, start: Int = quietStart(c), end: Int = quietEnd(c)) {
        sp(c).edit().putBoolean("quiet_on", on).putInt("quiet_start", start).putInt("quiet_end", end).apply()
    }

    /** 놓친 알림을 몇 분마다 다시 알릴지. 0이면 다시 알리지 않는다. */
    fun remindEvery(c: Context): Int = sp(c).getInt("remind_every", 30)

    fun setRemindEvery(c: Context, minutes: Int) {
        sp(c).edit().putInt("remind_every", minutes).apply()
    }

    fun tone(c: Context): Tone? = Tone.from(sp(c).getString("tone", null))

    fun setTone(c: Context, tone: Tone?) {
        sp(c).edit().putString("tone", tone?.name).apply()
    }

    fun style(c: Context): CharacterStyle = CharacterStyle.fromJson(sp(c).getString("style", null))

    fun setStyle(c: Context, style: CharacterStyle) {
        sp(c).edit().putString("style", style.toJson()).apply()
    }

}
