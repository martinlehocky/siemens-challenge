import { test as base, expect } from "@playwright/test";

const API = "http://127.0.0.1:3020";
type Role = "business" | "lawyer";

export async function loginAs(page: import("@playwright/test").Page, role: Role) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const roleLabel = role === "business" ? "Business User" : "Legal Counsel";
  const button = page.getByRole("button", { name: new RegExp(roleLabel) }).first();
  await button.click({ force: true });
  await page.waitForTimeout(1500);
  const sidebarExists = await page.locator("aside").count();
  if (sidebarExists === 0) {
    await button.click();
    await page.waitForTimeout(1000);
  }
  await expect(page.locator("aside")).toBeVisible({ timeout: 10000 });
}

export { API, type Role };