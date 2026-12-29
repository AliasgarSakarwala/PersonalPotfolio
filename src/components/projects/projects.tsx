"use client";

import { useContext, useEffect, useRef, type CSSProperties } from "react";
import { Player, type PageProps } from "../story/player";
import { ease, mix, out, smooth, span, StageContext, type View } from "../story/stage";
import { filmFiles, filmRunning, follow, watch } from "./film";
import { BENCH, EARLY, FILM, FULL, HOLD, MEANING, PHOTO, PROJECTS, SIT, STOPS, TITLE, TOTAL } from "./plan";
import { drawScreen, SIZE } from "./screens";
import "./projects.css";

type Props = PageProps & {
  /** Moves the view through the arena. */
  onFly: (t: number) => void;
  /** The arena is there to be looked at. */
  live: boolean;
  /** There is no arena to look at, or it may not move, so the drawings are on the page itself. */
  bare: boolean;
};

/** Where the page may not play past yet, because the film there is still running. */
const until = (t: number) => {
  const stop = filmRunning() && STOPS.find((s) => s.film && t > s.at && t < s.leave);
  return stop ? stop.leave - FILM.stay : Infinity;
};

/**
 * The camera flash stops time. Everyone turns to stone, and the view flies through the arena from one project to
 * the next. The arena is the same one as on the court: this page is only the words, and the clock it flies by.
 */
export function Projects({ onFly, live, bare, ...props }: Props) {
  const { shown, alone } = props;
  return (
    // On its own there is no flash to come out of, so it begins on the finished photo.
    <Player {...props} from={alone ? PHOTO.written : 0} className={`projects${live && !bare ? " glass" : ""}`} hold={HOLD} total={TOTAL} until={until} onTime={(t) => shown && !bare && onFly(t)}>
      <Words still={props.still} bare={bare} />
    </Player>
  );
}

function Words({ still, bare }: { still: boolean; bare: boolean }) {
  const stage = useContext(StageContext)!;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const photo = el.querySelector<HTMLElement>('[data-is="photo"]')!;
    const title = el.querySelector<HTMLElement>('[data-is="title"]')!;
    const stops = [...el.querySelectorAll<HTMLElement>('[data-is="stop"]')].map((e) => ({
      e,
      lines: [...e.querySelectorAll<HTMLElement>("[data-cue]")].map((l) => ({ l, at: Number(l.dataset.cue) })),
      canvas: e.querySelector("canvas"),
      video: e.querySelector("video"),
      bars: [...e.querySelectorAll<HTMLElement>("[data-level]")].map((b) => ({ b, level: Number(b.dataset.level) })),
      near: false,
    }));
    stops.forEach(({ video }) => video && follow(video));
    const bench = el.querySelector<HTMLElement>('[data-is="bench"]')!;
    const show = (e: HTMLElement, u: number) => {
      e.style.opacity = u.toFixed(3);
      e.style.visibility = u > 0 ? "inherit" : "hidden";
    };

    const paint = (t: number, view: View) => {
      if (view.still) {
        stops.forEach((s, i) => s.canvas && drawScreen(s.canvas, i, STOPS[i].leave - STOPS[i].at, STOPS[i].leave - STOPS[i].at));
        return;
      }
      // The photo that was just taken. Then its frame opens, and we go in.
      const into = smooth(span(t, PHOTO.open, PHOTO.gone));
      show(photo, t < PHOTO.gone ? 1 : 0);
      photo.style.transform = `scale(${mix(1, 1.75, into * into).toFixed(4)})`;
      title.style.clipPath = `inset(-20% ${((1 - span(t, PHOTO.title, PHOTO.written - 0.1)) * 104 - 4).toFixed(1)}% -20% -4%)`;
      stops.forEach((s, i) => {
        const p = STOPS[i];
        const gone = ease(t, p.leave - 0.1, p.leave + 0.7);
        const near = t > p.name$ - 0.2 && gone < 1;
        show(s.e, near ? 1 - gone : 0);
        if (s.video && near !== s.near) {
          if (near) {
            s.video.currentTime = 0;
            watch(s.video);
          } else s.video.pause();
        }
        s.near = near;
        if (!near) return;
        // They fill up one notch at a time, one after another.
        s.bars.forEach(({ b, level }, k) => b.style.setProperty("--full", String(Math.round(out(span(t, p.skills$ + k * 0.22, p.skills$ + k * 0.22 + 1.1)) * level))));
        for (const { l, at } of s.lines) {
          const u = span(t, at, at + 0.6);
          l.style.opacity = smooth(u).toFixed(3);
          l.style.transform = u < 1 ? `translate3d(0, ${((1 - out(u)) * 22).toFixed(1)}px, 0)` : "";
        }
        if (s.canvas) drawScreen(s.canvas, i, t - p.at + EARLY, p.leave - p.at);
      });
      show(bench, ease(t, SIT.at - 0.8, SIT.at + 0.1) * (1 - ease(t, SIT.leave - 0.1, SIT.leave + 0.6)));
      // Both ends are the same camera flash.
      stage.page.current!.style.setProperty("--shut", String(Math.max(1 - ease(t, 0.12, 1.3), ease(t, TOTAL - 0.24, TOTAL - 0.04))));
      stage.ball(null);
    };
    return stage.add(el, [0, TOTAL], paint);
  }, [bare, stage]);

  return (
    <div ref={root} className="tour">
      <h2 className="sr-only">Projects</h2>
      <div className="photo" data-is="photo">
        <p data-is="title">
          {TITLE} <small>{MEANING}</small>
        </p>
      </div>
      {STOPS.map((p, i) => (
        <article key={p.name} className="stop" data-is="stop">
          {(bare || still) &&
            (p.film ? (
              <video muted playsInline controls preload="none" width={SIZE.w} height={SIZE.h} poster={filmFiles(p.film.name).poster} aria-label={p.film.shows}>
                <source src={filmFiles(p.film.name).mp4} type="video/mp4" />
                <source src={filmFiles(p.film.name).webm} type="video/webm" />
              </video>
            ) : (
              <canvas width={SIZE.w} height={SIZE.h} aria-hidden="true" />
            ))}
          <div>
            <p className="count" data-cue={p.name$}>
              {i + 1} of {PROJECTS.length}
            </p>
            <h3 data-cue={p.name$}>{p.name}</h3>
            <p className="line" data-cue={p.line$}>
              {p.line}
            </p>
            {p.said.map((s, k) => (
              <p key={s} data-cue={p.cues[k]}>
                {s}
              </p>
            ))}
            {p.built && (
              <p className="built" data-cue={p.built$}>
                {p.built}
              </p>
            )}
            {p.skills && (
              <ul className="skills" data-cue={p.skills$} aria-label="Skills it took">
                {p.skills.map(({ name, level }) => (
                  <li key={name}>
                    {name}
                    <span className="sr-only">
                      , {level} out of {FULL}
                    </span>
                    <i data-level={level} style={{ "--full": level } as CSSProperties} />
                  </li>
                ))}
              </ul>
            )}
            {p.link && (
              <p data-cue={p.skills ? p.skills$ + 1 : p.built$}>
                <a href={p.link.to} target="_blank" rel="noreferrer">
                  {p.link.say}
                  <span className="sr-only"> for {p.name}, opens in a new tab</span>
                </a>
              </p>
            )}
          </div>
        </article>
      ))}
      <div className="stop bench" data-is="bench">
        <div>
          <h3>{BENCH.line}</h3>
          <p>
            <a href={BENCH.link.to} target="_blank" rel="noreferrer">
              {BENCH.link.say}
              <span className="sr-only">, opens in a new tab</span>
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
