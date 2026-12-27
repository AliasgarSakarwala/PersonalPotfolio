"use client";

import { useContext, useEffect, useRef } from "react";
import { Player, type PageProps } from "../story/player";
import { ease, mix, span, StageContext, type View } from "../story/stage";
import { readResume, Resume } from "./cv";
import { Paper, readPaper, soft } from "./paper";
import { ARRIVE, EXPERIENCE, HOLD, NEXT, RESEARCH, TOTAL } from "./plan";
import "./work.css";

type Half = "research" | "experience";

/** The gap of dark desk between the paper and the résumé, in screens. */
const GAP = 0.05;

/** Research, then Experience: a paper that is still in review, and under it a résumé with two sides. */
export function Work({ only, ...props }: PageProps & { only: Half | null }) {
  const from = only === "experience" ? EXPERIENCE.first : only === "research" ? RESEARCH.first : 0;
  const hold = only === "research" ? RESEARCH.hold : only === "experience" ? EXPERIENCE.hold : HOLD;
  return (
    // Starts afresh when it is opened as something else, so nothing it has measured is stale.
    <Player key={only ?? "both"} {...props} className="work" from={from} hold={hold} total={only === "research" ? RESEARCH.hold : TOTAL}>
      <Scenes alone={props.alone} still={props.still} only={only} />
    </Player>
  );
}

function Scenes({ alone, still, only }: { alone: boolean; still: boolean; only: Half | null }) {
  const stage = useContext(StageContext)!;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const paper = readPaper(el);
    const resume = readResume(el, only === "experience" ? EXPERIENCE.from : null);
    const dusk = el.querySelector<HTMLElement>('[data-is="dusk"]')!;

    const paint = (t: number, view: View) => {
      const { w, h } = view;
      const gone = (1 + GAP) * soft(span(t, NEXT, ARRIVE));
      paper?.(t, view, gone);
      resume?.(t, view, 1 + GAP - gone);
      if (view.still) return;
      dusk.style.opacity = ease(t, HOLD + 0.7, HOLD + 2.8).toFixed(3);
      stage.page.current!.style.setProperty("--shut", String(ease(t, TOTAL - 1.7, TOTAL - 0.3)));

      // The ball drops back down to the floor, and the court is there to meet it.
      const r = Math.min(w, h) * (w / h < 1.05 ? 0.12 : 0.1);
      if (t > HOLD + 0.3) {
        const u = t - HOLD - 0.3;
        stage.ball({ x: w / 2, y: -r * 1.3 + u * u * h * 0.16, r: r * mix(1, 0.55, span(u, 0, 3)) });
      } else stage.ball(null);
    };
    return stage.add(el, [0, TOTAL], paint);
  }, [only, stage]);

  return (
    <div ref={root} className="scenes">
      {only !== "experience" && <Paper />}
      {only !== "research" && <Resume onward={!alone && !still} />}
      <div className="dusk" data-is="dusk" />
    </div>
  );
}
