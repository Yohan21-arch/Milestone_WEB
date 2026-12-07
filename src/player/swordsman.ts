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
  return {
    root: body.root,
    ...animate(body),
    close() {
      dispose(body.root);
      paint.dispose();
      skeleton.dispose();
    },
  };
}
