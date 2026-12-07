import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { animate } from "../src/player/motion.ts";
import { rig } from "../src/player/rig.ts";

function fixture() {
  const body = rig();
  const motion = animate(body);
  const origin = { x: 0, y: 0, z: 0 };
  const player = {
    pos: origin,
    prev: origin,
    vx: 0,
    vy: 0,
    vz: 0,
    ground: true,
    facing: 0,
    stamina: 100,
    roll: 0,
    cooldown: 0,
    rest: 0,
    exhausted: false,
    speed: 0,
  };
  const frame = (dt = 1 / 60) => motion.pose(player, dt, 0);
  return { body, motion, player, frame };
}
test("speed determines gait, with no pose drift while paused or after reset", () => {
  const { body, motion, player, frame } = fixture();
  const angles = () => body.bones.map((b) => b.quaternion.toArray());
  frame(0);
  const rest = angles();
  for (const [speed, name] of [
    [1.4, "walk"],
    [3.6, "run"],
    [7, "sprint"],
    [0, "idle"],
  ] as const) {
    player.speed = speed;
    for (let i = 0; i < 60; i++) frame();
    assert.equal(frame(), name);
    const frozen = angles();
    frame(0);
    assert.deepEqual(angles(), frozen);
  }
  motion.reset();
  frame(0);
  assert.deepEqual(angles(), rest);
  assert.deepEqual(body.root.position.toArray(), [0, 0, 0]);
});
test("stance offsets forward travel during straight, steady locomotion", () => {
  for (const speed of [1.4, 3.6, 7]) {
    const { player, body, frame } = fixture();
    player.speed = speed;
    const foot = body.sides[0].foot;
    const point = new Vector3();
    let planted = 0,
      last = 0;
    for (let i = 0; i < 300; i++) {
      frame();
      foot.getWorldPosition(point);
      // Check near-floor samples where ankle motion cancels root travel to within 1 cm/tick.
      if (i >= 60 && point.y < 0.115 && Math.abs(point.z - last - speed / 60) < 0.01) planted++;
      last = point.z;
    }
    assert.ok(planted >= 25, `Only ${planted} planted samples at ${speed} m/s`);
  }
});
