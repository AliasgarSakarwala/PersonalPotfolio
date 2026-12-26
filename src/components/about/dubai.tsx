"use client";

import { useRef } from "react";
import { Layer } from "./layer";
import { Photo } from "./photo";
import { cue } from "./story";
import { chance, clamp01, mix, sheet, span, spell, type View } from "../story/stage";

/** Handwriting, one stroke set per character, in a 10 by 16 box. */
const HAND: Record<string, string> = {
  "0": "M5 1C1 1 1 15 5 15S9 1 5 1",
  "1": "M2 4L5.4 1V15",
  "2": "M1 4C2 0 9 0 9 5C9 9 2 11 1 15H9.4",
  "4": "M6.4 1L.8 10.4H9.4M7 6.4V15.4",
  "5": "M8.6 1H2.6L2 7C5 5 9 6.5 9 10.5C9 15.4 3 16 1 13",
  "6": "M8 1C3 3 1 8 1.5 11.5C2 16 9 16 9 11C9 7 3 7 1.7 11",
  "7": "M1 1.4H9L4 15",
  "8": "M5 7.5C1 6 1 1 5 1S9 6 5 7.5C0 9 0 15 5 15S10 9 5 7.5",
  "9": "M8.6 5C8 1 1.5 0 1.5 5S8 9 8.6 5C8.6 9 8 12 5.6 15.4",
  "×": "M1.6 5L8.4 12M8.4 5L1.6 12",
  "+": "M5 4.6V12.4M1.2 8.5H8.8",
  "=": "M1.2 6.6H8.8M1.2 10.8H8.8",
};
const SUMS = [
  ["12×12", "=144"],
  ["7×8", "=56"],
  ["96+45", "=141"],
  ["17×6", "=102"],
];

/** The kid, in his number 02 blues. Two running steps and a jump. */
const KID = {
  top: ["...HHHHH..", "..HHHHHHH.", ".HHHHHHHHH", ".HHHHSSSH.", ".HHSSSKSS.", "..HSSSSSS.", "...SSSSS..", "..JJJJJ...", ".JJJWJJJ..", "SJJJWJJJS.", "SSJJJJJSS.", "..JJJJJ..."],
  legs: [
    ["..PPPPP...", ".PPP.PPP..", ".SS...SS..", "CC.....CC."],
    ["..PPPPP...", "...PPPP...", "...SSS....", "...CCCC..."],
    [".PPPPPPP..", "PPP...PPP.", "SS.....SSC", "C.......C."],
  ],
};
const INK: Record<string, string> = { H: "#17110e", S: "#b87b52", K: "#17110e", J: "#2f55ff", W: "#ffffff", P: "#1b34b4", C: "#ffffff" };
const WORD = "CODING";
const GAP = 78;

/** The squares start to flip as he gets into gaming, and he levels up on his origin story. */
const FLIP = cue("gaming") - 1;
const LEVEL = cue("origin") + 0.4;

/** Far towers: distance along, width, height. The tall one and the sail are the ones people know. */
const TOWERS = [[0, 14, 34], [16, 10, 48], [29, 16, 28], [66, 12, 40], [80, 18, 30], [101, 11, 52], [115, 15, 36], [160, 13, 44], [176, 17, 26], [196, 12, 38]] as const;

