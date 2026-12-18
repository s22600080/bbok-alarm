package kr.bbok.ppyok

import android.content.Context
import android.graphics.BitmapFactory
import android.os.Handler
import android.os.Looper
import android.util.Base64
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * 뾱알림 서버 연동. 서버로 가는 것은 이 설치를 구분하는 익명 토큰과, 사용자가 직접 적은 캐릭터 설명·그림 느낌뿐이다.
 * 알림 제목·본문·앱 이름은 어떤 요청에도 넣지 않는다.
 */
object Api {
    sealed class Outcome {
        data class Generated(val style: CharacterStyle, val remaining: Int) : Outcome()
        data class Failed(val message: String) : Outcome()
    }

    private class Reply(val code: Int, val body: String)

    private fun call(method: String, path: String, token: String?, json: JSONObject?): Reply {
        val conn = (URL(BuildConfig.API_BASE_URL + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 15_000
            readTimeout = 90_000
            if (token != null) setRequestProperty("Authorization", "Bearer $token")
            if (json != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
            }
        }
        try {
            if (json != null) conn.outputStream.use { it.write(json.toString().toByteArray()) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            return Reply(code, stream?.bufferedReader()?.use { it.readText() }.orEmpty())
        } finally {
            conn.disconnect()
        }
    }

    private fun register(c: Context): String {
        val r = call("POST", "/v1/devices", null, null)
        if (r.code != 201) error("register http ${r.code}")
        val token = JSONObject(r.body).getString("token")
        Prefs.setToken(c, token)
        return token
    }

    private fun errorCode(body: String): String =
        runCatching { JSONObject(body).optString("error") }.getOrDefault("")

    /** AI 캐릭터를 만든다. 실패하면 이유를 담아 돌려주고, 호출한 쪽은 지금 캐릭터를 그대로 쓴다. */
    fun generate(c: Context, description: String, art: String, style: CharacterStyle, onDone: (Outcome) -> Unit) {
        val app = c.applicationContext
        Thread {
            val outcome = try {
                generateBlocking(app, description, art, style)
            } catch (e: Exception) {
                Outcome.Failed("서버에 연결하지 못했어요. 지금 캐릭터를 그대로 씁니다.")
            }
            Handler(Looper.getMainLooper()).post { onDone(outcome) }
        }.start()
    }

    private fun generateBlocking(app: Context, description: String, art: String, style: CharacterStyle): Outcome {
        val payload = JSONObject()
            .put("description", description)
            .put("style", art)
        var token = Prefs.token(app) ?: register(app)
        var reply = call("POST", "/v1/characters", token, payload)
        if (reply.code == 401) { // 서버에서 지워졌거나 오래 쓰지 않아 정리된 토큰
            token = register(app)
            reply = call("POST", "/v1/characters", token, payload)
        }
        return when (reply.code) {
            200 -> {
                val json = JSONObject(reply.body)
                val png = Base64.decode(json.getString("imageBase64"), Base64.DEFAULT)
                val tmp = File(app.filesDir, "character.png.tmp")
                tmp.writeBytes(png)
                val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeFile(tmp.path, bounds)
                if (bounds.outWidth <= 0 || !tmp.renameTo(File(app.filesDir, "character.png"))) {
                    tmp.delete()
                    Outcome.Failed("받은 그림을 저장하지 못했어요. 지금 캐릭터를 그대로 씁니다.")
                } else {
                    Outcome.Generated(style.copy(imageFile = "character.png"), json.optInt("aiRemaining", -1))
                }
            }
            429 -> Outcome.Failed(
                if (errorCode(reply.body) == "quota_exceeded") {
                    "오늘 새로 만들 수 있는 횟수를 모두 썼어요. 내일 다시 해 보세요."
                } else {
                    "이미 만드는 중이에요. 잠시 뒤에 다시 눌러 주세요."
                }
            )
            400 -> Outcome.Failed("설명은 2자 이상 100자 이하로, 글자만 적어 주세요.")
            422 -> Outcome.Failed("이 설명으로는 만들 수 없어요. 다른 말로 적어 주세요. 횟수는 쓰지 않았어요.")
            503 -> Outcome.Failed("AI 캐릭터 서버가 아직 준비되지 않았어요. 지금 캐릭터를 그대로 씁니다.")
            else -> Outcome.Failed("서버에서 만들지 못했어요. 지금 캐릭터를 그대로 씁니다.")
        }
    }

    /** 서버에 있는 이 설치의 등록 정보와 사용 기록을 지운다. 성공하면 true. */
    fun deleteServerData(c: Context, onDone: (Boolean) -> Unit) {
        val app = c.applicationContext
        Thread {
            val ok = try {
                val token = Prefs.token(app)
                if (token == null) {
                    true
                } else {
                    val r = call("DELETE", "/v1/me", token, null)
                    if (r.code == 204 || r.code == 401) {
                        Prefs.clearToken(app)
                        true
                    } else {
                        false
                    }
                }
            } catch (e: Exception) {
                false
            }
            Handler(Looper.getMainLooper()).post { onDone(ok) }
        }.start()
    }
}
