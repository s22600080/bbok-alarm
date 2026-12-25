import { and, desc, eq } from "drizzle-orm";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  bbokActivityLogs,
  bbokProfiles,
  bbokReminders,
  bbokSettings,
  InsertUser,
  users,
  type BbokActivityLogRow,
  type BbokProfileRow,
  type BbokReminderRow,
  type BbokSettingsRow,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import {
  DEFAULT_SETTINGS,
  hasSensitiveCode,
  isSecureAppLabel,
  type AppCategory,
  type BbokReminderItem,
  type BbokSettingsData,
  type OverlayContextMode,
  type PriorityGrade,
  type ReminderState,
  type RepeatRule,
} from "../shared/bbok-engine";
import {
  DEFAULT_PARTS,
  sanitizeParts,
  type CharacterParts,
  type CharacterPersonality,
} from "../shared/bbok-parts";

let _pool: mysql.Pool | null = null;
let _db: MySql2Database | null = null;

function createPool(dsn: string): mysql.Pool {
  return mysql.createPool({
    uri: dsn,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 240_000,
    enableKeepAlive: true,
    waitForConnections: true,
  });
}

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = createPool(process.env.DATABASE_URL);
      _db = drizzle(_pool);
    } catch {
      console.warn("[Database] Failed to connect");
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

export async function closeDb() {
  if (_pool) {
    await _pool.end();
    _pool = null;
    _db = null;
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user");
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ---------- Bbok Alarm Domain Serialization ----------

export interface SerializedProfile {
  ownerKey: string;
  characterName: string;
  personality: CharacterPersonality;
  parts: CharacterParts;
  spotX: number;
  spotY: number;
}

function serializeProfile(row: BbokProfileRow): SerializedProfile {
  let parsedParts: unknown = DEFAULT_PARTS;
  try {
    parsedParts = JSON.parse(row.partsJson);
  } catch {
    parsedParts = DEFAULT_PARTS;
  }
  return {
    ownerKey: row.ownerKey,
    characterName: row.characterName,
    personality: row.personality,
    parts: sanitizeParts(parsedParts),
    spotX: row.spotX,
    spotY: row.spotY,
  };
}

function parseJsonStringArray(raw: string, fallback: string[]): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    }
  } catch {
    // ignore malformed json
  }
  return fallback;
}

function serializeSettings(row: BbokSettingsRow): BbokSettingsData {
  return {
    overlayEnabled: row.overlayEnabled,
    gapDeliveryEnabled: row.gapDeliveryEnabled,
    minDelayMinutes: row.minDelayMinutes,
    backoffMinutes: row.backoffMinutes,
    maxReminders: row.maxReminders,
    minOverlayGrade: row.minOverlayGrade,
    dndEnabled: row.dndEnabled,
    dndStart: row.dndStart,
    dndEnd: row.dndEnd,
    dndAllowUrgent: row.dndAllowUrgent,
    holdInDistracting: row.holdInDistracting,
    hideInSecureApps: row.hideInSecureApps,
    maskSensitive: row.maskSensitive,
    hidePreview: row.hidePreview,
    keepOriginalNotice: row.keepOriginalNotice,
    retentionDays: row.retentionDays,
    blockedApps: parseJsonStringArray(row.blockedAppsJson, []),
    secureApps: parseJsonStringArray(row.secureAppsJson, DEFAULT_SETTINGS.secureApps),
  };
}

