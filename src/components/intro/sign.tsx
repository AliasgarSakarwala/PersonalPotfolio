"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { countdownCamera } from "./framing";
import { glowTexture } from "./glow";
import data from "./sign.json";
import { LETTERS, letterPower, type Clock } from "./timeline";

const SIGN_Z = -8.9;
const BULB = new THREE.Color("#ffd9a0");
const GLASS = new THREE.Color("#3a2413");
const SHELL = new THREE.Color("#15319c");
const RIM = new THREE.Color("#c98f58");

const [first, last] = data.words;
const all = data.words.flatMap((word, w) =>
  word.letters.map((letter, i) => ({ id: `${word.word}_${i}`, w, x: letter.x, bulbs: letter.bulbs })),
);
const wordWidth = (w: (typeof data.words)[number]) => w.right - w.left;

/**
 * The name, as an arena sign: royal metal, clay edges, warm bulbs. It lights the players until the
 * toss, then goes dark a letter at a time.
 */
export function Sign({ clock, still }: { clock: Clock; still: boolean }) {
  const { nodes } = useGLTF("/intro/sign.glb", false, true);
  const aspect = useThree((s) => s.viewport.aspect);
  const stacked = aspect < 1.05;
  const bulbs = useRef<THREE.InstancedMesh>(null);

  const letters = useMemo(() => {
    return all.map((l) => {
      const object = nodes[l.id].clone(true);
      const shell = new THREE.MeshStandardMaterial({ metalness: 0.45, roughness: 0.4, emissive: SHELL, emissiveIntensity: 0.5 });
      const rim = new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.32, emissive: RIM, emissiveIntensity: 0.28 });
      const tray = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      object.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const name = (o.material as THREE.Material).name;
        o.material = name === "shell" ? shell : name === "rim" ? rim : tray;
      });
      return { ...l, object, shell, rim, tray };
    });
  }, [nodes]);

  // Fit against the countdown camera, so the layout holds at any window shape.
  const fit = useMemo(() => {
    const cam = countdownCamera(aspect);
    const depth = cam.position.z - SIGN_Z;
    // The lens shift grows with distance, so the middle of the screen is higher back here.
    const middle = cam.position.y + ((cam.lookY - cam.position.y) * depth) / cam.position.z;
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * depth;
    const halfW = halfH * aspect;
    const gap = 0.36;
    const total = stacked ? wordWidth(last) : wordWidth(first) + wordWidth(last) + gap;
    const wide = Math.min(halfW * 2 * (stacked ? 0.88 : 0.86), stacked ? 99 : 15.5);
    const size = wide / total;
    const cap = data.cap * size;
    const top = middle + halfH * (stacked ? 0.8 : 0.78);
    const line = cap * 1.26;
    const lowest = stacked ? top - cap - line : top - cap;
    const origin = [
      [stacked ? (-wordWidth(first) / 2 - first.left) * size : (-total / 2 - first.left) * size, top - cap],
      [stacked ? (-wordWidth(last) / 2 - last.left) * size : (total / 2 - last.right) * size, lowest],
    ];
    return { size, origin };
  }, [aspect, stacked]);

  const spots = useMemo(
    () =>
      all.flatMap((l, i) =>
        l.bulbs.map(([x, y]) => ({
          letter: i,
          x: fit.origin[l.w][0] + (l.x + x) * fit.size,
          y: fit.origin[l.w][1] + y * fit.size,
        })),
      ),
    [fit],
  );

  const halo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(spots.flatMap((s) => [s.x, s.y, 0.03])), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3));
    return g;
  }, [spots]);
  const soft = useMemo(() => glowTexture(), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const r = 0.0235 * fit.size;
    spots.forEach((s, i) => {
      m.makeScale(r, r, r).setPosition(s.x, s.y, -0.3 * data.recess * fit.size);
      bulbs.current?.setMatrixAt(i, m);
    });
    if (bulbs.current) bulbs.current.instanceMatrix.needsUpdate = true;
  }, [spots, fit.size]);

  const color = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock: c }) => {
    const mesh = bulbs.current;
    if (!mesh) return;
    const power = letters.map((_, i) => letterPower(clock.since, i));
    letters.forEach((l, i) => {
      const p = power[i];
      l.object.visible = p > 0;
      l.tray.color.setScalar(1.12 * p);
      l.shell.color.copy(SHELL).multiplyScalar(p);
      l.shell.emissiveIntensity = 0.5 * p;
      l.rim.color.copy(RIM).multiplyScalar(p);
      l.rim.emissiveIntensity = 0.28 * p;
    });
    mesh.visible = power[LETTERS - 1] > 0;
    const tint = halo.attributes.color as THREE.BufferAttribute;
    const now = still ? 0 : c.elapsedTime;
    spots.forEach((s, i) => {
      // A slow shimmer runs along the name, like a sign that is really on.
      const p = power[s.letter] * (still ? 1 : 0.94 + 0.1 * Math.sin(now * 1.9 - s.x * 0.9));
      mesh.setColorAt(i, color.copy(GLASS).lerp(BULB, Math.min(1, p)).multiplyScalar(p * 2.1));
      tint.setXYZ(i, BULB.r * p * 0.34, BULB.g * p * 0.27, BULB.b * p * 0.2);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    tint.needsUpdate = true;
  });

  return (
    <group name="sign" position-z={SIGN_Z}>
      {letters.map((l) => (
        <group key={l.id} position={[fit.origin[l.w][0], fit.origin[l.w][1], 0]} scale={fit.size}>
          <primitive object={l.object} />
        </group>
      ))}
      <instancedMesh key={spots.length} ref={bulbs} args={[undefined, undefined, spots.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <points geometry={halo} frustumCulled={false}>
        <pointsMaterial map={soft} size={0.34 * fit.size} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  );
}

useGLTF.preload("/intro/sign.glb", false, true);
