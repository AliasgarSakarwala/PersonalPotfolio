import { chance, clamp01, ease, mix, out, smooth, span } from "../story/stage";

/** Every drawing is made at this size and shown on a surface somewhere in the arena. */
export const SIZE = { w: 1024, h: 640 };

const DEEP = "#2f0f36";
const PEACH = "#ffc79f";
const PALE = "#fff6ea";
const CORAL = "#d93f5f";
const BLUSH = "#ffe2cd";

type Ctx = CanvasRenderingContext2D;
/** `s` is seconds since the view arrived, and `d` how long it stays. */
type Draw = (ctx: Ctx, s: number, d: number) => void;

let family = "";
const type = (ctx: Ctx, size: number, weight = 600) => {
  family ||= getComputedStyle(document.body).fontFamily;
  ctx.font = `${weight} ${size}px ${family}`;
};
const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const say = (ctx: Ctx, text: string, x: number, y: number, fill: string, align: CanvasTextAlign = "left") => {
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
};
/** Something that comes in from just below. */
const rise = (ctx: Ctx, u: number, draw: () => void) => {
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(u * 1.6);
  ctx.translate(0, (1 - out(clamp01(u))) * 34);
  draw();
  ctx.restore();
};

/** A question, the events it finds, and nothing in the calendar until someone says so. */
const agent: Draw = (ctx, s) => {
  ctx.fillStyle = BLUSH;
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);
  const ask = "Something outdoors in Brooklyn this Saturday?";
  const typed = ask.slice(0, Math.floor(span(s, 0.2, 2) * ask.length));
  box(ctx, 264, 40, 720, 84, 42, DEEP);
  type(ctx, 31);
  say(ctx, typed, 300, 83, "#fff");
  const events = [
    { name: "Park clean-up", when: "Sat 10:00", note: "Sunny, 18 min by train" },
    { name: "Community garden day", when: "Sat 13:00", note: "Sunny, 24 min by train" },
    { name: "Waterfront walk", when: "Sat 16:00", note: "Cloudy, 31 min by train" },
  ];
  const chosen = ease(s, 5.2, 5.6);
  events.forEach((e, i) =>
    rise(ctx, span(s, 2.4 + i * 0.35, 3.1 + i * 0.35), () => {
      const y = 160 + i * 124;
      box(ctx, 40, y, 600, 108, 18, i === 1 && chosen ? "#fff" : PALE);
      if (i === 1 && chosen) {
        ctx.strokeStyle = CORAL;
        ctx.lineWidth = 6 * chosen;
        ctx.stroke();
      }
      type(ctx, 32, 700);
      say(ctx, e.name, 68, y + 38, DEEP);
      type(ctx, 24, 500);
      say(ctx, e.note, 68, y + 76, "#7a4a63");
      type(ctx, 26, 700);
      say(ctx, e.when, 612, y + 38, CORAL, "right");
    }),
  );
  rise(ctx, span(s, 5.6, 6.3), () => {
    box(ctx, 684, 160, 300, 356, 18, DEEP);
    type(ctx, 27, 700);
    say(ctx, "Add this one?", 834, 200, "#fff", "center");
    for (let i = 0; i < 28; i++) {
      const [x, y] = [716 + (i % 7) * 35, 238 + Math.floor(i / 7) * 38];
      box(ctx, x, y, 27, 27, 6, i === 19 ? CORAL : "#54285c");
    }
    const pressed = span(s, 8.4, 8.6);
    box(ctx, 714, 424, 240, 64, 32, pressed ? CORAL : PEACH);
    type(ctx, 28, 700);
    say(ctx, pressed ? "Added" : "Confirm", 834, 457, pressed ? "#fff" : DEEP, "center");
  });
  rise(ctx, span(s, 4, 4.7), () => {
    type(ctx, 26, 500);
    say(ctx, "Here are three. Want one of them?", 48, 570, DEEP);
  });
};

/** Dark until the highlighter has been over it. */
const mixed = (s: number, k: number) => (s > 3.4 + k * 0.5 ? "#fff" : DEEP);

