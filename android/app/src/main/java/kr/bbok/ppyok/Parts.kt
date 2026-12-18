package kr.bbok.ppyok

import org.json.JSONObject
import kotlin.random.Random

/** 캐릭터를 이루는 파츠 선택값. 파츠 그림은 PartsData, 그리는 일은 PartsRenderer가 한다. */
data class Parts(
    val shape: String = "round",
    val color: Int = 0xFFC6B2E7.toInt(),
    val color2: Int = 0xFFFFFFFF.toInt(),
    val accent: Int = 0xFFF2A65A.toInt(),
    val pattern: String = "none",
    val eyes: String = "dot",
    val mouth: String = "smile",
    val cheeks: String = "blush",
    val face: String = "none",
    val neck: String = "none",
    val fx: String = "none",
    val ears: String = "none",
    val top: String = "dot",
    val wings: String = "none",
    val sticker: String = "none",
    val stkx: Float = 92f,
    val stky: Float = 48f,
    val stks: Float = 1f,
    val stkr: Float = 0f
) {
    fun get(cat: String): String = when (cat) {
        "shape" -> shape; "pattern" -> pattern; "eyes" -> eyes; "mouth" -> mouth; "cheeks" -> cheeks
        "face" -> face; "neck" -> neck; "fx" -> fx; "ears" -> ears; "top" -> top; "wings" -> wings
        else -> sticker
    }

    fun with(cat: String, opt: String): Parts = when (cat) {
        "shape" -> copy(shape = opt); "pattern" -> copy(pattern = opt); "eyes" -> copy(eyes = opt)
        "mouth" -> copy(mouth = opt); "cheeks" -> copy(cheeks = opt); "face" -> copy(face = opt)
        "neck" -> copy(neck = opt); "fx" -> copy(fx = opt); "ears" -> copy(ears = opt)
        "top" -> copy(top = opt); "wings" -> copy(wings = opt)
        else -> copy(sticker = opt)
    }

    fun toJson(): JSONObject = JSONObject()
        .put("shape", shape).put("color", color).put("color2", color2).put("accent", accent)
        .put("pattern", pattern).put("eyes", eyes).put("mouth", mouth).put("cheeks", cheeks)
        .put("face", face).put("neck", neck).put("fx", fx).put("ears", ears).put("top", top)
        .put("wings", wings).put("sticker", sticker)
        .put("stkx", stkx.toDouble()).put("stky", stky.toDouble()).put("stks", stks.toDouble()).put("stkr", stkr.toDouble())

    companion object {
        val DEFAULT = Parts()

        /** 모르는 값이나 빠진 값은 기본값으로 대신한다(저장된 글이 깨져도 앱이 멈추지 않게). */
        fun fromJson(j: JSONObject): Parts {
            fun opt(cat: String, d: String): String {
                val v = j.optString(cat, d)
                return if (PartsData.SVG[cat]?.containsKey(v) == true) v else d
            }
            return Parts(
                shape = opt("shape", "round"),
                color = j.optInt("color", DEFAULT.color), color2 = j.optInt("color2", DEFAULT.color2), accent = j.optInt("accent", DEFAULT.accent),
                pattern = opt("pattern", "none"), eyes = opt("eyes", "dot"), mouth = opt("mouth", "smile"), cheeks = opt("cheeks", "blush"),
                face = opt("face", "none"), neck = opt("neck", "none"), fx = opt("fx", "none"), ears = opt("ears", "none"),
                top = opt("top", "dot"), wings = opt("wings", "none"), sticker = opt("sticker", "none"),
                stkx = j.optDouble("stkx", 92.0).toFloat().coerceIn(0f, 120f),
                stky = j.optDouble("stky", 48.0).toFloat().coerceIn(0f, 120f),
                stks = j.optDouble("stks", 1.0).toFloat().coerceIn(0.4f, 2.5f),
                stkr = j.optDouble("stkr", 0.0).toFloat().coerceIn(-180f, 180f)
            )
        }

        /** 예전 버전(색·표정·장식 3가지)으로 저장된 캐릭터를 파츠로 옮긴다. */
        fun fromLegacy(color: String, mood: String, accessory: String): Parts {
            val c = when (color) {
                "sage" -> 0xFFB7C8A1; "peach" -> 0xFFE9BD9F; "sky" -> 0xFFA9CBE8; else -> 0xFFC6B2E7
            }.toInt()
            val (eyes, mouth) = when (mood) {
                "surprised" -> "shiny" to "o"; "calm" -> "arc" to "flat"; else -> "dot" to "smile"
            }
            return Parts(
                color = c, eyes = eyes, mouth = mouth,
                ears = if (accessory == "ear") "bear" else "none",
                fx = if (accessory == "sparkle") "sparkle" else "none",
                top = if (accessory == "bow") "bow" else "dot"
            )
        }

        /** 마음대로 섞기. 색은 고른 몸 색 목록에서 뽑는다. */
        fun random(rnd: Random = Random): Parts {
            fun pick(cat: String): String = PartsData.OPTIONS.getValue(cat).random(rnd)
            // 너무 비어 보이지 않게, 눈·입은 항상 있고 나머지는 절반쯤 비운다.
            fun maybe(cat: String): String = if (rnd.nextBoolean()) pick(cat) else "none"
            return Parts(
                shape = pick("shape"), color = SWATCHES.random(rnd).second, color2 = SWATCHES.random(rnd).second, accent = SWATCHES.random(rnd).second,
                pattern = maybe("pattern"), eyes = pick("eyes"), mouth = pick("mouth"), cheeks = pick("cheeks"),
                face = if (rnd.nextInt(4) == 0) pick("face") else "none", neck = maybe("neck"), fx = maybe("fx"),
                ears = maybe("ears"), top = maybe("top"), wings = if (rnd.nextInt(3) == 0) pick("wings") else "none"
            )
        }

        val SWATCHES: List<Pair<String, Int>> = listOf(
            "라일락" to 0xFFC6B2E7.toInt(), "세이지" to 0xFFB7C8A1.toInt(), "살구" to 0xFFE9BD9F.toInt(), "하늘" to 0xFFA9CBE8.toInt(),
            "분홍" to 0xFFF3B6CE.toInt(), "레몬" to 0xFFF5E08E.toInt(), "민트" to 0xFFA8DEC9.toInt(), "코랄" to 0xFFF0A28F.toInt(),
            "보라" to 0xFF9B7FD6.toInt(), "하양" to 0xFFFFFFFF.toInt(), "회색" to 0xFFBDB8C4.toInt(), "먹색" to 0xFF5A4D66.toInt()
        )
    }
}
