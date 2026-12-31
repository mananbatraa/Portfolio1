"use client";

import dynamic from "next/dynamic";
import FlatWolf from "@/components/mascot/FlatWolf";
import type { WolfStageProps } from "@/components/mascot/WolfStage";
import Scene3D from "@/components/three/Scene3D";

// WebGL only runs in the browser, so the wolf skips server rendering.
const WolfStage = dynamic(() => import("@/components/mascot/WolfStage"), { ssr: false });

type Props = WolfStageProps & {
  /** When to load him. He waits for the page to go idle unless he is the main thing on it. */
  when?: "now" | "idle";
};

export default function WolfMascot({ when = "idle", ...wolf }: Props) {
  return (
    <Scene3D
      when={when}
      pending={<div className={wolf.className} aria-hidden />}
      fallback={<FlatWolf className={wolf.className} outfit={wolf.outfit} label={wolf.label} />}
    >
      <WolfStage {...wolf} />
    </Scene3D>
  );
}
