import type { ReactNode } from "react";
import { chance, ease, mix, out, sheet, smooth, span, type View } from "../story/stage";
import { FRONT, GLIDE, JOBS, ONWARD, reading, ROLES, SUMMARY, SUMMED } from "./plan";
import { readColumns, readWords, soft, Words } from "./paper";

const INK = "#16171c";
const RED = "#cf1f2b";
const BLUE = "#1a35b0";
const [assistant, intern, director, educator] = ROLES;
/** The page is turned over to get to the back. */
const TURN = 2.8;

/** The whole résumé. One sheet: the technical roles on the front, the others on the back. */
export function Resume({ onward }: { onward: boolean }) {
  return (
    <div className="film cv" data-is="cv" data-place="experience">
      <div className="leaf front-side" data-is="front-side">
        <div className="run" data-is="run">
          <header className="part front">
            <h2>Experience</h2>
            <p className="abstract" data-cue={SUMMED}>
              <Words text={SUMMARY} from={SUMMED} />
            </p>
          </header>
          {ROLES.slice(0, FRONT).map((r, i) => (
            <Role key={r.place} i={i} top={i + 1} />
          ))}
        </div>
      </div>
      <div className="leaf back-side" data-is="back-side">
        <div className="run" data-is="run">
          {ROLES.slice(FRONT).map((r, i) => (
            <Role key={r.place} i={i + FRONT} top={i}>
              {onward && i + FRONT === ROLES.length - 1 && (
                <p className="onward" data-cue={r.end}>
                  {ONWARD}
                </p>
              )}
            </Role>
          ))}
        </div>
        <div className="shade" data-is="shade" />
      </div>
      <div className="unlit" data-is="dark" />
    </div>
  );
}

function Role({ i, top, children }: { i: number; top: number; children?: ReactNode }) {
  const r = ROLES[i];
  const Figure = FIGURES[i];
  return (
    <article className="part role" data-is="role" style={{ top: `${top * 100}dvh` }}>
      <header>
        <h3>{r.place}</h3>
        <p>{r.role}</p>
        {r.when && <p className="when">{r.when}</p>}
      </header>
      <div className="column" data-is="column">
        <div>
          {r.said.map((s, k) => (
            <p key={s} data-cue={r.cues[k]}>
              <Words text={s} from={r.cues[k]} />
            </p>
          ))}
          {children}
        </div>
      </div>
      <figure>
        <Figure />
        <figcaption>
          <b>Figure {i + 1}.</b> {JOBS[i].figure}
        </figcaption>
      </figure>
    </article>
  );
}

const Pages = () => (
  <div className="drawn" aria-hidden="true">
    <canvas data-is="pages" />
  </div>
);
const Shirts = () => (
  <div className="drawn" aria-hidden="true">
    <canvas data-is="shirts" />
  </div>
);

/** A floor of a hospital: rooms, with corridors between them. The corridors are at x 330 and 670, y 230 and 460. */
const ROOMS: readonly { at: readonly [number, number, number, number]; name?: string }[] = [
  { at: [20, 20, 140, 180], name: "Pharmacy" },
  { at: [160, 20, 140, 180], name: "Lab" },
  { at: [360, 20, 280, 180], name: "Surgery" },
  { at: [700, 20, 280, 180], name: "Emergency" },
  { at: [20, 260, 280, 170], name: "Café" },
  { at: [360, 260, 130, 170], name: "X-ray" },
  { at: [490, 260, 150, 170], name: "Lifts" },
  { at: [700, 260, 280, 170], name: "Wards" },
  { at: [20, 490, 280, 170] },
  { at: [360, 490, 90, 170] },
  { at: [550, 490, 90, 170] },
  { at: [700, 490, 280, 170], name: "Clinics" },
];
const DOORS = ["M70 200H112", "M210 200H252", "M480 200H522", "M808 200H872", "M140 260H182", "M405 430H447", "M545 260H587", "M820 430H862", "M820 490H862"];
const LOST = "M494 800C494 700 484 560 492 474C478 452 392 470 342 452C318 420 338 300 322 240C290 222 160 244 92 236C84 214 90 176 92 160C96 196 104 226 130 226C230 214 420 232 500 222C506 196 500 168 498 150C500 190 512 214 540 226C610 240 652 214 676 246C690 300 668 392 684 446C716 470 764 452 796 462";
const FOUND = "M512 800V472Q512 460 524 460H658Q670 460 670 448V242Q670 230 682 230H828Q840 230 840 218V136";
/** What the phone says, and how far along the way it says it until. */
const STEPS = [
  { to: 0.33, say: "Turn right", turn: 90 },
  { to: 0.5, say: "Turn left", turn: -90 },
  { to: 0.73, say: "Turn right", turn: 90 },
  { to: 0.89, say: "Turn left", turn: -90 },
  { to: 0.995, say: "Go straight", turn: 0 },
  { to: 2, say: "You’re here", turn: null },
];

