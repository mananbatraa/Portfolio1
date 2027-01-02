"use client";

import { useCallback, useEffect, useState } from "react";

// Types a line out one character at a time. Calling `finish` shows it in full at once.
// The count is stored with the text it belongs to, so a new line starts from nothing on its
// first render instead of flashing a few characters in.
export function useTypewriter(text: string, { speed = 26, instant = false }: { speed?: number; instant?: boolean } = {}) {
  const [typed, setTyped] = useState({ text, count: 0 });
  const count = instant ? text.length : typed.text === text ? typed.count : 0;

  useEffect(() => {
    if (instant) return;
    let n = 0;
    const id = setInterval(() => {
      n++;
      if (n >= text.length) clearInterval(id);
      // `finish` may already have jumped ahead, so never step back.
      setTyped((t) => ({ text, count: t.text === text ? Math.max(t.count, n) : n }));
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, instant]);

  const finish = useCallback(() => setTyped({ text, count: text.length }), [text]);
  return { shown: text.slice(0, count), done: count >= text.length, finish };
}
