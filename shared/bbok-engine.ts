import type { CharacterMood, CharacterPersonality } from "./bbok-parts";

export type PriorityGrade = "A" | "B" | "C" | "D";
export type ReminderState = "unread" | "read" | "waiting" | "done";
export type AppCategory =
  | "messenger"
  | "mail"
  | "calendar"
  | "call"
  | "delivery"
  | "todo"
  | "promo"
  | "finance";
export type RepeatRule = "none" | "daily" | "weekdays" | "weekly";
export type OverlayContextMode = "home" | "chat" | "video" | "game" | "finance";
export type DeliveryAction = "show" | "hold" | "quiet_inbox" | "hide_secure" | "blocked";

export interface BbokSettingsData {
  overlayEnabled: boolean;
  gapDeliveryEnabled: boolean;
  minDelayMinutes: number;
  backoffMinutes: number;
  maxReminders: number;
  minOverlayGrade: "A" | "B" | "C";
  dndEnabled: boolean;
  dndStart: string; // HH:mm
  dndEnd: string; // HH:mm
  dndAllowUrgent: boolean;
  holdInDistracting: boolean;
  hideInSecureApps: boolean;
  maskSensitive: boolean;
  hidePreview: boolean;
  keepOriginalNotice: boolean;
  retentionDays: number;
  blockedApps: string[];
  secureApps: string[];
}

export interface BbokReminderItem {
  id: number;
  appLabel: string;
  appCategory: AppCategory;
  title: string;
  body: string;
  grade: PriorityGrade;
  state: ReminderState;
  isSensitive: boolean;
  isSecureApp: boolean;
  scheduledFor: string | null;
  snoozedUntil: string | null;
  repeatRule: RepeatRule;
  remindCount: number;
  duplicateCount: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_SETTINGS: BbokSettingsData = {
  overlayEnabled: true,
  gapDeliveryEnabled: true,
  minDelayMinutes: 2,
  backoffMinutes: 15,
  maxReminders: 3,
  minOverlayGrade: "B",
  dndEnabled: false,
  dndStart: "23:00",
  dndEnd: "07:30",
  dndAllowUrgent: true,
  holdInDistracting: true,
  hideInSecureApps: true,
  maskSensitive: true,
  hidePreview: false,
  keepOriginalNotice: true,
  retentionDays: 7,
  blockedApps: [],
  secureApps: ["카카오뱅크", "토스", "KB스타뱅킹", "신한SOL"],
};

export const GRADE_META: Record<
  PriorityGrade,
  { label: string; shortLabel: string; description: string; color: string; bg: string; darkBg: string; rank: number }
> = {
  A: {
    label: "긴급 (A)",
    shortLabel: "긴급",
    description: "전화·마감·꼭 바로 봐야 할 알림",
    color: "#C92A3E",
    bg: "#FDEBED",
    darkBg: "#3F1D24",
    rank: 4,
  },
  B: {
    label: "중요 (B)",
    shortLabel: "중요",
    description: "메신저·메일·일정·예약 알림",
    color: "#5B3CC4",
    bg: "#EDE7FB",
    darkBg: "#2E2448",
    rank: 3,
  },
  C: {
    label: "일반 (C)",
    shortLabel: "일반",
    description: "할 일·배송·가벼운 생활 알림",
    color: "#1F7A5C",
    bg: "#E6F5EF",
    darkBg: "#1B362D",
    rank: 2,
  },
  D: {
    label: "낮음 (D)",
    shortLabel: "낮음",
    description: "프로모션·소셜·조용히 인박스 보관",
    color: "#5A5164",
    bg: "#EFEBF4",
    darkBg: "#2B2535",
    rank: 1,
  },
};

export const CATEGORY_META: Record<AppCategory, { label: string; defaultGrade: PriorityGrade; icon: string }> = {
  messenger: { label: "메신저", defaultGrade: "B", icon: "message.fill" },
  mail: { label: "메일", defaultGrade: "B", icon: "envelope.fill" },
  calendar: { label: "일정", defaultGrade: "B", icon: "calendar" },
  call: { label: "전화", defaultGrade: "A", icon: "phone.fill" },
  delivery: { label: "배송·예약", defaultGrade: "C", icon: "shippingbox.fill" },
  todo: { label: "할 일", defaultGrade: "B", icon: "checkmark.circle.fill" },
  promo: { label: "프로모션", defaultGrade: "D", icon: "tag.fill" },
  finance: { label: "금융·보안", defaultGrade: "B", icon: "lock.shield.fill" },
};

export const STATE_LABELS: Record<ReminderState, string> = {
  unread: "미확인",
  read: "열람",
  waiting: "나중에",
  done: "완료",
};

export const REPEAT_LABELS: Record<RepeatRule, string> = {
  none: "반복 없음",
  daily: "매일",
  weekdays: "평일마다",
  weekly: "매주",
};

export const PERSONALITY_META: Record<CharacterPersonality, { label: string; desc: string }> = {
  friendly: { label: "다정한 친구", desc: "따뜻하고 친근하게 챙겨줘요" },
  calm: { label: "차분한 비서", desc: "정중하고 깔끔하게 요약해요" },
  energetic: { label: "활기찬 응원가", desc: "밝은 에너지로 리마인드해요" },
  minimal: { label: "간결한 미니멀", desc: "핵심 정보만 군더더기 없이" },
  tsundere: { label: "츤데레 동반자", desc: "무심한 척해도 누구보다 꼼꼼해요" },
  poetic: { label: "몽글한 시인", desc: "잔잔하고 따뜻한 문장으로 전해요" },
};

const SENSITIVE_CODE_REGEX =
  /인증\s?(번호|코드)|보안\s?코드|일회용|verification\s?code|security\s?code|\bOTP\b|\b\d{6}\b/i;

const DEFAULT_SECURE_KEYWORDS = [
  "은행",
  "뱅크",
  "토스",
  "페이",
  "카드",
  "증권",
  "금융",
  "bank",
  "toss",
  "pay",
];

/** Detects OTP / verification codes just like Android Classifier.kt */
export function hasSensitiveCode(text: string): boolean {
  return SENSITIVE_CODE_REGEX.test(text);
}

/** Detects whether an app label represents a financial/security app */
export function isSecureAppLabel(appLabel: string, customSecureApps: string[] = []): boolean {
  const lower = appLabel.toLowerCase();
  if (customSecureApps.some((s) => s.trim().length > 0 && lower.includes(s.toLowerCase()))) {
    return true;
  }
  return DEFAULT_SECURE_KEYWORDS.some((kw) => lower.includes(kw));
}

/** Suggests default priority grade from category and text cues */
export function classifyPriority(category: AppCategory, title: string, body: string): PriorityGrade {
  const combined = `${title} ${body}`;
  if (/긴급|마감|부재중|지금\s?바로|ASAP|urgent/i.test(combined)) {
    return "A";
  }
  return CATEGORY_META[category]?.defaultGrade ?? "C";
}

/** Parses HH:mm to minutes from midnight */
export function parseTimeToMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return 0;
  const h = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return h * 60 + min;
}