function Hospital() {
  return (
    <svg className="drawn plan" viewBox="0 0 1000 850" aria-hidden="true">
      {/* The way in is through the bottom wall. */}
      <path className="outside" d="M450 660H20V20H980V660H550" />
      {ROOMS.map((r) => (
        <g key={r.at.join()} data-goal={r.name === "Emergency" || undefined}>
          <rect x={r.at[0]} y={r.at[1]} width={r.at[2]} height={r.at[3]} />
          {r.name && (
            <text x={r.at[0] + r.at[2] / 2} y={r.at[1] + (r.name === "Emergency" ? 58 : 94)} textAnchor="middle">
              {r.name}
            </text>
          )}
        </g>
      ))}
      {DOORS.map((d) => (
        <path key={d} className="door" d={d} />
      ))}
      <text className="way" x="566" y="722">
        Main entrance
      </text>
      <path className="lost" data-is="lost" pathLength={1} d={LOST} />
      <text className="where" data-is="where" x="816" y="484">
        lost?
      </text>
      <path className="found" data-is="found" pathLength={1} d={FOUND} />
      <circle className="here" data-is="here" r="13" />
      <g data-is="phone">
        <rect className="phone" x="52" y="452" width="206" height="386" rx="30" />
        <rect className="screen" x="64" y="464" width="182" height="362" rx="20" />
        <path className="arrow" data-is="arrow" d="M0 58V-46M-38 -10L0 -50L38 -10" />
        <circle className="arrived" data-is="arrived" cx="155" cy="604" r="34" />
        <text data-is="say" x="155" y="744" textAnchor="middle" />
      </g>
    </svg>
  );
}

/** What the board dealt with, and which line of his says so, how many words in. */
const AGENDA = [
  { item: "Budget", line: 2, words: 10 },
  { item: "Union rules", line: 2, words: 13 },
  { item: "Student clubs", line: 2, words: 16 },
  { item: "Mental health services", line: 2, words: 25 },
  { item: "Food security", line: 2, words: 28 },
  { item: "Executive reports", line: 3, words: 14 },
];

