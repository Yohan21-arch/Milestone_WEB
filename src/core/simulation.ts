import R from "@dimforge/rapier3d-compat";
import { height, field, type Solid } from "../world/land.ts";
export const DT = 1 / 60;
export const center = 0.9;
export type Action = {
  yaw: number;
  forward: number;
  right: number;
  sprint: boolean;
  walk?: boolean;
  faceTarget?: boolean;
  jump: boolean;
  dodge: boolean;
};
export function simulate(solids: Solid[]) {
  const world = new R.World({ x: 0, y: -22, z: 0 });
  world.timestep = DT;
  world.createCollider(R.ColliderDesc.heightfield(512,512,field,{x:512,y:1,z:512},R.HeightFieldFlags.FIX_INTERNAL_EDGES));

  // Only local proxies enter Rapier. Keep every collider descriptor and the full ground.
  // Expand by each footprint's radius so rail ends and the four perimeter faces are never missed.
  const cells=new Map<number,{x:number,z:number,r:number,items:Solid[],live:R.Collider[]}>()
  // Only solid work surfaces block the player. Keep line of sight over the counters.
  const stationBoxes: Solid[] = [
    {x:5.09,z:34.98,y:height(3.8,35.1)+1.39,w:1.27,h:2.98,d:1.06,round:false},
    {x:3.72,z:35.86,y:height(3.8,35.1)+.37,w:.58,h:.79,d:.33,round:false},
    {x:-163.25,z:69.03,y:height(-163.25,68.2)+.36,w:1.17,h:.82,d:.65,round:false}
  ]
  for(const s of [...solids,...stationBoxes]){
    const a=Math.floor(s.x/24),b=Math.floor(s.z/24),k=a+b*64
    if(!cells.has(k))cells.set(k,{x:24*a+12,z:24*b+12,r:0,items:[],live:[]})
    const bin=cells.get(k)!
    bin.items.push(s)
    bin.r=Math.max(bin.r,Math.hypot(s.x-bin.x,s.z-bin.z)+Math.hypot(s.w,s.d)/2)
  }
  let cx=Infinity,cz=Infinity
  function focus(x:number,z:number){
    if((cx-x)**2+(cz-z)**2<12**2)return
    cx=x;cz=z
    for(const bin of cells.values()){
      const d=Math.hypot(x-bin.x,z-bin.z)-bin.r
      if(d<=28&&!bin.live.length)for(const s of bin.items)bin.live.push(add(s))
      if(d>37&&bin.live.length){for(const c of bin.live)world.removeCollider(c,false);bin.live.length=0}
    }
  }
  function add(solid:Solid){
    const {x,y,z,w,h,d,round}=solid;
    if(solid.vertices && solid.triangles){return world.createCollider(R.ColliderDesc.trimesh(new Float32Array(solid.vertices.flat()),new Uint32Array(solid.triangles.flat())).setTranslation(x,y,z));}
    if(solid.capsule){return world.createCollider(R.ColliderDesc.capsule(1.83,.42).setRotation({x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2}).setTranslation(x,y,z));}
    const desc = round ? R.ColliderDesc.cylinder(h / 2, w / 2) : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2);
    return world.createCollider(desc.setRotation({x:0,y:Math.sin((solid.yaw??0)/2),z:0,w:Math.cos((solid.yaw??0)/2)}).setTranslation(x, y, z));
  }
  const spawn = { x: 0, y: height(0, 24) + center + 0.06, z: 24 };
  focus(spawn.x,spawn.z);
  const body = world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z),
  );
  const shape = world.createCollider(R.ColliderDesc.capsule(0.56, 0.34), body);
  const motor = world.createCharacterController(0.014);
  motor.enableSnapToGround(0.24);
  motor.setMaxSlopeClimbAngle(Math.PI / 4);
  const initial = {
    pos: spawn,
    prev: spawn,
    vx: 0,
    vy: 0,
    vz: 0,
    ground: false,
    facing: 0,
    stamina: 100,
    roll: 0,
    cooldown: 0,
    rest: 0,
    exhausted: false,
    speed: 0,
  };
  const p = { ...initial };
  const lens = new R.Ball(0.18);
  world.step();
  function reset() {
    focus(spawn.x,spawn.z);Object.assign(p, initial);
    body.setTranslation(spawn, true);
    body.setNextKinematicTranslation(spawn);
    world.step();
  }
  function tick(a: Action, drive = 0, blockers?: readonly {x:number;z:number;health:number;radius:number}[]) {
    focus(p.pos.x,p.pos.z);
    const size = Math.hypot(a.forward, a.right);
    const angle = size ? a.yaw + Math.atan2(-a.right, a.forward) : p.facing;
    p.cooldown = Math.max(0, p.cooldown - 1);
    if (p.ground && a.dodge && p.cooldown === 0 && p.stamina >= 24) {
      p.roll = 30;
      p.cooldown = 60;
      p.stamina -= 24;
      p.facing = angle;
    }
    if (a.jump && p.ground && !p.roll) {
      p.vy = 7.5;
      p.ground = false;
    }
    if (!a.sprint || p.stamina >= 30) p.exhausted = false;
    const sprint = a.sprint && size > 0 && !p.roll && !p.exhausted && p.stamina > 0;
    if (sprint) {
      p.stamina = Math.max(0, p.stamina - DT * 16);
      if (!p.stamina) p.exhausted = true;
    }
    if (sprint || p.roll) p.rest = 42;
    else if (p.rest > 0) p.rest--;
    else p.stamina = Math.min(100, p.stamina + DT * 22);
    if (p.roll) {
      const speed = 4 + 5 * Math.sin((Math.PI * p.roll) / 30);
      p.vx = -Math.sin(p.facing) * speed;
      p.vz = -Math.cos(p.facing) * speed;
      p.roll--;
    } else {
      const speed = size ? (sprint ? 7 : a.walk ? 1.2 : 3.6) : 0;
      const gain = 1 - Math.exp(-DT * (p.ground ? 14 : 5));
      p.vx += (-Math.sin(angle) * speed - p.vx) * gain;
      p.vz += (-Math.cos(angle) * speed - p.vz) * gain;
      if (size && !a.faceTarget) p.facing += Math.atan2(Math.sin(angle - p.facing), Math.cos(angle - p.facing)) * 0.24;
    }
    if (drive > 0) {
      p.vx = -Math.sin(p.facing) * drive;
      p.vz = -Math.cos(p.facing) * drive;
    }
    if (p.ground && !size && !p.roll && Math.hypot(p.vx, p.vz) < 0.015) {
      p.prev = p.pos;
      p.speed = p.vx = p.vz = 0;
      return;
    }
    p.vy = Math.max(-28, p.vy - 22 * DT);
    // Remove inward velocity at a moving body while keeping tangential motion.
    if(blockers) for(const b of blockers){
      if(!b.health) continue
      const dx=p.pos.x-b.x,dz=p.pos.z-b.z,d=Math.hypot(dx,dz)
      if(d>0 && d<b.radius+.7){
        const inward=(p.vx*dx+p.vz*dz)/d, gap=Math.max(0,d-b.radius-.45)
        if(inward < -gap/DT){
          p.vx-=dx/d*(inward+gap/DT)
          p.vz-=dz/d*(inward+gap/DT)
        }
      }
    }
    motor.computeColliderMovement(shape, { x: p.vx * DT, y: p.vy * DT, z: p.vz * DT });
    const move = motor.computedMovement();
    p.ground = motor.computedGrounded() && p.vy <= 0;
    if (p.ground || (p.vy > 0 && move.y < 0.001)) p.vy = 0;
    p.prev = p.pos;
    p.speed = Math.hypot(move.x, move.z) / DT;
    body.setNextKinematicTranslation({ x: p.pos.x + move.x, y: p.pos.y + move.y, z: p.pos.z + move.z });
    world.step();
    p.pos = body.translation();
    if (p.pos.y < -10) reset();
  }
  return {
    p,
    tick,
    reset,
    place(x:number,z:number){focus(x,z);const at={x,z,y:height(x,z)+center+.04};Object.assign(p,{pos:at,prev:at,ground:false,vy:0,vx:0,vz:0});body.setTranslation(at,true);body.setNextKinematicTranslation(at);world.step()},
    dispose: () => world.free(),
    clearance(origin: R.Vector, dir: R.Vector, length: number) {
      const hit = world.castShape(
        origin,
        { x: 0, y: 0, z: 0, w: 1 },
        dir,
        lens,
        0,
        length,
        true,
        undefined,
        undefined,
        shape,
      );
      return hit ? Math.max(0.01, hit.time_of_impact - 0.02) : length;
    },
  };
}
export type Simulation = ReturnType<typeof simulate>;
