"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { createFingers, type HandLayer } from "./fingers";
import { HIM, SHOOTER, eyesAt } from "./play";
import { COUNTDOWN, rolesFor, type Clock, type Role } from "./timeline";

const url = (id: string) => `/intro/${id}.glb`;
const MOVES = url("moves");
const PLAY = url("play");
/** Hip height of the body the movements were made for, in metres. */
const HIP = 1.0787;

export const preloadPlayers = (small: boolean) =>
  useGLTF.preload([MOVES, ...rolesFor(small).map((r) => url(r.id))], false, true);

type Layer = Role["tracks"][number] & { action: THREE.AnimationAction; length: number };

const middle = new THREE.Vector3();

/** Takes away the skin under his sleeve around the elbow, which would show through it when the arm bends. */
function openElbow(o: THREE.SkinnedMesh) {
  const bone = o.skeleton.bones.findIndex((b) => b.name === "RightForeArm");
  const { index, attributes } = o.geometry;
  if (bone < 0 || !index || o.userData.opened) return;
  o.userData.opened = true;
  const at = new THREE.Vector3();
  const size = new THREE.Vector3().setFromMatrixScale(o.skeleton.bones[bone].matrixWorld).x || 1;
  const under = Array.from({ length: attributes.position.count }, (_, i) => {
    at.fromBufferAttribute(attributes.position, i).applyMatrix4(o.bindMatrix).applyMatrix4(o.skeleton.boneInverses[bone]);
    return at.length() * size < 0.12;
  });
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (!face.every((v) => under[v])) kept.push(...face);
  }
  o.geometry.setIndex(kept);
}

