package kr.ppyok.spike

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.ComponentCallbacks
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/**
 * S4/S5용 오버레이. 캐릭터 창과 알림창은 별도 윈도우다 (설계서 2.3).
 * 각 윈도우는 자기 영역만 차지하므로 바깥 터치는 아래 앱으로 전달되어야 한다 (직접 눈으로 확인).
 */
object Overlay {
    @Volatile var panelOpen = false
    private var charView: View? = null
    private var panelView: View? = null
    private var cbRegistered = false
    private val handler = Handler(Looper.getMainLooper())
    private var s5Task: Runnable? = null

    /** S5 타이머가 표시를 시도한 시점의 앞 화면 앱. 메모에 함께 남긴다. */
    var lastS5Target: String? = null
        private set

    private fun dp(c: Context, v: Int) = (v * c.resources.displayMetrics.density).toInt()
    private fun wm(c: Context) = c.applicationContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager

    fun canDraw(c: Context) = Settings.canDrawOverlays(c)

    @Suppress("DEPRECATION")
    fun usageAllowed(c: Context): Boolean {
        val ops = c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), c.packageName) ==
            AppOpsManager.MODE_ALLOWED
    }

    /** 최근 30초 내 마지막 포그라운드 패키지. 권한 없으면 null. */
    @Suppress("DEPRECATION")
    fun foregroundPkg(c: Context): String? {
        if (!usageAllowed(c)) return null
        val usm = c.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val now = System.currentTimeMillis()
        val ev = usm.queryEvents(now - 30_000, now)
        val e = UsageEvents.Event()
        var last: String? = null
        while (ev.hasNextEvent()) {
            ev.getNextEvent(e)
            if (e.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) last = e.packageName
        }
        return last
    }

    private fun overlayParams(c: Context, w: Int, flags: Int, gravity: Int) =
        WindowManager.LayoutParams(
            w, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            flags, PixelFormat.TRANSLUCENT
        ).also { it.gravity = gravity }

    fun showCharacter(c0: Context, reason: String = "manual") {
        val c = c0.applicationContext
        val fg = foregroundPkg(c)
        if (!canDraw(c)) { SpikeLog.e("OVERLAY_DENIED", "reason" to reason, "fg" to fg); return }
        charView?.let { old ->
            if (old.isAttachedToWindow) {
                SpikeLog.e("OVERLAY_ALREADY_SHOWN", "reason" to reason, "fg" to fg)
                return
            }
            // 권한 해제 등으로 창이 떨어졌으면 남은 참조를 버리고 다시 띄운다.
            SpikeLog.e("OVERLAY_STALE", "reason" to reason, "fg" to fg)
            closePanel(c)
            try { wm(c).removeView(old) } catch (_: Exception) {}
            charView = null
        }
        try {
            val tv = TextView(c).apply {
                text = "뾱"; textSize = 18f; setTextColor(Color.WHITE); gravity = Gravity.CENTER
                background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor("#E8590C")) }
                contentDescription = "뾱알림 캐릭터"
                setOnClickListener { SpikeLog.e("CHAR_TAP"); togglePanel(c) }
            }
            val size = dp(c, 56)
            val p = overlayParams(c, size,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                Gravity.END or Gravity.CENTER_VERTICAL)
            p.height = size
            wm(c).addView(tv, p)
            charView = tv
            SpikeLog.e("OVERLAY_SHOWN", "reason" to reason, "fg" to fg)
            registerRotation(c)
        } catch (e: Exception) {
            SpikeLog.e("OVERLAY_FAIL", "err" to e.javaClass.simpleName, "fg" to fg)
        }
    }

    fun hideAll(c0: Context) {
        val c = c0.applicationContext
        closePanel(c)
        charView?.let { try { wm(c).removeView(it) } catch (_: Exception) {} }
        charView = null
        SpikeLog.e("OVERLAY_HIDDEN")
    }

    private fun togglePanel(c: Context) = if (panelView == null) openPanel(c) else closePanel(c)

    private fun openPanel(c: Context) {
        try {
            val root = LinearLayout(c).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(c, 16), dp(c, 16), dp(c, 16), dp(c, 16))
                background = GradientDrawable().apply { setColor(Color.WHITE); cornerRadius = dp(c, 16).toFloat(); setStroke(dp(c, 2), Color.DKGRAY) }
                setOnTouchListener { _, ev ->
                    // 캐릭터를 누른 것은 바깥 터치로 치지 않는다. 캐릭터의 클릭이 알림창을 닫는다.
                    if (ev.action == MotionEvent.ACTION_OUTSIDE && !isOnCharacter(ev.rawX, ev.rawY)) {
                        SpikeLog.e("OUTSIDE_TOUCH"); closePanel(c)
                    }
                    false
                }
            }
            root.addView(TextView(c).apply { text = "테스트 알림창"; textSize = 16f; setTextColor(Color.BLACK) })
            for (i in 1..2) root.addView(Button(c).apply {
                text = "알림 항목 $i"
                setOnClickListener { SpikeLog.e("PANEL_ITEM_TAP", "item" to i) }
            })
            root.addView(Button(c).apply {
                text = "닫기"
                setOnClickListener { SpikeLog.e("PANEL_CLOSE_BTN"); closePanel(c) }
            })
            val p = overlayParams(c, panelWidth(c),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                    WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                Gravity.CENTER)
            wm(c).addView(root, p)
            panelView = root
            panelOpen = true
            SpikeLog.e("PANEL_OPEN")
        } catch (e: Exception) {
            SpikeLog.e("PANEL_FAIL", "err" to e.javaClass.simpleName)
        }
    }

    /** 가운데 알림창이 오른쪽 끝의 캐릭터(56dp)를 덮지 않도록 양옆에 64dp씩 남긴다. 최대 280dp. */
    private fun panelWidth(c: Context) = minOf(dp(c, 280), c.resources.displayMetrics.widthPixels - dp(c, 128))

    /** 같은 앱의 창을 누른 ACTION_OUTSIDE에는 화면 좌표가 담긴다. 다른 앱이면 (0,0)이다. */
    private fun isOnCharacter(x: Float, y: Float): Boolean {
        val v = charView ?: return false
        val pos = IntArray(2)
        v.getLocationOnScreen(pos)
        return x >= pos[0] && x < pos[0] + v.width && y >= pos[1] && y < pos[1] + v.height
    }

    private fun closePanel(c: Context) {
        panelView?.let { try { wm(c).removeView(it) } catch (_: Exception) {} }
        if (panelView != null) SpikeLog.e("PANEL_CLOSED")
        panelView = null
        panelOpen = false
    }

    private fun registerRotation(c: Context) {
        if (cbRegistered) return
        cbRegistered = true
        c.registerComponentCallbacks(object : ComponentCallbacks {
            override fun onConfigurationChanged(n: Configuration) {
                SpikeLog.e("ROTATE", "orientation" to n.orientation,
                    "charAlive" to (charView?.isAttachedToWindow == true),
                    "panelAlive" to (panelView?.isAttachedToWindow == true))
                resizePanel(c)
            }
            override fun onLowMemory() {}
        })
    }

    /** 화면을 돌리면 폭이 달라지므로 열린 알림창의 폭을 다시 맞춘다. */
    private fun resizePanel(c: Context) {
        val v = panelView ?: return
        try {
            val lp = v.layoutParams as WindowManager.LayoutParams
            lp.width = panelWidth(c)
            wm(c).updateViewLayout(v, lp)
        } catch (e: Exception) {
            SpikeLog.e("PANEL_RESIZE_FAIL", "err" to e.javaClass.simpleName)
        }
    }

    /** S5: N초 뒤 캐릭터 표시. 그 사이 금융·보안 앱으로 이동해 시험한다. */
    fun showAfterDelay(c: Context, sec: Int) {
        SpikeLog.e("S5_TIMER_START", "sec" to sec)
        lastS5Target = null
        s5Task?.let { handler.removeCallbacks(it) } // 여러 번 눌러도 마지막 타이머만 남긴다.
        val task = Runnable {
            lastS5Target = foregroundPkg(c)
            if (charView != null) hideAll(c) // 이미 떠 있으면 대상 앱 위에서 새로 표시해 시험한다.
            showCharacter(c, "s5_timer")
        }
        s5Task = task
        handler.postDelayed(task, sec * 1000L)
    }
}
