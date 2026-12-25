import React, { useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { ScreenContainer } from "@/components/screen-container";
import { FloatingOverlayWidget } from "@/components/bbok/FloatingOverlayWidget";
import { SnoozeModal } from "@/components/bbok/SnoozeModal";
import { IconSymbol, type IconSymbolName } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useBbok } from "@/lib/bbok-context";
import {
  evaluateDelivery,
  formatRelativeTime,
  getCharacterDialogue,
  type BbokReminderItem,
  type DeliveryDecision,
  type OverlayContextMode,
} from "@/shared/bbok-engine";

const HERO_ILLUSTRATION_URL =
  "/manus-storage/public/async-images/a8ywwp6XJVI5d2lecGP64C/image-3.webp";

const CONTEXT_MODES: {
  id: OverlayContextMode;
  label: string;
  desc: string;
  icon: IconSymbolName;
}[] = [
  { id: "home", label: "홈 화면 (틈새)", desc: "잠금 해제·홈 복귀 순간", icon: "house.fill" },
  { id: "chat", label: "메신저 대화", desc: "일반 앱 사용 중", icon: "message.fill" },
  { id: "video", label: "영상 시청", desc: "집중·방해 상황 테스트", icon: "play.tv.fill" },
  { id: "game", label: "게임 플레이", desc: "전체 화면 보류 테스트", icon: "gamecontroller.fill" },
  { id: "finance", label: "금융·보안 앱", desc: "캐릭터 자동 숨김 테스트", icon: "building.columns.fill" },
];