/** Checks whether `now` falls inside DND window (supports overnight windows like 23:00 -> 07:30) */
export function isWithinDnd(settings: Pick<BbokSettingsData, "dndEnabled" | "dndStart" | "dndEnd">, now: Date): boolean {
  if (!settings.dndEnabled) return false;
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const startMin = parseTimeToMinutes(settings.dndStart);
  const endMin = parseTimeToMinutes(settings.dndEnd);
  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return currentMin >= startMin && currentMin < endMin;
  }
  // Overnight wrap (e.g. 23:00 to 07:30)
  return currentMin >= startMin || currentMin < endMin;
}

/** Checks if grade meets minimum overlay grade threshold */
export function gradeMeetsThreshold(grade: PriorityGrade, minGrade: "A" | "B" | "C"): boolean {
  return GRADE_META[grade].rank >= GRADE_META[minGrade].rank;
}

export interface DeliveryDecision {
  action: DeliveryAction;
  mood: CharacterMood;
  reason: string;
  shouldShowCharacter: boolean;
  nextRetryMinutes: number | null;
}

/**
 * Core Bbok Alarm delivery decision engine (Design Doc v0.6.1 Ch. 3–5).
 * Evaluates whether the character should pop up right now, hold until a gap moment,
 * stay quietly in the inbox, or hide for security.
 */
