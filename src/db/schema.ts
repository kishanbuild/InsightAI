import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const uploadStatusEnum = pgEnum("UploadStatus", [
  "PENDING",
  "PROCESSING",
  "FAILED",
  "SUCCESS",
]);

export const users = pgTable("User", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  stripePriceId: text("stripe_price_id"),
  stripeCurrentPeriodEnd: timestamp("stripe_current_period_end", {
    mode: "date",
  }),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export const files = pgTable(
  "File",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    key: text("key"),
    uploadStatus: uploadStatusEnum("uploadStatus")
      .default("PROCESSING")
      .notNull(),
    pageCount: integer("pageCount").default(0),
    errorMessage: text("errorMessage"),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("File_userId_idx").on(table.userId),
    index("File_userId_createdAt_idx").on(table.userId, table.createdAt),
    index("File_key_idx").on(table.key),
  ],
);

export const messages = pgTable(
  "Message",
  {
    id: text("id").primaryKey(),
    text: text("text").notNull(),
    isUserMessage: boolean("isUserMessage").notNull(),
    fileId: text("fileId")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("Message_fileId_idx").on(table.fileId),
    index("Message_fileId_createdAt_idx").on(table.fileId, table.createdAt),
    index("Message_userId_idx").on(table.userId),
  ],
);

export const chunks = pgTable(
  "Chunk",
  {
    id: text("id").primaryKey(),
    fileId: text("fileId")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    page: integer("page").notNull(),
    content: text("content").notNull(),
    embedding: jsonb("embedding").$type<number[]>(),
  },
  (table) => [index("Chunk_fileId_idx").on(table.fileId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  files: many(files),
  messages: many(messages),
}));

export const filesRelations = relations(files, ({ one, many }) => ({
  user: one(users, { fields: [files.userId], references: [users.id] }),
  messages: many(messages),
  chunks: many(chunks),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  file: one(files, { fields: [messages.fileId], references: [files.id] }),
  user: one(users, { fields: [messages.userId], references: [users.id] }),
}));

export const chunksRelations = relations(chunks, ({ one }) => ({
  file: one(files, { fields: [chunks.fileId], references: [files.id] }),
}));

export type User = typeof users.$inferSelect;
export type InsightFile = typeof files.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Chunk = typeof chunks.$inferSelect;
export type UploadStatus = (typeof uploadStatusEnum.enumValues)[number];
