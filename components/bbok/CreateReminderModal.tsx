import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import {
  CATEGORY_META,
  GRADE_META,
  REPEAT_LABELS,
  classifyPriority,
  hasSensitiveCode,
  type AppCategory,
  type BbokReminderItem,
  type PriorityGrade,
  type RepeatRule,
} from "@/shared/bbok-engine";

export interface ReminderFormValues {
  appLabel: string;
  appCategory: AppCategory;
  title: string;
  body: string;
  grade: PriorityGrade;
  scheduledFor: string | null;
  repeatRule: RepeatRule;
  isSensitive: boolean;
}

interface CreateReminderModalProps {
  visible: boolean;
  editingItem?: BbokReminderItem | null;
  onSubmit: (values: ReminderFormValues) => Promise<void> | void;
  onClose: () => void;
}

const CATEGORIES: AppCategory[] = [
  "todo",
  "messenger",
  "calendar",
  "mail",
  "call",
  "delivery",
  "finance",
  "promo",
];

const GRADES: PriorityGrade[] = ["A", "B", "C", "D"];
const REPEATS: RepeatRule[] = ["none", "daily", "weekdays", "weekly"];
const SCHEDULE_PRESETS = [
  { key: "now", label: "지금 바로", minutes: 0 },
  { key: "1m", label: "1분 뒤", minutes: 1 },
  { key: "5m", label: "5분 뒤", minutes: 5 },
  { key: "15m", label: "15분 뒤", minutes: 15 },
  { key: "60m", label: "1시간 뒤", minutes: 60 },
  { key: "180m", label: "3시간 뒤", minutes: 180 },
];

export function CreateReminderModal({
  visible,
  editingItem,
  onSubmit,
  onClose,
}: CreateReminderModalProps) {
  const colors = useColors();
  const [appCategory, setAppCategory] = useState<AppCategory>("todo");
  const [appLabel, setAppLabel] = useState("할 일");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [grade, setGrade] = useState<PriorityGrade>("B");
  const [scheduleKey, setScheduleKey] = useState("now");
  const [repeatRule, setRepeatRule] = useState<RepeatRule>("none");
  const [isSensitive, setIsSensitive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingItem) {
      setAppCategory(editingItem.appCategory);
      setAppLabel(editingItem.appLabel);
      setTitle(editingItem.title);
      setBody(editingItem.body);
      setGrade(editingItem.grade);
      setRepeatRule(editingItem.repeatRule);
      setIsSensitive(editingItem.isSensitive);
      setScheduleKey("now");
    } else {
      setAppCategory("todo");
      setAppLabel("할 일");
      setTitle("");
      setBody("");
      setGrade("B");
      setRepeatRule("none");
      setIsSensitive(false);
      setScheduleKey("now");
    }
  }, [visible, editingItem]);

  const handleSelectCategory = (cat: AppCategory) => {
    setAppCategory(cat);
    if (!editingItem) {
      setAppLabel(CATEGORY_META[cat].label);
      setGrade(classifyPriority(cat, title, body));
      if (cat === "finance") setIsSensitive(true);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorMsg("알림 또는 할 일 제목을 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    try {
      const preset = SCHEDULE_PRESETS.find((p) => p.key === scheduleKey);
      const scheduledFor =
        preset && preset.minutes > 0
          ? new Date(Date.now() + preset.minutes * 60_000).toISOString()
          : editingItem?.scheduledFor ?? null;
      const autoSensitive = isSensitive || hasSensitiveCode(`${title} ${body}`);
      await onSubmit({
        appLabel: appLabel.trim() || CATEGORY_META[appCategory].label,
        appCategory,
        title: title.trim(),
        body: body.trim(),
        grade,
        scheduledFor,
        repeatRule,
        isSensitive: autoSensitive,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              {editingItem ? "리마인더 수정" : "새 리마인더 · 알림 추가"}
            </Text>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.6 : 1 }]}
              accessibilityLabel="닫기"
            >
              <IconSymbol name="xmark" size={20} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.bodyScroll}>
            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>출처 카테고리</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const active = appCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => handleSelectCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#FFFFFF" : colors.foreground },
                      ]}
                    >
                      {CATEGORY_META[cat].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>앱 / 출처 이름</Text>
            <TextInput
              value={appLabel}
              onChangeText={setAppLabel}
              placeholder="예: 카카오톡, 캘린더, 할 일"
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
            />

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>제목 *</Text>
            <TextInput
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                setErrorMsg(null);
              }}
              placeholder="예: 치과 예약 확인, 민수에게 자료 보내기"
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: errorMsg ? colors.error : colors.border,
                  color: colors.foreground,
                },
              ]}
            />
            {Boolean(errorMsg) && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errorMsg}</Text>
            )}

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>메모 / 알림 내용</Text>
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="세부 내용이나 메모를 적어두세요 (인증번호 포함 시 자동 보호)"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
              style={[
                styles.input,
                styles.textarea,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
            />

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>중요 등급</Text>
            <View style={styles.gradeRow}>
              {GRADES.map((g) => {
                const active = grade === g;
                const meta = GRADE_META[g];
                return (
                  <Pressable
                    key={g}
                    onPress={() => setGrade(g)}
                    style={[
                      styles.gradeBtn,
                      {
                        backgroundColor: active ? meta.color : colors.background,
                        borderColor: active ? meta.color : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.gradeTitle,
                        { color: active ? "#FFFFFF" : meta.color },
                      ]}
                    >
                      {meta.shortLabel}
                    </Text>
                    <Text
                      style={[
                        styles.gradeCode,
                        { color: active ? "#FFFFFFEE" : colors.muted },
                      ]}
                    >
                      {g}등급
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.helperText, { color: colors.muted }]}>
              {GRADE_META[grade].description}
            </Text>

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>알림 예약 시각</Text>
            <View style={styles.chipWrap}>
              {SCHEDULE_PRESETS.map((p) => {
                const active = scheduleKey === p.key;
                return (
                  <Pressable
                    key={p.key}
                    onPress={() => setScheduleKey(p.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#FFFFFF" : colors.foreground },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>반복 규칙</Text>
            <View style={styles.chipWrap}>
              {REPEATS.map((r) => {
                const active = repeatRule === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setRepeatRule(r)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#FFFFFF" : colors.foreground },
                      ]}
                    >
                      {REPEAT_LABELS[r]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.switchRow,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.switchTitle, { color: colors.foreground }]}>
                  민감한 내용 보호 (인증번호·금융)
                </Text>
                <Text style={[styles.switchSub, { color: colors.muted }]}>
                  목록과 캐릭터 오버레이에서 본문을 자동으로 가려요
                </Text>
              </View>
              <Switch
                value={isSensitive}
                onValueChange={setIsSensitive}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={submitting}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: colors.primary,
                opacity: submitting ? 0.6 : pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={styles.saveBtnText}>
              {submitting ? "저장 중..." : editingItem ? "변경 내용 저장" : "뾱알림에 등록하기"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(23, 19, 29, 0.48)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "90%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
    borderTopWidth: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyScroll: {
    paddingBottom: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textarea: {
    minHeight: 78,
    textAlignVertical: "top",
  },
  errorText: {
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },
  gradeRow: {
    flexDirection: "row",
    gap: 8,
  },
  gradeBtn: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  gradeTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  gradeCode: {
    fontSize: 11,
    marginTop: 2,
  },
  helperText: {
    fontSize: 12,
    marginTop: 6,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    gap: 12,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  switchSub: {
    fontSize: 12,
    marginTop: 2,
  },
  saveBtn: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
