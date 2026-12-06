import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { simulate, type Action } from "../src/core/simulation.ts";
import { height, type Solid } from "../src/world/land.ts";
await R.init();
function fixture(blocks: Solid[] = []) {
  const sim = simulate(blocks);
  const run = (n: number, a: Partial<Action> = {}) => {
    for (let i = 0; i < n; i++)
      sim.tick({ yaw: 0, right: 0, forward: 0, jump: false, sprint: false, dodge: false, ...a });
  };
  run(30);
  return { ...sim, run };
}
test("four directions, camera yaw and diagonal speed", () => {
  const { run, p, reset, dispose } = fixture();
  for (const [right, forward, yaw, dx, dz] of [
    [1, 0, 0, 1, 0],
    [-1, 0, 0, -1, 0],
    [0, 1, 0, 0, -1],
    [0, -1, 0, 0, 1],
    [0, 1, Math.PI / 2, -1, 0],
    [1, 1, 0, Math.SQRT1_2, -Math.SQRT1_2],
  ]) {
    reset();
    run(30);
    run(60, { right, forward, yaw });
    assert.ok(Math.abs(p.pos.x - 3.3 * dx) < 0.5);
    assert.ok(Math.abs(p.pos.z - 24 - 3.3 * dz) < 0.5);
  }
  dispose();
});
test("sprint downhill, brake, jump once, land and recover", () => {
  const { run, p, dispose } = fixture();
  run(120, { forward: 1, sprint: true });
  assert.ok(p.pos.z < 12 && p.stamina < 70);
  run(40);
  const y = p.pos.y;
  run(1, { jump: true });
  run(16);
  assert.ok(!p.ground && p.pos.y > y + 1);
  run(1, { jump: true });
  assert.ok(p.vy < 2);
  run(160);
  assert.ok(p.ground && p.stamina === 100);
  assert.ok(Math.abs(p.pos.y - height(p.pos.x, p.pos.z) - 0.9) < 0.08);
  dispose();
});
test("dodge locks direction, costs stamina and respects cooldown, reset clears state", () => {
  const { run, p, reset, dispose } = fixture();
  run(1, { dodge: true, right: 1 });
  run(29, { right: -1 });
  assert.ok(p.pos.x > 3 && p.roll === 0);
  run(1, { dodge: true });
  assert.equal(p.stamina, 76);
  run(30);
  run(1, { dodge: true });
  assert.equal(p.stamina, 52);
  reset();
  assert.equal(p.pos.x, 0);
  assert.equal(p.cooldown, 0);
  dispose();
});
for (const round of [false, true])
  test(`body and camera stop at ${round ? "rock" : "building"}`, () => {
    const { run, p, dispose, clearance } = fixture([{ x: 0, y: 3, z: 21, w: 3, d: 3, h: 7, round }]);
    assert.ok(clearance(p.pos, { x: 0, y: 0, z: -1 }, 4) < 1.5);
    run(30, { forward: 1, sprint: true, dodge: true });
    assert.ok(p.pos.z >= 22.8);
    dispose();
  });