export function evaluateDelivery(
  item: Pick<BbokReminderItem, "appLabel" | "grade" | "remindCount" | "isSecureApp">,
  settings: BbokSettingsData,
  contextMode: OverlayContextMode,
  now: Date = new Date(),
): DeliveryDecision {
  // 1. Blocked app check
  if (settings.blockedApps.some((b) => b.toLowerCase() === item.appLabel.toLowerCase())) {
    return {
      action: "blocked",
      mood: "idle",
      reason: `${item.appLabel} 알림은 차단 목록에 있어 표시하지 않아요.`,
      shouldShowCharacter: false,
      nextRetryMinutes: null,
    };
  }

  // 2. Global overlay switch
  if (!settings.overlayEnabled) {
    return {
      action: "quiet_inbox",
      mood: "waiting",
      reason: "캐릭터 자동 등장이 꺼져 있어 인박스에만 조용히 보관했어요.",
      shouldShowCharacter: false,
      nextRetryMinutes: null,
    };
  }

  // 3. Secure / Finance foreground app protection
  if (contextMode === "finance" && settings.hideInSecureApps) {
    return {
      action: "hide_secure",
      mood: "idle",
      reason: "금융·보안 앱이 앞에 있어 캐릭터를 안전하게 숨기고 인박스에 보관했어요.",
      shouldShowCharacter: false,
      nextRetryMinutes: settings.backoffMinutes,
    };
  }

  // 4. DND schedule protection
  if (isWithinDnd(settings, now)) {
    if (item.grade === "A" && settings.dndAllowUrgent) {
      return {
        action: "show",
        mood: "urgent",
        reason: "방해금지 시간대지만 긴급(A) 예외 허용 규칙으로 즉시 알려드려요.",
        shouldShowCharacter: true,
        nextRetryMinutes: null,
      };
    }
    return {
      action: "hold",
      mood: "dnd",
      reason: `방해금지 시간(${settings.dndStart}~${settings.dndEnd})이라 캐릭터를 보류하고 인박스에 모아뒀어요.`,
      shouldShowCharacter: false,
      nextRetryMinutes: settings.backoffMinutes,
    };
  }

  // 5. Grade threshold (D or lower than configured minimum stays quietly in inbox)
  if (!gradeMeetsThreshold(item.grade, settings.minOverlayGrade)) {
    return {
      action: "quiet_inbox",
      mood: "idle",
      reason: `${GRADE_META[item.grade].label} 등급은 튀어나오지 않고 인박스에 조용히 모아둬요.`,
      shouldShowCharacter: false,
      nextRetryMinutes: null,
    };
  }

  // 6. Backoff / Max reminder limit
  if (item.remindCount >= settings.maxReminders) {
    return {
      action: "quiet_inbox",
      mood: "waiting",
      reason: `최대 재알림 횟수(${settings.maxReminders}회)에 도달해 방해를 줄이려고 인박스에만 유지해요.`,
      shouldShowCharacter: false,
      nextRetryMinutes: null,
    };
  }

  // 7. Distracting foreground context (video / game)
  if ((contextMode === "video" || contextMode === "game") && settings.holdInDistracting) {
    if (item.grade === "A") {
      return {
        action: "show",
        mood: "urgent",
        reason: `${contextMode === "video" ? "영상 시청" : "게임"} 중이지만 긴급(A) 알림이라 작게 먼저 알려드려요.`,
        shouldShowCharacter: true,
        nextRetryMinutes: null,
      };
    }
    const label = contextMode === "video" ? "영상 시청" : "게임 플레이";
    return {
      action: "hold",
      mood: "waiting",
      reason: `${label} 중이라 방해하지 않도록 보류했어요. 틈새 순간에 뾱 알려드릴게요!`,
      shouldShowCharacter: false,
      nextRetryMinutes: computeBackoffMinutes(settings.backoffMinutes, item.remindCount),
    };
  }

  // 8. Gap moment or normal delivery -> POP!
  const isGap = contextMode === "home";
  const delayNote =
    settings.minDelayMinutes > 0 && item.grade !== "A"
      ? ` (이중 노출 방지 ${settings.minDelayMinutes}분 지연 규칙 적용)`
      : "";
  return {
    action: "show",
    mood: item.grade === "A" ? "urgent" : "pop",
    reason: isGap
      ? `홈 복귀 틈새 순간을 감지해 ${GRADE_META[item.grade].label} 알림을 뾱 전달해요.`
      : `${GRADE_META[item.grade].label} 알림이 도착해 캐릭터가 부드럽게 알려드려요.${delayNote}`,
    shouldShowCharacter: true,
    nextRetryMinutes: null,
  };
}

