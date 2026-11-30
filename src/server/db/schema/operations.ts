import {
  bigint,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { users } from "./auth"
import { assistants, conversations } from "./runtime"
import { projects } from "./projects"
import { providers } from "./ai"
import { workspaces } from "./workspaces"

export const usageStatusEnum = pgEnum("usage_status", [
  "pending",
  "succeeded",
  "failed",
])

export const auditStatusEnum = pgEnum("audit_status", ["ok", "error"])

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyHash: text("key_hash").notNull().unique(),
    prefix: text("prefix").notNull(),
    scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("api_keys_workspace_name_unique").on(
      table.workspaceId,
      table.name,
    ),
    index("api_keys_workspace_idx").on(table.workspaceId, table.revokedAt),
    index("api_keys_hash_idx").on(table.keyHash),
  ],
)

export const usageRecords = pgTable(
  "usage_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    assistantId: uuid("assistant_id").references(() => assistants.id, {
      onDelete: "set null",
    }),
    conversationId: uuid("conversation_id").references(() => conversations.id, {
      onDelete: "set null",
    }),
    providerId: uuid("provider_id").references(() => providers.id, {
      onDelete: "set null",
    }),
    model: text("model"),
    requestType: text("request_type").notNull(),
    promptTokens: integer("prompt_tokens").notNull().default(0),
    completionTokens: integer("completion_tokens").notNull().default(0),
    totalTokens: integer("total_tokens").notNull().default(0),
    costMicros: bigint("cost_micros", { mode: "number" }).notNull().default(0),
    currency: text("currency").notNull().default("USD"),
    latencyMs: integer("latency_ms"),
    status: usageStatusEnum("status").notNull().default("pending"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("usage_records_workspace_created_idx").on(
      table.workspaceId,
      table.createdAt,
    ),
    index("usage_records_project_idx").on(table.projectId, table.createdAt),
    index("usage_records_conversation_idx").on(table.conversationId),
  ],
)

export const workspaceQuotas = pgTable("workspace_quotas", {
  workspaceId: uuid("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  plan: text("plan").notNull().default("free"),
  monthlyTokenLimit: bigint("monthly_token_limit", { mode: "number" }),
  monthlyRequestLimit: integer("monthly_request_limit"),
  storageBytesLimit: bigint("storage_bytes_limit", { mode: "number" }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    status: auditStatusEnum("status").notNull().default("ok"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    context: jsonb("context").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_workspace_created_idx").on(
      table.workspaceId,
      table.createdAt,
    ),
    index("audit_logs_user_idx").on(table.userId, table.createdAt),
    index("audit_logs_action_idx").on(table.action, table.createdAt),
  ],
)

export const applicationEvents = pgTable(
  "application_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull(),
    severity: text("severity").notNull().default("info"),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("application_events_workspace_idx").on(
      table.workspaceId,
      table.createdAt,
    ),
    index("application_events_type_idx").on(table.type, table.createdAt),
  ],
)

export const errorRecords = pgTable(
  "error_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, {
      onDelete: "set null",
    }),
    source: text("source").notNull(),
    code: text("code").notNull(),
    message: text("message").notNull(),
    fingerprint: text("fingerprint").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("error_records_workspace_idx").on(
      table.workspaceId,
      table.occurredAt,
    ),
    index("error_records_fingerprint_idx").on(
      table.fingerprint,
      table.occurredAt,
    ),
  ],
)

export type ApiKey = typeof apiKeys.$inferSelect
export type UsageRecord = typeof usageRecords.$inferSelect
export type AuditLog = typeof auditLogs.$inferSelect
