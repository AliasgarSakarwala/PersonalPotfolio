"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { flushSync } from "react-dom";
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { About } from "../about/about";
import { FIRST as HELLO, LAND } from "../about/story";
import { PER } from "../story/player";
import { LAND as ARRIVE, PHOTO } from "../projects/plan";
import { Projects } from "../projects/projects";
import { EXPERIENCE, RESEARCH } from "../work/plan";
import { Work } from "../work/work";
import { Plate, TipOff, type TipClock } from "./buttons";
import { Crack } from "./crack";
import { Lockers } from "./lockers";
import { FREEZE, LAST, PACE, STRETCHES, timeAt } from "./play";
import { COUNTDOWN, REST, createClock } from "./timeline";

const Scene = dynamic(() => import("./scene"), { ssr: false });

/** The opener runs by itself up to the tap. In live the scroll has everything. plain is the site without 3D. */
type Phase = "loading" | "countdown" | "tip" | "live" | "plain";
type Page = "about" | "work" | "projects";
type Side = "court" | Page;
/** Everything with an address of its own. Research and Experience are one page, one above the other. */
export type Place = "about" | "research" | "experience" | "projects";
/** Where in the play someone has stopped, which decides what the hint says. */
type Stop = "start" | "shot" | "loose" | "between" | "end";

const HINT: Record<Exclude<Stop, "end">, string> = { start: "to run the play", shot: "to take the shot", loose: "to start the break", between: "to keep playing" };
/** How long the play waits after someone scrolls before it carries on by itself. */
const WAIT = 5000;
/** How long the buttons stay up once it is playing. They come back with the pointer, like on any video. */
const LINGER = 2600;
/** The full pages, in the order the play reaches them. */
const PAGES: Page[] = ["about", "work", "projects"];
/** The first place on each. */
const FIRST: Record<Page, Place> = { about: "about", work: "research", projects: "projects" };
/** `first` is the story time a page begins at when it stands alone, and `land` is where a link to it in the play arrives. */
const PLACES: Record<Place, { path: string; title: string; page: Page; first: number; land: number }> = {
  about: { path: "/about", title: "About Aliasgar Sakarwala", page: "about", first: HELLO, land: LAND },
  research: { path: "/research", title: "Research by Aliasgar Sakarwala", page: "work", first: RESEARCH.first, land: RESEARCH.land },
  experience: { path: "/experience", title: "Experience of Aliasgar Sakarwala", page: "work", first: EXPERIENCE.first, land: EXPERIENCE.land },
  projects: { path: "/projects", title: "Projects by Aliasgar Sakarwala", page: "projects", first: PHOTO.written, land: ARRIVE },
};
const placeAt = (path: string) => (Object.keys(PLACES) as Place[]).find((p) => PLACES[p].path === path) ?? null;
/** What the court shows between pages when nothing is allowed to move. */
const STILLS = [0, 16, 22.4, LAST];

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
 * One long scroll: the play up to the pass, the page about Aliasgar, the shot, the block, Research and
 * Experience, the fast break, the projects, and the end of the dunk. The court stays pinned behind it all. Both
 * sides are completely black where they meet, or white from a camera flash, so nobody sees them trade places.
 */
