"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Plate } from "../intro/buttons";
import "./story.css";
import { AwakeContext, clamp01, ease, StageContext, StillContext, type Circle, type Paint, type Stage, type View } from "./stage";

type Scene = { el: HTMLElement; from: number; to: number; paint: Paint; beats: { el: HTMLElement; from: number }[]; fresh: boolean };

/** Widths the ball is drawn at. Scaling a big one down or a small one up would blur it. */
const SIZES = [72, 260, 800];
/** Half the length of the fade between two parts, in seconds. */
const FADE = 0.6;
/** How long it waits after someone scrolls before it carries on by itself. */
const REST = 900;
/** The same after they scroll back, and how long the last line stays before the page hands back to the court. */
const LINGER = 5000;

/** Screens of scrolling in one second of story. */
export const PER = 0.08;

export type PageProps = {
  pageRef: RefObject<HTMLElement | null>;
  /** The element that scrolls. */
  rollRef: RefObject<HTMLElement | null>;
  /** No motion: every part shows its finished picture with its words, and nothing plays. */
  still: boolean;
  shown: boolean;
  /** Behind the court, so nothing in it can be reached. */
  hidden: boolean;
  /** Opened from the quick menu, so nothing on it leads to the court and it ends on its last line. */
  alone: boolean;
  onBack: () => void;
  onMenu: () => void;
};

/**
 * What every full page runs on: one pinned screen and a clock in seconds of story. It plays by itself.
 * Scrolling moves the same clock by hand, so it can be hurried, or run backwards. It begins and ends in
 * the dark, where the court takes over.
 */
export function Player({
  className,
  pageRef,
  rollRef,
  still,
  shown,
  hidden,
  alone,
  onBack,
  onMenu,
  from = 0,
  hold,
  total,
  until,
  onTime,
  children,
}: PageProps & {
  className: string;
  /** The moment the page begins at, the one it stops at by itself, and the one where it is dark again. */
  from?: number;
  hold: number;
  total: number;
  /** The moment it may not play past by itself for now, such as while a film on it is still running. */
  until?: (t: number) => number;
  /** Anything that is not a part of its own. Runs after them. */
  onTime?: (t: number, view: View) => void;
  children: ReactNode;
}) {
  const ball = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const scenes = useRef<Scene[]>([]);
  const now = useRef({ at: 0, raf: 0, last: 0, begun: false, stale: true, size: 0, top: 0, view: { w: 0, h: 0, narrow: false, still } as View });
  /** The part that plays by itself. `put` is where it last left the scroll, to tell its own moves from the visitor's. */
  const auto = useRef({ on: false, wait: 0, held: false, put: -1, playing: true });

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
    for (const s of scenes.current) s.fresh = true;
    n.stale = false;
  }, [pageRef, rollRef, still]);

  const timed = useRef({ onTime, until });
  useEffect(() => {
    timed.current = { onTime, until };
  });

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

      const stop = n.top + (hold - from) * second;
      // A page of its own ends there. Any other carries on into the dark, and just past it, where the court takes over.
      const end = alone ? stop : n.top + (total - from) * second + 2;
      const real = roll.scrollTop;
      const runs = a.on && a.playing && !still && !document.hidden;
      const moving = runs && !a.held && time > a.wait && real < end - 1 && real >= n.top - 1;
      let want = real;
      if (moving) {
        // Keeps its own exact place: the browser rounds the scroll to whole pixels.
        const at = Math.abs(real - a.put) < 2 ? a.put : real;
        const limit = timed.current.until?.(from + (at - n.top) / second) ?? Infinity;
        want = Math.min(end, at + dt * second, Math.max(at, n.top + (limit - from) * second));
        if (!alone && at < stop && want >= stop) {
          want = stop;
          a.wait = time + LINGER;
        }
        a.put = want;
        roll.scrollTop = want;
      }

      // Follows the scroll closely, with just enough give to round off the steps of a mouse wheel.
      const k = still || !n.begun ? 1 : 1 - Math.exp(-dt / 0.09);
      n.begun = true;
      n.at += (want - n.at) * k;
      if (Math.abs(want - n.at) < 0.05) n.at = want;
      const t = still ? from : Math.min(total, Math.max(from, from + (n.at - n.top) / second));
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
      if (!still) timed.current.onTime?.(t, n.view);
      if (n.at !== want || runs) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  }, [alone, from, hold, measure, pageRef, rollRef, still, total]);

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
    (on: boolean, wait = 0) => {
      auto.current.playing = on;
      // Anything else that moves on the page can stop with it.
      pageRef.current?.toggleAttribute("data-paused", !on);
      auto.current.wait = wait;
      draw();
    },
    [draw, pageRef],
  );

  // Snaps instead of catching up when it comes into view after a jump, and plays from there.
  useLayoutEffect(() => {
    const a = auto.current;
    a.on = shown;
    if (shown) {
      now.current.begun = false;
      a.wait = performance.now() + 350;
      // On a direct link this runs before the scroller around it exists.
      a.put = rollRef.current?.scrollTop ?? -1;
      // However it was left, it plays when someone comes back to it.
      a.playing = true;
      pageRef.current?.removeAttribute("data-paused");
    }
    draw();
  }, [draw, pageRef, rollRef, shown]);

  useEffect(() => {
    const el = rollRef.current!;
    const n = now.current;
    const a = auto.current;
    const refit = () => {
      n.stale = true;
      draw();
    };
    refit();
    // The visitor always wins. Forwards, it carries on once they stop. Backwards, they are looking for something,
    // so it gives them longer.
    const mine = (forwards: boolean) => {
      if (!a.on) return;
      a.wait = performance.now() + (forwards ? REST : LINGER);
      if (!a.playing) play(true, a.wait);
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
        const last = top + (hold - from) * PER * view.h;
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
  }, [draw, from, hold, pageRef, play, rollRef, still]);

  return (
    <StageContext value={stage}>
      <StillContext value={still}>
        <AwakeContext value={awake}>
          <article ref={pageRef} className={`story ${className}`} data-still={still || undefined} data-alone={alone || undefined} data-shown={shown || undefined} inert={hidden} style={still ? undefined : { height: `${(((alone ? hold : total) - from) * PER + 1) * 100}dvh` }}>
            <Plate name={alone ? "Quick menu" : "Back to court"} className="story-back" onClick={alone ? onMenu : onBack} />
            <div className="stage">{children}</div>
            <div ref={ball} className="story-ball" aria-hidden="true">
              <div ref={face}>
                {/* Already sized for this one job, so it skips the image optimiser. */}
                <Image src="/intro/ball.webp" alt="" width={1100} height={1100} unoptimized loading="eager" />
              </div>
            </div>
            <div className="story-shut" />
          </article>
        </AwakeContext>
      </StillContext>
    </StageContext>
  );
}
