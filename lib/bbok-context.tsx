import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { trpc } from "@/lib/trpc";
import {
  DEFAULT_SETTINGS,
  computeDashboardStats,
  evaluateDelivery,
  resolveHomeMood,
  sortInboxItems,
  type AppCategory,
  type BbokReminderItem,
  type BbokSettingsData,
  type DashboardStats,
  type DeliveryDecision,
  type OverlayContextMode,
  type PriorityGrade,
  type ReminderState,
  type RepeatRule,
} from "@/shared/bbok-engine";
import {
  DEFAULT_PARTS,
  type CharacterMood,
  type CharacterParts,
  type CharacterPersonality,
} from "@/shared/bbok-parts";
import {
  configureNotificationHandler,
  scheduleLocalReminderNotification,
} from "@/lib/notifications";

const DEVICE_KEY_STORAGE = "bbokalarm_device_key_v1";

function generateDeviceKey(): string {
  const rand = Math.random().toString(36).slice(2, 12);
  const ts = Date.now().toString(36);
  return `bbok_${ts}_${rand}`;
}

export interface BbokProfileData {
  ownerKey: string;
  characterName: string;
  personality: CharacterPersonality;
  parts: CharacterParts;
  spotX: number;
  spotY: number;
}

export interface BbokLogItem {
  id: number;
  reminderId: number | null;
  eventType:
    | "show"
    | "hold"
    | "quiet_inbox"
    | "hide_secure"
    | "blocked"
    | "opened"
    | "snoozed"
    | "completed"
    | "gap_flush";
  contextMode: OverlayContextMode;
  reason: string;
  createdAt: string;
}

interface BbokContextValue {
  ready: boolean;
  loading: boolean;
  error: string | null;
  deviceKey: string | null;
  profile: BbokProfileData;
  settings: BbokSettingsData;
  reminders: BbokReminderItem[];
  sortedReminders: BbokReminderItem[];
  logs: BbokLogItem[];
  stats: DashboardStats;
  homeMood: CharacterMood;
  toastMessage: string | null;
  duePopupReminder: BbokReminderItem | null;
  dismissDuePopup: () => void;
  showToast: (msg: string) => void;
  refresh: () => Promise<void>;
  saveProfile: (patch: {
    characterName?: string;
    personality?: CharacterPersonality;
    parts?: CharacterParts;
    spotX?: number;
    spotY?: number;
  }) => Promise<void>;
  saveSettings: (patch: Partial<BbokSettingsData>) => Promise<void>;
  createReminder: (input: {
    appLabel: string;
    appCategory: AppCategory;
    title: string;
    body: string;
    grade: PriorityGrade;
    isSensitive?: boolean;
    isSecureApp?: boolean;
    scheduledFor?: string | null;
    repeatRule?: RepeatRule;
    contextMode?: OverlayContextMode;
  }) => Promise<{ reminder: BbokReminderItem; decision: DeliveryDecision } | null>;
  updateReminder: (
    id: number,
    patch: {
      appLabel?: string;
      appCategory?: AppCategory;
      title?: string;
      body?: string;
      grade?: PriorityGrade;
      state?: ReminderState;
      isSensitive?: boolean;
      isSecureApp?: boolean;
      scheduledFor?: string | null;
      snoozedUntil?: string | null;
      repeatRule?: RepeatRule;
      contextMode?: OverlayContextMode;
    },
  ) => Promise<void>;
  snoozeReminder: (id: number, minutes: number, contextMode?: OverlayContextMode) => Promise<void>;
  deleteReminder: (id: number) => Promise<void>;
  deleteAllReminders: () => Promise<void>;
  restoreSamples: () => Promise<void>;
  triggerGapMoment: (
    contextMode: OverlayContextMode,
  ) => Promise<{ deliveredCount: number; decision: DeliveryDecision } | null>;
  blockApp: (appLabel: string) => Promise<void>;
  unblockApp: (appLabel: string) => Promise<void>;
  toggleSecureApp: (appLabel: string) => Promise<void>;
}

