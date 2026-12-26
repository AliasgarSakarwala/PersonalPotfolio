"use client";

import { useContext } from "react";
import { Beat, Layer } from "./layer";
import { chance, clamp01, ease, mix, smooth, span, StageContext, type View } from "../story/stage";

const NAME = "Aliasgar";

/** A pen going back and forth over a block of text, one line at a time. */
function scribble(w: number, h: number, line: number) {
  const rows = Math.max(1, Math.round(h / line));
  let d = "";
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.52) * line;
    const wide = r === rows - 1 && rows > 1 ? 0.92 : 1;
    for (let i = 0; i < 5; i++) {
      const x = i % 2 ? w * 0.01 : w * wide * (0.96 + chance(r, i) * 0.04);
      const dy = (chance(r, i, 3) - 0.5) * line * 0.62;
      d += d ? `Q${(x + (i % 2 ? 0.4 : -0.4) * w * 0.5).toFixed(1)} ${(y + dy - line * 0.2).toFixed(1)} ${x.toFixed(1)} ${(y + dy).toFixed(1)}` : `M${-line * 0.1} ${y}L${x.toFixed(1)} ${(y + dy).toFixed(1)}`;
    }
  }
  return d;
}

/**
 * The ball rolls along under the name and every letter it passes comes on. It leaves, and the colour
 * floods in from where it went. Then the name makes room, and the formal version of him gets crossed out.
 */
export function Hello() {
  const stage = useContext(StageContext)!;
  const paint = (t: number, view: View, el: HTMLElement) => {
    const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
    const name = el.querySelector<HTMLElement>("h2")!;
    const up = view.still ? 1 : ease(t, 4, 5.3);
    const small = view.narrow ? 0.78 : 0.56;
    const top = view.h * (view.narrow ? 0.13 : 0.075);
    name.style.transform = `translate3d(0, ${((top - name.offsetTop) * up).toFixed(1)}px, 0) scale(${mix(1, small, up)})`;
    el.style.setProperty("--under", `${(top + name.offsetHeight * small).toFixed(0)}px`);

    if (up <= 0) {
      const first = letters[0].getBoundingClientRect();
      const last = letters[letters.length - 1].getBoundingClientRect();
      const floor = el.querySelector("[data-floor]")!.getBoundingClientRect().bottom;
      const r = first.width * 0.36;
      const x = mix(-r * 1.4, view.w + r * 1.6, span(t, 0.3, 3.5));
      for (const l of letters) {
        const b = l.getBoundingClientRect();
        l.toggleAttribute("data-on", x > b.left + b.width * 0.5);
      }
      // One last hop off the end of the name.
      const hop = Math.sin(Math.PI * clamp01((x - last.right) / Math.max(1, view.w - last.right + r)));
      stage.ball(x < view.w + r * 1.5 ? { x, y: floor - r - Math.max(0, hop) * r * 1.3, r } : null);
    } else {
      for (const l of letters) l.toggleAttribute("data-on", true);
      stage.ball(null);
    }
    const flood = view.still ? 1 : smooth(span(t, 3, 4.5));
    el.style.setProperty("--flood", flood >= 1 ? "none" : `circle(${(flood * Math.hypot(view.w, view.h) * 1.05).toFixed(1)}px at 100% 88%)`);

    const formal = el.querySelector<HTMLElement>("[data-formal]")!;
    const pen = formal.querySelector("path")!;
    const [w, h] = [formal.offsetWidth, formal.offsetHeight];
    const size = `${w} ${h}`;
    if (pen.dataset.size !== size) {
      pen.dataset.size = size;
      pen.setAttribute("d", scribble(w, h, parseFloat(getComputedStyle(formal).lineHeight)));
    }
    pen.style.strokeDashoffset = String(1 - (view.still ? 1 : span(t, 7.8, 9)));
  };

  return (
    <Layer part="hello" paint={paint}>
        <span className="flood" />
        <h2>
          <span className="sr-only">{NAME}</span>
          <span aria-hidden="true">
            {[...NAME].map((c, i) => (
              <span key={i} data-letter="">
                {c}
              </span>
            ))}
            <span className="floor" data-floor="" />
          </span>
        </h2>
        <div className="words">
          <Beat from={4.9}>
            <h3>Sooo, who am I?</h3>
          </Beat>
          <Beat from={5.5}>
            <p className="formal" data-formal="">
              Well, currently I&rsquo;m specializing in machine learning at Columbia University in New York.
              <svg aria-hidden="true">
                <path pathLength={1} />
              </svg>
            </p>
          </Beat>
          <Beat from={8.9}>
            <p>But there is much more to me than this simple, formal hookline. Come, let&rsquo;s find out.</p>
          </Beat>
        </div>
    </Layer>
  );
}
