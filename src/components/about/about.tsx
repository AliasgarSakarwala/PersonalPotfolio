"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Plate } from "../intro/buttons";
import "./about.css";
import { Dubai } from "./dubai";
import { End } from "./end";
import { Hello } from "./hello";
import { Chess, Sports } from "./hours";
import { Lake, Leaving, Ubc } from "./kelowna";
import { Lego } from "./lego";
import { NewYork } from "./newyork";
import { AwakeContext, clamp01, ease, mix, StageContext, StillContext, type Circle, type Paint, type Stage, type View } from "./stage";
import { cue, HOLD, LINES, PARTS, PER, TOTAL } from "./story";

type Scene = { el: HTMLElement; from: number; to: number; paint: Paint; beats: { el: HTMLElement; from: number }[]; fresh: boolean };

/** Widths the ball is drawn at. Scaling a big one down or a small one up would blur it. */
const SIZES = [72, 260, 800];
/** Dark words while the paper is up, and room for the giant word. */
const PAPER = PARTS.dubai[0] + cue("gaming") - 0.2;
const HOOPS = PARTS.sports[0] + cue("hoops");
/** Half the length of the fade between two parts, in seconds. */
const FADE = 0.4;
/** How long it waits after someone scrolls before it carries on by itself. */
const REST = 900;

/**
 * The page about Aliasgar: one pinned screen, his story running down one side like the words of a song,
 * and a picture for each part of it on the other. It plays by itself. Scrolling moves the same clock by
 * hand, so it can be hurried, or run backwards. It begins and ends in the dark, where the court takes over.
 */
