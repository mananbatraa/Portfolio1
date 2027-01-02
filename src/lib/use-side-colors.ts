"use client";

import { useBrowserValue } from "@/lib/browser-state";
import { DEFAULT_PALETTE, isPalette, palettes, type PaletteName, type Side, type SideColors } from "@/lib/palettes";

// The boot script in the page head sets this before React starts.
function currentPalette(): PaletteName {
  const current = document.documentElement.dataset.palette;
  return isPalette(current) ? current : DEFAULT_PALETTE;
}

// Hex colours for code that can't use CSS variables (three.js materials, framer colour tweens).
export function useSideColors(side: Side): SideColors {
  const name = useBrowserValue(currentPalette, DEFAULT_PALETTE);
  return palettes[name][side];
}
