"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Plate } from "../intro/buttons";

type Circle = { x: number; y: number; r: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const smooth = (u: number) => u * u * (3 - 2 * u);
const span = (n: number, a: number, b: number) => clamp01((n - a) / (b - a));

const NAME = "Aliasgar";
/** How far into the first section the name is lit, the colour is in and everything can be read. */
export const LIT = 0.97;
/** Where the route's two stops are, as a share of the drawn line. */
const STOPS = [0.18, 0.86];
/** Widths the ball is drawn at. Scaling a big one down or a small one up would blur it. */
const SIZES = [72, 260, 800];

/**
 * A temporary page about Aliasgar. It begins and ends in the dark, where the court takes over.
 *
 * One ball carries the visitor through it. It rolls in and lights the name a letter at a time, the way
 * the sign went dark at the tip, then moves between the `data-ball` places in each section. In the last
 * section it comes straight at the visitor, until it is all there is, and the court has it again.
 */
export function About({
  pageRef,
  rollRef,
  still,
  shown,
  hidden,
  onBack,
}: {
  pageRef: RefObject<HTMLElement | null>;
  /** The element that scrolls. */
  rollRef: RefObject<HTMLElement | null>;
  still: boolean;
  shown: boolean;
  /** Behind the court, so nothing in it can be reached. */
  hidden: boolean;
  onBack: () => void;
}) {
  const ball = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const hello = useRef<HTMLElement>(null);
  const route = useRef<HTMLElement>(null);
  const end = useRef<HTMLElement>(null);
  const now = useRef({ x: 0, y: 0, r: 1, turn: 0, size: 0, hello: 0, end: 0, raf: 0, last: 0, begun: false });

  const put = useCallback((c: Circle, turn: number) => {
    const n = now.current;
    Object.assign(n, c, { turn });
    const el = ball.current;
    if (!el || !face.current) return;
    const size = SIZES.find((s) => s >= c.r * 2) ?? SIZES[SIZES.length - 1];
    if (size !== n.size) {
      n.size = size;
      el.style.width = el.style.height = `${size}px`;
    }
    el.style.transform = `translate3d(${c.x - size / 2}px, ${c.y - size / 2}px, 0) scale(${(c.r * 2) / size})`;
    face.current.style.transform = `rotate(${turn}rad)`;
  }, []);

  /** Where the ball belongs for the current scroll position, once the first section has played. */
  const rest = useCallback((): Circle => {
    const slots = [...pageRef.current!.querySelectorAll<HTMLElement>("[data-ball]")].filter((s) => s.offsetParent !== null);
    const at = slots.map((s) => {
      const b = s.getBoundingClientRect();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2, from: s.closest("section")!.getBoundingClientRect().top };
    });
    let i = 0;
    while (i < at.length - 1 && at[i + 1].from <= 0) i++;
    const a = at[i];
    const b = at[i + 1];
    if (!b) return a;
    // Leaves a section as the next one comes up the screen, and arrives with it.
    const u = smooth(clamp01(1 - b.from / rollRef.current!.clientHeight));
    return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), r: mix(a.r, b.r, u) };
  }, [pageRef, rollRef]);

  /** How far a pinned section has been scrolled through. */
  const through = useCallback(
    (el: HTMLElement) => {
      const room = el.offsetHeight - rollRef.current!.clientHeight;
      return still || room < 40 ? 1 : clamp01(-el.getBoundingClientRect().top / room);
    },
    [rollRef, still],
  );

  /** The ball rolls along under the name and every letter it passes comes on. Then up, and the colour floods in. */
  const drawHello = useCallback(
    (u: number, home: Circle): Circle | null => {
      const el = hello.current!;
      const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
      const flood = smooth(span(u, 0.66, 0.94));
      const wide = Math.hypot(el.clientWidth, rollRef.current!.clientHeight) * 1.05;
      el.style.setProperty("--said", String(smooth(span(u, 0.82, LIT))));
      const first = letters[0].getBoundingClientRect();
      const last = letters[letters.length - 1].getBoundingClientRect();
      const floor = el.querySelector("[data-floor]")!.getBoundingClientRect().bottom;
      const r = first.width * 0.36;
      const x = mix(-r * 1.4, last.right + r * 0.6, span(u, 0.02, 0.56));
      letters.forEach((l) => {
        const b = l.getBoundingClientRect();
        l.toggleAttribute("data-on", still || x > b.left + b.width * 0.5);
      });
      let c: Circle = { x, y: floor - r, r };
      const up = span(u, 0.56, 0.84);
      if (up > 0) {
        // Off the end of the name, one hop, and up to its place.
        const s = smooth(up);
        c = { x: mix(x, home.x, s), y: mix(floor - r, home.y, s) - Math.sin(Math.PI * up) * home.r * 0.5, r: mix(r, home.r, s) };
      }
      const box = el.firstElementChild!.getBoundingClientRect();
      el.style.setProperty("--flood", `circle(${(flood * wide).toFixed(1)}px at ${(c.x - box.x).toFixed(1)}px ${(c.y - box.y).toFixed(1)}px)`);
      return u < 1 ? c : null;
    },
    [rollRef, still],
  );

  /** The colour drains back into the ball, then the ball comes at you and its shadow closes over everything. */
  const drawEnd = useCallback(
    (u: number, home: Circle): Circle | null => {
      const el = end.current!;
      const high = rollRef.current!.clientHeight;
      const wide = Math.hypot(el.clientWidth, high);
      const drain = smooth(span(u, 0.22, 0.58));
      const box = el.firstElementChild!.getBoundingClientRect();
      el.style.setProperty("--flood", drain > 0 ? `circle(${mix(wide * 1.05, home.r * 0.9, drain).toFixed(1)}px at ${(home.x - box.x).toFixed(1)}px ${(home.y - box.y).toFixed(1)}px)` : "none");
      el.style.setProperty("--said", String(1 - smooth(span(u, 0.46, 0.62))));
      const near = span(u, 0.5, 0.92);
      pageRef.current!.style.setProperty("--shut", String(smooth(span(u, 0.66, 0.96))));
      if (near <= 0) return null;
      const e = near * near * near;
      return { x: mix(home.x, el.clientWidth / 2, smooth(near)), y: mix(home.y, high / 2, smooth(near)), r: home.r * ((wide * 0.56) / home.r) ** e };
    },
    [pageRef, rollRef],
  );

  /** Moves the ball along the drawn route while that section is pinned. */
  const drawRoute = useCallback(() => {
    const el = route.current!;
    const eased = still ? 1 : smooth(clamp01((through(el) - 0.06) / 0.84));
    el.style.setProperty("--drawn", String(eased));
    el.querySelectorAll<HTMLElement>("[data-stop]").forEach((s, i) => s.toggleAttribute("data-on", eased >= STOPS[i] - 0.03));
    for (const svg of el.querySelectorAll<SVGSVGElement>("svg.about-lines")) {
      const line = svg.querySelector<SVGPathElement>("[data-line]");
      const slot = svg.parentElement?.querySelector<HTMLElement>("[data-ball]");
      if (!line || !slot || !svg.clientWidth) continue;
      const p = line.getPointAtLength(line.getTotalLength() * eased);
      const v = svg.viewBox.baseVal;
      slot.style.left = `${(p.x / v.width) * 100}%`;
      slot.style.top = `${(p.y / v.height) * 100}%`;
    }
  }, [still, through]);

  /** Everything is worked out from the scroll position, so it runs the same way backwards. */
  const draw = useCallback(() => {
    const n = now.current;
    if (n.raf) return;
    n.last = performance.now();
    const step = (t: number) => {
      n.raf = 0;
      if (!pageRef.current || !rollRef.current) return;
      const k = still || !n.begun ? 1 : 1 - Math.exp(-Math.min(0.1, Math.max(0, (t - n.last) / 1000)) / 0.07);
      n.last = t;
      n.begun = true;
      drawRoute();
      const toHello = through(hello.current!);
      const toEnd = still ? 0 : through(end.current!);
      n.hello = Math.abs(toHello - n.hello) < 0.0006 ? toHello : mix(n.hello, toHello, k);
      n.end = Math.abs(toEnd - n.end) < 0.0006 ? toEnd : mix(n.end, toEnd, k);
      const home = rest();
      const opening = drawHello(n.hello, home);
      const closing = drawEnd(n.end, home);
      const led = opening ?? closing;
      let busy = n.hello !== toHello || n.end !== toEnd;
      if (led) {
        // It rolls: a turn for every trip round its own edge.
        put(led, still ? 0 : n.turn + (led.x - n.x) / Math.max(12, led.r));
      } else {
        const dx = (home.x - n.x) * k;
        const dy = (home.y - n.y) * k;
        const c = { x: n.x + dx, y: n.y + dy, r: mix(n.r, home.r, k) };
        put(c, still ? 0 : n.turn + dx / Math.max(12, c.r));
        busy ||= Math.abs(home.x - c.x) + Math.abs(home.y - c.y) + Math.abs(home.r - c.r) > 0.3;
      }
      if (busy) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  }, [drawEnd, drawHello, drawRoute, put, pageRef, rest, rollRef, still, through]);

  // Snaps instead of catching up when it comes into view after a jump.
  useLayoutEffect(() => {
    if (shown) now.current.begun = false;
    draw();
  }, [draw, shown]);

  useEffect(() => {
    const el = rollRef.current!;
    const n = now.current;
    el.addEventListener("scroll", draw, { passive: true });
    const resized = new ResizeObserver(draw);
    resized.observe(el);
    document.fonts?.ready.then(draw);
    return () => {
      el.removeEventListener("scroll", draw);
      resized.disconnect();
      cancelAnimationFrame(n.raf);
      n.raf = 0;
    };
  }, [draw, rollRef]);

  return (
    <article ref={pageRef} className="about" data-shown={shown || undefined} inert={hidden}>
      <Plate name="Back to court" className="about-back" onClick={onBack} />

      <section ref={hello} className="about-hello">
        <div>
          <span className="about-flood" />
          <h2>
            <span className="sr-only">{NAME}</span>
            <span aria-hidden="true">
              {[...NAME].map((c, i) => (
                <span key={i} data-letter="">
                  {c}
                </span>
              ))}
              <span className="about-floor" data-floor="" />
            </span>
          </h2>
          <p>I&rsquo;m a computer science master&rsquo;s student at Columbia, living in New York.</p>
          <span className="about-slot" data-ball />
        </div>
      </section>

      <section className="about-ask">
        <p className="about-big">
          I&rsquo;m looking for a software engineering internship for summer{" "}
          <span className="about-last">
            2027
            <span className="about-stop" data-ball />
          </span>
        </p>
        <p className="about-draft">Your own words go here: two or three lines on what you like building, and why.</p>
      </section>

      <section ref={route} className="about-route">
        <div className="about-pin">
          <h3>Kelowna to New York</h3>
          <div className="about-board">
            <div className="about-wide">
              <svg className="about-lines" viewBox="0 0 1200 420" aria-hidden="true">
                <path className="about-court" d="M0 60H190V330H0M190 130a65 65 0 0 1 0 130M1200 60H1010V330H1200M1010 130a65 65 0 0 0 0 130M600 -20V440" />
                <circle className="about-court" cx="600" cy="195" r="74" />
                <path className="about-plan" d="M60 300C140 380 250 350 330 250S480 60 620 120S760 330 900 270S1050 90 1150 130" />
                <path className="about-run" data-line="" pathLength={1} d="M60 300C140 380 250 350 330 250S480 60 620 120S760 330 900 270S1050 90 1150 130" />
                <path className="about-marks" d="M438 262l26 26m0-26l-26 26M712 62l26 26m0-26l-26 26M1052 236l26 26m0-26l-26 26" />
              </svg>
              <span className="about-puck" data-ball />
            </div>
            <div className="about-tall">
              <svg className="about-lines" viewBox="0 0 120 520" preserveAspectRatio="none" aria-hidden="true">
                <path className="about-plan" d="M60 20C100 70 100 120 60 170S14 270 60 330S104 440 60 500" />
                <path className="about-run" data-line="" pathLength={1} d="M60 20C100 70 100 120 60 170S14 270 60 330S104 440 60 500" />
              </svg>
              <span className="about-puck" data-ball />
            </div>
            <div className="about-place" data-stop>
              <h4>UBC Okanagan</h4>
              <p>Honours degree in computer science, with a minor in mathematics and statistics. Finished in April 2026.</p>
            </div>
            <div className="about-place" data-stop>
              <h4>Columbia University</h4>
              <p>Master&rsquo;s in computer science. I expect to finish in December 2027.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="about-two">
        <Image src="/intro/guard.webp" alt="Number 02 crouched on defence at centre court, arms wide, guarding the player with the ball." fill sizes="100vw" />
        <div>
          <h3>Number 02 is me</h3>
          <p className="about-draft">Your own words go here: why basketball, and why number 02.</p>
        </div>
        <span className="about-slot" data-ball />
      </section>

      <section ref={end} className="about-end">
        <div>
          <span className="about-flood" />
          <span className="about-slot" data-ball />
          <h3>You&rsquo;re open in the corner</h3>
          <p>Keep going to take the shot.</p>
        </div>
      </section>

      <div ref={ball} className="about-ball" aria-hidden="true">
        <div ref={face}>
          {/* Already sized for this one job, so it skips the image optimiser. */}
          <Image src="/intro/ball.webp" alt="" width={1100} height={1100} unoptimized loading="eager" />
        </div>
      </div>
      <div className="about-shut" />
    </article>
  );
}
