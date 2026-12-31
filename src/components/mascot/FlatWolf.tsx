import type { Outfit } from "@/components/mascot/Wolf";

type Props = { className?: string; outfit: Outfit; label?: string };

// Wolfie as a flat drawing, for browsers that can't show the 3D one. Colours match the
// PALETTE in Wolf.tsx, copied here because importing it would pull in three.js.
export default function FlatWolf({ className, outfit, label = "Manan as a wolf mascot" }: Props) {
  const suit = outfit === "professional";
  return (
    <svg viewBox="0 0 120 160" className={className} role="img" aria-label={label} data-flat-wolf={outfit}>
      <g stroke="#101116" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M84 128q24-2 20-28q-14 2-22 16z" fill="#7b8391" />
        <path d="M44 132h14v16H40q0-8 4-10zM62 132h14v6q4 2 4 10H62z" fill={suit ? "#1a1b20" : "#3b404c"} />
        <path d="M34 152q0-8 10-8h14v8zM62 152v-8h14q10 0 10 8z" fill="#f2eee4" />
        <path d="M38 88h44q8 24 4 48H34q-4-24 4-48z" fill={suit ? "#30323a" : "#454955"} />
        {suit ? (
          <>
            <path d="M48 88h24l-12 30z" fill="#f4f3ef" />
            <path d="M58 92h4l3 14-5 8-5-8z" fill="#0f1013" strokeWidth="1" />
          </>
        ) : (
          <>
            <path d="M46 116h28l5 14H41z" fill="#363a45" />
            <path d="M54 92v12M66 92v12" fill="none" stroke="#f4f3ef" />
          </>
        )}
        <path d="M22 44L26 8l24 20zM98 44L94 8 70 28z" fill="#2b2f38" />
        <path d="M30 32l1-14 12 11zM90 32l-1-14-12 11z" fill="#d39a98" strokeWidth="1" />
        <path d="M60 22c28 0 42 16 42 36 0 22-20 36-42 36S18 80 18 58c0-20 14-36 42-36z" fill="#2b2f38" />
        <path d="M20 66l8-20 8 6 8-14 10 10 6 18 6-18 10-10 8 14 8-6 8 20C96 84 78 93 60 93S24 84 20 66z" fill="#7b8391" strokeWidth="0" />
        <path d="M26 76l10-10 10 8 14-8 14 8 10-8 10 10C86 88 74 93 60 93S34 88 26 76z" fill="#e3e5e9" strokeWidth="0" />
        <circle cx="43" cy="58" r="6.5" fill="#f2b33d" />
        <circle cx="77" cy="58" r="6.5" fill="#f2b33d" />
        <circle cx="44" cy="58" r="2" fill="#101116" />
        <circle cx="76" cy="58" r="2" fill="#101116" />
        <path d="M53 69h14l-7 8z" fill="#17181d" />
        <path d="M60 77v4q-6 6-11 1M60 81q6 6 11 1" fill="none" />
      </g>
    </svg>
  );
}
