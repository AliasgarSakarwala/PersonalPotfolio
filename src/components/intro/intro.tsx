"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { Plate, TipOff, type TipClock } from "./buttons";
import { Lockers } from "./lockers";
import { COUNTDOWN, REST, createClock } from "./timeline";

const Scene = dynamic(() => import("./scene"), { ssr: false });

type Phase = "loading" | "countdown" | "tip" | "live" | "plain";

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useStill = () => useSyncExternalStore(subscribe, () => matchMedia(REDUCE).matches, () => false);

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

export function Intro() {
  const [clock] = useState(createClock);
  const [phase, setPhase] = useState<Phase>("loading");
  /** Keyboard users keep their place when one set of buttons replaces another. */
  const [keyed, setKeyed] = useState(false);
  const still = useStill();
  const board = useRef<TipClock>(null);
  const seconds = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDialogElement>(null);

  const fail = useCallback(() => setPhase("plain"), []);
  const ready = useCallback(() => setPhase((p) => (p === "loading" ? "countdown" : p)), []);
  const rest = useCallback(() => setPhase("live"), []);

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

  const skip = (e: MouseEvent) => {
    setKeyed(e.detail === 0);
    clock.count = Math.max(clock.count, COUNTDOWN);
    clock.play = REST;
    clock.since = 9;
    clock.lit = 2.3;
    setPhase("live");
  };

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
    const open = () => menu.current?.open;
    const wheel = (e: WheelEvent) => e.deltaY > 8 && !open() && tipOff();
    const down = (e: TouchEvent) => void (startY = e.touches[0].clientY);
    const move = (e: TouchEvent) => startY - e.touches[0].clientY > 36 && !open() && tipOff();
    const key = (e: KeyboardEvent) => ["ArrowDown", "PageDown"].includes(e.key) && !open() && tipOff();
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

  const openMenu = () => {
    clock.running = false;
    menu.current?.showModal();
  };

  const opening = phase === "loading" || phase === "countdown" || phase === "plain";

  return (
    <main className="intro" data-phase={phase}>
      {phase !== "plain" && (
        <div className="intro-scene" aria-hidden="true">
          <Guard onFail={fail}>
            <Scene clock={clock} still={still} onReady={ready} onFail={fail} onTick={tick} onTip={tipOff} onRest={rest} />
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
          <Plate name="Quick menu" autoFocus={keyed} onClick={openMenu} />
        </div>
      )}

      <Lockers ref={menu} />
    </main>
  );
}
