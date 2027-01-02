"use client";

import { useSyncExternalStore } from "react";

// Hooks for values only the browser knows. The server render and the hydrating render both use
// the server value, so the HTML always matches, then React switches to the real one. Doing it
// this way instead of `useEffect(() => setState(...))` means a page reached by in-app
// navigation has the right value on its very first render.

const never = () => () => {};

const REDUCE = "(prefers-reduced-motion: reduce)";
function onReducedMotionChange(notify: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
}
const readReducedMotion = () => window.matchMedia(REDUCE).matches;

/** Whether the visitor asked for less motion. False while rendering on the server. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(onReducedMotionChange, readReducedMotion, () => false);
}

function onResize(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

/** Width of the window in pixels. 0 while rendering on the server. */
export function useViewportWidth() {
  return useSyncExternalStore(onResize, () => window.innerWidth, () => 0);
}

/**
 * A value that is settled before the component mounts, read straight from the browser.
 * `read` must return the same primitive every time it is called, or React re-renders forever.
 */
export function useBrowserValue<T extends string | number | boolean | null | undefined>(read: () => T, server: T): T {
  return useSyncExternalStore(never, read, () => server);
}
