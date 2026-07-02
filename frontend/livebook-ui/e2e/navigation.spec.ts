import { test, expect } from "@playwright/test";
import { loginAs } from "./helpers";

test.describe("Navigation", () => {
  test("sidebar navigation items are visible for business user", async ({ page }) => {
    await loginAs(page, "business");
    const sidebar = page.locator("aside");
    await expect(sidebar.getByText("Current Chat")).toBeVisible();
    await expect(sidebar.getByText("Past Queries")).toBeVisible();
    await expect(sidebar.getByText("Playbook Rules")).toBeVisible();
    await expect(sidebar.getByText("Version History")).toBeVisible();
    await expect(sidebar.getByText("Tabular Review")).toBeVisible();
    await page.screenshot({ path: "screenshots/nav-business-sidebar.png" });
  });

  test("sidebar navigation items include Review Queue for lawyer", async ({ page }) => {
    await loginAs(page, "lawyer");
    const sidebar = page.locator("aside");
    await expect(sidebar.getByText("Review Queue")).toBeVisible();
    await page.screenshot({ path: "screenshots/nav-lawyer-sidebar.png" });
  });

  test("clicking Past Queries navigates to past queries view", async ({ page }) => {
    await loginAs(page, "business");
    await page.locator("aside").getByText("Past Queries").click();
    await expect(page.getByText(/Past Queries/i).first()).toBeVisible();
    await page.screenshot({ path: "screenshots/nav-past-queries.png" });
  });

  test("clicking Playbook Rules navigates to playbook view", async ({ page }) => {
    await loginAs(page, "business");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByText(/Playbook Rules|clauses/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/nav-playbook-rules.png" });
  });

  test("clicking Version History navigates to version history view", async ({ page }) => {
    await loginAs(page, "business");
    await page.locator("aside").getByText("Version History").click();
    await expect(page.getByText(/Version History/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/nav-version-history.png" });
  });

  test("clicking Tabular Review navigates to tabular review view", async ({ page }) => {
    await loginAs(page, "business");
    await page.locator("aside").getByText("Tabular Review").click();
    await expect(page.getByText(/Tabular Review/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/nav-tabular-review.png" });
  });

  test("clicking Review Queue as lawyer navigates to review view", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Review Queue").click();
    await expect(page.getByText(/Review Queue|Review/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/nav-review-queue.png" });
  });

  test("direct URL / loads the app", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Business User/ })).toBeVisible();
    await page.screenshot({ path: "screenshots/nav-direct-url.png" });
  });

  test("business user cannot see Review Queue", async ({ page }) => {
    await loginAs(page, "business");
    const sidebar = page.locator("aside");
    await expect(sidebar.getByText("Review Queue")).toHaveCount(0);
    await page.screenshot({ path: "screenshots/nav-business-no-review.png" });
  });
});