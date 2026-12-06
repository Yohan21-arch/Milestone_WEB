import * as T from "three";
export function geometry() {
  return {
    box: new T.BoxGeometry(),
    ball: new T.DodecahedronGeometry(0.5),
    rock: new T.IcosahedronGeometry(0.5),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    flare: new T.CylinderGeometry(0.34, 0.5, 1, 10),
    point: new T.ConeGeometry(0.5, 1, 9),
    blade: new T.ConeGeometry(0.5, 1, 3),
  };
}
type Forms = ReturnType<typeof geometry>;
export function batch(forms: Forms, material: T.Material) {
  const group = new T.Group();
  const chunks = new Map<string, { form: keyof Forms; items: [T.Matrix4, T.Color][]; detail: number }>();
  function add(
    form: keyof Forms,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    detail = 0,
  ) {
    // Split dense ground cover spatially so frustum culling can skip whole patches.
    const key =
      form + detail + (form === "blade" || detail ? `/${Math.floor(x / 24)}/${Math.floor(z / 24)}` : "");
    const chunk = chunks.get(key) ?? { form, detail, items: [] };
    chunks.set(key, chunk);
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    chunk.items.push([matrix, new T.Color(color)]);
  }
  function finish(shadow = true) {
    for (const { form, items, detail } of chunks.values()) {
      const mesh = new T.InstancedMesh(forms[form], material, items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.userData.detail = detail;
      mesh.castShadow = shadow && form !== "blade" && !detail;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    chunks.clear();
    return group;
  }
  return { add, finish };
}
export type Add = ReturnType<typeof batch>["add"];
export function dispose(group: T.Group) {
  const resources = new Set<T.BufferGeometry | T.Material>();
  group.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o instanceof T.Mesh) {
      resources.add(o.geometry);
      resources.add(o.material);
    }
  });
  for (const resource of resources) resource.dispose();
}