/** Exponential-capped backoff so repeated reminders never nag aggressively */
export function computeBackoffMinutes(baseMinutes: number, remindCount: number): number {
  const safeBase = Math.max(5, baseMinutes);
  const multiplier = Math.min(4, Math.pow(1.5, Math.max(0, remindCount)));
  return Math.min(180, Math.round(safeBase * multiplier));
}

/** Masks body/title cleanly when sensitive OTP, secure app, or hidePreview is active */
export function getDisplayContent(
  item: Pick<BbokReminderItem, "title" | "body" | "isSensitive" | "isSecureApp" | "appLabel">,
  settings: Pick<BbokSettingsData, "maskSensitive" | "hidePreview" | "secureApps">,
  revealed = false,
): { title: string; body: string; masked: boolean; maskReason: string | null } {
  if (revealed) {
    return { title: item.title, body: item.body, masked: false, maskReason: null };
  }

  const containsOtp = item.isSensitive || hasSensitiveCode(`${item.title} ${item.body}`);
  const secureApp = item.isSecureApp || isSecureAppLabel(item.appLabel, settings.secureApps);

  if (settings.maskSensitive && (containsOtp || secureApp)) {
    return {
      title: secureApp ? `${item.appLabel} 알림 도착` : item.title,
      body: "민감한 정보(인증번호·금융 내용)가 보호되고 있어요. 눌러서 확인하세요.",
      masked: true,
      maskReason: secureApp ? "금융·보안 앱 보호" : "인증번호 자동 가림",
    };
  }

  if (settings.hidePreview) {
    return {
      title: item.title,
      body: "미리보기 숨김이 켜져 있어요. 열기를 눌러 내용을 확인하세요.",
      masked: true,
      maskReason: "미리보기 숨김",
    };
  }

  return { title: item.title, body: item.body, masked: false, maskReason: null };
}

export interface DashboardStats {
  unreadCount: number;
  waitingCount: number;
  missedTotal: number;
  urgentCount: number;
  todayCompletedCount: number;
  totalActiveCount: number;
}

/** Accurately counts missed items and strictly TODAY's completed items (fixes HISTORY.md date-mixing bug) */
export function computeDashboardStats(items: BbokReminderItem[], now: Date = new Date()): DashboardStats {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let unreadCount = 0;
  let waitingCount = 0;
  let urgentCount = 0;
  let todayCompletedCount = 0;

  for (const item of items) {
    if (item.state === "unread") {
      unreadCount += 1;
      if (item.grade === "A") urgentCount += 1;
    } else if (item.state === "waiting") {
      waitingCount += 1;
      if (item.grade === "A") urgentCount += 1;
    } else if (item.state === "done" && item.completedAt) {
      const doneMs = new Date(item.completedAt).getTime();
      if (!Number.isNaN(doneMs) && doneMs >= startOfToday) {
        todayCompletedCount += 1;
      }
    }
  }

  return {
    unreadCount,
    waitingCount,
    missedTotal: unreadCount + waitingCount,
    urgentCount,
    todayCompletedCount,
    totalActiveCount: items.filter((i) => i.state !== "done").length,
  };
}

