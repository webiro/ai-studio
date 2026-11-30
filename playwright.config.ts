import { randomBytes } from "node:crypto"
import { defineConfig, devices } from "@playwright/test"

const testDatabaseUrl = process.env.TEST_DATABASE_URL
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000"

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "on-first-retry",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "corepack pnpm dev --hostname 127.0.0.1",
        url: "http://127.0.0.1:3000/api/health",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          ...process.env,
          APP_ENV: "local",
          APP_URL: "http://127.0.0.1:3000",
          PRODUCTION_APP_URL: "https://studio.webiro.ir",
          AUTH_SECRET:
            process.env.AUTH_SECRET ?? randomBytes(32).toString("hex"),
          ...(testDatabaseUrl
            ? {
                DATABASE_URL: testDatabaseUrl,
                DATABASE_URL_UNPOOLED: testDatabaseUrl,
                DATABASE_DRIVER: "postgres",
              }
            : {}),
        },
      },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
})
