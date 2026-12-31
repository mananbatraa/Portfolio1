import type { Page } from "@playwright/test";
import { collectErrors, expect, stubNetwork, test, waitForHydration } from "./fixtures";

// The 3D scenes are decoration. A visitor whose browser can't run them must still get the
// whole site, and one whose browser can shouldn't download them before they are needed.

/** Makes every WebGL request fail, as with hardware acceleration switched off. */
async function withoutWebGL(page: Page, opts: { afterProbe?: boolean } = {}) {
  await page.addInitScript((afterProbe) => {
    const real = HTMLCanvasElement.prototype.getContext;
    let asked = 0;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/.test(type) && !(afterProbe && asked++ === 0)) return null;
      return (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof real;
  }, !!opts.afterProbe);
}

/** Total size of each script the page downloads, in order. */
function trackScripts(page: Page) {
  const sizes: number[] = [];
  page.on("response", async (r) => {
    if (r.request().resourceType() === "script") sizes.push((await r.body().catch(() => Buffer.alloc(0))).length);
  });
  // three.js is by far the largest chunk (about 680 KB before compression).
  return { hasThree: () => sizes.some((s) => s > 400_000) };
}

test.beforeEach(async ({ page }) => {
  await stubNetwork(page);
});

test.describe("without WebGL", () => {
  test("the landing page still asks its question and leads into the site", async ({ page }) => {
    await withoutWebGL(page);
    const errors = collectErrors(page);
    const scripts = trackScripts(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const quest = page.getByRole("dialog", { name: /choose where to go/ });
    await expect(quest.getByRole("img", { name: /Wolfie/ })).toBeVisible();
    await quest.getByRole("button", { name: /Skip/ }).click();
    await expect(page).toHaveURL(/\/professional$/);
    await expect(page.locator("#projects")).toBeAttached();
    expect(errors).toEqual([]);
    // No point sending 3D code to a browser that can't run it.
    expect(scripts.hasThree()).toBe(false);
  });

  test("the professional page renders with a flat guide in his suit", async ({ page }) => {
    await withoutWebGL(page);
    const errors = collectErrors(page);
    await page.goto("/professional");
    await expect(page.locator('svg[data-flat-wolf="professional"]')).toBeAttached();
    await expect(page.locator("#projects")).toBeAttached();
    expect(errors).toEqual([]);
  });

  test("the flight route is drawn flat, and its stops still work", async ({ page }) => {
    await withoutWebGL(page);
    const errors = collectErrors(page);
    await page.goto("/personal");
    const flight = page.locator("#flight");
    await flight.scrollIntoViewIfNeeded();
    const map = flight.getByRole("img", { name: "Map of the route: Faridabad to Vellore to Tempe" });
    await expect(map).toBeVisible();
    await expect(flight).toContainText("Landed in Tempe");
    // Every stop is on the visible side of the planet, inside the picture.
    for (const c of await map.locator("g > circle").all()) {
      const [x, y] = [Number(await c.getAttribute("cx")), Number(await c.getAttribute("cy"))];
      expect(Math.hypot(x - 200, y - 200)).toBeLessThan(180);
    }
    await flight.getByRole("button", { name: /Vellore/ }).click();
    await expect(map.locator("g", { hasText: "Vellore" })).not.toHaveClass(/opacity-40/);
    await expect(map.locator("g", { hasText: "Tempe" })).toHaveClass(/opacity-40/);
    await flight.getByRole("button", { name: "Show the route" }).click();
    await expect(map.locator("g", { hasText: "Tempe" })).not.toHaveClass(/opacity-40/);
    expect(errors).toEqual([]);
  });
});

test("a scene that fails after the check falls back instead of taking the page down", async ({ page }) => {
  await withoutWebGL(page, { afterProbe: true });
  await page.goto("/professional");
  await expect(page.locator('svg[data-flat-wolf="professional"]')).toBeAttached();
  await expect(page.locator("#projects")).toBeAttached();
  await expect(page.locator("body")).not.toContainText("Application error");
});

test("a failed three.js download falls back instead of taking the page down", async ({ page }) => {
  await page.route("**/_next/static/chunks/**", async (route) => {
    const res = await route.fetch();
    const body = await res.body();
    return body.length > 400_000 ? route.abort() : route.fulfill({ response: res, body });
  });
  await page.goto("/professional");
  await expect(page.locator('svg[data-flat-wolf="professional"]')).toBeAttached();
  await expect(page.locator("body")).not.toContainText("Application error");
});

test("three.js waits for the page to load, and the globe for the visitor to get near it", async ({ page }) => {
  const scripts = trackScripts(page);
  // Hold one image back, so the load event can't fire yet.
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/hold-the-load-event.png", async (route) => {
    await held;
    await route.abort();
  });
  await page.addInitScript(() => {
    new Image().src = "/hold-the-load-event.png";
  });
  await page.goto("/personal", { waitUntil: "commit" });
  await waitForHydration(page);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => document.readyState)).toBe("interactive");
  expect(scripts.hasThree()).toBe(false);

  release();
  await expect(page.getByRole("img", { name: /Wolfie/ }).locator("canvas")).toBeAttached();
  await expect.poll(scripts.hasThree).toBe(true);
  await expect(page.locator("#flight canvas")).toHaveCount(0);

  await page.locator("#flight").scrollIntoViewIfNeeded();
  await expect(page.locator("#flight canvas").first()).toBeAttached();
});

test("the globe still starts when a fast jump reports leaving and arriving together", async ({ page }) => {
  // Under load the browser can hand an observer several entries at once, oldest first.
  // Replay that every time: each real entry arrives behind a stale "off screen" one.
  await page.addInitScript(() => {
    const Real = window.IntersectionObserver;
    window.IntersectionObserver = class extends Real {
      constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
        super((entries, io) => {
          const stale = entries.map((e) => ({ target: e.target, isIntersecting: false, intersectionRatio: 0 }) as IntersectionObserverEntry);
          cb([...stale, ...entries], io);
        }, opts);
      }
    };
  });
  await page.goto("/personal");
  await page.locator("#flight").scrollIntoViewIfNeeded();
  const canvas = page.locator("#flight canvas").first();
  await expect(canvas).toBeAttached();
  // The plane only sets off, and the caption only moves on, while the globe is really rendering.
  await expect(page.locator("#flight")).toContainText("Flying Vellore → Tempe", { timeout: 40_000 });
});
