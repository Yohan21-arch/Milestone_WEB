import { height, type Solid } from "./land.ts";
import { stonework, type Site, stone, wood, lime, tiles } from "./masonry.ts";

const oak = "#76563e",
  dark = "#4d3a30",
  iron = "#434746",
  ashlar = "#a89e87",
  sill = "#bdb096";
type Workshop = "forge" | "market" | "house";
function windowBay(s: Site, x: number, y: number, z: number, side = false) {
  const frame = (t: number, c: string, dx: number, dy: number, dz: number, w: number, h: number, d: number) =>
    s.box(t, c, x + (side ? dz : dx), y + dy, z + (side ? dx : dz), side ? d : w, h, side ? w : d);
  frame(wood, dark, 0, 0, 0, 0.91, 1.13, 0.1);
  frame(lime, "#455258", 0, 0, 0.06, 0.69, 0.91, 0.04);
  frame(wood, oak, 0, 0, 0.085, 0.06, 0.95, 0.035);
  frame(wood, oak, 0, 0.12, 0.085, 0.71, 0.055, 0.035);
  for (const sign of [-1, 1]) {
    frame(wood, "#72664f", sign * 0.66, 0, 0, 0.38, 1.01, 0.08);
    for (const dy of [-0.32, 0.32]) frame(wood, dark, sign * 0.66, dy, 0.05, 0.35, 0.07, 0.045);
  }
  frame(stone, sill, 0, -0.59, 0.01, 1.05, 0.12, 0.27);
}
function barrel(s: Site, x: number, z: number) {
  s.piece("drum", wood, "#92704e", x, 0.56, z, 0.75, 1.08, 0.75);
  for (const h of [0.19, 0.83]) s.piece("drum", lime, iron, x, h, z, 0.77, 0.076, 0.77);
  s.solid(x, -0.1, z, 0.75, 1.1, 0.75, true);
}
function cottage(
  s: Site,
  w: number,
  d: number,
  e: number,
  rise: number,
  roof: string,
  plaster: string,
  role: Workshop,
) {
  const ax = w / 2,
    az = d / 2,
    slope = Math.atan2(rise, ax);
  s.box(stone, ashlar, 0, -0.24, 0, w + 0.17, 1.48, d + 0.16);
  s.box(lime, plaster, 0, (0.48 + e) / 2, 0, w, e - 0.48, d);
  s.piece("gable", lime, plaster, 0, e, 0, w, rise, d);
  s.solid(0, -1.05, 0, w + 0.17, e, d + 0.16);
  for (const sign of [-1, 1]) {
    const run = ax + 0.38;
    s.box(
      tiles,
      roof,
      (sign * run) / 2,
      e + rise - (run * Math.tan(slope)) / 2,
      0,
      run / Math.cos(slope),
      0.19,
      d + 0.8,
      0,
      0,
      -sign * slope,
    );
    for (const edge of [-1, 1]) {
      s.box(wood, oak, sign * ax, e / 2, edge * az, 0.18, e, 0.2);
      s.box(
        wood,
        oak,
        sign * ax * 0.52,
        e + rise * 0.49,
        edge * (az + 0.12),
        ax / Math.cos(slope),
        0.16,
        0.18,
        0,
        0,
        -sign * slope,
      );
      s.box(
        wood,
        oak,
        sign * (ax + 0.025),
        (e + 0.49) / 2,
        edge * az * 0.5,
        0.15,
        Math.hypot(e - 0.49, az),
        0.15,
        edge * Math.atan2(az, e - 0.49),
      );
    }
    s.box(wood, dark, sign * ax, (e + 0.46) / 2, 0, 0.18, e - 0.46, 0.18);
    for (const end of [-1, 1])
      s.box(wood, dark, sign * ax * 0.49, (e + 0.46) / 2, end * az, 0.15, e - 0.46, 0.14);
    windowBay(s, ax, 1.58, sign * az * 0.48, true);
  }
  s.box(tiles, roof, 0, e + rise + 0.08, 0, 0.27, 0.22, d + 0.84);
  // Nested roof strips bound the pitched volume for the camera.
  for (let k = 0; k < 4; k++) {
    const fraction = 1 - k / 4;
    s.solid(0, e - 0.25 + (k * rise) / 4, 0, (w + 0.58) * fraction, e + ((k + 1) * rise) / 4, d + 0.65);
  }
  for (const h of [0.49, e]) s.box(wood, dark, 0, h, 0, w + 0.17, 0.17, d + 0.19);
  for (const sign of [-1, 1]) {
    s.box(wood, oak, 0, e + rise / 2, sign * az, 0.17, rise, 0.16);
    s.box(wood, oak, sign * ax * 0.58, e + 0.4, az + 0.04, 0.125, 1.04, 0.13, 0, 0, -sign * 0.65);
  }
  const doorX = -ax * 0.4;
  s.box(wood, dark, doorX, 1.19, az + 0.07, 1.24, 2.2, 0.14);
  s.box(wood, "#997553", doorX, 1.16, az + 0.15, 0.98, 2.0, 0.06);
  for (const h of [0.52, 1.73]) s.box(lime, iron, doorX - 0.23, h, az + 0.193, 0.45, 0.055, 0.022);
  s.box(stone, sill, doorX, 2.33, az + 0.09, 1.49, 0.21, 0.29);
  for (let k = 0; k < 2; k++) {
    s.box(stone, ashlar, doorX, 0.03 + k * 0.07, az + 0.53 - k * 0.28, 1.44, 0.1 + k * 0.09, 0.35);
    s.solid(doorX, -0.18, az + 0.53 - k * 0.28, 1.44, 0.08 + k * 0.115, 0.35);
  }
  windowBay(s, ax * 0.56, 1.54, az + 0.05);
  const chimneyX = -ax * 0.56,
    top = e + rise * 0.75 + 1.28;
  s.box(stone, "#998a76", chimneyX, (top + e - 1) / 2, -az * 0.47, 0.78, top - e + 1, 0.85);
  s.box(stone, sill, chimneyX, top, -az * 0.47, 0.94, 0.2, 1);
  s.box(lime, "#584e44", chimneyX, top + 0.1, -az * 0.47, 0.56, 0.04, 0.6);
  s.solid(chimneyX, e, -az * 0.47, 0.83, top + 0.1, 0.9);
  if (role === "house") return;
  const reach = 1.85,
    edge = az + reach,
    shade = role === "forge";
  s.box(
    shade ? tiles : lime,
    shade ? "#746c5a" : "#ad8b5b",
    0,
    2.7,
    az + reach / 2,
    w + 0.35,
    0.14,
    reach + 0.36,
    0.17,
  );
  s.solid(0, 2.47, az + reach / 2, w + 0.35, 2.92, reach + 0.36);
  for (const sign of [-1, 1]) {
    s.box(wood, oak, sign * ax, 1.25, edge, 0.16, 2.5, 0.16);
    s.solid(sign * ax, -0.3, edge, 0.16, 2.52, 0.16);
    s.box(wood, oak, sign * (ax - 0.21), 2.23, edge, 0.1, 0.68, 0.13, 0, 0, -sign * 0.73);
  }
  s.box(wood, dark, 0, 2.47, edge, w + 0.2, 0.17, 0.19);
  if (shade) {
    s.box(stone, "#847b6c", ax * 0.55, 0.49, az + 0.93, 1.16, 0.97, 0.93);
    s.box(lime, iron, ax * 0.55, 1.05, az + 0.93, 0.9, 0.21, 0.4);
    s.solid(ax * 0.55, -0.15, az + 0.93, 1.16, 1.17, 0.93);
  } else {
    s.box(wood, "#957454", ax * 0.51, 0.44, edge - 0.3, 1.86, 0.88, 0.76);
    s.solid(ax * 0.51, -0.15, edge - 0.3, 1.86, 0.88, 0.76);
    for (const dx of [-0.49, 0.39]) s.box(wood, "#b49364", ax * 0.51 + dx, 1.0, edge - 0.3, 0.72, 0.24, 0.57);
  }
  barrel(s, -ax + 0.45, az + 0.86);
}
function keep(s: Site) {
  for (const sign of [-1, 1]) {
    s.box(stone, "#aaa396", sign * 5.29, 4.95, 0, 5.42, 10.4, 7);
    s.solid(sign * 5.29, -2, 0, 5.42, 10.15, 7);
  }
  // Closed timber doors in a recessed gatehouse between two masonry wings.
  s.box(wood, "#695343", 0, 2.5, 3.38, 5.18, 5.5, 0.27);
  s.solid(0, -2, 3.54, 5.18, 5.5, 0.34);
  s.box(stone, "#a69e91", 0, 6.72, 0, 5.22, 6.86, 6.64);
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) * Math.PI) / 13;
    s.box(
      stone,
      i % 3 ? sill : ashlar,
      2.27 * Math.cos(a),
      2.87 + 2.27 * Math.sin(a),
      3.57,
      0.6,
      0.57,
      0.56,
      0,
      0,
      a,
    );
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) s.box(stone, sill, sign * 2.27, 0.1 + i * 0.59, 3.56, 0.59, 0.56, 0.55);
    for (const h of [0.95, 2.19, 3.19]) s.box(lime, iron, sign * 1.02, h, 3.54, 1.73, 0.1, 0.065);
  }
  s.solid(0, 4.95, 0, 5.2, 10.15, 7);
  s.box(stone, sill, 0, 9.65, 0, 16.24, 0.34, 7.3);
  for (let x = -7; x < 8; x += 1.53) s.box(stone, "#aea696", x, 10.61, 3.1, 0.86, 1.04, 0.77);
  for (const [x, z, d, top] of [
    [-7, 2.9, 4.3, 12],
    [7, 2.9, 4.4, 13],
    [0, -1.67, 5.3, 16.1],
  ]) {
    // Reuse quarter shells in lifts so stone courses retain their size up the tower.
    const lifts = Math.ceil((top + 1) / 3.5),
      lift = (top + 1) / lifts;
    for (let level = 0; level < lifts; level++)
      for (let face = 0; face < 4; face++)
        s.piece(
          "quarter",
          stone,
          "#aaa393",
          x,
          -1 + (level + 0.5) * lift,
          z,
          d,
          lift,
          d,
          0,
          (face * Math.PI) / 2,
        );
    s.piece("drum", stone, sill, x, top - 0.07, z, d + 0.12, 0.14, d + 0.12);
    s.piece("drum", stone, sill, x, top - 0.6, z, d + 0.45, 0.6, d + 0.45);
    s.solid(x, -2, z, d, top + 0.6, d, true);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6,
        dx = Math.sin(a),
        dz = Math.cos(a);
      s.box(stone, ashlar, x + dx * d * 0.44, top + 0.36, z + dz * d * 0.44, 0.65, 0.75, 0.55, 0, a);
      if (k % 2 === 0)
        s.box(lime, "#48483f", x + dx * d * 0.49, top - 2.14, z + dz * d * 0.49, 0.18, 0.94, 0.13, 0, a);
    }
  }
  for (const sign of [-1, 1]) {
    s.box(lime, "#854637", sign * 3.73, 6.62, 3.58, 0.9, 2.65, 0.07);
    s.box(wood, oak, sign * 3.73, 7.98, 3.6, 1.18, 0.11, 0.13);
  }
}
export function village(solids: Solid[]) {
  const kit = stonework(solids);
  const site = (x: number, z: number, turn = 0) => kit.site(x, height(x, z), z, turn);
  cottage(site(-9, 3, 1), 5.4, 6.5, 3.47, 2.28, "#925f48", "#d7c6a3", "forge");
  cottage(site(8, 6, -1), 4.7, 5.6, 3.25, 2.01, "#66717a", "#ddc9a6", "market");
  cottage(site(-12, -7), 5.9, 5.2, 3.86, 2.48, "#726c68", "#c9b697", "house");
  cottage(site(10, -6, 2), 5.1, 6.4, 4.25, 2.62, "#935e49", "#e0ccb2", "house");
  cottage(site(27, 3, 1), 4.7, 6.1, 3.05, 2.11, "#756e58", "#c8bd9f", "house");
  keep(kit.site(0, height(0, -29) - 0.15, -32));
  const gate = site(-0.5, 13);
  for (const sign of [-1, 1]) {
    const x = sign * 3.1;
    gate.box(stone, ashlar, x, 0.08, 0, 0.62, 1.22, 0.63);
    gate.box(wood, oak, x, 1.89, 0, 0.34, 3.7, 0.37);
    gate.solid(x, -0.72, 0, 0.62, 3.76, 0.63);
    gate.box(wood, dark, sign * 2.61, 3.13, 0, 0.18, 1.47, 0.24, 0, 0, sign * 0.72);
    gate.solid(sign * 2.72, 2.69, 0, 0.77, 3.6, 0.25);
  }
  gate.box(wood, oak, 0, 3.7, 0, 6.81, 0.31, 0.46);
  gate.solid(0, 3.54, 0, 6.81, 3.86, 0.46);
  for (const [x, z, n] of [
    [-8, 12, 4],
    [8, 12, 4],
    [-10, -15, 3],
    [-11, -21, 4],
    [7, 27, 4],
    [-9, 25, 4],
  ]) {
    for (let k = 0; k <= n; k++) {
      const xx = x + (k - n / 2) * 1.26,
        post = site(xx, z);
      post.box(wood, oak, 0, 0.5, 0, 0.16, 1.28, 0.19);
      post.solid(0, -0.14, 0, 0.16, 1.15, 0.19);
      if (k === n) continue;
      const next = height(xx + 1.26, z) - height(xx, z);
      for (const h of [0.38, 0.82])
        post.box(
          wood,
          "#95816a",
          0.63,
          h + next / 2,
          0,
          Math.hypot(1.27, next),
          0.11,
          0.12,
          0,
          0,
          Math.atan2(next, 1.26),
        );
      post.solid(0.63, 0.24 + Math.min(0, next), 0, 1.26, 0.91 + Math.max(0, next), 0.13);
    }
  }
  for (const x of [-9.8, -6.7]) {
    const target = site(x, -18.6);
    target.box(wood, dark, 0, 0.66, 0, 0.21, 1.65, 0.23);
    target.piece("drum", wood, "#c1a46b", 0, 1.49, 0, 1.12, 0.24, 1.12, Math.PI / 2);
    for (const [d, c, z] of [
      [0.75, "#995e44", 0.13],
      [0.51, "#cbb485", 0.15],
      [0.23, "#804839", 0.17],
    ] as const)
      target.piece("drum", lime, c, 0, 1.49, z, d, 0.035, d, Math.PI / 2);
    target.solid(0, -0.15, 0, 1.12, 2.06, 0.33);
  }
  return { group: kit.finish(), map: kit.map };
}
