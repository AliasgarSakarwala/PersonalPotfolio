import * as THREE from "three";
import play from "./play.json";

/** Every beat of the opener, in one place. Times are seconds. */
export const COUNTDOWN = 10;
/** The ball leaves the referee's hand, then meets number 02's fingertips. Scene time. */
export const RELEASE = 0.55;
export const TAP = 1.35;
/** Where the play comes to rest, almost frozen. */
export const REST = TAP + 0.3;

export type Clock = {
  /** 0 to 10, drives the walk-up. */
  count: number;
  /** Scene seconds since the toss, or -1 before it. Runs slow around the tap. */
  play: number;
  /** Real seconds since the toss, or -1 before it. The name goes dark on this. */
  since: number;
  /** Real seconds since the tap, or -1 before it. Drives lights and camera. */
  lit: number;
  /** 0 to 1 blackout, used when someone starts before the players are set. */
  dip: number;
  running: boolean;
  /** Seconds into the possession after the tip, or -1 while the tip is still frozen. */
  game: number;
  /** 0 with the ball in the shooter's hands, 1 with it covering his eyes and everything dark. */
  close: number;
  /** Where the ball is right now, so hands can hold it. */
  ball: THREE.Vector3;
  /** Someone is already scrolling, so the tip should settle at once. */
  hurry: boolean;
  /** Seconds into the flight through the projects, where time stands still, or -1 anywhere else. */
  tour: number;
};

export const createClock = (): Clock => ({ count: 0, play: -1, since: -1, lit: -1, dip: 0, running: false, game: -1, close: 0, ball: new THREE.Vector3(), hurry: false, tour: -1 });

const { smoothstep, lerp } = THREE.MathUtils;

/** Time stands still in a freeze. Only scrolling moves it. */
const HOLD = 0;

/** Playback speed: real time, a slow rise, a hit at full speed, then a near freeze. */
export function playRate(play: number) {
  if (play < TAP) return lerp(1, 0.34, smoothstep(play, 0.62, 0.95));
  // Never so slow that it takes long to settle: the scroll picks the play up from exactly here.
  return play < REST ? Math.max(0.16, lerp(1, HOLD, smoothstep(play, TAP + 0.04, REST - 0.04))) : HOLD;
}

export const LETTERS = 17;

/** One letter's brightness. They cut out left to right, each with a stutter, the last just before the tap. */
export function letterPower(since: number, i: number) {
  const t = since - 0.12 - i * 0.112;
  if (since < 0 || t < 0) return 1;
  if (t < 0.05) return 0.15;
  if (t < 0.1) return 0.85;
  return Math.max(0, 0.35 * (1 - (t - 0.1) / 0.16));
}

/** The light the whole name throws on the players. */
export function signPower(since: number) {
  let sum = 0;
  for (let i = 0; i < LETTERS; i++) sum += letterPower(since, i);
  return sum / LETTERS;
}

/** The line the two jumpers stand on, turned so number 02 shows his back to the camera. */
const ANGLE = THREE.MathUtils.degToRad(40);
export const AXIS = new THREE.Vector3(Math.cos(ANGLE), 0, -Math.sin(ANGLE));
export const yawOf = (v: THREE.Vector3) => Math.atan2(v.x, v.z);

export type Track = {
  clip: string;
  on: "count" | "play";
  at: number;
  fade: number;
  loop?: boolean;
  rate?: number;
};

export type Role = {
  id: string;
  position: [number, number, number];
  yaw: number;
  tracks: Track[];
};

const walk = (clip: string, at: number, idle: string, rate = 1): Track[] => [
  { clip, on: "count", at, fade: 0, rate },
  { clip: idle, on: "count", at: at + 5.6, fade: 0.6, loop: true },
];

const spot = (id: string, x: number, z: number, face: [number, number], tracks: Track[]): Role => ({
  id,
  position: [x, 0, z],
  yaw: Math.atan2(face[0] - x, face[1] - z),
  tracks,
});

/** Sinking into a stance is one recorded-length move, then a loop that breathes. */
const SINK = 1.8;
const sink = (name: string, at: number): Track[] => [
  { clip: `down_${name}`, on: "count", at, fade: 0.3 },
  { clip: `stance_${name}`, on: "count", at: at + SINK, fade: 0.12, loop: true },
];

