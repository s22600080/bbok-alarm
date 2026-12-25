package kr.bbok.ppyok

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

/**
 * 다른 앱 위에 뜨는 캐릭터와 알림 목록.
 * 창은 자기 크기만 차지해서(WRAP_CONTENT) 밖의 터치는 아래 앱으로 전달된다(NOT_TOUCH_MODAL).
 * 사용 기록 접근이 허용되어 있고 금융·보안 앱이 앞에 있으면 캐릭터를 숨긴다. 알림은 인박스에 남는다.
 */
object Overlay {
    private val handler = Handler(Looper.getMainLooper())
    private var app: Context? = null
    private var root: View? = null
    private var listBox: LinearLayout? = null
    private var panel: View? = null
    private var badge: TextView? = null
    private var characterView: CharacterView? = null

    fun onImportant(c: Context) {
        val a = c.applicationContext
        if (root == null) show(a) else pop()
        refresh()
    }

    /** 앱에서 캐릭터를 바꾸면 떠 있는 캐릭터에도 바로 반영한다. */
    fun restyle(c: Context) {
        characterView?.setStyle(face(c.applicationContext, urgent))
    }

    private var urgent = false

    /** 긴급 알림이 기다리는 동안에는 눈을 크게 뜬 놀란 얼굴을 한다. 저장된 모습은 바뀌지 않는다. */
    private fun face(a: Context, urgent: Boolean): CharacterStyle {
        val s = Prefs.style(a)
        return if (urgent) s.copy(parts = s.parts.copy(eyes = "alerteyes", mouth = "o")) else s
    }

    /** 뾱: 작게 시작해 살짝 넘치게 커졌다가 제 크기로 돌아온다. 휴대폰에서 움직임을 꺼 두면 바로 나타난다. */
    private fun pop() {
        val v = characterView?.parent as? View ?: return
        v.scaleX = 0.2f
        v.scaleY = 0.2f
        v.animate().scaleX(1f).scaleY(1f).setDuration(420).setInterpolator(OvershootInterpolator(3f)).start()
    }

