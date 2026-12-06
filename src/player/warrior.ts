import * as T from "three";
import { batch, geometry, type Add } from "../world/batch";
import type { Simulation } from "../core/simulation";

export function warrior() {
  const forms = geometry(),
    mat = new T.MeshPhongMaterial({ flatShading: true, shininess: 19 });
  const root = new T.Group(),
    pivot = new T.Group(),
    body = new T.Group();
  root.add(pivot);
  pivot.add(body);
  body.position.y = -0.9;
  const iron = "#607387",
    steel = "#aebbc3",
    trim = "#e5b155",
    hide = "#653831",
    dark = "#292839",
    cloth = "#106471";
  function part(parent: T.Group, x: number, y: number, z: number, build: (a: Add) => void) {
    const b = batch(forms, mat);
    build(b.add);
    const g = b.finish(false);
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  part(body, 0, 0, 0, (a) => {
    a("flare", iron, 0, 1.21, 0, 0.57, 0.55, 0.42, Math.PI);
    a("flare", cloth, 0, 0.92, 0, 0.55, 0.32, 0.39);
    a("pole", hide, 0, 1, 0, 0.51, 0.105, 0.4);
    a("box", trim, 0, 1, -0.203, 0.115, 0.09, 0.025);
    a("pole", dark, 0, 1.52, 0, 0.22, 0.24, 0.22);
    a("pole", iron, 0, 1.69, 0, 0.36, 0.26, 0.34);
    a("ball", steel, 0, 1.79, 0, 0.385, 0.29, 0.37);
    a("pole", trim, 0, 1.748, 0, 0.39, 0.033, 0.37);
    a("box", dark, 0, 1.699, -0.152, 0.238, 0.049, 0.043);
    a("box", steel, 0, 1.65, -0.18, 0.033, 0.166, 0.036);
    a("ball", trim, 0, 1.79, 0, 0.047, 0.301, 0.401);
    a("ball", "#ac343e", 0, 1.96, 0.083, 0.095, 0.154, 0.27, -0.21);
    a("ball", "#7e263d", 0, 1.908, 0.216, 0.076, 0.18, 0.12, -0.56);
    a("ball", cloth, 0, 1.48, 0, 0.69, 0.235, 0.5);
    a("pole", "#248993", 0, 1.54, 0, 0.458, 0.08, 0.414, 0, 0, 0.09);
    for (const s of [-1, 1]) a("ball", trim, 0.192 * s, 1.43, -0.18, 0.073, 0.08, 0.05);
  });
  const limbs = [-1, 1].map((s) => {
    const arm = part(body, 0.312 * s, 1.398, 0, (a) => {
      a("pole", dark, 0, -0.18, 0, 0.163, 0.34, 0.165);
      a("flare", steel, 0, -0.01, 0, 0.282, 0.149, 0.328, 0, 0, -s * 0.2);
      a("pole", trim, 0, -0.082, 0, 0.297, 0.033, 0.326, 0, 0, -s * 0.2);
      a("pole", iron, 0, -0.146, 0, 0.227, 0.074, 0.234);
      a("flare", iron, 0, -0.436, -0.039, 0.188, 0.263, 0.18, Math.PI + 0.31);
      a("pole", trim, 0, -0.53, -0.07, 0.162, 0.04, 0.17, 0.31);
      a("ball", hide, 0, -0.616, -0.1, 0.148, 0.191, 0.159);
    });
    const thigh = part(body, 0.132 * s, 0.87, 0, (a) => {
      a("pole", dark, 0, -0.194, 0, 0.191, 0.412, 0.2);
    });
    const knee = part(thigh, 0, -0.376, 0, (a) => {
      a("pole", hide, 0, -0.2, 0, 0.153, 0.402, 0.161);
      a("flare", iron, 0, -0.166, -0.013, 0.19, 0.303, 0.2, Math.PI);
      a("pole", trim, 0, -0.063, 0, 0.196, 0.037, 0.206);
      a("ball", steel, 0, 0, -0.057, 0.185, 0.19, 0.15);
      a("ball", hide, 0, -0.401, -0.056, 0.19, 0.19, 0.311);
      a("box", dark, 0, -0.463, -0.058, 0.167, 0.055, 0.269);
    });
    return { s, arm, thigh, knee };
  });
  const cape = part(body, 0, 1.436, 0.17, (a) => {
    for (let i = -3; i <= 3; i++) {
      const z = 0.03 - 0.008 * i * i;
      a("box", i % 2 ? "#145968" : cloth, i * 0.083, -0.48, z, 0.114, 1, 0.048, 0, i * 0.14, i * 0.034);
      a("box", trim, i * 0.098, -0.926, z, 0.116, 0.025, 0.057, 0, i * 0.14, i * 0.034);
    }
    a("rock", trim, 0, -0.37, 0.067, 0.093, 0.354, 0.027);
    a("rock", trim, 0, -0.34, 0.073, 0.252, 0.063, 0.028);
    for (const s of [-1, 1]) a("box", trim, s * 0.102, -0.48, 0.059, 0.014, 0.219, 0.014, 0, 0, -s * 0.62);
  });
  const scabbard = part(body, -0.294, 1, 0.035, (a) => {
    a("box", hide, 0, -0.34, 0, 0.082, 0.856, 0.06);
    a("box", trim, 0, -0.757, 0, 0.085, 0.08, 0.062);
    a("box", trim, 0, 0.1, 0, 0.2, 0.037, 0.047);
    a("pole", dark, 0, 0.217, 0, 0.046, 0.209, 0.046);
    a("ball", trim, 0, 0.334, 0, 0.083, 0.088, 0.083);
  });
  scabbard.rotation.set(-0.64, 0, -0.23);
  let phase = 0,
    stride = 0,
    time = 0;
  return {
    root,
    reset() {
      phase = stride = time = 0;
    },
    pose(p: Simulation["p"], dt: number, alpha: number) {
      time += dt;
      stride = T.MathUtils.damp(stride, Math.min(1, p.speed / 5), 15, dt);
      phase += dt * (5 + 1.28 * p.speed);
      const roll = p.roll ? (30 - p.roll + alpha) / 30 : 0;
      root.rotation.y = p.facing;
      pivot.rotation.x = -2 * Math.PI * roll - 0.115 * stride;
      pivot.position.y =
        0.9 +
        (roll
          ? -0.27 * Math.sin(Math.PI * roll)
          : 0.051 * stride * Math.sin(phase * 2) + 0.009 * Math.sin(time * 2));
      cape.rotation.x = -0.19 - 0.57 * stride - 0.038 * Math.cos(time * 5);
      for (const { s, arm, thigh, knee } of limbs) {
        const swing = s * Math.sin(phase) * stride;
        const tuck = roll ? 1 : !p.ground ? 0.66 : 0;
        arm.rotation.x = -swing * 0.79 + tuck * 0.76;
        arm.rotation.z = s * (0.11 + tuck * 0.24);
        thigh.rotation.x = swing * 0.82 + tuck * 1.16 + 0.15 * stride;
        knee.rotation.x = -Math.max(0, s * Math.cos(phase)) * stride * 0.84 - tuck * 1.52;
      }
    },
  };
}