const crew = (id: string, clip: string, at: number, idle: string, letter: string, set: number): Track[] => [
  ...walk(clip, at, idle),
  ...sink(id, set),
  { clip: `burst${letter}`, on: "play", at: TAP + 0.02, fade: 0.2 },
];

const jumper = (at: number, letter: "A" | "B", set: number, jumpAt: number): Track[] => [
  ...walk("walkA", at, letter === "A" ? "idleA" : "idleB"),
  ...sink(`J${letter}`, set),
  { clip: `jump${letter}`, on: "play", at: jumpAt, fade: 0.22 },
];

const A_POS = AXIS.clone().multiplyScalar(-0.7);
const B_POS = AXIS.clone().multiplyScalar(0.88);
const REF = new THREE.Vector3(0.05, 0, -0.56);

const ALL: Role[] = [
  { id: "aliasgar", position: [A_POS.x, 0, A_POS.z], yaw: yawOf(AXIS), tracks: jumper(0.2, "A", 7.0, TAP - 1.067) },
  { id: "opp", position: [B_POS.x, 0, B_POS.z], yaw: yawOf(AXIS.clone().negate()), tracks: jumper(0.7, "B", 7.45, TAP - 1.25) },
  {
    id: "ref",
    position: [REF.x, 0, REF.z],
    yaw: 0,
    tracks: [
      { clip: "refHold", on: "count", at: -1, fade: 0, loop: true },
      { clip: "refToss", on: "play", at: 0, fade: 0.1 },
    ],
  },
  spot("b1", -2.45, -1.55, [0.4, 0], crew("b1", "walkC", 1.1, "idleB", "B", 7.0)),
  spot("w1", -3.35, 0.35, [0, -0.2], crew("w1", "walkB", 1.9, "idleA", "A", 7.5)),
  spot("b4", -1.35, -2.75, [0.2, 0], crew("b4", "walkD", 1.5, "idleA", "C", 6.7)),
  spot("b2", 3.5, 0.55, [0, -0.3], crew("b2", "walkD", 1.7, "idleB", "A", 7.3)),
  spot("w3", 2.6, -1.35, [-0.3, 0], crew("w3", "walkC", 0.9, "idleA", "C", 6.9)),
  spot("w2", 1.35, -2.9, [-0.1, 0], crew("w2", "walkB", 1.3, "idleB", "B", 7.2)),
  spot("b3", 4.6, -2.7, [0, 0], crew("b3", "walkC", 2.0, "idleB", "A", 7.6)),
  spot("w4", -4.7, -2.6, [0, 0], crew("w4", "walkD", 2.1, "idleA", "C", 7.7)),
];

/** A tall phone screen only ever shows the middle of the circle, so it loads fewer people. */
export const rolesFor = (small: boolean, everyone = false) => (small && !everyone ? ALL.filter((r) => Math.abs(r.position[0]) < 2.7) : ALL);

/** The ball's whole path, worked out from where the hands really are. */
export const BALL_R = 0.121;
/** Where the referee holds it: resting on her right palm, steadied by her left. */
const HELD = new THREE.Vector3(0, 1.12, 0.37).add(REF);
/** Just past number 02's fingertips at the top of his jump, measured from the animation. */
const HIT = new THREE.Vector3(-0.18, 2.95, 0.63).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(AXIS)).add(A_POS);
/** Off his fingers and back to a teammate. Matches the first frames of play.json. */
const TAPPED = play.tap;
const G = 9.81;

const { smootherstep } = THREE.MathUtils;
/** Must match the referee's hands in the refToss movement. */
const lift = (t: number) => HELD.y - 0.035 * smootherstep(t, 0, 0.3) + 0.805 * smootherstep(t, 0.26, 0.62);

export function ballAt(play: number, out: THREE.Vector3) {
  if (play < 0) return out.copy(HELD);
  if (play < RELEASE) return out.set(HELD.x, lift(play), HELD.z);
  const from = lift(RELEASE);
  if (play < TAP) {
    const t = play - RELEASE;
    const T = TAP - RELEASE;
    const v = (HIT.y - from + 0.5 * G * T * T) / T;
    return out.set(lerp(HELD.x, HIT.x, t / T), from + v * t - 0.5 * G * t * t, lerp(HELD.z, HIT.z, t / T));
  }
  const t = play - TAP;
  return out.set(HIT.x + TAPPED[0] * t, HIT.y + TAPPED[1] * t - 0.5 * G * t * t, HIT.z + TAPPED[2] * t);
}