function serializeReminder(row: BbokReminderRow): BbokReminderItem {
  return {
    id: row.id,
    appLabel: row.appLabel,
    appCategory: row.appCategory,
    title: row.title,
    body: row.body,
    grade: row.grade,
    state: row.state,
    isSensitive: row.isSensitive,
    isSecureApp: row.isSecureApp,
    scheduledFor: row.scheduledFor ? row.scheduledFor.toISOString() : null,
    snoozedUntil: row.snoozedUntil ? row.snoozedUntil.toISOString() : null,
    repeatRule: row.repeatRule,
    remindCount: row.remindCount,
    duplicateCount: row.duplicateCount,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export interface SerializedActivityLog {
  id: number;
  reminderId: number | null;
  eventType: BbokActivityLogRow["eventType"];
  contextMode: OverlayContextMode;
  reason: string;
  createdAt: string;
}

function serializeLog(row: BbokActivityLogRow): SerializedActivityLog {
  return {
    id: row.id,
    reminderId: row.reminderId ?? null,
    eventType: row.eventType,
    contextMode: row.contextMode,
    reason: row.reason,
    createdAt: row.createdAt.toISOString(),
  };
}

// ---------- Initial One-Time Sample Seed ----------

function buildSampleReminders(ownerKey: string, now: Date) {
  const minAgo = (m: number) => new Date(now.getTime() - m * 60_000);
  const minAhead = (m: number) => new Date(now.getTime() + m * 60_000);

  return [
    {
      ownerKey,
      appLabel: "메신저",
      appCategory: "messenger" as AppCategory,
      title: "민수",
      body: "내일 회의 몇 시야? 발표 자료도 같이 보내줘!",
      grade: "B" as PriorityGrade,
      state: "unread" as ReminderState,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: null,
      snoozedUntil: null,
      repeatRule: "none" as RepeatRule,
      remindCount: 1,
      duplicateCount: 2,
      completedAt: null,
      createdAt: minAgo(6),
    },
    {
      ownerKey,
      appLabel: "캘린더",
      appCategory: "calendar" as AppCategory,
      title: "팀 주간 스프린트 리뷰",
      body: "30분 뒤 시작 · 회의실 B 또는 화상 링크로 입장해 주세요.",
      grade: "A" as PriorityGrade,
      state: "unread" as ReminderState,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: minAhead(30),
      snoozedUntil: null,
      repeatRule: "weekly" as RepeatRule,
      remindCount: 0,
      duplicateCount: 1,
      completedAt: null,
      createdAt: minAgo(12),
    },
    {
      ownerKey,
      appLabel: "메일",
      appCategory: "mail" as AppCategory,
      title: "김팀장 · 견적서 확인 부탁드립니다",
      body: "오늘 오후 4시 전까지 최종 금액 검토 후 회신 부탁드려요.",
      grade: "B" as PriorityGrade,
      state: "waiting" as ReminderState,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: minAhead(90),
      snoozedUntil: minAhead(20),
      repeatRule: "none" as RepeatRule,
      remindCount: 1,
      duplicateCount: 1,
      completedAt: null,
      createdAt: minAgo(48),
    },
    {
      ownerKey,
      appLabel: "택배·배송",
      appCategory: "delivery" as AppCategory,
      title: "주문하신 택배가 문 앞에 도착했어요",
      body: "공동현관 통과 후 현관 앞에 안전하게 놓아두었습니다.",
      grade: "C" as PriorityGrade,
      state: "unread" as ReminderState,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: null,
      snoozedUntil: null,
      repeatRule: "none" as RepeatRule,
      remindCount: 0,
      duplicateCount: 1,
      completedAt: null,
      createdAt: minAgo(85),
    },
    {
      ownerKey,
      appLabel: "카카오뱅크",
      appCategory: "finance" as AppCategory,
      title: "본인 확인 알림",
      body: "인증번호 482910을 입력해 주세요. 타인에게 절대 공유하지 마세요.",
      grade: "B" as PriorityGrade,
      state: "unread" as ReminderState,
      isSensitive: true,
      isSecureApp: true,
      scheduledFor: null,
      snoozedUntil: null,
      repeatRule: "none" as RepeatRule,
      remindCount: 0,
      duplicateCount: 1,
      completedAt: null,
      createdAt: minAgo(22),
    },
    {
      ownerKey,
      appLabel: "쇼핑몰",
      appCategory: "promo" as AppCategory,
      title: "주말 특가 쿠폰이 도착했어요",
      body: "덜 급한 프로모션 알림은 캐릭터가 튀어나오지 않고 인박스에 조용히 모아둬요.",
      grade: "D" as PriorityGrade,
      state: "read" as ReminderState,
      isSensitive: false,
      isSecureApp: false,
      scheduledFor: null,
      snoozedUntil: null,
      repeatRule: "none" as RepeatRule,
      remindCount: 0,
      duplicateCount: 1,
      completedAt: null,
      createdAt: minAgo(180),
    },
  ];
}

export async function ensureOwnerBootstrap(ownerKey: string): Promise<{
  profile: SerializedProfile;
  settings: BbokSettingsData;
  reminders: BbokReminderItem[];
  logs: SerializedActivityLog[];
}> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  let profileRows = await db
    .select()
    .from(bbokProfiles)
    .where(eq(bbokProfiles.ownerKey, ownerKey))
    .limit(1);

  if (profileRows.length === 0) {
    await db
      .insert(bbokProfiles)
      .values({
        ownerKey,
        characterName: "뾱이",
        personality: "friendly",
        partsJson: JSON.stringify(DEFAULT_PARTS),
        spotX: 16,
        spotY: 112,
        seeded: false,
      })
      .onDuplicateKeyUpdate({ set: { ownerKey } });

    profileRows = await db
      .select()
      .from(bbokProfiles)
      .where(eq(bbokProfiles.ownerKey, ownerKey))
      .limit(1);
  }

  let settingsRows = await db
    .select()
    .from(bbokSettings)
    .where(eq(bbokSettings.ownerKey, ownerKey))
    .limit(1);

  if (settingsRows.length === 0) {
    await db
      .insert(bbokSettings)
      .values({
        ownerKey,
        overlayEnabled: DEFAULT_SETTINGS.overlayEnabled,
        gapDeliveryEnabled: DEFAULT_SETTINGS.gapDeliveryEnabled,
        minDelayMinutes: DEFAULT_SETTINGS.minDelayMinutes,
        backoffMinutes: DEFAULT_SETTINGS.backoffMinutes,
        maxReminders: DEFAULT_SETTINGS.maxReminders,
        minOverlayGrade: DEFAULT_SETTINGS.minOverlayGrade,
        dndEnabled: DEFAULT_SETTINGS.dndEnabled,
        dndStart: DEFAULT_SETTINGS.dndStart,
        dndEnd: DEFAULT_SETTINGS.dndEnd,
        dndAllowUrgent: DEFAULT_SETTINGS.dndAllowUrgent,
        holdInDistracting: DEFAULT_SETTINGS.holdInDistracting,
        hideInSecureApps: DEFAULT_SETTINGS.hideInSecureApps,
        maskSensitive: DEFAULT_SETTINGS.maskSensitive,
        hidePreview: DEFAULT_SETTINGS.hidePreview,
        keepOriginalNotice: DEFAULT_SETTINGS.keepOriginalNotice,
        retentionDays: DEFAULT_SETTINGS.retentionDays,
        blockedAppsJson: JSON.stringify(DEFAULT_SETTINGS.blockedApps),
        secureAppsJson: JSON.stringify(DEFAULT_SETTINGS.secureApps),
      })
      .onDuplicateKeyUpdate({ set: { ownerKey } });

    settingsRows = await db
      .select()
      .from(bbokSettings)
      .where(eq(bbokSettings.ownerKey, ownerKey))
      .limit(1);
  }

  const profileRow = profileRows[0]!;
  if (!profileRow.seeded) {
    const existingReminders = await db
      .select()
      .from(bbokReminders)
      .where(eq(bbokReminders.ownerKey, ownerKey))
      .limit(1);

    if (existingReminders.length === 0) {
      await db.insert(bbokReminders).values(buildSampleReminders(ownerKey, new Date()));
      await db.insert(bbokActivityLogs).values({
        ownerKey,
        reminderId: null,
        eventType: "show",
        contextMode: "home",
        reason: "처음 오셨네요! 뾱이가 놓친 알림 5건과 조용한 알림 1건을 정리해 두었어요.",
      });
    }

    await db
      .update(bbokProfiles)
      .set({ seeded: true })
      .where(eq(bbokProfiles.ownerKey, ownerKey));
  }

  const [reminderRows, logRows] = await Promise.all([
    db
      .select()
      .from(bbokReminders)
      .where(eq(bbokReminders.ownerKey, ownerKey))
      .orderBy(desc(bbokReminders.createdAt)),
    db
      .select()
      .from(bbokActivityLogs)
      .where(eq(bbokActivityLogs.ownerKey, ownerKey))
      .orderBy(desc(bbokActivityLogs.createdAt))
      .limit(30),
  ]);

  return {
    profile: serializeProfile(profileRow),
    settings: serializeSettings(settingsRows[0]!),
    reminders: reminderRows.map(serializeReminder),
    logs: logRows.map(serializeLog),
  };
}

export async function updateOwnerProfile(
  ownerKey: string,
  patch: {
    characterName?: string;
    personality?: CharacterPersonality;
    parts?: CharacterParts;
    spotX?: number;
    spotY?: number;
  },
): Promise<SerializedProfile> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await ensureOwnerBootstrap(ownerKey);
  const updateSet: Partial<typeof bbokProfiles.$inferInsert> = {};
  if (patch.characterName !== undefined) updateSet.characterName = patch.characterName.trim() || "뾱이";
  if (patch.personality !== undefined) updateSet.personality = patch.personality;
  if (patch.parts !== undefined) updateSet.partsJson = JSON.stringify(sanitizeParts(patch.parts));
  if (patch.spotX !== undefined) updateSet.spotX = Math.round(patch.spotX);
  if (patch.spotY !== undefined) updateSet.spotY = Math.round(patch.spotY);

  if (Object.keys(updateSet).length > 0) {
    await db.update(bbokProfiles).set(updateSet).where(eq(bbokProfiles.ownerKey, ownerKey));
  }

  const rows = await db
    .select()
    .from(bbokProfiles)
    .where(eq(bbokProfiles.ownerKey, ownerKey))
    .limit(1);
  return serializeProfile(rows[0]!);
}

