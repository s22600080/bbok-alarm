package kr.bbok.ppyok

/** 다른 앱 위 목록에서 캐릭터가 건네는 한마디. 끄면(null) 아무 말도 하지 않는다. */
enum class Tone(val label: String) {
    FRIENDLY("다정한 친구"), CALM("차분한 비서"), ENERGETIC("활기찬 응원가"),
    MINIMAL("간결한 미니멀"), TSUNDERE("츤데레 동반자"), POETIC("몽글한 시인");

    fun line(count: Int, urgent: Boolean): String = when (this) {
        FRIENDLY -> if (urgent) "앗, 꼭 확인해야 할 긴급 알림이 있어요! 지금 바로 살펴볼까요?" else "잠깐 틈이 났네요! 놓친 알림 ${count}개를 챙겨왔어요."
        CALM -> if (urgent) "긴급 알림이 있습니다. 우선 확인을 권장합니다." else "확인하지 않은 알림 ${count}건이 정리되어 있습니다."
        ENERGETIC -> if (urgent) "비상비상! 긴급 알림이에요! 얼른 열어봐요!" else "뾱뾱! 놓친 알림 ${count}개 발견! 같이 처리해 버려요!"
        MINIMAL -> if (urgent) "긴급 알림 · 즉시 확인" else "놓친 알림 ${count}건 · 확인 필요"
        TSUNDERE -> if (urgent) "야, 이건 진짜 급한 거잖아! 지금 안 보면 후회한다?" else "흥, 깜빡할까 봐 알림 ${count}개 모아왔어. 늦기 전에 봐!"
        POETIC -> if (urgent) "지금 꼭 마주해야 할 소식이 도착했어요." else "숨 고르는 틈에, 놓쳐둔 쪽지 ${count}장을 놓아두었어요."
    }

    companion object {
        fun from(name: String?): Tone? = values().firstOrNull { it.name == name }
    }
}
