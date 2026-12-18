package kr.bbok.ppyok

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.util.Xml
import androidx.core.graphics.PathParser
import org.xmlpull.v1.XmlPullParser
import java.io.StringReader

/**
 * 시안의 SVG 조각(PartsData)을 캔버스에 그린다. 쓰는 요소만 지원한다:
 * g, circle, ellipse, rect, path, polygon 과 fill·stroke 속성, transform(translate, scale, rotate).
 * 그림은 0~120 좌표 안에 있고, size로 크기를 맞춘다.
 */
object PartsRenderer {
    private class Node(val tag: String, val attrs: Map<String, String>) {
        val kids = ArrayList<Node>()
    }

    private class Style(
        val fill: String = "#000000", val stroke: String = "none", val strokeWidth: Float = 1f,
        val cap: Paint.Cap = Paint.Cap.BUTT, val join: Paint.Join = Paint.Join.MITER
    )

    private val cache = HashMap<String, List<Node>>()
    private val paths = HashMap<String, Path>()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val rect = RectF()

    fun draw(canvas: Canvas, p: Parts, size: Float) {
        canvas.save()
        canvas.scale(size / 120f, size / 120f)
        val g = PartsData.GEO[p.shape] ?: PartsData.GEO.getValue("round")

        // 날개는 몸 뒤에: 왼쪽은 그대로, 오른쪽은 뒤집어서.
        part(canvas, p, "wings", p.wings) { preTranslate(g[5], 0f) }
        part(canvas, p, "wings", p.wings) { preTranslate(-g[5], 0f); preTranslate(120f, 0f); preScale(-1f, 1f) }
        part(canvas, p, "ears", p.ears) { preTranslate(60f * (1f - g[2]), g[1]); preScale(g[2], 1f) }
        part(canvas, p, "shape", p.shape)
        part(canvas, p, "pattern", p.pattern)
        part(canvas, p, "cheeks", p.cheeks)
        part(canvas, p, "eyes", p.eyes)
        part(canvas, p, "mouth", p.mouth)
        part(canvas, p, "face", p.face)
        part(canvas, p, "neck", p.neck) { preTranslate(60f * (1f - g[4]), g[3]); preScale(g[4], 1f) }
        part(canvas, p, "top", p.top) { preTranslate(0f, g[0] - 30f) }
        part(canvas, p, "fx", p.fx)
        part(canvas, p, "sticker", p.sticker) { preTranslate(p.stkx, p.stky); preRotate(p.stkr); preScale(p.stks, p.stks) }
        canvas.restore()
    }

    private fun part(canvas: Canvas, p: Parts, cat: String, opt: String, place: (Matrix.() -> Unit)? = null) {
        if (opt == "none") return
        val snippet = PartsData.SVG[cat]?.get(opt) ?: return
        if (snippet.isEmpty()) return
        canvas.save()
        if (place != null) canvas.concat(Matrix().apply(place))
        for (n in parse(snippet)) node(canvas, n, Style(), p)
        canvas.restore()
    }

    private fun parse(snippet: String): List<Node> = cache.getOrPut(snippet) {
        val parser = Xml.newPullParser()
        parser.setInput(StringReader("<g>$snippet</g>"))
        val root = Node("g", emptyMap())
        val stack = ArrayList<Node>().apply { add(root) }
        var ev = parser.eventType
        while (ev != XmlPullParser.END_DOCUMENT) {
            if (ev == XmlPullParser.START_TAG) {
                val attrs = HashMap<String, String>()
                for (i in 0 until parser.attributeCount) attrs[parser.getAttributeName(i)] = parser.getAttributeValue(i)
                val n = Node(parser.name, attrs)
                stack.last().kids.add(n)
                stack.add(n)
            } else if (ev == XmlPullParser.END_TAG) {
                stack.removeAt(stack.lastIndex)
            }
            ev = parser.next()
        }
        // 맨 바깥 <g> 감싸개 안쪽 노드들을 돌려준다.
        root.kids.firstOrNull()?.kids ?: emptyList()
    }

    private fun color(v: String, p: Parts): Int? = when {
        v == "none" -> null
        v == "{{color}}" -> p.color
        v == "{{color2}}" -> p.color2
        v == "{{accent}}" -> p.accent
        else -> runCatching { Color.parseColor(v) }.getOrNull()
    }

