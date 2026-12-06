import type { Add } from "./batch";
import { height, type Solid } from "./land";
export function village(a: Add, solids: Solid[]) {
  const timber = "#613934",
    gold = "#ffcb68",
    stone = "#989295",
    slate = "#354963",
    red = "#ad3344";
  function wall(x: number, z: number, w: number, d: number, top: number, round = false, bottom = -3) {
    solids.push({ x, z, w, d, h: top - bottom, y: (top + bottom) / 2, round });
  }
  function banner(x: number, y: number, z: number, w: number) {
    a("box", red, x, y, z, w, w * 2.5, 0.05);
    a("box", gold, x, y, z + 0.028, w * 0.38, w * 0.38, 0.03, 0, 0, 0.785);
    for (const s of [-1, 1]) a("box", gold, x + s * w * 0.42, y, z + 0.03, w * 0.035, w * 2.5, 0.03);
    a("box", timber, x, y + w * 1.25, z, w * 1.3, 0.09, 0.12);
  }
  function tower(x: number, z: number, y: number, w: number) {
    wall(x, z, w, w, y, true);
    a("pole", stone, x, (y - 2) / 2, z, w, y + 2, w);
    for (const f of [1, 3]) a("pole", "#c1b6a4", x, y - f, z, w + 0.38, 0.35, w + 0.38);
    a("point", slate, x, y + w * 0.7, z, w * 1.42, w * 1.55, w * 1.42);
    a("point", "#455775", x, y + w * 0.89, z, w, w * 1.48, w);
    a("pole", gold, x, y + w * 1.63, z, 0.09, 2, 0.09);
    a("box", red, x + 0.8, y + w * 1.63 + 0.55, z, 1.6, 0.64, 0.045);
    for (let i = 0; i < 10; i++) {
      const t = ((i + 0.5) * Math.PI) / 5;
      a(
        "box",
        "#373241",
        x + w * 0.48 * Math.sin(t),
        y - 2,
        z + w * 0.48 * Math.cos(t),
        0.38,
        1.25,
        0.09,
        0,
        t,
      );
    }
  }
  // Terraced keep with a closed portcullis.
  wall(0, -32, 16, 7, 13);
  a("box", stone, 0, 6, -32, 16, 14, 7);
  for (let i = -7; i <= 7; i += 2) a("box", stone, i, 13.5, -28.8, 1.1, 1.3, 0.7);
  tower(-7, -29, 15, 4.5);
  tower(7, -29, 17, 4.4);
  tower(1, -33, 19.8, 5);
  tower(-3, -34, 18, 3);
  for (const s of [-1, 1]) banner(s * 3.68, 9, -28.41, 1.4);
  a("box", timber, 0, 5.6, -28.4, 4, 5.4, 0.25);
  a("pole", timber, 0, 8, -28.4, 4, 0.24, 4, Math.PI / 2);
  for (let i = -4; i <= 4; i++) a("box", "#362d30", i * 0.44, 6, -28.23, 0.09, 6, 0.09);
  for (let i = 0; i <= 12; i++) {
    const t = (i * Math.PI) / 12;
    a("box", "#cebd9d", 2.25 * Math.cos(t), 8 + 2.25 * Math.sin(t), -28.3, 0.55, 0.53, 0.6, 0, 0, t);
  }
  wall(0, -28.3, 5, 0.6, 10);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) a("box", "#cebd9d", 2.25 * s, 7.45 - i * 0.56, -28.3, 0.55, 0.52, 0.6);
  function house(x: number, z: number, roof: string, high: number) {
    const base = height(x, z),
      e = base + high;
    const plaster = "#f1cb96";
    wall(x, z, 5.4, 6.5, e + 2.5);
    wall(x, z, 6.55, 7.25, e + 3, false, e - 0.62);
    a("box", plaster, x, base + high * 0.5, z, 5, high, 6);
    a("box", stone, x, base - 0.4, z, 5.2, 2, 6.2);
    a("box", plaster, x, e, z, 3.53, 3.53, 6, 0, 0, 0.785);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const k = i * 0.35 + 0.14;
        a("box", roof, x + s * k, e + 2.58 - k, z, 0.62, 0.19, 7.16, 0, 0, -s * 0.72);
      }
      for (const b of [-1, 1]) {
        a("box", timber, x + s * 1.54, e + 1, z + b * 3.52, 4.56, 0.19, 0.18, 0, 0, -s * 0.785);
        a("box", timber, x + s * 2.47, base + high * 0.5, z + b * 3, 0.2, high, 0.21);
        a("box", timber, x + s * 1.8, e - 0.88, z + b * 3, 0.14, 2.1, 0.18, 0, 0, -s * 0.63);
      }
      for (const k of [-1.55, 1.55]) {
        a("box", timber, x + s * 2.51, e - 1.3, z + k, 0.14, 1.18, 0.96);
        a("box", gold, x + s * 2.6, e - 1.3, z + k, 0.035, 0.87, 0.69);
        a("box", timber, x + s * 2.63, e - 1.3, z + k, 0.04, 1, 0.08);
      }
      a("box", timber, x, e + 1.19, z + s * 3, 0.16, 2.38, 0.16);
    }
    for (const y of [base + 0.65, e - 1.94, e]) a("box", timber, x, y, z, 5.23, 0.18, 6.23);
    a("box", timber, x, e - 1, z + 3.09, 1.45, 1.4, 0.2);
    for (const s of [-1, 1])
      for (const b of [-1, 1]) a("box", gold, x + 0.31 * s, e - 1 + b * 0.29, z + 3.2, 0.5, 0.45, 0.03);
    a("box", timber, x, base + 0.74, z + 3.1, 1.35, 2.94, 0.23);
    for (const side of [-1, 1]) {
      a("box", "#442b2a", x + side * 0.69, base + 1, z + 3.2, 0.12, 2.5, 0.12);
      a("box", timber, x + side * 1.62, base + 1.35, z + 3.08, 0.83, 1.04, 0.16);
      a("box", gold, x + side * 1.62, base + 1.35, z + 3.165, 0.63, 0.84, 0.04);
      a("box", timber, x + side * 1.62, base + 1.35, z + 3.19, 0.065, 0.86, 0.04);
      a("box", timber, x + side * 1.62, base + 1.44, z + 3.19, 0.65, 0.065, 0.04);
      a("box", timber, x + side * 1.62, base + 0.83, z + 3.16, 0.99, 0.13, 0.31);
    }
    a("box", roof, x, base + 2.36, z + 3.21, 1.84, 0.16, 0.66, 0.32);
    a("box", "#443035", x, base + 0.69, z + 3.22, 1.26, 0.11, 0.04);
    a("ball", gold, x + 0.39, base + 1.06, z + 3.24, 0.115, 0.116, 0.084);
    a("box", stone, x + 1.45, e + 1.9, z - 1.5, 0.78, 3, 0.87);
    a("box", "#645151", x + 1.45, e + 3.4, z - 1.5, 0.94, 0.28, 1);
  }
  house(-9, 3, "#a74733", 5.3);
  house(8, 6, "#465873", 4.7);
  house(-12, -7, "#674153", 4.4);
  house(10, -6, "#b95138", 5.7);
  house(27, 3, "#a74733", 4.5);
  for (const [x, z] of [
    [-5.7, 13],
    [3, 13],
    [-5, -16],
    [4, -16],
  ]) {
    const y = height(x, z);
    wall(x, z, 0.48, 0.48, y + 3.8);
    a("box", stone, x, y + 0.24, z, 0.48, 0.62, 0.48);
    a("pole", timber, x, y + 1.9, z, 0.16, 3.8, 0.16);
    a("point", gold, x, y + 3.91, z, 0.29, 0.43, 0.29);
    banner(x + Math.sign(x) * 0.51, y + 2.38, z, 0.86);
  }
  for (const [x, z] of [
    [-10, 10],
    [8, 13],
    [-9, -13],
    [9, -12],
    [-9, 25],
    [7, 27],
  ]) {
    wall(x, z, 5, 0.22, height(x, z) + 1);
    for (let j = -2; j <= 2; j++) {
      const px = x + j * 1.2,
        y = height(px, z);
      a("box", timber, px, y + 0.5, z, 0.16, 1.28, 0.2);
      if (j < 2) for (const k of [0.35, 0.81]) a("box", "#986145", px + 0.6, y + k, z, 1.3, 0.14, 0.12);
    }
  }
}
