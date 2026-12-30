"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Clock } from "../intro/timeline";
import { ease } from "../story/stage";
import { EARLY, FILM, FLY, STOPS } from "./plan";
import { canvasFor, onCanvas } from "./film";
import { LOOK } from "./look";
import { drawScreen } from "./screens";
import { BENCH_AT, SHAPE, SURFACES, wideOn } from "./tour";

/** How bright the arena is drawn. Adding `STONE` to it turns everything into the frozen look, without building any material again. */
const BRIGHT = 1.05;
const STONE = 10;
const AIR = new THREE.Color("#06070b");
const DEEP = new THREE.Color(LOOK.air);
/** A picture before and after its turn, so it sits in the same dusk as everything else. */
const [DIM, LIT] = [new THREE.Color("#6b2a52"), new THREE.Color("#ffffff")];
const shade = (hex: string) => `vec3( ${new THREE.Color(hex).toArray().map((c) => c.toFixed(5)).join(", ")} )`;

/**
 * Everyone becomes a statue: light and shade stay, colour goes. It happens where the renderer already turns light
 * into screen colours, so it costs nothing extra. Whatever is not `toneMapped` keeps its own colours: the screens
 * and the confetti. This has to run before the first material is built.
 */
export function carveStone() {
  const plain = "vec3 CustomToneMapping( vec3 color ) { return color; }";
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    plain,
    `vec3 CustomToneMapping( vec3 color ) {
      float stone = step( ${(STONE / 2).toFixed(1)}, toneMappingExposure );
      float bright = toneMappingExposure - stone * ${STONE.toFixed(1)};
      vec3 lit = ACESFilmicToneMapping( color * bright / toneMappingExposure );
      if ( stone < 0.5 ) return lit;
      float l = pow( clamp( dot( lit, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.0, 1.0 ), 0.4545 );
      vec3 tone = mix( ${shade(LOOK.shadow)}, ${shade(LOOK.body)}, smoothstep( 0.0, 0.46, l ) );
      tone = mix( tone, ${shade(LOOK.light)}, smoothstep( 0.36, 0.78, l ) );
      return mix( tone, ${shade(LOOK.lamp)}, smoothstep( 0.76, 1.0, l ) );
    }`,
  );
}

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** The dunk went in a moment ago, and everything anyone threw is still up there. */
function Confetti({ small }: { small: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = small ? 260 : 620;
  useLayoutEffect(() => {
    const rand = seeded(41);
    const at = new THREE.Object3D();
    const away = new THREE.Vector3();
    const colors = LOOK.confetti.map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      at.position.set(-17 + rand() * 34, 0.6 + rand() ** 0.8 * 7.6, -9 + rand() * 18);
      at.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      at.scale.set(0.7 + rand() * 0.8, 0.6 + rand() * 0.8, 1);
      // None in front of a picture, where it would cross the words.
      for (const { at: to, out, wide } of SURFACES) {
        away.copy(at.position).sub(to);
        const front = away.dot(out);
        if (front > 0 && front < wide * 2.4 && away.addScaledVector(out, -front).length() < wide * 0.62) at.scale.setScalar(0);
      }
      at.updateMatrix();
      ref.current!.setMatrixAt(i, at.matrix);
      ref.current!.setColorAt(i, colors[Math.floor(rand() * colors.length)]);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[0.055, 0.03]} />
      <meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

/** Someone made of smooth shapes: sitting, or standing with their arms up. */
function figure(sitting: boolean, lean: number) {
  const parts: THREE.BufferGeometry[] = [];
  const limb = (from: [number, number, number], to: [number, number, number], r: number) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const way = b.clone().sub(a);
    const g = new THREE.CapsuleGeometry(r, way.length(), 6, 16);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
    g.translate(...a.add(b).multiplyScalar(0.5).toArray());
    parts.push(g);
  };
  const seat = sitting ? 0.52 : 0.94;
  const top = seat + 0.5;
  parts.push(new THREE.CapsuleGeometry(0.165, 0.34, 8, 24).scale(1.18, 1, 0.74).translate(0, seat + 0.26, lean * 0.3));
  parts.push(new THREE.SphereGeometry(0.108, 28, 20).scale(0.88, 1.16, 1).translate(0, top + 0.27, lean));
  limb([0, top, lean * 0.6], [0, top + 0.16, lean * 0.9], 0.05);
  for (const s of [-1, 1]) {
    if (sitting) {
      limb([s * 0.11, seat + 0.02, 0.04], [s * 0.17, seat, 0.48], 0.075);
      limb([s * 0.17, seat, 0.48], [s * 0.18, 0.1, 0.44], 0.054);
    } else {
      limb([s * 0.1, seat, 0], [s * 0.13, 0.5, 0.03], 0.082);
      limb([s * 0.13, 0.5, 0.03], [s * 0.14, 0.1, -0.02], 0.056);
    }
    parts.push(new THREE.CapsuleGeometry(0.05, 0.16, 6, 14).rotateX(Math.PI / 2).translate(s * (sitting ? 0.18 : 0.14), 0.05, sitting ? 0.5 : 0.06));
    const up = !sitting || s * lean > 0;
    const elbow: [number, number, number] = up ? [s * 0.34, top + 0.2, 0.06 + lean] : [s * 0.3, seat + 0.18, 0.12];
    limb([s * 0.21, top - 0.03, lean * 0.6], elbow, 0.047);
    limb(elbow, up ? [s * 0.27, top + 0.5, 0.1 + lean] : [s * 0.17, seat + 0.1, 0.36], 0.039);
  }
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
}

function Bench() {
  const people = useMemo(() => [0.1, -0.06, 0.16, -0.12].map((lean) => figure(true, lean)), []);
  const chairs = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.74;
      parts.push(new THREE.BoxGeometry(0.52, 0.06, 0.46).translate(x, 0.42, 0.06), new THREE.BoxGeometry(0.52, 0.44, 0.05).translate(x, 0.72, -0.18));
      for (const [a, b] of [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.26], [0.22, 0.26]]) parts.push(new THREE.BoxGeometry(0.035, 0.42, 0.035).translate(x + a, 0.21, b));
    }
    return mergeGeometries(parts)!;
  }, []);
  return (
    <group position={BENCH_AT} rotation-y={Math.PI}>
      <mesh geometry={chairs}>
        <meshStandardMaterial color="#5a5f70" roughness={0.6} />
      </mesh>
      {people.map((g, i) => (
        <mesh key={i} geometry={g} position={[(i - 2.5 + (i > 1 ? 1 : 0)) * 0.74, 0, 0]}>
          <meshStandardMaterial color={i % 2 ? "#c9c4bb" : "#9aa3bd"} roughness={0.7} />
        </mesh>
      ))}
      {/* Someone has only just got up. */}
      <mesh position={[-0.37, 0.5, 0.06]}>
        <boxGeometry args={[0.36, 0.05, 0.3]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

const turn = (i: number) => {
  const { out, up } = SURFACES[i];
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out).normalize(), up, out));
};

