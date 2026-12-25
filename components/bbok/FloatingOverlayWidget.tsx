import React, { useEffect, useRef, useState } from "react";
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { PpyokCharacter } from "@/components/bbok/PpyokCharacter";
import { useColors } from "@/hooks/use-colors";
import {
  formatRelativeTime,
  getDisplayContent,
  type BbokReminderItem,
  type BbokSettingsData,
} from "@/shared/bbok-engine";
import type { CharacterMood, CharacterParts } from "@/shared/bbok-parts";

interface FloatingOverlayWidgetProps {
  stageWidth: number;
  stageHeight: number;
  parts: CharacterParts;
  mood: CharacterMood;
  characterName: string;
  speechText: string;
  visible: boolean;
  popTrigger: number;
  initialSpotX: number;
  initialSpotY: number;
  unreadItems: BbokReminderItem[];
  settings: BbokSettingsData;
  onSaveSpot: (x: number, y: number) => void;
  onOpenItem: (item: BbokReminderItem) => void;
  onSnoozeItem: (item: BbokReminderItem) => void;
  onCompleteItem: (item: BbokReminderItem) => void;
  onDismiss: () => void;
}

const CHAR_SIZE = 78;

export function FloatingOverlayWidget({
  stageWidth,
  stageHeight,
  parts,
  mood,
  characterName,
  speechText,
  visible,
  popTrigger,
  initialSpotX,
  initialSpotY,
  unreadItems,
  settings,
  onSaveSpot,
  onOpenItem,
  onSnoozeItem,
  onCompleteItem,
  onDismiss,
}: FloatingOverlayWidgetProps) {
  const colors = useColors();
  const [panelOpen, setPanelOpen] = useState(false);

  // Position measured from bottom-right (just like Android Overlay.kt!)
  const maxRight = Math.max(12, stageWidth - CHAR_SIZE - 12);
  const maxBottom = Math.max(12, stageHeight - CHAR_SIZE - 12);

  const [pos, setPos] = useState({
    right: Math.min(maxRight, Math.max(12, initialSpotX)),
    bottom: Math.min(maxBottom, Math.max(16, Math.min(initialSpotY, maxBottom))),
  });

  const posRef = useRef(pos);
  posRef.current = pos;
  const startRef = useRef(pos);
  const draggedRef = useRef(false);

  useEffect(() => {
    if (stageWidth <= 0 || stageHeight <= 0) return;
    setPos((prev) => ({
      right: Math.min(Math.max(12, stageWidth - CHAR_SIZE - 12), Math.max(12, prev.right)),
      bottom: Math.min(Math.max(16, stageHeight - CHAR_SIZE - 12), Math.max(16, prev.bottom)),
    }));
  }, [stageWidth, stageHeight]);

  useEffect(() => {
    if (!visible) setPanelOpen(false);
  }, [visible]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderGrant: () => {
        startRef.current = posRef.current;
        draggedRef.current = false;
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6) {
          draggedRef.current = true;
          setPanelOpen(false);
        }
        const nextRight = Math.min(
          Math.max(12, stageWidth - CHAR_SIZE - 12),
          Math.max(12, startRef.current.right - g.dx),
        );
        const nextBottom = Math.min(
          Math.max(16, stageHeight - CHAR_SIZE - 12),
          Math.max(16, startRef.current.bottom - g.dy),
        );
        setPos({ right: nextRight, bottom: nextBottom });
      },
      onPanResponderRelease: () => {
        if (draggedRef.current) {
          onSaveSpot(Math.round(posRef.current.right), Math.round(posRef.current.bottom));
        } else {
          setPanelOpen((v) => !v);
        }
      },
    }),
  ).current;

  if (!visible) return null;

  const unreadCount = unreadItems.length;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Expandable Notification Sheet matching overlay.webp */}
      {panelOpen && (
        <View
          style={[
            styles.panel,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              bottom: Math.min(stageHeight - 280, Math.max(96, pos.bottom + CHAR_SIZE + 8)),
            },
          ]}
        >
          <View style={styles.panelHeader}>
            <Text style={[styles.panelTitle, { color: colors.foreground }]}>
              받은 알림 {unreadCount}개
            </Text>
            <Pressable
              onPress={() => setPanelOpen(false)}
              style={({ pressed }) => [styles.panelClose, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[styles.panelCloseText, { color: colors.primary }]}>닫기</Text>
            </Pressable>
          </View>

          {unreadItems.length === 0 ? (
            <Text style={[styles.emptyPanelText, { color: colors.muted }]}>
              놓친 알림이 모두 정리되었어요!
            </Text>
          ) : (
            <ScrollView style={styles.panelScroll} showsVerticalScrollIndicator={false}>
              {unreadItems.slice(0, 4).map((item) => {
                const disp = getDisplayContent(item, settings, false);
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.panelItem,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.panelMeta, { color: colors.muted }]}>
                      {item.appLabel} · {formatRelativeTime(item.createdAt)}
                    </Text>
                    <Text numberOfLines={1} style={[styles.panelItemTitle, { color: colors.foreground }]}>
                      {disp.title}
                    </Text>
                    <Text numberOfLines={2} style={[styles.panelItemBody, { color: colors.muted }]}>
                      {disp.body}
                    </Text>
                    <View style={styles.panelActions}>
                      <Pressable
                        onPress={() => {
                          onOpenItem(item);
                          setPanelOpen(false);
                        }}
                        style={({ pressed }) => [
                          styles.panelBtn,
                          { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
                        ]}
                      >
                        <Text style={[styles.panelBtnText, { color: "#FFFFFF" }]}>열기</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => onSnoozeItem(item)}
                        style={({ pressed }) => [
                          styles.panelBtn,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderWidth: 1,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.panelBtnText, { color: colors.foreground }]}>나중에</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => onCompleteItem(item)}
                        style={({ pressed }) => [
                          styles.panelBtn,
                          {
                            backgroundColor: colors.primary + "1C",
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <Text style={[styles.panelBtnText, { color: colors.primary }]}>완료</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.panelFooterRow}>
            <Text style={[styles.panelFooter, { color: colors.muted }]}>
              원래 앱의 알림은 그대로 남아 있어요
            </Text>
            <Pressable onPress={onDismiss}>
              <Text style={[styles.hideLink, { color: colors.muted }]}>캐릭터 숨기기</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Speech Bubble when panel is closed */}
      {!panelOpen && Boolean(speechText) && (
        <View
          pointerEvents="none"
          style={[
            styles.bubble,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary + "44",
              right: Math.max(12, Math.min(stageWidth - 230, pos.right)),
              bottom: pos.bottom + CHAR_SIZE + 8,
            },
          ]}
        >
          <Text style={[styles.bubbleName, { color: colors.primary }]}>{characterName}</Text>
          <Text numberOfLines={2} style={[styles.bubbleText, { color: colors.foreground }]}>
            {speechText}
          </Text>
        </View>
      )}

      {/* Draggable Floating Character */}
      <View
        {...panResponder.panHandlers}
        style={[
          styles.charWrap,
          {
            right: pos.right,
            bottom: pos.bottom,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${characterName} 오버레이, 새 알림 ${unreadCount}개. 끌어서 옮기거나 눌러서 알림 열기`}
      >
        <PpyokCharacter
          parts={parts}
          size={CHAR_SIZE}
          mood={mood}
          badgeCount={unreadCount}
          showPopLines
          animateFloat
          popTrigger={popTrigger}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  charWrap: {
    position: "absolute",
    width: CHAR_SIZE,
    height: CHAR_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    position: "absolute",
    maxWidth: 220,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1.2,
    shadowColor: "#2B2433",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  bubbleName: {
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 2,
  },
  bubbleText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  panel: {
    position: "absolute",
    left: 14,
    right: 14,
    maxHeight: 290,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    shadowColor: "#17131D",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  panelTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  panelClose: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  panelCloseText: {
    fontSize: 13,
    fontWeight: "700",
  },
  panelScroll: {
    maxHeight: 200,
  },
  emptyPanelText: {
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 18,
  },
  panelItem: {
    borderRadius: 16,
    padding: 11,
    borderWidth: 1,
    marginBottom: 8,
  },
  panelMeta: {
    fontSize: 11,
    fontWeight: "600",
  },
  panelItemTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
  },
  panelItemBody: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  panelActions: {
    flexDirection: "row",
    gap: 6,
    marginTop: 9,
  },
  panelBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  panelBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  panelFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  panelFooter: {
    fontSize: 11,
  },
  hideLink: {
    fontSize: 11,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});
