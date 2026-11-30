import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { users } from "./auth"
import { workspaces } from "./workspaces"

export const providerDriverEnum = pgEnum("provider_driver", [
  "openai_compatible",
  "anthropic",
  "gemini",
  "pasta_cloud",
  "custom",
])

export const modelModalityEnum = pgEnum("model_modality", [
  "chat",
  "embedding",
  "rerank",
  "ocr",
])

export const distanceMetricEnum = pgEnum("distance_metric", [
  "cosine",
  "l2",
  "inner_product",
])

export const providers = pgTable(
  "providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    driver: providerDriverEnum("driver").notNull(),
    baseUrl: text("base_url").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    isDefault: boolean("is_default").notNull().default(false),
    lastTestedAt: timestamp("last_tested_at", { withTimezone: true }),
    lastTestStatus: text("last_test_status"),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("providers_workspace_name_unique").on(
      table.workspaceId,
      table.name,
    ),
    index("providers_workspace_idx").on(table.workspaceId, table.enabled),
  ],
)

export const providerCredentials = pgTable(
  "provider_credentials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    ciphertext: text("ciphertext").notNull(),
    nonce: text("nonce").notNull(),
    authTag: text("auth_tag").notNull(),
    keyVersion: integer("key_version").notNull(),
    lastFour: text("last_four"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("provider_credentials_provider_unique").on(table.providerId),
    index("provider_credentials_workspace_idx").on(table.workspaceId),
    check(
      "provider_credentials_key_version_positive",
      sql`${table.keyVersion} > 0`,
    ),
  ],
)

export const providerModels = pgTable(
  "provider_models",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    displayName: text("display_name"),
    modality: modelModalityEnum("modality").notNull(),
    contextWindow: integer("context_window"),
    dimensions: integer("dimensions"),
    inputCostPerMillion: numeric("input_cost_per_million", {
      precision: 18,
      scale: 6,
    }),
    outputCostPerMillion: numeric("output_cost_per_million", {
      precision: 18,
      scale: 6,
    }),
    currency: text("currency").notNull().default("USD"),
    enabled: boolean("enabled").notNull().default(true),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("provider_models_provider_name_unique").on(
      table.providerId,
      table.name,
    ),
    index("provider_models_workspace_idx").on(
      table.workspaceId,
      table.modality,
    ),
    check(
      "provider_models_dimensions_positive",
      sql`${table.dimensions} is null or ${table.dimensions} between 1 and 8192`,
    ),
  ],
)

export const embeddingProfiles = pgTable(
  "embedding_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "restrict" }),
    providerModelId: uuid("provider_model_id").references(
      () => providerModels.id,
      { onDelete: "set null" },
    ),
    name: text("name").notNull(),
    model: text("model").notNull(),
    version: text("version").notNull().default("1"),
    dimensions: integer("dimensions").notNull(),
    distanceMetric: distanceMetricEnum("distance_metric")
      .notNull()
      .default("cosine"),
    isActive: boolean("is_active").notNull().default(true),
    settings: jsonb("settings").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("embedding_profiles_workspace_name_version_unique").on(
      table.workspaceId,
      table.name,
      table.version,
    ),
    index("embedding_profiles_workspace_idx").on(
      table.workspaceId,
      table.isActive,
    ),
    check(
      "embedding_profiles_dimensions_valid",
      sql`${table.dimensions} between 1 and 8192`,
    ),
  ],
)

export type Provider = typeof providers.$inferSelect
export type ProviderCredential = typeof providerCredentials.$inferSelect
export type ProviderModel = typeof providerModels.$inferSelect
export type EmbeddingProfile = typeof embeddingProfiles.$inferSelect
