import * as T from "three";
import { random } from "./land.ts";
import type { Solid } from "./land.ts";

export const stone = 0,
  wood = 1,
  tiles = 2,
  lime = 3;
const tileSize = 256;

// Each quadrant covers about four metres. The border repeats the nearest texel
// so mipmaps remain clean around the edge of a cropped face.
function surfaces() {
  const size = tileSize * 2,
    pixels = new Uint8Array(size * size * 4),
    rng = random(329);
  const hash = (x: number, y: number) => {
    const n = Math.imul(x + 913, 1597334677) ^ Math.imul(y + 493, 3812015801);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const kind = (x >= tileSize ? 1 : 0) + (y >= tileSize ? 2 : 0);
      const u = Math.min(251, Math.max(4, x % tileSize)),
        v = Math.min(251, Math.max(4, y % tileSize));
      const grain = rng() * 13,
        wave = Math.sin(u * 0.13 + v * 0.09) * 0.7 + Math.sin(v * 0.43 + u * 0.06) * 0.7;
      let value: number;
      if (kind === stone || kind === tiles) {
        const brick = kind === stone,
          rowHeight = brick ? 15 : 14;
        const row = Math.floor((v + wave) / rowHeight);
        const shift = hash(row, 3) * 28,
          width = brick ? 31 : 14;
        const offset = u + shift + (brick ? wave * 1.2 : wave * 0.25);
        const column = Math.floor(offset / width);
        const across = offset - column * width,
          up = v + wave - row * rowHeight;
        value = 187 + hash(column, row) * 49 + grain + wave * 3;
        if (up < 1.6 || across < (brick ? 1.7 : 1.1)) value = (brick ? 132 : 109) + grain;
        else if (up < 3.1 || across < 2.5) value += brick ? 17 : 9;
        if (!brick) value -= (24 * up) / rowHeight;
      } else if (kind === wood) {
        const grainLine = v * 1.1 + Math.sin(u * 0.04 + v * 0.12) + 1.7 * Math.sin(u * 0.013 + v * 0.31);
        value = 200 + 16 * Math.sin(grainLine) + 9 * Math.cos(grainLine * 2.6) + grain;
        if ((v + 0.45 * Math.sin(u * 0.05)) % 14 < 1) value -= 37;
      } else value = 226 + wave * 3 + grain + Math.sin(u * 0.025 + v * 0.017) * 5;
      const i = (y * size + x) * 4;
      pixels.fill(Math.min(255, value), i, i + 3);
      pixels[i + 3] = 255;
    }
  const map = new T.DataTexture(pixels, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

const gable = new T.Shape();
gable.moveTo(-0.5, 0);
gable.lineTo(0.5, 0);
gable.lineTo(0, 1);
gable.closePath();
type Block = { positions: number[]; normals: number[]; colors: number[]; uv: number[]; indices: number[] };

export function stonework(solids: Solid[]) {
  const forms = {
    box: new T.BoxGeometry(),
    drum: new T.CylinderGeometry(0.5, 0.5, 1, 14),
    quarter: new T.CylinderGeometry(0.5, 0.5, 1, 4, 1, true, 0, Math.PI / 2),
    gable: new T.ExtrudeGeometry(gable, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
  };
  const map = surfaces();
  const material = new T.MeshLambertMaterial({ map, vertexColors: true });
  const cells = new Map<string, Block>();
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    normalMatrix = new T.Matrix3();
  const part = new T.Matrix4(),
    rot = new T.Euler(),
    scale = new T.Vector3(),
    color = new T.Color();
  function site(x: number, y: number, z: number, turn = 0) {
    const angle = (turn * Math.PI) / 2;
    const place = new T.Matrix4().makeRotationY(angle).setPosition(x, y, z);
    const cell = [Math.floor((x + 2) / 20), Math.floor((z + 7) / 22)].join("/");
    let block = cells.get(cell);
    if (!block) {
      block = { positions: [], normals: [], colors: [], uv: [], indices: [] };
      cells.set(cell, block);
    }
    const data = block;
    function piece(
      shape: keyof typeof forms,
      surface: number,
      tint: string,
      px: number,
      py: number,
      pz: number,
      w: number,
      h: number,
      d: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) {
      part
        .makeRotationFromEuler(rot.set(rx, ry, rz))
        .scale(scale.set(w, h, d))
        .setPosition(px, py, pz)
        .premultiply(place);
      normalMatrix.getNormalMatrix(part);
      color.set(tint);
      const geo = forms[shape],
        pos = geo.attributes.position,
        ns = geo.attributes.normal,
        start = data.positions.length / 3;
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i);
        normal.fromBufferAttribute(ns, i);
        let u: number, v: number;
        const top = Math.abs(normal.y) > 0.8,
          side = Math.abs(normal.x) > 0.8;
        if ((shape === "drum" || shape === "quarter") && !top) {
          u = (geo.attributes.uv.getX(i) * Math.PI * w) / (shape === "quarter" ? 4 : 1);
          v = (point.y + 0.5) * h;
        } else if (top) {
          u = (point.z + 0.5) * d;
          v = (point.x + 0.5) * w;
        } else {
          u = side ? (point.z + 0.5) * d : (point.x + 0.5) * w;
          v = (point.y + (shape === "gable" ? 0 : 0.5)) * h;
        }
        if (surface === wood && !top && h > (side ? d : w)) [u, v] = [v, u];
        data.uv.push(
          ((surface % 2) +
            (4 +
              Math.min(
                1,
                u /
                  Math.max(
                    4,
                    top ? d : side ? d : w,
                    shape === "drum" ? Math.PI * w : shape === "quarter" ? (Math.PI * w) / 4 : 0,
                  ),
              ) *
                247) /
              256) /
            2,
          (Math.floor(surface / 2) + (4 + Math.min(1, v / Math.max(4, top ? w : h)) * 247) / 256) / 2,
        );
        point.applyMatrix4(part);
        normal.applyNormalMatrix(normalMatrix);
        data.positions.push(point.x, point.y, point.z);
        data.normals.push(normal.x, normal.y, normal.z);
        data.colors.push(color.r, color.g, color.b);
      }
      const count = geo.index?.count ?? pos.count;
      for (let i = 0; i < count; i++) data.indices.push(start + (geo.index?.getX(i) ?? i));
    }
    function solid(px: number, bottom: number, pz: number, w: number, top: number, d: number, round = false) {
      point.set(px, (bottom + top) / 2, pz).applyMatrix4(place);
      solids.push({
        x: point.x,
        y: point.y,
        z: point.z,
        w: turn % 2 ? d : w,
        h: top - bottom,
        d: turn % 2 ? w : d,
        round,
      });
    }
    function box(
      surface: number,
      tint: string,
      px: number,
      py: number,
      pz: number,
      w: number,
      h: number,
      d: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) {
      piece("box", surface, tint, px, py, pz, w, h, d, rx, ry, rz);
    }
    return { piece, box, solid };
  }
  function finish() {
    const group = new T.Group();
    for (const [name, data] of cells) {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(data.positions, 3));
      geo.setAttribute("normal", new T.Float32BufferAttribute(data.normals, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(data.colors, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(data.uv, 2));
      geo.setIndex(data.indices);
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, material);
      mesh.name = `Masonry ${name}`;
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    for (const form of Object.values(forms)) form.dispose();
    return group;
  }
  return { site, finish, map };
}
export type Site = ReturnType<ReturnType<typeof stonework>["site"]>;
