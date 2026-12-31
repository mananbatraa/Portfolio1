"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { canUseWebGL } from "@/lib/webgl";

// Catches a scene that fails to download or to get a WebGL context. Without it React
// unmounts the whole page and the visitor sees Next's bare "Application error".
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Props = {
  /**
   * When to download and start the scene:
   * - "now": as soon as this mounts, for a scene that is the main thing on screen
   * - "idle": once the page has loaded and the browser has nothing better to do
   * - "near": when it is about to scroll into view
   */
  when: "now" | "idle" | "near";
  /** Flat stand-in for browsers that can't run the scene. */
  fallback: ReactNode;
  /** Shown while waiting for its turn. */
  pending?: ReactNode;
  /** The scene. Pass a `next/dynamic` component, so nothing downloads before its turn. */
  children: ReactNode;
};

// Every WebGL scene on the site goes through here. three.js is decoration: it must never
// compete with the first paint, and never take the page down with it.
export default function Scene3D({ when, fallback, pending = null, children }: Props) {
  const [state, setState] = useState<"waiting" | "scene" | "flat">("waiting");
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = () => setState(canUseWebGL() ? "scene" : "flat");

    if (when === "near") {
      const io = new IntersectionObserver(
        (entries) => {
          // Entries can arrive in a batch, oldest first, so any of them may be the hit.
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          start();
        },
        { rootMargin: "800px 0px" },
      );
      io.observe(marker.current!);
      return () => io.disconnect();
    }

    if (when === "idle") {
      let cancel = () => {};
      const wait = () => {
        // Safari has no requestIdleCallback.
        if (typeof window.requestIdleCallback === "function") {
          const id = window.requestIdleCallback(start, { timeout: 2000 });
          cancel = () => window.cancelIdleCallback(id);
        } else {
          const id = setTimeout(start, 300);
          cancel = () => clearTimeout(id);
        }
      };
      if (document.readyState === "complete") wait();
      else window.addEventListener("load", wait, { once: true });
      return () => {
        window.removeEventListener("load", wait);
        cancel();
      };
    }

    start();
  }, [when]);

  if (state === "waiting") {
    return (
      <>
        <span ref={marker} aria-hidden className="absolute inset-0 -z-10" />
        {pending}
      </>
    );
  }
  // The stand-in can be a separate download too, so it gets its own safety net.
  const flat = <SceneBoundary fallback={null}>{fallback}</SceneBoundary>;
  return state === "flat" ? flat : <SceneBoundary fallback={flat}>{children}</SceneBoundary>;
}
