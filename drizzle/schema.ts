import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Per-owner Bbok character profile, modular SVG parts, personality tone, and overlay spot.
 * ownerKey is `user:<id>` when signed in or `device:<uuid>` for instant zero-login usage.
 */
export const bbokProfiles = mysqlTable("bbokProfiles", {
  id: int("id").autoincrement().primaryKey(),
  ownerKey: varchar("ownerKey", { length: 128 }).notNull().unique(),
  characterName: varchar("characterName", { length: 40 }).default("뾱이").notNull(),
  personality: mysqlEnum("personality", [
    "friendly",
    "calm",
    "energetic",
    "minimal",
    "tsundere",
    "poetic",
  ])
    .default("friendly")
    .notNull(),
  partsJson: text("partsJson").notNull(),
  spotX: int("spotX").default(16).notNull(),
  spotY: int("spotY").default(112).notNull(),
  seeded: boolean("seeded").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BbokProfileRow = typeof bbokProfiles.$inferSelect;

/**
 * Missed notifications & scheduled reminders persisted in the unified inbox.
 */
export const bbokReminders = mysqlTable("bbokReminders", {
  id: int("id").autoincrement().primaryKey(),
  ownerKey: varchar("ownerKey", { length: 128 }).notNull(),
  appLabel: varchar("appLabel", { length: 60 }).notNull(),
  appCategory: mysqlEnum("appCategory", [
    "messenger",
    "mail",
    "calendar",
    "call",
    "delivery",
    "todo",
    "promo",
    "finance",
  ])
    .default("todo")
    .notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  grade: mysqlEnum("grade", ["A", "B", "C", "D"]).default("B").notNull(),
  state: mysqlEnum("state", ["unread", "read", "waiting", "done"]).default("unread").notNull(),
  isSensitive: boolean("isSensitive").default(false).notNull(),
  isSecureApp: boolean("isSecureApp").default(false).notNull(),
  scheduledFor: timestamp("scheduledFor"),
  snoozedUntil: timestamp("snoozedUntil"),
  repeatRule: mysqlEnum("repeatRule", ["none", "daily", "weekdays", "weekly"])
    .default("none")
    .notNull(),
  remindCount: int("remindCount").default(0).notNull(),
  duplicateCount: int("duplicateCount").default(1).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BbokReminderRow = typeof bbokReminders.$inferSelect;

/**
 * Per-owner DND, gap delivery timing, backoff, privacy masking, and blocked/secure app lists.
 */
export const bbokSettings = mysqlTable("bbokSettings", {
  id: int("id").autoincrement().primaryKey(),
  ownerKey: varchar("ownerKey", { length: 128 }).notNull().unique(),
  overlayEnabled: boolean("overlayEnabled").default(true).notNull(),
  gapDeliveryEnabled: boolean("gapDeliveryEnabled").default(true).notNull(),
  minDelayMinutes: int("minDelayMinutes").default(2).notNull(),
  backoffMinutes: int("backoffMinutes").default(15).notNull(),
  maxReminders: int("maxReminders").default(3).notNull(),
  minOverlayGrade: mysqlEnum("minOverlayGrade", ["A", "B", "C"]).default("B").notNull(),
  dndEnabled: boolean("dndEnabled").default(false).notNull(),
  dndStart: varchar("dndStart", { length: 8 }).default("23:00").notNull(),
  dndEnd: varchar("dndEnd", { length: 8 }).default("07:30").notNull(),
  dndAllowUrgent: boolean("dndAllowUrgent").default(true).notNull(),
  holdInDistracting: boolean("holdInDistracting").default(true).notNull(),
  hideInSecureApps: boolean("hideInSecureApps").default(true).notNull(),
  maskSensitive: boolean("maskSensitive").default(true).notNull(),
  hidePreview: boolean("hidePreview").default(false).notNull(),
  keepOriginalNotice: boolean("keepOriginalNotice").default(true).notNull(),
  retentionDays: int("retentionDays").default(7).notNull(),
  blockedAppsJson: text("blockedAppsJson").notNull(),
  secureAppsJson: text("secureAppsJson").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BbokSettingsRow = typeof bbokSettings.$inferSelect;

/**
 * Transparent delivery engine logs (no sensitive notification bodies are logged).
 */
export const bbokActivityLogs = mysqlTable("bbokActivityLogs", {
  id: int("id").autoincrement().primaryKey(),
  ownerKey: varchar("ownerKey", { length: 128 }).notNull(),
  reminderId: int("reminderId"),
  eventType: mysqlEnum("eventType", [
    "show",
    "hold",
    "quiet_inbox",
    "hide_secure",
    "blocked",
    "opened",
    "snoozed",
    "completed",
    "gap_flush",
  ]).notNull(),
  contextMode: mysqlEnum("contextMode", ["home", "chat", "video", "game", "finance"])
    .default("home")
    .notNull(),
  reason: varchar("reason", { length: 240 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BbokActivityLogRow = typeof bbokActivityLogs.$inferSelect;
