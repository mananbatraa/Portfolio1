import { test as base, expect, type Page } from "@playwright/test";

// Canned responses for the keyless APIs the live widgets call, so tests are deterministic
// and never spend GitHub's 60 requests/hour.
export const NOW = new Date("2027-01-05T17:00:00Z");

const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

export const GH_EVENTS = [
  {
    id: "1",
    type: "PushEvent",
    created_at: hoursAgo(3),
    repo: { name: "mananbatraa/raft-kv-store" },
    payload: { ref: "refs/heads/main", size: 2, commits: [{ sha: "a", message: "Add linearizable follower reads\n\nbody" }] },
  },
  {
    id: "2",
    type: "PullRequestEvent",
    created_at: hoursAgo(30),
    repo: { name: "mananbatraa/ratelimiter" },
    payload: { action: "opened", pull_request: { title: "Helm chart", number: 3 } },
  },
  { id: "3", type: "GollumEvent", created_at: hoursAgo(40), repo: { name: "mananbatraa/x" }, payload: {} },
];

export const GH_USER = { public_repos: 42, followers: 7, created_at: "2023-06-01T00:00:00Z" };

const METEO = {
  current: { temperature_2m: 18.4, weather_code: 0, is_day: 1 },
  daily: { sunrise: ["2027-01-05T07:32"], sunset: ["2027-01-05T17:39"] },
};

export async function stubNetwork(page: Page, opts: { github?: "ok" | "down" } = {}) {
  await page.route("https://api.github.com/**", (route) => {
    if (opts.github === "down") return route.fulfill({ status: 403, body: '{"message":"rate limit exceeded"}' });
    const url = route.request().url();
    return route.fulfill({ json: url.includes("/events/public") ? GH_EVENTS : GH_USER });
  });
  await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: METEO }));
  // Third-party embeds and fonts are not under test.
  await page.route(/youtube|spotify|googleapis|gstatic/, (route) => route.abort());
}

/** Collects uncaught errors and console errors, minus network noise from aborted requests. */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|net::ERR_/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

/**
 * Resolves once React has hydrated the page: hydrated DOM nodes carry a `__reactFiber` key.
 * Waiting on this instead of "networkidle" keeps the WebGL pages fast on GPU-less CI runners.
 */
export async function waitForHydration(page: Page, selector = "footer, main, body > div") {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return !!el && Object.keys(el).some((k) => k.startsWith("__reactFiber"));
    },
    selector,
    { timeout: 60_000 },
  );
}

export const test = base;
export { expect };
