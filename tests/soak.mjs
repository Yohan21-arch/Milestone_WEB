import assert from "node:assert/strict";
import { check } from "./production.mjs";

// Browser-side input scheduling avoids driver round trips per frame.
function play(seconds) {
  return new Promise((resolve, reject) => {
    const { hero, shade, renderer } = window.rig;
    const hips = hero.getObjectByName("Hips");
    const stamina = document.querySelector('meter[aria-label="Stamina"]');
    const held = new Set();
    function key(code, down) {
      if (held.has(code) === down) return;
      if (down) held.add(code);
      else held.delete(code);
      window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, cancelable: true }));
    }
    const intervals = [];
    let last,
      first,
      lastFrame,
      firstFrame,
      priorZ = 24,
      north = true,
      air = false,
      rolling = false;
    let turns = 0,
      jumps = 0,
      dodges = 0,
      travel = 0,
      sprintFrames = 0,
      minStamina = 100;
    function sample(t) {
      const frame = renderer.info.render.frame;
      if (lastFrame === frame) {
        requestAnimationFrame(sample);
        return;
      }
      if (document.hidden || document.querySelector("dialog")) {
        reject(Error("game paused"));
        return;
      }
      first ??= t;
      firstFrame ??= frame;
      const elapsed = (t - first) / 1000;
      const { x, y, z } = hero.position;
      const airborne = y - shade.position.y > 0.55;
      const roll = hero.userData.animation === "dodge" && hips.rotation.x < -0.7;
      if (airborne && !air) jumps++;
      if (roll && !rolling) dodges++;
      air = airborne;
      rolling = roll;
      minStamina = Math.min(minStamina, stamina.value);
      if (last !== undefined) {
        const dz = Math.abs(z - priorZ);
        intervals.push(t - last);
        travel += dz;
        if (held.has("ControlLeft") && !roll && dz / (t - last) > 0.005) sprintFrames++;
      }
      last = t;
      lastFrame = frame;
      priorZ = z;
      if (elapsed >= seconds) {
        for (const code of [...held]) key(code, false);
        resolve({
          elapsed,
          intervals,
          frames: frame - firstFrame,
          turns,
          jumps,
          dodges,
          travel,
          sprintFrames,
          minStamina,
        });
        return;
      }
      if (north ? z < -22 : z > 24) {
        north = !north;
        turns++;
      }
      key("KeyW", north);
      key("KeyS", !north);
      key("KeyA", x > 0.35);
      key("KeyD", x < -0.35);
      const cycle = elapsed % 9;
      key("ControlLeft", cycle < 2);
      key("Space", cycle >= 0.8 && cycle < 1.15);
      key("ShiftLeft", cycle >= 3.1 && cycle < 3.45);
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
}

function summarize(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const ms = values.reduce((a, b) => a + b, 0);
  const percentile = (p) => sorted[Math.ceil(p * values.length) - 1];
  return {
    seconds: ms / 1000,
    frames: values.length,
    fps: (1000 * values.length) / ms,
    meanMs: ms / values.length,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: sorted.at(-1),
    over50: values.filter((t) => t > 50).length,
  };
}
const lowOnly = process.env.LOW_ONLY === "1";
await check(lowOnly ? "soak-low" : "soak", async ({ page, restart, heap, result, save }) => {
  const segments = [
    ["Low", 310],
    ["Medium", 30],
    ["High", 30],
  ];
  for (const [preset, seconds] of lowOnly ? segments.slice(0, 1) : segments) {
    await restart(preset);
    await page.waitForTimeout(2500);
    const settings = await page.evaluate(() => {
      const { env, renderer, sun, scene } = window.rig;
      return {
        width: renderer.domElement.width,
        height: renderer.domElement.height,
        map: sun.shadow.map.width,
        layers: 1 + Math.max(...env.children.filter((o) => o.visible).map((o) => o.userData.detail ?? 0)),
        fog: scene.fog.density,
        draws: renderer.info.render.calls,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    });
    const expected = {
      Low: [921, 518, 1024, 1, 0.012],
      Medium: [1280, 720, 2048, 2, 0.0105],
      High: [1280, 720, 4096, 3, 0.0105],
    };
    assert.deepEqual(
      [settings.width, settings.height, settings.map, settings.layers, settings.fog],
      expected[preset],
    );
    console.log("Starting", preset, settings);
    const memory = [{ second: 0, ...(await heap()) }];
    const start = performance.now();
    let sample = Promise.resolve();
    const timer = setInterval(() => {
      sample = sample.then(async () => {
        memory.push({ second: (performance.now() - start) / 1000, ...(await heap()) });
        if (memory.length % 6 === 1) console.log(preset, Math.round(memory.at(-1).second), "seconds");
      });
    }, 10000);
    let data;
    try {
      data = await page.evaluate(play, seconds);
    } finally {
      clearInterval(timer);
      await sample;
    }
    memory.push({ second: (performance.now() - start) / 1000, ...(await heap()) });
    const { intervals, ...activity } = data;
    const bins = [];
    let elapsed = 0;
    for (const ms of intervals) {
      const bucket = Math.floor(elapsed / 60000);
      bins[bucket] ??= [];
      bins[bucket].push(ms);
      elapsed += ms;
    }
    const summary = summarize(intervals);
    result[preset] = { settings, activity, summary, minutes: bins.map(summarize), memory };
    save();
    console.log(preset, activity, summary);
    assert.equal(activity.frames, intervals.length);
    assert.ok(
      activity.jumps >= seconds / 14 &&
        activity.dodges >= seconds / 14 &&
        activity.travel > seconds * 3 &&
        activity.sprintFrames > seconds &&
        activity.turns >= 2,
    );
  }
});
