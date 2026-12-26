"use client";

import { useImperativeHandle, useRef, type ButtonHTMLAttributes, type CSSProperties, type Ref } from "react";
import { COUNTDOWN } from "./timeline";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const PLATES = {
  "Quick menu": "quick-menu",
  "Skip intro": "skip-intro",
  "Close menu": "close-menu",
  "Skip play": "skip-play",
  "Back to court": "back-to-court",
  Pause: "pause",
  Play: "play",
} as const;

/** A walnut and brass nameplate, the same kind that hangs over each locker. Its light comes on under the pointer. */
export function Plate({ name, className = "", ...rest }: Props & { name: keyof typeof PLATES }) {
  const file = (state: string) => `url("/intro/btn-${PLATES[name]}-${state}.webp")`;
  return (
    <button {...rest} type="button" className={`plate ${className}`} style={{ "--idle": file("idle"), "--lit": file("lit") } as CSSProperties}>
      <span className="sr-only">{name}</span>
    </button>
  );
}

/** Halfway between each bulb and the next, clockwise from the top, in the board's own 400 by 100 space. */
const GAPS = [[222, 12], [244, 12], [267, 12], [289, 12], [311, 12], [333, 12], [355, 12], [377, 14], [388, 28], [388, 50], [388, 72], [377, 86], [355, 88], [333, 88], [311, 88], [289, 88], [267, 88], [244, 88], [222, 88], [200, 88], [178, 88], [156, 88], [133, 88], [111, 88], [89, 88], [67, 88], [45, 88], [23, 86], [12, 72], [12, 50], [12, 28], [23, 14], [45, 12], [67, 12], [89, 12], [111, 12], [133, 12], [156, 12], [178, 12]];
const BULBS = GAPS.length + 1;

/** An outline round the first n bulbs, cut square across the channel they sit in. */
function reached(n: number) {
  if (n === 0) return "inset(50%)";
  if (n > GAPS.length) return "none";
  const [x, y] = GAPS[n - 1];
  const [left, top, right, bottom] = [17, 17, 383, 83];
  const side = x > right ? 1 : x < left ? 3 : y > 50 ? 2 : n > 20 ? 4 : 0;
  const outer = [[200, 0], [400, 0], [400, 100], [0, 100], [0, 0]].slice(0, side + 1);
  const inner = [[200, top], [right, top], [right, bottom], [left, bottom], [left, top]].slice(0, side + 1);
  const cut = side === 1 ? [[400, y], [right, y]] : side === 3 ? [[0, y], [left, y]] : side === 2 ? [[x, 100], [x, bottom]] : [[x, 0], [x, top]];
  return `polygon(${[...outer, ...cut, ...inner.reverse()].map(([a, b]) => `${a / 4}% ${b}%`).join(",")})`;
}

/* The shot clock: seven segments a digit, drawn in the button's own 400 by 100 space. */
const WIDE = 18;
const TALL = 33;
const THICK = 4.8;
const bar = (x: number, y: number, long: number, upright: boolean) => {
  const h = THICK / 2;
  const g = 0.5;
  const along = [[g, 0], [g + h, -h], [long - g - h, -h], [long - g, 0], [long - g - h, h], [g + h, h]];
  return "M" + along.map(([a, b]) => (upright ? [x + b, y + a] : [x + a, y + b]).map((n) => n.toFixed(2)).join(" ")).join("L") + "Z";
};
const half = TALL / 2;
const SEGMENTS = [
  bar(0, 0, WIDE, false),
  bar(WIDE, 0, half, true),
  bar(WIDE, half, half, true),
  bar(0, TALL, WIDE, false),
  bar(0, half, half, true),
  bar(0, 0, half, true),
  bar(0, half, WIDE, false),
];
const DIGITS = ["012345", "12", "01643", "01623", "5612", "05623", "056423", "012", "0123456", "012356"];
const draw = (digit: string) => (digit === "" ? "" : [...DIGITS[Number(digit)]].map((s) => SEGMENTS[Number(s)]).join(""));
const ALL = SEGMENTS.join("");
const PLACES = ["translate(50 33.5)", "translate(82.5 33.5)"];

export type TipClock = { show: (count: number) => void };

/** The Tip off scoreboard. Its clock runs down and its bulbs light one at a time, both from the same count. */
export function TipOff({ clock, idle, className = "", ...rest }: Props & { clock: Ref<TipClock>; idle: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const tens = useRef<SVGPathElement>(null);
  const ones = useRef<SVGPathElement>(null);
  const point = useRef<SVGCircleElement>(null);
  const shown = useRef({ text: "10", bulbs: 0 });

  useImperativeHandle(clock, () => ({
    show(count) {
      const left = Math.max(0, COUNTDOWN - count);
      // Tenths under five seconds, as on a real shot clock.
      const fine = left <= 5;
      const text = fine ? (Math.floor(left * 10) / 10).toFixed(1) : String(Math.ceil(left));
      if (text !== shown.current.text) {
        shown.current.text = text;
        const [a, b] = fine ? text.split(".") : text.padStart(2, " ");
        tens.current?.setAttribute("d", draw(a.trim()));
        ones.current?.setAttribute("d", draw(b));
        point.current?.setAttribute("opacity", fine ? "1" : "0");
        button.current?.toggleAttribute("data-late", left <= 3);
      }
      const bulbs = Math.min(BULBS, Math.floor((count / COUNTDOWN) * (BULBS + 1)));
      if (bulbs !== shown.current.bulbs) {
        shown.current.bulbs = bulbs;
        button.current?.style.setProperty("--reached", reached(bulbs));
      }
    },
  }));

  return (
    <button {...rest} ref={button} type="button" className={`tip ${className}`}>
      <span className="tip-bulbs" />
      <svg viewBox="0 0 400 100" aria-hidden="true">
        <g transform="translate(5.5 0) skewX(-5)">
          {PLACES.map((at) => (
            <path key={at} className="tip-ghost" transform={at} d={ALL} />
          ))}
          {!idle && (
            <g className="tip-digits">
              <path ref={tens} transform={PLACES[0]} d={draw("1")} />
              <path ref={ones} transform={PLACES[1]} d={draw("0")} />
              <circle ref={point} cx="75.3" cy="65.6" r="3.5" opacity="0" />
            </g>
          )}
        </g>
      </svg>
      <span className="sr-only">Tip off</span>
    </button>
  );
}