export async function updateOwnerSettings(
  ownerKey: string,
  patch: Partial<BbokSettingsData>,
): Promise<BbokSettingsData> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await ensureOwnerBootstrap(ownerKey);
  const updateSet: Partial<typeof bbokSettings.$inferInsert> = {};
  if (patch.overlayEnabled !== undefined) updateSet.overlayEnabled = patch.overlayEnabled;
  if (patch.gapDeliveryEnabled !== undefined) updateSet.gapDeliveryEnabled = patch.gapDeliveryEnabled;
  if (patch.minDelayMinutes !== undefined) updateSet.minDelayMinutes = patch.minDelayMinutes;
  if (patch.backoffMinutes !== undefined) updateSet.backoffMinutes = patch.backoffMinutes;
  if (patch.maxReminders !== undefined) updateSet.maxReminders = patch.maxReminders;
  if (patch.minOverlayGrade !== undefined) updateSet.minOverlayGrade = patch.minOverlayGrade;
  if (patch.dndEnabled !== undefined) updateSet.dndEnabled = patch.dndEnabled;
  if (patch.dndStart !== undefined) updateSet.dndStart = patch.dndStart;
  if (patch.dndEnd !== undefined) updateSet.dndEnd = patch.dndEnd;
  if (patch.dndAllowUrgent !== undefined) updateSet.dndAllowUrgent = patch.dndAllowUrgent;
  if (patch.holdInDistracting !== undefined) updateSet.holdInDistracting = patch.holdInDistracting;
  if (patch.hideInSecureApps !== undefined) updateSet.hideInSecureApps = patch.hideInSecureApps;
  if (patch.maskSensitive !== undefined) updateSet.maskSensitive = patch.maskSensitive;
  if (patch.hidePreview !== undefined) updateSet.hidePreview = patch.hidePreview;
  if (patch.keepOriginalNotice !== undefined) updateSet.keepOriginalNotice = patch.keepOriginalNotice;
  if (patch.retentionDays !== undefined) updateSet.retentionDays = patch.retentionDays;
  if (patch.blockedApps !== undefined) updateSet.blockedAppsJson = JSON.stringify(patch.blockedApps);
  if (patch.secureApps !== undefined) updateSet.secureAppsJson = JSON.stringify(patch.secureApps);

  if (Object.keys(updateSet).length > 0) {
    await db.update(bbokSettings).set(updateSet).where(eq(bbokSettings.ownerKey, ownerKey));
  }

  const rows = await db
    .select()
    .from(bbokSettings)
    .where(eq(bbokSettings.ownerKey, ownerKey))
    .limit(1);
  return serializeSettings(rows[0]!);
}

