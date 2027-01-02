import { collectErrors, expect, stubNetwork, test } from "./fixtures";

// The landing page is an intro followed by a question, and Wolfie then guides the visitor
// around the side they picked. All of it is state driven by timers and browser settings.

test.beforeEach(async ({ page }) => {
  await stubNetwork(page);
});

const question = /choose where to go/;

test("the intro plays once per load, then asks, and the answer leads to that side", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  const quest = page.getByRole("dialog", { name: question });
  await expect(page.getByText("MANAN BATRA", { exact: true })).toBeVisible();
  await expect(quest).toHaveCount(0);
  await expect(quest).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("PORTFOLIO", { exact: true })).toHaveCount(0);
  // The page behind the question can't scroll.
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

  // One press finishes the line being typed, the next moves on, until he asks.
  await expect(async () => {
    await page.keyboard.press("Enter");
    await expect(quest.locator("ul button")).toHaveCount(2, { timeout: 300 });
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press("2");
  await expect(page).toHaveURL(/\/personal$/, { timeout: 15_000 });
  await expect(page.locator("#flight")).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");

  // Coming back inside the app goes straight to the question: no second intro.
  await page.goBack();
  await expect(quest).toBeVisible({ timeout: 2_500 });
  expect(errors).toEqual([]);
});

test("visitors who prefer less motion get the question straight away", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = collectErrors(page);
  await page.goto("/");
  // The intro takes 4.1 seconds, so this can only pass by skipping it.
  await expect(page.getByRole("dialog", { name: question })).toBeVisible({ timeout: 3_000 });
  expect(errors).toEqual([]);
});

test("the tour guide talks, and remembers being muted and sent away", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/professional");
  const bubble = page.getByRole("status").filter({ hasText: "Wolfie" });
  await expect(bubble).toContainText("Wolfie again, suit on.", { timeout: 15_000 });

  await page.getByRole("button", { name: "Mute the guide" }).click();
  await expect(bubble).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Let the guide talk" })).toBeVisible();

  await page.getByRole("button", { name: "Send the guide away" }).click();
  await page.reload();
  const back = page.getByRole("button", { name: /Tour guide/ });
  await expect(back).toBeVisible();
  await back.click();
  await expect(page.getByRole("button", { name: "Let the guide talk" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("switching sides lands at the top of the new page, without a slow scroll up", async ({ page }) => {
  await page.goto("/professional");
  const link = page.getByRole("link", { name: /MEET THE PERSON/ });
  await link.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(3000);
  // Record every scroll position from the click on: an instant jump never stops part way.
  await page.evaluate(() => {
    const seen: number[] = [];
    (window as unknown as { seen: number[] }).seen = seen;
    window.addEventListener("scroll", () => seen.push(window.scrollY));
  });
  await link.click();
  await expect(page).toHaveURL(/\/personal$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.filter((y) => y > 0 && y < 2000)).toEqual([]);
});