function Player({ role, clock, play }: { role: Role; clock: Clock; play: THREE.AnimationClip[] | null }) {
  const { scene } = useGLTF(url(role.id), false, true);
  const { animations } = useGLTF(MOVES, false, true);

  const rig = useMemo(() => {
    scene.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return;
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material as THREE.MeshStandardMaterial;
      if (m.map) m.map.anisotropy = 8;
      if (m.name === "skin" && role.id === HIM) openElbow(o);
    });
    const hips = scene.getObjectByName("Hips");
    const scale = (hips?.position.y ?? HIP) / HIP;
    const mixer = new THREE.AnimationMixer(scene);
    const layers: Layer[] = role.tracks.map((t) => {
      const found = THREE.AnimationClip.findByName(animations, t.clip);
      if (!found) throw new Error(`Missing movement: ${t.clip}`);
      const clip = found.clone();
      for (const k of clip.tracks) if (k.name.endsWith(".position")) k.values = k.values.map((v) => v * scale);
      const action = mixer.clipAction(clip);
      return { ...t, action, length: clip.duration };
    });
    const seed = [...role.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973;
    const hands: HandLayer[] = layers.map((l) => ({ clip: l.clip, weight: 0, time: 0 }));
    return { mixer, scale, layers, hands, moveFingers: createFingers(scene, seed), head: scene.getObjectByName("Head"), neck: scene.getObjectByName("Neck") };
  }, [scene, animations, role]);

  useEffect(() => {
    for (const { action } of rig.layers) {
      action.play();
      action.paused = true;
    }
    return () => void rig.mixer.stopAllAction();
  }, [rig]);

  /** The whole possession is one long movement, so there is nothing to blend. */
  const game = useMemo(() => {
    const load = (name: string) => {
      const found = play && THREE.AnimationClip.findByName(play, name);
      if (!found) return null;
      const clip = found.clone();
      for (const k of clip.tracks) if (k.name.endsWith(".position")) k.values = k.values.map((v) => v * rig.scale);
      return rig.mixer.clipAction(clip);
    };
    const action = load(`play_${role.id}`);
    // The shooter also carries the ball up to his eyes. That one runs on the handoff, not the clock.
    return action && { action, bring: load(`bring_${role.id}`), hand: [{ clip: action.getClip().name, weight: 1, time: 0 }] as HandLayer[] };
  }, [play, role, rig]);

  useEffect(() => {
    for (const action of game ? [game.action, game.bring] : []) {
      if (!action) continue;
      action.play();
      action.paused = true;
      action.enabled = false;
    }
  }, [game]);

  useFrame(({ camera }) => {
    const playing = clock.game >= 0 && !!game;
    const bringing = playing && !!game.bring && clock.close > 0;
    if (game) {
      game.action.enabled = playing && !bringing;
      game.action.setEffectiveWeight(playing && !bringing ? 1 : 0);
      if (game.bring) {
        game.bring.enabled = bringing;
        game.bring.setEffectiveWeight(bringing ? 1 : 0);
        game.bring.time = Math.min(clock.close, 0.999);
      }
    }
    // Whoever is looking cannot see his own head. It goes when the camera is about to be inside it.
    if (rig.head && (role.id === SHOOTER || role.id === HIM)) {
      const near = playing && (role.id === HIM ? clock.game > 22.9 && camera.position.distanceTo(rig.head.getWorldPosition(middle)) < 0.5 : eyesAt(clock.game) > 0.55);
      rig.head.scale.setScalar(near ? 0.001 : 1);
      // The neck goes down into the collar too, or slivers of it cross the view when he leans in.
      rig.neck?.scale.setScalar(near && role.id === HIM ? 0.001 : 1);
    }
    if (playing) {
      for (const l of rig.layers) l.action.enabled = false;
      game.action.time = Math.min(clock.game, game.action.getClip().duration - 0.001);
      game.hand[0].time = clock.game;
      rig.mixer.update(0);
      rig.moveFingers(game.hand, COUNTDOWN + clock.game, clock.ball);
      return;
    }
    // Weights come straight from the clock, so any moment can be shown at any time.
    let left = 1;
    for (let i = rig.layers.length - 1; i >= 0; i--) {
      const l = rig.layers[i];
      const now = l.on === "count" ? clock.count : clock.play;
      const since = now - l.at;
      const on = i === 0 ? 1 : l.on === "play" && clock.play < 0 ? 0 : THREE.MathUtils.smoothstep(since, 0, l.fade);
      const w = left * on;
      left -= w;
      l.action.enabled = w > 0;
      l.action.setEffectiveWeight(w);
      const t = Math.max(0, since * (l.rate ?? 1));
      l.action.time = l.loop ? t % l.length : Math.min(t, l.length - 0.001);
      rig.hands[i].weight = w;
      rig.hands[i].time = l.action.time;
    }
    rig.mixer.update(0);
    // Slows and freezes with the play.
    rig.moveFingers(rig.hands, Math.min(clock.count, COUNTDOWN) + Math.max(0, clock.play), clock.ball);
  }, -1);

  return (
    <group position={role.position} rotation-y={role.yaw}>
      <primitive object={scene} />
    </group>
  );
}

/** Arrives after the opener is already on screen. */
function PlayMoves({ onLoad }: { onLoad: (clips: THREE.AnimationClip[]) => void }) {
  const { animations } = useGLTF(PLAY, false, true);
  useEffect(() => onLoad(animations), [animations, onLoad]);
  return null;
}

export function Players({ clock, small, onPlayReady }: { clock: Clock; small: boolean; onPlayReady: () => void }) {
  const [play, setPlay] = useState<THREE.AnimationClip[] | null>(null);
  const [early] = useState(() => rolesFor(small));
  const late = rolesFor(small, true).filter((r) => !early.includes(r));
  useEffect(() => {
    if (play) onPlayReady();
  }, [play, onPlayReady]);
  return (
    <>
      {early.map((role) => (
        <Player key={role.id} role={role} clock={clock} play={play} />
      ))}
      <Suspense fallback={null}>
        {/* The four people a phone never sees in the opener. */}
        {late.map((role) => (
          <Player key={role.id} role={role} clock={clock} play={play} />
        ))}
        <PlayMoves onLoad={setPlay} />
      </Suspense>
    </>
  );
}
