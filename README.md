# Manan Batra · Portfolio

A scroll-driven portfolio. A 3D laptop sits behind the page and comes apart, rebuilds, orbits and zooms as you scroll. Each of the six sections rides one act of that animation. An intro scrambles the name into "PORTFOLIO" on every page load.

Built with Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS, Framer Motion and Three.js (react-three-fiber).

## Run it

Needs Node 20.9 or newer.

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

`e2e/webgl.spec.ts` covers the 3D scenes: with WebGL unavailable, with a context that fails after the check, and with a three.js download that fails, every page must still work. It also checks that three.js waits for the page's load event and that the globe waits until the visitor is near it.

`e2e/landing.spec.ts` covers the way in: the intro plays once per load and not for visitors who prefer less motion, the answer leads to the right side, Wolfie remembers being muted or sent away, and switching sides jumps to the top of the new page.

Rule for values only the browser knows (window width, saved settings, motion preference): use the hooks in `src/lib/browser-state.ts` instead of setting state in an effect. They keep the prerendered HTML matching, and ESLint rejects the effect version.

Rule for new components: never read the clock (`new Date()`, `Date.now()`) while rendering. Use `useNow()` or `useYear()` from `src/lib/live.ts`, which render a build-time value first and the real one after hydration.

## 3D scenes

Wolfie and the flight globe are decoration, so they go through `src/components/three/Scene3D.tsx`, which:

- asks once whether the browser has WebGL 2 (off when hardware acceleration is disabled, on some work laptops, and in hardened browsers) and skips the three.js download if not;
- starts a scene `now`, when the page is `idle` after loading, or when it is `near` the viewport;
- catches a scene that fails to download or start, so it can't take the page down;
- shows a flat drawing instead: `FlatWolf` (SVG) or `FlatGlobe` (the route on a still globe, with the same stops to tap).

Rule for new scenes: render them inside `<Scene3D>` with a `fallback`, and import them with `next/dynamic`.

## How the hero works

- `src/components/LaptopStage.tsx` builds the laptop from simple meshes and maps scroll progress onto six acts: deconstruct, reassemble, orbit, bridge, detail (camera push into the keyboard) and reveal.
- `src/lib/hero-assets.ts` holds the act spans. Change a span to make that act longer or shorter.
- The screen is a canvas texture drawn in `makeScreenTexture`. Edit it to change what the laptop shows.
- With `prefers-reduced-motion`, the laptop stays still.

## Content

All text lives in `src/lib/content.ts`. Add your LinkedIn URL, project GitHub links, and a resume PDF path there.

## UI libraries

The plan is to use Vengeance UI as the base and borrow single components from Skiper UI or Animmaster. Install them from your own machine, for example `npx shadcn@latest add @vengeanceui/glass-dock`. `components.json` is already set up for shadcn.
