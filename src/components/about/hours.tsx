"use client";

import { useRef } from "react";
import { Layer } from "./layer";
import { Photo } from "./photo";
import { cue } from "./story";
import { ease, mix, sheet, span, type View } from "../story/stage";

type Piece = { kind: "pawn" | "rook" | "king" | "knight"; at: [number, number]; white: boolean };

/**
 * A real finish: the knight goes g1, f3, g5, f7, and the king in the corner has nowhere to go because his
 * own rook and pawns are in the way.
 */
const HOPS: [number, number][] = [[6, 0], [5, 2], [6, 4], [5, 6]];
const PIECES: Piece[] = [
  { kind: "king", at: [7, 7], white: false },
  { kind: "rook", at: [6, 7], white: false },
  { kind: "pawn", at: [6, 6], white: false },
  { kind: "pawn", at: [7, 6], white: false },
  { kind: "pawn", at: [1, 6], white: false },
  { kind: "pawn", at: [0, 5], white: false },
  { kind: "king", at: [4, 0], white: true },
  { kind: "pawn", at: [1, 1], white: true },
  { kind: "pawn", at: [2, 1], white: true },
  { kind: "pawn", at: [7, 1], white: true },
];

/** Turned pieces are drawn from half an outline: [half width, height], from the foot up. */
const TURNED = {
  pawn: [[0.3, 0], [0.3, 0.07], [0.24, 0.12], [0.14, 0.2], [0.1, 0.42], [0.19, 0.46], [0.1, 0.5]],
  rook: [[0.32, 0], [0.32, 0.08], [0.26, 0.14], [0.19, 0.22], [0.17, 0.62], [0.26, 0.68], [0.26, 0.92]],
  king: [[0.35, 0], [0.35, 0.09], [0.28, 0.15], [0.17, 0.26], [0.12, 0.72], [0.24, 0.78], [0.15, 0.82], [0.25, 1.12], [0.06, 1.18]],
};

function outline(kind: Piece["kind"]) {
  const p = new Path2D();
  if (kind === "knight") {
    p.addPath(new Path2D("M-.32 0H.32V-.08L.25 -.14C.3 -.42 .3 -.86 .02 -1.02L-.03 -1.14L-.1 -1.01C-.24 -.95 -.3 -.84 -.4 -.66C-.46 -.54 -.36 -.46 -.27 -.5L-.1 -.57C-.06 -.42 -.24 -.34 -.25 -.14L-.32 -.08Z"));
    return p;
  }
  const half = TURNED[kind];
  half.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y)));
  [...half].reverse().forEach(([x, y]) => p.lineTo(-x, -y));
  p.closePath();
  if (kind === "pawn") p.moveTo(0.165, -0.63);
  if (kind === "pawn") p.arc(0, -0.63, 0.165, 0, 7);
  if (kind === "king") p.addPath(new Path2D("M-.035 -1.16H.035V-1.25H.12V-1.32H.035V-1.42H-.035V-1.32H-.12V-1.25H-.035Z"));
  return p;
}

