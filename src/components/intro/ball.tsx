"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { BALL_R, RELEASE, TAP, ballAt, type Clock } from "./timeline";

export function Ball({ clock }: { clock: Clock }) {
  const ref = useRef<THREE.Mesh>(null);
  const [map, normalMap] = useTexture(["/intro/ball_c.webp", "/intro/ball_n.webp"], (t) => {
    for (const x of t) x.anisotropy = 8;
    t[0].colorSpace = THREE.SRGBColorSpace;
  });

  useFrame(() => {
    const ball = ref.current;
    if (!ball) return;
    ballAt(clock.play, ball.position);
    const air = Math.max(0, Math.min(clock.play, TAP) - RELEASE);
    const hit = Math.max(0, clock.play - TAP);
    ball.rotation.set(0.35 + air * 2.6 + hit * 9, 0.5, 0.25 + hit * 5);
  });

  return (
    <mesh ref={ref} castShadow>
      <sphereGeometry args={[BALL_R, 64, 48]} />
      <meshStandardMaterial map={map} normalMap={normalMap} roughness={0.62} envMapIntensity={0.7} />
    </mesh>
  );
}