export function Intro({ open }: { open?: Place }) {
  const [clock] = useState(createClock);
  const [phase, setPhase] = useState<Phase>("loading");
  const [side, setSide] = useState<Side>(open ? PLACES[open].page : "court");
  /** What the address says. Null is the court. */
  const [place, setPlace] = useState<Place | null>(open ?? null);
  const [stop, setStop] = useState<Stop>("start");
  /** Nothing has moved for a moment, so the buttons and the hint come back. */
  const [idle, setIdle] = useState(true);
  /** The play runs by itself, until the visitor has taken over. */
  const [taken, setTaken] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const [cut, setCut] = useState(false);
  /** Opened from the quick menu: the page stands on its own, with no court before or after it. */
  const [alone, setAlone] = useState<Place | null>(null);
  /** Keyboard users keep their place when one set of buttons replaces another. */
  const [keyed, setKeyed] = useState(false);
  const still = useStill();
  /** Without 3D or with reduced motion there is no play to run, only a fade between court and page. */
  const flat = still || phase === "plain";
  const free = phase === "live" || phase === "plain" || !!open;

  const roll = useRef<HTMLElement>(null);
  const about = useRef<HTMLElement>(null);
  const work = useRef<HTMLElement>(null);
  const projects = useRef<HTMLElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const crack = useRef<SVGSVGElement>(null);
  const board = useRef<TipClock>(null);
  const seconds = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const now = useRef({ at: 0, shown: -1, real: 0, raf: 0, last: 0, rest: 0, side: (open ? PLACES[open].page : "court") as Side, place: (open ?? null) as Place | null, scene: false, play: false, flat: false, still: false, alone: null as Place | null, live: false });

  /** `put` is where the play last left the scroll, to tell its own moves from the visitor's. */
  const auto = useRef({ playing: true, wait: 0, held: false, put: -1, moving: false });

  const sheet = useCallback((name: Page) => ({ about, work, projects })[name].current!, []);

  /** Scroll positions where each page begins and ends. A page that stands alone is the only one there. */
  const marks = useCallback(() => {
    const { alone: only, flat: plain } = now.current;
    const view = roll.current!.clientHeight;
    const pages = PAGES.filter((name) => !only || PLACES[only].page === name).map((name) => {
      const el = sheet(name);
      return { name, top: el.offsetTop, end: el.offsetTop + el.offsetHeight - view };
    });
    const last = pages[pages.length - 1].end + after.current!.offsetHeight;
    /** The court before page `k`, or after the last one. */
    const stretch = (k: number) => {
      const from = k ? pages[k - 1].end : 0;
      const to = pages[k]?.top ?? last;
      return { from, to, enter: plain ? (to - from) / 2 : STRETCHES[k].enter };
    };
    return { pages, last, stretch };
  }, [sheet]);

  /** Where a jump to a place should put the scroll. */
  const landing = useCallback(
    (to: Place) => {
      const { page, first, land } = PLACES[to];
      const { alone: only, still: calm } = now.current;
      const el = sheet(page);
      if (calm) return el.offsetTop + (only ? 0 : (el.querySelector<HTMLElement>(`[data-place="${to}"]`)?.offsetTop ?? 0));
      return el.offsetTop + (only ? Math.max(0, land - first) : land) * PER * roll.current!.clientHeight;
    },
    [sheet],
  );

  /** Shows the moment that belongs to a scroll position. */
  const show = useCallback(
    (at: number) => {
      const n = now.current;
      const { pages, last, stretch } = marks();
      let shut: number;
      let broken = false;
      let flash = false;
      let where: Stop = "between";
      const k = pages.filter((p) => at > (p.top + p.end) / 2).length;
      if (n.alone) {
        shut = 1;
        clock.close = 0;
        if (n.alone === "projects" && n.play) clock.game = FREEZE;
      } else {
        const { from, to } = stretch(k);
        const first = k === 0;
        const final = k === pages.length;
        if (n.flat) {
          const u = (at - from) / (to - from);
          shut = Math.max(first ? 0 : 1 - ease(u, 0.1, final ? 0.85 : 0.42), final ? 0 : ease(u, first ? 0.15 : 0.58, 0.9));
          clock.close = 0;
          if (n.play) clock.game = first && at <= 2 && clock.game < 0 ? -1 : STILLS[k];
        } else {
          const s = STRETCHES[k];
          const leaving = s.leave ? clamp01(1 - (to - at) / s.leave) : 0;
          const entering = s.enter ? clamp01(1 - (at - from) / s.enter) : 0;
          // Around the first page he carries the ball to his eyes. Around the second it lies on the lens.
          clock.close = first ? leaving : k === 1 ? entering : 0;
          // The lens breaks the moment the ball is on it, stays that way for a beat, and dies.
          broken = k === 1 && leaving > 0;
          shut = Math.max(ease(clock.close, 0.34, 0.94), k === 1 ? ease(leaving, 0.42, 0.94) : k === 2 ? ease(entering, 0.08, 0.92) : 0);
          // The camera flash that stops time, and the same one again when it starts.
          flash = k === 3 || (k === 2 && leaving > 0);
          if (flash) shut = k === 3 ? ease(entering, 0, 0.9) : ease(leaving, 0, 0.4);
          const px = s.from + Math.min(s.length - s.enter - s.leave, Math.max(0, at - from - s.enter));
          if (n.play && (clock.game >= 0 || at > 1)) clock.game = timeAt(px);
          if (!first && at - from < s.enter + 60) where = k === 1 ? "shot" : k === 2 ? "loose" : "between";
        }
        if (at < 8) where = "start";
        else if (at > last - 8) where = "end";
      }
      dark.current?.style.setProperty("--shut", shut.toFixed(4));
      dark.current?.toggleAttribute("data-flash", flash);
      if (crack.current) crack.current.style.visibility = broken ? "visible" : "hidden";
      setStop(where);
      // The court covers a page until it is completely dark, and again as soon as the scroll is back on it.
      const real = roll.current!.scrollTop;
      n.real = real;
      const on = shut > 0.995 ? pages.find((p) => real >= p.top - 0.5 && real <= p.end + 0.5) : undefined;
      const next: Side = on?.name ?? "court";
      if (next !== "projects") clock.tour = -1;
      if (next !== n.side) {
        n.side = next;
        setSide(next);
        // The page got here by itself or by hand. Either way, this is where the play picks up.
        auto.current.put = real;
      }
      let here: Place | null = null;
      if (n.alone) here = n.alone;
      else if (on && on.name !== "work") here = on.name;
      else if (on) {
        const second = PER * roll.current!.clientHeight;
        const turn = n.still ? work.current!.querySelector<HTMLElement>('[data-place="experience"]')!.offsetTop - 200 : EXPERIENCE.from * second;
        here = real - on.top < turn ? "research" : "experience";
      }
      if (here !== n.place) {
        n.place = here;
        setPlace(here);
      }
      const spare = roll.current!.clientHeight;
      // The projects are in the arena itself, so there it keeps drawing.
      setAsleep(n.scene && n.play && !!on && on.name !== "projects" && real > on.top + spare * 0.6 && real < on.end - spare * 0.6);
    },
    [clock, marks],
  );

  /** The projects page flies the view through the arena. Below zero, the court has it back. */
  const fly = useCallback((t: number) => void (clock.tour = t), [clock]);

  /** Brings the buttons up. While the play is running they go away again by themselves. */
  const wake = useCallback(() => {
    const n = now.current;
    setIdle(true);
    clearTimeout(n.rest);
    if (auto.current.moving) n.rest = window.setTimeout(() => auto.current.moving && setIdle(false), LINGER);
  }, []);

  /**
   * Plays the court by moving the scroll, and follows the scroll closely, with just enough give to round
   * off the steps of a mouse wheel. The visitor always wins: it waits for them, then carries on.
   */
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
      const real = el.scrollTop;
      let want = real;
      const a = auto.current;
      const runs = a.playing && n.live && n.play && n.scene && !n.flat && !n.alone && n.side === "court";
      const { pages, last } = marks();
      const ahead = pages.find((p) => real <= p.end + 0.5);
      // Just inside the next page, which plays itself from there, or the end of the play.
      const target = ahead ? ahead.top + 1 : last;
      const moving = runs && !a.held && t > a.wait && real < target - 0.5 && (clock.game >= 0 || clock.play >= REST - 0.004) && !menu.current?.open && !document.hidden;
      if (moving) {
        const from = Math.abs(real - a.put) < 2 ? a.put : real;
        a.put = want = Math.min(target, from + dt * PACE);
        el.scrollTop = want;
      }
      const more = runs && real < target - 0.5;
      // The tip is still settling: let it land, then take over from that exact moment.
      if (n.live && !n.flat && clock.game < 0 && (clock.play < REST - 0.004 || !n.play)) {
        clock.hurry = want > 1;
        if (want > 1 || more) n.raf = requestAnimationFrame(step);
        return;
      }
      n.at += (want - n.at) * (1 - Math.exp(-dt / 0.085));
      if (Math.abs(want - n.at) < 0.4) n.at = want;
      if (n.at !== n.shown) show((n.shown = n.at));
      // Not stopped until what is on screen has caught up, or the buttons flash up on the way into the end.
      const rolls = moving || (a.moving && real >= target - 0.5 && n.at !== want);
      if (rolls !== a.moving) {
        a.moving = rolls;
        if (rolls) setTaken(false);
        wake();
      }
      if (n.at !== want || more) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  }, [clock, marks, show, wake]);

  /** The visitor has taken over. */
  const mine = useCallback(() => {
    auto.current.wait = performance.now() + WAIT;
    auto.current.playing = true;
    setTaken(true);
  }, []);

  const scrolled = useCallback(() => {
    const n = now.current;
    if (n.side === "court" && Math.abs(roll.current!.scrollTop - auto.current.put) > 2) {
      mine();
      setIdle(false);
      clearTimeout(n.rest);
      n.rest = window.setTimeout(() => setIdle(true), 650);
    }
    follow();
  }, [follow, mine]);

  const play = useCallback(
    (on: boolean) => {
      auto.current.playing = on;
      auto.current.wait = 0;
      if (!on) setTaken(true);
      wake();
      follow();
    },
    [follow, wake],
  );

  useLayoutEffect(() => {
    const n = now.current;
    n.flat = flat;
    n.still = still;
    n.live = phase === "live";
  }, [flat, phase, still]);

  // The address and the tab follow whatever is showing.
  useEffect(() => {
    const path = place ? PLACES[place].path : "/";
    if (location.pathname !== path) history.replaceState(history.state, "", path);
    document.title = place ? PLACES[place].title : "Aliasgar Sakarwala";
    if (document.activeElement === document.body) roll.current?.focus({ preventScroll: true });
  }, [place, side]);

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
    (to: () => number, onItsOwn: Place | null = null) => {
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
        now.current.at = now.current.shown = el.scrollTop;
        show(el.scrollTop);
        // A moment to see where they are before it plays on.
        auto.current.put = el.scrollTop;
        auto.current.wait = performance.now() + 1400;
        follow();
        // The button that was pressed is behind the other side now.
        el.focus({ preventScroll: true });
        setTimeout(() => setCut(false), 180);
      }, 260);
    },
    [follow, show],
  );

  /** Where they were when they opened a page from the menu, for the browser's back button. */
  const came = useRef(0);
  const toPage = useCallback(
    (to: Place, push = true, fromMenu = false) => {
      menu.current?.close();
      if (fromMenu && now.current.side === "court") came.current = now.current.at;
      // Remembered with the address, so a reload keeps it.
      if (push && location.pathname !== PLACES[to].path) history.pushState({ alone: fromMenu }, "", PLACES[to].path);
      skipOpener();
      jump(() => landing(to), fromMenu ? to : null);
    },
    [jump, landing, skipOpener],
  );
  /** Back to the moment the play stopped for this page: ball in his hands, or loose on the floor. */
  const toCourt = useCallback(() => {
    skipOpener();
    const name = now.current.side;
    jump(() => {
      const { pages, last, stretch } = marks();
      const k = pages.findIndex((p) => p.name === name) + 1;
      const { from, enter } = stretch(k);
      return now.current.flat && k === pages.length ? last : from + enter;
    });
  }, [jump, marks, skipOpener]);

  useEffect(() => {
    const pop = () => {
      const want = placeAt(location.pathname);
      if (want === now.current.place) return;
      if (want) toPage(want, false, !!history.state?.alone);
      else if (now.current.alone) jump(() => came.current);
      else toCourt();
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [jump, toCourt, toPage]);

  /** Where the page being read starts, to notice when it moves. */
  const above = useRef({ name: "", top: 0 });

  // A link straight to the page starts on it, with the name already lit.
  useLayoutEffect(() => {
    if (!open) return;
    const el = roll.current!;
    const arrive = () => {
      el.scrollTop = landing(open);
      now.current.at = el.scrollTop;
      show(el.scrollTop);
      const page = marks().pages.find((p) => p.name === PLACES[open].page);
      if (page) above.current = { name: page.name, top: page.top };
    };
    if (history.state?.alone) {
      now.current.alone = open;
      // Still before the first paint.
      queueMicrotask(() => {
        flushSync(() => setAlone(open));
        arrive();
      });
    } else arrive();
    // Without motion the pages are laid out differently, so it finds its place again.
  }, [open, landing, marks, show, still]);

  // The court before a page can change length under someone who is already reading. Keep their place.
  useLayoutEffect(() => {
    const page = marks().pages.find((p) => p.name === now.current.side);
    if (page && above.current.name === page.name && page.top !== above.current.top) {
      // From where they were, not from where the browser had to put them when the page got shorter.
      roll.current!.scrollTop = now.current.real + page.top - above.current.top;
      now.current.at = roll.current!.scrollTop;
    }
    above.current = { name: page?.name ?? "", top: page?.top ?? 0 };
  }, [alone, flat, marks, side]);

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
      // Like any player: Space stops it and starts it.
      if (e.key === " " && n.live && !n.flat) {
        e.preventDefault();
        return play(!auto.current.playing);
      }
      const screen = el.clientHeight * 0.8;
      const by = { ArrowDown: 70, ArrowUp: -70, PageDown: screen, PageUp: -screen, " ": e.shiftKey ? -screen : screen }[e.key];
      if (by === undefined) return;
      e.preventDefault();
      el.scrollTop += by;
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [free, play]);

  // It starts by itself once the lights are on, and stops the moment someone touches it.
  useEffect(() => {
    if (phase !== "live") return;
    const el = roll.current!;
    const a = auto.current;
    const court = () => now.current.side === "court";
    a.wait = Math.max(a.wait, performance.now() + 900);
    follow();
    let y = 0;
    const wheel = (e: WheelEvent) => void (court() && e.deltaY && mine());
    const down = (e: TouchEvent) => {
      y = e.touches[0].clientY;
      a.held = true;
    };
    const move = (e: TouchEvent) => void (court() && Math.abs(e.touches[0].clientY - y) > 6 && mine());
    const up = () => {
      a.held = false;
      // After the tap itself is over, or it would press a button that was not there yet.
      setTimeout(wake, 60);
      follow();
    };
    const point = (e: PointerEvent) => void (e.pointerType === "mouse" && court() && wake());
    const again = () => follow();
    el.addEventListener("wheel", wheel, { passive: true });
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    el.addEventListener("pointermove", point, { passive: true });
    document.addEventListener("visibilitychange", again);
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      el.removeEventListener("pointermove", point);
      document.removeEventListener("visibilitychange", again);
    };
  }, [follow, mine, phase, wake]);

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
    const at = now.current.at;
    const next = marks().pages.find((p) => at < p.top);
    if (next) toPage(FIRST[next.name]);
    else jump(() => marks().last);
  };

  const hint = stop === "end" ? "" : flat ? HINT[stop] : taken ? "on, or wait and it plays" : "any time to take over";
  const opening = phase === "loading" || phase === "countdown" || phase === "plain";

  return (
    <main ref={roll} className="roll" data-free={free || undefined} data-side={side === "court" ? "court" : "page"} data-page={side} tabIndex={-1} onScroll={scrolled}>
      <div className="roll-length">
        <div className="intro" data-phase={phase} data-idle={idle || undefined} inert={side !== "court"}>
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
                    <span className="with-wheel">Scroll {hint}</span>
                    <span className="with-touch">Swipe {hint}</span>
                  </p>
                  <Plate name="Skip play" autoFocus={keyed} onClick={skipPlay} />
                </>
              )}
              <Plate name="Quick menu" onClick={openMenu} />
            </div>
          )}

          <Crack ref={crack} />
          <div ref={dark} className="intro-dark" data-flat={flat || undefined} />
          <Lockers ref={menu} onOpen={(to) => toPage(to, true, true)} />
        </div>

        {/* Each page, with the court it takes to get to it. */}
        <div style={{ height: alone ? 0 : flat ? "90dvh" : STRETCHES[0].length }} />
        {(!alone || alone === "about") && <About pageRef={about} rollRef={roll} still={still} shown={side === "about"} hidden={side !== "about"} alone={!!alone} onBack={toCourt} onMenu={openMenu} />}
        <div style={{ height: alone ? 0 : flat ? "160dvh" : STRETCHES[1].length }} />
        {(!alone || PLACES[alone].page === "work") && <Work pageRef={work} rollRef={roll} still={still} shown={side === "work"} hidden={side !== "work"} alone={!!alone} only={alone === "research" || alone === "experience" ? alone : null} onBack={toCourt} onMenu={openMenu} />}
        <div style={{ height: alone ? 0 : flat ? "160dvh" : STRETCHES[2].length }} />
        {(!alone || alone === "projects") && <Projects live={phase === "live"} bare={flat} onFly={fly} pageRef={projects} rollRef={roll} still={still} shown={side === "projects"} hidden={side !== "projects"} alone={!!alone} onBack={toCourt} onMenu={openMenu} />}
        <div ref={after} style={{ height: alone ? 0 : flat ? "90dvh" : STRETCHES[3].length }} />
      </div>
      <div className="roll-cut" data-on={cut || undefined} />
    </main>
  );
}
