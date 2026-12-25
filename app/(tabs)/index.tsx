import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { PpyokCharacter } from "@/components/bbok/PpyokCharacter";
import { ReminderCard } from "@/components/bbok/ReminderCard";
import { CreateReminderModal, type ReminderFormValues } from "@/components/bbok/CreateReminderModal";
import { SnoozeModal } from "@/components/bbok/SnoozeModal";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useBbok } from "@/lib/bbok-context";
import {
  GRADE_META,
  formatRelativeTime,
  getCharacterDialogue,
  getDisplayContent,
  getPokeReaction,
  isWithinDnd,
  type BbokReminderItem,
} from "@/shared/bbok-engine";

const EMPTY_ILLUSTRATION_URL =
  "/manus-storage/public/async-images/a8ywwp6XJVI5d2lecGP64C/image-2.webp";

export default function HomeScreen() {
  const colors = useColors();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const router = useRouter();
  const {
    ready,
    profile,
    settings,
    sortedReminders,
    stats,
    homeMood,
    createReminder,
    updateReminder,
    snoozeReminder,
    showToast,
  } = useBbok();

  const [popTrigger, setPopTrigger] = useState(0);
  const [pokeIndex, setPokeIndex] = useState(-1);
  const [createOpen, setCreateOpen] = useState(false);
  const [snoozeTarget, setSnoozeTarget] = useState<BbokReminderItem | null>(null);
  const [openDetailItem, setOpenDetailItem] = useState<BbokReminderItem | null>(null);
  const [triageOpen, setTriageOpen] = useState(false);
  const [triageIndex, setTriageIndex] = useState(0);

  const missedItems = useMemo(
    () => sortedReminders.filter((r) => r.state === "unread" || r.state === "waiting"),
    [sortedReminders],
  );

  const scheduledUpcoming = useMemo(
    () =>
      sortedReminders
        .filter((r) => r.state !== "done" && (r.scheduledFor || r.snoozedUntil))
        .slice(0, 3),
    [sortedReminders],
  );

  const categorySummary = useMemo(() => {
    if (missedItems.length === 0) return "새 알림이 오면 방해되지 않는 순간에 뾱 알려드릴게요";
    const map = new Map<string, number>();
    for (const item of missedItems) {
      map.set(item.appLabel, (map.get(item.appLabel) ?? 0) + 1);
    }
    const parts = Array.from(map.entries())
      .slice(0, 3)
      .map(([k, v]) => `${k} ${v}개`);
    return `${parts.join(", ")}가 기다리고 있어요.`;
  }, [missedItems]);

  const dndNow = isWithinDnd(settings, new Date());
  const statusPill = dndNow
    ? { label: "방해금지 수면 중", bg: isDark ? "#2F2644" : "#EDE7FB", color: colors.primary }
    : !settings.overlayEnabled
      ? { label: "캐릭터 일시 정지", bg: isDark ? "#332B3A" : "#EFEBF4", color: colors.muted }
      : settings.gapDeliveryEnabled
        ? { label: "틈새 전달 활성", bg: isDark ? "#1B362D" : "#E6F5EF", color: colors.success }
        : { label: "즉시 전달 활성", bg: isDark ? "#2F2644" : "#EDE7FB", color: colors.primary };

  const dialogue =
    pokeIndex >= 0
      ? getPokeReaction(profile.personality, profile.characterName, pokeIndex)
      : getCharacterDialogue(profile.personality, homeMood, profile.characterName, stats);

  const handlePoke = () => {
    setPopTrigger((n) => n + 1);
    setPokeIndex((n) => n + 1);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleCreateSubmit = async (values: ReminderFormValues) => {
    const res = await createReminder(values);
    if (res) {
      setPopTrigger((n) => n + 1);
      setPokeIndex(-1);
      showToast(res.decision.shouldShowCharacter ? "뾱! 새 알림을 등록했어요" : res.decision.reason);
    }
  };

  const handleOpenItem = async (item: BbokReminderItem) => {
    setOpenDetailItem(item);
    if (item.state === "unread") {
      await updateReminder(item.id, { state: "read" });
    }
  };

  const handleCompleteItem = async (item: BbokReminderItem) => {
    const nextState = item.state === "done" ? "unread" : "done";
    await updateReminder(item.id, { state: nextState });
    if (nextState === "done") {
      setPopTrigger((n) => n + 1);
      setPokeIndex(-1);
      showToast("알림을 완료 처리했어요!");
    } else {
      showToast("미확인 상태로 되돌렸어요");
    }
  };

  const currentTriageItem = missedItems[triageIndex] ?? missedItems[0] ?? null;

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Header */}
        <View style={styles.topHeader}>
          <View style={styles.brandRow}>
            <Text style={[styles.wordmark, { color: colors.primary }]}>뾱알림</Text>
            <View style={[styles.statusPill, { backgroundColor: statusPill.bg }]}>
              <View style={[styles.statusDot, { backgroundColor: statusPill.color }]} />
              <Text style={[styles.statusPillText, { color: statusPill.color }]}>
                {statusPill.label}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => setCreateOpen(true)}
            style={({ pressed }) => [
              styles.addIconBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityLabel="새 리마인더 추가"
          >
            <IconSymbol name="plus" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {!ready ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.muted }]}>
              뾱이가 알림함을 불러오고 있어요...
            </Text>
          </View>
        ) : (
          <>
            {/* Interactive Character Hero Stage */}
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={handlePoke}
                style={styles.mascotPress}
                accessibilityRole="button"
                accessibilityLabel={`${profile.characterName} 터치해서 반응 보기`}
              >
                <PpyokCharacter
                  parts={profile.parts}
                  size={146}
                  mood={homeMood}
                  badgeCount={stats.missedTotal}
                  animateFloat
                  popTrigger={popTrigger}
                />
              </Pressable>

              {/* Speech Bubble */}
              <View
                style={[
                  styles.speechBubble,
                  {
                    backgroundColor: isDark ? "#2C2340" : "#F4F0FD",
                    borderColor: colors.primary + "33",
                  },
                ]}
              >
                <Text style={[styles.speechText, { color: colors.foreground }]}>
                  “{dialogue}”
                </Text>
              </View>

              <Text style={[styles.heroHeadline, { color: colors.foreground }]}>
                {stats.missedTotal > 0
                  ? `놓친 알림이 ${stats.missedTotal}개 있어요`
                  : "놓친 알림이 없어요"}
              </Text>
              <Text style={[styles.heroSub, { color: colors.muted }]}>{categorySummary}</Text>

              {/* Single Clear Primary CTA */}
              {missedItems.length > 0 ? (
                <Pressable
                  onPress={() => {
                    setTriageIndex(0);
                    setTriageOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.primaryCta,
                    { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
                  ]}
                >
                  <Text style={styles.primaryCtaText}>하나씩 집중해서 보기</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => router.push("/(tabs)/overlay")}
                  style={({ pressed }) => [
                    styles.primaryCta,
                    { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
                  ]}
                >
                  <Text style={styles.primaryCtaText}>캐릭터 오버레이 체험해 보기</Text>
                </Pressable>
              )}
            </View>

            {/* Accurate Today & Missed Summary Strip */}
            <View style={styles.statsRow}>
              <View
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.statNum, { color: colors.primary }]}>{stats.unreadCount}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>미확인</Text>
              </View>
              <View
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.statNum, { color: colors.warning }]}>{stats.waitingCount}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>나중에 대기</Text>
              </View>
              <View
                style={[
                  styles.statCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.statNum, { color: colors.success }]}>
                  {stats.todayCompletedCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>오늘 완료</Text>
              </View>
            </View>

            {/* Upcoming Scheduled Reminders */}
            {scheduledUpcoming.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                    예정된 리마인더
                  </Text>
                  <Pressable onPress={() => setCreateOpen(true)}>
                    <Text style={[styles.sectionLink, { color: colors.primary }]}>+ 새 예약</Text>
                  </Pressable>
                </View>
                {scheduledUpcoming.map((item) => {
                  const target = item.snoozedUntil ?? item.scheduledFor!;
                  return (
                    <Pressable
                      key={`sched-${item.id}`}
                      onPress={() => handleOpenItem(item)}
                      style={({ pressed }) => [
                        styles.scheduleRow,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.schedIcon,
                          { backgroundColor: GRADE_META[item.grade].color + "1A" },
                        ]}
                      >
                        <IconSymbol
                          name="clock.fill"
                          size={18}
                          color={GRADE_META[item.grade].color}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.schedTitle, { color: colors.foreground }]}
                        >
                          {item.title}
                        </Text>
                        <Text style={[styles.schedSub, { color: colors.muted }]}>
                          {item.appLabel} · {formatRelativeTime(target)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleCompleteItem(item)}
                        style={[
                          styles.schedDoneBtn,
                          { backgroundColor: colors.primary + "1A" },
                        ]}
                      >
                        <Text style={[styles.schedDoneText, { color: colors.primary }]}>완료</Text>
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Recent Missed Notifications or All-Done Celebration */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                  최근 놓친 알림
                </Text>
                <Pressable onPress={() => router.push("/(tabs)/inbox")}>
                  <Text style={[styles.sectionLink, { color: colors.primary }]}>
                    전체 보기 ({sortedReminders.length}) →
                  </Text>
                </Pressable>
              </View>

              {missedItems.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Image
                    source={{ uri: EMPTY_ILLUSTRATION_URL }}
                    style={styles.emptyImage}
                    contentFit="cover"
                  />
                  <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                    모든 알림을 깔끔하게 챙겼어요!
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.muted }]}>
                    새로운 할 일을 예약하거나 체험 모드에서 뾱이 오버레이를 테스트해 보세요.
                  </Text>
                </View>
              ) : (
                missedItems.slice(0, 3).map((item) => (
                  <ReminderCard
                    key={item.id}
                    item={item}
                    settings={settings}
                    onOpen={handleOpenItem}
                    onSnooze={(it) => setSnoozeTarget(it)}
                    onComplete={handleCompleteItem}
                    compact
                  />
                ))
              )}
            </View>

            {/* Quick Shortcut to Character & Overlay Lab */}
            <View style={styles.shortcutRow}>
              <Pressable
                onPress={() => router.push("/(tabs)/overlay")}
                style={({ pressed }) => [
                  styles.shortcutCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <IconSymbol name="sparkles" size={22} color={colors.primary} />
                <Text style={[styles.shortcutTitle, { color: colors.foreground }]}>
                  오버레이 체험
                </Text>
                <Text style={[styles.shortcutSub, { color: colors.muted }]}>
                  상황별 뾱 등장 시뮬레이션
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/(tabs)/character")}
                style={({ pressed }) => [
                  styles.shortcutCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <IconSymbol name="face.smiling.fill" size={22} color={colors.primary} />
                <Text style={[styles.shortcutTitle, { color: colors.foreground }]}>
                  {profile.characterName} 꾸미기
                </Text>
                <Text style={[styles.shortcutSub, { color: colors.muted }]}>
                  파츠·색상·말투 변경
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.footnote, { color: colors.muted }]}>
              원래 앱의 알림은 지우지 않고 그대로 유지돼요 · 뾱알림은 보조 레이어입니다.
            </Text>
          </>
        )}
      </ScrollView>

      {/* Modals */}
      <CreateReminderModal
        visible={createOpen}
        onSubmit={handleCreateSubmit}
        onClose={() => setCreateOpen(false)}
      />

      <SnoozeModal
        visible={Boolean(snoozeTarget)}
        reminderTitle={snoozeTarget?.title}
        defaultBackoffMinutes={settings.backoffMinutes}
        onSelect={async (minutes) => {
          if (snoozeTarget) {
            await snoozeReminder(snoozeTarget.id, minutes);
            setSnoozeTarget(null);
          }
        }}
        onClose={() => setSnoozeTarget(null)}
      />

      {/* Detail Modal when tapping "열기" */}
      <Modal
        visible={Boolean(openDetailItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenDetailItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpenDetailItem(null)} />
          {openDetailItem && (
            <View
              style={[
                styles.detailBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.detailApp, { color: colors.primary }]}>
                {openDetailItem.appLabel} · {GRADE_META[openDetailItem.grade].label}
              </Text>
              <Text style={[styles.detailTitle, { color: colors.foreground }]}>
                {openDetailItem.title}
              </Text>
              <Text style={[styles.detailBody, { color: colors.foreground }]}>
                {openDetailItem.body || "추가 메모 내용이 없어요."}
              </Text>
              <Text style={[styles.detailMeta, { color: colors.muted }]}>
                도착: {formatRelativeTime(openDetailItem.createdAt)} · 원본 알림은 그대로 유지됩니다.
              </Text>
              <View style={styles.detailActions}>
                <Pressable
                  onPress={() => {
                    const target = openDetailItem;
                    setOpenDetailItem(null);
                    setSnoozeTarget(target);
                  }}
                  style={[
                    styles.detailBtn,
                    { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 },
                  ]}
                >
                  <Text style={[styles.detailBtnText, { color: colors.foreground }]}>나중에</Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    const target = openDetailItem;
                    setOpenDetailItem(null);
                    await handleCompleteItem(target);
                  }}
                  style={[styles.detailBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.detailBtnText, { color: "#FFFFFF" }]}>확인 완료</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* One-by-One Focus Triage Modal */}
      <Modal
        visible={triageOpen && Boolean(currentTriageItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setTriageOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setTriageOpen(false)} />
          {currentTriageItem && (() => {
            const disp = getDisplayContent(currentTriageItem, settings, false);
            return (
              <View
                style={[
                  styles.triageBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.triageHeader}>
                  <Text style={[styles.triageCount, { color: colors.primary }]}>
                    하나씩 보기 · {Math.min(triageIndex + 1, missedItems.length)} / {missedItems.length}
                  </Text>
                  <Pressable onPress={() => setTriageOpen(false)}>
                    <IconSymbol name="xmark" size={20} color={colors.muted} />
                  </Pressable>
                </View>

                <View style={styles.triageMascot}>
                  <PpyokCharacter
                    parts={profile.parts}
                    size={92}
                    mood={currentTriageItem.grade === "A" ? "urgent" : "pop"}
                    showPopLines
                  />
                </View>

                <Text style={[styles.detailApp, { color: GRADE_META[currentTriageItem.grade].color }]}>
                  {currentTriageItem.appLabel} · {GRADE_META[currentTriageItem.grade].label}
                </Text>
                <Text style={[styles.detailTitle, { color: colors.foreground }]}>{disp.title}</Text>
                <Text style={[styles.detailBody, { color: colors.muted }]}>{disp.body}</Text>

                <View style={styles.detailActions}>
                  <Pressable
                    onPress={async () => {
                      await snoozeReminder(currentTriageItem.id, settings.backoffMinutes);
                      if (missedItems.length <= 1) setTriageOpen(false);
                    }}
                    style={[
                      styles.detailBtn,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Text style={[styles.detailBtnText, { color: colors.foreground }]}>
                      {settings.backoffMinutes}분 뒤
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      await handleCompleteItem(currentTriageItem);
                      if (missedItems.length <= 1) setTriageOpen(false);
                    }}
                    style={[styles.detailBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.detailBtnText, { color: "#FFFFFF" }]}>완료하고 다음</Text>
                  </Pressable>
                </View>
              </View>
            );
          })()}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 32,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmark: {
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  addIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingBox: {
    paddingVertical: 80,
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: "600",
  },
  heroCard: {
    borderRadius: 28,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    marginBottom: 14,
  },
  mascotPress: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  speechBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    width: "100%",
  },
  speechText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    fontWeight: "600",
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  heroSub: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
  },
  primaryCta: {
    width: "100%",
    minHeight: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryCtaText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    borderWidth: 1,
  },
  statNum: {
    fontSize: 22,
    fontWeight: "900",
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: "700",
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  schedIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  schedTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  schedSub: {
    fontSize: 12,
    marginTop: 2,
  },
  schedDoneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  schedDoneText: {
    fontSize: 12,
    fontWeight: "800",
  },
  emptyCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyImage: {
    width: "100%",
    height: 168,
    borderRadius: 16,
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 6,
  },
  shortcutRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
  },
  shortcutCard: {
    flex: 1,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    gap: 5,
  },
  shortcutTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: 4,
  },
  shortcutSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  footnote: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 19, 29, 0.52)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  detailBox: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
  },
  detailApp: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 6,
  },
  detailTitle: {
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 26,
    marginBottom: 10,
  },
  detailBody: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 14,
  },
  detailMeta: {
    fontSize: 12,
    marginBottom: 18,
  },
  detailActions: {
    flexDirection: "row",
    gap: 10,
  },
  detailBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  detailBtnText: {
    fontSize: 15,
    fontWeight: "700",
  },
  triageBox: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 28,
    padding: 22,
    borderWidth: 1,
  },
  triageHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  triageCount: {
    fontSize: 14,
    fontWeight: "800",
  },
  triageMascot: {
    alignItems: "center",
    marginVertical: 8,
  },
});
