import { afterAll, describe, expect, it } from "vitest";
import { appRouter } from "../server/routers";
import { closeDb } from "../server/db";
import type { TrpcContext } from "../server/_core/context";
import { DEFAULT_PARTS } from "../shared/bbok-parts";

function createTestCaller() {
  const ctx: TrpcContext = {
    user: null,
    req: {} as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
  return appRouter.createCaller(ctx);
}

describe("bbok tRPC router persistence", () => {
  const deviceKey = `test_device_${Date.now()}`;

  afterAll(async () => {
    await closeDb();
  });

  it("bootstraps one-time sample data and preserves user edits across reloads", async () => {
    const caller = createTestCaller();

    const first = await caller.bbok.bootstrap({ deviceKey });
    expect(first.profile.characterName).toBe("뾱이");
    expect(first.reminders.length).toBeGreaterThanOrEqual(5);

    // Update character profile & overlay spot
    const updatedProfile = await caller.bbok.updateProfile({
      deviceKey,
      characterName: "새싹뾱",
      personality: "tsundere",
      parts: {
        ...DEFAULT_PARTS,
        shape: "cloud",
        eyes: "curious",
        mouth: "smirk",
        top: "sprout",
        color: "#B7C8A1",
      },
      spotX: 48,
      spotY: 160,
    });
    expect(updatedProfile.characterName).toBe("새싹뾱");
    expect(updatedProfile.personality).toBe("tsundere");
    expect(updatedProfile.parts.eyes).toBe("curious");
    expect(updatedProfile.parts.mouth).toBe("smirk");
    expect(updatedProfile.spotX).toBe(48);

    // Update DND & privacy settings
    const updatedSettings = await caller.bbok.updateSettings({
      deviceKey,
      dndEnabled: true,
      dndStart: "00:00",
      dndEnd: "00:00",
      hidePreview: true,
      backoffMinutes: 30,
    });
    expect(updatedSettings.dndEnabled).toBe(true);
    expect(updatedSettings.hidePreview).toBe(true);
    expect(updatedSettings.backoffMinutes).toBe(30);

    // Create a Grade B reminder during full-day DND -> held, not shown
    const created = await caller.bbok.createReminder({
      deviceKey,
      appLabel: "메신저",
      appCategory: "messenger",
      title: "테스트 메시지",
      body: "인증번호 112233",
      grade: "B",
      contextMode: "home",
    });
    expect(created.reminder.isSensitive).toBe(true);
    expect(created.decision.action).toBe("hold");

    // Snooze & Complete transition
    const snoozed = await caller.bbok.snoozeReminder({
      deviceKey,
      id: created.reminder.id,
      minutes: 15,
      contextMode: "home",
    });
    expect(snoozed?.state).toBe("waiting");
    expect(snoozed?.snoozedUntil).not.toBeNull();

    const completed = await caller.bbok.updateReminder({
      deviceKey,
      id: created.reminder.id,
      state: "done",
    });
    expect(completed?.state).toBe("done");
    expect(completed?.completedAt).not.toBeNull();

    // Delete all reminders and verify re-bootstrap does NOT overwrite user deletion with seed data
    await caller.bbok.deleteAllReminders({ deviceKey });
    const afterReload = await caller.bbok.bootstrap({ deviceKey });
    expect(afterReload.reminders.length).toBe(0);
    expect(afterReload.profile.characterName).toBe("새싹뾱");
    expect(afterReload.settings.hidePreview).toBe(true);
  });
});
