package kr.bbok.spike

import android.content.ComponentCallbacks
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/**
 * S4: 캐릭터와 테스트 알림창을 하나의 오버레이 창에 담는다.
 * 창은 자기 크기만 차지하고(WRAP_CONTENT), NOT_TOUCH_MODAL이므로 창 밖 터치는 아래 앱에 전달된다.
 * WATCH_OUTSIDE_TOUCH는 창 밖 터치가 이 앱에 닿았는지만 기록한다. 아래 앱까지 전달됐는지는 사람이 눈으로 확인한다.
 * 표시 실패는 정상적으로 생길 수 있는 상황이므로 기록만 하고 앱은 계속 동작한다(9.5).
 */
object OverlayController {
    private const val PREF = "spike"
    private const val KEY_ENABLED = "overlay_enabled"

    private var root: View? = null
    private var summary: TextView? = null
    private var received = 0
    private var lastLabel = "-"
    private var rotationWatched = false

    fun isEnabled(c: Context): Boolean =
        c.applicationContext.getSharedPreferences(PREF, Context.MODE_PRIVATE).getBoolean(KEY_ENABLED, false)

    fun setEnabled(c: Context, on: Boolean) {
        val app = c.applicationContext
        app.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putBoolean(KEY_ENABLED, on).apply()
        SpikeLog.add(app, "S4", if (on) "캐릭터 설정 켜짐" else "캐릭터 설정 꺼짐", "")
        if (on) show(app, "설정 켜기") else hide(app)
    }

    fun onNotification(c: Context, label: String) {
        received++
        lastLabel = label
        refreshSummary()
        if (root == null) show(c, label)
    }

    fun show(c: Context, label: String) {
        val app = c.applicationContext
        if (root != null) return
        if (!Settings.canDrawOverlays(app)) {
            SpikeLog.add(app, "S4", "표시 실패", "다른 앱 위에 표시 권한 없음")
            return
        }
        val dp = { v: Int -> (v * app.resources.displayMetrics.density).toInt() }

        val panelView = LinearLayout(app).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = dp(14).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(dp(260), LinearLayout.LayoutParams.WRAP_CONTENT)
            visibility = View.GONE
        }
        val summaryView = TextView(app).apply {
            textSize = 14f
            setTextColor(Color.BLACK)
        }
        summary = summaryView
        panelView.addView(summaryView)
        panelView.addView(Button(app).apply {
            text = "알림 항목 열기 (시험)"
            setOnClickListener { SpikeLog.add(app, "S4", "알림창 항목 터치", "") }
        })
        panelView.addView(Button(app).apply {
            text = "닫기"
            setOnClickListener {
                panelView.visibility = View.GONE
                SpikeLog.add(app, "S4", "알림창 닫기", "닫기 버튼")
            }
        })

        val character = TextView(app).apply {
            text = "뾱"
            textSize = 20f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(0xFF725B96.toInt())
            }
            layoutParams = LinearLayout.LayoutParams(dp(56), dp(56))
            contentDescription = "뾱알림 캐릭터"
            setOnClickListener {
                val open = panelView.visibility != View.VISIBLE
                panelView.visibility = if (open) View.VISIBLE else View.GONE
                SpikeLog.add(app, "S4", "캐릭터 터치", "알림창 ${if (open) "열림" else "닫힘"}")
            }
            setOnLongClickListener {
                hide(app)
                true
            }
        }

        val box = LinearLayout(app).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.END
            addView(panelView)
            addView(character)
            setOnTouchListener { _, ev ->
                if (ev.action == MotionEvent.ACTION_OUTSIDE) {
                    SpikeLog.add(app, "S4", "창 밖 터치 감지", "아래 앱 전달 여부는 실기기에서 직접 확인")
                }
                false
            }
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.END
            x = dp(24)
            y = dp(160)
        }

        try {
            (app.getSystemService(Context.WINDOW_SERVICE) as WindowManager).addView(box, params)
            root = box
            refreshSummary()
            registerRotation(app)
            SpikeLog.add(app, "S4", "캐릭터 표시", "원인=$label")
        } catch (e: Exception) {
            SpikeLog.add(app, "S4", "표시 실패", e.javaClass.simpleName)
        }
    }

    fun hide(c: Context) {
        val app = c.applicationContext
        val v = root ?: return
        try {
            (app.getSystemService(Context.WINDOW_SERVICE) as WindowManager).removeView(v)
        } catch (_: Exception) {
        }
        root = null
        summary = null
        SpikeLog.add(app, "S4", "캐릭터 숨김", "알림 상태는 변경하지 않음")
    }

    private fun refreshSummary() {
        summary?.text = "테스트 알림창\n수신 ${received}건 · 최근: $lastLabel"
    }

    private fun registerRotation(app: Context) {
        if (rotationWatched) return
        rotationWatched = true
        app.registerComponentCallbacks(object : ComponentCallbacks {
            override fun onConfigurationChanged(newConfig: Configuration) {
                SpikeLog.add(app, "S4", "화면 회전", "orientation=${newConfig.orientation} 표시 중=${root != null}")
            }

            override fun onLowMemory() {}
        })
    }
}
