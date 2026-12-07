import * as T from "three";
import type { CombatState } from "../combat/encounter";
import { attacks, phase, rules } from "../combat/rules";
import type { Rig } from "./rig";

export function combatPose(r: Rig) {
  const grip = r.sides[1].grip,
    right = r.sides[1],
    left = r.sides[0];
  const finger = new T.Object3D();
  grip.add(finger);
  finger.rotation.x = 0.95;
  finger.position.set(0, 0.055, -0.085);
  const pos = new T.Vector3(),
    q = new T.Quaternion(),
    local = new T.Quaternion();
  const points = new Float32Array(18),
    geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(points, 3));
  const trail = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: 0xbce4df,
      opacity: 0.27,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  trail.name = "Sword trail";
  trail.frustumCulled = false;
  trail.visible = false;
  r.root.add(trail);
  const base = new T.Vector3(),
    tip = new T.Vector3(),
    lastBase = new T.Vector3(),
    lastTip = new T.Vector3();
  let blend = 0,
    guard = 0,
    fall = 0;
  function reset() {
    r.sheath.add(r.sword);
    r.sword.position.set(0, 0, 0);
    r.sword.quaternion.identity();
    blend = guard = fall = 0;
    trail.visible = false;
  }
  function apply(c: CombatState, dt: number, roll: number) {
    const t = c.equip ? 1 - c.equip / rules.equip : 0;
    const transfer = c.equip ? (c.armed ? 1 - t : t) : Number(c.armed);
    const reach = c.equip ? Math.sin(Math.PI * t) : 0;
    const smoothing = 1 - Math.exp(-16 * dt);
    blend += ((roll ? 0 : Math.max(transfer, reach)) - blend) * smoothing;
    guard += (Number(c.guard) - guard) * smoothing;
    fall += (Number(!c.health) - fall) * (1 - Math.exp(-6 * dt));
    const id = c.attack,
      d = id ? attacks[id] : null;
    let coil = 0,
      sweep = 0,
      power = 0;
    if (d) {
      const ease = (v: number) => {
        v = T.MathUtils.clamp(v, 0, 1);
        return v * v * (3 - 2 * v);
      };
      coil = ease(c.age / d.windup);
      sweep = ease((c.age - d.windup) / d.active);
      power = 1 - ease((c.age - d.windup - d.active) / d.recovery);
    }
    const sign = id === "reverse" ? -1 : 1;
    const cut = sign * (coil * 0.85 - sweep * 1.7) * power;
    const chop = id === "finish" ? coil * (1 - sweep) * 0.84 : 0;
    const thrust = id === "interrupt" || id === "gap" ? coil * power : 0;
    const recoil = c.hurt / 14,
      impact = c.impact / 12;
    right.arm.rotation.x += blend * (0.54 + 0.65 * guard + 0.6 * thrust + chop + 0.39 * power) + reach * 0.7;
    right.arm.rotation.y = -cut * 0.62 - guard * 0.43 - reach * 0.7;
    right.arm.rotation.z += blend * (0.21 + cut * 0.48 - guard * 0.45) - reach * 0.45;
    right.elbow.rotation.x +=
      blend * (0.7 + 0.42 * guard - 0.89 * sweep * power + 0.29 * impact) + reach * 0.6;
    right.hand.rotation.y = cut * 0.44;
    right.hand.rotation.z += blend * (-0.45 + guard * 0.99);
    left.arm.rotation.x += blend * (0.32 + 0.4 * guard - 0.22 * cut);
    left.elbow.rotation.x += blend * (0.41 + 0.23 * guard);
    r.spine.rotation.y += cut * 0.57 - reach * 0.35;
    r.hips.rotation.y += cut * 0.19;
    r.spine.rotation.x += recoil * 0.23 - impact * 0.1 - fall * 0.45;
    r.hips.position.y -= fall * 0.53;
    r.hips.rotation.z += fall * 1.12;
    if (transfer <= 0 || transfer >= 1) {
      const parent = transfer === 0 ? r.sheath : finger;
      if (r.sword.parent !== parent) parent.add(r.sword);
      r.sword.position.set(0, 0, 0);
      r.sword.quaternion.identity();
    } else {
      if (r.sword.parent !== r.sheath) r.sheath.add(r.sword);
      finger.getWorldPosition(pos);
      r.sheath.worldToLocal(pos);
      finger.getWorldQuaternion(q);
      r.sheath.getWorldQuaternion(local).invert();
      r.sword.position.copy(pos).multiplyScalar(transfer);
      r.sword.position.y += 0.48 * Math.sin(Math.PI * transfer);
      r.sword.quaternion.identity().slerp(local.multiply(q), transfer);
    }
    const active = Boolean(id && phase(id, c.age) === "active");
    if (active) {
      r.root.worldToLocal(r.sword.localToWorld(base.set(0, -0.3, 0)));
      r.root.worldToLocal(r.sword.localToWorld(tip.set(0, -0.815, 0)));
      if (!trail.visible) {
        lastBase.copy(base);
        lastTip.copy(tip);
      }
      lastBase.toArray(points, 0);
      lastTip.toArray(points, 3);
      tip.toArray(points, 6);
      lastBase.toArray(points, 9);
      tip.toArray(points, 12);
      base.toArray(points, 15);
      geo.attributes.position.needsUpdate = true;
      lastBase.copy(base);
      lastTip.copy(tip);
    }
    trail.visible = active;
  }
  return { apply, reset };
}
