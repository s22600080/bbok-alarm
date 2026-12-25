import { z } from "zod";
import {
  getSessionCookieName,
  getSessionCookieOptions,
} from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  addOwnerActivityLog,
  createOwnerReminder,
  deleteAllOwnerReminders,
  deleteOwnerReminder,
  ensureOwnerBootstrap,
  listOwnerActivityLogs,
  restoreOwnerSampleReminders,
  updateOwnerProfile,
  updateOwnerReminder,
  updateOwnerSettings,
} from "./db";
import { evaluateDelivery } from "../shared/bbok-engine";
import { sanitizeParts } from "../shared/bbok-parts";

const deviceKeySchema = z
  .string()
  .trim()
  .min(4)
  .max(96)
  .regex(/^[a-zA-Z0-9_-]+$/);

function resolveOwnerKey(userId: number | undefined, deviceKey: string): string {
  return userId ? `user:${userId}` : `device:${deviceKey}`;
}

const appCategorySchema = z.enum([
  "messenger",
  "mail",
  "calendar",
  "call",
  "delivery",
  "todo",
  "promo",
  "finance",
]);

const priorityGradeSchema = z.enum(["A", "B", "C", "D"]);
const reminderStateSchema = z.enum(["unread", "read", "waiting", "done"]);
const repeatRuleSchema = z.enum(["none", "daily", "weekdays", "weekly"]);
const personalitySchema = z.enum([
  "friendly",
  "calm",
  "energetic",
  "minimal",
  "tsundere",
  "poetic",
]);
const contextModeSchema = z.enum(["home", "chat", "video", "game", "finance"]);

