import { height, type Solid } from "../world/land.ts";
import { rules, type Point } from "./rules.ts";
const radius = rules.wolf.radius;
// Test actual small steps against inflated footprints; ignore elevated roofs above the animal.
export function navigation(solids: Solid[]) {
  function open(x: number, z: number) {
    if (Math.abs(x) > 35 || Math.abs(z) > 35) return false;
    const y = height(x, z);
    for (const s of solids) {
      const dx = Math.abs(x - s.x),
        dz = Math.abs(z - s.z);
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
  const size = 71,
    count = size * size,
    walk = new Int8Array(count),
    parent = new Int16Array(count),
    queue = new Int16Array(count);
  const index = (p: Point) => Math.round(p.z + 35) * size + Math.round(p.x + 35);
  const point = (id: number) => ({ x: (id % size) - 35, z: Math.floor(id / size) - 35 });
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
    for (let head = 0; head < tail; head++) {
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
