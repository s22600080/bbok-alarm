package kr.bbok.ppyok

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.view.View
import org.json.JSONObject
import java.io.File
import kotlin.math.min

/**
 * 캐릭터 설정. imageFile이 있으면 AI가 그린 그림을, 없으면 파츠를 겹쳐 기기에서 그린다.
 * 예전 버전(color·mood·accessory)으로 저장된 값은 읽을 때 파츠로 옮긴다.
 */
data class CharacterStyle(
    val parts: Parts = Parts.DEFAULT,
    val imageFile: String? = null
) {
    fun toJson(): String = JSONObject()
        .put("parts", parts.toJson())
        .put("imageFile", imageFile ?: JSONObject.NULL)
        .toString()

    companion object {
        fun fromJson(s: String?): CharacterStyle {
            if (s == null) return CharacterStyle()
            return runCatching {
                val j = JSONObject(s)
                val parts = if (j.has("parts")) Parts.fromJson(j.getJSONObject("parts"))
                else Parts.fromLegacy(j.optString("color", "lilac"), j.optString("mood", "happy"), j.optString("accessory", "sparkle"))
                CharacterStyle(parts, if (j.isNull("imageFile")) null else j.optString("imageFile").ifEmpty { null })
            }.getOrDefault(CharacterStyle())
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
        // 머리 위 장식이 그림 칸 위로 삐져나오는 만큼 비워 두고 조금 작게 그린다.
        val box = min(width, height).toFloat()
        val size = box * 0.84f
        canvas.save()
        canvas.translate((width - size) / 2f, (height - size) / 2f + box * 0.04f)
        PartsRenderer.draw(canvas, look.parts, size)
        canvas.restore()
    }
}

/** 파츠 하나를 고르는 칸의 그림. 눈이면 얼굴, 모자면 머리 위처럼 그 파츠가 잘 보이는 곳만 확대해 보여 준다. */
class PartTileView(context: Context, private val parts: Parts, private val cat: String) : View(context) {
    // 시안과 같은 값(77칸 기준): [그림 크기, 왼쪽, 위쪽]
    private val crop: FloatArray = when (cat) {
        "eyes", "mouth", "cheeks", "face" -> floatArrayOf(150f, -36.5f, -46.5f)
        "ears", "top" -> floatArrayOf(100f, -11.5f, 18.5f)
        "neck" -> floatArrayOf(120f, -21.5f, -57.5f)
        "sticker" -> floatArrayOf(170f, -86f, -29.5f)
        else -> floatArrayOf(66f, 5.5f, 5.5f)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val k = width / 77f
        canvas.save()
        canvas.clipRect(0, 0, width, height)
        canvas.translate(crop[1] * k, crop[2] * k)
        PartsRenderer.draw(canvas, parts, crop[0] * k)
        canvas.restore()
    }
}
