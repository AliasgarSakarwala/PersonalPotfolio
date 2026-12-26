"use client";

import { useContext, useEffect, useRef, type CSSProperties } from "react";
import { Player, type PageProps } from "../story/player";
import { ease, mix, span, StageContext, type View } from "../story/stage";
import { Paper, readPaper } from "./paper";
import { BANNERS, CLIMB, EXPERIENCE, GLIDE, HOLD, RESEARCH, RISE, TOTAL } from "./plan";
import "./work.css";

type Half = "research" | "experience";

/** How far up the roof is, in screens, and how far apart the banners hang. */
const ROOF = 2.3;
const APART = 1.16;
/** Roof steel to pass on the way up, in screens above the paper. It is nearer than the banners, so it goes by faster. */
const STEEL = [{ up: 0.95, near: 1.5 }, { up: 1.5, near: 1.25 }];
const FELT = ["royal", "clay", "white"] as const;

const soft = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);

/** How high the view is, in screens. */
function height(t: number) {
  let up = ROOF * soft(span(t, RISE + 0.3, RISE + CLIMB));
  BANNERS.forEach((b) => (up += APART * soft(span(t, b.at - 0.2, b.at + GLIDE))));
  // The ball falls back to the floor, and the view starts after it.
  return up - 0.75 * span(t, HOLD + 0.9, TOTAL - 0.8) ** 2;
}
/**
 * Research, then Experience. Research is a paper, set like one that is still in review. Then the view goes
 * up off the top of it, all the way to the roof of the arena, where the banners hang.
 */
export function Work({ only, ...props }: PageProps & { only: Half | null }) {
  const from = only === "experience" ? EXPERIENCE.from : RESEARCH.from;
  const hold = only === "research" ? RESEARCH.hold : EXPERIENCE.hold;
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
    const one = <T extends HTMLElement>(name: string) => el.querySelector<T>(`[data-is="${name}"]`)!;
    const all = <T extends HTMLElement>(name: string) => [...el.querySelectorAll<T>(`[data-is="${name}"]`)];
    const paper = readPaper(el);
    const roof = one("roof");
    const light = one("light");
    const steel = all("steel");
    const names = all("pennant");
    const title = one("names");
    const jobs = all("job");
    const dusk = one("dusk");
    const move = (e: HTMLElement, x: number, y: number, seen: boolean) => {
      // Kept off screen rather than hidden, so nothing has to be drawn again when it arrives.
      e.style.transform = seen ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` : "translate3d(-300vw, 0, 0)";
    };

    const sway = (t: number, since: number, i: number) => {
      const u = Math.max(0, t - since);
      return 3.4 * Math.exp(-u * 0.75) * Math.cos(u * 2.5 + i * 0.7) + 0.35 * Math.sin(t * 0.8 + i * 1.7);
    };

    const paint = (t: number, view: View) => {
      const { w, h } = view;
      const tall = w / h < 1.05;
      const up = height(t);
      paper?.(t, view, up);
      if (view.still) return;

      // The roof.
      const roofing = up > 0.02;
      roof.style.visibility = roofing ? "inherit" : "hidden";
      if (roofing) {
        // The wall starts where the paper ends, and stays put once the view is up among the banners.
        light.style.transform = `translate3d(0, ${(Math.min(0, up - ROOF) * h).toFixed(1)}px, 0)`;
        steel.forEach((s, i) => {
          const y = (up - STEEL[i].up) * STEEL[i].near;
          move(s, 0, (y + 0.4) * h, Math.abs(y) < 1.1);
        });
        const y = up - ROOF;
        const landed = RISE + CLIMB - 1;
        move(title, 0, y * h, Math.abs(y) < 1.1);
        names.forEach((n, i) => (n.style.transform = `rotate(${(sway(t, landed, i) * 1.2).toFixed(2)}deg)`));
        jobs.forEach((j, i) => {
          const b = BANNERS[i];
          const y = up - ROOF - APART * (i + 1);
          move(j, 0, y * h, Math.abs(y) < 1.1);
          j.querySelector<HTMLElement>(".banner")!.style.transform = `rotate(${sway(t, b.at + 1, i).toFixed(2)}deg)`;
          j.querySelectorAll<HTMLElement>("[data-line]").forEach((line, k) => (line.style.opacity = ease(t, b.cues[k] ?? b.end - 0.6, (b.cues[k] ?? b.end - 0.6) + 0.5).toFixed(3)));
        });
      }
      dusk.style.opacity = ease(t, HOLD + 0.7, HOLD + 2.8).toFixed(3);
      stage.page.current!.style.setProperty("--shut", String(ease(t, TOTAL - 1.7, TOTAL - 0.3)));

      // The ball drops back down to the floor, and the court is there to meet it.
      const r = Math.min(w, h) * (tall ? 0.12 : 0.1);
      if (t > HOLD + 0.3) {
        const u = t - HOLD - 0.3;
        stage.ball({ x: w / 2, y: -r * 1.3 + u * u * h * 0.16, r: r * mix(1, 0.55, span(u, 0, 3)) });
      } else stage.ball(null);
    };
    return stage.add(el, [0, TOTAL], paint);
  }, [stage]);

  return (
    <div ref={root} className="scenes">
      {(only !== "experience" || !still) && <Paper />}
      {only !== "research" || !still ? (
        <div className="roof" data-is="roof" data-place="experience">
          <div className="light" data-is="light" />
          {STEEL.map((s) => (
            <div key={s.up} className="steel passing" data-is="steel" style={{ "--near": s.near } as CSSProperties} />
          ))}
          <div className="names" data-is="names">
            <div className="steel" />
            <h2>
              <span className="sr-only">Experience</span>
              <span aria-hidden="true">
                {[..."Experience"].map((c, i) => (
                  <span key={i} className="pennant" data-is="pennant" data-felt={FELT[i % 3]}>
                    {c}
                  </span>
                ))}
              </span>
            </h2>
          </div>
          {BANNERS.map((b, i) => (
            <article key={b.at} className="job" data-is="job">
              <div className="steel" />
              <div className="banner" data-felt={FELT[i % 3]}>
                <h3>{b.place}</h3>
                <p>{b.role}</p>
                <p>{b.when}</p>
              </div>
              <div className="did">
                {b.said.map((s) => (
                  <p key={s} data-line="">
                    {s}
                  </p>
                ))}
                {!alone && !still && i === BANNERS.length - 1 && (
                  <p className="onward" data-line="">
                    And back down to the floor
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : null}
      <div className="dusk" data-is="dusk" />
    </div>
  );
}
