import { useEffect, useRef } from "react";
import { type RootState, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { valley } from "../world/valley";
import { dispose } from "../world/batch";
import { height } from "../world/land";
import { character } from "../player/character";
import { follow } from "../player/camera";
import { controls } from "./input";
import { simulate, center, DT } from "./simulation";
import { useGame, presets, type Quality } from "./state";

function session({ scene, camera, gl }: RootState) {
  const env = valley(),
    sim = simulate(env.solids),
    hero = character();
  const actions = controls(gl.domElement),
    orbit = follow(sim, camera);
  const sun = new T.DirectionalLight("#ffe0ae", 2.28);
  sun.position.set(-39, 48, 25);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, bottom: -52, top: 52, near: 1, far: 145 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.028;
  sun.shadow.autoUpdate = false;
  const shade = new T.Mesh(
    new T.CircleGeometry(0.54, 20),
    new T.MeshBasicMaterial({ color: 0x341d28, transparent: true, depthWrite: false }),
  );
  const normal = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1);
  const fill = new T.HemisphereLight("#ffefec", "#c0bed4", 1.65);
  env.group.name = "Valley";
  sun.name = "Sun";
  shade.name = "GroundShadow";
  scene.add(env.group, hero.root, sun, fill, shade);
  let quality: Quality | undefined;
  let revision = -1,
    balance = 0,
    frames = 0,
    seconds = 0;
  function frame(delta: number) {
    const s = useGame.getState(),
      p = sim.p;
    if (quality !== s.quality) {
      quality = s.quality;
      const { map, detail, far } = presets[quality];
      camera.far = far;
      camera.updateProjectionMatrix();
      scene.fog = new T.FogExp2("#ced8db", quality === "Low" ? 0.012 : 0.0105);
      for (const o of env.group.children) o.visible = (o.userData.detail ?? 0) <= detail;
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(map, map);
      sun.shadow.needsUpdate = true;
    }
    const snap = revision !== s.restart;
    if (snap) {
      sim.reset();
      hero.reset();
      for (let i = 0; i < 10; i++)
        sim.tick({ forward: 0, right: 0, jump: false, dodge: false, sprint: false, yaw: 0 });
      revision = s.restart;
      balance = 0;
    }
    const dt = s.paused || snap ? 0 : Math.min(0.12, delta);
    balance += dt;
    while (balance >= DT) {
      sim.tick(actions.read());
      balance -= DT;
    }
    const alpha = balance / DT;
    const pos = hero.root.position;
    pos.lerpVectors(p.prev, p.pos, alpha);
    pos.y -= center;
    hero.pose(p, dt, alpha);
    const floor = height(pos.x, pos.z);
    normal
      .set((floor - height(pos.x + 0.1, pos.z)) * 10, 1, (floor - height(pos.x, pos.z + 0.1)) * 10)
      .normalize();
    shade.quaternion.setFromUnitVectors(axis, normal);
    shade.position.set(pos.x, floor + 0.026, pos.z);
    shade.material.opacity = 0.29 / Math.max(1, 1 + pos.y - floor);
    const distance = orbit(pos, actions.input, dt, snap);
    hero.root.visible = distance > 0.64;
    env.sky.position.copy(camera.position);
    const heading = ((Math.round((-actions.input.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const stamina = Math.round(p.stamina);
    if (s.stamina !== stamina || s.heading !== heading) useGame.setState({ stamina, heading });
    frames++;
    seconds += delta;
    if (seconds >= 0.65) {
      const { render, memory } = gl.info;
      if (s.showFPS)
        useGame.setState({
          fps: Math.round(frames / seconds),
          stats: import.meta.env.DEV
            ? `${render.calls} draws · ${memory.geometries} geometries · ${memory.textures} textures`
            : "",
        });
      frames = seconds = 0;
    }
    if (import.meta.env.DEV) {
      Object.assign(gl.domElement.dataset, {
        probe: JSON.stringify({
          pos: p.pos,
          ground: p.ground,
          roll: p.roll,
          distance,
          view: actions.input,
          far: camera.far,
          map: sun.shadow.mapSize.x,
          draws: gl.info.render.calls,
          geos: gl.info.memory.geometries,
        }),
      });
    }
  }
  return {
    frame,
    close() {
      actions.dispose();
      sim.dispose();
      scene.remove(env.group, hero.root, sun, fill, shade);
      scene.fog = null;
      dispose(env.group);
      hero.close();
      env.map.dispose();
      shade.geometry.dispose();
      shade.material.dispose();
      sun.dispose();
    },
  };
}
export function Scene() {
  const get = useThree((s) => s.get);
  const loop = useRef<ReturnType<typeof session> | null>(null);
  useEffect(() => {
    const active = session(get());
    loop.current = active;
    return () => {
      loop.current = null;
      active.close();
    };
  }, [get]);
  useFrame((_, dt) => loop.current?.frame(dt));
  return null;
}
