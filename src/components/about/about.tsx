"use client";

import { useCallback, useRef } from "react";
import { Player, type PageProps } from "../story/player";
import { clamp01, ease, mix, type View } from "../story/stage";
import "./about.css";
import { Dubai } from "./dubai";
import { End } from "./end";
import { Hello } from "./hello";
import { Chess, Sports } from "./hours";
import { Lake, Leaving, Ubc } from "./kelowna";
import { Lego } from "./lego";
import { NewYork } from "./newyork";
import { cue, HOLD, LINES, PARTS, TOTAL, FIRST } from "./story";

/** Dark words while the paper is up, and room for the giant word. */
const PAPER = PARTS.dubai[0] + cue("gaming") - 0.2;
const HOOPS = PARTS.sports[0] + cue("hoops");

/**
 * The page about Aliasgar: his story running down one side like the words of a song, and a picture for
 * each part of it on the other.
 */
export function About(props: PageProps) {
  const words = useRef<HTMLDivElement>(null);
  const rows = useRef({ size: "", tops: [] as number[], times: [] as number[] });

  /** The running text: the current line is bright and in the same place every time. */
  const tell = useCallback((t: number, { w, h }: View) => {
    const el = words.current;
    if (!el) return;
    // Measured again only when the screen has changed.
    const size = `${w} ${h} ${el.offsetHeight}`;
    if (rows.current.size !== size) {
      const room = el.parentElement!.clientHeight;
      // Every line starts at the same height, except one too tall to fit from there, which starts higher.
      const tops = [...el.children].map((l) => (l as HTMLElement).offsetTop + Math.min(Math.max(0, el.offsetTop - room * 0.17), Math.max(0, (l as HTMLElement).offsetHeight - (room * 0.78 - el.offsetTop))));
      // The further the words have to move, the longer they take, so they never jump.
      const times = tops.map((y, i) => (i ? Math.min(1.9, Math.max(0.95, ((y - tops[i - 1]) / room) * 4.2)) : 0));
      rows.current = { size, tops, times };
    }
    const { tops, times } = rows.current;
    let y = tops[0];
    let line = 0;
    for (let i = 1; i < LINES.length; i++) {
      const u = ease(t, LINES[i].at + 0.3 - times[i], LINES[i].at + 0.3);
      if (u <= 0) break;
      y = mix(tops[i - 1], tops[i], u);
      line = i - 1 + u;
    }
    el.style.transform = `translate3d(0, ${(-y).toFixed(1)}px, 0)`;
    // The giant word needs the room below its line.
    const room = 1 - ease(t, HOOPS - 0.6, HOOPS) * (1 - ease(t, PARTS.lego[0] + 0.1, PARTS.lego[0] + 0.7));
    [...el.children].forEach((l, i) => {
      const d = i - line;
      const o = d < 0 ? Math.max(0, mix(1, 0.3, clamp01(-d)) - Math.max(0, -d - 1) * 0.16) : mix(1, 0.24, clamp01(d)) * clamp01(3 - d) * (d > 0.99 || LINES[i].part === "lego" ? room : 1);
      (l as HTMLElement).style.opacity = o.toFixed(3);
    });
    const box = el.parentElement!;
    box.style.opacity = (ease(t, PARTS.dubai[0] - 0.1, PARTS.dubai[0] + 0.6) * (1 - ease(t, PARTS.end[0] - 0.7, PARTS.end[0] - 0.1))).toFixed(3);
    box.toggleAttribute("data-ink", t < PAPER);
    box.style.setProperty("--h", `${h}px`);
  }, []);

  return (
    <Player {...props} from={props.alone ? FIRST : 0} className="about" hold={HOLD} total={TOTAL} onTime={tell}>
      <Hello />
      <Dubai />
      <Ubc />
      <Lake />
      <Leaving />
      <NewYork />
      <Chess />
      <Sports />
      <Lego />
      <End />
      {!props.still && (
        <div className="telling">
          <div ref={words}>
            {LINES.map((l) => (
              <p key={l.at} data-long={l.long || undefined}>
                {l.text}
              </p>
            ))}
          </div>
        </div>
      )}
    </Player>
  );
}
