import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

interface SnoozeModalProps {
  visible: boolean;
  reminderTitle?: string;
  defaultBackoffMinutes?: number;
  onSelect: (minutes: number) => void;
  onClose: () => void;
}

export function SnoozeModal({
  visible,
  reminderTitle,
  defaultBackoffMinutes = 15,
  onSelect,
  onClose,
}: SnoozeModalProps) {
  const colors = useColors();

  const options = [
    { label: "10분 뒤 틈새에", sub: "잠깐 집중만 마치고 볼게요", minutes: 10 },
    {
      label: `설정된 백오프 (${defaultBackoffMinutes}분 뒤)`,
      sub: "내 타이밍 규칙대로 부드럽게 재알림",
      minutes: defaultBackoffMinutes,
    },
    { label: "30분 뒤", sub: "회의·이동이 끝난 뒤 확인", minutes: 30 },
    { label: "1시간 뒤", sub: "여유로울 때 다시 뾱", minutes: 60 },
    { label: "3시간 뒤", sub: "오늘 안에 놓치지 않게 챙기기", minutes: 180 },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.foreground }]}>언제 다시 알려드릴까요?</Text>
              {Boolean(reminderTitle) && (
                <Text numberOfLines={1} style={[styles.subTitle, { color: colors.muted }]}>
                  {reminderTitle}
                </Text>
              )}
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.6 : 1 }]}
              accessibilityLabel="닫기"
            >
              <IconSymbol name="xmark" size={20} color={colors.muted} />
            </Pressable>
          </View>

          <View style={styles.list}>
            {options.map((opt) => (
              <Pressable
                key={opt.label}
                onPress={() => onSelect(opt.minutes)}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: colors.primary + "1A" }]}>
                  <IconSymbol name="clock.fill" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optLabel, { color: colors.foreground }]}>{opt.label}</Text>
                  <Text style={[styles.optSub, { color: colors.muted }]}>{opt.sub}</Text>
                </View>
                <IconSymbol name="chevron.right" size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 19, 29, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  subTitle: {
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    gap: 10,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    minHeight: 58,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  optSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
