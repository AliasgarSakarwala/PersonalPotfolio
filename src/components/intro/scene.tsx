"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Arena } from "./arena";
import { Ball, BallPath } from "./ball";
import { countdownCamera } from "./framing";
import { Impact } from "./impact";
import { Players, preloadPlayers } from "./players";
import { eyesAt, gameCamera, hisAt, jolt, onLens } from "./play";
import { COUNTDOWN, REST, TAP, playRate, type Clock } from "./timeline";
import { carveStone, Frozen } from "../projects/frozen";
import { tourCamera } from "../projects/tour";

const { smoothstep, lerp } = THREE.MathUtils;
carveStone();

export type SceneProps = {
  clock: Clock;
  still: boolean;
  onReady: () => void;
  onFail: () => void;
  onTick: (count: number) => void;
  onTip: () => void;
  /** The ball has been tapped. From here the scroll has the play. */
  onTap: () => void;
  onPlayReady: () => void;
  /** Nothing is drawn while a full page covers the court. */
  asleep: boolean;
};

/** Moves time forward. Everything else in the scene reads from the clock. */
function Director({ clock, still, onTick, onTip, onTap }: SceneProps) {
  const tapped = useRef(false);
  useEffect(() => {
    // Lets you jump to any moment from the browser console while developing.
    if (process.env.NODE_ENV !== "production") Object.assign(window, { introClock: clock });
  }, [clock]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20);
    clock.dip = Math.max(0, clock.dip - dt / 0.45);
    if (clock.game >= 0) {
      // The scroll moves the play. Only the lights still run on their own.
      clock.lit = Math.max(0, clock.lit) + dt;
      clock.since += dt;
      return;
    }
    if (clock.play < 0) {
      tapped.current = false;
      if (still) {
        // No walk-up and no timer: everyone is already set, and the button starts it.
        clock.count = 9.4;
        return;
      }
      if (clock.running) {
        clock.count = Math.min(COUNTDOWN, clock.count + dt);
        if (clock.count >= COUNTDOWN) onTip();
      }
      onTick(clock.count);
      return;
    }
    clock.since = clock.since < 0 ? 0 : clock.since + dt;
    if (still) {
      clock.play = REST;
      clock.since = 9;
      clock.lit = Math.max(clock.lit, 2.5);
    } else {
      // Keep the sets breathing under the toss.
      clock.count += dt;
      clock.play += dt * playRate(clock.play) * (clock.hurry && clock.play > TAP && clock.play < REST ? 3 : 1);
      if (clock.play >= TAP) clock.lit = clock.lit < 0 ? 0 : clock.lit + dt;
    }
    if (clock.lit >= 0 && !tapped.current) {
      tapped.current = true;
      onTap();
    }
  }, -2);
  return null;
}

