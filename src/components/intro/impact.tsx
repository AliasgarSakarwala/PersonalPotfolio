"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { chance } from "../story/stage";
import { glowTexture } from "./glow";
import { MARKS, ballTrack } from "./play";
import type { Clock } from "./timeline";

const COUNT = 70;
/** Seconds the spray lasts. */
const LASTS = 0.55;

/**
 * The block, felt: light bursts off the ball and sweat flies where his hand hits it. Worked out from the
 * clock alone, so it runs backwards like everything else on the court.
 */
export function Impact({ clock }: { clock: Clock }) {
  const lines = useRef<THREE.LineSegments>(null);
  const flash = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const glow = useMemo(() => glowTexture(), []);
  const hit = useMemo(() => ballTrack(MARKS.swat, new THREE.Vector3()), []);
  const fly = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const a = chance(i) * Math.PI * 2;
        const up = chance(i, 2) * 1.5 - 0.75;
        const v = 2.2 + chance(i, 3) ** 2 * 7;
        return new THREE.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)).multiplyScalar(v);
      }),
    [],
  );
  const [at, tint] = useMemo(() => [new Float32Array(COUNT * 6), new Float32Array(COUNT * 6)], []);

  useFrame(() => {
    const u = clock.game - MARKS.swat;
    const on = u >= 0 && u < LASTS;
    if (lines.current) lines.current.visible = on;
    if (flash.current) flash.current.visible = on;
    const burst = on ? Math.min(1, u / 0.02) * Math.exp(-u * 15) : 0;
    if (light.current) light.current.intensity = burst * 26;
    if (!on || !lines.current || !flash.current) return;
    flash.current.scale.setScalar(0.5 + u * 6);
    flash.current.material.opacity = burst * 0.9;
    const where = (i: number, t: number, k: number) => {
      const far = (1 - Math.exp(-5 * Math.max(0, t))) / 5;
      at[k] = hit.x + fly[i].x * far;
      at[k + 1] = hit.y + fly[i].y * far - 4.9 * t * t;
      at[k + 2] = hit.z + fly[i].z * far;
    };
    fly.forEach((_, i) => {
      where(i, u, i * 6);
      where(i, u - 0.02, i * 6 + 3);
      const bright = (1 - u / LASTS) ** 2 * (0.35 + 0.65 * chance(i, 5));
      tint.fill(bright, i * 6, i * 6 + 3);
      tint.fill(bright * 0.1, i * 6 + 3, i * 6 + 6);
    });
    const shape = lines.current.geometry;
    (shape.attributes.position.array as Float32Array).set(at);
    (shape.attributes.color.array as Float32Array).set(tint);
    shape.attributes.position.needsUpdate = shape.attributes.color.needsUpdate = true;
  });

  return (
    <>
      <lineSegments ref={lines} frustumCulled={false} visible={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(COUNT * 6), 3]} />
          <bufferAttribute attach="attributes-color" args={[new Float32Array(COUNT * 6), 3]} />
        </bufferGeometry>
        <lineBasicMaterial vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <sprite ref={flash} position={hit} visible={false}>
        <spriteMaterial map={glow} color="#ffe9c9" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={light} position={hit} color="#ffe3bd" intensity={0} distance={6} decay={1.6} />
    </>
  );
}
