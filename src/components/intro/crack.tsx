import type { RefObject } from "react";
import { chance } from "../story/stage";

/** Broken glass, spreading from the middle of the lens. Drawn once, always the same. */
const { lines, shards } = (() => {
  const arms = 17;
  const steps = [0, 5, 12, 21, 33, 48, 68, 95, 130];
  const at = Array.from({ length: arms }, (_, i) => {
    const a = ((i + (chance(i, 1) - 0.5) * 0.75) / arms) * Math.PI * 2;
    return steps.map((r, k) => {
      const turn = a + (chance(i, k, 2) - 0.5) * 0.13;
      const far = r * (1 + (chance(i, k, 3) - 0.5) * 0.24);
      return [Math.cos(turn) * far, Math.sin(turn) * far] as const;
    });
  });
  const p = ([x, y]: readonly [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const lines: { d: string; w: number }[] = [];
  const shards: { d: string; o: number }[] = [];
  at.forEach((arm, i) => {
    const next = at[(i + 1) % arms];
    // Some cracks run out before they reach the edge.
    const end = chance(i, 9) < 0.35 ? 5 + Math.floor(chance(i, 8) * 2) : steps.length - 1;
    for (let k = 0; k < end; k++) lines.push({ d: `M${p(arm[k])}L${p(arm[k + 1])}`, w: 0.52 - k * 0.045 });
    for (let k = 1; k < 7; k++) {
      if (chance(i, k, 4) < 0.82 - k * 0.1) lines.push({ d: `M${p(arm[k])}L${p(next[k])}`, w: 0.36 - k * 0.03 });
      if (chance(i, k, 6) < 0.4) shards.push({ d: `M${p(arm[k])}L${p(arm[k + 1])}L${p(next[k + 1])}L${p(next[k])}Z`, o: Math.round(3 + chance(i, k, 7) * 13) / 100 });
    }
  });
  return { lines, shards };
})();

/** The lens gives when the ball lands on it. It goes dark right after. */
export function Crack({ ref }: { ref: RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={ref} className="intro-crack" viewBox="-100 -60 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {shards.map((s) => (
        <path key={s.d} d={s.d} fill="#fff" opacity={s.o} />
      ))}
      <g fill="none" stroke="#000" strokeOpacity={0.55} transform="translate(0.35 0.4)">
        {lines.map((l) => (
          <path key={l.d} d={l.d} strokeWidth={l.w * 4.4} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g fill="none" stroke="#fff" strokeOpacity={0.92} strokeLinecap="round">
        {lines.map((l) => (
          <path key={l.d} d={l.d} strokeWidth={l.w * 4.4} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}
