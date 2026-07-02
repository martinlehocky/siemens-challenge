import { test, expect } from "@playwright/test";
import { loginAs } from "./helpers";

test.describe("Authentication", () => {
  test("sign in as Business User shows sidebar and chat", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Business User/ }).click();
    const sidebar = page.locator("aside");
    await expect(sidebar).toBeVisible({ timeout: 10000 });
    await expect(sidebar.getByText("Current Chat")).toBeVisible();
    await page.screenshot({ path: "screenshots/auth-business-signin.png" });
  });

  test("sign in as Legal Counsel shows sidebar with Review Queue", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Legal Counsel/ }).click();
    const sidebar = page.locator("aside");
    await expect(sidebar).toBeVisible({ timeout: 10000 });
    await expect(sidebar.getByText("Review Queue")).toBeVisible();
    await page.screenshot({ path: "screenshots/auth-lawyer-signin.png" });
  });

  test("sign out returns to sign-in view", async ({ page }) => {
    await loginAs(page, "business");
    const signOutButton = page.locator("aside").getByText("Sign Out");
    await signOutButton.click();
    await expect(page.getByRole("button", { name: /Business User/ })).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/auth-signout.png" });
  });

  test("refreshing the page returns to sign-in (no persistence)", async ({ page }) => {
    await loginAs(page, "business");
    await page.reload();
    await expect(page.getByRole("button", { name: /Business User/ })).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/auth-refresh-logs-out.png" });
  });

  test("both role buttons are present on sign-in page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Business User/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Legal Counsel/ })).toBeVisible();
    await page.screenshot({ path: "screenshots/auth-both-roles.png" });
  });
});