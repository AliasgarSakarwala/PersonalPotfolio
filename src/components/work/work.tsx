"use client";

import { useContext, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { Player, type PageProps } from "../story/player";
import { chance, ease, mix, sheet, span, StageContext, type View } from "../story/stage";
import { curve, diagram, draw, write, type Drawing, type Stroke } from "./chalk";
import { BANNERS, BOARD, CLIMB, EXPERIENCE, GLIDE, HOLD, RESEARCH, RISE, TOTAL } from "./plan";
import "./work.css";

type Half = "research" | "experience";

/** Where each part hangs on the board, in screens. The first is the title. */
const SPOTS: readonly (readonly [number, number])[] = [[0, 0], ...BOARD.map((_, i) => [1.12 * (i + 1), [0.24, -0.1, 0.3, 0][i % 4]] as const)];
/** How far up the roof is, in screens, and how far apart the banners hang. */
const ROOF = 2.3;
const APART = 1.16;
/** Roof steel to pass on the way up, in screens above the board. It is nearer than the banners, so it goes by faster. */
const STEEL = [{ up: 0.95, near: 1.5 }, { up: 1.5, near: 1.25 }];
const FELT = ["royal", "clay", "white"] as const;

const soft = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);

/** The view over the board: it glides from one drawing to the next. */
function over(t: number): readonly [number, number] {
  let [x, y] = SPOTS[0];
  BOARD.forEach((p, i) => {
    const u = soft(span(t, p.at - 0.2, p.at + GLIDE));
    x = mix(x, SPOTS[i + 1][0], u);
    y = mix(y, SPOTS[i + 1][1], u);
  });
  return [x, y];
}
/** How high the view is, in screens. */
function height(t: number) {
  let up = ROOF * soft(span(t, RISE + 0.3, RISE + CLIMB));
  BANNERS.forEach((b) => (up += APART * soft(span(t, b.at - 0.2, b.at + GLIDE))));
  // The ball falls back to the floor, and the view starts after it.
  return up - 0.75 * span(t, HOLD + 0.9, TOTAL - 0.8) ** 2;
}
/** The projector's lamp: two false starts, then on. */
const lamp = (t: number) => (t < 0.35 ? 0 : t < 0.42 ? 0.5 : t < 0.62 ? 0.06 : t < 0.7 ? 0.75 : t < 0.8 ? 0.3 : mix(0.75, 1, ease(t, 0.8, 1.6)));

