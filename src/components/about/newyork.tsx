"use client";

import { useRef } from "react";
import { Layer } from "./layer";
import { Photo } from "./photo";
import { cue } from "./story";
import { chance, ease, lit, sheet, span, type View } from "../story/stage";

const NAME = "COLUMBIA";
/** How much of the screen each tower fills. */
const TALL = [0.5, 0.63, 0.54, 0.7, 0.57, 0.66, 0.51, 0.6];

/** Skyline, neighbours, friends, library: each one simply fades in over the last, with its line. */
const TURNS = [-9, cue("amazing"), cue("hustlers"), cue("masters")].map((t) => t - 0.3);

/** Neighbours, one per window. */
const HELLO = ["Hello", "Hola", "مرحبا", "नमस्ते", "你好", "Bonjour", "Ciao", "안녕", "Olá", "Merhaba", "こんにちは", "Hey"];
const SKIN = ["#f0c39c", "#8a5a3c", "#c98e62", "#6f452d", "#e6b088", "#a56b45"];
const HAIR = ["#1a120e", "#5a3420", "#0f0d12", "#b98a4c", "#2b1a14", "#8f8d95"];
const TOPS = ["#1029a0", "#ffffff", "#7a2f2a", "#0b1130", "#2f6f63", "#5d6fd6"];
const STYLES = [
  "M30 44C26 18 74 18 70 44C66 34 58 32 50 32S34 34 30 44Z",
  "M28 62C20 16 80 16 72 62C70 46 66 36 50 34S30 46 28 62Z",
  "M27 40C24 12 40 14 50 12C64 10 78 16 73 42C70 30 62 30 50 31S32 30 27 40Z",
  "M30 40H70C70 18 30 18 30 40ZM24 40H78V44H24Z",
  "M24 76C18 14 82 14 76 76L69 74C73 48 66 36 50 35S27 48 31 74Z",
];

/** A skyline whose windows come on one by one, and then spell something out. */
function skyline(ctx: CanvasRenderingContext2D, w: number, h: number, on: number, name: number, narrow: boolean) {
  const wide = w / NAME.length;
  const cell = wide / 7.4;
  const pane = cell * 0.62;
  const lift = narrow ? 1.2 : 1;
  // Further back: plain shapes, a stepped tower and a needle.
  ctx.fillStyle = "#0d1230";
  for (let i = 0; i < 17; i++) {
    const x = (i / 16) * w - w * 0.04;
    ctx.fillRect(x, h * (1 - (0.48 + chance(i, 5) * 0.24) * lift), w * (0.045 + chance(i, 6) * 0.03), h);
  }
  const step = (x: number, top: number) => [[7, 0], [5, 0.05], [3, 0.09], [1.4, 0.13], [0.35, 0.2]].forEach(([k, y]) => ctx.fillRect(x - (k * wide) / 16, h * (1 - (top + y) * lift), (k * wide) / 8, h));
  step(w * 0.56, 0.68);
  step(w * 0.81, 0.72);
  for (let t = 0; t < NAME.length; t++) {
    const x = t * wide;
    const top = Math.round(h * (1 - TALL[t] * lift));
    ctx.fillStyle = ["#121839", "#0f1531", "#151c42", "#10163a"][t % 4];
    ctx.fillRect(x + wide * 0.015, top, wide * 0.97, h);
    if (t % 3 === 1) ctx.fillRect(x + wide * 0.36, top - cell * 1.6, wide * 0.28, cell * 1.7);
    const lettered = name * NAME.length * 1.12 - t;
    for (let r = 0; top + cell * (r + 1) < h; r++)
      for (let c = 0; c < 7; c++) {
        const part = r >= 2 && r < 9 && c >= 1 && c < 6 && lit(NAME[t], c - 1, r - 2);
        const random = chance(t * 31 + c, r, 1) < on * 0.42;
        const strong = part && lettered > 0;
        const px = x + (wide - cell * 7) / 2 + c * cell + (cell - pane) / 2;
        const py = top + cell * (r + 0.7);
        if (strong) {
          ctx.fillStyle = `rgb(255 190 110 / ${0.2 * Math.min(1, lettered)})`;
          ctx.fillRect(px - pane * 0.45, py - pane * 0.45, pane * 1.9, pane * 1.9);
        }
        ctx.fillStyle = strong ? "#ffe0b0" : random ? `rgb(255 196 120 / ${(0.35 + chance(c, r, t) * 0.5) * (1 - name * 0.82)})` : "#1b2350";
        ctx.fillRect(px, py, pane, pane * 1.12);
      }
  }
}

export function NewYork() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = (t: number, view: View, el: HTMLElement) => {
    const shown = el.querySelectorAll<HTMLElement>("[data-turn]");
    shown.forEach((box, i) => {
      if (view.still) return;
      const on = i ? ease(t, TURNS[i], TURNS[i] + 0.8) : 1;
      const covered = i < 3 && t > TURNS[i + 1] + 0.85;
      box.style.opacity = on.toFixed(3);
      box.style.visibility = on > 0 && !covered ? "inherit" : "hidden";
    });
    el.querySelectorAll<HTMLElement>("[data-window]").forEach((pane, i, all) => {
      // Not in reading order: lights come on all over the building.
      const turn = ((i * 7) % all.length) / all.length;
      pane.toggleAttribute("data-on", view.still || t > TURNS[1] + 0.8 + turn * (cue("diversity") - cue("amazing") + 1));
    });
    if (!view.still && t > TURNS[1] + 0.9) return;
    const page = sheet(canvas.current);
    if (page) skyline(page.ctx, page.w, page.h, view.still ? 1 : span(t, -0.4, cue("behold") - 0.8), view.still ? 1 : span(t, cue("behold") + 0.1, cue("behold") + 2.6), view.narrow);
  };
  return (
    <Layer part="newyork" paint={paint}>
      <div className="art">
        <canvas ref={canvas} data-turn="" aria-hidden="true" />
        <div className="wall" data-turn="" aria-hidden="true">
          {HELLO.map((word, i) => (
              <div key={word} data-window="">
                <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice">
                  <path d="M14 104C14 80 30 74 42 72H58C70 74 86 80 86 104Z" fill={TOPS[(i * 5 + 1) % 6]} />
                  <path d="M43 60H57V74C54 80 46 80 43 74Z" fill={SKIN[i % 6]} opacity="0.84" />
                  <ellipse cx="50" cy="47" rx="17" ry="20" fill={SKIN[i % 6]} />
                  <path d={STYLES[i % 5]} fill={HAIR[(i * 5 + 2) % 6]} />
                  <path d="M42 47v3M58 47v3M44 57c3 3.4 9 3.4 12 0" fill="none" stroke="#1a100b" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
                <span>{word}</span>
              </div>
            ))}
        </div>
        <div className="cover" data-turn="">
          <Photo name="friends" alt="Aliasgar with his arms round two friends, all smiling, in a flat with the city lit up outside the window." sizes="(max-width: 48rem) 100vw, 55vw" />
        </div>
        <div className="cover" data-turn="">
          <Photo name="butler" alt="Butler Library at Columbia at night, every window glowing." sizes="(max-width: 48rem) 100vw, 50vw" />
        </div>
      </div>
    </Layer>
  );
}