const partsSchema = z.object({
  shape: z.string(),
  color: z.string(),
  color2: z.string(),
  accent: z.string(),
  pattern: z.string(),
  eyes: z.string(),
  mouth: z.string(),
  cheeks: z.string(),
  face: z.string(),
  neck: z.string(),
  fx: z.string(),
  ears: z.string(),
  top: z.string(),
  wings: z.string(),
  sticker: z.string(),
  stkx: z.number(),
  stky: z.number(),
  stks: z.number(),
  stkr: z.number(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return { success: true } as const;
    }),
  }),

  bbok: router({
    bootstrap: publicProcedure
      .input(z.object({ deviceKey: deviceKeySchema }))
      .query(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        return ensureOwnerBootstrap(ownerKey);
      }),

    updateProfile: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          characterName: z.string().trim().min(1).max(32).optional(),
          personality: personalitySchema.optional(),
          parts: partsSchema.optional(),
          spotX: z.number().min(0).max(500).optional(),
          spotY: z.number().min(0).max(900).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        return updateOwnerProfile(ownerKey, {
          characterName: input.characterName,
          personality: input.personality,
          parts: input.parts ? sanitizeParts(input.parts) : undefined,
          spotX: input.spotX,
          spotY: input.spotY,
        });
      }),

    updateSettings: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          overlayEnabled: z.boolean().optional(),
          gapDeliveryEnabled: z.boolean().optional(),
          minDelayMinutes: z.number().int().min(0).max(30).optional(),
          backoffMinutes: z.number().int().min(5).max(120).optional(),
          maxReminders: z.number().int().min(1).max(10).optional(),
          minOverlayGrade: z.enum(["A", "B", "C"]).optional(),
          dndEnabled: z.boolean().optional(),
          dndStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
          dndEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
          dndAllowUrgent: z.boolean().optional(),
          holdInDistracting: z.boolean().optional(),
          hideInSecureApps: z.boolean().optional(),
          maskSensitive: z.boolean().optional(),
          hidePreview: z.boolean().optional(),
          keepOriginalNotice: z.boolean().optional(),
          retentionDays: z.number().int().min(1).max(90).optional(),
          blockedApps: z.array(z.string().trim().min(1).max(60)).optional(),
          secureApps: z.array(z.string().trim().min(1).max(60)).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const { deviceKey: _ignored, ...patch } = input;
        return updateOwnerSettings(ownerKey, patch);
      }),

    createReminder: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          appLabel: z.string().trim().min(1).max(60),
          appCategory: appCategorySchema,
          title: z.string().trim().min(1).max(160),
          body: z.string().trim().max(1000).default(""),
          grade: priorityGradeSchema,
          isSensitive: z.boolean().optional(),
          isSecureApp: z.boolean().optional(),
          scheduledFor: z.string().datetime().nullable().optional(),
          repeatRule: repeatRuleSchema.optional(),
          contextMode: contextModeSchema.default("home"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const reminder = await createOwnerReminder(ownerKey, input);
        const { settings } = await ensureOwnerBootstrap(ownerKey);
        const decision = evaluateDelivery(reminder, settings, input.contextMode, new Date());
        const log = await addOwnerActivityLog(ownerKey, {
          reminderId: reminder.id,
          eventType: decision.action,
          contextMode: input.contextMode,
          reason: decision.reason,
        });
        return { reminder, decision, log };
      }),

    updateReminder: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          id: z.number().int().positive(),
          appLabel: z.string().trim().min(1).max(60).optional(),
          appCategory: appCategorySchema.optional(),
          title: z.string().trim().min(1).max(160).optional(),
          body: z.string().trim().max(1000).optional(),
          grade: priorityGradeSchema.optional(),
          state: reminderStateSchema.optional(),
          isSensitive: z.boolean().optional(),
          isSecureApp: z.boolean().optional(),
          scheduledFor: z.string().datetime().nullable().optional(),
          snoozedUntil: z.string().datetime().nullable().optional(),
          repeatRule: repeatRuleSchema.optional(),
          contextMode: contextModeSchema.default("home"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const { deviceKey: _d, id, contextMode, ...patch } = input;
        const updated = await updateOwnerReminder(ownerKey, id, patch);
        if (updated && patch.state) {
          const eventMap = {
            read: "opened",
            waiting: "snoozed",
            done: "completed",
            unread: "show",
          } as const;
          await addOwnerActivityLog(ownerKey, {
            reminderId: updated.id,
            eventType: eventMap[patch.state],
            contextMode,
            reason:
              patch.state === "done"
                ? `${updated.appLabel} 알림을 완료 처리했어요.`
                : patch.state === "waiting"
                  ? `${updated.appLabel} 알림을 나중에 다시 보기로 미뤘어요.`
                  : `${updated.appLabel} 알림을 열어 확인했어요.`,
          });
        }
        return updated;
      }),

    snoozeReminder: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          id: z.number().int().positive(),
          minutes: z.number().int().min(1).max(1440),
          contextMode: contextModeSchema.default("home"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const target = new Date(Date.now() + input.minutes * 60_000).toISOString();
        const updated = await updateOwnerReminder(ownerKey, input.id, {
          state: "waiting",
          snoozedUntil: target,
        });
        if (updated) {
          await addOwnerActivityLog(ownerKey, {
            reminderId: updated.id,
            eventType: "snoozed",
            contextMode: input.contextMode,
            reason: `${updated.appLabel} 알림을 ${input.minutes}분 뒤 틈새 순간에 다시 알려드릴게요.`,
          });
        }
        return updated;
      }),

    deleteReminder: publicProcedure
      .input(z.object({ deviceKey: deviceKeySchema, id: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const deleted = await deleteOwnerReminder(ownerKey, input.id);
        return { deleted };
      }),

    deleteAllReminders: publicProcedure
      .input(z.object({ deviceKey: deviceKeySchema }))
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        await deleteAllOwnerReminders(ownerKey);
        return { cleared: true };
      }),

    restoreSamples: publicProcedure
      .input(z.object({ deviceKey: deviceKeySchema }))
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const reminders = await restoreOwnerSampleReminders(ownerKey);
        return { reminders };
      }),

    triggerGapMoment: publicProcedure
      .input(
        z.object({
          deviceKey: deviceKeySchema,
          contextMode: contextModeSchema.default("home"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        const data = await ensureOwnerBootstrap(ownerKey);
        const pending = data.reminders.filter((r) => r.state === "unread" || r.state === "waiting");
        if (pending.length === 0) {
          const log = await addOwnerActivityLog(ownerKey, {
            reminderId: null,
            eventType: "gap_flush",
            contextMode: input.contextMode,
            reason: "틈새 순간을 확인했지만 대기 중인 놓친 알림이 없어요.",
          });
          return {
            deliveredCount: 0,
            decision: {
              action: "quiet_inbox" as const,
              mood: "idle" as const,
              reason: "대기 중인 알림이 없어 캐릭터가 조용히 쉬고 있어요.",
              shouldShowCharacter: false,
              nextRetryMinutes: null,
            },
            log,
          };
        }

        // Evaluate the highest-priority pending reminder
        const sorted = [...pending].sort((a, b) => a.grade.localeCompare(b.grade));
        const topItem = sorted[0]!;
        const decision = evaluateDelivery(topItem, data.settings, input.contextMode, new Date());
        if (decision.shouldShowCharacter) {
          await updateOwnerReminder(ownerKey, topItem.id, {
            remindCount: topItem.remindCount + 1,
          });
        }
        const log = await addOwnerActivityLog(ownerKey, {
          reminderId: topItem.id,
          eventType: decision.shouldShowCharacter ? "gap_flush" : decision.action,
          contextMode: input.contextMode,
          reason: decision.shouldShowCharacter
            ? `틈새 순간 감지! 대기 중이던 ${pending.length}건(대표: ${topItem.appLabel})을 캐릭터로 한 번에 안내해요.`
            : decision.reason,
        });

        return {
          deliveredCount: decision.shouldShowCharacter ? pending.length : 0,
          decision,
          log,
        };
      }),

    listLogs: publicProcedure
      .input(z.object({ deviceKey: deviceKeySchema }))
      .query(async ({ ctx, input }) => {
        const ownerKey = resolveOwnerKey(ctx.user?.id, input.deviceKey);
        return listOwnerActivityLogs(ownerKey, 30);
      }),
  }),
});

export type AppRouter = typeof appRouter;