function Ballot() {
  return (
    <div className="drawn vote" aria-hidden="true">
      <div className="ballot">
        <p>Director at Large</p>
        <ul>
          {[9, 0, 12, 7].map((name) => (
            <li key={name}>
              <svg viewBox="0 0 40 40">
                <rect x="4" y="4" width="32" height="32" />
                {!name && (
                  <>
                    <path data-is="cross" pathLength={1} d="M3 6Q18 18 38 36" />
                    <path data-is="cross" pathLength={1} d="M37 1Q22 18 1 40" />
                  </>
                )}
              </svg>
              {name ? <i style={{ width: `${name}em` }} /> : "Sakarwala, Aliasgar"}
            </li>
          ))}
        </ul>
        <p className="stamp" data-is="elected">
          Elected
        </p>
      </div>
      <div className="ballot agenda" data-is="agenda">
        <p>Board meeting</p>
        <ol>
          {AGENDA.map((a, i) => (
            <li key={a.item}>
              <b>{i + 1}</b>
              {a.item}
              <svg viewBox="0 0 40 40">
                <path data-is="tick" pathLength={1} d="M4 22Q10 27 15 35Q22 14 38 3" />
              </svg>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const FIGURES = [Pages, Hospital, Ballot, Shirts];

/** Finds everything once and gives back what draws the résumé at any moment. */
export function readResume(page: HTMLElement, lit: number | null) {
  const el = page.querySelector<HTMLElement>('[data-is="cv"]')!;
  if (!el) return null;
  const one = <T extends Element = HTMLElement>(name: string) => el.querySelector<T>(`[data-is="${name}"]`)!;
  const all = <T extends Element = HTMLElement>(name: string) => [...el.querySelectorAll<T>(`[data-is="${name}"]`)];
  const [front, back, shade, dark, elected, agenda] = ["front-side", "back-side", "shade", "dark", "elected", "agenda"].map((n) => one(n));
  const [frontRun, backRun] = all("run");
  const [lost, found] = [one<SVGPathElement>("lost"), one<SVGPathElement>("found")];
  const [where, here, phone, arrow, arrived, say] = ["where", "here", "phone", "arrow", "arrived", "say"].map((n) => one<SVGElement>(n));
  const crosses = all<SVGPathElement>("cross");
  const ticks = all<SVGPathElement>("tick");
  const [pages, shirts] = [one<HTMLCanvasElement>("pages"), one<HTMLCanvasElement>("shirts")];
  const words = readWords(el);
  const columns = readColumns(el);
  const cues = ROLES.map((r) => r.cues);
  let size = "";
  let long = 0;
  const show = (e: HTMLElement | SVGElement, u: number) => (e.style.opacity = u.toFixed(3));
  const draw = (e: SVGPathElement, u: number) => {
    e.style.strokeDashoffset = String(1 - u);
    // A round end would leave a dot before it has begun.
    show(e, u > 0 ? 1 : 0);
  };

  /** `low` is how far below the screen it still is, in screens. */
  return (t: number, view: View, low: number) => {
    const { w, h, still } = view;
    const seen = still || low < 1;
    if (!still) el.style.visibility = seen ? "inherit" : "hidden";
    if (!seen) return;
    const fresh = `${w} ${h} ${document.fonts.status}`;
    if (fresh !== size) {
      size = fresh;
      columns.measure();
      long = found.getTotalLength();
    }
    if (!still) {
      el.style.transform = low ? `translate3d(0, ${(low * h).toFixed(1)}px, 0)` : "";
      const down = ROLES.slice(0, FRONT).reduce((y, r) => y + soft(span(t, r.at - 0.2, r.at + GLIDE)), 0);
      frontRun.style.transform = `translate3d(0, ${(-down * h).toFixed(1)}px, 0)`;
      const on = soft(span(t, educator.at - 0.2, educator.at + GLIDE));
      backRun.style.transform = `translate3d(0, ${(-on * h).toFixed(1)}px, 0)`;
      // Lifted by its bottom edge and over the top, the way a page on a clipboard goes.
      const turned = smooth(span(t, director.at - 0.3, director.at - 0.3 + TURN));
      front.style.visibility = turned < 1 ? "inherit" : "hidden";
      front.style.transform = turned ? `rotateX(${(turned * 100).toFixed(2)}deg)` : "";
      back.style.visibility = turned ? "inherit" : "hidden";
      show(shade, 0.6 * (1 - ease(turned, 0.1, 1)));
      show(dark, lit === null ? 0 : 1 - ease(t, lit + 0.1, lit + 1.2));
      columns.paint(t, cues);
    }
    words(t);

    const about = (r: (typeof ROLES)[number]) => still || (t > r.at - 1 && t < r.end + 9);
    if (about(assistant)) {
      // Pages pile up for as long as he is talking about the research. They are only cut once he gets to the paper.
      const [from, , paper] = assistant.cues;
      thin(pages, still ? 1 : 0.35 * span(t, from - 0.6, paper) + 0.65 * span(t, paper, paper + reading(20) + 0.6));
    }

    // Figure 2: wandering about first, then being told the way.
    const wander = span(t, intern.cues[0] - 0.4, intern.cues[1] + 0.6);
    draw(lost, wander);
    show(where, ease(t, intern.cues[1] + 0.6, intern.cues[1] + 0.9));
    const app = intern.cues[1] + reading(10);
    const rise = out(span(t, app, app + 0.8));
    show(phone, rise);
    phone.style.transform = `translateY(${((1 - rise) * 90).toFixed(1)}px)`;
    const walk = smooth(span(t, app + 0.9, intern.cues[2] + reading(16)));
    draw(found, walk);
    show(here, rise);
    const spot = found.getPointAtLength(walk * long);
    here.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
    const step = STEPS.find((s) => walk < s.to)!;
    if (say.textContent !== step.say) say.textContent = step.say;
    show(arrow, step.turn === null ? 0 : 1);
    show(arrived, step.turn === null ? 1 : 0);
    arrow.style.transform = `translate(155px, 604px) rotate(${step.turn ?? 0}deg)`;

    // Figure 3: one vote, and how it went.
    const vote = director.cues[1] + 0.3;
    crosses.forEach((c, i) => draw(c, span(t, vote + i * 0.4, vote + i * 0.4 + 0.3)));
    const won = director.cues[1] + reading(12);
    const thump = span(t, won, won + 0.13);
    show(elected, thump > 0 ? 1 : 0);
    elected.style.transform = `rotate(-8deg) scale(${mix(1.5, 1, thump * thump).toFixed(3)})`;
    // Then the work starts: the first agenda lands on top of it.
    const lands = out(span(t, director.cues[2] - 0.4, director.cues[2] + 0.6));
    show(agenda, lands ? 1 : 0);
    agenda.style.transform = `translate(${mix(6, 2, lands).toFixed(2)}%, ${mix(118, 0, lands).toFixed(2)}%) rotate(${mix(7, 1.4, lands).toFixed(2)}deg)`;
    ticks.forEach((c, i) => {
      const done = director.cues[AGENDA[i].line] + reading(AGENDA[i].words);
      draw(c, span(t, done, done + 0.35));
    });

    if (about(educator)) fold(shirts, still ? 1 : span(t, educator.at + GLIDE * 0.7, educator.end + 0.6));
  };
}

const ACROSS = 10;
const DOWN = 6;
/** The eight pages that make it into the paper. */
const KEPT = [3, 11, 18, 24, 37, 42, 49, 56];

/** Figure 1: a lot of pages, most of which have to go. */
function thin(canvas: HTMLCanvasElement, u: number) {
  const page = sheet(canvas);
  if (!page) return;
  const { ctx, w, h } = page;
  const [cw, ch] = [w / ACROSS, h / DOWN];
  const small = Math.min(cw * 0.8, (ch * 0.86) / 1.3);
  const columns = w > h * 1.05 ? 4 : 3;
  const rows = Math.ceil(KEPT.length / columns);
  const [bw, bh] = [w / columns, h / rows];
  const big = Math.min(bw * 0.88, (bh * 0.93) / 1.3);
  const leaf = (x: number, y: number, wide: number, id: number, paper: number) => {
    const high = wide * 1.3;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = INK;
    ctx.lineWidth = mix(1, 1.5, paper);
    ctx.fillRect(x - wide / 2, y - high / 2, wide, high);
    ctx.strokeRect(x - wide / 2, y - high / 2, wide, high);
    // Lines of text. One wide column in the thesis, two narrow ones in the paper.
    const lines = 11;
    ctx.lineWidth = Math.max(0.8, wide * mix(0.022, 0.014, paper));
    ctx.strokeStyle = "#8d909b";
    ctx.beginPath();
    for (let k = 0; k < lines; k++) {
      const ly = y - high * 0.4 + (k * high * 0.8) / (lines - 1);
      const short = chance(id, k) < 0.2 ? 0.55 : 1;
      const gap = 0.035 * paper;
      ctx.moveTo(x - wide * 0.39, ly);
      ctx.lineTo(x - wide * gap, ly);
      ctx.moveTo(x + wide * gap, ly);
      ctx.lineTo(x + wide * mix(gap, 0.39, paper > 0.5 ? 1 : short), ly);
    }
    ctx.stroke();
  };
  for (let i = 0; i < ACROSS * DOWN; i++) {
    const kept = KEPT.indexOf(i);
    const x = ((i % ACROSS) + 0.5) * cw;
    const y = (Math.floor(i / ACROSS) + 0.5) * ch;
    const dealt = ease(u, (i / 60) * 0.3, (i / 60) * 0.3 + 0.04);
    if (!dealt) continue;
    ctx.globalAlpha = dealt;
    if (kept >= 0) continue;
    // Crossed out, then gone.
    const at = 0.38 + chance(i, 5) * 0.24;
    const gone = ease(u, at + 0.05, at + 0.13);
    if (gone === 1) continue;
    ctx.globalAlpha = dealt * (1 - gone);
    leaf(x, y + gone * ch * 0.35, small, i, 0);
    const cut = span(u, at, at + 0.035);
    if (cut) {
      ctx.strokeStyle = RED;
      ctx.lineWidth = Math.max(1.5, small * 0.06);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - small * 0.5, y + gone * ch * 0.35 + small * 0.55);
      ctx.lineTo(x + small * mix(-0.5, 0.5, cut), y + gone * ch * 0.35 + small * mix(0.55, -0.55, cut));
      ctx.stroke();
    }
  }
  KEPT.forEach((i, k) => {
    const dealt = ease(u, (i / 60) * 0.3, (i / 60) * 0.3 + 0.04);
    if (!dealt) return;
    ctx.globalAlpha = dealt;
    const go = soft(span(u, 0.68 + k * 0.012, 0.9 + k * 0.012));
    const row = Math.floor(k / columns);
    const inRow = Math.min(columns, KEPT.length - row * columns);
    const tx = w / 2 + ((k % columns) - (inRow - 1) / 2) * bw;
    leaf(mix(((i % ACROSS) + 0.5) * cw, tx, go), mix((Math.floor(i / ACROSS) + 0.5) * ch, (row + 0.5) * bh, go), mix(small, big, go), i, go);
  });
  ctx.globalAlpha = 1;
}

/** One side of a T-shirt, in a box 200 wide and high. The other side is the same, the other way round. */
const SIDE = [[76, 32], [70, 30], [40, 42], [10, 78], [34, 98], [52, 82], [52, 178], [76, 178]] as const;
/** Front and inside. */
const CLOTH = [
  [BLUE, "#142a8e"],
  ["#f1f1ee", "#dcdcd8"],
  [RED, "#a81822"],
  ["#4a4d59", "#3a3c46"],
] as const;
/** How long each one takes. He gets quicker. */
const TIMES = [1, 0.7, 0.56, 0.5, 0.5, 0.5];
const ALL = TIMES.reduce((a, b) => a + b, 0) + 0.24;

/** Figure 4: folding T-shirts onto a pile, with the next one always waiting. */
function fold(canvas: HTMLCanvasElement, u: number) {
  const page = sheet(canvas);
  if (!page) return;
  const { ctx, w, h } = page;
  const s = Math.min((w * 0.66) / 200, (h * 0.98) / 170);
  const [left, top] = [w * 0.34 - 100 * s, h * 0.5 - 104 * s];
  const thick = 17 * s;
  const wide = 74 * s;
  const pile = { x: w * 0.83, y: h * 0.5 + 74 * s };
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1.5, s * 0.75);
  ctx.strokeStyle = INK;
  const stacked = (i: number) => {
    ctx.fillStyle = CLOTH[i % CLOTH.length][0];
    ctx.beginPath();
    ctx.roundRect(pile.x - wide / 2, pile.y - (i + 1) * thick, wide, thick, [thick * 0.4, thick * 0.4, thick * 0.4, thick * 0.4]);
    ctx.fill();
    ctx.stroke();
  };
  let now = u * ALL;
  let i = 0;
  while (i < TIMES.length && now >= TIMES[i]) now -= TIMES[i++];
  for (let k = 0; k < i; k++) stacked(k);
  const v = i < TIMES.length ? now / TIMES[i] : Math.min(0.13, now * 0.6);
  const [cloth, inside] = CLOTH[i % CLOTH.length];

  const laid = ease(v, 0, 0.13);
  const over = [soft(span(v, 0.15, 0.36)), soft(span(v, 0.34, 0.54))];
  const up = soft(span(v, 0.52, 0.72));
  const away = soft(span(v, 0.74, 1));
  ctx.save();
  ctx.globalAlpha = laid;
  if (away) {
    // Carried over to the pile, turning edge on as it goes.
    const [cx, cy] = [left + 100 * s, top + 68.5 * s];
    const to = pile.y - (i + 0.5) * thick;
    const hop = Math.sin(away * Math.PI) * h * 0.09;
    ctx.translate(mix(cx, pile.x, away), mix(cy, to, away) - hop);
    ctx.scale(mix(1, 74 / 48, away), mix(1, 17 / 73, away));
    ctx.translate(-cx, -cy);
  }
  ctx.translate(left, top - (1 - laid) * h * 0.08);
  ctx.scale(s, s);
  ctx.lineWidth = Math.max(1.5, s * 0.75) / s;

  const shirt = () => {
    ctx.fillStyle = cloth;
    if (!over[0]) {
      ctx.beginPath();
      ctx.moveTo(76, 32);
      ctx.quadraticCurveTo(100, 54, 124, 32);
      [...SIDE.slice(1, 7)].forEach(([x, y]) => ctx.lineTo(200 - x, y));
      [...SIDE.slice(1, 7)].reverse().forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(76, 32);
    ctx.quadraticCurveTo(100, 54, 124, 32);
    ctx.lineTo(124, 178);
    ctx.lineTo(76, 178);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    over.forEach((o, side) => {
      // Goes over about the fold, and the sleeve tucks in so it ends level with the other edge.
      const k = mix(1, -0.72, o);
      ctx.fillStyle = k < 0 ? inside : cloth;
      ctx.beginPath();
      SIDE.forEach(([x, y], n) => {
        const fx = 76 + (x - 76) * k;
        ctx[n ? "lineTo" : "moveTo"](side ? 200 - fx : fx, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (o === 0) {
        // No seam until there is a fold.
        ctx.save();
        ctx.strokeStyle = cloth;
        ctx.lineWidth *= 1.6;
        ctx.beginPath();
        const x = side ? 124 : 76;
        ctx.moveTo(x, 36);
        ctx.lineTo(x, 176.6);
        ctx.stroke();
        ctx.restore();
      }
    });
  };
  if (!up) shirt();
  else {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-50, -50, 300, 155);
    ctx.clip();
    shirt();
    ctx.restore();
    const k = mix(1, -1, up);
    if (k > 0) {
      ctx.save();
      ctx.translate(0, 105);
      ctx.scale(1, k);
      ctx.translate(0, -105);
      ctx.beginPath();
      ctx.rect(-50, 105, 300, 200);
      ctx.clip();
      shirt();
      ctx.restore();
    } else {
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.rect(76, 105 + 73 * k, 48, -73 * k);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}