/** The arcade, drawn small and blown up, so every pixel is square. `s` runs from the start to the level up. */
function arcade(ctx: CanvasRenderingContext2D, W: number, H: number, s: number, narrow: boolean) {
  const rect = (c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const ground = H - Math.round(H * (narrow ? 0.12 : 0.15));
  const start = GAP * 1.1;
  const far = start + GAP * (WORD.length - 0.2);
  const at = far * span(s, 0, 0.8) + 30 * span(s, 0.8, 1);
  // Dusk, in flat bands.
  rect("#0b1130", 0, 0, W, H);
  [["#101a4a", 0.42], ["#152468", 0.55], ["#1d2f86", 0.65], ["#5b4a86", 0.73], ["#a8696c", 0.79], ["#d99a63", 0.84]].forEach(([c, y]) => rect(c as string, 0, ground * ((y as number) + 0.03), W, H));
  for (let i = 0; i < 46; i++) if ((chance(i, 3) * 9 + s * 14) % 3 > 0.5) rect("#c9d4ff", (narrow ? chance(i, 1) : 0.42 + chance(i, 1) * 0.58) * W, (narrow ? 0.38 + chance(i, 2) * 0.16 : chance(i, 2) * 0.5) * ground, 1, 1);
  const sun = { x: W * (narrow ? 0.7 : 0.78), y: ground - 20, r: 24 };
  for (let y = -sun.r; y <= sun.r; y++) {
    const half = Math.round(Math.sqrt(sun.r * sun.r - y * y));
    if (y < 4 || y % 4) rect("#ffc27a", sun.x - half, sun.y + y, half * 2, 1);
  }
  const wrap = 214;
  const back = at * 0.22;
  for (let k = -1; k * wrap < W + back; k++) {
    const x0 = k * wrap - (back % wrap) + (narrow ? -40 : 20);
    for (const [x, w, h] of TOWERS) {
      rect("#0d1540", x0 + x, ground - h, w, h);
      for (let y = 4; y < h - 3; y += 4) for (let c = 2; c < w - 2; c += 3) if (chance(x + c, y, k) > 0.72) rect("#e0a45f", x0 + x + c, ground - h + y, 1, 2);
    }
    // The tall tower: steps in as it climbs, then a needle.
    [[18, 0, 26], [14, 26, 22], [10, 48, 20], [6, 68, 18], [3, 86, 12], [1, 98, 14]].forEach(([w, y, h]) => rect("#0a1136", x0 + 53 - w / 2, ground - y - h, w, h));
    // The sail.
    for (let y = 0; y < 44; y++) rect("#0a1136", x0 + 138, ground - 44 + y, Math.max(1, Math.round(15 * Math.sin(((y + 2) / 47) * Math.PI * 0.62))), 1);
    rect("#0a1136", x0 + 137, ground - 52, 1, 52);
  }
  // Palms, closer.
  for (let k = -1; k * 96 < W + at * 0.55; k++) {
    const x = k * 96 - ((at * 0.55) % 96) + 40;
    rect("#070b22", x, ground - 24, 2, 24);
    [[-8, -22], [-7, -24], [-5, -26], [-3, -27], [0, -27], [3, -26], [5, -25], [7, -23], [8, -21]].forEach(([dx, dy]) => rect("#070b22", x + dx, ground + dy, 3, 2));
  }
  rect("#c99566", 0, ground, W, 3);
  rect("#8b5f3c", 0, ground + 3, W, 1);
  rect("#13206b", 0, ground + 4, W, H);
  for (let r = 0; r * 6 < H - ground; r++) for (let k = -1; k * 14 < W + 14; k++) rect("#0d174f", k * 14 - (Math.floor(at) % 14) + (r % 2) * 7, ground + 4 + r * 6, 13, 5);

  // Quieter behind the words.
  const shade = narrow ? ctx.createLinearGradient(0, H * 0.3, 0, H * 0.5) : ctx.createLinearGradient(W * 0.3, 0, W * 0.52, 0);
  shade.addColorStop(0, "rgb(11 17 48 / 0.86)");
  shade.addColorStop(1, "rgb(11 17 48 / 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, ground);

  const px = Math.round(W * (narrow ? 0.34 : 0.62));
  let lift = 0;
  let got = 0;
  for (let i = 0; i < WORD.length; i++) {
    const d = at - (start + GAP * i - GAP * 0.35);
    lift = Math.max(lift, 32 * (1 - (d / 25) ** 2));
    const x = px - d;
    if (d >= 0) got++;
    const pop = clamp01(d / 16);
    if (pop < 1 && x < W + 10) {
      ctx.globalAlpha = 1 - pop;
      const y = ground - 54 - pop * 14 + (d < 0 ? Math.round(Math.sin(at / 9 + i) * 1.4) : 0);
      rect("#ffc27a", x - 6, y - 2, 11, 11);
      rect("#0b1130", x - 5, y - 1, 9, 9);
      ctx.fillStyle = "#ffffff";
      spell(ctx, WORD[i], x - 3, y, 1);
      ctx.globalAlpha = 1;
    }
  }
  const won = span(s, 0.8, 1);
  if (won > 0) lift = Math.max(lift, Math.abs(Math.sin(won * Math.PI * 2)) * 16);
  const legs = KID.legs[lift > 1 ? 2 : Math.floor(at / 7) % 2];
  [...KID.top, ...legs].forEach((line, y) => [...line].forEach((c, x) => c !== "." && rect(INK[c], px - 5 + x, ground - 16 - Math.round(Math.max(0, lift)) + y, 1, 1)));

  // What he has picked up so far.
  const big = 2;
  const wide = (WORD.length * 8 - 2) * big;
  const left = Math.round(narrow ? (W - wide) / 2 : W * 0.93 - wide);
  const y = Math.round(H * (narrow ? 0.54 : 0.24));
  for (let i = 0; i < WORD.length; i++) {
    const x = left + i * 8 * big;
    rect(i < got ? "#ffc27a" : "#24357f", x - big, y + 8 * big, 7 * big, big);
    if (i < got) {
      ctx.fillStyle = "#ffffff";
      spell(ctx, WORD[i], x, y, big);
    }
  }
  if (won > 0.05) {
    ctx.fillStyle = Math.floor(won * 9) % 2 && won < 0.9 ? "#ffffff" : "#ffc27a";
    spell(ctx, "LEVEL UP!", left + (wide - 53 * big) / 2, y + 12 * big, big);
  }
}

/** Squared paper with sums that solve themselves. Then the squares flip into pixels. */
export function Dubai() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement>(null);
  const paint = (t: number, view: View, el: HTMLElement) => {
    const p = Math.max(2, Math.round(Math.min(view.h / 175, view.w / 130)));
    const square = p * 8;
    el.style.setProperty("--square", `${square}px`);
    el.querySelectorAll<SVGElement>("[data-sum]").forEach((sum, i) => {
      const v = view.still ? 1 : span(t, 0.6 + i * 1.1, 2.2 + i * 1.1);
      const parts = sum.querySelectorAll<SVGPathElement>("path");
      parts.forEach((q, k) => (q.style.strokeDashoffset = String(1 - span(v, k / parts.length, (k + 1) / parts.length))));
    });
    const turn = view.still ? 1 : span(t, FLIP, FLIP + 1.8);
    if (!canvas.current || (turn <= 0 && canvas.current.hidden)) return;
    canvas.current.hidden = turn <= 0;
    if (turn <= 0) return;
    const page = sheet(canvas.current);
    if (!page) return;
    const { ctx, w, h } = page;
    const [W, H] = [Math.ceil(w / p), Math.ceil(h / p)];
    const buffer = (small.current ??= document.createElement("canvas"));
    if (buffer.width !== W || buffer.height !== H) {
      buffer.width = W;
      buffer.height = H;
    }
    const b = buffer.getContext("2d")!;
    arcade(b, W, H, view.still ? 1 : span(t, FLIP + 1, FLIP + 1 + (LEVEL - FLIP - 1) / 0.8), view.narrow);
    if (turn < 1)
      for (let y = 0; y * 8 < H; y++)
        for (let x = 0; x * 8 < W; x++) if (mix(x / (W / 8), chance(x, y), 0.55) > turn * 1.02) b.clearRect(x * 8, y * 8, 8, 8);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buffer, 0, 0, W * p, H * p);
  };

  return (
    <Layer part="dubai" paint={paint}>
      <div className="full">
        <div className="kid">
          <Photo name="kid" alt="Aliasgar as a small boy, smiling at the wheel of a green toy car, in a shirt with a basketball on it." sizes="(max-width: 48rem) 80vw, 36vw" />
        </div>
        <div className="sums" aria-hidden="true">
          {SUMS.map(([ask, answer], i) => (
            <svg key={ask} data-sum="" viewBox={`-2 -2 ${(ask.length + answer.length) * 12 + 26} 20`} style={{ rotate: `${[-2.4, 1.6, -1.2, 2.2][i]}deg` }}>
              {[...ask + answer].map((c, k) => (
                <path key={k} d={HAND[c]} pathLength={1} transform={`translate(${k * 12} 0)`} />
              ))}
              <path className="tick" d="M1 9L6 15L17 -1" pathLength={1} transform={`translate(${(ask.length + answer.length) * 12 + 3} 0)`} />
            </svg>
          ))}
        </div>
        <canvas ref={canvas} hidden aria-hidden="true" />
      </div>
    </Layer>
  );
}
