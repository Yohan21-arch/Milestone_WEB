import {potion,campfires} from '../combat/survival.ts'
import {characters} from '../world/assets.js'
import {beastView} from '../combat/beastView.js'
import {combatOverlay} from '../combat/overlay'
import { residents } from "../npc/session";
import {wolves} from '../world/region.js';
import { useEffect, useRef } from "react";
import { type RootState, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { valley } from "../world/valley";
import { supportField } from "../player/grounding.js";
import { impactFeedback } from "../combat/feedback";
import { encounter } from "../combat/encounter";
import {labHero as character,labWolf as wolfModel} from "../player/labActors.js";

import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

import { follow } from "../player/camera";
import { controls } from "./input";
import { simulate, center, DT } from "./simulation";
import { useGame, presets, type Quality } from "./state";

function session({ scene, camera, gl }: RootState) {
  const env = valley(),
    sim = simulate(env.solids),
    height = supportField(env.solids),
    hero = character(height);
  gl.initTexture(env.land.map);
  const fight = encounter(sim, env.solids, 'boar' in characters),
    wolf = wolfModel();
  for(const [x,z] of wolves)fight.addEnemy(x,z);
  const pack=fight.beasts.map(e=>beastView(scene,e))
  const overlay=combatOverlay(scene,camera,fight)
  const impacts = impactFeedback(scene,gl.domElement,camera);
  let warm=false;
  const stop = useGame.subscribe((s, prev) => {
    if ((s.paused && !prev.paused) || (s.interaction && !prev.interaction)) fight.clear();
  });
  const envgen=new T.PMREMGenerator(gl), room=new RoomEnvironment(), envTex=envgen.fromScene(room,.08);scene.environment=envTex.texture;scene.environmentIntensity=.48;room.dispose();envgen.dispose();
  const village = residents(scene, camera, sim, fight.c, fight.clearPath, height, fight.beasts.length > 0);
  const actions = controls(gl.domElement, village.open),
    orbit = follow(sim, camera);
  const sun = new T.DirectionalLight("#ffe4bb", 2.12);
  sun.position.set(-39, 48, 25);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, bottom: -52, top: 52, near: 1, far: 145 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.028;
  sun.shadow.autoUpdate = false;
  sun.shadow.camera.layers.enable(1);sun.layers.enable(1);
  const shade = new T.Mesh(
    new T.CircleGeometry(0.54, 20),
    new T.MeshBasicMaterial({ color: 0x341d28, transparent: true, depthWrite: false }),
  );
  // Feather the contact patch rather than rendering a hard disk.
  const bytes=new Uint8Array(64*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<64;i++)bytes.set([255,255,255,Math.round(255*Math.max(0,1-((i-31.5)**2+(j-31.5)**2)/1024)**1.4)],4*(j*64+i))
  const contactTex=new T.DataTexture(bytes,64,64)
  contactTex.magFilter=T.LinearFilter;contactTex.needsUpdate=true;shade.material.map=contactTex
  const fire=new T.PointLight(0xff933b,0,4)
  fire.position.set(-58,height(-58,155)+.63,155)
  env.group.add(fire)
  let clock=0
  const normal = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1);
  const fill = new T.HemisphereLight("#e0ecfc", "#bbab94", 1.42);
  env.group.name = "Valley";
  sun.name = "Sun";
  shade.name = "GroundShadow";
  scene.add(env.group, hero.root, sun,sun.target, fill, shade, wolf.root);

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
      const { map, far } = presets[quality];
      camera.far = far;
      camera.updateProjectionMatrix();
      scene.fog = new T.FogExp2("#cdd5d8", quality === "Low" ? 0.013 : 0.0113);

      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(map, map);
      sun.shadow.needsUpdate = true;
    }
    const snap = revision !== s.restart;
    if (snap) {
      sim.reset();
      hero.reset();
      village.reset();
      fight.reset();
      wolf.reset();
      for(const b of pack)b.reset()
      overlay.reset()
      if(import.meta.env.DEV){
        const home=fight.beasts[Number(new URLSearchParams(location.search).get("encounter"))-1]?.home
        if(home)sim.place(home.x,home.z+15.5)
        if(new URLSearchParams(location.search).has('camp')){
          const fire=campfires[0]
          sim.place(fire.x-.6,fire.z+2.15)
          Object.assign(actions.input,{yaw:-.33,pitch:.24,range:4.1})
          fight.c.health=45
          sim.p.stamina=32
          sim.p.rest=300
        }
      }
      for (let i = 0; i < 10; i++)
        sim.tick({ forward: 0, right: 0, jump: false, dodge: false, sprint: false, yaw: 0 });
      revision = s.restart;
      balance = 0;
    }
    const dt = s.paused || snap ? 0 : Math.min(0.12, delta);
    balance += dt;
    while (balance >= DT) {
      fight.tick(actions.read());
      village.tick(DT);
      balance -= DT;
    }
    const alpha = balance / DT;
    const pos = hero.root.position;
    pos.lerpVectors(p.prev, p.pos, alpha);
    pos.y -= center;
    const { c, w } = fight;
    hero.pose(p, dt, alpha, c);
    impacts.step(c,dt);
    wolf.root.visible=Math.hypot(pos.x-w.x,pos.z-w.z)<65;if(wolf.root.visible)wolf.pose(w,dt);
    const combatState = !c.health
      ? "Defeated"
      : c.drinking?"Drinking":c.resting?"Resting":c.parry?"Parrying":c.broken
        ? "Guard broken"
        : c.equip
          ? c.armed
            ? "Sheathing"
            : "Drawing"
          : (c.attack ?? (c.guard ? "Blocking" : c.armed ? "Armed" : "Sheathed"));
    Object.assign(hero.root.userData, {
      combat: combatState,
      age: c.age,
      feedback: c.notice ? c.feedback : "",
      swings: c.swings,
      hits: c.hits,
      bites: c.bites,
      blocks: c.blocks,
      evades: c.evades,
      interrupts: c.interrupts,
    });
    const gap = Math.ceil(c.gap / 60),
      interrupt = Math.ceil(c.interrupt / 60),
      feedback = c.notice ? c.feedback : "";
    if (
      s.health !== c.health ||
      s.potions!==c.potions||s.drinkProgress!==Math.round(c.drinking*100/potion.duration)||s.parryCooldown!==Math.ceil(c.parryCooldown/6)||
      s.wolfHealth !== w.health ||
      s.wolfMode !== w.mode ||
      s.combatState !== combatState ||
      s.gap !== gap ||
      s.interrupt !== interrupt ||
      s.feedback !== feedback
    ) {
      useGame.setState({
        health: c.health,
        potions:c.potions,drinkProgress:Math.round(c.drinking*100/potion.duration),parryCooldown:Math.ceil(c.parryCooldown/6),
        wolfHealth: w.health,
        wolfMode: w.mode,
        combatState,
        gap,
        interrupt,
        feedback,
      });
      if (!c.health && document.pointerLockElement) document.exitPointerLock();
    }
    const floor = height(pos.x, pos.z);
    normal
      .set((floor - height(pos.x + 0.1, pos.z)) * 10, 1, (floor - height(pos.x, pos.z + 0.1)) * 10)
      .normalize();
    shade.quaternion.setFromUnitVectors(axis, normal);
    shade.position.set(pos.x, floor + 0.026, pos.z);
    clock+=dt
    const camp=pos.z>120
    if(camp)fire.position.set(-58,height(-58,155)+.63,155)
    else fire.position.set(5.08,height(3.8,35.1)+1.03,35.24)
    fire.intensity=quality!=='Low'&&fire.position.distanceToSquared(pos)<324?2.4+.28*Math.sin(clock*11)+.14*Math.cos(clock*23):0
    shade.material.opacity = 0.56 / Math.max(1, 1 + pos.y - floor);
    const distance = orbit(pos, actions.input, dt, snap, fight.lock.current, !!c.resting);
    camera.updateMatrixWorld();
    for(const b of pack)b.frame(pos,camera,dt)
    overlay.frame(dt,pos,s.paused||s.atlas||!!s.interaction||!c.health);
    hero.root.visible = distance > 0.64;
    hero.lod(camera.position.distanceTo(pos));wolf.lod(camera.position.distanceTo(wolf.root.position));env.plants.update(camera,quality,snap,sun);env.land.update(camera,quality);env.peaks.position.copy(camera.position);env.sky.position.copy(camera.position);
    village.frame(dt);
    if(!warm){warm=true;gl.compile(scene,camera)}

    const heading = ((Math.round((-actions.input.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const mx=Math.round(pos.x),mz=Math.round(pos.z);if(s.mx!==mx||s.mz!==mz)useGame.setState({mx,mz});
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
      impacts.close();envTex.dispose();scene.environment=null;stop();
      village.close();
      actions.dispose();
      wolf.close();
      overlay.close()
      for(const b of pack)b.close()
      sim.dispose();
      scene.remove(env.group, hero.root, sun,sun.target, fill, shade, wolf.root);
      scene.fog = null;
      env.close();
      hero.close();
      shade.geometry.dispose();
      shade.material.dispose();contactTex.dispose();fire.dispose();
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
