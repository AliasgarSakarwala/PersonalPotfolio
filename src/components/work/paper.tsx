import { chance, clamp01, ease, mix, sheet, smooth, span, type View } from "../story/stage";
import { ABSTRACT, GLIDE, OPENING, PAPER, reading, STUDIES } from "./plan";

/** How far apart the parts of the paper are, in screens. It is one long sheet, read from the top. */
const PART = 1.08;
/** Marks out of five the same answer gets, one run after another. Made up, and labelled as such. */
const RUNS = [3, 4.5, 4, 3.5, 2.5, 3, 4, 2, 3.5, 2.5, 4.5, 3];
const PASS = 3;
const FUTURES = 64;
const STEPS = 56;

export const soft = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
const [grading, retiring] = PAPER;

/** One life's savings, from today to retirement. The same every time it is drawn. */
const futures = Array.from({ length: FUTURES }, (_, i) => {
  let v = 0.2;
  const lean = (chance(i, 1) - 0.5) * 0.012;
  return Array.from({ length: STEPS + 1 }, (_, k) => {
    if (k) v *= 1 + 0.0225 + lean + (chance(i, k, 3) + chance(i, k, 4) - 1) * 0.105;
    return v;
  });
});
const ENOUGH = 0.62;
const MOST = Math.max(...futures.flat()) * 1.03;

/** Splits a sentence into plain words and the part that gets highlighted, with when the pen reaches it. */
function parts(text: string, from: number) {
  let words = 0;
  return text.split("*").map((s, i) => {
    const at = from + 0.35 + reading(words);
    const long = s.trim().split(/\s+/).length;
    words += long;
    return { text: s, mark: i % 2 === 1, at, for: Math.max(0.5, reading(long) * 0.8) };
  });
}

export function Words({ text, from }: { text: string; from: number }) {
  return parts(text, from).map((p, i) =>
    p.mark ? (
      <mark key={i} data-at={p.at} data-for={p.for}>
        {p.text}
      </mark>
    ) : (
      p.text
    ),
  );
}

/** The whole paper. Research is set like one that is still being reviewed, line numbers and all. */
export function Paper() {
  return (
    <div className="film" data-is="film" data-place="research">
      <div className="paper" data-is="paper">
        <ol className="lines" aria-hidden="true">
          {Array.from({ length: 66 }, (_, i) => (
            <li key={i}>{i + 1}</li>
          ))}
        </ol>
        <header className="part front">
          <h2 data-is="title">Research</h2>
          <p className="by" data-is="by">
            Aliasgar Sakarwala
          </p>
          <p className="abstract" data-is="abstract">
            <b>Abstract.</b> <Words text={ABSTRACT} from={OPENING} />
          </p>
        </header>
        {PAPER.map((p, i) => (
          <article key={p.title} className="part study" data-is="study" style={{ top: `${(i + 1) * PART * 100}dvh` }}>
            <div className="column" data-is="column">
              <div>
                <h3>
                  <span aria-hidden="true">{i + 1}</span>
                  {p.title}
                </h3>
                {p.said.map((s, k) => (
                  <p key={s} data-cue={p.cues[k]}>
                    <Words text={s} from={p.cues[k]} />
                  </p>
                ))}
              </div>
            </div>
            <figure data-is="figure">
              {i === 0 ? <Exam /> : <Futures />}
              <figcaption>
                <b>Figure {i + 1}.</b> {STUDIES[i].figure}
              </figcaption>
            </figure>
          </article>
        ))}
      </div>
      <div className="unlit" data-is="unlit" />
    </div>
  );
}

function Exam() {
  return (
    <div className="exam" aria-hidden="true">
      <div className="answer">
        <p className="asked">Question 3. What is a stack, and when would you use one?</p>
        <p className="wrote">
          A stack is a list where the last thing you put in is the first thing to come out, like a pile of plates. You push to add and pop to remove. The undo button uses one, because it takes back the last thing you did first.
        </p>
        <p className="score" data-is="score" />
        <p className="stamp" data-is="stamp" />
      </div>
      <svg className="tally" viewBox="0 0 520 150">
        <line x1="20" x2="500" y1="116" y2="116" />
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <line x1={20 + n * 96} x2={20 + n * 96} y1="116" y2="122" />
            <text x={20 + n * 96} y="141" textAnchor="middle">
              {n}
            </text>
          </g>
        ))}
        <line className="bar" x1={20 + (PASS - 0.25) * 96} x2={20 + (PASS - 0.25) * 96} y1="8" y2="116" />
        <text className="side" x={20 + (PASS - 0.25) * 96 - 10} y="20" textAnchor="end">
          Fail
        </text>
        <text className="side" x={20 + (PASS - 0.25) * 96 + 10} y="20" textAnchor="start">
          Pass
        </text>
        {RUNS.map((r, i) => (
          <circle key={i} data-is="dot" data-pass={r >= PASS || undefined} cx={20 + r * 96} cy={104 - RUNS.slice(0, i).filter((x) => x === r).length * 22} r="9" />
        ))}
      </svg>
    </div>
  );
}

