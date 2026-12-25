import * as THREE from "three";

/** The framing during the countdown. Tall screens get a wider lens so both jumpers fit. */
export function countdownCamera(aspect: number) {
  const z = 7.1;
  const halfWidth = aspect < 1.05 ? 1.62 : 2.6;
  const byWidth = THREE.MathUtils.radToDeg(2 * Math.atan(halfWidth / z / aspect));
  const fov = Math.min(62, Math.max(36, byWidth));
  return { position: new THREE.Vector3(0, 1.05, z), fov, lookY: aspect < 1.05 ? 1.62 : 1.42 };
}
