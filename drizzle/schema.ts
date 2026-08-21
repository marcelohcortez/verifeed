import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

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

export const topics = mysqlTable("topics", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  description: text("description").notNull(),
  keywords: text("keywords").notNull(),
  exclusions: text("exclusions").notNull(),
  languages: text("languages").notNull(),
  regions: text("regions").notNull(),
  priority: int("priority").default(50).notNull(),
  articleLimit: int("articleLimit").default(8).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const sources = mysqlTable("sources", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  url: text("url").notNull(),
  type: mysqlEnum("type", ["rss", "atom", "discovery", "official", "specialist", "local"]).default("rss").notNull(),
  country: varchar("country", { length: 80 }),
  language: varchar("language", { length: 40 }).default("English").notNull(),
  active: boolean("active").default(true).notNull(),
  lastRetrievedAt: timestamp("lastRetrievedAt"),
  status: mysqlEnum("status", ["healthy", "degraded", "offline", "untested"]).default("untested").notNull(),
  failureCount: int("failureCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const sourceArticles = mysqlTable("sourceArticles", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("sourceId").notNull(),
  title: text("title").notNull(),
  canonicalUrl: text("canonicalUrl").notNull(),
  urlHash: varchar("urlHash", { length: 128 }).notNull().unique(),
  description: text("description"),
  originalLanguage: varchar("originalLanguage", { length: 40 }).default("English").notNull(),
  publisher: varchar("publisher", { length: 180 }).notNull(),
  publishedAt: timestamp("publishedAt"),
  imageUrl: text("imageUrl"),
  retrievedAt: timestamp("retrievedAt").defaultNow().notNull(),
});

export const stories = mysqlTable("stories", {
  id: int("id").autoincrement().primaryKey(),
  topicId: int("topicId").notNull(),
  slug: varchar("slug", { length: 220 }).notNull().unique(),
  title: varchar("title", { length: 240 }).notNull(),
  status: mysqlEnum("status", ["developing", "active", "stable", "resolved", "uncertain"]).default("developing").notNull(),
  summary: text("summary").notNull(),
  sourceCount: int("sourceCount").default(1).notNull(),
  importanceScore: int("importanceScore").default(50).notNull(),
  lastUpdatedAt: timestamp("lastUpdatedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const storySources = mysqlTable("storySources", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  sourceArticleId: int("sourceArticleId").notNull(),
  relationship: mysqlEnum("relationship", ["primary", "corroboration", "disagreement", "context", "correction"]).default("corroboration").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const storyVersions = mysqlTable("storyVersions", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  versionNumber: int("versionNumber").notNull(),
  whatHappened: text("whatHappened").notNull(),
  whatIsConfirmed: text("whatIsConfirmed").notNull(),
  differentAccounts: text("differentAccounts").notNull(),
  context: text("context").notNull(),
  whatRemainsUncertain: text("whatRemainsUncertain").notNull(),
  referencesText: text("referencesText").notNull(),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
});

export const storyUpdates = mysqlTable("storyUpdates", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  updateDate: timestamp("updateDate").defaultNow().notNull(),
  content: text("content").notNull(),
  sourceCount: int("sourceCount").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const references = mysqlTable("references", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  versionId: int("versionId"),
  sourceArticleId: int("sourceArticleId"),
  publisher: varchar("publisher", { length: 180 }).notNull(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const digestRuns = mysqlTable("digestRuns", {
  id: int("id").autoincrement().primaryKey(),
  slotKey: varchar("slotKey", { length: 100 }).notNull().unique(),
  type: mysqlEnum("type", ["automatic", "manual"]).default("manual").notNull(),
  status: mysqlEnum("status", ["queued", "running", "completed", "partial", "failed"]).default("queued").notNull(),
  articleCount: int("articleCount").default(0).notNull(),
  storyCount: int("storyCount").default(0).notNull(),
  updatedStoryCount: int("updatedStoryCount").default(0).notNull(),
  errorCount: int("errorCount").default(0).notNull(),
  deliveryStatus: mysqlEnum("deliveryStatus", ["not_sent", "sent", "failed"]).default("not_sent").notNull(),
  errorMessage: text("errorMessage"),
  startedAt: timestamp("startedAt"),
  finishedAt: timestamp("finishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Topic = typeof topics.$inferSelect;
export type Source = typeof sources.$inferSelect;
export type Story = typeof stories.$inferSelect;
export type DigestRun = typeof digestRuns.$inferSelect;
