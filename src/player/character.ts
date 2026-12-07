import { Group } from "three";
import { warrior } from "./warrior";
import { dispose } from "../world/batch";
import type { Simulation } from "../core/simulation";

import type { CombatState } from "../combat/encounter";

type Model = {
  root: Group;
  pose(p: Simulation["p"], dt: number, alpha: number, combat?: CombatState): string;
  reset(): void;
  close(): void;
};

export function character() {
  const root = new Group();
  root.name = "Player";
  function fallback(): Model {
    const original = warrior();
    return {
      ...original,
      pose(p, dt, alpha) {
        original.pose(p, dt, alpha);
        return p.roll ? "dodge" : "fallback";
      },
      close: () => dispose(original.root),
    };
  }
  let model = fallback(),
    closed = false;
  root.add(model.root);
  root.userData.model = "loading";
  import("./swordsman")
    .then(({ swordsman }) => {
      if (closed) return;
      const ready = swordsman();
      root.remove(model.root);
      model.close();
      model = ready;
      root.add(ready.root);
      root.userData.model = "swordsman";
    })
    .catch((error) => {
      root.userData.model = "fallback";
      console.warn("Swordsman unavailable. Using the B0 warrior.", error);
    });
  return {
    root,
    reset: () => model.reset(),
    pose(p: Simulation["p"], dt: number, alpha: number, combat?: CombatState) {
      root.userData.animation = model.pose(p, dt, alpha, combat);
      model.root.rotation.y = p.facing;
    },
    close() {
      closed = true;
      model.close();
    },
  };
}
