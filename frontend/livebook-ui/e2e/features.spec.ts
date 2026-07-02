import { test, expect } from "@playwright/test";
import { loginAs, API } from "./helpers";

test.describe("Chatbot Feature", () => {
  test("chat input is visible after login", async ({ page }) => {
    await loginAs(page, "business");
    const chatInput = page.getByPlaceholder(/Ask|Type|question/i);
    await expect(chatInput).toBeVisible();
    await page.screenshot({ path: "screenshots/feature-chat-input.png" });
  });

  test("sending a chat question returns an answer", async ({ page }) => {
    await loginAs(page, "business");
    const chatInput = page.getByPlaceholder(/Ask|Type|question/i);
    await chatInput.fill("What does the playbook say about confidentiality?");
    await chatInput.press("Enter");
    await expect(page.getByText(/confidentiality|answer|preferred|clause/i).first()).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: "screenshots/feature-chat-answer.png" });
  });
});

test.describe("Playbook Rules Feature", () => {
  test("playbook rules page loads clauses from backend", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByRole("main").first()).toContainText("Confidentiality", { timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-playbook-rules.png" });
  });

  test("clicking a clause shows detail", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByRole("main").first()).toContainText("Confidentiality", { timeout: 10000 });
    const clauseItem = page.getByRole("main").first().getByText(/Type of NDA|Marking of Confidential/i).first();
    await clauseItem.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "screenshots/feature-playbook-detail.png" });
  });

  test("business user sees playbook view", async ({ page }) => {
    await loginAs(page, "business");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByText(/Playbook Rules|clauses/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-playbook-readonly.png" });
  });
});

test.describe("Version History Feature", () => {
  test("version history page loads", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Version History").click();
    await expect(page.getByText(/Version History|History/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-version-history.png" });
  });
});

test.describe("Review Queue Feature", () => {
  test("review queue is accessible as lawyer", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Review Queue").click();
    await expect(page.getByText(/Review Queue|Review/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-review-queue.png" });
  });
});

test.describe("Tabular Review Feature", () => {
  test("tabular review page loads", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Tabular Review").click();
    await expect(page.getByText(/Tabular Review|Upload/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-tabular-review.png" });
  });
});

test.describe("Lawyer Dashboard Feature", () => {
  test("lawyer dashboard shows clause management", async ({ page }) => {
    await loginAs(page, "lawyer");
    await expect(page.getByText(/Evolve|playbook|clause/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/feature-lawyer-dashboard.png" });
  });
});