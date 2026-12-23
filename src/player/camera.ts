import {bearing,type Point} from '../combat/rules.ts'
import {turn} from '../combat/target.ts'
import {height} from '../world/land.ts'
import * as T from "three";
import type { Simulation } from "../core/simulation";
export function follow(sim: Simulation, camera: T.Camera) {
  const anchor = new T.Vector3(),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    aim = new T.Vector3();
  let distance = 0,focus=0,seated=0;
  return (pos: T.Vector3, view: { pitch: number; yaw: number; range: number }, dt: number, snap: boolean, target:Point|null=null,resting=false,riding=0) => {
    focus=snap?0:T.MathUtils.damp(focus,Number(!!target),9,dt)
    if(target){
      const d=Math.hypot(target.x-pos.x,target.z-pos.z)
      const aim=bearing(pos,target)+.16
      const pitch=T.MathUtils.clamp(Math.atan2(pos.y+.76-height(target.x,target.z),d)+.085,.035,.48)
      const step=turn(view.yaw,aim,Math.PI)-view.yaw
      view.yaw+=T.MathUtils.clamp(step*(1-Math.exp(-10*dt)),-dt*4.7,dt*4.7)
      view.pitch=T.MathUtils.damp(view.pitch,pitch,8,dt)
    }
    seated=snap?0:T.MathUtils.damp(seated,Number(resting),8,dt)
    const y = pos.y + 1.52 - .41*seated + .67*riding;
    // Keep the sweep origin inside the capsule even during a fast descent.
    anchor.set(
      pos.x,
      snap ? y : T.MathUtils.clamp(T.MathUtils.damp(anchor.y, y, 17, dt), y - 0.22, y + 0.09),
      pos.z,
    );
    dir.setFromSphericalCoords(1, Math.PI / 2 - view.pitch, view.yaw);
    side.set(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
    dir.addScaledVector(side, 0.155+.135*focus).normalize();
    const safe = sim.clearance(anchor, dir, view.range+focus*.57+1.65*riding);
    distance = snap ? safe : Math.min(safe, T.MathUtils.damp(distance, safe, 10, dt));
    camera.position.copy(anchor).addScaledVector(dir, distance);
    camera.lookAt(aim.copy(anchor).addScaledVector(side, distance * (0.153+.125*focus)));
    return distance;
  };
}