    private fun show(a: Context) {
        if (!Settings.canDrawOverlays(a)) return
        Ui.follow(a)
        val d = { v: Int -> (v * a.resources.displayMetrics.density).toInt() }

        val list = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(d(16), d(12), d(16), d(14))
        }
        // 알림이 많거나 화면이 낮아도 캐릭터 자리를 남기고 안에서 밀어 본다.
        val scroll = object : ScrollView(a) {
            override fun onMeasure(w: Int, h: Int) =
                super.onMeasure(w, MeasureSpec.makeMeasureSpec(resources.displayMetrics.heightPixels - d(200), MeasureSpec.AT_MOST))
        }.apply {
            background = Ui.round(a, Ui.CARD, 24)
            elevation = d(8).toFloat()
            layoutParams = LinearLayout.LayoutParams(d(300), LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = d(8) }
            visibility = View.GONE
            addView(list)
        }
        val character = CharacterView(a, Prefs.style(a)).apply {
            layoutParams = FrameLayout.LayoutParams(d(72), d(72), Gravity.BOTTOM or Gravity.START)
            setOnClickListener {
                scroll.visibility = if (scroll.visibility == View.VISIBLE) View.GONE else View.VISIBLE
                refresh()
            }
            setOnLongClickListener {
                hide(a)
                true
            }
        }
        val count = Ui.text(a, null, "", 12f, Color.WHITE, true).apply {
            gravity = Gravity.CENTER
            minWidth = d(22)
            setPadding(d(6), 0, d(6), 0)
            background = Ui.round(a, 0xFFD6336C.toInt(), 11)
            layoutParams = FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, d(22), Gravity.TOP or Gravity.END).apply { topMargin = d(10); marginEnd = d(6) }
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        val body = FrameLayout(a).apply {
            layoutParams = LinearLayout.LayoutParams(d(80), d(78))
            pivotX = d(40).toFloat()
            pivotY = d(78).toFloat()
            addView(character)
            addView(count)
        }
        val box = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.END
            clipChildren = false
            addView(scroll)
            addView(body)
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.END
            val (sx, sy) = Prefs.spot(a)
            x = d(sx)
            y = d(sy)
        }
        dragging(a, character, box, params)
        try {
            (a.getSystemService(Context.WINDOW_SERVICE) as WindowManager).addView(box, params)
            app = a
            root = box
            listBox = list
            panel = scroll
            badge = count
            characterView = character
            pop()
            handler.removeCallbacks(watch)
            handler.post(watch)
        } catch (_: Exception) {
            app = null
        }
    }

    /** 캐릭터를 손가락으로 끌면 창이 따라오고, 놓은 자리를 기억한다. 짧게 누르거나 길게 누르는 것은 그대로 둔다. */
    private fun dragging(a: Context, handle: View, box: View, params: WindowManager.LayoutParams) {
        val wm = a.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val slop = ViewConfiguration.get(a).scaledTouchSlop
        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var moving = false
        fun follow(v: View, e: MotionEvent) {
            val m = a.resources.displayMetrics
            params.x = (startX - (e.rawX - downX)).toInt().coerceIn(0, maxOf(0, m.widthPixels - v.width))
            params.y = (startY - (e.rawY - downY)).toInt().coerceIn(0, maxOf(0, m.heightPixels - v.height * 2))
            if (root === box) wm.updateViewLayout(box, params)
        }
        handle.setOnTouchListener { v, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY; startX = params.x; startY = params.y; moving = false
                    v.onTouchEvent(e)
                }
                MotionEvent.ACTION_MOVE -> {
                    if (!moving && maxOf(kotlin.math.abs(e.rawX - downX), kotlin.math.abs(e.rawY - downY)) > slop) {
                        moving = true
                        panel?.visibility = View.GONE
                        val stop = MotionEvent.obtain(e).apply { action = MotionEvent.ACTION_CANCEL }
                        v.onTouchEvent(stop)
                        stop.recycle()
                    }
                    if (moving) follow(v, e)
                    true
                }
                else -> {
                    if (moving) {
                        if (e.actionMasked == MotionEvent.ACTION_UP) follow(v, e) // 느린 폰에서도 손을 뗀 자리에 놓는다
                        val k = a.resources.displayMetrics.density
                        Prefs.setSpot(a, (params.x / k).toInt(), (params.y / k).toInt())
                        true
                    } else v.onTouchEvent(e)
                }
            }
        }
    }

    private val watch = object : Runnable {
        override fun run() {
            val a = app ?: return
            val fg = Foreground.current(a)
            val secure = fg != null && Classifier.isSecure(a, fg)
            root?.visibility = if (secure) View.GONE else View.VISIBLE
            // 떠 있는 동안 사용 기록 접근을 켜도 알아채게 계속 본다
            handler.postDelayed(this, if (Foreground.hasAccess(a)) 1000 else 5000)
        }
    }

    fun refresh() {
        val a = app ?: return
        val box = listBox ?: return
        val d = { v: Int -> (v * a.resources.displayMetrics.density).toInt() }
        val items = Inbox.list(a, 20).filter { it.state != Inbox.DONE && !it.snoozed }
        val unread = items.count { it.state == Inbox.UNREAD }

        // 보여 줄 알림이 없으면 캐릭터도 거둔다.
        if (items.isEmpty()) {
            hide(a)
            return
        }

        urgent = items.any { it.grade == Classifier.A && it.state == Inbox.UNREAD }
        characterView?.setStyle(face(a, urgent))
        Ui.follow(a)
        panel?.background = Ui.round(a, Ui.CARD, 24)
        badge?.apply {
            text = if (unread > 99) "99+" else "$unread"
            visibility = if (unread > 0) View.VISIBLE else View.GONE
        }
        characterView?.contentDescription = if (unread > 0) "뾱알림, 새 알림 ${unread}개" else "뾱알림"
        box.removeAllViews()
        val header = LinearLayout(a).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        header.addView(Ui.text(a, null, "받은 알림 ${unread}개", 16f, Ui.INK, true).apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })
        header.addView(TextView(a).apply {
            text = "닫기"
            textSize = 14f
            setTypeface(null, android.graphics.Typeface.BOLD)
            setTextColor(Ui.PRIMARY_DARK)
            gravity = Gravity.CENTER
            minWidth = d(48)
            minHeight = d(48)
            setOnClickListener { hide(a) }
        })
        box.addView(header)
        Prefs.tone(a)?.takeIf { unread > 0 }?.let { tone ->
            box.addView(Ui.text(a, null, tone.line(unread, urgent), 13f, Ui.PRIMARY_DARK).apply { setPadding(0, 0, 0, d(2)) })
        }
        items.take(4).forEach { item ->
            val card = LinearLayout(a).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(d(14), d(10), d(14), d(10))
                background = Ui.round(a, Ui.SOFTER, 18)
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(8) }
            }
            card.addView(Ui.text(a, null, Classifier.label(a, item.pkg), 12f, Ui.MUTED))
            if (item.title.isNotBlank()) card.addView(Ui.text(a, null, item.title, 15f, Ui.INK, true))
            if (item.body.isNotEmpty()) {
                card.addView(Ui.text(a, null, item.body, 13f, Ui.MUTED).apply { maxLines = 2 })
            }
            val actions = LinearLayout(a).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = d(8) }
            }
            fun chipButton(label: String, filled: Boolean, run: () -> Unit) {
                actions.addView(TextView(a).apply {
                    text = label
                    textSize = 14f
                    setTypeface(null, android.graphics.Typeface.BOLD)
                    gravity = Gravity.CENTER
                    setTextColor(if (filled) Color.WHITE else Ui.PRIMARY_DARK)
                    background = Ui.round(a, if (filled) Ui.PRIMARY else Ui.SOFT, 14)
                    layoutParams = LinearLayout.LayoutParams(0, d(48), 1f).apply { marginEnd = d(8) }
                    setOnClickListener { run() }
                })
            }
            chipButton("열기", true) {
                Inbox.setState(a, item.id, Inbox.READ)
                Opener.open(a, item)
                panel?.visibility = View.GONE
                refresh()
            }
            chipButton("나중에", false) {
                Snooze.set(a, item.id, Snooze.QUICK)
                Toast.makeText(a, "${Snooze.QUICK}분쯤 뒤에 다시 알려 줄게요", Toast.LENGTH_SHORT).show()
                refresh()
            }
            chipButton("완료", false) {
                Inbox.setState(a, item.id, Inbox.DONE)
                refresh()
            }
            card.addView(actions)
            box.addView(card)
        }
        box.addView(Ui.text(a, null, "원래 앱의 알림은 그대로 남아 있어요", 12f, Ui.MUTED).apply { setPadding(0, d(10), 0, 0) })
    }

    fun hide(c: Context) {
        val a = c.applicationContext
        handler.removeCallbacks(watch)
        root?.let {
            try {
                (a.getSystemService(Context.WINDOW_SERVICE) as WindowManager).removeView(it)
            } catch (_: Exception) {
            }
        }
        root = null
        listBox = null
        panel = null
        badge = null
        characterView = null
        app = null
    }
}
