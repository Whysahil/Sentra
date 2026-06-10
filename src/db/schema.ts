import { pgTable, text, integer, timestamp, boolean, uuid, jsonb, index, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: text("name"),
  role: text("role"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("users_email_idx").on(table.email)
]);

export const scans = pgTable("scans", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: varchar("type", { length: 50 }).notNull(), // 'apk' or 'url'
  target: text("target").notNull(), // filename or url
  result: varchar("result", { length: 50 }).notNull(), // 'clean', 'suspicious', 'malicious'
  score: integer("score").default(0).notNull(),
  details: text("details"),
  metrics: jsonb("metrics"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("scans_type_idx").on(table.type),
  index("scans_result_idx").on(table.result)
]);

export const apk_scans = pgTable("apk_scans", {
  id: uuid("id").defaultRandom().primaryKey(),
  target: text("target").notNull(),
  result: varchar("result", { length: 50 }).notNull(),
  score: integer("score").default(0).notNull(),
  details: text("details"),
  permissions: jsonb("permissions").default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("apk_scans_result_idx").on(table.result)
]);

export const url_scans = pgTable("url_scans", {
  id: uuid("id").defaultRandom().primaryKey(),
  target: text("target").notNull(),
  result: varchar("result", { length: 50 }).notNull(),
  score: integer("score").default(0).notNull(),
  details: text("details"),
  indicators: jsonb("indicators").default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("url_scans_result_idx").on(table.result)
]);

export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  date: timestamp("date").defaultNow().notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(),
}, (table) => [
  index("reports_status_idx").on(table.status)
]);

export const ai_conversations = pgTable("ai_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id),
  messages: jsonb("messages").default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("ai_conversations_user_idx").on(table.userId)
]);