function Camera({ clock, still }: { clock: Clock; still: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.viewport.aspect);
  const pointer = useRef(new THREE.Vector2());
  const left = useRef({ on: false, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 40 });
  const v = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useEffect(() => {
    if (still) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer.current.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [still]);

  const sway = useRef(new THREE.Vector2());
  useFrame((_, delta) => {
    const base = countdownCamera(aspect);
    const tall = aspect < 1.05;
    sway.current.lerp(pointer.current, 1 - Math.exp(-delta * 3));

    if (clock.tour >= 0) {
      camera.fov = tourCamera(clock.tour, aspect, camera.position, camera.quaternion);
      camera.near = 0.1;
      camera.updateProjectionMatrix();
      return;
    }
    if (clock.game >= 0) {
      // Leaves from wherever the opener's camera had drifted to.
      const from = left.current;
      if (!from.on) {
        from.on = true;
        from.pos.copy(camera.position);
        from.quat.copy(camera.quaternion);
        from.fov = camera.fov;
      }
      const lens = gameCamera(clock.game, aspect, v.pos, v.look);
      const calm = (clock.game > 6.7 && clock.game < 11) || clock.game > 19 ? 0 : 1;
      v.pos.x += sway.current.x * 0.12 * calm;
      camera.position.copy(v.pos);
      camera.lookAt(v.look);
      const hit = still ? 0 : jolt(clock.game);
      if (hit > 0.01) {
        const t = clock.game;
        camera.rotateZ(Math.sin(t * 74) * 0.05 * hit);
        camera.rotateX(Math.sin(t * 91 + 1) * 0.022 * hit);
        camera.rotateY(Math.sin(t * 83 + 2) * 0.022 * hit);
      }
      const w = 1 - smoothstep(clock.game, 0, 1.1);
      if (w > 0) {
        camera.position.lerp(from.pos, w);
        camera.quaternion.slerp(from.quat, w);
      }
      camera.fov = lerp(lens, from.fov, w);
      // The ball comes right up to the eyes, much nearer than anything else ever does.
      camera.near = eyesAt(clock.game) > 0.9 || hisAt(clock.game) > 0.9 || onLens(clock.game) > 0 ? 0.008 : 0.1;
      camera.updateProjectionMatrix();
      return;
    }
    left.current.on = false;

    // Countdown: a slow push in that ends exactly on the framing the name was fitted to.
    const push = still ? 1 : smoothstep(clock.count, 0, COUNTDOWN);
    v.pos.copy(base.position);
    v.pos.z += (1 - push) * 0.7;
    v.look.set(0, base.lookY, 0);
    v.look.y = base.lookY;
    let fov = base.fov;

    if (clock.play >= 0) {
      // Follow the ball up from low by the floor.
      const rise = smoothstep(clock.play, 0.15, 1.05);
      v.a.set(tall ? 0.1 : 0.45, 0.62, tall ? 5.6 : 5.0);
      v.b.set(0, tall ? 2.0 : 2.05, 0);
      v.pos.lerp(v.a, rise);
      v.look.lerp(v.b, rise);
    }
    if (clock.lit >= 0) {
      // Lights on: pull back until the whole floor is in view.
      const t = Math.min(1, clock.lit / 2.4);
      const out = 1 - Math.pow(1 - t, 3);
      v.a.set(tall ? 0.2 : 1.5, tall ? 1.9 : 1.55, tall ? 8.4 : 7.6);
      v.b.set(tall ? 0 : 0.1, tall ? 2.15 : 1.95, 0);
      v.pos.lerp(v.a, out);
      v.look.lerp(v.b, out);
      fov = lerp(fov, tall ? fov : 41, out);
      const kick = still ? 0 : Math.exp(-clock.lit * 9) * 0.035;
      v.pos.x += Math.sin(clock.lit * 90) * kick;
      v.pos.y += Math.cos(clock.lit * 70) * kick;
    }
    v.pos.x += sway.current.x * 0.16;
    v.pos.y -= sway.current.y * 0.06;

    camera.position.copy(v.pos);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    if (clock.play < 0) camera.rotation.set(0, 0, 0);
    // During the countdown the lens shifts rather than tilts, which keeps the letters square.
    const tilt = clock.play < 0 ? 0 : smoothstep(clock.play, 0, 0.5);
    const shift = (v.look.y - v.pos.y) * (1 - tilt);
    if (tilt > 0) {
      const target = v.look.clone();
      target.y = lerp(v.pos.y, v.look.y, tilt);
      target.x = lerp(v.pos.x, v.look.x, tilt);
      camera.lookAt(target);
    }
    const halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * v.pos.z;
    camera.projectionMatrix.elements[9] += shift / halfH;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }, -1);
  return null;
}

/** Draws one full frame before the page swaps the plain name for the lit one. */
function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current++ === 3) onReady();
  });
  return null;
}

export default function Scene(props: SceneProps) {
  const { clock, still, onReady, onFail, onPlayReady, asleep } = props;
  // Read once: this only ever runs in the browser, and swapping people mid-scene would be jarring.
  const [small] = useState(() => matchMedia("(pointer: coarse) and (max-width: 767px)").matches || innerWidth < 640);
  const [sharp, setSharp] = useState(true);
  useState(() => preloadPlayers(small));
  return (
    <Canvas
      shadows="percentage"
      frameloop={asleep ? "never" : "always"}
      dpr={sharp ? [1, small ? 1.5 : 1.75] : 1}
      camera={{ position: [0, 1.05, 7.8], fov: 36, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.CustomToneMapping;
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
    >
      <color attach="background" args={["#06070b"]} />
      <fog attach="fog" args={["#06070b", 14, 46]} />
      <PerformanceMonitor onDecline={() => setSharp(false)} />
      <Director {...props} />
      <Camera clock={clock} still={still} />
      <BallPath clock={clock} />
      <Suspense fallback={null}>
        <Arena clock={clock} small={small} still={still} />
        <Players clock={clock} small={small} onPlayReady={onPlayReady} />
        <Ball clock={clock} />
        <Impact clock={clock} />
        <Frozen clock={clock} small={small} />
        <Environment resolution={64} frames={1} environmentIntensity={0.25}>
          <Lightformer intensity={3} position={[0, 4, -8]} scale={[12, 1.6, 1]} color="#ffeccf" />
          <Lightformer intensity={0.8} position={[0, 8, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} color="#9fb6ff" />
        </Environment>
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
