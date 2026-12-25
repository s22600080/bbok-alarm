import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { IconSymbol } from "@/components/ui/icon-symbol";
import {
  GRADE_META,
  REPEAT_LABELS,
  STATE_LABELS,
  formatRelativeTime,
  getDisplayContent,
  type BbokReminderItem,
  type BbokSettingsData,
} from "@/shared/bbok-engine";

interface ReminderCardProps {
  item: BbokReminderItem;
  settings: BbokSettingsData;
  onOpen: (item: BbokReminderItem) => void;
  onSnooze: (item: BbokReminderItem) => void;
  onComplete: (item: BbokReminderItem) => void;
  onEdit?: (item: BbokReminderItem) => void;
  onDelete?: (item: BbokReminderItem) => void;
  onBlockApp?: (appLabel: string) => void;
  onToggleSecureApp?: (appLabel: string) => void;
  compact?: boolean;
}

export function ReminderCard({
  item,
  settings,
  onOpen,
  onSnooze,
  onComplete,
  onEdit,
  onDelete,
  onBlockApp,
  onToggleSecureApp,
  compact = false,
}: ReminderCardProps) {
  const colors = useColors();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const [revealed, setRevealed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const gradeMeta = GRADE_META[item.grade];
  const display = getDisplayContent(item, settings, revealed);
  const isDone = item.state === "done";
  const isUnread = item.state === "unread";
  const scheduleIso = item.snoozedUntil ?? item.scheduledFor;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isUnread ? colors.primary + "44" : colors.border,
          opacity: isDone ? 0.72 : 1,
        },
      ]}
    >
      {/* Top Meta Row */}
      <View style={styles.metaRow}>
        <View style={styles.metaLeft}>
          <View
            style={[
              styles.gradePill,
              { backgroundColor: isDark ? gradeMeta.darkBg : gradeMeta.bg },
            ]}
          >
            <View style={[styles.gradeDot, { backgroundColor: gradeMeta.color }]} />
            <Text style={[styles.gradeText, { color: isDark ? "#F1ECF7" : gradeMeta.color }]}>
              {gradeMeta.shortLabel}
            </Text>
          </View>
          <Text numberOfLines={1} style={[styles.appLabel, { color: colors.muted }]}>
            {item.appLabel}
            {item.duplicateCount > 1 ? ` · ${item.duplicateCount}건` : ""}
          </Text>
        </View>
        <View style={styles.metaRight}>
          <Text style={[styles.timeText, { color: colors.muted }]}>
            {formatRelativeTime(item.createdAt)}
          </Text>
          <Text
            style={[
              styles.stateText,
              {
                color: isUnread
                  ? colors.primary
                  : isDone
                    ? colors.success
                    : colors.muted,
                fontWeight: isUnread || isDone ? "700" : "500",
              },
            ]}
          >
            · {STATE_LABELS[item.state]}
          </Text>
        </View>
      </View>

      {/* Title & Body */}
      <Text style={[styles.title, { color: colors.foreground }]}>{display.title}</Text>
      {Boolean(display.body) && (
        <Text
          numberOfLines={compact ? 2 : 3}
          style={[
            styles.body,
            {
              color: display.masked ? colors.primary : colors.muted,
              fontStyle: display.masked ? "italic" : "normal",
            },
          ]}
        >
          {display.body}
        </Text>
      )}

      {/* Mask / Schedule Badges */}
      {(display.masked || revealed || scheduleIso || item.repeatRule !== "none") && (
        <View style={styles.tagRow}>
          {(display.masked || revealed) && (
            <Pressable
              onPress={() => setRevealed((v) => !v)}
              style={[
                styles.smallTag,
                {
                  backgroundColor: colors.primary + "16",
                  borderColor: colors.primary + "33",
                },
              ]}
            >
              <IconSymbol
                name={revealed ? "eye.slash.fill" : "lock.shield.fill"}
                size={12}
                color={colors.primary}
              />
              <Text style={[styles.smallTagText, { color: colors.primary }]}>
                {revealed ? "다시 가리기" : `${display.maskReason ?? "보호 중"} · 잠시 보기`}
              </Text>
            </Pressable>
          )}
          {Boolean(scheduleIso) && !isDone && (
            <View
              style={[
                styles.smallTag,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <IconSymbol name="clock.fill" size={12} color={colors.muted} />
              <Text style={[styles.smallTagText, { color: colors.muted }]}>
                {formatRelativeTime(scheduleIso!)}
              </Text>
            </View>
          )}
          {item.repeatRule !== "none" && (
            <View
              style={[
                styles.smallTag,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.smallTagText, { color: colors.muted }]}>
                {REPEAT_LABELS[item.repeatRule]}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 375px-Safe Action Row (every button >= 44-48px height, flex-distributed, never clipped) */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={() => onOpen(item)}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: isDark ? "#33284F" : "#EDE7FB",
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.actionText,
              { color: isDark ? "#D7C9FF" : "#4B33A8", fontWeight: "700" },
            ]}
          >
            열기
          </Text>
        </Pressable>

        {!isDone && (
          <Pressable
            onPress={() => onSnooze(item)}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderWidth: 1,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.actionText, { color: colors.foreground }]}>나중에</Text>
          </Pressable>
        )}

        <Pressable
          onPress={() => onComplete(item)}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: isDone ? colors.background : colors.primary,
              borderColor: isDone ? colors.border : colors.primary,
              borderWidth: isDone ? 1 : 0,
              opacity: pressed ? 0.82 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.actionText,
              { color: isDone ? colors.foreground : "#FFFFFF", fontWeight: "700" },
            ]}
          >
            {isDone ? "되돌리기" : "완료"}
          </Text>
        </Pressable>

        {(onEdit || onDelete || onBlockApp || onToggleSecureApp) && (
          <Pressable
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [
              styles.moreBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
            accessibilityLabel="더 보기"
          >
            <IconSymbol name="ellipsis" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {/* Overflow Action Sheet */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.menuBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)} />
          <View
            style={[
              styles.menuBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.menuTitle, { color: colors.foreground }]}>{item.appLabel}</Text>
            {onEdit && (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onEdit(item);
                }}
                style={styles.menuItem}
              >
                <Text style={[styles.menuItemText, { color: colors.foreground }]}>내용·예약 수정하기</Text>
              </Pressable>
            )}
            {onToggleSecureApp && (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onToggleSecureApp(item.appLabel);
                }}
                style={styles.menuItem}
              >
                <Text style={[styles.menuItemText, { color: colors.foreground }]}>
                  {settings.secureApps.includes(item.appLabel)
                    ? "금융·보안 앱 지정 해제"
                    : "금융·보안 앱으로 지정 (내용 자동 보호)"}
                </Text>
              </Pressable>
            )}
            {onBlockApp && (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onBlockApp(item.appLabel);
                }}
                style={styles.menuItem}
              >
                <Text style={[styles.menuItemText, { color: colors.warning }]}>
                  이 앱 알림 캐릭터 차단하기
                </Text>
              </Pressable>
            )}
            {onDelete && (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onDelete(item);
                }}
                style={styles.menuItem}
              >
                <Text style={[styles.menuItemText, { color: colors.error }]}>알림 삭제하기</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => setMenuOpen(false)}
              style={[styles.menuCancel, { backgroundColor: colors.background }]}
            >
              <Text style={[styles.menuItemText, { color: colors.muted, textAlign: "center" }]}>
                취소
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  metaLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  metaRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  },
  gradePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
  },
  gradeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gradeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  appLabel: {
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "500",
  },
  stateText: {
    fontSize: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  smallTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  smallTagText: {
    fontSize: 11,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  moreBtn: {
    width: 44,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 19, 29, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  menuBox: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    gap: 4,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
    paddingHorizontal: 6,
  },
  menuItem: {
    paddingVertical: 13,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: "600",
  },
  menuCancel: {
    marginTop: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
});
