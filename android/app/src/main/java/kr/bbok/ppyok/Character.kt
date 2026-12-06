package kr.bbok.ppyok

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.view.View
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.min

/** 캐릭터 설정. imageFile이 있으면 서버에서 만든 그림을, 없으면 기기에서 그리는 기본 캐릭터를 쓴다. */
data class CharacterStyle(
    val color: String,
    val mood: String,
    val accessory: String,
    val imageFile: String? = null
) {
    fun toJson(): String = JSONObject()
        .put("color", color)
        .put("mood", mood)
        .put("accessory", accessory)
        .put("imageFile", imageFile ?: JSONObject.NULL)
        .toString()

    companion object {
        val COLORS: Map<String, Int> = linkedMapOf(
            "lilac" to 0xFFC6B2E7.toInt(),
            "sage" to 0xFFB7C8A1.toInt(),
            "peach" to 0xFFE9BD9F.toInt(),
            "sky" to 0xFFA9CBE8.toInt()
        )
        val MOODS = listOf("happy", "surprised", "calm")
        val ACCESSORIES = listOf("none", "ear", "sparkle", "bow")

        private val DEFAULT = CharacterStyle("lilac", "happy", "sparkle")

        fun fromJson(s: String?): CharacterStyle {
            if (s == null) return DEFAULT
            return runCatching {
                val j = JSONObject(s)
                CharacterStyle(
                    color = j.getString("color"),
                    mood = j.getString("mood"),
                    accessory = j.getString("accessory"),
                    imageFile = if (j.isNull("imageFile")) null else j.getString("imageFile")
                )
            }.getOrDefault(DEFAULT)
        }
    }
}

class CharacterView(context: Context, style: CharacterStyle) : View(context) {
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private var look: CharacterStyle = style
    private var bitmap: Bitmap? = loadBitmap(context, style)

    private fun loadBitmap(c: Context, s: CharacterStyle): Bitmap? =
        s.imageFile?.let { BitmapFactory.decodeFile(File(c.filesDir, it).path) }

    fun setStyle(s: CharacterStyle) {
        look = s
        bitmap = loadBitmap(context, s)
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val bmp = bitmap
        if (bmp != null) {
            canvas.drawBitmap(bmp, null, Rect(0, 0, width, height), paint)
            return
        }
        val cx = width / 2f
        val cy = height / 2f
        val r = min(width, height) * 0.36f
        val body = CharacterStyle.COLORS[look.color] ?: 0xFFC6B2E7.toInt()

        paint.style = Paint.Style.FILL
        if (look.accessory == "ear") {
            paint.color = body
            canvas.drawCircle(cx - r * 0.75f, cy - r * 0.75f, r * 0.38f, paint)
            canvas.drawCircle(cx + r * 0.75f, cy - r * 0.75f, r * 0.38f, paint)
        }
        paint.color = body
        canvas.drawCircle(cx, cy, r, paint)

        when (look.accessory) {
            "sparkle" -> {
                paint.color = 0xFFFFFFFF.toInt()
                canvas.drawCircle(cx + r * 0.95f, cy - r * 0.95f, r * 0.14f, paint)
            }
            "bow" -> {
                paint.color = 0xFFD887A3.toInt()
                canvas.drawCircle(cx - r * 0.1f, cy - r * 0.95f, r * 0.2f, paint)
            }
        }

        paint.color = 0xFF473A51.toInt()
        canvas.drawCircle(cx - r * 0.35f, cy - r * 0.1f, r * 0.09f, paint)
        canvas.drawCircle(cx + r * 0.35f, cy - r * 0.1f, r * 0.09f, paint)

        val line = Paint(paint).apply {
            this.style = Paint.Style.STROKE
            strokeWidth = r * 0.08f
            strokeCap = Paint.Cap.ROUND
        }
        when (look.mood) {
            "surprised" -> canvas.drawCircle(cx, cy + r * 0.35f, r * 0.1f, paint)
            "calm" -> canvas.drawLine(cx - r * 0.15f, cy + r * 0.3f, cx + r * 0.15f, cy + r * 0.3f, line)
            else -> canvas.drawArc(
                RectF(cx - r * 0.2f, cy + r * 0.15f, cx + r * 0.2f, cy + r * 0.55f),
                0f, 180f, false, line
            )
        }
    }
}

/** 서버 AI 생성. 실패하면 onDone(null)을 주고, 호출한 쪽은 기본 캐릭터를 그대로 쓴다. */
object CharacterRemote {
    fun generate(c: Context, style: CharacterStyle, onDone: (CharacterStyle?) -> Unit) {
        val app = c.applicationContext
        Thread {
            val result = runCatching {
                val conn = (URL(BuildConfig.CHARACTER_API_URL).openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 15_000
                    readTimeout = 90_000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                }
                val payload = JSONObject()
                    .put("color", style.color)
                    .put("mood", style.mood)
                    .put("accessory", style.accessory)
                conn.outputStream.use { it.write(payload.toString().toByteArray()) }
                if (conn.responseCode != 200) error("http ${conn.responseCode}")
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val png = Base64.decode(JSONObject(body).getString("imageBase64"), Base64.DEFAULT)
                val name = "character.png"
                File(app.filesDir, name).writeBytes(png)
                style.copy(imageFile = name)
            }.getOrNull()
            Handler(Looper.getMainLooper()).post { onDone(result) }
        }.start()
    }
}
