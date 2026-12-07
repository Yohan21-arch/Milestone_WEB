import * as T from "three";

export type Surface = "metal" | "hide" | "cloth" | "cloak";
export type Row = [number, number, number, number?, number?];
export type Point = [number, number, number];

// Collect bone-local patches in bind space. One indexed draw per finish.
export function tailor(root: T.Group, bones: T.Bone[], materials: Partial<Record<Surface, T.Material>>) {
  root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  const buffers = Object.values(materials).map((material) => ({
    material,
    positions: [] as number[],
    colors: [] as number[],
    uv: [] as number[],
    joints: [] as number[],
    weights: [] as number[],
    indices: [] as number[],
  }));
  function patch(
    b: T.Bone,
    m: Surface,
    color: string,
    cols: number,
    rows: number,
    vertex: (u: number, v: number, j: number) => Point,
    second = b,
    blend = (v: number) => v,
  ) {
    const buf = buffers[Object.keys(materials).indexOf(m)];
    const start = buf.positions.length / 3,
      first = bones.indexOf(b),
      next = bones.indexOf(second);
    const tint = new T.Color(color),
      p = new T.Vector3();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        p.set(...vertex(u, v, j)).applyMatrix4(b.matrixWorld);
        buf.positions.push(p.x, p.y, p.z);
        buf.colors.push(tint.r, tint.g, tint.b);
        buf.uv.push(u, v);
        const w = b === second ? 0 : blend(v);
        buf.joints.push(first, next, 0, 0);
        buf.weights.push(1 - w, w, 0, 0);
        if (j < rows && i < cols) {
          const k = start + j * (cols + 1) + i;
          buf.indices.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
        }
      }
  }
  function loft(b: T.Bone, m: Surface, c: string, profile: Row[], n = 16) {
    const rows = profile.slice().sort((a, b) => a[0] - b[0]);
    const cap = ([y, , , z, x]: Row): Row => [y, 0, 0, z, x];
    rows.unshift(cap(rows[0]));
    rows.push(cap(rows[rows.length - 1]));
    patch(b, m, c, n, rows.length - 1, (u, _, j) => {
      const [y, w, d, z = 0, x = 0] = rows[j],
        a = 2 * Math.PI * u;
      return [x + w * Math.sin(a), y, z + d * Math.cos(a)];
    });
  }
  function oval(
    b: T.Bone,
    m: Surface,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    n = 10,
  ) {
    patch(b, m, c, n, Math.max(4, Math.floor(n / 2)), (u, v) => {
      const a = 2 * Math.PI * u,
        r = Math.sin(Math.PI * v);
      return [x + w * r * Math.sin(a), y - h * Math.cos(Math.PI * v), z + d * r * Math.cos(a)];
    });
  }
  function seam(b: T.Bone, m: Surface, c: string, r: number, points: Point[], n = 5) {
    const line = points.map((p) => new T.Vector3(...p));
    const tangent = new T.Vector3(),
      side = new T.Vector3(1, 0, 0),
      up = new T.Vector3();
    patch(b, m, c, n, line.length - 1, (u, _, j) => {
      if (!u) {
        tangent.subVectors(line[Math.min(j + 1, line.length - 1)], line[Math.max(j - 1, 0)]).normalize();
        if (Math.abs(side.dot(tangent)) > 0.99) side.set(0, 0, 1);
        up.crossVectors(tangent, side).normalize();
        side.crossVectors(up, tangent).normalize();
      }
      return line[j]
        .clone()
        .addScaledVector(side, r * Math.cos(u * 2 * Math.PI))
        .addScaledVector(up, r * Math.sin(u * 2 * Math.PI))
        .toArray();
    });
  }
  function finish() {
    for (const buf of buffers) {
      const g = new T.BufferGeometry();
      g.setIndex(buf.indices);
      g.setAttribute("position", new T.Float32BufferAttribute(buf.positions, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(buf.colors, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
      g.setAttribute("skinIndex", new T.Uint16BufferAttribute(buf.joints, 4));
      g.setAttribute("skinWeight", new T.Float32BufferAttribute(buf.weights, 4));
      g.computeVertexNormals();
      const mesh = new T.SkinnedMesh(g, buf.material);
      mesh.bind(skeleton);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    return skeleton;
  }
  return { patch, loft, oval, seam, finish };
}
export type Tailor = ReturnType<typeof tailor>;
