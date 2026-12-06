import * as T from "three";
import { batch, geometry } from "./batch";
import { height, random, road, terrain, type Solid } from "./land";
import { village } from "./village";

function ground() {
  const { positions, indices } = terrain();
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.BufferAttribute(positions, 3));
  mesh.setIndex(new T.BufferAttribute(indices, 1));
  const uv = [];
  for (let i = 0; i < positions.length; i += 3) uv.push(positions[i] / 78 + 0.5, positions[i + 2] / 78 + 0.5);
  mesh.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  mesh.computeVertexNormals();
  const n = 1024,
    pixels = new Uint8Array(n * n * 4),
    r = random(741);
  for (let i = 0; i < n * n; i++) {
    const x = 78 * ((i % n) / n - 0.5),
      z = 78 * (Math.floor(i / n) / n - 0.5);
    const waves = Math.sin(x * 0.9 + Math.sin(z * 2)) + Math.sin(x * 2 - z * 0.8) + Math.sin(z * 0.4);
    const edge = road(x, z) + waves * 0.085 + r() * 0.2;
    const soil = T.MathUtils.clamp(0.5 - edge * 2.6, 0, 1);
    const tint = waves * 4 + r() * 13 + 5 * Math.sin(x * 6 + z);
    pixels[4 * i] = 133 + soil * 65 + tint;
    pixels[4 * i + 1] = 151 + soil * 5 + tint;
    pixels[4 * i + 2] = 62 + soil * 49 + tint;
    pixels[4 * i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, n, n);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const surface = new T.Mesh(mesh, new T.MeshLambertMaterial({ map }));
  surface.receiveShadow = true;
  return { surface, map };
}
function mountains() {
  const r = random(981),
    vertices: number[] = [],
    colors: number[] = [];
  for (let peak = 0; peak < 34; peak++) {
    const t = peak * 2.4,
      dist = 68 + r() * 23,
      cx = Math.sin(t) * dist,
      cz = Math.cos(t) * dist;
    const high = 18 + r() * 32;
    const rings: T.Vector3[][] = [];
    for (let j = 0; j <= 6; j++) {
      const ring = [];
      for (let k = 0; k < 15; k++) {
        const a = (k * 2 * Math.PI) / 15,
          rad = (6 - j) * (2.7 + r() * 2.1);
        ring.push(
          new T.Vector3(
            cx + Math.sin(a) * rad + j,
            (high * j) / 6 - 4 + (j < 6 ? r() * 5 : 0),
            cz + Math.cos(a) * rad,
          ),
        );
      }
      rings.push(ring);
    }
    for (let j = 1; j <= 6; j++)
      for (let k = 0; k < 15; k++) {
        const l = (k + 1) % 15;
        for (const tri of [
          [rings[j - 1][k], rings[j - 1][l], rings[j][k]],
          [rings[j][k], rings[j - 1][l], rings[j][l]],
        ]) {
          const color = new T.Color(tri[0].y > 27 + r() * 5 ? "#fff7e8" : "#747e94");
          for (const v of tri) {
            vertices.push(...v.toArray());
            colors.push(...color.toArray());
          }
        }
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
}
export function valley() {
  const r = random(433),
    solids: Solid[] = [];
  const { add: a, finish } = batch(geometry(), new T.MeshLambertMaterial({ flatShading: true }));
  village(a, solids);
  for (const sign of [-1, 1])
    for (const along of [true, false]) {
      solids.push({
        x: along ? 0 : sign * 37,
        y: 6,
        z: along ? sign * 37 : 0,
        w: along ? 78 : 3,
        h: 22,
        d: along ? 3 : 78,
        round: false,
      });
      for (let i = -39; i < 42; i += 3) {
        const x = along ? i : 40 * sign,
          z = along ? 40 * sign : i;
        a("ball", "#677560", x, height(x, z), z, 10, 7 + r() * 14, 10, 0, r());
      }
    }
  function free(x: number, z: number, pad: number) {
    return (
      road(x, z) > pad &&
      !solids.some((s) => Math.abs(s.x - x) < s.w / 2 + pad && Math.abs(s.z - z) < s.d / 2 + pad)
    );
  }
  function tree(x: number, z: number, h: number, kind: number) {
    const y = height(x, z),
      w = h * 0.065;
    solids.push({ x, z, y: y + h * 0.35, w, d: w, h: h * 0.8, round: true });
    a("flare", "#593932", x, y + h * 0.34, z, w, h * 0.76, w);
    if (kind === 0) {
      for (let j = 0; j < 5; j++) {
        const d = h * (0.38 - j * 0.046);
        a(
          "point",
          ["#204d47", "#276054", "#356652", "#477453", "#648a51"][j],
          x,
          y + h * (0.448 + j * 0.106),
          z,
          d,
          h * 0.34,
          d,
          0,
          j,
          0.03 * Math.sin(j),
        );
      }
    } else {
      const palette =
        kind === 1
          ? ["#be5221", "#ea8325", "#ffb332", "#ffd353"]
          : ["#537635", "#779038", "#9bb441", "#bfd054"];
      for (let j = 0; j < 13; j++) {
        const tier = Math.floor(j / 4),
          d = tier === 3 ? 0 : h * (0.15 - 0.02 * tier);
        const xx = Math.sin(j * 2.4),
          zz = Math.cos(j * 2.4);
        if (!tier)
          a(
            "flare",
            "#593932",
            x + xx * d * 0.45,
            y + h * 0.45,
            z + zz * d * 0.45,
            w * 0.54,
            h * 0.32,
            w * 0.54,
            zz * 0.54,
            0,
            -xx * 0.54,
          );
        a(
          "ball",
          palette[tier],
          x + d * xx,
          y + h * (0.55 + tier * 0.11 + r() * 0.05),
          z + d * zz,
          h * 0.35,
          h * 0.31,
          h * 0.34,
          r(),
          r(),
        );
      }
    }
  }
  tree(-7, 17, 10, 1);
  tree(7.1, 18, 9, 2);
  for (let i = 0; i < 440; i++) {
    const x = r() * 69 - 34.5,
      z = r() * 68 - 34;
    if (Math.abs(x) < 7 || !free(x, z, 2.25)) continue;
    tree(x, z, 6 + r() * 8, r() < 0.7 ? 0 : r() < 0.52 ? 1 : 2);
  }
  for (let i = 0; i < 210; i++) {
    const x = r() * 68 - 34,
      z = r() * 68 - 34,
      w = 0.83 + r() * 2;
    if (!free(x, z, w * 0.57)) continue;
    const h = w * 0.79,
      y = height(x, z) + h * 0.12;
    solids.push({ x, y, z, w: w * 0.92, d: w * 0.92, h: h * 0.9, round: true });
    a("ball", r() < 0.45 ? "#848078" : "#767977", x, y, z, w, h, w, 0, r() * 6);
  }
  // Pebbles and wildflowers have no gameplay collision.
  for (let i = 0; i < 18000; i++) {
    const x = r() * 70 - 35,
      z = r() * 70 - 35,
      y = height(x, z),
      edge = road(x, z);
    if (edge < -0.12) {
      if (r() < 0.34) {
        const w = 0.06 + r() * 0.28;
        a("rock", r() < 0.5 ? "#b48e69" : "#e1c59a", x, y + 0.008, z, w, 0.052, w * 0.68, 0, r() * 6);
      }
      continue;
    }
    const detail = i < 5500 ? 0 : i < 11400 ? 1 : 2;
    const h = 0.14 + r() * 0.25;
    const grass = r() < 0.44 ? "#baca55" : "#699443";
    for (let j = -1; j <= 1; j++)
      a("blade", grass, x + j * 0.08, y + h * 0.36, z, 0.085, h, 0.04, 0.18, 0, -j * 0.35, detail);
    if (edge < 3.5 && Math.sin(x + z * 2) > 0.15) {
      const petal = ["#ffd33b", "#fff4ca", "#d39bef"][Math.abs(Math.floor(z / 3)) % 3];
      for (let j = -1; j <= 1; j++)
        a(
          "rock",
          petal,
          x + j * 0.106,
          y + h * 0.76 + r() * 0.035,
          z + 0.028,
          0.091,
          0.085,
          0.091,
          0,
          r(),
          0,
          detail,
        );
    }
  }
  for (let i = 0; i < 30; i++) {
    const t = i * 2.4,
      y = 15 + r() * 22;
    for (let j = 0; j < 5; j++)
      a("ball", "#fff5df", Math.sin(t) * 66 + j * 3, y + r(), Math.cos(t) * 66, 9 + r() * 10, 1 + r() * 5, 6);
  }
  const group = finish();
  const { surface, map } = ground();
  group.add(surface, mountains());
  const skyGeo = new T.SphereGeometry(94, 32, 22);
  const points = skyGeo.getAttribute("position"),
    colors = [];
  for (let i = 0; i < points.count; i++) {
    const f = T.MathUtils.smoothstep(points.getY(i) / 94, 0.04, 0.52);
    colors.push(...new T.Color("#ffdfa9").lerp(new T.Color("#68b5d6"), f).toArray());
  }
  skyGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const sky = new T.Mesh(
    skyGeo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      side: T.BackSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sky.renderOrder = -100;
  group.add(sky);
  return { group, solids, sky, map };
}
