"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { flushSync } from "react-dom";
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { About } from "../about/about";
import { LAND, PER } from "../about/story";
import { Plate, TipOff, type TipClock } from "./buttons";
import { Lockers } from "./lockers";
import { AFTERWARDS, BEFORE, COVER, LAST, MARKS, pixelsAt, timeAt } from "./play";
import { COUNTDOWN, REST, createClock } from "./timeline";

const Scene = dynamic(() => import("./scene"), { ssr: false });

/** The opener runs by itself up to the tap. In live the scroll has everything. plain is the site without 3D. */
type Phase = "loading" | "countdown" | "tip" | "live" | "plain";
type Side = "court" | "page";
/** Where in the play someone has stopped, which decides what the hint says. */
type Stop = "start" | "shot" | "between" | "end";

const HINT: Record<Exclude<Stop, "end">, string> = { start: "to run the play", shot: "to take the shot", between: "to keep playing" };
const ABOUT = "/about";
const TITLE = { court: "Aliasgar Sakarwala", page: "About Aliasgar Sakarwala" };

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useStill = () => useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number, a: number, b: number) => {
  const u = clamp01((n - a) / (b - a));
  return u * u * (3 - 2 * u);
};

function hasWebGL() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * One long scroll: the play up to the pass, the page about Aliasgar, then the shot and the next play.
 * The court stays pinned behind it all. Both sides are completely black where they meet, so the
 * court and the page can trade places without anyone seeing it.
 */
