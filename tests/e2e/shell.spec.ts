import { expect, test } from "@playwright/test"

test("Persian shell renders RTL with live health", async ({ page }) => {
  await page.goto("/fa")

  await expect(page.locator("html")).toHaveAttribute("lang", "fa")
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(
    page.getByRole("heading", { name: "دانش شما، پاسخ‌های دقیق‌تر." }),
  ).toBeVisible()
  await expect(page.getByText("سالم", { exact: true }).first()).toBeVisible()
})

test("theme and locale controls work", async ({ page }) => {
  await page.goto("/fa")
  await page.getByRole("button", { name: "پوسته" }).click()
  await page.getByRole("menuitem", { name: "تاریک" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)

  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr")
  await expect(
    page.getByRole("heading", {
      name: "Your knowledge, more precise answers.",
    }),
  ).toBeVisible()
})

test("mobile navigation opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/fa")
  await page.getByRole("button", { name: "باز کردن منو" }).click()
  await expect(
    page.getByRole("navigation", { name: "فضای کاری" }),
  ).toBeVisible()
  await page.getByRole("button", { name: "بستن منو" }).click()
  await expect(page.getByRole("navigation", { name: "فضای کاری" })).toBeHidden()
})
