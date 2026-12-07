import * as T from "three";
import { tailor } from "../player/skin";
import { height } from "../world/land";
import type { forestWolf } from "./wolf";

// Original lofted quadruped. All fur, eyes and pads are vertex colours in one skin.
export function wolfModel() {
  const root = new T.Group(),
    bones: T.Bone[] = [];
  root.name = "Forest Wolf";
  function joint(name: string, parent: T.Object3D, x: number, y: number, z: number) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  }
  const body = joint("Withers", root, 0, 0.71, 0),
    neck = joint("Ruff", body, 0, 0.055, -0.37),
    head = joint("Skull", neck, 0, 0.16, -0.24),
    jaw = joint("Jaw", head, 0, -0.07, -0.12),
    tail = joint("Brush", body, 0, 0.03, 0.48);
  const legs = [-1, 1].flatMap((s) =>
    [-1, 1].map((end) => {
      const upper = joint("Leg", body, s * 0.146, -0.03, end * 0.36);
      const lower = joint("Hock", upper, 0, -0.31, end > 0 ? -0.08 : 0.045);
      const paw = joint("Paw", lower, 0, -0.31, end > 0 ? 0.15 : -0.03);
      return { s, end, upper, lower, paw };
    }),
  );
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const skin = tailor(root, bones, { cloth: mat }),
    coat = "cloth";
  type Ring = [number, number, number, number]; // longitudinal station, elevation, half-width, half-height
  function profile(b: T.Bone, rows: Ring[], base: string, back: string) {
    // Adjacent strips share their silhouette; dorsal bands graduate to a pale undercoat.
    const n = 16;
    for (let i = 0; i < n; i++) {
      const shade = new T.Color(base).lerp(
        new T.Color(back),
        Math.max(0, Math.sin(((i + 0.5) * 2 * Math.PI) / n)) * 0.93,
      );
      skin.patch(b, coat, `#${shade.getHexString()}`, 1, rows.length - 1, (u, _v, j) => {
        const [z, y, w, h] = rows[j],
          a = ((i + u) * 2 * Math.PI) / n;
        return [w * Math.cos(a), y + h * Math.sin(a), z];
      });
    }
  }
  profile(
    body,
    [
      [-0.56, 0.07, 0.04, 0.1],
      [-0.43, 0.02, 0.22, 0.29],
      [-0.17, 0.018, 0.235, 0.3],
      [0.1, 0.035, 0.18, 0.205],
      [0.36, 0.035, 0.218, 0.245],
      [0.51, 0.055, 0.15, 0.19],
      [0.58, 0.04, 0.02, 0.06],
    ],
    "#928777",
    "#434647",
  );
  profile(
    neck,
    [
      [-0.34, 0.19, 0.12, 0.13],
      [-0.19, 0.15, 0.185, 0.195],
      [-0.025, 0.08, 0.235, 0.25],
      [0.14, 0.03, 0.14, 0.18],
    ],
    "#b0a491",
    "#5d5a56",
  );
  profile(
    head,
    [
      [-0.44, -0.065, 0.045, 0.04],
      [-0.33, -0.04, 0.08, 0.061],
      [-0.21, -0.005, 0.102, 0.083],
      [-0.11, 0.04, 0.148, 0.145],
      [0.03, 0.037, 0.16, 0.155],
      [0.16, 0, 0.09, 0.11],
    ],
    "#a59a89",
    "#535351",
  );
  skin.oval(head, coat, "#282929", 0, -0.042, -0.425, 0.065, 0.047, 0.047);
  skin.oval(jaw, coat, "#756e61", 0, -0.025, -0.15, 0.075, 0.037, 0.142);
  for (const s of [-1, 1]) {
    skin.loft(
      head,
      coat,
      "#565550",
      [
        [0.105, 0.077, 0.064, 0, s * 0.113],
        [0.18, 0.063, 0.049, 0.004, s * 0.12],
        [0.32, 0.006, 0.007, 0.039, s * 0.154],
      ],
      8,
    );
    skin.loft(
      head,
      coat,
      "#aa9085",
      [
        [0.151, 0.048, 0.009, -0.052, s * 0.117],
        [0.265, 0.004, 0.006, 0.005, s * 0.147],
      ],
      7,
    );
    skin.oval(head, coat, "#312f2c", s * 0.124, 0.055, -0.132, 0.033, 0.026, 0.036);
    skin.oval(head, coat, "#dbad5c", s * 0.139, 0.057, -0.15, 0.018, 0.015, 0.018);
    skin.oval(head, coat, "#211f20", s * 0.148, 0.057, -0.157, 0.008, 0.012, 0.009);
    for (let i = 0; i < 3; i++)
      skin.loft(
        neck,
        coat,
        i % 2 ? "#8b8375" : "#9d9484",
        [
          [-0.15 - i * 0.025, 0.005, 0.009, 0.08 + i * 0.059, s * (0.211 - i * 0.012)],
          [0.06, 0.061, 0.092, 0.02 + i * 0.055, s * 0.15],
        ],
        7,
      );
  }
  profile(
    tail,
    [
      [0, 0, 0.06, 0.07],
      [0.16, -0.065, 0.1, 0.12],
      [0.33, -0.16, 0.11, 0.135],
      [0.47, -0.25, 0.086, 0.105],
      [0.6, -0.31, 0.022, 0.035],
      [0.63, -0.32, 0, 0],
    ],
    "#b2a697",
    "#514e4c",
  );
  for (const { end, upper, lower, paw } of legs) {
    skin.loft(upper, coat, "#817b70", [
      [-0.34, 0.051, 0.063, end > 0 ? -0.08 : 0.045],
      [-0.17, 0.075, end > 0 ? 0.12 : 0.085],
      [0.08, 0.096, 0.13],
    ]);
    skin.loft(lower, coat, "#a69b87", [
      [-0.31, 0.042, 0.045, end > 0 ? 0.15 : -0.03],
      [-0.15, 0.044, 0.052, end > 0 ? 0.12 : 0],
      [0.02, 0.056, 0.066],
    ]);
    skin.oval(paw, coat, "#847d70", 0, -0.022, -0.04, 0.065, 0.05, 0.11);
  }
  const skeleton = skin.finish();
  let crouch = 0,
    leap = 0,
    fall = 0;
  function pose(w: ReturnType<typeof forestWolf>["w"], dt: number) {
    root.position.set(w.x, height(w.x, w.z), w.z);
    root.rotation.y = w.yaw;
    const follow = 1 - Math.exp(-16 * dt);
    crouch += (Number(w.mode === "anticipation") - crouch) * follow;
    leap += (Number(w.mode === "lunge") - leap) * follow;
    fall += (Number(w.mode === "defeat") - fall) * (1 - Math.exp(-7 * dt));
    const moving = w.mode === "pursue" || w.mode === "return" || w.mode === "lunge";
    const gait = w.distance * (w.mode === "return" ? 6.2 : 5.5),
      breath = Math.sin(w.tick * 0.047);
    body.position.y =
      0.71 -
      0.16 * crouch -
      0.46 * fall +
      (moving ? 0.035 * Math.cos(gait * 2) : 0.009 * breath) +
      0.065 * leap;
    body.rotation.set(0.19 * crouch - 0.18 * leap + w.hurt * 0.009, 0, fall * 1.37);
    neck.rotation.x = -0.23 * crouch + 0.1 * leap;
    head.rotation.y = moving ? 0 : Math.sin(w.tick * 0.025) * 0.1;
    jaw.rotation.x = -0.09 - 0.22 * crouch - 0.52 * leap;
    tail.rotation.set(-0.07 + 0.33 * crouch, Math.sin(gait + (moving ? 0 : w.tick * 0.05)) * 0.15, 0);
    for (const { s, end, upper, lower, paw } of legs) {
      const stride = moving ? s * end * Math.sin(gait) : 0;
      upper.rotation.x = 0.55 * stride + 0.34 * crouch - end * 0.37 * leap;
      lower.rotation.x = -0.29 * Math.max(0, stride) - 0.58 * crouch;
      paw.rotation.x = -0.55 * stride + 0.24 * crouch;
    }
    root.userData.state = w.mode;
    root.userData.health = w.health;
  }
  return {
    root,
    pose,
    reset() {
      crouch = leap = fall = 0;
    },
    close() {
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      mat.dispose();
      skeleton.dispose();
    },
  };
}
