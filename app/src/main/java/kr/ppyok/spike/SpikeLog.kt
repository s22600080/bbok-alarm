package kr.ppyok.spike

import android.content.Context
import java.io.File
import java.io.RandomAccessFile
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** 판정용 로그. 알림 본문·제목은 절대 기록하지 않는다 (설계서 8.3, P1). */
object SpikeLog {
    private const val TAIL_BYTES = 64_000L
    /** 이 크기를 넘으면 현재 파일을 이전 파일로 넘기고 새로 시작한다. 이전 파일은 1개만 유지(최대 약 4MB). */
    private const val MAX_BYTES = 2_000_000L
    private lateinit var file: File
    private lateinit var oldFile: File

    fun init(c: Context) {
        if (!::file.isInitialized) {
            val dir = c.applicationContext.filesDir
            file = File(dir, "spike_log.txt")
            oldFile = File(dir, "spike_log.1.txt")
        }
    }

    @Synchronized
    fun e(event: String, vararg kv: Pair<String, Any?>) {
        val t = System.currentTimeMillis()
        val s = SimpleDateFormat("MM-dd HH:mm:ss", Locale.KOREA).format(Date(t))
        val body = kv.joinToString(" ") { "${it.first}=${it.second}" }
        rotateIfNeeded()
        file.appendText("$t|$s|$event|$body\n")
    }

    private fun rotateIfNeeded() {
        if (file.exists() && file.length() > MAX_BYTES) {
            oldFile.delete()
            file.renameTo(oldFile)
        }
    }

    /** 이전 파일(있으면) + 현재 파일. 72시간 시험의 앞부분이 회전돼도 이어서 읽힌다. */
    @Synchronized
    fun all(): String =
        (if (oldFile.exists()) oldFile.readText() else "") + (if (file.exists()) file.readText() else "")

    /** 화면 표시용. 로그가 커져도 느려지지 않도록 파일 끝부분만 읽는다. */
    @Synchronized
    fun tail(n: Int): String {
        if (!file.exists()) return ""
        val text = RandomAccessFile(file, "r").use { raf ->
            val length = raf.length()
            val size = minOf(length, TAIL_BYTES)
            raf.seek(length - size)
            val bytes = ByteArray(size.toInt())
            raf.readFully(bytes)
            val s = String(bytes)
            if (length > size) s.substringAfter('\n') else s // 잘린 첫 줄은 버린다.
        }
        return text.lines().filter { it.isNotBlank() }.takeLast(n).joinToString("\n")
    }

    @Synchronized
    fun clear() { oldFile.delete(); file.writeText("") }
}
