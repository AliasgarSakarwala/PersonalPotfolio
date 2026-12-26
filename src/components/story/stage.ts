"use client";

import { createContext, type RefObject } from "react";

export type View = { w: number; h: number; narrow: boolean; still: boolean };
export type Circle = { x: number; y: number; r: number };
/** Draws one part of the story at `t` seconds since it began. Runs in any order, so it must not remember anything. */
export type Paint = (t: number, view: View, el: HTMLElement) => void;
export type Stage = {
  add: (el: HTMLElement, when: readonly [number, number], paint: Paint) => () => void;
  /** Puts the ball somewhere, or takes it away. */
  ball: (c: Circle | null) => void;
  page: RefObject<HTMLElement | null>;
};

export const StageContext = createContext<Stage | null>(null);
/** No motion wanted: every part shows its finished picture with its words underneath. */
export const StillContext = createContext(false);

/** True once the page has been seen, or is about to be. */
export const AwakeContext = createContext(false);

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const span = (n: number, a: number, b: number) => clamp01((n - a) / (b - a));
export const ease = (n: number, a: number, b: number) => smooth(span(n, a, b));
export const out = (u: number) => 1 - (1 - u) ** 3;

/** The same number between 0 and 1 for the same inputs, every time, so scenes run backwards exactly. */
export const chance = (a: number, b = 0, c = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Sizes a canvas to its box and clears it. Everything is then drawn in CSS pixels. */
export function sheet(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return null;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return null;
  const k = Math.min(devicePixelRatio || 1, w * h > 1.6e6 ? 1.25 : 2);
  const [pw, ph] = [Math.round(w * k), Math.round(h * k)];
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/** A small set of 5 by 7 letters, for the arcade and for lit windows. */
const GLYPHS: Record<string, string> = {
  A: "01110100011000111111100011000110001",
  B: "11110100011000111110100011000111110",
  C: "01111100001000010000100001000001111",
  D: "11110100011000110001100011000111110",
  E: "11111100001000011110100001000011111",
  G: "01111100001000010011100011000101111",
  I: "11111001000010000100001000010011111",
  L: "10000100001000010000100001000011111",
  M: "10001110111010110101100011000110001",
  N: "10001110011010110011100011000110001",
  O: "01110100011000110001100011000101110",
  P: "11110100011000111110100001000010000",
  U: "10001100011000110001100011000101110",
  V: "10001100011000110001100010101000100",
  "!": "00100001000010000100001000000000100",
  " ": "00000000000000000000000000000000000",
};
export const lit = (letter: string, col: number, row: number) => GLYPHS[letter]?.[row * 5 + col] === "1";
export const spell = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) => {
  [...text].forEach((c, i) => {
    for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (lit(c, k, r)) ctx.fillRect(x + (i * 6 + k) * size, y + r * size, size, size);
  });
};
