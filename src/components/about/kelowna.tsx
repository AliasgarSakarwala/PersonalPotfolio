"use client";

import type { CSSProperties } from "react";
import { Layer } from "./layer";
import { Photo } from "./photo";
import { cue } from "./story";
import { chance, ease, span, type View } from "../story/stage";

const CAPS = Array.from({ length: 9 }, (_, i) => ({ x: 4 + i * 11 + chance(i, 7) * 6, size: 4.5 + chance(i, 8) * 5.5, late: chance(i, 9) * 1.6, turn: (chance(i, 4) - 0.5) * 620 }));
const HALF = "(max-width: 48rem) 100vw, 50vw";

/** Graduation, caps in the air. */
export function Ubc() {
  const paint = (t: number, view: View, el: HTMLElement) => {
    if (view.still) return;
    el.querySelector<HTMLElement>("[data-over]")!.style.opacity = ease(t, cue("maths") - 0.3, cue("maths") + 0.5).toFixed(3);
    el.querySelectorAll<SVGElement>("[data-cap]").forEach((cap, i) => {
      const c = CAPS[i];
      // Thrown: quick off the hand, slow at the top, and back down past the bottom.
      const v = span(t, 0.3 + c.late, 4.3 + c.late);
      const high = Math.sin(Math.PI * v) * (0.72 + chance(i, 2) * 0.4);
      cap.style.transform = `translate3d(0, ${(-high * view.h).toFixed(1)}px, 0) rotate(${(v * c.turn).toFixed(1)}deg)`;
    });
  };
  return (
    <Layer part="ubc" paint={paint}>
      <div className="art">
        <Photo name="graduate" alt="Aliasgar in his graduation cap and gown, smiling and holding his University of British Columbia degree." sizes={HALF} />
        <Photo data-over="" name="graduates" alt="Aliasgar and two friends in graduation gowns on the campus lawn, holding flowers." sizes={HALF} />
      </div>
      <div className="caps" aria-hidden="true">
        {CAPS.map((c, i) => (
          <svg key={i} data-cap="" viewBox="0 0 100 78" style={{ left: `${c.x}%`, width: `clamp(3rem, ${c.size}vw, 9rem)` }}>
            <path d="M24 40V58C34 68 66 68 76 58V40L50 52Z" fill="#0a0d1c" />
            <path d="M50 8L98 30L50 52L2 30Z" fill="#171c36" />
            <path d="M50 30L86 37V58" fill="none" stroke="#c99566" strokeWidth="3" />
            <path d="M82 56H90L92 72H80Z" fill="#c99566" />
          </svg>
        ))}
      </div>
    </Layer>
  );
}

/** Everything on the line, and the second each one comes up. In between they hang still, long enough to look at. */
const [NATURE, FISHING, PEOPLE] = [cue("nature"), cue("fishing"), cue("people")];
const CATCH = [
  { src: "lake", w: 1242, h: 1722, at: -9, alt: "Okanagan Lake on a clear day: hills, a paddleboarder, and an inflatable boat on the shore." },
  { src: "view", w: 1449, h: 1340, at: NATURE, alt: "Spring trees and a green lawn, with Okanagan Lake and the hills behind." },
  { src: "stars", w: 1222, h: 1500, at: NATURE + 3.1, alt: "A sky full of stars over snow and tall pines." },
  { src: "fishing", w: 1453, h: 1700, at: FISHING, alt: "Aliasgar in a sun hat and sunglasses, grinning in an inflatable boat with a small fish in his hands." },
  { src: "ring", w: 946, h: 1500, at: PEOPLE, alt: "Aliasgar and a friend in a boxing ring, lifting a third friend who is wearing a champion's belt." },
  { src: "dinner", w: 1500, h: 1179, at: PEOPLE + 2.8, alt: "Three friends sitting on the floor around a big shared meal." },
  { src: "pizza", w: 1125, h: 1500, at: PEOPLE + 5.6, alt: "Aliasgar pulling a face at the camera in a car, he and a friend both holding huge slices of pizza." },
  { src: "garage", w: 1222, h: 1500, at: PEOPLE + 8.4, alt: "Aliasgar and a friend with their arms round each other, smiling." },
] as const;

/** Which photo is in the middle, as a number that runs from one to the next. Each move takes a slow second and a bit. */
const middle = (t: number) => CATCH.slice(1).reduce((n, c) => n + ease(t, c.at - 0.75, c.at + 0.4), 0);

/** Four years of photos, hung on a fishing line. */
export function Lake() {
  const paint = (t: number, view: View, el: HTMLElement) => {
    if (view.still) return;
    const net = el.querySelector<HTMLElement>(".catch")!;
    const high = net.clientHeight;
    const at = middle(t);
    const step = high * 0.94;
    net.querySelectorAll<HTMLElement>("[data-photo]").forEach((photo, i) => {
      const y = high / 2 + (i - at) * step;
      const lean = (i % 2 ? 1 : -1) * 1.1 + Math.sin(t * 0.55 + i * 1.7) * 0.45;
      photo.style.visibility = Math.abs(i - at) < 1.4 ? "inherit" : "hidden";
      photo.style.transform = `translate3d(0, ${(y - photo.offsetHeight / 2).toFixed(1)}px, 0) rotate(${lean.toFixed(2)}deg)`;
    });
  };
  return (
    <Layer part="lake" paint={paint}>
      <div className="art catch">
        <span className="line" aria-hidden="true" />
        {CATCH.map((c) => (
          <figure key={c.src} data-photo="" style={{ "--ratio": c.w / c.h } as CSSProperties}>
            <Photo name={c.src} alt={c.alt} sizes="(max-width: 48rem) 80vw, 45vw" />
          </figure>
        ))}
      </div>
    </Layer>
  );
}

export function Leaving() {
  return (
    <Layer part="leaving">
      <div className="art">
        <Photo name="sunset" alt="The sun setting over Okanagan Lake, seen from a paddleboard." sizes={HALF} />
      </div>
    </Layer>
  );
}
