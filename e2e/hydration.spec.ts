import { NOW, collectErrors, expect, stubNetwork, test, waitForHydration } from "./fixtures";

// The pages are prerendered at build time, but visitors arrive on later days, in other
// years and from every time zone. Each of these clocks must hydrate without React errors.
const ROUTES = ["/", "/professional", "/personal"];
const CLOCKS: { name: string; time: Date; timezoneId: string }[] = [
  { name: "a later day", time: new Date(Date.now() + 9 * 86400_000), timezoneId: "America/Phoenix" },
  { name: "next new year, just past midnight in Kolkata", time: newYearInKolkata(), timezoneId: "Asia/Kolkata" },
  { name: "a year after the build, New York", time: NOW, timezoneId: "America/New_York" },
];

function newYearInKolkata() {
  // 00:05 on Jan 1 in IST (UTC+5:30) is 18:35 UTC on Dec 31: a new year for the visitor while
  // the build (and UTC) is still in the old one.
  const y = new Date().getUTCFullYear();
  return new Date(Date.UTC(y, 11, 31, 18, 35));
}

for (const clock of CLOCKS) {
  test.describe(`visiting on ${clock.name}`, () => {
    test.use({ timezoneId: clock.timezoneId });

    for (const route of ROUTES) {
      test(`${route} hydrates without errors`, async ({ page }) => {
        await page.clock.install({ time: clock.time });
        await stubNetwork(page);
        const errors = collectErrors(page);
        await page.goto(route, { waitUntil: "load" });
        await waitForHydration(page);
        // Give effects and the first timers a moment to run after hydration.
        await page.clock.runFor(2000);
        expect(errors, errors.join("\n")).toEqual([]);
      });
    }
  });
}

test("footer shows the visitor's year, not the build year", async ({ page }) => {
  const visit = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 2, 1, 12));
  await page.clock.install({ time: visit });
  await stubNetwork(page);
  const errors = collectErrors(page);
  await page.goto("/professional");
  await expect(page.locator("footer")).toContainText(`© ${visit.getUTCFullYear()}`);
  expect(errors).toEqual([]);
});