/** Sorts active inbox items by priority grade (A->D) then recency */
export function sortInboxItems(items: BbokReminderItem[]): BbokReminderItem[] {
  return [...items].sort((a, b) => {
    // Done items go to the bottom
    if (a.state === "done" && b.state !== "done") return 1;
    if (a.state !== "done" && b.state === "done") return -1;
    const rankDiff = GRADE_META[b.grade].rank - GRADE_META[a.grade].rank;
    if (rankDiff !== 0) return rankDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/** Determines the mascot's current live mood on Home based on stats & DND */
export function resolveHomeMood(stats: DashboardStats, settings: BbokSettingsData, now: Date = new Date()): CharacterMood {
  if (isWithinDnd(settings, now)) return "dnd";
  if (stats.urgentCount > 0) return "urgent";
  if (stats.unreadCount > 0) return "pop";
  if (stats.waitingCount > 0) return "waiting";
  if (stats.todayCompletedCount > 0) return "celebrate";
  return "idle";
}

/** Personality-driven reactive Korean dialogues for every state */
export function getCharacterDialogue(
  personality: CharacterPersonality,
  mood: CharacterMood,
  name: string,
  stats?: Pick<DashboardStats, "unreadCount" | "waitingCount" | "todayCompletedCount">,
): string {
  const missed = (stats?.unreadCount ?? 0) + (stats?.waitingCount ?? 0);
  const done = stats?.todayCompletedCount ?? 0;

  const bank: Record<CharacterPersonality, Record<CharacterMood, string>> = {
    friendly: {
      idle: `안녕! ${name}가 조용히 지켜보고 있어요. 중요한 알림이 오면 뾱 알려줄게요.`,
      pop: missed > 0 ? `잠깐 틈이 났네요! 놓친 알림 ${missed}개를 챙겨왔어요.` : `뾱! 방금 새 알림이 도착했어요. 같이 확인해 볼까요?`,
      urgent: `앗, 꼭 확인해야 할 긴급 알림이 있어요! 지금 바로 살펴볼까요?`,
      waiting: `집중을 방해하지 않게 조용히 모아두고 있어요. 여유될 때 불러주세요.`,
      dnd: `지금은 방해금지 시간이에요. 푹 쉬세요, 알림은 제가 잘 맡아둘게요.`,
      celebrate: done > 0 ? `오늘 알림 ${done}건을 모두 정리했어요! 정말 개운하죠?` : `놓친 알림이 하나도 없어요! 마음 편한 하루 보내세요.`,
    },
    calm: {
      idle: `${name} 대기 중입니다. 중요 알림이 도착하면 방해되지 않는 순간에 안내하겠습니다.`,
      pop: missed > 0 ? `미확인·대기 알림 ${missed}건이 정리되어 있습니다. 지금 확인하시겠습니까?` : `중요 알림이 도착했습니다. 요약을 확인해 주세요.`,
      urgent: `긴급(A) 등급 알림이 감지되었습니다. 우선 확인을 권장합니다.`,
      waiting: `현재 집중 보류 상태입니다. 다음 틈새 시점에 한 번에 전달하겠습니다.`,
      dnd: `방해금지 규칙이 활성 상태입니다. 종료 시각 이후 미확인 알림을 안내합니다.`,
      celebrate: done > 0 ? `금일 처리 완료 ${done}건, 남은 미확인 알림은 0건입니다.` : `모든 알림이 정돈되었습니다.`,
    },
    energetic: {
      idle: `준비 완료! ${name}는 언제든 뾱 튀어나갈 준비가 돼 있어요!`,
      pop: missed > 0 ? `뾱뾱! 놓친 알림 ${missed}개 발견! 지금 같이 싹 처리해 버려요!` : `짜잔! 따끈따끈한 중요 알림이 왔어요!`,
      urgent: `비상비상! 긴급 알림이에요! 놓치기 전에 얼른 열어봐요!`,
      waiting: `열심히 집중 중이시군요! 끝날 때까지 제가 꾹 참고 기다릴게요!`,
      dnd: `쉿! 지금은 휴식 타임~ 방해금지가 풀릴 때까지 조용히 충전할게요!`,
      celebrate: done > 0 ? `와아! 오늘 ${done}개나 해치웠어요! 완벽한 알림 마스터!` : `클린 인박스 달성! 오늘 컨디션 최고예요!`,
    },
    minimal: {
      idle: `대기 중 · 놓친 알림 없음`,
      pop: missed > 0 ? `놓친 알림 ${missed}건 · 확인 필요` : `새 중요 알림 도착`,
      urgent: `긴급 알림 도착 · 즉시 확인`,
      waiting: `집중 중 보류 · 틈새 전달 대기`,
      dnd: `방해금지 활성 · 표시 보류`,
      celebrate: done > 0 ? `오늘 ${done}건 완료 · 잔여 0건` : `모두 확인 완료`,
    },
    tsundere: {
      idle: `딱히 네 알림을 기다리는 건 아냐. ${name}가 그냥 심심해서 지켜보는 거라고.`,
      pop: missed > 0 ? `흥, 깜빡할까 봐 놓친 알림 ${missed}개 모아왔어. 늦기 전에 빨리 봐!` : `별건 아니고 새 알림이 왔길래 알려주는 거야. 감사히 봐.`,
      urgent: `야, 이건 진짜 급한 거잖아! 지금 당장 안 보면 나중에 후회한다?`,
      waiting: `열심히 집중하는 것 같아서 일부러 참아주고 있어. 끝나면 챙겨줄게.`,
      dnd: `방해금지라 조용히 있을게. 푹 자둬, 내일 내가 다 챙겨줄 테니까.`,
      celebrate: done > 0 ? `오늘 ${done}개 다 끝냈네? 뭐, 꽤 잘했어. 이 정도는 기본이지!` : `놓친 알림이 하나도 없네. 의외로 꼼꼼하잖아?`,
    },
    poetic: {
      idle: `${name}가 잔잔한 바람처럼 곁에 머물고 있어요. 소중한 소식이 오면 살며시 전할게요.`,
      pop: missed > 0 ? `잠시 숨 고르는 틈에, 놓쳐둔 작은 쪽지 ${missed}장을 가지런히 놓아두었어요.` : `고요한 여백 위로 새로운 소식 하나가 살며시 내려앉았어요.`,
      urgent: `지금 꼭 마주해야 할 반짝이는 소식이 도착했어요. 잠깐 시선을 머물러 주세요.`,
      waiting: `당신의 몰입을 깨뜨리지 않도록, 알림들을 구름 속에 포근히 접어두고 있어요.`,
      dnd: `고요한 밤의 시간이에요. 깊은 쉼을 지키며 알림은 새벽녘까지 안고 있을게요.`,
      celebrate: done > 0 ? `오늘의 쪽지 ${done}장을 모두 매듭지었어요. 가벼워진 마음으로 쉬어가세요.` : `마음의 책상이 말끔히 비워졌어요. 평온한 시간 보내세요.`,
    },
  };

  return bank[personality][mood];
}

export function getPokeReaction(personality: CharacterPersonality, name: string, index: number): string {
  const lines: Record<CharacterPersonality, string[]> = {
    friendly: [
      `간지러워요! ${name}는 오늘도 중요한 알림만 쏙쏙 골라줄게요.`,
      `방해될 땐 절대 안 튀어나가요. 눈치 빠른 게 제 특기거든요!`,
      `원래 앱의 알림은 건드리지 않으니까 안심하세요.`,
    ],
    calm: [
      `${name} 정상 작동 중입니다. 설정된 틈새 규칙을 준수합니다.`,
      `금융·보안 앱 사용 중에는 자동으로 숨김 처리됩니다.`,
      `인증번호가 포함된 메시지는 자동으로 마스킹 보호됩니다.`,
    ],
    energetic: [
      `뾱! 부르셨어요? 오늘도 놓치는 일 없게 도와드릴게요!`,
      `캐릭터 스튜디오에서 모자랑 날개도 바꿔 입혀주세요!`,
      `체험 모드에서 저를 이리저리 끌어다 옮겨보실래요?`,
    ],
    minimal: [
      `${name} · 정상 대기`,
      `틈새 전달 · 민감 정보 보호 활성`,
      `원본 알림 유지 중`,
    ],
    tsundere: [
      `자꾸 찌르지 마! ...알았어, 놓친 알림 없게 ${name}가 잘 보고 있다고.`,
      `영상 볼 때 방해하면 싫어할 거잖아. 그래서 눈치껏 기다려주는 거야.`,
      `인증번호는 몰래 안 보이게 가려뒀어. 칭찬해도 돼.`,
    ],
    poetic: [
      `살며시 두드려 주셨군요. ${name}는 오늘도 당신의 틈새를 지키고 있어요.`,
      `서두르지 않아도 괜찮아요. 중요한 소식은 잃어버리지 않게 고이 모아둘게요.`,
      `원래 앱의 알림은 그 자리에 두고, 저는 부드러운 메아리만 전해드릴게요.`,
    ],
  };
  const arr = lines[personality];
  return arr[Math.abs(index) % arr.length]!;
}

export function formatRelativeTime(isoDate: string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs)) return "";
  if (diffMs < 0) {
    const aheadMin = Math.ceil(Math.abs(diffMs) / 60_000);
    if (aheadMin < 60) return `${aheadMin}분 뒤 예정`;
    const aheadHr = Math.floor(aheadMin / 60);
    if (aheadHr < 24) return `${aheadHr}시간 뒤 예정`;
    return `${Math.floor(aheadHr / 24)}일 뒤 예정`;
  }
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  return `${Math.floor(hr / 24)}일 전`;
}