function Futures() {
  return (
    <div className="futures" aria-hidden="true">
      <canvas data-is="chart" />
      <p className="rejected" data-is="rejected">
        Rejected
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">
          <path data-is="strike" pathLength={1} d="M-3 27 Q30 15 54 20 T104 11" />
        </svg>
      </p>
      <p className="again" data-is="again">
        draft 2
      </p>
    </div>
  );
}

/** Every line as it is read, and the pen or highlighter going over the parts that matter. */
export function readWords(el: HTMLElement) {
  const lines = [...el.querySelectorAll<HTMLElement>("[data-cue]")].map((e) => ({ e, at: Number(e.dataset.cue) }));
  const marks = [...el.querySelectorAll<HTMLElement>("mark")].map((e) => ({ e, at: Number(e.dataset.at), for: Number(e.dataset.for) }));
  return (t: number) => {
    for (const l of lines) l.e.style.opacity = ease(t, l.at - 0.1, l.at + 0.45).toFixed(3);
    for (const m of marks) m.e.style.setProperty("--drawn", `${(smooth(span(t, m.at, m.at + m.for)) * 100).toFixed(1)}%`);
  };
}

/** Columns of words that may not fit on a small screen, and move up as they are read. */
export function readColumns(el: HTMLElement) {
  const columns = [...el.querySelectorAll<HTMLElement>('[data-is="column"]')].map((c) => ({ box: c, inner: c.firstElementChild as HTMLElement, over: 0 }));
  return {
    measure: () => columns.forEach((c) => (c.over = Math.max(0, c.inner.offsetHeight - c.box.clientHeight))),
    paint: (t: number, cues: readonly (readonly number[])[]) =>
      columns.forEach((c, i) => {
        const [from, to] = [cues[i][Math.min(1, cues[i].length - 1)], cues[i][cues[i].length - 1] + 1];
        const moved = c.over * smooth(span(t, from, to));
        c.inner.style.transform = c.over ? `translate3d(0, ${(-moved).toFixed(1)}px, 0)` : "";
        c.box.style.setProperty("--cut", span(moved, 0, 24).toFixed(2));
      }),
  };
}

/** Finds everything once and gives back what draws the paper at any moment. */
export function readPaper(page: HTMLElement) {
  const el = page.querySelector<HTMLElement>('[data-is="film"]')!;
  if (!el) return null;
  const film = el;
  const one = <T extends Element = HTMLElement>(name: string) => el.querySelector<T>(`[data-is="${name}"]`)!;
  const all = <T extends Element = HTMLElement>(name: string) => [...el.querySelectorAll<T>(`[data-is="${name}"]`)];
  const paper = one("paper");
  const [title, by, abstract, unlit, score, stamp, rejected, again] = ["title", "by", "abstract", "unlit", "score", "stamp", "rejected", "again"].map((n) => one(n));
  const strike = one<SVGPathElement>("strike");
  const dots = all<SVGCircleElement>("dot");
  const chart = one<HTMLCanvasElement>("chart");
  const figures = all("figure");
  const columns = readColumns(el);
  const words = readWords(el);
  const cues = PAPER.map((p) => p.cues);
  const heads = [...el.querySelectorAll<HTMLElement>(".study h3")];
  let size = "";
  const show = (e: HTMLElement | SVGElement, u: number) => (e.style.opacity = u.toFixed(3));

  /** `up` is how far the whole paper has gone off the top, in screens. */
  return (t: number, view: View, up: number) => {
    const { w, h, still } = view;
    const seen = still || up < 1;
    if (!still) film.style.visibility = seen ? "inherit" : "hidden";
    if (!seen) return;
    const fresh = `${w} ${h} ${document.fonts.status}`;
    if (fresh !== size) {
      size = fresh;
      columns.measure();
    }
    if (!still) {
      let y = 0;
      PAPER.forEach((p, i) => (y = mix(y, (i + 1) * PART, soft(span(t, p.at - 0.2, p.at + GLIDE)))));
      film.style.transform = `translate3d(0, ${(-up * h).toFixed(1)}px, 0)`;
      paper.style.transform = `translate3d(0, ${(-y * h).toFixed(1)}px, 0)`;
      show(unlit, 1 - ease(t, 0.1, 1.2));
      columns.paint(t, cues);
    }
    show(title, ease(t, 0.5, 1.2));
    show(by, ease(t, 0.9, 1.5));
    show(abstract, ease(t, OPENING - 0.2, OPENING + 0.4));
    words(t);
    PAPER.forEach((p, i) => {
      show(heads[i], ease(t, p.at + GLIDE * 0.35, p.at + GLIDE * 0.75));
      show(figures[i], ease(t, p.at + GLIDE * 0.4, p.at + GLIDE * 0.9));
    });

    // Figure 1: the same answer, marked over and over.
    const from = grading.cues[1] - 0.2;
    const each = (grading.cues[3] - 0.6 - from) / RUNS.length;
    const run = Math.min(RUNS.length - 1, Math.floor((t - from) / each));
    if (run < 0) {
      show(score, 0);
      show(stamp, 0);
    } else {
      const u = t - from - run * each;
      const pass = RUNS[run] >= PASS;
      const last = run === RUNS.length - 1;
      const text = `${RUNS[run]}/5`;
      if (score.textContent !== text) score.textContent = text;
      score.style.clipPath = `inset(-20% ${((1 - ease(u, 0, 0.3)) * 110 - 10).toFixed(1)}% -20% -20%)`;
      const away = last ? 1 : 1 - ease(u, each - 0.18, each - 0.02);
      show(score, away);
      const word = pass ? "Pass" : "Fail";
      if (stamp.textContent !== word) stamp.textContent = word;
      stamp.toggleAttribute("data-fail", !pass);
      const hit = span(u, 0.38, 0.5);
      show(stamp, hit > 0 ? away : 0);
      stamp.style.transform = `rotate(${pass ? -7 : 5}deg) scale(${mix(1.35, 1, hit * hit).toFixed(3)})`;
    }
    dots.forEach((d, i) => {
      const u = span(t, from + i * each + 0.45, from + i * each + 0.75);
      show(d, u > 0 ? 1 : 0);
      d.style.transform = `translateY(${(-(1 - u * u) * 34).toFixed(1)}px)`;
    });

    // Figure 2: every line is one way it could go.
    const drawn = still ? 1 : span(t, retiring.cues[1] + 0.8, retiring.cues[2] - 0.2);
    const told = still ? 1 : ease(t, retiring.cues[2] - 0.1, retiring.cues[2] + 0.7);
    if (still || (t > retiring.at - 0.5 && t < retiring.end + 6)) plot(chart, drawn, told);
    const no = retiring.cues[3] + reading(8);
    const thump = span(t, no, no + 0.13);
    show(rejected, thump > 0 ? 1 : 0);
    rejected.style.transform = `translate(-50%, -50%) rotate(-9deg) scale(${mix(1.5, 1, thump * thump).toFixed(3)})`;
    const redo = retiring.cues[3] + reading(24);
    strike.style.strokeDashoffset = String(1 - span(t, redo, redo + 0.45));
    again.style.clipPath = `inset(-30% ${((1 - span(t, redo + 0.6, redo + 1.7)) * 110 - 10).toFixed(1)}% -30% -10%)`;
  };
}

