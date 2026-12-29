import { SIZE } from "./screens";

/** A short film of the real thing: `/projects/<name>.mp4`, the same as `.webm`, and its first picture as `.webp`. */
export const filmFiles = (name: string) => ({ mp4: `/projects/${name}.mp4`, webm: `/projects/${name}.webm`, poster: `/projects/${name}.webp` });
/** As sharp as the film is. */
export const SHARP = { w: 1280, h: 800 };
/** Someone still looking this long after a film has ended gets it again. */
const AGAIN = 10000;
/** A film that has not moved for this long is not coming, so nothing waits for it any more. */
const STUCK = 8000;

/** The film being watched for the first time since the view got to it. */
let watching: HTMLVideoElement | null = null;
let moved = 0;
export const filmRunning = () => !!watching && performance.now() - moved < STUCK;
export function follow(el: HTMLVideoElement) {
  const over = () => {
    if (watching === el) watching = null;
  };
  el.addEventListener("timeupdate", () => watching === el && (moved = performance.now()));
  el.addEventListener("ended", over);
  el.addEventListener("pause", over);
}
export function watch(el: HTMLVideoElement) {
  watching = el;
  moved = performance.now();
  // Some phones refuse to play anything while saving power. Then the first picture stays.
  return el.play().catch(() => {
    if (watching === el) watching = null;
  });
}


/**
 * Plays a film onto a canvas, which is how it gets onto a screen in the arena. It runs on its own time, not on the
 * scroll, because films do not scrub well. Nothing is downloaded before `load`.
 */
export function onCanvas(canvas: HTMLCanvasElement, name: string, painted: () => void) {
  const files = filmFiles(name);
  const ctx = canvas.getContext("2d")!;
  const el = document.createElement("video");
  el.muted = true;
  follow(el);
  el.playsInline = true;
  el.preload = "none";
  for (const [src, type] of [[files.mp4, "video/mp4"], [files.webm, "video/webm"]]) el.append(Object.assign(document.createElement("source"), { src, type }));
  let last = -1;
  let started = false;
  let ended = 0;
  el.addEventListener("ended", () => (ended = performance.now()));
  const put = (picture: CanvasImageSource) => {
    // The drawings leave the canvas scaled.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    painted();
  };
  const poster = new Image();
  poster.onload = () => {
    if (last >= 0) return;
    put(poster);
  };
  poster.src = files.poster;
  return {
    load() {
      if (el.preload === "auto") return;
      el.preload = "auto";
      el.load();
    },
    play(on: boolean, again = false) {
      if (again) {
        ended = 0;
        if (el.readyState) el.currentTime = 0;
      }
      if (on && ended && performance.now() - ended > AGAIN) {
        ended = 0;
        el.play().catch(() => {});
      }
      if (on === started) return;
      started = on;
      if (!on) el.pause();
      else if (!ended) watch(el);
    },
    paint() {
      if (el.readyState < 2 || el.currentTime === last) return;
      last = el.currentTime;
      put(el);
    },
    /** Told now and then while it plays, even when nothing is being drawn. */
    tell(check: () => void) {
      el.addEventListener("timeupdate", check);
    },
    drop() {
      poster.onload = null;
      el.pause();
      el.replaceChildren();
      el.load();
    },
  };
}
export const canvasFor = (film?: unknown) => Object.assign(document.createElement("canvas"), film ? { width: SHARP.w, height: SHARP.h } : { width: SIZE.w, height: SIZE.h });
