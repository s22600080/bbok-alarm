package kr.bbok.spike

import android.content.Context
import android.os.Build
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 설계서 8.3 P1: 알림 제목과 본문은 저장하지 않는다.
 * 기록하는 것은 시각, 시험 ID, 이벤트, 식별 정보(패키지명·키 해시·사유 코드), 기기와 OS 정보뿐이다(10.10 기록 양식).
 */
object SpikeLog {
    private const val FILE = "spike-log.tsv"
    private const val HEADER = "시각\t시험\t이벤트\t내용\t기기\tAndroid\t앱버전\n"
    private val stamp = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.KOREA)
    private val fileStamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.KOREA)
    private var appVersion: String? = null

    private fun file(c: Context) = File(c.filesDir, FILE)

    private fun clean(s: String) = s.replace(Regex("[\\t\\r\\n]+"), " ")

    @Synchronized
    fun add(c: Context, spike: String, event: String, detail: String) {
        val app = c.applicationContext
        val f = file(app)
        if (!f.exists()) f.writeText(HEADER)
        val version = appVersion ?: runCatching {
            app.packageManager.getPackageInfo(app.packageName, 0).versionName
        }.getOrNull() ?: "?"
        appVersion = version
        val line = listOf(
            stamp.format(Date()),
            spike,
            event,
            clean(detail),
            "${Build.MANUFACTURER} ${Build.MODEL}",
            "API ${Build.VERSION.SDK_INT} / ${Build.VERSION.RELEASE}",
            version
        ).joinToString("\t")
        f.appendText(line + "\n")
    }

    @Synchronized
    fun tail(c: Context, lines: Int = 150): String {
        val f = file(c.applicationContext)
        if (!f.exists()) return "(기록 없음)"
        return f.readLines().takeLast(lines).joinToString("\n")
    }

    @Synchronized
    fun clear(c: Context) {
        file(c.applicationContext).delete()
    }

    @Synchronized
    fun export(c: Context): File {
        val app = c.applicationContext
        val dir = File(app.cacheDir, "exports").apply { mkdirs() }
        val out = File(dir, "spike-log-${fileStamp.format(Date())}.tsv")
        val f = file(app)
        if (f.exists()) f.copyTo(out, overwrite = true) else out.writeText(HEADER)
        return out
    }
}