const DEFAULT_PROFILE: BbokProfileData = {
  ownerKey: "local",
  characterName: "뾱이",
  personality: "friendly",
  parts: DEFAULT_PARTS,
  spotX: 16,
  spotY: 112,
};

const BbokContext = createContext<BbokContextValue | null>(null);

export function BbokProvider({ children }: { children: React.ReactNode }) {
  const [deviceKey, setDeviceKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [duePopupReminder, setDuePopupReminder] = useState<BbokReminderItem | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alertedIdsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2600);
  }, []);

  useEffect(() => {
    configureNotificationHandler();
    let mounted = true;
    (async () => {
      try {
        let key = await AsyncStorage.getItem(DEVICE_KEY_STORAGE);
        if (!key) {
          key = generateDeviceKey();
          await AsyncStorage.setItem(DEVICE_KEY_STORAGE, key);
        }
        if (mounted) setDeviceKey(key);
      } catch {
        if (mounted) setDeviceKey(generateDeviceKey());
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const utils = trpc.useUtils();
  const bootstrapQuery = trpc.bbok.bootstrap.useQuery(
    { deviceKey: deviceKey ?? "pending_key" },
    { enabled: Boolean(deviceKey), staleTime: 10_000 },
  );

  const updateProfileMut = trpc.bbok.updateProfile.useMutation();
  const updateSettingsMut = trpc.bbok.updateSettings.useMutation();
  const createReminderMut = trpc.bbok.createReminder.useMutation();
  const updateReminderMut = trpc.bbok.updateReminder.useMutation();
  const snoozeReminderMut = trpc.bbok.snoozeReminder.useMutation();
  const deleteReminderMut = trpc.bbok.deleteReminder.useMutation();
  const deleteAllMut = trpc.bbok.deleteAllReminders.useMutation();
  const restoreSamplesMut = trpc.bbok.restoreSamples.useMutation();
  const triggerGapMut = trpc.bbok.triggerGapMoment.useMutation();

  const profile = bootstrapQuery.data?.profile ?? DEFAULT_PROFILE;
  const settings = bootstrapQuery.data?.settings ?? DEFAULT_SETTINGS;
  const reminders = bootstrapQuery.data?.reminders ?? [];
  const logs = (bootstrapQuery.data?.logs ?? []) as BbokLogItem[];

  const sortedReminders = useMemo(() => sortInboxItems(reminders), [reminders]);
  const stats = useMemo(() => computeDashboardStats(reminders), [reminders]);
  const homeMood = useMemo(() => resolveHomeMood(stats, settings), [stats, settings]);

  const invalidate = useCallback(async () => {
    if (!deviceKey) return;
    await utils.bbok.bootstrap.invalidate({ deviceKey });
  }, [deviceKey, utils]);

  // Live in-app due reminder / snooze wake-up watcher (runs every 15 seconds)
  useEffect(() => {
    if (!deviceKey || reminders.length === 0) return;
    const checkDue = () => {
      const now = new Date();
      for (const item of reminders) {
        if (item.state === "done") continue;
        const triggerIso = item.snoozedUntil ?? item.scheduledFor;
        if (!triggerIso) continue;
        const triggerMs = new Date(triggerIso).getTime();
        const ageMs = now.getTime() - triggerMs;
        // Fire if due within the last 5 minutes and not already alerted for this timestamp
        const dedupKey = `${item.id}:${triggerIso}`;
        if (ageMs >= 0 && ageMs <= 5 * 60_000 && !alertedIdsRef.current.has(dedupKey)) {
          alertedIdsRef.current.add(dedupKey);
          const decision = evaluateDelivery(item, settings, "home", now);
          if (decision.shouldShowCharacter) {
            setDuePopupReminder(item);
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            }
          }
        }
      }
    };
    checkDue();
    const timer = setInterval(checkDue, 15_000);
    return () => clearInterval(timer);
  }, [deviceKey, reminders, settings]);

  const saveProfile = useCallback(
    async (patch: {
      characterName?: string;
      personality?: CharacterPersonality;
      parts?: CharacterParts;
      spotX?: number;
      spotY?: number;
    }) => {
      if (!deviceKey) return;
      await updateProfileMut.mutateAsync({ deviceKey, ...patch });
      await invalidate();
    },
    [deviceKey, updateProfileMut, invalidate],
  );

  const saveSettings = useCallback(
    async (patch: Partial<BbokSettingsData>) => {
      if (!deviceKey) return;
      // Optimistically update cache so switches respond instantly
      utils.bbok.bootstrap.setData({ deviceKey }, (prev) =>
        prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev,
      );
      await updateSettingsMut.mutateAsync({ deviceKey, ...patch });
      await invalidate();
    },
    [deviceKey, updateSettingsMut, invalidate, utils],
  );

  const createReminder = useCallback(
    async (input: {
      appLabel: string;
      appCategory: AppCategory;
      title: string;
      body: string;
      grade: PriorityGrade;
      isSensitive?: boolean;
      isSecureApp?: boolean;
      scheduledFor?: string | null;
      repeatRule?: RepeatRule;
      contextMode?: OverlayContextMode;
    }) => {
      if (!deviceKey) return null;
      const res = await createReminderMut.mutateAsync({
        deviceKey,
        ...input,
        contextMode: input.contextMode ?? "home",
      });
      await scheduleLocalReminderNotification(
        res.reminder,
        profile.characterName,
        settings.maskSensitive || settings.hidePreview,
      );
      await invalidate();
      return { reminder: res.reminder, decision: res.decision };
    },
    [deviceKey, createReminderMut, invalidate, profile.characterName, settings.maskSensitive, settings.hidePreview],
  );

  const updateReminder = useCallback(
    async (
      id: number,
      patch: {
        appLabel?: string;
        appCategory?: AppCategory;
        title?: string;
        body?: string;
        grade?: PriorityGrade;
        state?: ReminderState;
        isSensitive?: boolean;
        isSecureApp?: boolean;
        scheduledFor?: string | null;
        snoozedUntil?: string | null;
        repeatRule?: RepeatRule;
        contextMode?: OverlayContextMode;
      },
    ) => {
      if (!deviceKey) return;
      await updateReminderMut.mutateAsync({
        deviceKey,
        id,
        ...patch,
        contextMode: patch.contextMode ?? "home",
      });
      if (patch.state === "done" && Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      if (duePopupReminder?.id === id && patch.state === "done") {
        setDuePopupReminder(null);
      }
      await invalidate();
    },
    [deviceKey, updateReminderMut, invalidate, duePopupReminder],
  );

  const snoozeReminder = useCallback(
    async (id: number, minutes: number, contextMode: OverlayContextMode = "home") => {
      if (!deviceKey) return;
      const updated = await snoozeReminderMut.mutateAsync({
        deviceKey,
        id,
        minutes,
        contextMode,
      });
      if (updated) {
        await scheduleLocalReminderNotification(
          updated,
          profile.characterName,
          settings.maskSensitive || settings.hidePreview,
        );
      }
      if (duePopupReminder?.id === id) {
        setDuePopupReminder(null);
      }
      await invalidate();
      showToast(`${minutes}분 뒤 틈새 순간에 다시 알려드릴게요`);
    },
    [deviceKey, snoozeReminderMut, invalidate, profile.characterName, settings.maskSensitive, settings.hidePreview, showToast, duePopupReminder],
  );

  const deleteReminder = useCallback(
    async (id: number) => {
      if (!deviceKey) return;
      await deleteReminderMut.mutateAsync({ deviceKey, id });
      await invalidate();
      showToast("알림을 삭제했어요");
    },
    [deviceKey, deleteReminderMut, invalidate, showToast],
  );

  const deleteAllReminders = useCallback(async () => {
    if (!deviceKey) return;
    await deleteAllMut.mutateAsync({ deviceKey });
    setDuePopupReminder(null);
    await invalidate();
    showToast("저장된 알림을 모두 비웠어요");
  }, [deviceKey, deleteAllMut, invalidate, showToast]);

  const restoreSamples = useCallback(async () => {
    if (!deviceKey) return;
    await restoreSamplesMut.mutateAsync({ deviceKey });
    await invalidate();
    showToast("예시 알림 6건을 다시 채웠어요");
  }, [deviceKey, restoreSamplesMut, invalidate, showToast]);

  const triggerGapMoment = useCallback(
    async (contextMode: OverlayContextMode) => {
      if (!deviceKey) return null;
      const res = await triggerGapMut.mutateAsync({ deviceKey, contextMode });
      await invalidate();
      return { deliveredCount: res.deliveredCount, decision: res.decision };
    },
    [deviceKey, triggerGapMut, invalidate],
  );

  const blockApp = useCallback(
    async (appLabel: string) => {
      const next = Array.from(new Set([...settings.blockedApps, appLabel]));
      await saveSettings({ blockedApps: next });
      showToast(`'${appLabel}' 알림을 차단 목록에 추가했어요`);
    },
    [settings.blockedApps, saveSettings, showToast],
  );

  const unblockApp = useCallback(
    async (appLabel: string) => {
      const next = settings.blockedApps.filter((a) => a !== appLabel);
      await saveSettings({ blockedApps: next });
      showToast(`'${appLabel}' 알림을 다시 받아요`);
    },
    [settings.blockedApps, saveSettings, showToast],
  );

  const toggleSecureApp = useCallback(
    async (appLabel: string) => {
      const exists = settings.secureApps.includes(appLabel);
      const next = exists
        ? settings.secureApps.filter((a) => a !== appLabel)
        : [...settings.secureApps, appLabel];
      await saveSettings({ secureApps: next });
      showToast(
        exists
          ? `'${appLabel}' 금융·보안 앱 지정을 해제했어요`
          : `'${appLabel}'을(를) 금융·보안 앱으로 지정했어요`,
      );
    },
    [settings.secureApps, saveSettings, showToast],
  );

  const value = useMemo<BbokContextValue>(
    () => ({
      ready: Boolean(deviceKey) && !bootstrapQuery.isLoading,
      loading: bootstrapQuery.isLoading || bootstrapQuery.isFetching,
      error: bootstrapQuery.error?.message ?? null,
      deviceKey,
      profile,
      settings,
      reminders,
      sortedReminders,
      logs,
      stats,
      homeMood,
      toastMessage,
      duePopupReminder,
      dismissDuePopup: () => setDuePopupReminder(null),
      showToast,
      refresh: invalidate,
      saveProfile,
      saveSettings,
      createReminder,
      updateReminder,
      snoozeReminder,
      deleteReminder,
      deleteAllReminders,
      restoreSamples,
      triggerGapMoment,
      blockApp,
      unblockApp,
      toggleSecureApp,
    }),
    [
      deviceKey,
      bootstrapQuery.isLoading,
      bootstrapQuery.isFetching,
      bootstrapQuery.error,
      profile,
      settings,
      reminders,
      sortedReminders,
      logs,
      stats,
      homeMood,
      toastMessage,
      duePopupReminder,
      showToast,
      invalidate,
      saveProfile,
      saveSettings,
      createReminder,
      updateReminder,
      snoozeReminder,
      deleteReminder,
      deleteAllReminders,
      restoreSamples,
      triggerGapMoment,
      blockApp,
      unblockApp,
      toggleSecureApp,
    ],
  );

  return <BbokContext.Provider value={value}>{children}</BbokContext.Provider>;
}

export function useBbok() {
  const ctx = useContext(BbokContext);
  if (!ctx) throw new Error("useBbok must be used inside BbokProvider");
  return ctx;
}
