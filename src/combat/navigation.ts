import { height, type Solid } from "../world/land.ts";
import { rules, type Point } from "./rules.ts";
const radius = rules.wolf.radius;
// Test actual small steps against inflated footprints; ignore elevated roofs above the animal.
export function navigation(solids: Solid[]) {
  // Construction is static for the lifetime of an encounter. Include every cell
  // touched by the radius-expanded, rotated footprint; keep the exact narrow test below.
  const cell = (x: number) => Math.max(0, Math.min(63, Math.floor((x + 256) / 8)));
  const indexed = solids.map(s => ({s, cos: Math.cos(s.yaw || 0), sin: Math.sin(s.yaw || 0)}));
  const bins = Array.from({length:4096}, () => [] as typeof indexed);
  for(const entry of indexed){
    const {s, cos, sin} = entry, hw=s.w/2+radius, hd=s.d/2+radius;
    const ex=Math.abs(cos)*hw+Math.abs(sin)*hd, ez=Math.abs(sin)*hw+Math.abs(cos)*hd;
    for(let z=cell(s.z-ez); z<=cell(s.z+ez); z++)
      for(let x=cell(s.x-ex); x<=cell(s.x+ex); x++) bins[z*64+x].push(entry);
  }
  function open(x: number, z: number) {
    if (Math.abs(x) > 249 || Math.abs(z) > 249) return false;
    const y = height(x, z);
    for (const {s,cos,sin} of bins[cell(z)*64+cell(x)]) {
      const xx=x-s.x, zz=z-s.z, dx=Math.abs(xx*cos-zz*sin), dz=Math.abs(xx*sin+zz*cos);
      if (
        dx >= s.w / 2 + radius ||
        dz >= s.d / 2 + radius ||
        s.y - s.h / 2 > y + 1 ||
        s.y + s.h / 2 < y + 0.06
      )
        continue;
      if (!s.round || Math.hypot(dx, dz) < s.w / 2 + radius) return false;
    }
    return true;
  }
  function clear(a: Point, b: Point) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.22));
    for (let i = 1; i <= n; i++) if (!open(a.x + (dx * i) / n, a.z + (dz * i) / n)) return false;
    return true;
  }
  // Shortest four-neighbour detour on a cached metre grid. Replan at most twice a second.
  const size = 499,
    count = size * size,
    walk = new Int8Array(count),
    parent = new Int32Array(count),
    queue = new Int32Array(count);
  const index = (p: Point) => Math.round(p.z + 249) * size + Math.round(p.x + 249);
  const point = (id: number) => ({ x: (id % size) - 249, z: Math.floor(id / size) - 249 });
  function waypoint(a: Point, b: Point): Point {
    if (clear(a, b)) return b;
    const start = index(a),
      goal = index(b);
    if (start < 0 || start >= count || goal < 0 || goal >= count) return a;
    parent.fill(-1);
    parent[start] = start;
    queue[0] = start;
    let tail = 1,
      best = start,
      near = Infinity;
    for (let head = 0; head < tail && head < 4096; head++) {
      const at = queue[head],
        p = point(at),
        d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d < near) {
        best = at;
        near = d;
      }
      if (at === goal) break;
      for (const step of [-size, size, -1, 1]) {
        const j = at + step;
        if (j < 0 || j >= count || parent[j] !== -1 || Math.abs((j % size) - (at % size)) > 1) continue;
        const q = point(j);
        if (!walk[j]) walk[j] = open(q.x, q.z) ? 1 : -1;
        if (walk[j] < 0 || !clear(at === start ? a : p, q)) continue;
        parent[j] = at;
        queue[tail++] = j;
      }
    }
    while (best !== start && !clear(a, point(best))) best = parent[best];
    return best === start ? a : point(best);
  }
  return { open, clear, waypoint };
}
export type Navigation = ReturnType<typeof navigation>;