export async function createOwnerReminder(
  ownerKey: string,
  input: {
    appLabel: string;
    appCategory: AppCategory;
    title: string;
    body: string;
    grade: PriorityGrade;
    isSensitive?: boolean;
    isSecureApp?: boolean;
    scheduledFor?: string | null;
    repeatRule?: RepeatRule;
  },
): Promise<BbokReminderItem> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { settings } = await ensureOwnerBootstrap(ownerKey);
  const autoSensitive = input.isSensitive || hasSensitiveCode(`${input.title} ${input.body}`);
  const autoSecure =
    input.isSecureApp ||
    input.appCategory === "finance" ||
    isSecureAppLabel(input.appLabel, settings.secureApps);

  const inserted = await db
    .insert(bbokReminders)
    .values({
      ownerKey,
      appLabel: input.appLabel.trim() || "리마인더",
      appCategory: input.appCategory,
      title: input.title.trim(),
      body: input.body.trim(),
      grade: input.grade,
      state: "unread",
      isSensitive: autoSensitive,
      isSecureApp: autoSecure,
      scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
      snoozedUntil: null,
      repeatRule: input.repeatRule ?? "none",
      remindCount: 0,
      duplicateCount: 1,
      completedAt: null,
    })
    .$returningId();

  const id = inserted[0]!.id;
  const rows = await db
    .select()
    .from(bbokReminders)
    .where(and(eq(bbokReminders.ownerKey, ownerKey), eq(bbokReminders.id, id)))
    .limit(1);

  return serializeReminder(rows[0]!);
}