/** What holds each picture up. */
function Mount({ i, wide }: { i: number; wide: number }) {
  const high = wide / SHAPE;
  if (i === 4) return null;
  if (i === 0)
    return (
      <>
        <mesh position-z={-wide * 0.55}>
          <boxGeometry args={[wide * 1.07, high * 1.12, wide * 1.07]} />
          <meshStandardMaterial color="#20242f" roughness={0.6} />
        </mesh>
        {[-1, 1].flatMap((a) =>
          [-0.1, -0.95].map((b) => (
            <mesh key={`${a}${b}`} position={[a * wide * 0.45, high * 0.56 + 4, b * wide]}>
              <cylinderGeometry args={[0.03, 0.03, 8, 8]} />
              <meshStandardMaterial color="#70768a" />
            </mesh>
          )),
        )}
      </>
    );
  if (i === 2) return <Holders high={high} wide={wide} />;
  return (
    <>
      <mesh position-z={-0.07}>
        <boxGeometry args={[wide + 0.14, high + 0.14, 0.12]} />
        <meshStandardMaterial color="#20242f" roughness={0.6} />
      </mesh>
      {/* The rest of the row is dark. */}
      {[-2, -1, 1, 2].map((k) => (
        <mesh key={k} position={[k * (wide + 0.24), -high * 0.2, -0.07]}>
          <boxGeometry args={[wide + 0.08, high * 0.6, 0.12]} />
          <meshStandardMaterial color="#343b52" roughness={0.45} />
        </mesh>
      ))}
    </>
  );
}