/** What someone says, and what the robo-advisor hears. */
const talk: Draw = (ctx, s, d) => {
  ctx.fillStyle = PEACH;
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);
  const lines = [
    [{ t: "I’m " }, { t: "34", k: 0 }, { t: " and I can put away" }],
    [{ t: "about " }, { t: "600 a month", k: 1 }, { t: ". I’d love" }],
    [{ t: "to stop working at " }, { t: "60", k: 2 }, { t: "." }],
  ];
  const fields = ["Age", "Saves", "Retires at"];
  const values = ["34", "600 a month", "60"];
  type(ctx, 44, 600);
  let n = 0;
  const shown = span(s, 0.2, 3) * 82;
  const from: [number, number][] = [];
  lines.forEach((line, row) => {
    let x = 48;
    const y = 84 + row * 64;
    for (const part of line) {
      const text = part.t.slice(0, Math.max(0, Math.floor(shown - n)));
      n += part.t.length;
      type(ctx, 44, 600);
      const w = ctx.measureText(part.t).width;
      const k = (part as { k?: number }).k;
      if (k !== undefined) {
        from[k] = [x, y];
        const u = smooth(span(s, 3.2 + k * 0.5, 3.6 + k * 0.5));
        if (u) box(ctx, x - 5, y - 30, (w + 10) * u, 58, 10, CORAL);
      }
      say(ctx, text, x, y, k === undefined ? DEEP : mixed(s, k));
      x += w;
    }
  });
  fields.forEach((f, k) => {
    const x = 48 + k * 318;
    rise(ctx, span(s, 3 + k * 0.12, 3.6 + k * 0.12), () => {
      box(ctx, x, 276, 294, 104, 16, DEEP);
      type(ctx, 22, 500);
      say(ctx, f, x + 22, 304, PEACH);
    });
    const go = smooth(span(s, 3.6 + k * 0.5, 4.5 + k * 0.5));
    if (go) {
      type(ctx, mix(44, 34, go), 700);
      say(ctx, values[k], mix(from[k][0], x + 22, go), mix(from[k][1], 348, go) - Math.sin(go * Math.PI) * 26, PALE);
    }
  });
  // Then the futures it was asked about.
  const grow = span(s, 6, Math.min(d - 1, 10.5));
  if (grow > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 396, 928 * grow, 230);
    ctx.clip();
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      let y = 0;
      for (let k = 0; k <= 60; k++) {
        y += 0.8 + (i / 26) * 2.9 + (chance(i, k) - 0.5) * 9;
        ctx[k ? "lineTo" : "moveTo"](48 + (k / 60) * 928, 606 - Math.max(0, y));
      }
      ctx.strokeStyle = i > 8 ? DEEP : "#d93f5f";
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }
};

/** Votes landing, from everywhere at once. */
const polls: Draw = (ctx, s, d) => {
  ctx.fillStyle = CORAL;
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);
  type(ctx, 52, 750);
  say(ctx, "Best seat in the house?", 56, 88, "#fff");
  const picks = ["Courtside", "Front row", "Nosebleeds", "The bench"];
  const totals = [46, 71, 19, 38];
  const all = totals.reduce((a, b) => a + b, 0);
  const order = picks.flatMap((_, k) => Array.from({ length: totals[k] }, (_, i) => ({ k, at: 0.6 + chance(k, i) ** 0.8 * (d - 3.4) })));
  const now = picks.map((_, k) => order.filter((v) => v.k === k && v.at + 0.55 < s).length);
  const most = Math.max(...totals);
  picks.forEach((p, k) => {
    const y = 160 + k * 112;
    box(ctx, 56, y, 912, 88, 16, "#b32a4a");
    if (now[k]) box(ctx, 56, y, Math.max(40, (912 * now[k]) / most), 88, 16, now[k] === Math.max(...now) ? "#fff" : BLUSH);
    // White on the pink, dark where the bar has got to.
    type(ctx, 34, 700);
    for (const over of [false, true]) {
      ctx.save();
      if (over) {
        ctx.beginPath();
        ctx.rect(56, y, now[k] ? Math.max(40, (912 * now[k]) / most) : 0, 88);
        ctx.clip();
      }
      say(ctx, p, 84, y + 46, over ? "#4d0f2c" : "#fff");
      say(ctx, String(now[k]), 940, y + 46, over ? "#4d0f2c" : "#fff", "right");
      ctx.restore();
    }
  });
  for (const v of order) {
    const u = span(s, v.at, v.at + 0.55);
    if (u <= 0 || u >= 1) continue;
    const e = u * u;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(mix(SIZE.w + 30, 56 + (912 * now[v.k]) / most, e), mix(chance(v.k, v.at) * 640, 204 + v.k * 112, e), 8, 0, 7);
    ctx.fill();
  }
  type(ctx, 26, 600);
  say(ctx, `${now.reduce((a, b) => a + b, 0)} of ${all} votes in`, 968, 88, "#fff", "right");
};

