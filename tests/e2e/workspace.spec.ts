import { randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { expect, test } from "@playwright/test"
import { Pool } from "pg"

const databaseUrl = process.env.TEST_DATABASE_URL

test.describe("authenticated workspace", () => {
  test.skip(!databaseUrl, "TEST_DATABASE_URL is required")

  test("redirects anonymous visitors to sign in", async ({ page }) => {
    await page.goto("/fa/workspace")
    await expect(page).toHaveURL(/\/fa\/sign-in$/)
  })

  test("creates a workspace and issues a member invitation", async ({
    page,
  }) => {
    const pool = new Pool({ connectionString: databaseUrl, max: 1 })
    const userId = `e2e-${randomBytes(8).toString("hex")}`
    const email = `${userId}@example.com`
    const password = "Test-password-123!"
    const slug = `e2e-${randomBytes(6).toString("hex")}`

    try {
      await pool.query(
        `insert into users (id, name, email, email_verified, is_active)
         values ($1, $2, $3, true, true)`,
        [userId, "کاربر آزمون", email],
      )
      await pool.query(
        `insert into accounts
           (id, user_id, account_id, provider_id, password, created_at, updated_at)
         values ($1, $2, $3, 'credential', $4, now(), now())`,
        [
          randomBytes(16).toString("hex"),
          userId,
          userId,
          await hashPassword(password),
        ],
      )

      await page.goto("/fa/sign-in")
      await page.getByLabel("ایمیل", { exact: true }).fill(email)
      await page.getByLabel("گذرواژه", { exact: true }).fill(password)
      await page.getByRole("button", { name: "ورود", exact: true }).click()
      await expect(page).toHaveURL(/\/fa\/workspace$/)

      await page.getByLabel("نام فضای کاری").fill("فضای کاری آزمون")
      await page.getByLabel("شناسهٔ انگلیسی").fill(slug)
      await page.getByRole("button", { name: "ساخت فضای کاری" }).click()
      await expect(page.getByText("فضای کاری ساخته شد.")).toBeVisible()
      await expect(
        page.getByRole("link", { name: /فضای کاری آزمون/ }),
      ).toBeVisible()

      await page.getByLabel("ایمیل عضو").fill("member@example.com")
      await page.getByRole("button", { name: "ایجاد دعوت‌نامه" }).click()
      await expect(
        page.getByText("دعوت‌نامه ایجاد شد؛ پیوند زیر را برای عضو ارسال کنید."),
      ).toBeVisible()
      await expect(page.getByLabel("پیوند دعوت")).toHaveValue(
        new RegExp(`/fa/workspace/invitations/.+`),
      )
    } finally {
      await pool.query(
        `delete from audit_logs
         where workspace_id in (
           select id from workspaces where slug = $1
         ) or user_id = $2`,
        [slug, userId],
      )
      await pool.query("delete from workspaces where slug = $1", [slug])
      await pool.query("delete from users where id = $1", [userId])
      await pool.end()
    }
  })
})
