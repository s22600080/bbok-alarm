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

    /** 서버가 준 익명 기기 토큰. 백업과 기기 이전에서 제외된다. */
    fun token(c: Context): String? = sp(c).getString("api_token", null)

    fun setToken(c: Context, token: String) {
        sp(c).edit().putString("api_token", token).apply()
    }

    fun clearToken(c: Context) {
        sp(c).edit().remove("api_token").apply()
    }

    fun style(c: Context): CharacterStyle = CharacterStyle.fromJson(sp(c).getString("style", null))

    fun setStyle(c: Context, style: CharacterStyle) {
        sp(c).edit().putString("style", style.toJson()).apply()
    }

    fun gallery(c: Context): String? = sp(c).getString("gallery", null)

    fun setGallery(c: Context, json: String) {
        sp(c).edit().putString("gallery", json).apply()
    }
}
