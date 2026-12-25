import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBbok } from "@/lib/bbok-context";
import { useColors } from "@/hooks/use-colors";
import { PpyokCharacter } from "@/components/bbok/PpyokCharacter";
import { getDisplayContent } from "@/shared/bbok-engine";

export function GlobalToastAndPopup() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    toastMessage,
    duePopupReminder,
    dismissDuePopup,
    profile,
    settings,
    updateReminder,
    snoozeReminder,
  } = useBbok();

  const disp = duePopupReminder
    ? getDisplayContent(duePopupReminder, settings, false)
    : null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Live Due Reminder Pop-up Banner */}
      {duePopupReminder && disp && (
        <View
          style={[
            styles.popupCard,
            {
              top: Math.max(insets.top + 8, 18),
              backgroundColor: colors.surface,
              borderColor: colors.primary,
            },
          ]}
        >
          <View style={styles.popupRow}>
            <PpyokCharacter
              parts={profile.parts}
              size={58}
              mood={duePopupReminder.grade === "A" ? "urgent" : "pop"}
              showPopLines
              animateFloat={false}
              popTrigger={duePopupReminder.id}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.popupEyebrow, { color: colors.primary }]}>
                뾱! {profile.characterName}가 챙겨온 {duePopupReminder.appLabel}
              </Text>
              <Text numberOfLines={1} style={[styles.popupTitle, { color: colors.foreground }]}>
                {disp.title}
              </Text>
              <Text numberOfLines={2} style={[styles.popupBody, { color: colors.muted }]}>
                {disp.body}
              </Text>
            </View>
          </View>
          <View style={styles.popupActions}>
            <Pressable
              onPress={() => {
                updateReminder(duePopupReminder.id, { state: "done" });
                dismissDuePopup();
              }}
              style={[styles.popupBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.popupBtnText, { color: "#FFFFFF" }]}>완료</Text>
            </Pressable>
            <Pressable
              onPress={() => snoozeReminder(duePopupReminder.id, settings.backoffMinutes)}
              style={[
                styles.popupBtn,
                { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.popupBtnText, { color: colors.foreground }]}>
                {settings.backoffMinutes}분 뒤
              </Text>
            </Pressable>
            <Pressable
              onPress={dismissDuePopup}
              style={[styles.popupBtn, { backgroundColor: colors.background }]}
            >
              <Text style={[styles.popupBtnText, { color: colors.muted }]}>닫기</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Bottom Toast */}
      {Boolean(toastMessage) && (
        <View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            { bottom: Math.max(insets.bottom + 76, 86) },
          ]}
        >
          <View style={[styles.toastPill, { backgroundColor: "#2B2433" }]}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  popupCard: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 24,
    padding: 14,
    borderWidth: 2,
    shadowColor: "#17131D",
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  popupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  popupEyebrow: {
    fontSize: 12,
    fontWeight: "800",
  },
  popupTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  popupBody: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  popupActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  popupBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  popupBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  toastWrap: {
    position: "absolute",
    left: 20,
    right: 20,
    alignItems: "center",
  },
  toastPill: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  toastText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
});
