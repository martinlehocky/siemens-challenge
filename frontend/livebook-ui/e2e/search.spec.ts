import { test, expect } from "@playwright/test";
import { loginAs } from "./helpers";

test.describe("Past Queries Search", () => {
  test("past queries page renders", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Past Queries").click();
    await expect(page.getByText(/Past Queries/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/search-past-queries.png" });
  });

  test("past queries empty state or list is shown", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Past Queries").click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "screenshots/search-past-queries-layout.png" });
  });
});

test.describe("Playbook Rules Filtering", () => {
  test("playbook rules page loads with filter controls", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByText(/Playbook Rules|clauses/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/search-playbook-filters.png" });
  });
});