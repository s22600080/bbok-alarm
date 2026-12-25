import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { ConfirmModal } from "@/components/bbok/ConfirmModal";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useBbok } from "@/lib/bbok-context";
import { isWithinDnd } from "@/shared/bbok-engine";

const DND_PRESETS = [
  { label: "22:00 ~ 07:00", start: "22:00", end: "07:00" },
  { label: "23:00 ~ 07:30", start: "23:00", end: "07:30" },
  { label: "00:00 ~ 08:00", start: "00:00", end: "08:00" },
  { label: "종일 테스트", start: "00:00", end: "00:00" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const {
    settings,
    saveSettings,
    unblockApp,
    toggleSecureApp,
    deleteAllReminders,
    restoreSamples,
    showToast,
  } = useBbok();

  const [newSecureApp, setNewSecureApp] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const dndActiveNow = isWithinDnd(settings, new Date());

  const handleToggle = async (
    key: keyof typeof settings,
    val: boolean,
    label: string,
  ) => {
    await saveSettings({ [key]: val });
    showToast(`${label} ${val ? "켜짐" : "꺼짐"}`);
  };

  const handleAddSecureApp = async () => {
    const trimmed = newSecureApp.trim();
    if (!trimmed) return;
    if (!settings.secureApps.includes(trimmed)) {
      await toggleSecureApp(trimmed);
    }
    setNewSecureApp("");
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>TIMING & PRIVACY</Text>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>설정 및 리마인드 규칙</Text>
          <Text style={[styles.pageSub, { color: colors.muted }]}>
            모든 스위치는 DB에 영구 저장되며 인박스·캐릭터 오버레이에 즉시 적용돼요.
          </Text>
        </View>

        {/* 1. Delivery & Gap Timing */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          전달 & 틈새 타이밍 규칙
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingToggleRow
            title="캐릭터 자동 등장"
            sub="중요 알림이 도착했을 때 캐릭터 오버레이로 알려줘요"
            value={settings.overlayEnabled}
            onValueChange={(v) => handleToggle("overlayEnabled", v, "캐릭터 자동 등장")}
          />
          <Divider color={colors.border} />
          <SettingToggleRow
            title="틈새 전달 모드"
            sub="잠금 해제·홈 복귀·앱 전환 순간에 묶어서 부드럽게 전달해요"
            value={settings.gapDeliveryEnabled}
            onValueChange={(v) => handleToggle("gapDeliveryEnabled", v, "틈새 전달 모드")}
          />
          <Divider color={colors.border} />

          <View style={styles.optionBlock}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>
              이중 노출 방지 최소 지연
            </Text>
            <Text style={[styles.rowSub, { color: colors.muted }]}>
              원본 알림을 바로 확인하면 캐릭터가 중복 등장하지 않도록 잠시 기다려요
            </Text>
            <View style={styles.pillRow}>
              {[0, 1, 2, 5].map((m) => (
                <SelectPill
                  key={m}
                  label={m === 0 ? "즉시" : `${m}분`}
                  active={settings.minDelayMinutes === m}
                  onPress={async () => {
                    await saveSettings({ minDelayMinutes: m });
                    showToast(`최소 지연을 ${m === 0 ? "즉시" : `${m}분`}으로 저장했어요`);
                  }}
                />
              ))}
            </View>
          </View>

          <Divider color={colors.border} />

          <View style={styles.optionBlock}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>
              재알림 백오프 간격
            </Text>
            <Text style={[styles.rowSub, { color: colors.muted }]}>
              미확인 알림을 다시 챙길 때 기본 간격 (반복될수록 점차 넓어져요)
            </Text>
            <View style={styles.pillRow}>
              {[10, 15, 30, 60].map((m) => (
                <SelectPill
                  key={m}
                  label={`${m}분`}
                  active={settings.backoffMinutes === m}
                  onPress={async () => {
                    await saveSettings({ backoffMinutes: m });
                    showToast(`재알림 기본 간격을 ${m}분으로 저장했어요`);
                  }}
                />
              ))}
            </View>
          </View>

          <Divider color={colors.border} />

          <View style={styles.optionBlock}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>
              캐릭터 등장 허용 최소 등급
            </Text>
            <Text style={[styles.rowSub, { color: colors.muted }]}>
              기준 미만 등급은 튀어나오지 않고 인박스에만 조용히 보관돼요
            </Text>
            <View style={styles.pillRow}>
              {(
                [
                  { k: "A", label: "A 긴급만" },
                  { k: "B", label: "B 중요 이상" },
                  { k: "C", label: "C 일반 이상" },
                ] as const
              ).map((g) => (
                <SelectPill
                  key={g.k}
                  label={g.label}
                  active={settings.minOverlayGrade === g.k}
                  onPress={async () => {
                    await saveSettings({ minOverlayGrade: g.k });
                    showToast(`등장 기준을 '${g.label}'로 변경했어요`);
                  }}
                />
              ))}
            </View>
          </View>

          <Divider color={colors.border} />

          <View style={styles.optionBlock}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>
              알림당 최대 재알림 횟수
            </Text>
            <View style={styles.pillRow}>
              {[1, 2, 3, 5].map((cnt) => (
                <SelectPill
                  key={cnt}
                  label={`${cnt}회`}
                  active={settings.maxReminders === cnt}
                  onPress={async () => {
                    await saveSettings({ maxReminders: cnt });
                    showToast(`최대 재알림을 ${cnt}회로 설정했어요`);
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* 2. DND & Focus Protection */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          방해금지 & 집중 보호
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingToggleRow
            title="방해금지 시간대 사용"
            sub={
              dndActiveNow
                ? `현재 방해금지 활성 중 (${settings.dndStart} ~ ${settings.dndEnd})`
                : `설정한 시간(${settings.dndStart} ~ ${settings.dndEnd})에는 캐릭터를 보류해요`
            }
            value={settings.dndEnabled}
            onValueChange={(v) => handleToggle("dndEnabled", v, "방해금지 모드")}
          />
          {settings.dndEnabled && (
            <>
              <Divider color={colors.border} />
              <View style={styles.optionBlock}>
                <Text style={[styles.rowTitle, { color: colors.foreground }]}>방해금지 시간대</Text>
                <View style={styles.pillRow}>
                  {DND_PRESETS.map((p) => {
                    const active =
                      settings.dndStart === p.start && settings.dndEnd === p.end;
                    return (
                      <SelectPill
                        key={p.label}
                        label={p.label}
                        active={active}
                        onPress={async () => {
                          await saveSettings({ dndStart: p.start, dndEnd: p.end });
                          showToast(`방해금지 시간을 ${p.label}로 설정했어요`);
                        }}
                      />
                    );
                  })}
                </View>
              </View>
              <Divider color={colors.border} />
              <SettingToggleRow
                title="방해금지 중 긴급(A) 예외 허용"
                sub="전화·마감 같은 A등급 알림은 방해금지 중에도 알려줘요"
                value={settings.dndAllowUrgent}
                onValueChange={(v) => handleToggle("dndAllowUrgent", v, "긴급 예외 허용")}
              />
            </>
          )}
          <Divider color={colors.border} />
          <SettingToggleRow
            title="영상·게임 등 방해 상황 보류"
            sub="전체 화면 영상 시청이나 게임 중에는 틈새까지 기다려요"
            value={settings.holdInDistracting}
            onValueChange={(v) => handleToggle("holdInDistracting", v, "방해 상황 보류")}
          />
          <Divider color={colors.border} />
          <SettingToggleRow
            title="금융·보안 앱에서 캐릭터 숨기기"
            sub="은행·결제 앱 화면이 앞에 있으면 오버레이를 자동으로 숨겨요"
            value={settings.hideInSecureApps}
            onValueChange={(v) => handleToggle("hideInSecureApps", v, "금융 앱 캐릭터 숨김")}
          />
        </View>

        {/* 3. Privacy & Masking */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          개인정보 & 민감 알림 보호
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <SettingToggleRow
            title="인증번호·금융 내용 자동 가리기"
            sub="OTP·보안코드·금융 앱 본문을 인박스와 오버레이에서 가려요"
            value={settings.maskSensitive}
            onValueChange={(v) => handleToggle("maskSensitive", v, "민감 내용 자동 가리기")}
          />
          <Divider color={colors.border} />
          <SettingToggleRow
            title="알림 미리보기 숨김"
            sub="모든 알림의 본문을 숨기고 '열기'를 눌렀을 때만 보여줘요"
            value={settings.hidePreview}
            onValueChange={(v) => handleToggle("hidePreview", v, "알림 미리보기 숨김")}
          />
          <Divider color={colors.border} />
          <SettingToggleRow
            title="원본 알림 유지"
            sub="원래 앱의 시스템 알림을 수정하거나 삭제하지 않아요"
            value={settings.keepOriginalNotice}
            onValueChange={(v) => handleToggle("keepOriginalNotice", v, "원본 알림 유지")}
          />
          <Divider color={colors.border} />
          <View style={styles.optionBlock}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>자동 보관 기간</Text>
            <View style={styles.pillRow}>
              {[3, 7, 14, 30].map((days) => (
                <SelectPill
                  key={days}
                  label={`${days}일`}
                  active={settings.retentionDays === days}
                  onPress={async () => {
                    await saveSettings({ retentionDays: days });
                    showToast(`보관 기간을 ${days}일로 저장했어요`);
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* 4. Secure & Blocked Apps */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          금융·보안 지정 앱 & 차단 앱
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border, padding: 16 },
          ]}
        >
          <Text style={[styles.rowTitle, { color: colors.foreground }]}>
            금융·보안 보호 앱 ({settings.secureApps.length})
          </Text>
          <Text style={[styles.rowSub, { color: colors.muted, marginBottom: 10 }]}>
            지정된 앱의 알림은 자동으로 내용이 마스킹돼요
          </Text>
          <View style={styles.tagWrap}>
            {settings.secureApps.map((app) => (
              <Pressable
                key={app}
                onPress={() => toggleSecureApp(app)}
                style={[
                  styles.appTag,
                  { backgroundColor: colors.primary + "16", borderColor: colors.primary + "33" },
                ]}
              >
                <Text style={[styles.appTagText, { color: colors.primary }]}>{app}</Text>
                <IconSymbol name="xmark" size={12} color={colors.primary} />
              </Pressable>
            ))}
          </View>
          <View style={styles.addAppRow}>
            <TextInput
              value={newSecureApp}
              onChangeText={setNewSecureApp}
              placeholder="보호할 앱 이름 추가 (예: 우리WON)"
              placeholderTextColor={colors.muted}
              style={[
                styles.addAppInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
            />
            <Pressable
              onPress={handleAddSecureApp}
              style={[styles.addAppBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.addAppBtnText}>추가</Text>
            </Pressable>
          </View>

          {settings.blockedApps.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <Text style={[styles.rowTitle, { color: colors.foreground, marginBottom: 8 }]}>
                캐릭터 차단된 앱 (눌러서 해제)
              </Text>
              <View style={styles.tagWrap}>
                {settings.blockedApps.map((app) => (
                  <Pressable
                    key={app}
                    onPress={() => unblockApp(app)}
                    style={[
                      styles.appTag,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.appTagText, { color: colors.foreground }]}>{app}</Text>
                    <IconSymbol name="xmark" size={12} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* 5. Data Management */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>내 데이터 관리</Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={restoreSamples}
            style={({ pressed }) => [styles.actionRowBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.rowTitle, { color: colors.primary }]}>
              예시 알림 6건 다시 채우기
            </Text>
            <IconSymbol name="chevron.right" size={18} color={colors.muted} />
          </Pressable>
          <Divider color={colors.border} />
          <Pressable
            onPress={() => setConfirmClearOpen(true)}
            style={({ pressed }) => [styles.actionRowBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.rowTitle, { color: colors.error }]}>
              저장된 알림 모두 지우기
            </Text>
            <IconSymbol name="trash.fill" size={18} color={colors.error} />
          </Pressable>
        </View>

        <Text style={[styles.footnote, { color: colors.muted }]}>
          전달 판단 로그에는 알림 본문과 인증번호를 기록하지 않습니다.{"\n"}
          시스템 레벨 알림 수집(NotificationListener) 및 타 앱 위 오버레이 권한은 Android 실기기 빌드에서 연동됩니다.
        </Text>
      </ScrollView>

      <ConfirmModal
        visible={confirmClearOpen}
        title="저장된 알림을 모두 지울까요?"
        message="뾱알림에 저장된 모든 알림 기록과 전달 로그가 삭제됩니다. 캐릭터 설정과 방해금지 규칙은 유지돼요."
        confirmLabel="모두 지우기"
        destructive
        onConfirm={async () => {
          setConfirmClearOpen(false);
          await deleteAllReminders();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </ScreenContainer>
  );
}

function SettingToggleRow({
  title,
  sub,
  value,
  onValueChange,
}: {
  title: string;
  sub: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.rowSub, { color: colors.muted }]}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function SelectPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.pill,
        {
          backgroundColor: active ? colors.primary : colors.background,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.pillText,
          { color: active ? "#FFFFFF" : colors.foreground },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Divider({ color }: { color: string }) {
  return <View style={[styles.divider, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 36,
  },
  header: {
    marginBottom: 16,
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  groupCard: {
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
    overflow: "hidden",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  optionBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  tagWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  appTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  appTagText: {
    fontSize: 12,
    fontWeight: "700",
  },
  addAppRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  addAppInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  addAppBtn: {
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  addAppBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  actionRowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 4,
  },
});
