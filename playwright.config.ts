import { defineConfig, devices } from "@playwright/test";

// Runs against the production build (`next build` + `next start`), because hydration
// mismatches only surface as hard React errors (#418/#423/#425) in production bundles.
const PORT = Number(process.env.PORT ?? 3210);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // The WebGL globe and laptop render in software on CI runners, so pages load slowly there.
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
