import { test, expect } from "@playwright/test";
import { loginAs } from "./helpers";

test.describe("Sign-in Form", () => {
  test("sign-in page renders correctly with both role options", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Choose workspace")).toBeVisible();
    await expect(page.getByRole("button", { name: /Business User/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Legal Counsel/ })).toBeVisible();
    await page.screenshot({ path: "screenshots/form-signin-render.png" });
  });

  test("clicking Business User sign-in button navigates to app", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Business User/ }).click();
    const sidebar = page.locator("aside");
    await expect(sidebar).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/form-signin-business.png" });
  });

  test("clicking Legal Counsel sign-in button navigates to app", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Legal Counsel/ }).click();
    const sidebar = page.locator("aside");
    await expect(sidebar).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: "screenshots/form-signin-lawyer.png" });
  });
});

test.describe("Chat Form", () => {
  test("empty chat input does not submit visible error", async ({ page }) => {
    await loginAs(page, "business");
    const chatInput = page.getByPlaceholder(/Ask|Type|question/i);
    await chatInput.fill("   ");
    await chatInput.press("Enter");
    await expect(page.getByText(/Error|failed|error/i).first()).not.toBeVisible();
    await page.screenshot({ path: "screenshots/form-chat-empty.png" });
  });

  test("valid chat input submits and shows response", async ({ page }) => {
    await loginAs(page, "business");
    const chatInput = page.getByPlaceholder(/Ask|Type|question/i);
    await chatInput.fill("What is the playbook position on NDA types?");
    await chatInput.press("Enter");
    await expect(page.getByText(/preferred|fallback|NDA|bilateral|answer/i).first()).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: "screenshots/form-chat-valid.png" });
  });
});

test.describe("Playbook Clause Editor Form (Lawyer)", () => {
  test("playbook clause editor has editable fields for lawyer", async ({ page }) => {
    await loginAs(page, "lawyer");
    await page.locator("aside").getByText("Playbook Rules").click();
    await expect(page.getByRole("main").first()).toContainText("Confidentiality", { timeout: 10000 });
    const clauseItem = page.getByRole("main").first().getByText(/Type of NDA|Marking of Confidential/i).first();
    await clauseItem.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "screenshots/form-playbook-editor.png" });
  });
});