/** Two people in the front row, and the sign they made. */
function Holders({ high, wide }: { high: number; wide: number }) {
  const body = useMemo(() => figure(false, 0.05), []);
  return (
    <>
      <mesh position-z={-0.03}>
        <boxGeometry args={[wide + 0.1, high + 0.1, 0.03]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={body} position={[s * wide * 0.3, -high / 2 - 1.83, -0.2]}>
          <meshStandardMaterial color="#aab1c6" roughness={0.7} />
        </mesh>
      ))}
    </>
  );
}

function Picture({ i, clock }: { i: number; clock: Clock }) {
  const gl = useThree((s) => s.gl);
  const { at } = SURFACES[i];
  const wide = wideOn(
    i,
    useThree((s) => s.viewport.aspect),
  );
  const drawn = useRef(-1);
  const paint = useRef<THREE.MeshBasicMaterial>(null);
  const { canvas, texture } = useMemo(() => {
    const canvas = canvasFor(STOPS[i].film);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.anisotropy = 8;
    return { canvas, texture };
  }, [i]);
  const film = useRef<ReturnType<typeof onCanvas>>(null);
  useEffect(() => {
    drawScreen(canvas, i, 0, STOPS[i].leave - STOPS[i].at);
    const { film: real, leave } = STOPS[i];
    if (!real) return;
    const reel = (film.current = onCanvas(canvas, real.name, () => {
      texture.needsUpdate = true;
    }));
    // Nothing is drawn any more once another page has opened, so it has to stop itself.
    reel.tell(() => (clock.tour < 0 || clock.tour > leave + 2) && reel.play(false));
    return () => {
      film.current = null;
      reel.drop();
    };
  }, [canvas, clock, i, texture]);
  useEffect(() => {
    // Sent to the graphics card now, so arriving at it never causes a hitch.
    gl.initTexture(texture);
    return () => texture.dispose();
  }, [canvas, gl, i, texture]);
  const all = useRef<THREE.Group>(null);
  const there = useRef(false);
  useFrame(() => {
    const { at: from, leave } = STOPS[i];
    // The one on the floor is not there yet when the floor is seen from the big screen.
    all.current!.visible = i < 4 || clock.tour > from - FLY;
    // Each lights up as the view comes to it.
    const lit = ease(clock.tour, from - FLY * 0.8, from - 0.7) * (1 - 0.8 * ease(clock.tour, leave + 0.6, leave + 2.4));
    paint.current!.color.lerpColors(DIM, LIT, lit);
    const reel = film.current;
    if (reel) {
      if (clock.tour >= Math.max(0, from - 30)) reel.load();
      const near = clock.tour > from + FILM.wait && clock.tour < leave + 1.6;
      const held = near && !!document.querySelector(".projects[data-paused]");
      reel.play(near && !held, near && !there.current);
      there.current = near;
      if (near) reel.paint();
      return;
    }
    if (clock.tour < from - FLY || clock.tour > leave + FLY) return;
    const s = Math.max(0, clock.tour - from + EARLY);
    if (s === drawn.current) return;
    drawn.current = s;
    drawScreen(canvas, i, s, leave - from);
    paint.current!.map!.needsUpdate = true;
  });
  return (
    <group ref={all} position={at} quaternion={useMemo(() => turn(i), [i])}>
      <Mount i={i} wide={wide} />
      <mesh>
        <planeGeometry args={[wide, wide / SHAPE]} />
        <meshBasicMaterial ref={paint} map={texture} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** What is only there while time stands still, and the look of it. */
export function Frozen({ clock, small }: { clock: Clock; small: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, scene } = useThree();
  // Made ready while nobody is looking, so nothing stutters when the flash goes off.
  useEffect(() => void gl.compileAsync(group.current!, camera, scene), [camera, gl, scene]);
  useFrame(({ gl, scene }) => {
    const on = clock.tour >= 0;
    group.current!.visible = on;
    gl.toneMappingExposure = BRIGHT + (on ? STONE : 0);
    (scene.background as THREE.Color | null)?.copy?.(on ? DEEP : AIR);
    const fog = scene.fog as THREE.Fog | null;
    if (!fog) return;
    fog.color.copy(on ? DEEP : AIR);
    fog.near = on ? 16 : 14;
    fog.far = on ? 62 : 46;
  }, -3);
  return (
    <group ref={group} visible={false}>
      {SURFACES.map((_, i) => (
        <Picture key={i} i={i} clock={clock} />
      ))}
      <Bench />
      <Confetti small={small} />
    </group>
  );
}
