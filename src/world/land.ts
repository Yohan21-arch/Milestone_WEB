// Metres. North is -Z. The visual mesh and Rapier use identical triangles.
export function height(x: number, z: number) {
  return (
    0.52 * Math.sin(x * 0.13) * Math.cos(z * 0.14) +
    0.55 * Math.cos(z * 0.19) +
    Math.max(0, z - 12) * 0.2 +
    Math.max(0, -z - 14) * 0.24
  );
}
export function road(x: number, z: number) {
  const spine = Math.abs(x - 2.4 * Math.sin((z - 24) * 0.19)) - 2;
  const loop = Math.abs(Math.hypot(x, z + 2) - 21) - 1.35;
  return Math.min(spine, loop);
}
export function terrain() {
  const positions: number[] = [],
    indices: number[] = [];
  for (let z = -39; z <= 39; z++)
    for (let x = -39; x <= 39; x++) {
      const i = positions.length / 3;
      positions.push(x, height(x, z), z);
      if (x < 39 && z < 39) indices.push(i, i + 79, i + 1, i + 1, i + 79, i + 80);
    }
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export type Solid = { x: number; y: number; z: number; w: number; h: number; d: number; round: boolean };
