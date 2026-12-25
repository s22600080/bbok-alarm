import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  computeBackoffMinutes,
  computeDashboardStats,
  evaluateDelivery,
  getCharacterDialogue,
  getDisplayContent,
  hasSensitiveCode,
  isWithinDnd,
  type BbokReminderItem,
} from "../shared/bbok-engine";
import {
  DEFAULT_PARTS,
  applyMoodToParts,
  hexToHsl,
  hslToHex,
  sanitizeParts,
} from "../shared/bbok-parts";

describe("Bbok Alarm domain engine", () => {
  it("detects Korean and English OTP/verification codes accurately", () => {
    expect(hasSensitiveCode("인증번호 482910을 입력하세요")).toBe(true);
    expect(hasSensitiveCode("Your verification code is 123456")).toBe(true);
    expect(hasSensitiveCode("OTP login request")).toBe(true);
    expect(hasSensitiveCode("내일 회의 몇 시야?")).toBe(false);
  });

  it("handles overnight and daytime DND windows accurately", () => {
    const overnight = { dndEnabled: true, dndStart: "23:00", dndEnd: "07:30" };
    expect(isWithinDnd(overnight, new Date(2026, 11, 25, 23, 30))).toBe(true);
    expect(isWithinDnd(overnight, new Date(2026, 11, 25, 6, 45))).toBe(true);
    expect(isWithinDnd(overnight, new Date(2026, 11, 25, 14, 0))).toBe(false);
    expect(isWithinDnd({ ...overnight, dndEnabled: false }, new Date(2026, 11, 25, 23, 30))).toBe(false);
  });

  it("evaluates delivery decisions honoring finance hiding, video holding, DND urgent override, and grade D quiet inbox", () => {
    const baseItem = { appLabel: "메신저", grade: "B" as const, remindCount: 0, isSecureApp: false };

    // Finance app hides character when hideInSecureApps is true
    const finDecision = evaluateDelivery(baseItem, DEFAULT_SETTINGS, "finance", new Date(2026, 11, 25, 14, 0));
    expect(finDecision.action).toBe("hide_secure");
    expect(finDecision.shouldShowCharacter).toBe(false);

    // Video watching holds Grade B when holdInDistracting is true
    const vidDecision = evaluateDelivery(baseItem, DEFAULT_SETTINGS, "video", new Date(2026, 11, 25, 14, 0));
    expect(vidDecision.action).toBe("hold");
    expect(vidDecision.shouldShowCharacter).toBe(false);

    // Video watching allows Grade A urgent
    const urgentVid = evaluateDelivery(
      { ...baseItem, grade: "A" },
      DEFAULT_SETTINGS,
      "video",
      new Date(2026, 11, 25, 14, 0),
    );
    expect(urgentVid.action).toBe("show");
    expect(urgentVid.mood).toBe("urgent");

    // Grade D promotion stays quietly in inbox
    const promo = evaluateDelivery(
      { ...baseItem, grade: "D" },
      DEFAULT_SETTINGS,
      "home",
      new Date(2026, 11, 25, 14, 0),
    );
    expect(promo.action).toBe("quiet_inbox");
    expect(promo.shouldShowCharacter).toBe(false);

    // DND holds Grade B but allows Grade A when dndAllowUrgent is enabled
    const dndSettings = { ...DEFAULT_SETTINGS, dndEnabled: true, dndStart: "23:00", dndEnd: "07:30", dndAllowUrgent: true };
    const dndB = evaluateDelivery(baseItem, dndSettings, "home", new Date(2026, 11, 25, 23, 45));
    expect(dndB.action).toBe("hold");
    expect(dndB.mood).toBe("dnd");

    const dndA = evaluateDelivery({ ...baseItem, grade: "A" }, dndSettings, "home", new Date(2026, 11, 25, 23, 45));
    expect(dndA.action).toBe("show");
    expect(dndA.shouldShowCharacter).toBe(true);
  });

  it("masks OTP, financial apps, and hidePreview properly and reveals on explicit request", () => {
    const otpItem = {
      appLabel: "카카오뱅크",
      title: "본인 확인",
      body: "인증번호 482910",
      isSensitive: true,
      isSecureApp: true,
    };
    const masked = getDisplayContent(otpItem, DEFAULT_SETTINGS, false);
    expect(masked.masked).toBe(true);
    expect(masked.body).not.toContain("482910");

    const revealed = getDisplayContent(otpItem, DEFAULT_SETTINGS, true);
    expect(revealed.masked).toBe(false);
    expect(revealed.body).toContain("482910");

    const normalItem = {
      appLabel: "메신저",
      title: "민수",
      body: "회의 몇 시야?",
      isSensitive: false,
      isSecureApp: false,
    };
    const hiddenPreview = getDisplayContent(normalItem, { ...DEFAULT_SETTINGS, hidePreview: true }, false);
    expect(hiddenPreview.masked).toBe(true);
    expect(hiddenPreview.body).not.toContain("회의");
  });

  it("counts strictly TODAY's completed reminders without mixing yesterday's items", () => {
    const now = new Date(2026, 11, 25, 15, 0, 0);
    const yesterday = new Date(2026, 11, 24, 18, 0, 0).toISOString();
    const today = new Date(2026, 11, 25, 10, 0, 0).toISOString();

    const makeItem = (id: number, state: BbokReminderItem["state"], completedAt: string | null): BbokReminderItem => ({
      id,
      appLabel: "메신저",
      appCategory: "messenger",
      title: `Item ${id}`,
      body: "",
      grade: "B",
      state,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: null,
      snoozedUntil: null,
      repeatRule: "none",
      remindCount: 0,
      duplicateCount: 1,
      completedAt,
      createdAt: today,
      updatedAt: today,
    });

    const stats = computeDashboardStats(
      [
        makeItem(1, "unread", null),
        makeItem(2, "waiting", null),
        makeItem(3, "done", today),
        makeItem(4, "done", yesterday),
      ],
      now,
    );
    expect(stats.unreadCount).toBe(1);
    expect(stats.waitingCount).toBe(1);
    expect(stats.missedTotal).toBe(2);
    expect(stats.todayCompletedCount).toBe(1);
  });

  it("caps exponential backoff and sanitizes invalid character parts safely", () => {
    expect(computeBackoffMinutes(15, 0)).toBe(15);
    expect(computeBackoffMinutes(15, 2)).toBe(34);
    expect(computeBackoffMinutes(60, 10)).toBe(180);

    const safe = sanitizeParts({ shape: "invalid_shape", color: "not-hex", stks: 99 });
    expect(safe.shape).toBe(DEFAULT_PARTS.shape);
    expect(safe.color).toBe(DEFAULT_PARTS.color);
    expect(safe.stks).toBe(2.0);

    const dndParts = applyMoodToParts(DEFAULT_PARTS, "dnd");
    expect(dndParts.eyes).toBe("sleepy");

    const hex = hslToHex(263, 52, 80);
    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(hexToHsl(hex).h).toBeGreaterThan(250);

    const line = getCharacterDialogue("friendly", "pop", "뾱이", {
      unreadCount: 2,
      waitingCount: 1,
      todayCompletedCount: 0,
    });
    expect(line).toContain("3개");

    const expanded = sanitizeParts({ eyes: "curious", mouth: "smirk" });
    expect(expanded.eyes).toBe("curious");
    expect(expanded.mouth).toBe("smirk");

    const tsundereLine = getCharacterDialogue("tsundere", "pop", "새침냥", {
      unreadCount: 2,
      waitingCount: 0,
      todayCompletedCount: 0,
    });
    expect(tsundereLine).toContain("2개");

    const poeticLine = getCharacterDialogue("poetic", "dnd", "달빛시인");
    expect(poeticLine).toContain("밤");
  });
});
