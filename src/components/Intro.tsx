"use client";

import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Quest from "@/components/quest/Quest";
import { useBrowserValue, usePrefersReducedMotion } from "@/lib/browser-state";
import { navState } from "@/lib/nav-state";
import { useSideColors } from "@/lib/use-side-colors";

const FROM = "MANAN BATRA";
const TO = "PORTFOLIO";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";
// Module state survives in-app navigation but resets on every full page load,
// so the intro replays on refresh but not when navigating back to home.
let playedThisLoad = false;

type Phase = "name" | "scramble" | "word" | "reveal" | "done";

const IntroContext = createContext(true);

// True once the intro has lifted, so content underneath can start its own entrances.
export const useIntroDone = () => useContext(IntroContext);

// Plays on every page load: the name rises in, scrambles into "PORTFOLIO",
// then a curtain lifts to reveal the page. The laptop frames buffer underneath.
export default function Intro({ children }: { children: ReactNode }) {
  const [timed, setTimed] = useState<Phase>("name");
  const accent = useSideColors("professional").accent;
  const [text, setText] = useState(FROM);
  // Read at first render, before any effect marks the app as mounted.
  const [arrivedInApp] = useState(() => navState.mounted);
  // The name animation plays once per load, and not for visitors who prefer less motion.
  const reduce = usePrefersReducedMotion();
  const played = useBrowserValue(() => playedThisLoad, false);
  const skip = arrivedInApp || reduce || played;
  const phase: Phase = skip ? "done" : timed;
  const done = phase === "done";
  // The story-mode "why are you here?" scene: the landing page's only content, so it opens
  // as soon as the intro is out of the way.
  const [questClosed, setQuestClosed] = useState(false);
  const closeQuest = useCallback(() => setQuestClosed(true), []);

  useEffect(() => {
    if (skip) {
      playedThisLoad = true;
      return;
    }
    document.documentElement.style.overflow = "hidden";
    window.scrollTo(0, 0);
    const timers = [
      setTimeout(() => setTimed("scramble"), 1300),
      setTimeout(() => setTimed("word"), 2400),
      setTimeout(() => setTimed("reveal"), 3200),
      setTimeout(() => {
        // Marked at the end, not the start, so React's dev double-mount still plays it.
        playedThisLoad = true;
        setTimed("done");
        document.documentElement.style.overflow = "";
      }, 4100),
    ];
    return () => {
      timers.forEach(clearTimeout);
      document.documentElement.style.overflow = "";
    };
  }, [skip]);

  // Letters cycle through random glyphs and lock into the target left to right.
  useEffect(() => {
    if (phase !== "scramble") return;
    const start = performance.now();
    const duration = 1000;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const len = Math.round(FROM.length + (TO.length - FROM.length) * t);
      const locked = Math.floor(t * TO.length);
      let out = "";
      for (let i = 0; i < len; i++) {
        out += i < locked ? TO[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setText(out);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setText(TO);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  return (
    <IntroContext.Provider value={done}>
      {children}
      <AnimatePresence>
        {phase !== "done" && (
          <motion.div
            key="intro"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-ground"
            initial={{ clipPath: "inset(0 0 0 0)" }}
            animate={{ clipPath: phase === "reveal" ? "inset(0 0 100% 0)" : "inset(0 0 0 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
            aria-hidden
          >
            <div className="overflow-hidden px-4">
              <motion.p
                className="whitespace-nowrap text-center font-display text-[15vw] leading-none md:text-[10vw]"
                initial={{ y: "110%" }}
                animate={{
                  y: "0%",
                  letterSpacing: phase === "word" || phase === "reveal" ? "0.08em" : "0em",
                  color: phase === "name" ? "#ffffff" : accent,
                  scale: phase === "reveal" ? 0.9 : 1,
                }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                {text}
              </motion.p>
            </div>
            <motion.div
              className="absolute bottom-10 h-px w-40 origin-left bg-accent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 3, ease: "linear" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{done && !questClosed && <Quest key="quest" onClose={closeQuest} />}</AnimatePresence>
    </IntroContext.Provider>
  );
}
