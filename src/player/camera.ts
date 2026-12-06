import * as T from "three";
import type { Simulation } from "../core/simulation";
export function follow(sim: Simulation, camera: T.Camera) {
  const anchor = new T.Vector3(),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    aim = new T.Vector3();
  let distance = 0;
  return (pos: T.Vector3, view: { pitch: number; yaw: number; range: number }, dt: number, snap: boolean) => {
    const y = pos.y + 1.52;
    // Keep the sweep origin inside the capsule even during a fast descent.
    anchor.set(
      pos.x,
      snap ? y : T.MathUtils.clamp(T.MathUtils.damp(anchor.y, y, 17, dt), y - 0.22, y + 0.09),
      pos.z,
    );
    dir.setFromSphericalCoords(1, Math.PI / 2 - view.pitch, view.yaw);
    side.set(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
    dir.addScaledVector(side, 0.155).normalize();
    const safe = sim.clearance(anchor, dir, view.range);
    distance = snap ? safe : Math.min(safe, T.MathUtils.damp(distance, safe, 10, dt));
    camera.position.copy(anchor).addScaledVector(dir, distance);
    camera.lookAt(aim.copy(anchor).addScaledVector(side, distance * 0.153));
    return distance;
  };
}
