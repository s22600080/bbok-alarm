package kr.bbok.ppyok

import android.app.ActivityOptions
import android.content.Context
import android.content.Intent
import android.os.Build

/** 받은 알림을 연다. 원래 알림이 남아 있으면 그 알림이 가리키는 화면을, 없으면 그 앱을 연다. */
object Opener {
    fun open(c: Context, item: Inbox.Item): Boolean {
        AlarmListener.target(item.keyHash)?.let { target ->
            val options = if (Build.VERSION.SDK_INT >= 34) ActivityOptions.makeBasic().apply {
                @Suppress("DEPRECATION")
                pendingIntentBackgroundActivityStartMode = ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
            }.toBundle() else null
            if (runCatching { target.send(c, 0, null, null, null, null, options) }.isSuccess) return true
        }
        val app = c.packageManager.getLaunchIntentForPackage(item.pkg) ?: return false
        return runCatching { c.startActivity(app.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess
    }
}
