package kr.bbok.ppyok

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.security.MessageDigest

class Db(context: Context) : SQLiteOpenHelper(context, "ppyok.db", null, 3) {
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
                "group_count INTEGER NOT NULL DEFAULT 1, " +
                "snooze_until INTEGER NOT NULL DEFAULT 0, " +
                "remind_at INTEGER NOT NULL DEFAULT 0, " +
                "reminds INTEGER NOT NULL DEFAULT 0)"
        )
        db.execSQL("CREATE INDEX idx_items_key ON items(key_hash)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) db.execSQL("ALTER TABLE items ADD COLUMN snooze_until INTEGER NOT NULL DEFAULT 0")
        if (oldVersion < 3) {
            db.execSQL("ALTER TABLE items ADD COLUMN remind_at INTEGER NOT NULL DEFAULT 0")
            db.execSQL("ALTER TABLE items ADD COLUMN reminds INTEGER NOT NULL DEFAULT 0")
        }
    }
}

/** 받은 알림 저장소. 제목과 본문은 암호화해서 저장하고, 7일이 지나면 지운다. */
object Inbox {
    const val UNREAD = "unread"
    const val READ = "read"
    const val WAITING = "waiting"
    const val DONE = "done"
    const val SNOOZED = -2L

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
        val keyHash: String,
        val snoozeUntil: Long = 0,
        val reminds: Int = 0
    ) {
        /** 나중에 다시 알려 달라고 미뤄 둔 알림. 그때까지 캐릭터가 다시 보여 주지 않는다. */
        val snoozed: Boolean get() = state == WAITING && snoozeUntil > System.currentTimeMillis()
    }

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

    /**
     * 같은 알림 키가 다시 오면 새 항목을 만들지 않고 기존 항목을 갱신한다(3.5 연속 알림 통합).
     * [made]는 앱이 적은 글의 시각(소리 없이 고쳐 올린 것은 0). 글자가 같아도 이 시각이 나중이면 새 글이다("새 메시지"만 보이는 메신저).
     * 저장한 줄의 번호. 미뤄 둔 알림이 그대로 다시 왔으면 아무것도 바꾸지 않고 [SNOOZED]를 준다.
     */
    fun upsert(c: Context, pkg: String, key: String, title: String, body: String, grade: String, made: Long = 0): Long {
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
            put("snooze_until", 0)
        }
        db.query(
            "items", arrayOf("id", "group_count", "state", "snooze_until", "title", "body", "posted"),
            "key_hash = ? AND state != ?", arrayOf(kh, DONE),
            null, null, "posted DESC", "1"
        ).use { cur ->
            if (cur.moveToFirst()) {
                val id = cur.getLong(0)
                // 앱이 같은 알림을 그대로 다시 올리는 일이 잦다. 미뤄 둔 것은 그 시각까지 그대로 둔다.
                val same = dec(cur.getString(4)) == title.take(120) && dec(cur.getString(5)) == body.take(300)
                if (same && cur.getString(2) == WAITING && cur.getLong(3) > now) return SNOOZED
                values.put("group_count", cur.getInt(1) + 1)
                // 내용이 새로우면 다시 알리는 횟수를 처음부터 센다. 그대로면 이어서 세어 끝없이 알리지 않는다.
                if (!same || made > cur.getLong(6)) { values.put("remind_at", 0); values.put("reminds", 0) }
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
    fun list(c: Context, limit: Int = 50, missedFirst: Boolean = false): List<Item> {
        purgeExpired(c)
        // 캐릭터가 다시 알린 글이 그새 쌓인 다른 알림에 밀려 안 보이면 다시 알린 보람이 없다.
        val order = if (missedFirst) "(state = '$UNREAD' AND reminds > 0) DESC, (state = '$UNREAD' AND grade IN ('A', 'B')) DESC, posted DESC" else "posted DESC"
        val out = ArrayList<Item>()
        open(c).query(
            "items", null, "state != ?", arrayOf(DONE), null, null, order, limit.toString()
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
                        keyHash = cur.str("key_hash"),
                        snoozeUntil = cur.lng("snooze_until"),
                        reminds = cur.num("reminds")
                    )
                )
            }
        }
        return out
    }

    @Synchronized
    fun unread(c: Context): Int = open(c).rawQuery("SELECT COUNT(*) FROM items WHERE state = ?", arrayOf(UNREAD))
        .use { cur -> if (cur.moveToFirst()) cur.getInt(0) else 0 }

    @Synchronized
    fun setState(c: Context, id: Long, state: String, snoozeUntil: Long = 0) {
        open(c).update("items", ContentValues().apply { put("state", state); put("snooze_until", snoozeUntil); put("remind_at", 0) }, "id = ?", arrayOf(id.toString()))
    }

    /** 미뤄 둔 시각이 된 알림을 미확인으로 되돌리고, 되돌린 수를 준다. 또 놓치면 [next]에 다시 알린다(0이면 안 알림). */
    @Synchronized
    fun wakeSnoozed(c: Context, now: Long, next: Long): Int = open(c).update(
        "items", ContentValues().apply { put("state", UNREAD); put("snooze_until", 0); put("reminds", 1); put("remind_at", next) },
        "state = ? AND snooze_until > 0 AND snooze_until <= ?", arrayOf(WAITING, now.toString())
    )

    /** 아직 확인하지 않은 알림을 [at]에 다시 알리도록 적어 둔다. 이미 예약했거나 알릴 만큼 알렸으면 그대로 둔다. */
    @Synchronized
    fun armRemind(c: Context, id: Long, at: Long) {
        open(c).update(
            "items", ContentValues().apply { put("remind_at", at) },
            "id = ? AND state = ? AND remind_at = 0 AND reminds = 0", arrayOf(id.toString(), UNREAD)
        )
    }

    /** [until]까지 다시 알릴 알림의 횟수를 하나 올리고, 그 수를 준다. [max]번 알린 것은 더 예약하지 않는다. */
    @Synchronized
    fun takeReminds(c: Context, until: Long, next: Long, max: Int): Int = open(c).compileStatement(
        "UPDATE items SET reminds = reminds + 1, remind_at = CASE WHEN reminds + 1 >= $max THEN 0 ELSE $next END " +
            "WHERE state = '$UNREAD' AND remind_at > 0 AND remind_at <= $until"
    ).use { it.executeUpdateDelete() }

    /** 다시 알리는 간격을 바꾸면 기다리던 것도 [at]으로 옮긴다. null이면 멈추고 -1로 표시해, 다시 켰을 때 이어서 한다. */
    @Synchronized
    fun moveReminds(c: Context, at: Long?) {
        open(c).update("items", ContentValues().apply { put("remind_at", at ?: -1L) }, if (at == null) "remind_at > 0" else "remind_at != 0", null)
    }

    /** [after]보다 나중 가운데 가장 먼저 다시 알릴 시각(미뤄 둔 것과 확인하지 않은 것). 없으면 null. */
    @Synchronized
    fun nextWake(c: Context, after: Long = 0): Long? = open(c).rawQuery(
        "SELECT MIN(t) FROM (SELECT snooze_until AS t FROM items WHERE state = ? " +
            "UNION ALL SELECT remind_at FROM items WHERE state = ?) WHERE t > $after", arrayOf(WAITING, UNREAD)
    ).use { cur -> if (cur.moveToFirst() && !cur.isNull(0)) cur.getLong(0) else null }

    /** 알림을 보낸 적이 있는 앱들. 자주 보낸 앱이 앞에 온다. */
    @Synchronized
    fun senders(c: Context): List<String> = open(c).rawQuery("SELECT pkg FROM items GROUP BY pkg ORDER BY SUM(group_count) DESC", null)
        .use { cur -> List(cur.count) { i -> cur.moveToPosition(i); cur.getString(0) } }

    @Synchronized
    fun deleteByPkg(c: Context, pkg: String) {
        open(c).delete("items", "pkg = ?", arrayOf(pkg))
    }

    @Synchronized
    fun deleteAll(c: Context) {
        open(c).delete("items", null, null)
    }
}