    private fun withAlpha(c: Int, a: Float) = Color.argb((Color.alpha(c) * a.coerceIn(0f, 1f)).toInt(), Color.red(c), Color.green(c), Color.blue(c))

    private fun node(canvas: Canvas, n: Node, inherited: Style, p: Parts) {
        val a = n.attrs
        val st = Style(
            fill = a["fill"] ?: inherited.fill,
            stroke = a["stroke"] ?: inherited.stroke,
            strokeWidth = a["stroke-width"]?.toFloatOrNull() ?: inherited.strokeWidth,
            cap = when (a["stroke-linecap"]) { "round" -> Paint.Cap.ROUND; "square" -> Paint.Cap.SQUARE; null -> inherited.cap; else -> Paint.Cap.BUTT },
            join = when (a["stroke-linejoin"]) { "round" -> Paint.Join.ROUND; "bevel" -> Paint.Join.BEVEL; null -> inherited.join; else -> Paint.Join.MITER }
        )
        canvas.save()
        a["transform"]?.let { canvas.concat(transform(it)) }
        if (n.tag == "g") {
            for (k in n.kids) node(canvas, k, st, p)
            canvas.restore()
            return
        }
        val opacity = a["opacity"]?.toFloatOrNull() ?: 1f
        val fillC = color(st.fill, p)?.let { withAlpha(it, opacity * (a["fill-opacity"]?.toFloatOrNull() ?: 1f)) }
        val strokeC = color(st.stroke, p)?.let { withAlpha(it, opacity * (a["stroke-opacity"]?.toFloatOrNull() ?: 1f)) }
        fun f(k: String) = a[k]?.toFloatOrNull() ?: 0f
        val path: Path? = when (n.tag) {
            "circle" -> Path().apply { addCircle(f("cx"), f("cy"), f("r"), Path.Direction.CW) }
            "ellipse" -> Path().apply { rect.set(f("cx") - f("rx"), f("cy") - f("ry"), f("cx") + f("rx"), f("cy") + f("ry")); addOval(rect, Path.Direction.CW) }
            "rect" -> Path().apply {
                rect.set(f("x"), f("y"), f("x") + f("width"), f("y") + f("height"))
                val rx = f("rx")
                addRoundRect(rect, rx, rx, Path.Direction.CW)
            }
            "path" -> a["d"]?.let { d -> paths.getOrPut(d) { PathParser.createPathFromPathData(d) } }
            "polygon" -> Path().apply {
                val nums = (a["points"] ?: "").split(Regex("[\\s,]+")).filter { it.isNotEmpty() }.mapNotNull { it.toFloatOrNull() }
                for (i in 0 until nums.size / 2) if (i == 0) moveTo(nums[0], nums[1]) else lineTo(nums[2 * i], nums[2 * i + 1])
                close()
            }
            else -> null
        }
        if (path != null) {
            if (fillC != null) {
                paint.reset(); paint.isAntiAlias = true
                paint.style = Paint.Style.FILL; paint.color = fillC
                canvas.drawPath(path, paint)
            }
            if (strokeC != null) {
                paint.reset(); paint.isAntiAlias = true
                paint.style = Paint.Style.STROKE; paint.color = strokeC
                paint.strokeWidth = st.strokeWidth; paint.strokeCap = st.cap; paint.strokeJoin = st.join
                canvas.drawPath(path, paint)
            }
        }
        canvas.restore()
    }

    /** "rotate(-25 42 47) translate(1 2)"처럼 이어진 변환을 SVG와 같은 순서로 합친다. */
    private fun transform(s: String): Matrix {
        val m = Matrix()
        for (t in Regex("(\\w+)\\(([^)]*)\\)").findAll(s)) {
            val v = t.groupValues[2].split(Regex("[\\s,]+")).filter { it.isNotEmpty() }.mapNotNull { it.toFloatOrNull() }
            when (t.groupValues[1]) {
                "translate" -> m.preTranslate(v.getOrElse(0) { 0f }, v.getOrElse(1) { 0f })
                "scale" -> m.preScale(v.getOrElse(0) { 1f }, v.getOrElse(1) { v.getOrElse(0) { 1f } })
                "rotate" -> m.preRotate(v.getOrElse(0) { 0f }, v.getOrElse(1) { 0f }, v.getOrElse(2) { 0f })
            }
        }
        return m
    }
}
