"use client";

import { useContext, useEffect, useRef, type ReactNode } from "react";
import { LINES, PARTS, type Part } from "./story";
import { StageContext, StillContext, type Paint } from "../story/stage";

/**
 * One part of the story. They all lie on top of each other on a single pinned screen and fade from one to
 * the next, always the same way. `paint` gets the seconds since this part began.
 */
export function Layer({ part, paint, children }: { part: Part; paint?: Paint; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const stage = useContext(StageContext)!;
  const still = useContext(StillContext);
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => stage.add(ref.current!, PARTS[part], (t, view, el) => latest.current?.(t, view, el)), [stage, part]);
  return (
    <section ref={ref} className={`layer ${part}`}>
      {children}
      {still && (
        <div className="told">
          {LINES.filter((l) => l.part === part).map((l) => (
            <p key={l.at}>{l.text}</p>
          ))}
        </div>
      )}
    </section>
  );
}

/** Words that belong to a layer and come in at a moment in it. They only fade, so screen readers get them all. */
export function Beat({ from, children }: { from: number; children: ReactNode }) {
  return (
    <div data-beat="" data-from={from}>
      {children}
    </div>
  );
}