export async function updateOwnerReminder(
  ownerKey: string,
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
    remindCount?: number;
  },
): Promise<BbokReminderItem | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateSet: Partial<typeof bbokReminders.$inferInsert> = {};
  if (patch.appLabel !== undefined) updateSet.appLabel = patch.appLabel.trim();
  if (patch.appCategory !== undefined) updateSet.appCategory = patch.appCategory;
  if (patch.title !== undefined) updateSet.title = patch.title.trim();
  if (patch.body !== undefined) updateSet.body = patch.body.trim();
  if (patch.grade !== undefined) updateSet.grade = patch.grade;
  if (patch.state !== undefined) {
    updateSet.state = patch.state;
    updateSet.completedAt = patch.state === "done" ? new Date() : null;
  }
  if (patch.isSensitive !== undefined) updateSet.isSensitive = patch.isSensitive;
  if (patch.isSecureApp !== undefined) updateSet.isSecureApp = patch.isSecureApp;
  if (patch.scheduledFor !== undefined) {
    updateSet.scheduledFor = patch.scheduledFor ? new Date(patch.scheduledFor) : null;
  }
  if (patch.snoozedUntil !== undefined) {
    updateSet.snoozedUntil = patch.snoozedUntil ? new Date(patch.snoozedUntil) : null;
  }
  if (patch.repeatRule !== undefined) updateSet.repeatRule = patch.repeatRule;
  if (patch.remindCount !== undefined) updateSet.remindCount = patch.remindCount;

  if (Object.keys(updateSet).length > 0) {
    await db
      .update(bbokReminders)
      .set(updateSet)
      .where(and(eq(bbokReminders.ownerKey, ownerKey), eq(bbokReminders.id, id)));
  }

  const rows = await db
    .select()
    .from(bbokReminders)
    .where(and(eq(bbokReminders.ownerKey, ownerKey), eq(bbokReminders.id, id)))
    .limit(1);

  return rows[0] ? serializeReminder(rows[0]) : null;
}

export async function deleteOwnerReminder(ownerKey: string, id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .delete(bbokReminders)
    .where(and(eq(bbokReminders.ownerKey, ownerKey), eq(bbokReminders.id, id)));

  return Number(result[0]?.affectedRows ?? 0) > 0;
}

export async function deleteAllOwnerReminders(ownerKey: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(bbokReminders).where(eq(bbokReminders.ownerKey, ownerKey));
  await db.delete(bbokActivityLogs).where(eq(bbokActivityLogs.ownerKey, ownerKey));
}

export async function restoreOwnerSampleReminders(ownerKey: string): Promise<BbokReminderItem[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await ensureOwnerBootstrap(ownerKey);
  await db.insert(bbokReminders).values(buildSampleReminders(ownerKey, new Date()));
  const rows = await db
    .select()
    .from(bbokReminders)
    .where(eq(bbokReminders.ownerKey, ownerKey))
    .orderBy(desc(bbokReminders.createdAt));
  return rows.map(serializeReminder);
}

export async function addOwnerActivityLog(
  ownerKey: string,
  entry: {
    reminderId?: number | null;
    eventType: BbokActivityLogRow["eventType"];
    contextMode: OverlayContextMode;
    reason: string;
  },
): Promise<SerializedActivityLog> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const inserted = await db
    .insert(bbokActivityLogs)
    .values({
      ownerKey,
      reminderId: entry.reminderId ?? null,
      eventType: entry.eventType,
      contextMode: entry.contextMode,
      reason: entry.reason.slice(0, 240),
    })
    .$returningId();

  const rows = await db
    .select()
    .from(bbokActivityLogs)
    .where(eq(bbokActivityLogs.id, inserted[0]!.id))
    .limit(1);
  return serializeLog(rows[0]!);
}

export async function listOwnerActivityLogs(ownerKey: string, limit = 30): Promise<SerializedActivityLog[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const rows = await db
    .select()
    .from(bbokActivityLogs)
    .where(eq(bbokActivityLogs.ownerKey, ownerKey))
    .orderBy(desc(bbokActivityLogs.createdAt))
    .limit(limit);
  return rows.map(serializeLog);
}
