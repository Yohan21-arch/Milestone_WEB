import {riding} from '../player/riding.ts'
import {basil,hasRider} from '../player/basil.js'
import {lampPool} from '../world/lamps.js'
import {hearths} from '../world/hearth.js'
import {worldTime,formatTime} from '../world/time.ts'
import {atmosphere} from '../world/atmosphere.js'
import {potion,campfires} from '../combat/survival.ts'
import {characters,warmMaps} from '../world/assets.js'
import {beastView} from '../combat/beastView.js'
import {combatOverlay} from '../combat/overlay'
import { residents } from "../npc/session";
import {wolfHomes,overlooks} from '../world/habitats.ts';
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
  warmMaps(gl);
  const fight = encounter(sim, env.solids, 'boar' in characters, wolfHomes);
  const wolves=fight.enemies.map(({w})=>{
    const view=wolfModel()
    view.root.userData.id=w.id
    scene.add(view.root)
    return {view,w,elapsed:0}
  })
  const pack=fight.beasts.map(e=>beastView(scene,e))
  const overlay=combatOverlay(scene,camera,fight)
  const impacts = impactFeedback(scene,gl.domElement,camera);
  let warm=false;
  const stop = useGame.subscribe((s, prev) => {
    if ((s.paused && !prev.paused) || (s.interaction && !prev.interaction)) fight.clear();
  });
  const envgen=new T.PMREMGenerator(gl), room=new RoomEnvironment(), envTex=envgen.fromScene(room,.08);scene.environment=envTex.texture;scene.environmentIntensity=.48;room.dispose();envgen.dispose();
  const village = residents(scene, camera, sim, fight.c, fight.clearPath, height, fight.beasts.length > 0, env.lights.fixtures.filter((f:{id:string})=>f.id==='lantern'));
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
  const posts=env.lights.fixtures.filter((f:{id:string})=>f.id==="lantern").map((f:{x:number;y:number;z:number})=>({x:f.x,z:f.z,y:f.y+1,w:.24,h:2,d:.24,round:true}))
  const ride=hasRider && "horse" in characters && hero.model.getObjectByName("Chest") ? riding(sim,fight.c,[...sim.obstacles,...posts],village.people) : null
  if(ride){village.connect(ride);sim.companion(ride.h)}
  const horse=ride?basil(scene,hero,ride,contactTex):null
  const flames=hearths(env.group)
  const lamps=lampPool(env.group,env.lights.sources)
  let time=worldTime()
  if(import.meta.env.DEV){
    const params=new URLSearchParams(location.search)
    const names:Record<string,number>={dawn:6,morning:8,midday:12,golden:17,sunset:18.25,midnight:0}
    const text=params.get('time')??'morning'
    const parts=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(text)
    const hour=parts? Number(parts[1])+Number(parts[2])/60:Object.hasOwn(names,text)?names[text]:8
    const rate=Number(params.get('speed')??1)
    time=worldTime(hour,Number.isFinite(rate)&&rate>=0&&rate<=600?rate:1)
  }
  let jumped=false
  useGame.setState({advanceTime(){
    if(!useGame.getState().paused || fight.c.inCombat || fight.c.attack || !fight.c.health)return
    time.advanceTwoHours()
    village.sync(time.hour)
    useGame.setState({clock:formatTime(time.hour)})
    jumped=true
  }})
  let resumed=false
  function visibility(){resumed=true}
  document.addEventListener('visibilitychange',visibility)
  const normal = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1);
  const fill = new T.HemisphereLight("#e0ecfc", "#bbab94", 1.42);
  const lightSky=atmosphere(scene,env,sun,fill)
  env.group.name = "Valley";
  sun.name = "Sun";
  shade.name = "GroundShadow";
  scene.add(env.group, hero.root, sun,sun.target, fill, shade);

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
      ride?.reset();horse?.reset();hero.reset();
      village.reset();
      fight.reset();
      for(const actor of wolves){actor.view.reset();actor.elapsed=0;actor.view.root.visible=false}
      for(const b of pack)b.reset()
      overlay.reset()
      if(import.meta.env.DEV){
        const home=fight.beasts[Number(new URLSearchParams(location.search).get("encounter"))-1]?.home
        if(home)sim.place(home.x,home.z+15.5)
        const stops={"basil":[27.53,58.65,-.14],"village":[0,24,0],"warden":[0,-15.8,0],"baker":[-6.4,32,1.84],"locals":[-2,16,.34],"forge":[-13,44,0.64],"market":[-153.5,66.4,3.12],"farm":[-67.7,84,1.23],"stable":[20.1,59.96,3.1],"camp":[-58.55,156.62,0.02],"range":[-38.6,166,1.68],"watch":[56,-153.4,0.18],"wolves":[-85,224,0],"boar":[-214.5,-28,0],"woods":[209.6,73,-0.06],"night":[-0.1,37,0]}
        const stop=new URLSearchParams(location.search).get("visit")
        if(stop&&Object.hasOwn(stops,stop)){
         const [x,z,yaw]=stops[stop as keyof typeof stops]
         sim.place(x,z)
         if(stop==="basil")sim.p.facing=.3
         Object.assign(actions.input,{yaw,pitch:.18,range:3.65})
        }
        const locationKey=new URLSearchParams(location.search).get("woods")
        if(locationKey && Object.hasOwn(overlooks,locationKey)){
          const [x,z]=overlooks[locationKey as keyof typeof overlooks]
          sim.place(x,z)
          Object.assign(actions.input,{yaw:0,pitch:.18,range:4.4})
        }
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
      const input=actions.read()
      const carried=ride?.tick(input)
      fight.tick(input,carried)
      if(ride?.h.mode==="mount"){
        const diff=ride.h.yaw-actions.input.yaw
        actions.input.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*.048
      }
      village.tick(DT,time.hour);
      balance -= DT;
    }
    const alpha = balance / DT;
    const pos = hero.root.position;
    pos.lerpVectors(p.prev, p.pos, alpha);
    pos.y -= center;
    const { c, w } = fight;
    if(!horse)hero.pose(p, dt, alpha, c);
    const busy=c.inCombat||!!c.attack
    if(s.inCombat!==busy)useGame.setState({inCombat:busy})
    impacts.step(c,dt);
    for(const actor of wolves){
      const {view,w}=actor
      const distance=Math.hypot(pos.x-w.x,pos.z-w.z)
      const entering=!view.root.visible
      view.root.visible=distance<65
      if(!view.root.visible)continue
      actor.elapsed+=dt
      if(!entering && distance>25 && actor.elapsed<.066)continue
      view.pose(w,actor.elapsed)
      view.lod(camera.position.distanceTo(view.root.position))
      actor.elapsed=0
    }
    const combatState = !c.health
      ? "Defeated"
      : ride?.mounted?"Riding":c.drinking?"Drinking":c.resting?"Resting":c.parry?"Parrying":c.broken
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
    time.step(delta,s.paused||snap,document.hidden||resumed)
    resumed=false
    const clock=time.animation
    const stamp=formatTime(time.hour)
    if(s.clock!==stamp)useGame.setState({clock:stamp})
    lightSky(time,quality)
    shade.visible=!ride?.seat
    shade.material.opacity = 0.56 / Math.max(1, 1 + pos.y - floor);
    const distance = orbit(pos, actions.input, dt, snap, fight.lock.current, !!c.resting,ride?.seat);
    camera.updateMatrixWorld();
    horse?.frame(camera,dt,p,alpha,c,!s.paused&&!s.atlas&&!s.interaction&&c.health>0,fight.clearPath)
    flames.update(clock,camera,quality)
    lamps.update(camera,quality,dt,clock,gl.domElement.height,jumped)
    for(const b of pack)b.frame(pos,camera,dt)
    overlay.frame(dt,pos,s.paused||s.atlas||!!s.interaction||!c.health);
    hero.root.visible = distance > 0.64;
    hero.lod(camera.position.distanceTo(pos));env.plants.update(camera,quality,snap,sun);env.land.update(camera,quality);env.peaks.position.copy(camera.position);env.sky.position.copy(camera.position);
    village.frame(dt,jumped);jumped=false;
    if(!warm){warm=true;gl.compile(scene,camera)}

    const heading = ((Math.round((-actions.input.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const scale=s.atlas?10:1, mx=Math.round(pos.x*scale)/scale,mz=Math.round(pos.z*scale)/scale;if(s.mx!==mx||s.mz!==mz)useGame.setState({mx,mz});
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
      document.removeEventListener('visibilitychange',visibility)
      useGame.setState({advanceTime:null,inCombat:false})
      horse?.close()
      flames.close()
      impacts.close();envTex.dispose();scene.environment=null;stop();
      village.close();
      actions.dispose();
      for(const {view} of wolves){scene.remove(view.root);view.close()}
      overlay.close()
      for(const b of pack)b.close()
      sim.dispose();
      scene.remove(env.group, hero.root, sun,sun.target, fill, shade);
      scene.fog = null;
      env.close();
      hero.close();
      shade.geometry.dispose();
      shade.material.dispose();contactTex.dispose();lamps.close();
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