/**
 * Research, then Experience. Research is the film room: one long chalkboard in the light of a projector.
 * Then the ball comes up through it, and the view goes with it to the roof of the arena, where the banners hang.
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
  const plays = useMemo<Drawing[]>(() => BOARD.map((_, i) => diagram(i)), []);

  useEffect(() => {
    const el = root.current!;
    const one = <T extends HTMLElement>(name: string) => el.querySelector<T>(`[data-is="${name}"]`)!;
    const all = <T extends HTMLElement>(name: string) => [...el.querySelectorAll<T>(`[data-is="${name}"]`)];
    const film = one("film");
    const board = one("board");
    const canvas = one<HTMLCanvasElement>("chalk");
    const spots = all("spot");
    const unlit = one("unlit");
    const roof = one("roof");
    const light = one("light");
    const steel = all("steel");
    const names = all("pennant");
    const title = one("names");
    const jobs = all("job");
    const dusk = one("dusk");
    const written = one("written");
    const move = (e: HTMLElement, x: number, y: number, seen: boolean) => {
      // Kept off screen rather than hidden, so nothing has to be drawn again when it arrives.
      e.style.transform = seen ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)` : "translate3d(-300vw, 0, 0)";
    };

    /** The line from one drawing to the next, and the one under the title. In screens. */
    const links: Stroke[] = [];
    let narrow: boolean | null = null;
    const link = (tall: boolean) => {
      if (narrow === tall) return;
      narrow = tall;
      links.length = 0;
      const low = tall ? 0.7 : 0.735;
      const under = curve([0.06, low], [0.3, low - 0.012], [0.62, low + 0.008], [0.9, low - 0.004], [1.03, low + 0.06], [SPOTS[1][0] - 0.03, SPOTS[1][1] + 0.62]);
      links.push({ points: under.map(([x, y], i) => [x, y + (chance(i, 2) - 0.5) * 0.002]), at: 2.5, for: 3.6, shade: "clay", head: true });
      BOARD.slice(0, -1).forEach((p, i) => {
        const [a, b] = [SPOTS[i + 1], SPOTS[i + 2]];
        links.push({ points: curve([a[0] + 0.965, a[1] + 0.42], [a[0] + 1.03, a[1] + 0.5], [b[0] - 0.05, b[1] + 0.5], [b[0] + 0.012, b[1] + 0.42]), at: p.end - 0.7, for: 1.7, shade: "clay", dash: true, head: true });
      });
    };

    const sway = (t: number, since: number, i: number) => {
      const u = Math.max(0, t - since);
      return 3.4 * Math.exp(-u * 0.75) * Math.cos(u * 2.5 + i * 0.7) + 0.35 * Math.sin(t * 0.8 + i * 1.7);
    };

    const paint = (now: number, view: View) => {
      if (view.still) return;
      const t = now;
      const { w, h } = view;
      const tall = w / h < 1.05;
      const up = height(t);

      // The film room.
      const filming = up < 1.02;
      film.style.visibility = filming ? "inherit" : "hidden";
      if (filming) {
        const [cx, cy] = over(t);
        const drop = up * h;
        film.style.transform = `translate3d(0, ${drop.toFixed(1)}px, 0)`;
        const wrap = (n: number) => -(((n % 1024) + 1024) % 1024);
        board.style.transform = `translate3d(${wrap(cx * w).toFixed(1)}px, ${wrap(cy * h).toFixed(1)}px, 0)`;
        spots.forEach((s, i) => {
          const [x, y] = [SPOTS[i][0] - cx, SPOTS[i][1] - cy];
          move(s, x * w, y * h, Math.abs(x) < 1.05);
          if (!i) return;
          const p = BOARD[i - 1];
          const cues = [p.at + GLIDE * 0.55, ...p.cues];
          [...s.children].forEach((line, k) => ((line as HTMLElement).style.opacity = ease(t, cues[k], cues[k] + 0.5).toFixed(3)));
        });
        written.style.clipPath = `inset(-20% ${((1 - ease(t, 1.1, 2.7)) * 104).toFixed(2)}% -20% -2%)`;
        unlit.style.opacity = (1 - lamp(t)).toFixed(3);

        const page = sheet(canvas);
        if (page) {
          const { ctx } = page;
          link(tall);
          const thick = Math.max(3, Math.min(w, h * 1.5) * 0.0038);
          for (const l of links) draw(ctx, l, t, thick * 1.15, ([x, y]) => [(x - cx) * w, (y - cy) * h]);
          plays.forEach((d, i) => {
            const [x, y] = [SPOTS[i + 1][0] - cx, SPOTS[i + 1][1] - cy];
            if (Math.abs(x) > 1.05) return;
            // Half a court is 50 by 47 feet. On the right, or below the words on a tall screen.
            const box = tall ? { x: 0.06, y: 0.5, w: 0.88, h: 0.42 } : { x: 0.47, y: 0.12, w: 0.49, h: 0.8 };
            const k = Math.min((box.w * w) / 50, (box.h * h) / 47);
            const left = (x + box.x + box.w / 2) * w - 25 * k;
            const top = (y + box.y + box.h / 2) * h - 23.5 * k;
            const place = ([a, b]: readonly [number, number]) => [left + a * k, top + b * k] as const;
            const s = t - BOARD[i].at - GLIDE * 0.45;
            for (const stroke of d.strokes) draw(ctx, stroke, s, thick, place);
            for (const letter of d.letters) write(ctx, letter, s, k * 2.5, place);
          });
        }
      }

      // The roof.
      const roofing = up > 0.02;
      roof.style.visibility = roofing ? "inherit" : "hidden";
      if (roofing) {
        // The wall starts where the board ends, and stays put once the view is up among the banners.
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

      // The ball: up through the film room, then back down to the floor.
      const r = Math.min(w, h) * (tall ? 0.12 : 0.1);
      const x = w / 2;
      if (t > RISE && t < RISE + CLIMB + 0.6) {
        const u = t - RISE;
        const rise = 1 - (1 - span(u, 0, 1.5)) ** 2.4;
        const fall = Math.max(0, u - CLIMB + 1.3) ** 2 * 0.62;
        stage.ball({ x, y: h + r * 1.2 - rise * h * 0.7 + fall * h, r });
      } else if (t > HOLD + 0.3) {
        const u = t - HOLD - 0.3;
        stage.ball({ x, y: -r * 1.3 + u * u * h * 0.16, r: r * mix(1, 0.55, span(u, 0, 3)) });
      } else stage.ball(null);
    };
    return stage.add(el, [0, TOTAL], paint);
  }, [plays, stage]);

  return (
    <div ref={root} className="scenes">
      {only !== "experience" || !still ? (
        <div className="film" data-is="film" data-place="research">
          <div className="board" data-is="board" />
          <canvas data-is="chalk" aria-hidden="true" />
          <div className="spot title" data-is="spot">
            <h2 data-is="written">Research</h2>
          </div>
          {BOARD.map((p) => (
            <article key={p.at} className="spot" data-is="spot">
              <h3>{p.title}</h3>
              {p.said.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </article>
          ))}
          <div className="beam" />
          <div className="unlit" data-is="unlit" />
        </div>
      ) : null}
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
                    <span className="with-wheel">Scroll to go back down to the floor</span>
                    <span className="with-touch">Swipe up to go back down to the floor</span>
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