export function Chess() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shapes = useRef<Record<string, Path2D> | null>(null);
  const paint = (now: number, view: View) => {
    const page = sheet(canvas.current);
    if (!page) return;
    const { ctx, w, h } = page;
    const paths = (shapes.current ??= Object.fromEntries((["pawn", "rook", "king", "knight"] as const).map((k) => [k, outline(k)])));
    const yaw = mix(-0.56, -0.38, view.still ? 1 : span(now, 0, 9));
    const tilt = 0.62;
    const size = Math.min(w * 1.09, h * 1.42);
    const [cx, cy] = [w * 0.525, h * 0.53];
    const spot = (f: number, r: number, z = 0) => {
      const [x, y] = [f - 4, r - 4];
      const X = x * Math.cos(yaw) - y * Math.sin(yaw);
      const Y = x * Math.sin(yaw) + y * Math.cos(yaw);
      const k = size / (13.5 + Y * Math.cos(tilt) - z * Math.sin(tilt));
      return { x: cx + X * k, y: cy - (z * Math.cos(tilt) + Y * Math.sin(tilt)) * k, k, deep: Y };
    };
    const quad = (pts: { x: number; y: number }[], c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    };
    const e = 0.28;
    quad([spot(-e, -e), spot(8 + e, -e), spot(8 + e, -e, -0.5), spot(-e, -e, -0.5)], "#6d4a2c");
    quad([spot(-e, -e), spot(-e, 8 + e), spot(-e, 8 + e, -0.5), spot(-e, -e, -0.5)], "#5a3c23");
    quad([spot(8 + e, -e), spot(8 + e, 8 + e), spot(8 + e, 8 + e, -0.5), spot(8 + e, -e, -0.5)], "#5a3c23");
    quad([spot(-e, -e), spot(8 + e, -e), spot(8 + e, 8 + e), spot(-e, 8 + e)], "#8b5f3c");

    const t = view.still ? 3 : [0, 1, 2].reduce((n, i) => n + ease(now, 0.7 + i * 1.35, 1.85 + i * 1.35), 0);
    const hop = Math.min(2, Math.floor(t));
    for (let f = 0; f < 8; f++)
      for (let r = 0; r < 8; r++) {
        const been = HOPS.some(([a, b], i) => a === f && b === r && t >= i - 0.02);
        quad([spot(f, r), spot(f + 1, r), spot(f + 1, r + 1), spot(f, r + 1)], been ? "#ffd49a" : (f + r) % 2 ? "#ffffff" : "#c99566");
      }

    const inHop = t - hop;
    const [a, b] = [HOPS[hop], HOPS[hop + 1]];
    const high = Math.sin(Math.PI * inHop) * 1.5;
    const fall = view.still ? 1 : ease(now, 4.7, 5.5);
    const all = [...PIECES, { kind: "knight", white: true, at: [mix(a[0], b[0], inHop), mix(a[1], b[1], inHop)] } as Piece];
    all
      .map((p) => ({ p, foot: spot(p.at[0] + 0.5, p.at[1] + 0.5) }))
      .sort((m, n) => n.foot.deep - m.foot.deep)
      .forEach(({ p, foot }) => {
        const flying = p.kind === "knight" ? high : 0;
        ctx.fillStyle = `rgb(3 8 40 / ${0.38 - flying * 0.12})`;
        ctx.beginPath();
        ctx.ellipse(foot.x + foot.k * 0.1, foot.y + foot.k * 0.02, foot.k * (0.38 + flying * 0.08), foot.k * (0.2 + flying * 0.04), 0, 0, 7);
        ctx.fill();
        const top = flying ? spot(p.at[0] + 0.5, p.at[1] + 0.5, flying) : foot;
        ctx.save();
        ctx.translate(top.x, top.y);
        ctx.scale(foot.k * 1.12, foot.k * 1.12);
        if (p.kind === "king" && !p.white) {
          // Slumps against his own rook: he knows.
          ctx.translate(-0.24 * fall, -0.03 * fall);
          ctx.rotate(-0.5 * fall);
        }
        if (p.kind === "knight") {
          ctx.scale(-1, 1);
          ctx.rotate(-Math.sin(Math.PI * 2 * inHop) * 0.12);
        }
        const shade = ctx.createLinearGradient(-0.32, 0, 0.32, 0);
        (p.white ? ["#ffffff", "#f4f1ec", "#a9b3d8"] : ["#39427a", "#10183f", "#060a22"]).forEach((c, i) => shade.addColorStop([0, 0.45, 1][i], c));
        ctx.fillStyle = shade;
        ctx.fill(paths[p.kind]);
        ctx.lineWidth = 0.022;
        ctx.strokeStyle = p.white ? "#0c1f7d" : "#5866b0";
        ctx.stroke(paths[p.kind]);
        if (p.kind === "knight") {
          ctx.fillStyle = "#0c1f7d";
          ctx.beginPath();
          ctx.arc(-0.16, -0.8, 0.032, 0, 7);
          ctx.fill();
        }
        ctx.restore();
      });
  };
  return (
    <Layer part="chess" paint={paint}>
      <div className="art" aria-hidden="true">
        <canvas ref={canvas} />
      </div>
    </Layer>
  );
}

const HOOPS = cue("hoops");
const SPORTS = ["Padel", "Badminton", "Swimming", "Running"] as const;

/** How one letter of a sport's name moves, in shares of its own size. `p` is how far that sport's turn has gone. */
const MOVES: Record<(typeof SPORTS)[number], (x: number, p: number, i: number) => { y?: number; x?: number; turn?: number; skew?: number }> = {
  // The ball comes down on each letter in turn.
  Padel: (x, p) => ({ y: Math.max(0, 1 - Math.abs(x - p * 1.25 + 0.12) * 5) * 0.2 }),
  // Leans back, then swings through.
  Badminton: (x, p) => ({ turn: Math.sin(p * Math.PI * 2 - x * 1.6) * 9 * Math.sin(Math.PI * p), y: Math.sin(p * Math.PI * 2 - x * 1.6) * -0.08 * Math.sin(Math.PI * p) }),
  Swimming: (_x, p, i) => ({ y: Math.sin(p * 15 - i * 0.95) * 0.13 * Math.sin(Math.PI * p) }),
  Running: (_x, p, i) => ({ skew: -13 * Math.sin(Math.PI * p), x: Math.sin(Math.PI * p) * 0.22, y: -Math.abs(Math.sin(p * 19 + i * 1.35)) * 0.12 * Math.sin(Math.PI * p) }),
};

