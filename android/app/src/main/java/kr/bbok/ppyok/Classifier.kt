package kr.bbok.ppyok

import android.app.Notification
import android.app.NotificationManager
import android.content.Context

/** 설계서 5장 등급과 3장 필터 규칙을 단순하게 옮긴 것. */
object Classifier {
    const val A = "A" // 긴급: 전화, 알람
    const val B = "B" // 중요: 메시지, 메일, 일정
    const val C = "C" // 일반
    const val D = "D" // 낮음: 프로모션, 소셜, 뉴스

    // 금융·보안 앱 패키지 접두사 예시. 실기기에서 실제 패키지명을 확인해 보완해야 한다.
    private val DEFAULT_SECURE = listOf(
        "com.kakaobank", "viva.republica.toss", "com.kbstar", "com.shinhan", "com.kbankwith",
        "com.wooribank", "com.ibk", "com.hanabank", "com.nonghyup", "nh.smart", "com.kakaopay",
        "com.samsung.android.spay", "com.nhnent.payapp", "com.google.android.apps.walletnfcrel"
    )

    fun isSecure(c: Context, pkg: String): Boolean =
        (DEFAULT_SECURE + Prefs.extraSecure(c)).any { pkg.startsWith(it, ignoreCase = true) }

    /** null이면 수집하지 않는다(진행 중 알림, 묶음 요약). */
    fun grade(n: Notification): String? {
        if ((n.flags and Notification.FLAG_ONGOING_EVENT) != 0) return null
        if ((n.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return null
        return when (n.category) {
            Notification.CATEGORY_CALL, Notification.CATEGORY_ALARM -> A
            Notification.CATEGORY_EVENT, Notification.CATEGORY_REMINDER,
            Notification.CATEGORY_MESSAGE, Notification.CATEGORY_EMAIL -> B
            Notification.CATEGORY_PROMO, Notification.CATEGORY_SOCIAL,
            Notification.CATEGORY_RECOMMENDATION -> D
            else -> C
        }
    }

    private val CODE = Regex("인증\\s?(번호|코드)|보안\\s?코드|일회용|verification code|security code|(?<![a-z])OTP(?![a-z])", RegexOption.IGNORE_CASE)

    /** 인증번호처럼 남에게 보이면 안 되는 글. 내용을 저장하지 않는다. */
    fun hasCode(text: String): Boolean = CODE.containsMatchIn(text)

    /** 캐릭터는 긴급·중요 등급이고 소리가 나는 알림일 때만 나온다. 조용한 알림은 인박스에만 둔다. */
    fun canShowCharacter(grade: String, importance: Int): Boolean =
        (grade == A || grade == B) && importance >= NotificationManager.IMPORTANCE_DEFAULT

    fun label(c: Context, pkg: String): String = runCatching {
        val pm = c.packageManager
        pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString()
    }.getOrDefault(pkg)
}
