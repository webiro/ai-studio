import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless"
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

export function createDb(connectionString: string) {
  if (
    process.env.DATABASE_DRIVER === "postgres" ||
    process.env.APP_ENV === "local"
  ) {
    const pool = new Pool({ connectionString, max: 5 })
    return drizzlePostgres(pool, { schema })
  }

  return drizzleNeon({ connection: connectionString, schema })
}

let database: ReturnType<typeof createDb> | undefined

export function getDb() {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.")
  }

  database ??= createDb(connectionString)

  return database
}

export type Database = ReturnType<typeof createDb>
