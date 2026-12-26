"use client";

import { Layer } from "./layer";
import { Photo } from "./photo";
import { cue } from "./story";
import { ease, type View } from "../story/stage";

/** Two photos, nothing clever: the bricks are the interesting part. */
export function Lego() {
  const paint = (t: number, view: View, el: HTMLElement) => {
    if (!view.still) el.querySelector<HTMLElement>(".layover")!.style.opacity = ease(t, cue("fact") - 0.3, cue("fact") + 0.5).toFixed(3);
  };
  return (
    <Layer part="lego" paint={paint}>
      <div className="art">
        <Photo name="tree" alt="A brick-built tree with white blossom and two round pink birds on its branch, standing on a carpet." sizes="(max-width: 48rem) 100vw, 50vw" />
      </div>
      <div className="art layover">
        <figure>
          <div>
            <Photo name="build" alt="Aliasgar's view of a cafe counter: a coffee, the LEGO box, loose bricks, and the instructions open in front of him." sizes="(max-width: 48rem) 80vw, 45vw" />
          </div>
          <figcaption>Me building my LEGO during a layover</figcaption>
        </figure>
      </div>
    </Layer>
  );
}