export default function OverlayLabScreen() {
  const colors = useColors();
  const {
    profile,
    settings,
    sortedReminders,
    logs,
    stats,
    saveProfile,
    createReminder,
    updateReminder,
    snoozeReminder,
    triggerGapMoment,
    showToast,
  } = useBbok();

  const [contextMode, setContextMode] = useState<OverlayContextMode>("chat");
  const [stageSize, setStageSize] = useState({ width: 340, height: 390 });
  const [popTrigger, setPopTrigger] = useState(1);
  const [manualHidden, setManualHidden] = useState(false);
  const [lastDecision, setLastDecision] = useState<DeliveryDecision | null>(null);
  const [snoozeTarget, setSnoozeTarget] = useState<BbokReminderItem | null>(null);

  const unreadItems = useMemo(
    () => sortedReminders.filter((r) => r.state === "unread" || r.state === "waiting"),
    [sortedReminders],
  );

  // Live evaluation of the highest-priority pending reminder against current context & user settings
  const liveDecision = useMemo<DeliveryDecision>(() => {
    const sampleItem = unreadItems[0] ?? {
      appLabel: "메신저",
      grade: "B" as const,
      remindCount: 0,
      isSecureApp: false,
    };
    return evaluateDelivery(sampleItem, settings, contextMode, new Date());
  }, [unreadItems, settings, contextMode]);

  const effectiveDecision = lastDecision ?? liveDecision;
  const showCharacter = !manualHidden && effectiveDecision.shouldShowCharacter;

  const speechText = useMemo(() => {
    if (lastDecision) return lastDecision.reason;
    return getCharacterDialogue(
      profile.personality,
      effectiveDecision.mood,
      profile.characterName,
      stats,
    );
  }, [lastDecision, profile.personality, profile.characterName, effectiveDecision.mood, stats]);

  const handleStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setStageSize({ width, height });
  };

  const handleSelectContext = (mode: OverlayContextMode) => {
    setContextMode(mode);
    setLastDecision(null);
    setManualHidden(false);
    setPopTrigger((n) => n + 1);
  };

  const simulateEvent = async (kind: "urgent" | "important" | "otp" | "promo") => {
    setManualHidden(false);
    const payloads = {
      urgent: {
        appLabel: "전화 · 긴급",
        appCategory: "call" as const,
        title: "부재중 전화 · 엄마",
        body: "지금 통화 가능할 때 꼭 바로 연락해 줘!",
        grade: "A" as const,
      },
      important: {
        appLabel: "메신저",
        appCategory: "messenger" as const,
        title: "지민",
        body: "오늘 저녁 7시 약속 장소 강남역 4번 출구로 바꼈어!",
        grade: "B" as const,
      },
      otp: {
        appLabel: "토스뱅크",
        appCategory: "finance" as const,
        title: "이체 본인 인증",
        body: "인증번호 739204를 입력해 주세요. 타인 공유 주의.",
        grade: "B" as const,
        isSensitive: true,
        isSecureApp: true,
      },
      promo: {
        appLabel: "쇼핑 프로모션",
        appCategory: "promo" as const,
        title: "오늘만 20% 깜짝 할인",
        body: "덜 급한 광고 알림은 캐릭터가 튀어나오지 않고 인박스에 보관해요.",
        grade: "D" as const,
      },
    };
    const res = await createReminder({
      ...payloads[kind],
      contextMode,
    });
    if (res) {
      setLastDecision(res.decision);
      setPopTrigger((n) => n + 1);
      showToast(res.decision.shouldShowCharacter ? "뾱! 캐릭터가 등장했어요" : res.decision.reason);
    }
  };

  const handleGapMoment = async () => {
    setManualHidden(false);
    setContextMode("home");
    const res = await triggerGapMoment("home");
    if (res) {
      setLastDecision(res.decision);
      setPopTrigger((n) => n + 1);
      showToast(res.decision.reason);
    }
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>OVERLAY EXPERIENCE LAB</Text>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>캐릭터 오버레이 체험</Text>
          <Text style={[styles.pageSub, { color: colors.muted }]}>
            {profile.characterName}를 끌어서 자리를 옮기거나 눌러서 받은 알림을 열어보세요.
          </Text>
        </View>

        {/* Brand Editorial Banner */}
        <View
          style={[
            styles.bannerCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Image
            source={{ uri: HERO_ILLUSTRATION_URL }}
            style={styles.bannerImage}
            contentFit="cover"
          />
          <View style={styles.bannerOverlayText}>
            <Text style={[styles.bannerCaption, { color: colors.foreground }]}>
              설정 탭의 방해금지·영상 보류·금융 숨김 스위치가 이 체험 화면에 실시간으로 반영돼요.
            </Text>
          </View>
        </View>

        {/* Simulated Background Context Selector */}
        <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
          1. 지금 사용 중인 앱 상황 고르기
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeRow}
        >
          {CONTEXT_MODES.map((m) => {
            const active = contextMode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => handleSelectContext(m.id)}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <IconSymbol
                  name={m.icon}
                  size={15}
                  color={active ? "#FFFFFF" : colors.primary}
                />
                <Text
                  style={[
                    styles.modeChipText,
                    { color: active ? "#FFFFFF" : colors.foreground },
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Interactive Simulated Phone Screen Stage */}
        <View
          onLayout={handleStageLayout}
          style={[
            styles.phoneStage,
            {
              backgroundColor:
                contextMode === "video" || contextMode === "game"
                  ? "#181424"
                  : contextMode === "finance"
                    ? "#EEF4FA"
                    : contextMode === "chat"
                      ? "#ECEEF3"
                      : "#F4F0FD",
              borderColor: colors.border,
            },
          ]}
        >
          {/* Mock Status Bar */}
          <View style={styles.mockStatusBar}>
            <Text
              style={[
                styles.mockStatusText,
                {
                  color:
                    contextMode === "video" || contextMode === "game" ? "#EAE4F6" : "#3E3649",
                },
              ]}
            >
              {CONTEXT_MODES.find((m) => m.id === contextMode)?.label}
            </Text>
            <Text
              style={[
                styles.mockStatusHint,
                {
                  color:
                    contextMode === "video" || contextMode === "game" ? "#B8AEC5" : "#6B6275",
                },
              ]}
            >
              위치 ({profile.spotX}, {profile.spotY})
            </Text>
          </View>

          {/* Context-Specific Simulated App UI */}
          {contextMode === "chat" && (
            <View style={styles.mockChatBody}>
              <View style={styles.mockChatHeader}>
                <Text style={styles.mockChatTitle}>‹ 민수</Text>
              </View>
              <View style={styles.bubbleLeft}>
                <Text style={styles.bubbleLeftText}>내일 회의 몇 시야?</Text>
              </View>
              <View style={styles.bubbleLeft}>
                <Text style={styles.bubbleLeftText}>발표 자료도 같이 보내줘!</Text>
              </View>
              <View style={styles.bubbleRight}>
                <Text style={styles.bubbleRightText}>10시에 해요 👍</Text>
              </View>
            </View>
          )}

          {contextMode === "home" && (
            <View style={styles.mockHomeBody}>
              <Text style={styles.mockClock}>14:25</Text>
              <Text style={styles.mockDate}>홈 화면 복귀 · 틈새 순간 감지</Text>
              <View style={styles.mockAppGrid}>
                {["메신저", "메일", "일정", "지도", "메모", "사진"].map((a) => (
                  <View key={a} style={styles.mockAppIcon}>
                    <View style={styles.mockAppTile} />
                    <Text style={styles.mockAppLabel}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {contextMode === "video" && (
            <View style={styles.mockMediaBody}>
              <IconSymbol name="play.tv.fill" size={44} color="#C6B2E7" />
              <Text style={styles.mockMediaTitle}>전체 화면 영상 재생 중</Text>
              <Text style={styles.mockMediaSub}>
                방해 상황 보류가 켜져 있으면 일반/중요 알림은 영상이 끝난 뒤 틈새에 전달돼요.
              </Text>
              <View style={styles.mockProgressTrack}>
                <View style={styles.mockProgressFill} />
              </View>
            </View>
          )}

          {contextMode === "game" && (
            <View style={styles.mockMediaBody}>
              <IconSymbol name="gamecontroller.fill" size={44} color="#F5E08E" />
              <Text style={styles.mockMediaTitle}>게임 플레이 집중 모드</Text>
              <Text style={styles.mockMediaSub}>
                화면 터치를 방해하지 않도록 캐릭터 등장을 보류하고 인박스에 쌓아둬요.
              </Text>
            </View>
          )}

          {contextMode === "finance" && (
            <View style={styles.mockFinanceBody}>
              <View style={styles.mockBankCard}>
                <Text style={styles.mockBankEyebrow}>안전 금융·보안 앱</Text>
                <Text style={styles.mockBankTitle}>내 입출금 통장</Text>
                <Text style={styles.mockBankAmount}>••••••••원</Text>
                <Text style={styles.mockBankSub}>
                  금융·보안 앱 숨김 설정이 켜져 있으면 캐릭터 오버레이가 즉시 숨겨져요.
                </Text>
              </View>
            </View>
          )}

          {/* Decision Banner when Character is Held or Hidden */}
          {!showCharacter && (
            <View style={styles.heldOverlay}>
              <View style={[styles.heldCard, { backgroundColor: colors.surface }]}>
                <Text style={[styles.heldBadge, { color: colors.primary }]}>
                  {manualHidden
                    ? "사용자가 캐릭터를 숨겼어요"
                    : effectiveDecision.action === "hide_secure"
                      ? "🔒 금융·보안 앱 자동 숨김"
                      : effectiveDecision.action === "hold"
                        ? "⏸ 방해 최소화 · 보류 중"
                        : "📥 조용히 인박스 보관"}
                </Text>
                <Text style={[styles.heldReason, { color: colors.foreground }]}>
                  {manualHidden
                    ? "알림은 인박스에 남아 있어요. 아래 버튼으로 다시 부를 수 있어요."
                    : effectiveDecision.reason}
                </Text>
                {manualHidden && (
                  <Pressable
                    onPress={() => {
                      setManualHidden(false);
                      setPopTrigger((n) => n + 1);
                    }}
                    style={[styles.restoreCharBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={styles.restoreCharBtnText}>{profile.characterName} 다시 부르기</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Actual Draggable Floating Character Overlay */}
          <FloatingOverlayWidget
            stageWidth={stageSize.width}
            stageHeight={stageSize.height}
            parts={profile.parts}
            mood={effectiveDecision.mood}
            characterName={profile.characterName}
            speechText={speechText}
            visible={showCharacter}
            popTrigger={popTrigger}
            initialSpotX={profile.spotX}
            initialSpotY={profile.spotY}
            unreadItems={unreadItems}
            settings={settings}
            onSaveSpot={async (x, y) => {
              await saveProfile({ spotX: x, spotY: y });
              showToast(`캐릭터 위치를 (${x}, ${y})에 기억했어요`);
            }}
            onOpenItem={async (item) => {
              await updateReminder(item.id, { state: "read", contextMode });
              showToast(`'${item.title}' 알림을 열었어요`);
            }}
            onSnoozeItem={(item) => setSnoozeTarget(item)}
            onCompleteItem={async (item) => {
              await updateReminder(item.id, { state: "done", contextMode });
              showToast(`'${item.title}' 완료!`);
            }}
            onDismiss={() => setManualHidden(true)}
          />
        </View>

        {/* Live Decision Explanation Pill */}
        <View
          style={[
            styles.decisionBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.decisionTitle, { color: colors.primary }]}>
            전달 판단 엔진 결과 · {effectiveDecision.shouldShowCharacter ? "캐릭터 뾱 등장" : "등장 보류 / 숨김"}
          </Text>
          <Text style={[styles.decisionBody, { color: colors.foreground }]}>
            {effectiveDecision.reason}
          </Text>
        </View>

        {/* Scenario Trigger Buttons */}
        <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
          2. 알림 도착 · 틈새 순간 시뮬레이션
        </Text>
        <View style={styles.simGrid}>
          <Pressable
            onPress={() => simulateEvent("important")}
            style={({ pressed }) => [
              styles.simBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.simBtnTitle, { color: colors.primary }]}>중요 메시지 (B)</Text>
            <Text style={[styles.simBtnSub, { color: colors.muted }]}>
              일반 상황 등장 · 영상 중 보류
            </Text>
          </Pressable>

          <Pressable
            onPress={() => simulateEvent("urgent")}
            style={({ pressed }) => [
              styles.simBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.simBtnTitle, { color: colors.error }]}>긴급 전화 (A)</Text>
            <Text style={[styles.simBtnSub, { color: colors.muted }]}>
              방해금지·영상 중 예외 전달
            </Text>
          </Pressable>

          <Pressable
            onPress={() => simulateEvent("otp")}
            style={({ pressed }) => [
              styles.simBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.simBtnTitle, { color: colors.foreground }]}>은행 인증번호</Text>
            <Text style={[styles.simBtnSub, { color: colors.muted }]}>
              민감 내용 자동 마스킹 검증
            </Text>
          </Pressable>

          <Pressable
            onPress={() => simulateEvent("promo")}
            style={({ pressed }) => [
              styles.simBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.simBtnTitle, { color: colors.muted }]}>프로모션 (D)</Text>
            <Text style={[styles.simBtnSub, { color: colors.muted }]}>
              튀어나오지 않고 조용히 보관
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={handleGapMoment}
          style={({ pressed }) => [
            styles.gapFlushBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.86 : 1 },
          ]}
        >
          <IconSymbol name="sparkles" size={18} color="#FFFFFF" />
          <Text style={styles.gapFlushText}>틈새 순간 발생 (잠금 해제 · 홈 복귀)</Text>
        </Pressable>

        {/* Recent Engine Activity Logs */}
        <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
          최근 전달 판단 기록 (본문 미저장)
        </Text>
        <View
          style={[
            styles.logCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {logs.length === 0 ? (
            <Text style={[styles.logEmpty, { color: colors.muted }]}>
              아직 판단 기록이 없어요. 위 버튼으로 시뮬레이션을 실행해 보세요.
            </Text>
          ) : (
            logs.slice(0, 6).map((log, idx) => (
              <View
                key={log.id}
                style={[
                  styles.logRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                ]}
              >
                <View style={styles.logTop}>
                  <Text style={[styles.logType, { color: colors.primary }]}>
                    {log.eventType.toUpperCase()} · {log.contextMode}
                  </Text>
                  <Text style={[styles.logTime, { color: colors.muted }]}>
                    {formatRelativeTime(log.createdAt)}
                  </Text>
                </View>
                <Text style={[styles.logReason, { color: colors.foreground }]}>{log.reason}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <SnoozeModal
        visible={Boolean(snoozeTarget)}
        reminderTitle={snoozeTarget?.title}
        defaultBackoffMinutes={settings.backoffMinutes}
        onSelect={async (minutes) => {
          if (snoozeTarget) {
            await snoozeReminder(snoozeTarget.id, minutes, contextMode);
            setSnoozeTarget(null);
          }
        }}
        onClose={() => setSnoozeTarget(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 34,
  },
  header: {
    marginBottom: 12,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: "900",
    marginTop: 2,
  },
  pageSub: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  bannerCard: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 16,
  },
  bannerImage: {
    width: "100%",
    height: 118,
  },
  bannerOverlayText: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bannerCaption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 6,
  },
  modeRow: {
    gap: 8,
    paddingBottom: 12,
  },
  modeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  modeChipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  phoneStage: {
    height: 390,
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: "hidden",
    position: "relative",
    marginBottom: 12,
  },
  mockStatusBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mockStatusText: {
    fontSize: 12,
    fontWeight: "800",
  },
  mockStatusHint: {
    fontSize: 11,
    fontWeight: "600",
  },
  mockChatBody: {
    paddingHorizontal: 16,
    gap: 10,
  },
  mockChatHeader: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#DCDCE4",
  },
  mockChatTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#2B2433",
  },
  bubbleLeft: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleLeftText: {
    fontSize: 14,
    color: "#2B2433",
  },
  bubbleRight: {
    alignSelf: "flex-end",
    backgroundColor: "#FCE89D",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleRightText: {
    fontSize: 14,
    color: "#2B2433",
    fontWeight: "600",
  },
  mockHomeBody: {
    alignItems: "center",
    paddingTop: 14,
    paddingHorizontal: 20,
  },
  mockClock: {
    fontSize: 38,
    fontWeight: "900",
    color: "#2B2433",
  },
  mockDate: {
    fontSize: 13,
    color: "#5A5164",
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 20,
  },
  mockAppGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16,
  },
  mockAppIcon: {
    width: 58,
    alignItems: "center",
  },
  mockAppTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E4DDF3",
  },
  mockAppLabel: {
    fontSize: 11,
    color: "#5A5164",
    marginTop: 5,
    fontWeight: "600",
  },
  mockMediaBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 26,
    gap: 8,
  },
  mockMediaTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  mockMediaSub: {
    color: "#C4B9D4",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  mockProgressTrack: {
    width: "80%",
    height: 5,
    borderRadius: 3,
    backgroundColor: "#3A314C",
    marginTop: 12,
    overflow: "hidden",
  },
  mockProgressFill: {
    width: "42%",
    height: "100%",
    backgroundColor: "#9B7FF0",
  },
  mockFinanceBody: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  mockBankCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#D6E4F0",
  },
  mockBankEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: "#2968A8",
  },
  mockBankTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1B2A3A",
    marginTop: 4,
  },
  mockBankAmount: {
    fontSize: 24,
    fontWeight: "900",
    color: "#1B2A3A",
    marginVertical: 8,
  },
  mockBankSub: {
    fontSize: 12,
    lineHeight: 18,
    color: "#53677A",
  },
  heldOverlay: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
  },
  heldCard: {
    borderRadius: 18,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 5,
  },
  heldBadge: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },
  heldReason: {
    fontSize: 13,
    lineHeight: 18,
  },
  restoreCharBtn: {
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  restoreCharBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  decisionBox: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  decisionTitle: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },
  decisionBody: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },
  simGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10,
  },
  simBtn: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
  },
  simBtnTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  simBtnSub: {
    fontSize: 11,
    marginTop: 3,
    lineHeight: 16,
  },
  gapFlushBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 16,
    marginBottom: 20,
  },
  gapFlushText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  logCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  logEmpty: {
    fontSize: 13,
    paddingVertical: 14,
    textAlign: "center",
  },
  logRow: {
    paddingVertical: 10,
  },
  logTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  logType: {
    fontSize: 11,
    fontWeight: "800",
  },
  logTime: {
    fontSize: 11,
  },
  logReason: {
    fontSize: 13,
    lineHeight: 18,
  },
});
