import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { ScreenContainer } from "@/components/screen-container";
import { ReminderCard } from "@/components/bbok/ReminderCard";
import { CreateReminderModal, type ReminderFormValues } from "@/components/bbok/CreateReminderModal";
import { SnoozeModal } from "@/components/bbok/SnoozeModal";
import { ConfirmModal } from "@/components/bbok/ConfirmModal";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useBbok } from "@/lib/bbok-context";
import {
  GRADE_META,
  formatRelativeTime,
  type BbokReminderItem,
  type PriorityGrade,
} from "@/shared/bbok-engine";

type StateFilter = "all" | "unread" | "waiting" | "done";
type GradeFilter = "ALL" | PriorityGrade;

const EMPTY_ILLUSTRATION_URL =
  "/manus-storage/public/async-images/a8ywwp6XJVI5d2lecGP64C/image-2.webp";

export default function InboxScreen() {
  const colors = useColors();
  const {
    sortedReminders,
    settings,
    createReminder,
    updateReminder,
    snoozeReminder,
    deleteReminder,
    blockApp,
    toggleSecureApp,
    showToast,
  } = useBbok();

  const [stateFilter, setStateFilter] = useState<StateFilter>("all");
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>("ALL");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BbokReminderItem | null>(null);
  const [snoozeTarget, setSnoozeTarget] = useState<BbokReminderItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BbokReminderItem | null>(null);
  const [detailItem, setDetailItem] = useState<BbokReminderItem | null>(null);

  const counts = useMemo(() => {
    let unread = 0;
    let waiting = 0;
    let done = 0;
    for (const r of sortedReminders) {
      if (r.state === "unread") unread += 1;
      else if (r.state === "waiting") waiting += 1;
      else if (r.state === "done") done += 1;
    }
    return { all: sortedReminders.length, unread, waiting, done };
  }, [sortedReminders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedReminders.filter((item) => {
      if (stateFilter !== "all" && item.state !== stateFilter) return false;
      if (gradeFilter !== "ALL" && item.grade !== gradeFilter) return false;
      if (q) {
        const hay = `${item.appLabel} ${item.title} ${item.body}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedReminders, stateFilter, gradeFilter, query]);

  const handleSubmitForm = async (values: ReminderFormValues) => {
    if (editingItem) {
      await updateReminder(editingItem.id, values);
      setEditingItem(null);
      showToast("리마인더를 수정했어요");
    } else {
      const res = await createReminder(values);
      if (res) {
        showToast(res.decision.shouldShowCharacter ? "새 리마인더를 등록했어요" : res.decision.reason);
      }
    }
  };

  const handleOpen = async (item: BbokReminderItem) => {
    setDetailItem(item);
    if (item.state === "unread") {
      await updateReminder(item.id, { state: "read" });
    }
  };

  const handleComplete = async (item: BbokReminderItem) => {
    const nextState = item.state === "done" ? "unread" : "done";
    await updateReminder(item.id, { state: nextState });
    showToast(nextState === "done" ? "알림을 완료했어요" : "미확인으로 되돌렸어요");
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>UNIFIED INBOX</Text>
            <Text style={[styles.pageTitle, { color: colors.foreground }]}>놓친 알림 인박스</Text>
          </View>
          <Pressable
            onPress={() => {
              setEditingItem(null);
              setCreateOpen(true);
            }}
            style={({ pressed }) => [
              styles.addPill,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <IconSymbol name="plus" size={16} color="#FFFFFF" />
            <Text style={styles.addPillText}>추가</Text>
          </Pressable>
        </View>

        {/* Search */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <IconSymbol name="magnifyingglass" size={18} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="앱 이름, 보낸 사람, 내용 검색"
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.foreground }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} accessibilityLabel="검색어 지우기">
              <IconSymbol name="xmark" size={16} color={colors.muted} />
            </Pressable>
          )}
        </View>

        {/* Privacy Protection Notice when active */}
        {(settings.hidePreview || settings.maskSensitive) && (
          <View
            style={[
              styles.privacyBar,
              { backgroundColor: colors.primary + "14", borderColor: colors.primary + "33" },
            ]}
          >
            <IconSymbol name="lock.shield.fill" size={15} color={colors.primary} />
            <Text style={[styles.privacyText, { color: colors.primary }]}>
              {settings.hidePreview
                ? "알림 미리보기 숨김 활성 · 모든 본문을 가려두고 있어요"
                : "인증번호·금융 알림 자동 가리기 활성"}
            </Text>
          </View>
        )}

        {/* State Filter Tabs */}
        <View style={styles.tabRow}>
          {(
            [
              { key: "all", label: `전체 ${counts.all}` },
              { key: "unread", label: `미확인 ${counts.unread}` },
              { key: "waiting", label: `나중에 ${counts.waiting}` },
              { key: "done", label: `완료 ${counts.done}` },
            ] as const
          ).map((t) => {
            const active = stateFilter === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setStateFilter(t.key)}
                style={[
                  styles.stateTab,
                  {
                    backgroundColor: active ? colors.foreground : colors.surface,
                    borderColor: active ? colors.foreground : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.stateTabText,
                    { color: active ? colors.surface : colors.muted },
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Grade Filter Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.gradeFilterRow}
        >
          {(["ALL", "A", "B", "C", "D"] as const).map((g) => {
            const active = gradeFilter === g;
            const label = g === "ALL" ? "모든 등급" : GRADE_META[g].label;
            const tint = g === "ALL" ? colors.primary : GRADE_META[g].color;
            return (
              <Pressable
                key={g}
                onPress={() => setGradeFilter(g)}
                style={[
                  styles.gradeChip,
                  {
                    backgroundColor: active ? tint : colors.surface,
                    borderColor: active ? tint : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.gradeChipText,
                    { color: active ? "#FFFFFF" : colors.foreground },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* List */}
        {filtered.length === 0 ? (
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
              표시할 알림이 없어요
            </Text>
            <Text style={[styles.emptySub, { color: colors.muted }]}>
              필터를 바꾸거나 새 리마인더를 등록해 뾱이에게 맡겨보세요.
            </Text>
            <Pressable
              onPress={() => {
                setEditingItem(null);
                setCreateOpen(true);
              }}
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.emptyBtnText}>+ 새 리마인더 등록</Text>
            </Pressable>
          </View>
        ) : (
          filtered.map((item) => (
            <ReminderCard
              key={item.id}
              item={item}
              settings={settings}
              onOpen={handleOpen}
              onSnooze={(it) => setSnoozeTarget(it)}
              onComplete={handleComplete}
              onEdit={(it) => {
                setEditingItem(it);
                setCreateOpen(true);
              }}
              onDelete={(it) => setDeleteTarget(it)}
              onBlockApp={blockApp}
              onToggleSecureApp={toggleSecureApp}
            />
          ))
        )}

        <Text style={[styles.footnote, { color: colors.muted }]}>
          캐릭터가 사라져도 모든 알림은 인박스에 안전하게 보관돼요.
        </Text>
      </ScrollView>

      <CreateReminderModal
        visible={createOpen}
        editingItem={editingItem}
        onSubmit={handleSubmitForm}
        onClose={() => {
          setCreateOpen(false);
          setEditingItem(null);
        }}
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

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="이 알림을 삭제할까요?"
        message={`'${deleteTarget?.title ?? ""}' 항목을 뾱알림 인박스에서 지웁니다. 원래 앱의 알림은 그대로 남아요.`}
        confirmLabel="삭제"
        destructive
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteReminder(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Open Detail Modal */}
      <Modal
        visible={Boolean(detailItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailItem(null)} />
          {detailItem && (
            <View
              style={[
                styles.detailBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.detailApp, { color: colors.primary }]}>
                {detailItem.appLabel} · {GRADE_META[detailItem.grade].label}
              </Text>
              <Text style={[styles.detailTitle, { color: colors.foreground }]}>
                {detailItem.title}
              </Text>
              <Text style={[styles.detailBody, { color: colors.foreground }]}>
                {detailItem.body || "등록된 본문 메모가 없습니다."}
              </Text>
              <Text style={[styles.detailMeta, { color: colors.muted }]}>
                수신: {formatRelativeTime(detailItem.createdAt)} · 알림 반복 {detailItem.remindCount}회
              </Text>
              <View style={styles.detailActions}>
                <Pressable
                  onPress={() => {
                    const target = detailItem;
                    setDetailItem(null);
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
                    const target = detailItem;
                    setDetailItem(null);
                    await handleComplete(target);
                  }}
                  style={[styles.detailBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.detailBtnText, { color: "#FFFFFF" }]}>
                    {detailItem.state === "done" ? "미확인으로" : "완료"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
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
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  addPillText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 13,
    minHeight: 46,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  privacyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  privacyText: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  tabRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  stateTab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  stateTabText: {
    fontSize: 12,
    fontWeight: "700",
  },
  gradeFilterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  gradeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  gradeChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    alignItems: "center",
    marginTop: 8,
  },
  emptyImage: {
    width: "100%",
    height: 160,
    borderRadius: 16,
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  emptyBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  emptyBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  footnote: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 12,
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
    marginBottom: 10,
  },
  detailBody: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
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
});
