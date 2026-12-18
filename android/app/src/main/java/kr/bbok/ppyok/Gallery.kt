package kr.bbok.ppyok

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

/** AI로 만든 내 캐릭터 모음. 그림 파일은 기기 안(filesDir/chars)에만 두고, 설명 글은 이름표로만 쓴다. */
object Gallery {
    const val MAX = 12
    const val PENDING = "pending.png"

    data class Entry(val id: String, val label: String) {
        val file: String get() = "chars/$id.png"
    }

    fun list(c: Context): List<Entry> = runCatching {
        val a = JSONArray(Prefs.gallery(c) ?: "[]")
        (0 until a.length()).map { a.getJSONObject(it).let { o -> Entry(o.getString("id"), o.getString("label")) } }
    }.getOrDefault(emptyList())

    private fun save(c: Context, items: List<Entry>) {
        val a = JSONArray()
        items.forEach { a.put(JSONObject().put("id", it.id).put("label", it.label)) }
        Prefs.setGallery(c, a.toString())
    }

    /** 받아 둔 그림(pending.png)을 모음에 넣는다. 가득 차면 쓰고 있지 않은 가장 오래된 것부터 지운다. */
    fun adopt(c: Context, description: String): Entry? {
        val app = c.applicationContext
        val src = File(app.filesDir, PENDING)
        if (!src.exists()) return null
        val dir = File(app.filesDir, "chars").apply { mkdirs() }
        val entry = Entry(UUID.randomUUID().toString(), description.take(12))
        if (!src.renameTo(File(dir, "${entry.id}.png"))) return null
        val items = list(app).toMutableList()
        items.add(0, entry)
        val inUse = Prefs.style(app).imageFile
        while (items.size > MAX) {
            val victim = items.lastOrNull { it.file != inUse && it.id != entry.id } ?: break
            items.remove(victim)
            File(app.filesDir, victim.file).delete()
        }
        save(app, items)
        return entry
    }

    fun remove(c: Context, id: String) {
        val app = c.applicationContext
        File(app.filesDir, "chars/$id.png").delete()
        save(app, list(app).filter { it.id != id })
    }

    fun clearPending(c: Context) {
        File(c.applicationContext.filesDir, PENDING).delete()
    }
}
