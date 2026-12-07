import { combatPose } from "./combatPose";
import type { CombatState } from "../combat/encounter";
import type { Simulation } from "../core/simulation";
import { dress } from "./armour";
import { finishes } from "./finishes";
import { rig } from "./rig";
import { tailor } from "./skin";
import { animate } from "./motion";
import { dispose } from "../world/batch";

export function swordsman() {
  const body = rig(),
    paint = finishes();
  const builder = tailor(body.root, body.bones, paint.materials);
  dress(builder, body);
  const skeleton = builder.finish();
  const movement = animate(body),
    combat = combatPose(body);
  return {
    root: body.root,
    pose(p: Simulation["p"], dt: number, alpha: number, state?: CombatState) {
      const gait = movement.pose(p, dt, alpha);
      if (state) combat.apply(state, dt, p.roll);
      return gait;
    },
    reset() {
      movement.reset();
      combat.reset();
    },
    close() {
      dispose(body.root);
      paint.dispose();
      skeleton.dispose();
    },
  };
}