export function Intro({ open }: { open?: "about" }) {
  const [clock] = useState(createClock);
  const [phase, setPhase] = useState<Phase>("loading");
  const [side, setSide] = useState<Side>(open ? "page" : "court");
  const [stop, setStop] = useState<Stop>("start");
  /** Nothing has moved for a moment, so the buttons and the hint come back. */
  const [idle, setIdle] = useState(true);
  const [asleep, setAsleep] = useState(false);
  const [cut, setCut] = useState(false);
  /** Opened from the quick menu: the page stands on its own, with no court before or after it. */
  const [alone, setAlone] = useState(false);
  /** Keyboard users keep their place when one set of buttons replaces another. */
  const [keyed, setKeyed] = useState(false);
  const still = useStill();
  /** Without 3D or with reduced motion there is no play to run, only a fade between court and page. */
  const flat = still || phase === "plain";
  const free = phase === "live" || phase === "plain" || !!open;

  const roll = useRef<HTMLElement>(null);
  const before = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const board = useRef<TipClock>(null);
  const seconds = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const now = useRef({ at: 0, raf: 0, last: 0, rest: 0, side: open ? "page" : ("court" as Side), scene: false, play: false, flat: false, still: false, alone: false, live: false });

  /** Scroll positions where the page begins and ends. */
  const marks = useCallback(() => {
    const top = before.current!.offsetHeight;
    const end = top + page.current!.offsetHeight - roll.current!.clientHeight;
    return { top, end, last: end + after.current!.offsetHeight };
  }, []);

  /** Shows the moment that belongs to a scroll position. */
  const show = useCallback(
    (at: number) => {
      const n = now.current;
      const { top, end, last } = marks();
      let shut: number;
      let where: Stop = "between";
      if (n.alone) {
        shut = clock.close = 1;
      } else if (n.flat) {
        shut = at < end ? ease(at, top * 0.15, top * 0.85) : 1 - ease(at, end + (last - end) * 0.15, end + (last - end) * 0.85);
        clock.close = 0;
        if (n.play) clock.game = at > (top + end) / 2 ? LAST : at > 2 || clock.game >= 0 ? 0 : -1;
        where = at < 8 ? "start" : at > last - 8 ? "end" : "between";
      } else {
        const first = at < (top + end) / 2;
        const toPage = first ? top - at : at - end;
        clock.close = clamp01(1 - toPage / COVER);
        const px = first ? Math.min(at, top - COVER) : pixelsAt(MARKS.hold) + Math.max(0, at - end - COVER);
        if (n.play && (clock.game >= 0 || at > 1)) clock.game = timeAt(px);
        shut = ease(clock.close, 0.34, 0.94);
        if (at < 8) where = "start";
        else if (at > last - 8) where = "end";
        else if (!first && at - end < COVER + 60) where = "shot";
      }
      dark.current?.style.setProperty("--shut", shut.toFixed(4));
      setStop(where);
      // The court covers the page until it is completely dark, and again as soon as the scroll is back on it.
      const real = roll.current!.scrollTop;
      const onPage = real >= top - 0.5 && real <= end + 0.5 && shut > 0.995;
      const next: Side = onPage ? "page" : "court";
      if (next !== n.side) {
        n.side = next;
        setSide(next);
      }
      const spare = roll.current!.clientHeight;
      setAsleep(n.scene && n.play && onPage && real > top + spare * 0.6 && real < end - spare * 0.6);
    },
    [clock, marks],
  );

  /** Follows the scroll closely, with just enough give to round off the steps of a mouse wheel. */
  const follow = useCallback(() => {
    const n = now.current;
    if (n.raf) return;
    n.last = performance.now();
    const step = (t: number) => {
      n.raf = 0;
      const el = roll.current;
      if (!el) return;
      const dt = Math.min(0.1, Math.max(0, (t - n.last) / 1000));
      n.last = t;
      const want = el.scrollTop;
      // The tip is still settling: let it land, then take over from that exact moment.
      if (n.live && !n.flat && clock.game < 0 && (clock.play < REST - 0.004 || !n.play)) {
        clock.hurry = want > 1;
        if (want > 1) n.raf = requestAnimationFrame(step);
        return;
      }
      n.at += (want - n.at) * (1 - Math.exp(-dt / 0.085));
      if (Math.abs(want - n.at) < 0.4) n.at = want;
      show(n.at);
      if (n.at !== want) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  }, [clock, show]);

  const scrolled = useCallback(() => {
    const n = now.current;
    setIdle(false);
    clearTimeout(n.rest);
    n.rest = window.setTimeout(() => setIdle(true), 650);
    follow();
  }, [follow]);

  useLayoutEffect(() => {
    const n = now.current;
    n.flat = flat;
    n.still = still;
    n.live = phase === "live";
  }, [flat, phase, still]);

  // The address and the tab follow whichever side is showing.
  useEffect(() => {
    const path = side === "page" ? ABOUT : "/";
    if (location.pathname !== path) history.replaceState(null, "", path);
    document.title = TITLE[side];
    if (document.activeElement === document.body) roll.current?.focus({ preventScroll: true });
  }, [side]);

  /** Puts the arena past its opener, so the scroll can show any moment of it. */
  const skipOpener = useCallback(() => {
    clock.running = false;
    clock.count = Math.max(clock.count, COUNTDOWN + 1.7);
    clock.play = REST;
    clock.since = Math.max(clock.since, 9);
    clock.lit = Math.max(clock.lit, 9);
    clock.dip = 0;
    if (now.current.scene) setPhase((p) => (p === "plain" ? p : "live"));
  }, [clock]);

  /** Lights out, move, lights on: for every jump that is not a scroll. */
  const jump = useCallback(
    (to: () => number, onItsOwn = false) => {
      setCut(true);
      setTimeout(() => {
        const el = roll.current;
        if (!el) return;
        // The court is put away, or brought back, while it is dark.
        now.current.alone = onItsOwn;
        flushSync(() => setAlone(onItsOwn));
        // The scroll may only just have been set free.
        el.style.overflowY = "auto";
        el.scrollTop = to();
        el.style.overflowY = "";
        now.current.at = el.scrollTop;
        show(el.scrollTop);
        // The button that was pressed is behind the other side now.
        el.focus({ preventScroll: true });
        setTimeout(() => setCut(false), 180);
      }, 260);
    },
    [show],
  );

  /** Where they were when they opened the page from the menu, for the browser's back button. */
  const came = useRef(0);
  const toPage = useCallback(
    (push = true, fromMenu = false) => {
      menu.current?.close();
      if (fromMenu && now.current.side === "court") came.current = now.current.at;
      // Remembered with the address, so a reload keeps it.
      if (push && location.pathname !== ABOUT) history.pushState({ alone: fromMenu }, "", ABOUT);
      skipOpener();
      jump(() => marks().top + (now.current.still ? 0 : LAND * PER * roll.current!.clientHeight), fromMenu);
    },
    [jump, marks, skipOpener],
  );
  /** Ball in his hands again, ready for the shot. */
  const toCourt = useCallback(() => {
    skipOpener();
    jump(() => (now.current.flat ? marks().last : marks().end + COVER));
  }, [jump, marks, skipOpener]);

  useEffect(() => {
    const pop = () => {
      const want: Side = location.pathname === ABOUT ? "page" : "court";
      if (want === now.current.side) return;
      if (want === "page") toPage(false, !!history.state?.alone);
      else if (now.current.alone) jump(() => came.current);
      else toCourt();
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [jump, toCourt, toPage]);

  // A link straight to the page starts on it, with the name already lit.
  useLayoutEffect(() => {
    if (!open) return;
    const el = roll.current!;
    if (history.state?.alone) {
      now.current.alone = true;
      // Still before the first paint.
      queueMicrotask(() => setAlone(true));
    }
    el.scrollTop = marks().top + LAND * PER * el.clientHeight;
    now.current.at = el.scrollTop;
    show(el.scrollTop);
  }, [open, marks, show]);

  // The court before the page can change length under someone who is already reading. Keep their place.
  const above = useRef(-1);
  useLayoutEffect(() => {
    const { top } = marks();
    const by = top - above.current;
    if (above.current >= 0 && by && now.current.side === "page") {
      roll.current!.scrollTop += by;
      now.current.at = roll.current!.scrollTop;
    }
    above.current = top;
  }, [alone, flat, marks]);

  const fail = useCallback(() => setPhase("plain"), []);
  const ready = useCallback(() => {
    now.current.scene = true;
    if (open) skipOpener();
    else setPhase((p) => (p === "loading" ? "countdown" : p));
    show(now.current.at);
  }, [open, show, skipOpener]);
  const playReady = useCallback(() => {
    now.current.play = true;
    if (now.current.at > 1) show(now.current.at);
    follow();
  }, [follow, show]);
  const tapped = useCallback(() => setPhase("live"), []);

  useEffect(() => {
    if (hasWebGL()) return;
    const id = requestAnimationFrame(fail);
    return () => cancelAnimationFrame(id);
  }, [fail]);

  const tick = useCallback((count: number) => {
    board.current?.show(count);
    const left = String(Math.max(0, Math.ceil(COUNTDOWN - count)));
    if (seconds.current && seconds.current.textContent !== left) seconds.current.textContent = left;
  }, []);

  const tipOff = useCallback(() => {
    if (clock.play >= 0) return;
    // Started before everyone reached the circle: cut to black for a beat and set them.
    if (clock.count < 8.6) clock.dip = 1;
    clock.count = Math.max(clock.count, COUNTDOWN);
    clock.play = 0;
    setPhase("tip");
  }, [clock]);

  // The timer only runs while someone is actually looking at it.
  useEffect(() => {
    const sync = () => {
      clock.running = phase === "countdown" && !still && !document.hidden && !menu.current?.open;
    };
    sync();
    const dialog = menu.current;
    document.addEventListener("visibilitychange", sync);
    dialog?.addEventListener("close", sync);
    dialog?.addEventListener("toggle", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      dialog?.removeEventListener("close", sync);
      dialog?.removeEventListener("toggle", sync);
    };
  }, [clock, phase, still]);

  // Scrolling starts the game too.
  useEffect(() => {
    if (phase !== "countdown") return;
    let startY = 0;
    const menuOpen = () => menu.current?.open;
    const wheel = (e: WheelEvent) => e.deltaY > 8 && !menuOpen() && tipOff();
    const down = (e: TouchEvent) => void (startY = e.touches[0].clientY);
    const move = (e: TouchEvent) => startY - e.touches[0].clientY > 36 && !menuOpen() && tipOff();
    const key = (e: KeyboardEvent) => ["ArrowDown", "PageDown"].includes(e.key) && !menuOpen() && tipOff();
    addEventListener("wheel", wheel, { passive: true });
    addEventListener("touchstart", down, { passive: true });
    addEventListener("touchmove", move, { passive: true });
    addEventListener("keydown", key);
    return () => {
      removeEventListener("wheel", wheel);
      removeEventListener("touchstart", down);
      removeEventListener("touchmove", move);
      removeEventListener("keydown", key);
    };
  }, [phase, tipOff]);

  // Arrow keys, Page Down and Space scroll whatever has focus, so the scroll takes it once it is free.
  useEffect(() => {
    if (!free) return;
    if (!document.activeElement || document.activeElement === document.body) roll.current?.focus({ preventScroll: true });
    const resized = new ResizeObserver(() => follow());
    resized.observe(roll.current!);
    return () => resized.disconnect();
  }, [follow, free]);

  // On the court the keys move the play themselves: the browser's own key scrolling can stall while 3D is drawing.
  useEffect(() => {
    if (!free) return;
    const keys = (e: KeyboardEvent) => {
      const el = roll.current;
      const n = now.current;
      if (!el || n.side !== "court" || menu.current?.open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " && (e.target as Element).closest?.("button")) return;
      const screen = el.clientHeight * 0.8;
      const by = { ArrowDown: 70, ArrowUp: -70, PageDown: screen, PageUp: -screen, " ": e.shiftKey ? -screen : screen }[e.key];
      if (by === undefined) return;
      e.preventDefault();
      el.scrollTop += by;
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [free]);

  const openMenu = () => {
    clock.running = false;
    menu.current?.showModal();
  };
  const skip = (e: MouseEvent) => {
    setKeyed(e.detail === 0);
    skipOpener();
  };
  const skipPlay = (e: MouseEvent) => {
    setKeyed(e.detail === 0);
    if (now.current.at < marks().top) toPage();
    else jump(() => marks().last);
  };

  const opening = phase === "loading" || phase === "countdown" || phase === "plain";

  return (
    <main ref={roll} className="roll" data-free={free || undefined} data-side={side} tabIndex={-1} onScroll={scrolled}>
      <div className="roll-length">
        <div className="intro" data-phase={phase} data-idle={idle || undefined} inert={side === "page"}>
          {phase !== "plain" && (
            <div className="intro-scene" aria-hidden="true">
              <Guard onFail={fail}>
                <Scene clock={clock} still={still} onReady={ready} onFail={fail} onTick={tick} onTip={tipOff} onTap={tapped} onPlayReady={playReady} asleep={asleep} />
              </Guard>
            </div>
          )}

          <h1 className={phase === "live" ? "intro-name" : "sr-only"}>Aliasgar Sakarwala</h1>
          {opening && (
            // The same sign, as a picture, in the same place. It is there before the 3D has loaded.
            <picture>
              <source media="(max-aspect-ratio: 105/100)" srcSet="/intro/sign-tall.webp" width={1042} height={293} />
              <img className="intro-sign" src="/intro/sign-wide.webp" width={2043} height={152} alt="" fetchPriority="high" />
            </picture>
          )}

          {(opening || phase === "tip") && (
            // Stays a moment after the tip so the board can flash and drop away.
            <div className="intro-start" inert={phase === "tip"}>
              {phase !== "plain" && (
                <>
                  <p id="tip-time" className="sr-only" role="timer">
                    {still ? (
                      "Ready for tip-off"
                    ) : (
                      <>
                        Tip-off starting in <span ref={seconds}>{COUNTDOWN}</span>
                      </>
                    )}
                  </p>
                  <TipOff
                    clock={board}
                    idle={still}
                    aria-describedby="tip-time"
                    autoFocus={keyed}
                    disabled={phase === "loading"}
                    onClick={(e) => {
                      setKeyed(e.detail === 0);
                      tipOff();
                    }}
                  />
                </>
              )}
              <Plate name="Quick menu" onClick={openMenu} />
            </div>
          )}

          {phase === "tip" && <Plate name="Skip intro" className="intro-skip" autoFocus={keyed} onClick={skip} />}

          {phase === "live" && (
            <div className="intro-live">
              {stop !== "end" && (
                <>
                  <p className="intro-hint">
                    <Image src="/intro/ball.webp" alt="" width={56} height={56} />
                    <span className="with-wheel">Scroll {HINT[stop]}</span>
                    <span className="with-touch">Swipe up {HINT[stop]}</span>
                  </p>
                  <Plate name="Skip play" autoFocus={keyed} onClick={skipPlay} />
                </>
              )}
              <Plate name="Quick menu" onClick={openMenu} />
            </div>
          )}

          <div ref={dark} className="intro-dark" data-flat={flat || undefined} />
          <Lockers ref={menu} onAbout={() => toPage(true, true)} />
        </div>

        <div ref={before} style={{ height: alone ? 0 : flat ? "90dvh" : BEFORE }} />
        <About pageRef={page} rollRef={roll} still={still} shown={side === "page"} hidden={side === "court"} alone={alone} onBack={toCourt} onMenu={openMenu} />
        <div ref={after} style={{ height: alone ? 0 : flat ? "90dvh" : AFTERWARDS }} />
      </div>
      <div className="roll-cut" data-on={cut || undefined} />
    </main>
  );
}
