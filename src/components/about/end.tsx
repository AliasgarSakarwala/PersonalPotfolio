"use client";

import { useContext } from "react";
import { Layer } from "./layer";
import { clamp01, ease, mix, smooth, span, StageContext, type View } from "../story/stage";

/**
 * The ball drops back in. The colour drains into it, then it comes at you and its shadow closes over
 * everything, until the court has it again.
 */
export function End() {
  const stage = useContext(StageContext)!;
  const paint = (t: number, view: View, el: HTMLElement) => {
    const slot = el.querySelector("[data-ball]")!.getBoundingClientRect();
    const home = { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2, r: slot.width / 2 };
    if (view.still) return;
    const wide = Math.hypot(view.w, view.h);
    const drain = smooth(span(t, 5.2, 7.8));
    el.style.setProperty("--flood", drain > 0 ? `circle(${mix(wide * 1.05, 0, drain).toFixed(1)}px at ${home.x.toFixed(1)}px ${home.y.toFixed(1)}px)` : "none");
    el.style.setProperty("--said", String(1 - ease(t, 6.6, 7.8)));
    stage.page.current!.style.setProperty("--shut", String(ease(t, 8.8, 12.2)));
    if (t < 0.3) return stage.ball(null);
    // Two bounces, each lower than the last.
    const v = span(t, 0.4, 2.8);
    const b = v < 0.42 ? 1 - (v / 0.42) ** 2 : v < 0.8 ? 0.3 * (1 - ((v - 0.61) / 0.19) ** 2) : 0.07 * Math.max(0, 1 - ((v - 0.9) / 0.1) ** 2);
    const near = span(t, 7, 11.8);
    const e = near ** 3;
    stage.ball({
      x: mix(home.x, view.w / 2, smooth(near)),
      y: mix(home.y - b * (home.y + home.r * 1.2), view.h / 2, smooth(near)),
      r: home.r * ((wide * 0.56) / home.r) ** clamp01(e),
    });
  };
  return (
    <Layer part="end" paint={paint}>
      <span className="flood" />
      <span className="slot" data-ball="" />
      <h3>See? Not the average computer science student you&rsquo;d stumble across</h3>
      <p>
        <span className="with-wheel">Scroll to take the shot</span>
        <span className="with-touch">Swipe up to take the shot</span>
      </p>
    </Layer>
  );
}