export function About({
  pageRef,
  rollRef,
  still,
  shown,
  hidden,
  alone,
  onBack,
  onMenu,
}: {
  pageRef: RefObject<HTMLElement | null>;
  /** The element that scrolls. */
  rollRef: RefObject<HTMLElement | null>;
  /** No motion: every part shows its finished picture with its words underneath, and nothing plays. */
  still: boolean;
  shown: boolean;
  /** Behind the court, so nothing in it can be reached. */
  hidden: boolean;
  /** Opened from the quick menu, so nothing on it leads to the court and it ends on his last line. */
  alone: boolean;
  onBack: () => void;
  onMenu: () => void;
}) {
  const ball = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const scenes = useRef<Scene[]>([]);
  const now = useRef({ at: 0, raf: 0, last: 0, begun: false, stale: true, size: 0, top: 0, rows: [] as number[], view: { w: 0, h: 0, narrow: false, still } as View });
  /** The part that plays by itself. `put` is where it last left the scroll, to tell its own moves from the visitor's. */
  const auto = useRef({ on: false, wait: 0, held: false, put: -1, playing: true });
  const [playing, setPlaying] = useState(true);
  const [over, setOver] = useState(false);

  // The photos wait until the arena has had the first turn on the connection.
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setAwake(true), shown ? 0 : 6000);
    return () => clearTimeout(id);
  }, [shown]);

  /** Only read when something has changed size, never while it runs. */
  const measure = useCallback(() => {
    const roll = rollRef.current!;
    const n = now.current;
    const [w, h] = [roll.clientWidth, roll.clientHeight];
    n.view = { w, h, narrow: w / h < 1.05 || w < 768, still };
    n.top = pageRef.current!.offsetTop;
    n.rows = [...(words.current?.children ?? [])].map((l) => (l as HTMLElement).offsetTop);
    for (const s of scenes.current) s.fresh = true;
    n.stale = false;
  }, [pageRef, rollRef, still]);

  /** The running text: the current line is bright and in the same place every time. */
  const tell = useCallback((t: number, h: number) => {
    const el = words.current;
    const { rows } = now.current;
    if (!el || !rows.length) return;
    let y = rows[0];
    let line = 0;
    for (let i = 1; i < LINES.length; i++) {
      const u = ease(t, LINES[i].at - 0.7, LINES[i].at + 0.25);
      if (u <= 0) break;
      y = mix(rows[i - 1], rows[i], u);
      line = i - 1 + u;
    }
    el.style.transform = `translate3d(0, ${(-y).toFixed(1)}px, 0)`;
    // The giant word needs the room below its line.
    const room = 1 - ease(t, HOOPS - 0.6, HOOPS) * (1 - ease(t, PARTS.lego[0] - 0.4, PARTS.lego[0] + 0.2));
    [...el.children].forEach((l, i) => {
      const d = i - line;
      const o = d < 0 ? Math.max(0, mix(1, 0.3, clamp01(-d)) - Math.max(0, -d - 1) * 0.16) : mix(1, 0.24, clamp01(d)) * clamp01(3 - d) * (d > 0.99 ? room : 1);
      (l as HTMLElement).style.opacity = o.toFixed(3);
    });
    const box = el.parentElement!;
    box.style.opacity = (ease(t, PARTS.dubai[0] - 0.1, PARTS.dubai[0] + 0.6) * (1 - ease(t, PARTS.end[0] - 0.7, PARTS.end[0] - 0.1))).toFixed(3);
    box.toggleAttribute("data-ink", t < PAPER);
    box.style.setProperty("--h", `${h}px`);
  }, []);

  const draw = useCallback(() => {
    const n = now.current;
    const a = auto.current;
    if (n.raf) return;
    n.last = performance.now();
    const step = (time: number) => {
      n.raf = 0;
      const roll = rollRef.current;
      if (!roll || !pageRef.current) return;
      if (n.stale) measure();
      const second = PER * n.view.h;
      const dt = Math.min(0.1, Math.max(0, (time - n.last) / 1000));
      n.last = time;

      const end = n.top + HOLD * second;
      const real = roll.scrollTop;
      const runs = a.on && a.playing && !still && !document.hidden;
      const moving = runs && !a.held && time > a.wait && real < end - 1 && real >= n.top - 1;
      let want = real;
      if (moving) {
        // Keeps its own exact place: the browser rounds the scroll to whole pixels.
        const from = Math.abs(real - a.put) < 2 ? a.put : real;
        want = Math.min(end, from + dt * second);
        a.put = want;
        roll.scrollTop = want;
      }
      setOver(real >= end - 2);

      // Follows the scroll closely, with just enough give to round off the steps of a mouse wheel.
      const k = still || !n.begun ? 1 : 1 - Math.exp(-dt / 0.09);
      n.begun = true;
      n.at += (want - n.at) * k;
      if (Math.abs(want - n.at) < 0.05) n.at = want;
      const t = still ? 0 : Math.min(TOTAL, Math.max(0, (n.at - n.top) / second));
      for (const s of scenes.current) {
        if (still) {
          if (s.fresh) s.paint(s.to - s.from, n.view, s.el);
          s.fresh = false;
          continue;
        }
        // The next part has faded in over it by then.
        const seen = t > s.from - FADE && t < s.to + FADE;
        s.el.style.visibility = seen ? "visible" : "hidden";
        if (!seen && !s.fresh) continue;
        s.fresh = false;
        s.el.style.opacity = s.from ? ease(t, s.from - FADE, s.from + FADE).toFixed(3) : "1";
        s.paint(t - s.from, n.view, s.el);
        for (const b of s.beats) {
          const u = clamp01((t - s.from - b.from) / 0.5);
          b.el.style.opacity = u.toFixed(3);
          b.el.style.transform = u < 1 ? `translate3d(0, ${((1 - u) ** 2 * 24).toFixed(1)}px, 0)` : "";
        }
      }
      if (!still) tell(t, n.view.h);
      if (n.at !== want || runs) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  }, [measure, pageRef, rollRef, still, tell]);

  const stage = useMemo<Stage>(
    () => ({
      page: pageRef,
      add: (el, [from, to], paint) => {
        const beats = [...el.querySelectorAll<HTMLElement>("[data-beat]")].map((b) => ({ el: b, from: Number(b.dataset.from) }));
        const scene: Scene = { el, from, to, paint, beats, fresh: true };
        scenes.current.push(scene);
        return () => void (scenes.current = scenes.current.filter((s) => s !== scene));
      },
      ball: (c: Circle | null) => {
        const [el, inner, n] = [ball.current, face.current, now.current];
        if (!el || !inner) return;
        el.style.visibility = c ? "visible" : "hidden";
        if (!c) return;
        const size = SIZES.find((s) => s >= c.r * 2) ?? SIZES[SIZES.length - 1];
        if (size !== n.size) {
          n.size = size;
          el.style.width = el.style.height = `${size}px`;
        }
        el.style.transform = `translate3d(${c.x - size / 2}px, ${c.y - size / 2}px, 0) scale(${(c.r * 2) / size})`;
        // It rolls: a turn for every trip round its own edge.
        inner.style.transform = `rotate(${(c.x / Math.max(24, Math.min(c.r, 160))).toFixed(3)}rad)`;
      },
    }),
    [pageRef],
  );

  const play = useCallback(
    (on: boolean) => {
      auto.current.playing = on;
      auto.current.wait = 0;
      setPlaying(on);
      draw();
    },
    [draw],
  );

  // Snaps instead of catching up when it comes into view after a jump, and plays from there.
  useLayoutEffect(() => {
    const a = auto.current;
    a.on = shown;
    if (shown) {
      now.current.begun = false;
      a.wait = performance.now() + 350;
    }
    draw();
  }, [draw, shown]);

  useEffect(() => {
    const el = rollRef.current!;
    const n = now.current;
    const a = auto.current;
    const refit = () => {
      n.stale = true;
      draw();
    };
    refit();
    // The visitor always wins. Forwards, it carries on once they stop. Backwards, it waits to be asked.
    const mine = (forwards: boolean) => {
      if (!a.on) return;
      a.wait = performance.now() + REST;
      if (forwards !== a.playing) play(forwards);
      a.wait = performance.now() + REST;
    };
    const scrolled = () => {
      if (a.on && Math.abs(el.scrollTop - a.put) > 2) a.wait = Math.max(a.wait, performance.now() + REST);
      draw();
    };
    const wheel = (e: WheelEvent) => Math.abs(e.deltaY) > 3 && mine(e.deltaY > 0);
    let y = 0;
    const down = (e: TouchEvent) => {
      y = e.touches[0].clientY;
      a.held = true;
    };
    const move = (e: TouchEvent) => {
      const by = y - e.touches[0].clientY;
      if (Math.abs(by) < 6) return;
      y = e.touches[0].clientY;
      mine(by > 0);
    };
    const up = () => {
      a.held = false;
      a.wait = Math.max(a.wait, performance.now() + 250);
      draw();
    };
    const keys = (e: KeyboardEvent) => {
      if (!a.on || still || e.metaKey || e.ctrlKey || e.altKey) return;
      // Moved here rather than by the browser, whose own smooth scroll can be lost while the page is playing.
      const page = el.clientHeight * 0.85;
      const by = { ArrowDown: 60, PageDown: page, End: 1e7, ArrowUp: -60, PageUp: -page, Home: -1e7 }[e.key];
      if (by) {
        e.preventDefault();
        mine(by > 0);
        const { top, view } = now.current;
        const last = top + HOLD * PER * view.h;
        // Home and End stay within the page. The rest can carry on out of it.
        el.scrollTop = Math.abs(by) < 1e6 ? el.scrollTop + by : by > 0 ? last : top;
      }
      else if (e.key === " " && !(e.target as Element).closest?.("button")) {
        // Like any player: Space stops it and starts it.
        e.preventDefault();
        play(!a.playing);
      }
    };
    const visible = () => draw();
    el.addEventListener("scroll", scrolled, { passive: true });
    el.addEventListener("wheel", wheel, { passive: true });
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    addEventListener("keydown", keys);
    document.addEventListener("visibilitychange", visible);
    const resized = new ResizeObserver(refit);
    resized.observe(el);
    resized.observe(pageRef.current!);
    document.fonts?.ready.then(refit);
    return () => {
      el.removeEventListener("scroll", scrolled);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      removeEventListener("keydown", keys);
      document.removeEventListener("visibilitychange", visible);
      resized.disconnect();
      cancelAnimationFrame(n.raf);
      n.raf = 0;
    };
  }, [draw, pageRef, play, rollRef, still]);

  return (
    <StageContext value={stage}>
      <StillContext value={still}>
        <AwakeContext value={awake}>
          <article ref={pageRef} className="about" data-still={still || undefined} data-alone={alone || undefined} inert={hidden} style={still ? undefined : { height: `${((alone ? HOLD : TOTAL) * PER + 1) * 100}dvh` }}>
            <Plate name={alone ? "Quick menu" : "Back to court"} className="about-back" onClick={alone ? onMenu : onBack} />
            <div className="stage">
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
              {!still && (
                <div className="telling">
                  <div ref={words}>
                    {LINES.map((l) => (
                      <p key={l.at}>{l.text}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {!still && !over && <Plate name={playing ? "Pause" : "Play"} className="about-play" onClick={() => play(!auto.current.playing)} />}
            <div ref={ball} className="about-ball" aria-hidden="true">
              <div ref={face}>
                {/* Already sized for this one job, so it skips the image optimiser. */}
                <Image src="/intro/ball.webp" alt="" width={1100} height={1100} unoptimized loading="eager" />
              </div>
            </div>
            <div className="about-shut" />
          </article>
        </AwakeContext>
      </StillContext>
    </StageContext>
  );
}
