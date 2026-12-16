# Manan Batra · Portfolio

A scroll-driven portfolio. A 3D laptop sits behind the page and comes apart, rebuilds, orbits and zooms as you scroll. Each of the six sections rides one act of that animation. An intro scrambles the name into "PORTFOLIO" on every page load.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion and Three.js (react-three-fiber).

## Run it

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm run typecheck
npm test          # next build, then the Playwright suite against `next start`
```

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request.

The Playwright suite (`e2e/`) runs against the production build, because that is where hydration mismatches become hard React errors. The pages are prerendered once at build time, so it fakes the browser clock and time zone (a later day, the visitor's New Year in Kolkata while the build is still in the old year, a year later in New York) and fails on any React error on `/`, `/professional` and `/personal`. It also checks the GitHub feed with stubbed API responses: the activity list, day-bar labels, the rate-limited fallback, and the per-tab cache that keeps visitors under GitHub's 60 requests/hour.

Rule for new components: never read the clock (`new Date()`, `Date.now()`) while rendering. Use `useNow()` or `useYear()` from `src/lib/live.ts`, which render a build-time value first and the real one after hydration.

## How the hero works

- `src/components/LaptopStage.tsx` builds the laptop from simple meshes and maps scroll progress onto six acts: deconstruct, reassemble, orbit, bridge, detail (camera push into the keyboard) and reveal.
- `src/lib/hero-assets.ts` holds the act spans. Change a span to make that act longer or shorter.
- The screen is a canvas texture drawn in `makeScreenTexture`. Edit it to change what the laptop shows.
- With `prefers-reduced-motion`, the laptop stays still.

## Content

All text lives in `src/lib/content.ts`. Add your LinkedIn URL, project GitHub links, and a resume PDF path there.

## UI libraries

The plan is to use Vengeance UI as the base and borrow single components from Skiper UI or Animmaster. Install them from your own machine, for example `npx shadcn@latest add @vengeanceui/glass-dock`. `components.json` is already set up for shadcn.
