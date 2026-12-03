package kr.bbok.spike

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** S1-5: 재부팅 시각을 남긴다. 리스너 복구 시각은 「리스너 연결」 기록과 대조해 간격을 본다. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            SpikeLog.add(context, "S1", "부팅 완료", "")
        }
    }
}
