"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glowTexture } from "./glow";
import { MARKS, ballTrack } from "./play";
import { Sign } from "./sign";
import { signPower, type Clock } from "./timeline";

const { smoothstep, lerp } = THREE.MathUtils;
const LAMP = new THREE.Color("#fff3df");

/** How lit the arena is: banks slam on one after another within a third of a second. */
export function bank(lit: number, i: number) {
  if (lit < 0) return 0;
  const t = lit - i * 0.055;
  if (t < 0) return 0;
  // One flash above full, then steady.
  return t < 0.05 ? 1.7 : lerp(1.7, 1, smoothstep(t, 0.05, 0.4));
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Floor({ small }: { small: boolean }) {
  const map = useTexture("/intro/court.webp", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[32, 19]} />
      <MeshReflectorMaterial
        map={map}
        resolution={small ? 384 : 1024}
        mirror={0.7}
        mixBlur={1.2}
        mixStrength={1.6}
        color="#e4e0da"
        blur={small ? [120, 40] : [260, 90]}
        depthScale={0.6}
        minDepthThreshold={0.2}
        maxDepthThreshold={1.2}
        roughness={1}
        envMapIntensity={0.2}
        metalness={0}
      />
    </mesh>
  );
}


function Crowd({ clock, small }: { clock: Clock; small: boolean }) {
  const groups = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture(), []);
  const phones = useRef<THREE.PointsMaterial>(null);
  const cloth = useMemo(() => new THREE.MeshLambertMaterial({ color: "#000", vertexColors: true }), []);

  const { bodies, seats, points } = useMemo(() => {
    const tint = (g: THREE.BufferGeometry, r: number, gr: number, bl: number) => {
      const flat = g.index ? g.toNonIndexed() : g;
      const n = flat.attributes.position.count;
      flat.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [r, gr, bl][i % 3]), 3));
      return flat;
    };
    const person = (arms: boolean) => {
      const parts = [
        tint(new THREE.CapsuleGeometry(0.19, 0.3, 3, 9).scale(1.2, 1, 0.72).translate(0, 0.34, 0), 1, 1, 1),
        tint(new THREE.SphereGeometry(0.108, 9, 7).scale(0.9, 1.16, 1).translate(0, 0.84, 0.02), 0.95, 0.62, 0.46),
      ];
      for (const side of [-1, 1]) {
        const arm = new THREE.CapsuleGeometry(0.052, arms ? 0.44 : 0.3, 2, 6);
        if (arms) arm.rotateZ(-side * 0.32).translate(side * 0.31, 0.8, 0);
        else arm.rotateX(-0.9).translate(side * 0.25, 0.3, 0.16);
        parts.push(tint(arm, arms ? 0.95 : 1, arms ? 0.66 : 1, arms ? 0.5 : 1));
      }
      return mergeGeometries(parts)!;
    };
    const bodies = [person(false), person(true)];
    const rand = seeded(7);
    const seats: { p: THREE.Vector3; s: number; c: THREE.Color; up: boolean }[] = [];
    const cloth = ["#2a3a78", "#8a6a4d", "#8d8a86", "#3a3a42", "#5a2e2a", "#23406e", "#b3a897"];
    const add = (x: number, y: number, z: number) => {
      if (rand() < 0.12) return;
      seats.push({
        p: new THREE.Vector3(x + (rand() - 0.5) * 0.2, y + rand() * 0.12, z + (rand() - 0.5) * 0.15),
        s: 0.92 + rand() * 0.2,
        up: rand() < 0.38,
        c: new THREE.Color(cloth[Math.floor(rand() * cloth.length)]).multiplyScalar(0.55 + rand() * 0.5),
      });
    };
    const rows = small ? 9 : 14;
    const step = small ? 0.95 : 0.68;
    for (let r = 0; r < rows; r++) {
      const y = 0.55 + r * 0.46;
      for (let x = -20; x <= 20; x += step) add(x, y, -11.4 - r * 0.85);
      for (let z = -10; z <= 7; z += step) {
        add(-18.6 - r * 0.85, y, z);
        add(18.6 + r * 0.85, y, z);
      }
    }
    const lit = seats.filter(() => rand() < (small ? 0.09 : 0.06));
    const points = new Float32Array(lit.flatMap((s) => [s.p.x + 0.12, s.p.y + 0.62, s.p.z + 0.25]));
    return { bodies, seats: [seats.filter((s) => !s.up), seats.filter((s) => s.up)], points };
  }, [small]);

  useLayoutEffect(() => {
    const at = new THREE.Object3D();
    seats.forEach((people, k) => {
      const mesh = groups.current?.children[k] as THREE.InstancedMesh | undefined;
      if (!mesh) return;
      people.forEach((s, i) => {
        at.position.copy(s.p);
        at.scale.setScalar(s.s);
        // Everyone faces the circle.
        at.rotation.y = Math.atan2(-s.p.x, -s.p.z);
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
        mesh.setColorAt(i, s.c);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [seats]);

  useFrame(({ clock: c }) => {
    // In the dark the crowd is only a texture. The house lights bring them up.
    cloth.color.setScalar(clock.tour >= 0 ? 0.62 : 0.09 + 0.2 * Math.min(1, bank(clock.lit, 1)));
    // On their feet for the three.
    const cheer = clock.game - ([MARKS.dunk, MARKS.leave, MARKS.swish].find((m) => clock.game >= m) ?? MARKS.swish);
    const up = cheer > 0 && cheer < 3.2 ? Math.exp(-cheer * 0.9) * Math.min(1, cheer * 6) : 0;
    groups.current?.children.forEach((g, i) => (g.position.y = up * 0.16 * Math.abs(Math.sin(cheer * (7.5 + i) + i))));
    if (phones.current) phones.current.opacity = clock.tour >= 0 ? 0 : 0.5 + 0.12 * Math.sin(c.elapsedTime * 0.8) - 0.25 * Math.min(1, Math.max(0, clock.lit));
  });

  return (
    <>
      <group ref={groups}>
        {bodies.map((body, i) => (
          <instancedMesh key={i} args={[body, cloth, seats[i].length]} frustumCulled={false} />
        ))}
      </group>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={phones} map={glow} size={0.42} color="#cfe0ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

function Stands() {
  const steps = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let r = 0; r < 14; r++) {
      const h = 0.5 + r * 0.46;
      parts.push(new THREE.BoxGeometry(60, h, 0.85).translate(0, h / 2, -11.4 - r * 0.85));
      for (const s of [-1, 1]) parts.push(new THREE.BoxGeometry(0.85, h, 34).translate(s * (18.6 + r * 0.85), h / 2, 3));
    }
    return mergeGeometries(parts)!;
  }, []);
  return (
    <mesh geometry={steps}>
      <meshLambertMaterial color="#1a1c26" />
    </mesh>
  );
}

/** Seconds a net keeps moving after the ball drops through it. */
const SWAY = 1.3;

function Hoop({ side, clock }: { side: 1 | -1; clock: Clock }) {
  const cords = useRef<THREE.LineSegments>(null);
  const ring = useRef<THREE.Group>(null);
  const net = useMemo(() => {
    const p: number[] = [];
    const n = 12;
    const ring = (k: number) => ({ y: 3.05 - k * 0.09, r: 0.228 - 0.1 * Math.sin(Math.min(1, k / 4.2) * 1.57) });
    for (let k = 0; k < 5; k++) {
      const a = ring(k);
      const b = ring(k + 1);
      for (let i = 0; i < n; i++) {
        const t = ((i + (k % 2) / 2) / n) * Math.PI * 2;
        for (const d of [-0.5, 0.5]) {
          const u = t + (d / n) * Math.PI * 2;
          p.push(Math.cos(t) * a.r, a.y, Math.sin(t) * a.r, Math.cos(u) * b.r, b.y, Math.sin(u) * b.r);
        }
      }
    }
    return new Float32Array(p);
  }, []);
  useFrame(() => {
    if (side < 0 || !cords.current) return;
    const dunked = clock.game >= MARKS.dunk;
    const t = clock.game - (dunked ? MARKS.dunk : MARKS.swish);
    // The ring gives under his weight and springs back.
    if (ring.current) ring.current.rotation.z = dunked ? 0.1 * (1 - Math.exp(-t * 30)) * (0.35 + 0.65 * Math.exp(-t * 3) * Math.cos(t * 26)) : 0;
    const at = cords.current.geometry.attributes.position as THREE.BufferAttribute;
    const live = t > 0 && t < SWAY;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [net[i * 3], net[i * 3 + 1], net[i * 3 + 2]];
      const down = (3.05 - y) / 0.45;
      // Bellies out round the ball as it passes, then flicks up and settles.
      const where = live ? Math.exp(-(((t - down * 0.11) / 0.06) ** 2)) : 0;
      const flick = live ? Math.sin(t * 17) * Math.exp(-t * 4.2) * down * down : 0;
      const wide = 1 + where * 0.5 * down + flick * 0.35;
      at.setXYZ(i, x * wide, y + Math.max(-0.05, flick * 0.24), z * wide);
    }
    at.needsUpdate = true;
  });
  return (
    <group position={[side * 12.72, 0, 0]} rotation-y={side > 0 ? 0 : Math.PI}>
      <group ref={ring} position={[0.36, 3.05, 0]}>
        <mesh position={[-0.36, 0, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.232, 0.011, 12, 64]} />
          <meshStandardMaterial color="#e2571f" roughness={0.4} metalness={0.4} />
        </mesh>
        {/* What holds it to the glass. */}
        <mesh position={[-0.065, 0, 0]}>
          <boxGeometry args={[0.13, 0.022, 0.15]} />
          <meshStandardMaterial color="#e2571f" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>
      <lineSegments ref={cords} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[net.slice(), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#f1ede6" transparent opacity={0.75} />
      </lineSegments>
      <mesh position={[0.4, 3.42, 0]}>
        <boxGeometry args={[0.03, 1.07, 1.83]} />
        <meshStandardMaterial color="#bcd2ee" transparent opacity={0.2} roughness={0.05} />
      </mesh>
      {[
        [0.53, 1.83, 0], [-0.53, 1.83, 0],
      ].map(([y, w], i) => (
        <mesh key={i} position={[0.38, 3.42 + y, 0]}>
          <boxGeometry args={[0.05, 0.05, w]} />
          <meshStandardMaterial color="#f1ede6" />
        </mesh>
      ))}
      {[-0.9, 0.9].map((z) => (
        <mesh key={z} position={[0.38, 3.42, z]}>
          <boxGeometry args={[0.05, 1.07, 0.05]} />
          <meshStandardMaterial color="#f1ede6" />
        </mesh>
      ))}
      <mesh position={[1.5, 3.15, 0]} rotation-z={-0.18}>
        <boxGeometry args={[2.2, 0.16, 0.22]} />
        <meshStandardMaterial color="#1c3fb4" roughness={0.5} />
      </mesh>
      <mesh position={[2.7, 1.5, 0]}>
        <boxGeometry args={[0.55, 3, 0.7]} />
        <meshStandardMaterial color="#1c3fb4" roughness={0.5} />
      </mesh>
    </group>
  );
}

const BANKS = [-15, -9, -3, 3, 9, 15];
const ORDER = [2, 1, 0, 0, 1, 2];

function Banks({ clock }: { clock: Clock }) {
  // Tall screens hang the lamps under the name, wide ones above it, so they never cross.
  const tall = useThree((s) => s.viewport.aspect) < 1.05;
  const group = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture(), []);
  const panel = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) parts.push(new THREE.CircleGeometry(0.21, 20).translate((i - 2.5) * 0.52, (j - 0.5) * 0.52, 0));
    return mergeGeometries(parts)!;
  }, []);

  useFrame(() => {
    group.current?.children.forEach((g, i) => {
      const v = bank(clock.lit, ORDER[i]);
      g.visible = !tall || v > 0;
      const lamp = (g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
      lamp.color.copy(LAMP).multiplyScalar(0.035 + v * 2.2);
      const halo = (g.children[1] as THREE.Sprite).material;
      halo.opacity = Math.min(1, v * 0.5);
      g.children[1].visible = v > 0;
    });
  });

  return (
    <group ref={group}>
      {BANKS.map((x, i) => (
        <group key={i} position={tall ? [x * 0.72, 5.5, -13.5] : [x, 9.4, -13]} scale={tall ? 0.72 : 1} rotation-x={0.35}>
          <mesh geometry={panel}>
            <meshBasicMaterial toneMapped={false} />
          </mesh>
          <sprite scale={[9, 7, 1]} position={[0, 0, 0.3]}>
            <spriteMaterial map={glow} color="#ffe9c9" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <mesh position={[0, 0, -0.12]}>
            <boxGeometry args={[3.3, 1.2, 0.2]} />
            <meshLambertMaterial color="#15161c" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Soft shafts of light over the circle, so the dark has some air in it. */
function Beams({ clock }: { clock: Clock }) {
  const ref = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ power: { value: 0 }, tint: { value: new THREE.Color("#ffe6c4") } }), []);
  useFrame(() => {
    if (ref.current) ref.current.uniforms.power.value = clock.tour >= 0 ? 0 : smoothstep(clock.count, 0, 3.2) * 0.13 * (1 - 0.6 * Math.min(1, Math.max(0, clock.lit * 3)));
  });
  const place = [
    { p: [-2.4, 4.6, -4.2], r: [0.5, 0, -0.3] },
    { p: [2.6, 4.6, -4.2], r: [0.5, 0, 0.32] },
  ] as const;
  return place.map((b, i) => (
    <mesh key={i} position={[b.p[0], b.p[1], b.p[2]]} rotation={[b.r[0], b.r[1], b.r[2]]}>
      <coneGeometry args={[2.7, 10.5, 48, 1, true]} />
      <shaderMaterial
        ref={i === 0 ? ref : undefined}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        vertexShader={`varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`}
        fragmentShader={`uniform float power; uniform vec3 tint; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          void main(){ float edge=pow(clamp(abs(dot(vN,vV)),.0001,1.),2.2); float fall=pow(clamp(vUv.y,.0001,1.),1.7)*(1.-smoothstep(.93,1.,vUv.y)); gl_FragColor=vec4(tint, edge*fall*power); }`}
      />
    </mesh>
  ));
}

function Lights({ clock, small }: { clock: Clock; small: boolean }) {
  const back = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.SpotLight>(null);
  const front = useRef<THREE.DirectionalLight>(null);
  const house = useRef<THREE.DirectionalLight>(null);
  const follow = useMemo(() => ({ at: new THREE.Vector3(), aim: new THREE.Object3D() }), []);
  const sky = useRef<THREE.HemisphereLight>(null);
  const sign = useRef<THREE.DirectionalLight>(null);

  useFrame((_, delta) => {
    // The light that casts the shadows travels with the ball.
    if (clock.game >= 0) ballTrack(clock.game, follow.at);
    else follow.at.set(0, 0, 0);
    follow.at.y = 0;
    follow.at.z *= 0.5;
    follow.aim.position.lerp(follow.at, 1 - Math.exp(-delta * 4));
    const spread = Math.min(1, Math.max(0, clock.game));
    if (back.current) {
      back.current.position.set(-4.6, 8.4 + spread * 3, -7.4).add(follow.aim.position);
      back.current.angle = 0.5 + spread * 0.22;
    }
    const open = smoothstep(clock.count, 0, 3);
    const v = clock.lit < 0 ? 0 : (bank(clock.lit, 0) + bank(clock.lit, 1) + bank(clock.lit, 2)) / 3;
    const cut = 1 - clock.dip;
    if (back.current) back.current.intensity = (120 + 1050 * open + 100 * v) * cut * (1 + spread * 0.6);
    if (rim.current) rim.current.intensity = (60 + 760 * open - 300 * v) * cut;
    if (front.current) front.current.intensity = (0.08 + 0.5 * open + 0.8 * v) * cut;
    if (house.current) house.current.intensity = 2.3 * v * cut;
    if (sky.current) sky.current.intensity = (0.06 + 0.07 * open + 0.9 * v) * cut;
    if (sign.current) sign.current.intensity = 1.3 * signPower(clock.since) * cut;
  });

  const size = small ? 1024 : 2048;
  return (
    <>
      <hemisphereLight ref={sky} args={["#aebfe6", "#5a4432", 0.1]} />
      <directionalLight ref={sign} position={[0, 4.5, -9]} color="#ffcf94" />
      <primitive object={follow.aim} />
      <spotLight ref={back} target={follow.aim} position={[-4.6, 8.4, -7.4]} angle={0.5} penumbra={0.75} color="#ffdfb8" castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-near={3} shadow-camera-far={28} />
      <spotLight ref={rim} position={[5.2, 7.6, -7]} angle={0.52} penumbra={0.8} color="#9fbcff" />
      <directionalLight ref={front} position={[-2.2, 3.2, 8]} color="#dfe7ff" />
      <directionalLight ref={house} position={[3, 11, 4]} color="#fff4e4" />
    </>
  );
}

export function Arena({ clock, small, still }: { clock: Clock; small: boolean; still: boolean }) {
  return (
    <>
      <Lights clock={clock} small={small} />
      <Floor small={small} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <planeGeometry args={[120, 120]} />
        <meshLambertMaterial color="#14161f" />
      </mesh>
      <Sign clock={clock} still={still} />
      <Stands />
      <Crowd clock={clock} small={small} />
      <Banks clock={clock} />
      <Beams clock={clock} />
      <Hoop side={1} clock={clock} />
      <Hoop side={-1} clock={clock} />
    </>
  );
}
