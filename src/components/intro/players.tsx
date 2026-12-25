"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { createFingers, type HandLayer } from "./fingers";
import { COUNTDOWN, rolesFor, type Clock, type Role } from "./timeline";

const url = (id: string) => `/intro/${id}.glb`;
const MOVES = url("moves");
/** Hip height of the body the movements were made for, in metres. */
const HIP = 1.0787;

export const preloadPlayers = (small: boolean) =>
  useGLTF.preload([MOVES, ...rolesFor(small).map((r) => url(r.id))], false, true);

type Layer = Role["tracks"][number] & { action: THREE.AnimationAction; length: number };

function Player({ role, clock }: { role: Role; clock: Clock }) {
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
    return { mixer, layers, hands, moveFingers: createFingers(scene, seed) };
  }, [scene, animations, role]);

  useEffect(() => {
    for (const { action } of rig.layers) {
      action.play();
      action.paused = true;
    }
    return () => void rig.mixer.stopAllAction();
  }, [rig]);

  useFrame(() => {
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
    rig.moveFingers(rig.hands, Math.min(clock.count, COUNTDOWN) + Math.max(0, clock.play));
  }, -1);

  return (
    <group position={role.position} rotation-y={role.yaw}>
      <primitive object={scene} />
    </group>
  );
}

export function Players({ clock, small }: { clock: Clock; small: boolean }) {
  return rolesFor(small).map((role) => <Player key={role.id} role={role} clock={clock} />);
}