function plot(canvas: HTMLCanvasElement, drawn: number, told: number) {
  const page = sheet(canvas);
  if (!page) return;
  const { ctx, w, h } = page;
  const type = Math.max(13, Math.min(w, h * 1.3) * 0.031);
  const box = { l: type * 0.6, r: w - type * 0.8, t: type * 0.8, b: h - type * 2.1 };
  const x = (k: number) => mix(box.l, box.r, k / STEPS);
  const y = (v: number) => mix(box.b, box.t, (v / MOST) ** 0.8);
  ctx.font = `500 ${type}px ${getComputedStyle(canvas).fontFamily}`;
  ctx.fillStyle = ctx.strokeStyle = "#16171c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(box.l, box.t);
  ctx.lineTo(box.l, box.b);
  ctx.lineTo(box.r, box.b);
  ctx.stroke();
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText("Today", box.l, box.b + type * 0.5);
  ctx.textAlign = "right";
  ctx.fillText("Retirement", box.r, box.b + type * 0.5);

  const at = drawn * STEPS;
  const whole = Math.floor(at);
  futures.forEach((f) => {
    const good = f[STEPS] >= ENOUGH;
    ctx.beginPath();
    ctx.moveTo(x(0), y(f[0]));
    for (let k = 1; k <= whole; k++) ctx.lineTo(x(k), y(f[k]));
    if (whole < STEPS) ctx.lineTo(x(at), y(mix(f[whole], f[whole + 1], at - whole)));
    // One colour until the end, when it is known which of them made it.
    const ink = [58, 62, 78];
    const to = good ? [26, 53, 176] : [207, 31, 43];
    ctx.strokeStyle = `rgba(${ink.map((c, i) => Math.round(mix(c, to[i], told))).join()}, ${mix(0.34, good ? 0.5 : 0.42, told).toFixed(2)})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (told > 0) {
      ctx.fillStyle = `rgba(${to.join()}, ${(told * 0.9).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x(STEPS), y(f[STEPS]), 3.4 * clamp01(told), 0, 7);
      ctx.fill();
    }
  });
  ctx.strokeStyle = ctx.fillStyle = "#16171c";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(box.l, y(ENOUGH));
  ctx.lineTo(box.r, y(ENOUGH));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText("Enough to retire", box.l + type * 0.7, y(ENOUGH) - type * 0.35);
}
