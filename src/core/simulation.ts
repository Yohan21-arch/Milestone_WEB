import R from "@dimforge/rapier3d-compat";
import { height, terrain, type Solid } from "../world/land.ts";
export const DT = 1 / 60;
export const center = 0.9;
export type Action = {
  yaw: number;
  forward: number;
  right: number;
  sprint: boolean;
  jump: boolean;
  dodge: boolean;
};
export function simulate(solids: Solid[]) {
  const world = new R.World({ x: 0, y: -22, z: 0 });
  world.timestep = DT;
  const land = terrain();
  world.createCollider(
    R.ColliderDesc.trimesh(land.positions, land.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES),
  );
  for (const { x, y, z, w, h, d, round } of solids) {
    const desc = round ? R.ColliderDesc.cylinder(h / 2, w / 2) : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2);
    world.createCollider(desc.setTranslation(x, y, z));
  }
  const spawn = { x: 0, y: height(0, 24) + center + 0.06, z: 24 };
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
    Object.assign(p, initial);
    body.setTranslation(spawn, true);
    body.setNextKinematicTranslation(spawn);
    world.step();
  }
  function tick(a: Action, drive = 0) {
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
      const speed = size ? (sprint ? 7 : 3.6) : 0;
      const gain = 1 - Math.exp(-DT * (p.ground ? 14 : 5));
      p.vx += (-Math.sin(angle) * speed - p.vx) * gain;
      p.vz += (-Math.cos(angle) * speed - p.vz) * gain;
      if (size) p.facing += Math.atan2(Math.sin(angle - p.facing), Math.cos(angle - p.facing)) * 0.24;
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
