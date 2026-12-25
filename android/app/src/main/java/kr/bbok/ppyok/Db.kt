package kr.bbok.ppyok

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.security.MessageDigest

class Db(context: Context) : SQLiteOpenHelper(context, "ppyok.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            "CREATE TABLE items (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
                "pkg TEXT NOT NULL, " +
                "key_hash TEXT NOT NULL, " +
                "title TEXT NOT NULL, " +
                "body TEXT NOT NULL, " +
                "grade TEXT NOT NULL, " +
                "state TEXT NOT NULL, " +
                "posted INTEGER NOT NULL, " +
                "group_count INTEGER NOT NULL DEFAULT 1)"
        )
        db.execSQL("CREATE INDEX idx_items_key ON items(key_hash)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {}
}

/** 받은 알림 저장소. 제목과 본문은 암호화해서 저장하고, 7일이 지나면 지운다. */
object Inbox {
    const val UNREAD = "unread"
    const val READ = "read"
    const val WAITING = "waiting"
    const val DONE = "done"

    private const val RETENTION_MS = 7L * 24 * 60 * 60 * 1000

    @Volatile
    private var helper: Db? = null

    data class Item(
        val id: Long,
        val pkg: String,
        val title: String,
        val body: String,
        val grade: String,
        val state: String,
        val posted: Long,
        val count: Int,
        val keyHash: String
    )

    private fun open(c: Context): SQLiteDatabase {
        val h = helper ?: synchronized(this) {
            helper ?: Db(c.applicationContext).also { helper = it }
        }
        return h.writableDatabase
    }

    fun hash(s: String) = MessageDigest.getInstance("SHA-256")
        .digest(s.toByteArray())
        .joinToString("") { "%02x".format(it) }

    private fun dec(s: String) = runCatching { Crypto.decrypt(s) }.getOrDefault("(읽을 수 없음)")

    private fun Cursor.str(name: String) = getString(getColumnIndexOrThrow(name))
    private fun Cursor.lng(name: String) = getLong(getColumnIndexOrThrow(name))
    private fun Cursor.num(name: String) = getInt(getColumnIndexOrThrow(name))

    /** 같은 알림 키가 다시 오면 새 항목을 만들지 않고 기존 항목을 갱신한다(3.5 연속 알림 통합). */
    @Synchronized
    fun upsert(c: Context, pkg: String, key: String, title: String, body: String, grade: String): Long {
        val db = open(c)
        val now = System.currentTimeMillis()
        db.delete("items", "posted < ?", arrayOf((now - RETENTION_MS).toString()))
        val kh = hash(key)
        val values = ContentValues().apply {
            put("pkg", pkg)
            put("key_hash", kh)
            put("title", Crypto.encrypt(title.take(120)))
            put("body", Crypto.encrypt(body.take(300)))
            put("grade", grade)
            put("state", UNREAD)
            put("posted", now)
        }
        db.query(
            "items", arrayOf("id", "group_count"),
            "key_hash = ? AND state != ?", arrayOf(kh, DONE),
            null, null, "posted DESC", "1"
        ).use { cur ->
            if (cur.moveToFirst()) {
                val id = cur.getLong(0)
                values.put("group_count", cur.getInt(1) + 1)
                db.update("items", values, "id = ?", arrayOf(id.toString()))
                return id
            }
        }
        values.put("group_count", 1)
        return db.insert("items", null, values)
    }

    /** 7일이 지난 기록을 지운다. 새 알림이 없어도 목록을 열 때마다 불러서 보관 기간을 지킨다. */
    @Synchronized
    fun purgeExpired(c: Context) {
        open(c).delete("items", "posted < ?", arrayOf((System.currentTimeMillis() - RETENTION_MS).toString()))
    }

    /** 원래 앱에서 알림이 처리되어 사라졌을 때 인박스의 같은 항목을 완료로 바꾼다. */
    @Synchronized
    fun markDoneByKey(c: Context, key: String) {
        open(c).update(
            "items", ContentValues().apply { put("state", DONE) },
            "key_hash = ? AND state != ?", arrayOf(hash(key), DONE)
        )
    }

    @Synchronized
    fun list(c: Context, limit: Int = 50): List<Item> {
        purgeExpired(c)
        val out = ArrayList<Item>()
        open(c).query(
            "items", null, "state != ?", arrayOf(DONE), null, null, "posted DESC", limit.toString()
        ).use { cur ->
            while (cur.moveToNext()) {
                out.add(
                    Item(
                        id = cur.lng("id"),
                        pkg = cur.str("pkg"),
                        title = dec(cur.str("title")),
                        body = dec(cur.str("body")),
                        grade = cur.str("grade"),
                        state = cur.str("state"),
                        posted = cur.lng("posted"),
                        count = cur.num("group_count"),
                        keyHash = cur.str("key_hash")
                    )
                )
            }
        }
        return out
    }

    @Synchronized
    fun setState(c: Context, id: Long, state: String) {
        open(c).update("items", ContentValues().apply { put("state", state) }, "id = ?", arrayOf(id.toString()))
    }

    @Synchronized
    fun deleteByPkg(c: Context, pkg: String) {
        open(c).delete("items", "pkg = ?", arrayOf(pkg))
    }

    @Synchronized
    fun deleteAll(c: Context) {
        open(c).delete("items", null, null)
    }
}