function Letters({ word }: { word: string }) {
  return [...word].map((c, i) => (
    <span key={i} data-l="">
      {c}
    </span>
  ));
}

/** Every sport's name plays itself. Basketball gets the whole screen. */
export function Sports() {
  const paint = (t: number, view: View, el: HTMLElement) => {
    if (view.still) return;
    el.querySelectorAll<HTMLElement>("[data-sport]").forEach((row, k) => {
      const p = span(t, 1.4 + k * 1.3, 2.7 + k * 1.3);
      const size = row.offsetHeight;
      row.toggleAttribute("data-on", p > 0);
      const letters = row.querySelectorAll<HTMLElement>("[data-l]");
      letters.forEach((l, i) => {
        const m = p > 0 && p < 1 ? MOVES[SPORTS[k]](i / (letters.length - 1), p, i) : {};
        l.style.transform = `translate(${((m.x ?? 0) * size).toFixed(1)}px, ${((m.y ?? 0) * size).toFixed(1)}px) rotate(${(m.turn ?? 0).toFixed(2)}deg) skewX(${(m.skew ?? 0).toFixed(2)}deg)`;
      });
      const thing = row.querySelector<HTMLElement>("[data-thing]");
      if (!thing) return;
      const wide = letters[letters.length - 1].offsetLeft + letters[letters.length - 1].offsetWidth;
      thing.style.opacity = p > 0 && p < 1 ? "1" : "0";
      if (k === 0) {
        const n = p * 1.25 * letters.length - 0.5;
        thing.style.transform = `translate(${((p * 1.25 - 0.12) * wide).toFixed(1)}px, ${(-Math.abs(Math.sin(n * Math.PI * 0.8)) * size * 0.5 - size * 0.06).toFixed(1)}px)`;
      } else {
        const at = mix(-0.06, 1.3, p);
        const y = -Math.sin(Math.PI * p) * size * 0.62;
        thing.style.transform = `translate(${(at * wide).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${mix(-52, 128, p).toFixed(1)}deg)`;
      }
    });
    el.querySelector<HTMLElement>(".loud")!.style.opacity = ease(t, HOOPS - 0.3, HOOPS + 0.5).toFixed(3);
    const word = el.querySelectorAll<HTMLElement>("[data-loud] [data-l]");
    const v = span(t, HOOPS + 0.3, HOOPS + 4);
    word.forEach((l, i) => {
      // Dribbled: each letter hits the floor a moment after the one before it.
      const b = Math.abs(Math.sin(v * Math.PI * 3 - i * 0.34)) * (1 - v) * (v > 0 ? 1 : 0);
      const flat = b < 0.12 && v > 0 && v < 0.95 ? 1 - (0.12 - b) * 1.3 * (1 - v) : 1;
      l.style.transform = `translate3d(0, ${(-b * 0.42).toFixed(3)}em, 0) scale(${(2 - flat).toFixed(3)}, ${flat.toFixed(3)})`;
    });
  };
  return (
    <Layer part="sports" paint={paint}>
      <div className="art">
        <Photo name="court" alt="A doubles game on a blue outdoor court on a sunny evening." sizes="(max-width: 48rem) 100vw, 50vw" />
        <ul>
            {SPORTS.map((s) => (
              <li key={s} data-sport="">
                <span className="sr-only">{s}</span>
                <span aria-hidden="true">
                  <Letters word={s} />
                  {s === "Padel" && (
                    <svg data-thing="" viewBox="0 0 40 40">
                      <circle cx="20" cy="20" r="19" fill="#d9f35c" />
                      <path d="M5 9C16 14 16 26 5 31M35 9C24 14 24 26 35 31" fill="none" stroke="#fff" strokeWidth="2.6" />
                    </svg>
                  )}
                  {s === "Badminton" && (
                    <svg data-thing="" viewBox="0 0 60 40">
                      <path d="M44 12L4 1L10 11L1 14L9 20L1 26L10 29L4 39L44 28Z" fill="#fff" />
                      <path d="M20 6V34M32 9V31" stroke="#9fb0e8" strokeWidth="2" />
                      <path d="M44 10C64 10 64 30 44 30Z" fill="#c99566" />
                    </svg>
                  )}
                </span>
              </li>
            ))}
        </ul>
      </div>
      <div className="loud">
        <div className="art">
          <Photo name="gym" alt="The basketball court in Columbia's gym, seen from the floor, with the lion on the wall." sizes="(max-width: 48rem) 100vw, 55vw" />
        </div>
        <h3 data-loud="">
          <span className="sr-only">basketball</span>
          <span aria-hidden="true">
            <Letters word="basketball" />
          </span>
        </h3>
        <p>to name a few.</p>
      </div>
    </Layer>
  );
}
