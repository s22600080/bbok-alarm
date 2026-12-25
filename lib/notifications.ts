import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { BbokReminderItem } from "@/shared/bbok-engine";

let handlerConfigured = false;

export function configureNotificationHandler() {
  if (Platform.OS === "web" || handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch {
    // Ignore on unsupported runtimes
  }
}

export async function requestLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleLocalReminderNotification(
  reminder: BbokReminderItem,
  characterName: string,
  maskBody: boolean,
): Promise<string | null> {
  if (Platform.OS === "web") return null;
  const targetIso = reminder.snoozedUntil ?? reminder.scheduledFor;
  if (!targetIso) return null;
  const targetDate = new Date(targetIso);
  const secondsFromNow = Math.floor((targetDate.getTime() - Date.now()) / 1000);
  if (secondsFromNow < 5) return null;

  try {
    const granted = await requestLocalNotificationPermission();
    if (!granted) return null;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `뾱! ${characterName}가 챙겨온 ${reminder.appLabel}`,
        body: maskBody
          ? `${reminder.title} · 민감한 알림 내용이 보호되고 있어요.`
          : `${reminder.title}${reminder.body ? ` — ${reminder.body}` : ""}`,
        data: { reminderId: reminder.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsFromNow,
      },
    });
    return id;
  } catch {
    return null;
  }
}
