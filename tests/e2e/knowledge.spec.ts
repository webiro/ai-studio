import { randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { expect, test } from "@playwright/test"
import { Pool } from "pg"

const databaseUrl = process.env.TEST_DATABASE_URL

test("redirects anonymous knowledge visitors to sign in", async ({ page }) => {
  await page.goto("/fa/knowledge")
  await expect(page).toHaveURL(/\/fa\/sign-in$/)
})

test("rejects anonymous document API writes", async ({ request }) => {
  const response = await request.post("/api/projects", {
    data: {
      workspaceId: "11111111-1111-4111-8111-111111111111",
      name: "anonymous",
    },
  })

  expect(response.status()).toBe(401)
  expect(await response.json()).toMatchObject({
    error: { code: "UNAUTHENTICATED" },
  })
})

test.describe("authenticated knowledge library", () => {
  test.skip(!databaseUrl, "TEST_DATABASE_URL is required")

  test("creates library structure and handles upload validation in Persian and English", async ({
    page,
  }) => {
    const pool = new Pool({ connectionString: databaseUrl, max: 1 })
    const userId = `knowledge-e2e-${randomBytes(8).toString("hex")}`
    const email = `${userId}@example.com`
    const password = "Test-password-123!"
    const workspaceSlug = `knowledge-e2e-${randomBytes(6).toString("hex")}`
    const projectSlug = `research-${randomBytes(4).toString("hex")}`

    try {
      await pool.query(
        `insert into users (id, name, email, email_verified, is_active)
         values ($1, $2, $3, true, true)`,
        [userId, "کاربر دانش", email],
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

      await page.getByLabel("نام فضای کاری").fill("فضای دانش آزمون")
      await page.getByLabel("شناسهٔ انگلیسی").fill(workspaceSlug)
      await page.getByRole("button", { name: "ساخت فضای کاری" }).click()
      await expect(page.getByText("فضای کاری ساخته شد.")).toBeVisible()

      await page
        .getByRole("link", { name: "پایه‌های دانش", exact: true })
        .click()
      await expect(page).toHaveURL(/\/fa\/knowledge$/)
      await expect(
        page.getByRole("heading", { name: "کتابخانهٔ دانش", exact: true }),
      ).toBeVisible()

      await page.getByText("ساخت پروژه", { exact: true }).first().click()
      await page.getByLabel("نام پروژه", { exact: true }).fill("پروژهٔ پژوهش")
      await page.getByLabel("شناسهٔ انگلیسی (اختیاری)").fill(projectSlug)
      await page
        .locator("form")
        .getByRole("button", { name: "ساخت پروژه", exact: true })
        .click()
      await expect(page.getByText("پروژه ساخته شد.")).toBeVisible()
      await expect(page.getByLabel("انتخاب پروژه")).toHaveValue(/.+/)

      await page.getByText("ساخت پایهٔ دانش", { exact: true }).first().click()
      await page
        .getByLabel("نام پایهٔ دانش", { exact: true })
        .fill("پایهٔ آزمون دانش")
      await page
        .locator("form")
        .getByRole("button", { name: "ساخت پایهٔ دانش", exact: true })
        .click()
      await expect(page.getByText("پایهٔ دانش ساخته شد.")).toBeVisible()
      await expect(page.getByLabel("انتخاب پایهٔ دانش")).toHaveValue(/.+/)

      await page.locator("#document-file").setInputFiles({
        name: "malware.exe",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("malware"),
      })
      await page
        .getByRole("button", { name: "آپلود و اعتبارسنجی", exact: true })
        .click()
      await expect(page.getByText("پسوند فایل مجاز نیست.")).toBeVisible()

      await page.route("**/api/documents/uploads", async (route) => {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "BLOB_NOT_CONFIGURED" },
          }),
        })
      })
      await page.locator("#document-file").setInputFiles({
        name: "valid.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("محتوای معتبر", "utf8"),
      })
      await page
        .getByRole("button", { name: "آپلود و اعتبارسنجی", exact: true })
        .click()
      await expect(
        page.getByText("ذخیره‌سازی فایل هنوز پیکربندی نشده است."),
      ).toBeVisible()

      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole("link", { name: "English", exact: true }).click()
      await expect(page).toHaveURL(/\/en\/knowledge$/)
      await expect(page.locator("html")).toHaveAttribute("lang", "en")
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr")
      await expect(
        page.getByRole("heading", { name: "Knowledge library", exact: true }),
      ).toBeVisible()
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth + 1,
        ),
      ).toBe(false)
    } finally {
      await pool.query(
        `delete from audit_logs
         where workspace_id in (
           select id from workspaces where slug = $1
         ) or user_id = $2`,
        [workspaceSlug, userId],
      )
      await pool.query("delete from workspaces where slug = $1", [
        workspaceSlug,
      ])
      await pool.query("delete from users where id = $1", [userId])
      await pool.end()
    }
  })
})
