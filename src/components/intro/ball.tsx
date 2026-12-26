"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { ballTrack, MARKS, onLens, spinAt } from "./play";
import { BALL_R, RELEASE, TAP, ballAt, type Clock } from "./timeline";

const { smoothstep, degToRad } = THREE.MathUtils;
const from = new THREE.Vector3();
const back = new THREE.Quaternion();
/** How near the middle of the ball comes to the shooter's eyes, in metres. Its skin stops 3 cm short of them. */
const NEAR = 0.152;

/** Works out where the ball is, before anyone reaches for it. */
export function BallPath({ clock }: { clock: Clock }) {
  useFrame(({ camera }) => {
    if (clock.game < 0) {
      ballAt(clock.play, clock.ball);
      return;
    }
    ballTrack(clock.game, clock.ball);
    if (clock.close <= 0) return;
    // His hands carry it up to his eyes. The same path is baked into `bring_b2` (see `bring` in play.py).
    from.copy(clock.ball).sub(camera.position).applyQuaternion(back.copy(camera.quaternion).invert());
    const far = from.length();
    from.divideScalar(far);
    from.lerp(FRONT, smoothstep(clock.close, 0.12, 0.62)).normalize();
    from.multiplyScalar(far * (NEAR / far) ** smoothstep(clock.close, 0.12, 0.84));
    clock.ball.copy(from).applyQuaternion(camera.quaternion).add(camera.position);
  }, -1);
  return null;
}
const FRONT = new THREE.Vector3(0, 0, -1);

export function Ball({ clock }: { clock: Clock }) {
  const ref = useRef<THREE.Mesh>(null);
  const [map, normalMap] = useTexture(["/intro/ball_c.webp", "/intro/ball_n.webp"], (t) => {
    for (const x of t) x.anisotropy = 8;
    t[0].colorSpace = THREE.SRGBColorSpace;
  });

  useFrame(({ camera }) => {
    const ball = ref.current;
    if (!ball) return;
    ball.position.copy(clock.ball);
    if (clock.game >= 0) {
      // Seen from underneath the arena's lights do not reach it, so the floor lends it a little.
      (ball.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 * (1 - smoothstep(Math.abs(clock.game - MARKS.lens), 0.3, 0.8));
      ball.rotation.set(0.75 - spinAt(clock.game), 0.5, 0.25);
      // Very wide screens need a touch more to be covered corner to corner. By then only leather is in view.
      const lens = camera as THREE.PerspectiveCamera;
      const corner = Math.sin(Math.atan(Math.tan(degToRad(lens.fov / 2)) * Math.hypot(1, lens.aspect)));
      ball.scale.setScalar(1 + (Math.max(1, (corner * NEAR * 1.05) / BALL_R) - 1) * Math.max(smoothstep(clock.close, 0.6, 0.84), onLens(clock.game)));
      return;
    }
    const air = Math.max(0, Math.min(clock.play, TAP) - RELEASE);
    const hit = Math.max(0, clock.play - TAP);
    ball.rotation.set(0.35 + air * 2.6 + hit * 9, 0.5, 0.25 + hit * 5);
  });

  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[BALL_R, 64, 48]} />
      <meshStandardMaterial map={map} normalMap={normalMap} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0} roughness={0.62} envMapIntensity={0.7} />
    </mesh>
  );
}
