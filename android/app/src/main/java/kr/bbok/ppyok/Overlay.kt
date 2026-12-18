package kr.bbok.ppyok

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView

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
    private var characterView: CharacterView? = null

    fun onImportant(c: Context) {
        val a = c.applicationContext
        if (root == null) show(a)
        refresh()
    }

    /** 앱에서 캐릭터를 바꾸면 떠 있는 캐릭터에도 바로 반영한다. */
    fun restyle(c: Context) {
        characterView?.setStyle(Prefs.style(c.applicationContext))
    }

    private fun show(a: Context) {
        if (!Settings.canDrawOverlays(a)) return
        val d = { v: Int -> (v * a.resources.displayMetrics.density).toInt() }

        val list = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(d(12), d(10), d(12), d(10))
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = d(14).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(d(280), LinearLayout.LayoutParams.WRAP_CONTENT)
            visibility = View.GONE
        }
        val character = CharacterView(a, Prefs.style(a)).apply {
            layoutParams = LinearLayout.LayoutParams(d(72), d(72))
            contentDescription = "뾱알림 캐릭터"
            setOnClickListener {
                list.visibility = if (list.visibility == View.VISIBLE) View.GONE else View.VISIBLE
                refresh()
            }
            setOnLongClickListener {
                hide(a)
                true
            }
        }
        val box = LinearLayout(a).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.END
            addView(list)
            addView(character)
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.END
            x = d(16)
            y = d(120)
        }
        try {
            (a.getSystemService(Context.WINDOW_SERVICE) as WindowManager).addView(box, params)
            app = a
            root = box
            listBox = list
            characterView = character
            handler.removeCallbacks(watch)
            if (Foreground.hasAccess(a)) handler.post(watch)
        } catch (_: Exception) {
            app = null
        }
    }

    private val watch = object : Runnable {
        override fun run() {
            val a = app ?: return
            val fg = Foreground.current(a)
            val secure = fg != null && Classifier.isSecure(a, fg)
            root?.visibility = if (secure) View.GONE else View.VISIBLE
            handler.postDelayed(this, 1000)
        }
    }

    fun refresh() {
        val a = app ?: return
        val box = listBox ?: return
        val d = { v: Int -> (v * a.resources.displayMetrics.density).toInt() }
        val items = Inbox.list(a, 20).filter { it.state != Inbox.DONE }
        val unread = items.count { it.state == Inbox.UNREAD }

        // 보여 줄 알림이 없으면 캐릭터도 거둔다.
        if (items.isEmpty()) {
            hide(a)
            return
        }

        box.removeAllViews()
        val header = LinearLayout(a).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        header.addView(TextView(a).apply {
            text = "받은 알림 ${unread}개 · 원래 앱의 알림은 그대로 남아 있어요"
            textSize = 13f
            setTextColor(Color.BLACK)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        })
        header.addView(TextView(a).apply {
            text = "닫기"
            textSize = 13f
            setTextColor(0xFF725B96.toInt())
            gravity = Gravity.CENTER
            minWidth = d(48)
            minHeight = d(48)
            setOnClickListener { hide(a) }
        })
        box.addView(header)
        items.take(4).forEach { item ->
            val row = LinearLayout(a).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(0, d(8), 0, d(4))
            }
            row.addView(TextView(a).apply {
                text = "${Classifier.label(a, item.pkg)} · ${item.title}"
                textSize = 13f
                minHeight = d(48)
                gravity = Gravity.CENTER_VERTICAL
                setTextColor(Color.BLACK)
                setOnClickListener {
                    Inbox.setState(a, item.id, Inbox.READ)
                    launch(a, item.pkg)
                    refresh()
                }
            })
            if (item.body.isNotEmpty()) {
                row.addView(TextView(a).apply {
                    text = item.body
                    textSize = 12f
                    setTextColor(Color.DKGRAY)
                })
            }
            row.addView(TextView(a).apply {
                text = "완료로 표시"
                textSize = 13f
                minHeight = d(48)
                gravity = Gravity.CENTER_VERTICAL
                setTextColor(0xFF725B96.toInt())
                setOnClickListener {
                    Inbox.setState(a, item.id, Inbox.DONE)
                    refresh()
                }
            })
            box.addView(row)
        }
    }

    private fun launch(c: Context, pkg: String) {
        c.packageManager.getLaunchIntentForPackage(pkg)?.let {
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            c.startActivity(it)
        }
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
        characterView = null
        app = null
    }
}
