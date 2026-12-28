import { NOW, collectErrors, expect, stubNetwork, test } from "./fixtures";

test.use({ timezoneId: "America/Phoenix" });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: NOW });
});

test("GitHub feed renders recent activity from the API", async ({ page }) => {
  await stubNetwork(page);
  const errors = collectErrors(page);
  await page.goto("/professional");
  const live = page.locator("#live");
  await live.scrollIntoViewIfNeeded();
  await expect(live).toContainText("Add linearizable follower reads (+1 more)");
  await expect(live).toContainText("Opened PR: Helm chart");
  await expect(live.getByText("3h ago").first()).toBeVisible();
  await expect(live).toContainText("42");
  await expect(live).toContainText("3 yrs");
  // Unknown event types are skipped rather than rendered blank.
  await expect(live.locator("li")).toHaveCount(2);
  // Day bars are labelled with the visitor's calendar, newest on the right.
  const bars = live.locator('[aria-label*="public actions"] > span');
  await expect(bars).toHaveCount(28);
  await expect(bars.last()).toHaveAttribute("title", "2 on Jan 5");
  await expect(bars.first()).toHaveAttribute("title", "0 on Dec 9");
  expect(errors).toEqual([]);
});

test("GitHub feed degrades gracefully when the API is rate-limited", async ({ page }) => {
  await stubNetwork(page, { github: "down" });
  const errors = collectErrors(page);
  await page.goto("/professional");
  const live = page.locator("#live");
  await live.scrollIntoViewIfNeeded();
  await expect(live).toContainText("Couldn't reach GitHub just now.");
  await expect(live.getByRole("link", { name: /See the profile directly/ })).toHaveAttribute("href", "https://github.com/mananbatraa");
  expect(errors).toEqual([]);
});

test("GitHub responses are cached per tab, so reloads don't spend the rate limit", async ({ page }) => {
  await stubNetwork(page);
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().startsWith("https://api.github.com/")) calls++;
  });
  await page.goto("/professional");
  await expect(page.locator("#live")).toContainText("Opened PR: Helm chart");
  expect(calls).toBe(2);
  await page.reload();
  await expect(page.locator("#live")).toContainText("Opened PR: Helm chart");
  expect(calls).toBe(2);
});