/** Four groups of papers on a floor that only looks 3D. */
const lab: Draw = (ctx, s) => {
  ctx.fillStyle = PALE;
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);
  const N = 8;
  const at = (a: number, b: number, up = 0): [number, number] => [512 + (a - b) * 52, 142 + (a + b) * 27 - up];
  const open = out(span(s, 0.1, 1.4));
  const poly = (p: [number, number][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    p.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
    ctx.fill();
  };
  ctx.save();
  ctx.translate(512, 360);
  ctx.scale(open, open);
  ctx.translate(-512, -360);
  const drop = 30;
  const [l, b, r] = [at(0, N), at(N, N), at(N, 0)];
  poly([l, b, [b[0], b[1] + drop], [l[0], l[1] + drop]], "#b32a4a");
  poly([b, r, [r[0], r[1] + drop], [b[0], b[1] + drop]], "#7f1d3f");
  poly([at(0, 0), r, b, l], "#f08a6e");
  ctx.strokeStyle = "rgb(255 255 255 / 0.6)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= N; i++)
    for (const [p, q] of [[at(i, 0), at(i, N)], [at(0, i), at(N, i)]]) {
      ctx.beginPath();
      ctx.moveTo(...p);
      ctx.lineTo(...q);
      ctx.stroke();
    }
  ctx.restore();
  const groups = [
    { a: 1.9, b: 2, fill: CORAL, n: 13 },
    { a: 5.9, b: 1.9, fill: DEEP, n: 10 },
    { a: 2, b: 6, fill: "#ffd76a", n: 11 },
    { a: 6, b: 5.9, fill: "#fff", n: 15 },
  ];
  const dots = groups.flatMap((g, k) => Array.from({ length: g.n }, (_, i) => {
    const [turn, far] = [chance(k, i) * 6.28, Math.sqrt(chance(k, i, 2)) * 1.35];
    // One group after another lifts, the way they do under a pointer.
    const lift = Math.sin(clamp01((s - 3.6 - k * 1.5) / 1.4) * Math.PI) * 38;
    return { a: g.a + Math.cos(turn) * far, b: g.b + Math.sin(turn) * far, fill: g.fill, lift, at: 1 + k * 0.45 + i * 0.05 };
  }));
  dots.sort((p, q) => p.a + p.b - q.a - q.b);
  for (const p of dots) {
    const u = span(s, p.at, p.at + 0.55);
    if (!u) continue;
    const [x, y] = at(p.a, p.b);
    const high = 17 + p.lift + (1 - u * u) * 220;
    ctx.fillStyle = "rgb(47 15 54 / 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y, 17, 8, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = p.fill;
    ctx.beginPath();
    ctx.arc(x, y - high, 18, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgb(255 255 255 / 0.5)";
    ctx.beginPath();
    ctx.arc(x - 6, y - high - 6, 5, 0, 7);
    ctx.fill();
  }
};

/** The site, inside the site, inside the site. */
const inside: Draw = (ctx, s) => {
  const each = 0.36;
  const page = () => {
    ctx.fillStyle = "#06070b";
    ctx.fillRect(0, 0, SIZE.w, SIZE.h);
    ctx.fillStyle = "#c98f58";
    ctx.beginPath();
    ctx.moveTo(150, 330);
    ctx.lineTo(874, 330);
    ctx.lineTo(1024, 600);
    ctx.lineTo(1024, 640);
    ctx.lineTo(0, 640);
    ctx.lineTo(0, 600);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(512, 560, 190, 52, 0, 0, 7);
    ctx.stroke();
    type(ctx, 62, 800);
    say(ctx, "Aliasgar Sakarwala", 512, 92, "#ffd9a0", "center");
  };
  // It never ends: every time the next one fills the frame, it starts over.
  const u = (s * 0.24) % 1;
  ctx.save();
  const zoom = (1 / each) ** u;
  const [fx, fy] = [512, 320 + 20 / (1 - each)];
  ctx.translate(fx, fy);
  ctx.scale(zoom, zoom);
  ctx.translate(-fx, -fy);
  for (let k = 0; k < 6; k++) {
    page();
    ctx.translate(512, 340);
    ctx.scale(each, each);
    ctx.translate(-512, -320);
    ctx.fillStyle = CORAL;
    ctx.fillRect(-22, -22, SIZE.w + 44, SIZE.h + 44);
  }
  ctx.restore();
};

export const SCREENS: readonly Draw[] = [agent, talk, polls, lab, inside];

export function drawScreen(canvas: HTMLCanvasElement, i: number, s: number, d: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(canvas.width / SIZE.w, 0, 0, canvas.height / SIZE.h, 0, 0);
  ctx.globalAlpha = 1;
  SCREENS[i](ctx, Math.max(0, s), d);
}
