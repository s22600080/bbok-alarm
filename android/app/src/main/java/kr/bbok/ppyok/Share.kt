package kr.bbok.ppyok

import android.net.Uri
import android.util.Base64
import org.json.JSONObject

/**
 * 앱과 웹이 캐릭터를 주고받는 링크. 캐릭터 모양만 주소의 # 뒤에 담는다(서버로 가지 않는 자리).
 * 앱은 인터넷 권한이 없어서 웹 화면은 브라우저가 연다. 받은 알림은 절대 담지 않는다.
 * 웹 쪽: web/character/character.js
 */
object Share {
    const val HOST = "bbok-alarm.vercel.app"
    private const val FLAGS = Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING

    fun link(p: Parts): Uri =
        Uri.parse("https://$HOST/character/#c=" + Base64.encodeToString(p.toJson().toString().toByteArray(), FLAGS))

    /** 누구나 만들 수 있는 링크라서 모양을 확인하고, 아는 파츠만 받는다. 아니면 null. */
    fun read(u: Uri?): Parts? {
        if (u?.scheme != "https" || u.host != HOST) return null
        val code = Regex("(?:^|&)c=([\\w-]{8,4000})").find(u.fragment ?: return null)?.groupValues?.get(1) ?: return null
        return runCatching { Parts.fromJson(JSONObject(String(Base64.decode(code, FLAGS)))) }.getOrNull()
    }
}
