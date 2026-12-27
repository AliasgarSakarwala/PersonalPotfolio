import * as THREE from "three";
import { FLY, PHOTO, SIT, STOPS, TOTAL } from "./plan";

const { clamp, smootherstep, smoothstep, degToRad } = THREE.MathUtils;

/** The shape every project is drawn in. */
export const SHAPE = 1.6;
export const FOV = 40;

export type Surface = { at: THREE.Vector3; /** The way it faces. */ out: THREE.Vector3; /** Which way is up on it. */ up: THREE.Vector3; wide: number };
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

/** Where each project lives in the arena, in the order they are visited. */
export const SURFACES: readonly Surface[] = [
  // The big screen over centre court.
  { at: v(0.02, 6.1, 0), out: v(1, 0, 0), up: UP, wide: 5.6 },
  // A board along the sideline, in front of the crowd.
  { at: v(-3.6, 1.12, -9.4), out: v(0, 0, 1), up: UP, wide: 2.7 },
  // A sign held up behind the far basket.
  { at: v(-17.55, 2.55, -4.6), out: v(1, 0, 0.12).normalize(), up: UP, wide: 2.1 },
  // The scorer's table.
  { at: v(-3.2, 1.2, 9.1), out: v(0, 0, -1), up: UP, wide: 2.7 },
  // The floor itself.
  { at: v(-8, 0.03, 0), out: UP.clone(), up: v(-1, 0, 0), wide: 6.6 },
];
/** Smaller on tall screens, which would otherwise have to stand behind the basket, or above the big screen. */
export const wideOn = (i: number, aspect: number) => (aspect < 1.05 ? Math.min(SURFACES[i].wide, 3.3) : SURFACES[i].wide);
/** Where the bench is, facing the court. */
export const BENCH_AT = v(10, 0, 9.4);

type Frame = { pos: THREE.Vector3; quat: THREE.Quaternion };
const frame = (): Frame => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion() });
const basis = new THREE.Matrix4();

function looking(pos: THREE.Vector3, at: THREE.Vector3): Frame {
  return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(basis.lookAt(pos, at, UP)) };
}

/** Stands in front of a surface, to one side of it, so the words have the other. Under it on tall screens. */
function facing(s: Surface, aspect: number): Frame {
  const tall = aspect < 1.05;
  const th = Math.tan(degToRad(FOV / 2));
  const tw = th * aspect;
  const far = Math.max(s.wide / (2 * tw * (tall ? 0.88 : 0.49)), s.wide / SHAPE / (2 * th * (tall ? 0.4 : 0.66)));
  const right = new THREE.Vector3().crossVectors(s.up, s.out).normalize();
  const up = new THREE.Vector3().crossVectors(s.out, right);
  const pos = s.at
    .clone()
    .addScaledVector(s.out, far)
    .addScaledVector(right, -(tall ? 0 : 0.43) * tw * far)
    .addScaledVector(up, -(tall ? 0.42 : 0) * th * far);
  return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(right, up, s.out)) };
}

/** Everything the view stops at, with when it gets there and when it goes. `over` bends the way there. */
function route(aspect: number) {
  const tall = aspect < 1.05;
  // Through the kid's camera: 02 on the rim, seen from the front row.
  const photo = tall ? looking(v(17.4, 1.35, 4.4), v(12.5, 2.35, 0.1)) : looking(v(16.4, 1.35, 4.7), v(12.2, 2.5, 0.1));
  const bench = looking(v(BENCH_AT.x + (tall ? 0 : 1), 1.35, BENCH_AT.z - (tall ? 8.6 : 5.4)), v(BENCH_AT.x + (tall ? 0 : 0.55), tall ? 0.7 : 0.62, BENCH_AT.z));
  const over = [v(14.5, 4.4, 5.2), v(3.6, 3.1, -3.4), v(-9.5, 2.0, -5.6), v(-8.6, 2.4, 0.6), v(-6.4, 5.2, 1.8)];
  return [
    { ...photo, at: 0, leave: PHOTO.open, over: photo.pos },
    ...SURFACES.map((s, i) => ({ ...facing({ ...s, wide: wideOn(i, aspect) }, aspect), at: STOPS[i].at, leave: STOPS[i].leave, over: over[i] })),
    { ...bench, at: SIT.at, leave: SIT.leave, over: v(1.5, 6.2, 1.2) },
    { ...photo, at: SIT.leave + FLY, leave: TOTAL, over: v(13.6, 2.1, 5.4) },
  ];
}

let known = { aspect: 0, stops: [] as ReturnType<typeof route> };
const still = frame();
const ahead = new THREE.Vector3();

/** Where a stop is seen from at `t`: never quite still, always drifting in a little. */
function hold(s: (typeof known.stops)[number], t: number, out: Frame) {
  const u = smoothstep(clamp((t - s.at) / Math.max(1, s.leave - s.at), 0, 1), 0, 1);
  ahead.set(0, 0, -1).applyQuaternion(s.quat);
  out.pos.copy(s.pos).addScaledVector(ahead, u * 0.22);
  out.quat.copy(s.quat);
  return out;
}

/** One flight through an arena where nothing moves. Fills in the camera and gives back the lens. */
export function tourCamera(t: number, aspect: number, pos: THREE.Vector3, quat: THREE.Quaternion) {
  if (known.aspect !== aspect) known = { aspect, stops: route(aspect) };
  const { stops } = known;
  let i = 0;
  while (i < stops.length - 1 && t >= stops[i + 1].at) i++;
  const here = hold(stops[i], t, still);
  pos.copy(here.pos);
  quat.copy(here.quat);
  const next = stops[i + 1];
  if (next && t > stops[i].leave) {
    const u = smootherstep((t - stops[i].leave) / (next.at - stops[i].leave), 0, 1);
    // One smooth bend, so it never flies through anything.
    const [a, b, c] = [(1 - u) * (1 - u), 2 * u * (1 - u), u * u];
    pos.set(a * pos.x + b * next.over.x + c * next.pos.x, a * pos.y + b * next.over.y + c * next.pos.y, a * pos.z + b * next.over.z + c * next.pos.z);
    quat.slerp(next.quat, u);
  }
  return FOV;
}
