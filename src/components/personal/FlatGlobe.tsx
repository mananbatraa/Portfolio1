"use client";

import { useEffect, useMemo } from "react";
import { LAND_DOTS } from "@/lib/land-dots";
import { cn } from "@/lib/utils";

type Stop = { city: string; lat: number; lon: number };
type Vec = [number, number, number];
type Props = { stops: Stop[]; focus: number | null; onReady: () => void };

const RAD = Math.PI / 180;
const SIZE = 400;
const R = 180;

const toVec = (lat: number, lon: number): Vec => [
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec): Vec => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};

// The planet seen from straight above the middle of the longest leg, with north up. That view
// always has both ends of the leg on the near side.
function projection(stops: Stop[]) {
  const pts = stops.map((s) => toVec(s.lat, s.lon));
  let far = 1;
  for (let i = 2; i < pts.length; i++) if (dot(pts[i - 1], pts[i]) < dot(pts[far - 1], pts[far])) far = i;
  const [a, b] = [pts[far - 1], pts[far]];
  const front = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  const right = unit([front[2], 0, -front[0]]);
  const up: Vec = [
    front[1] * right[2] - front[2] * right[1],
    front[2] * right[0] - front[0] * right[2],
    front[0] * right[1] - front[1] * right[0],
  ];
  return (v: Vec) => ({
    x: +(SIZE / 2 + R * dot(v, right)).toFixed(1),
    y: +(SIZE / 2 - R * dot(v, up)).toFixed(1),
    near: dot(v, front) > 0.05,
  });
}

function draw(stops: Stop[]) {
  const project = projection(stops);
  let land = "";
  for (let i = 0; i < LAND_DOTS.length; i += 2) {
    const p = project(toVec(LAND_DOTS[i], LAND_DOTS[i + 1]));
    if (p.near) land += `M${p.x} ${p.y}h0`;
  }
  const legs = stops.slice(1).map((s, i) => {
    const [a, b] = [toVec(stops[i].lat, stops[i].lon), toVec(s.lat, s.lon)];
    // Points along the straight chord, pushed out to the surface, trace the great circle.
    const at = (t: number) => project(unit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]));
    return "M" + Array.from({ length: 33 }, (_, k) => at(k / 32)).map((p) => `${p.x} ${p.y}`).join("L");
  });
  return { land, legs, points: stops.map((s) => ({ city: s.city, ...project(toVec(s.lat, s.lon)) })) };
}

// The route as a still drawing, for browsers that can't run the 3D globe.
export default function FlatGlobe({ stops, focus, onReady }: Props) {
  const { land, legs, points } = useMemo(() => draw(stops), [stops]);
  useEffect(onReady, [onReady]);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label={`Map of the route: ${stops.map((s) => s.city).join(" to ")}`}
    >
      <circle cx={SIZE / 2} cy={SIZE / 2} r={R} className="fill-ground stroke-accent/40" />
      <path d={land} className="stroke-white/50" strokeWidth="2.6" strokeLinecap="round" />
      {legs.map((d) => (
        <path key={d} d={d} fill="none" className="stroke-accent" strokeWidth="2.5" strokeLinecap="round" />
      ))}
      {points.map((p, i) => {
        // Labels go outwards from the middle, so they stay clear of the route.
        const out = p.x < SIZE / 2 ? -1 : 1;
        return (
          <g key={p.city} className={cn("transition-opacity duration-300", focus !== null && focus !== i && "opacity-40")}>
            <circle cx={p.x} cy={p.y} r={focus === i ? 8 : 5} className="fill-accent stroke-white" strokeWidth="1.5" />
            <text
              x={p.x + out * 12}
              y={p.y + 5}
              textAnchor={out < 0 ? "end" : "start"}
              className="fill-white stroke-ground font-mono text-[13px] font-semibold [paint-order:stroke] [stroke-width:4px]"
            >
              {p.city}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
