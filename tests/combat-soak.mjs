import assert from "node:assert/strict";
import { check } from "./production.mjs";
import { playEncounter } from "./combat-play.mjs";

function summarize(samples) {
  const sorted = samples.slice().sort((a, b) => a - b),
    duration = samples.reduce((a, b) => a + b, 0);
  return {
    seconds: duration / 1000,
    frames: samples.length,
    fps: (1000 * samples.length) / duration,
    p95: sorted[Math.ceil(0.95 * samples.length) - 1],
    p99: sorted[Math.ceil(0.99 * samples.length) - 1],
    max: sorted.at(-1),
    over50: samples.filter((v) => v > 50).length,
  };
}
await check("combat-soak", async ({ page, heap, result, save, restart }) => {
  await restart("Low");
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const { renderer } = window.rig,
      intervals = [],
      draws = {},
      resources = [];
    let last, frame;
    window.rig.timing = { intervals, draws, resources, running: true };
    function sample(t) {
      if (!window.rig.timing.running) return;
      if (renderer.info.render.frame !== frame) {
        if (last !== undefined) intervals.push(t - last);
        last = t;
        frame = renderer.info.render.frame;
        const mode = window.rig.hero.userData.combat,
          calls = renderer.info.render.calls;
        draws[mode] ??= { min: calls, max: calls, frames: 0 };
        const d = draws[mode];
        d.min = Math.min(d.min, calls);
        d.max = Math.max(d.max, calls);
        d.frames++;
        if (intervals.length % 600 === 0)
          resources.push({ ...renderer.info.memory, programs: renderer.info.programs.length });
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const start = performance.now();
  result.encounters = [];
  result.memory = [];
  result.memory.push({ second: 0, ...(await heap()) });
  while (performance.now() - start < 310000) {
    if (result.encounters.at(-1)?.outcome === "defeat") {
      await page.getByRole("button", { name: "Retry encounter" }).click();
      await page.waitForFunction(() => window.rig.hero.userData.combat === "Sheathed");
    } else if (result.encounters.length) await restart();
    await page.locator("canvas").click({ position: { x: 600, y: 350 } });
    await page.waitForFunction(() => !!document.pointerLockElement);
    const strategy = result.encounters.length % 3 === 0 ? "duel" : "assault";
    const encounter = await page.evaluate(playEncounter, { strategy });
    assert.ok(encounter.hits || encounter.bites);
    result.encounters.push({ strategy, ...encounter });
    result.memory.push({ second: (performance.now() - start) / 1000, ...(await heap()) });
    save();
    console.log("Encounter", result.encounters.length, encounter.outcome, encounter.hits);
  }
  const { intervals, draws, resources } = await page.evaluate(() => {
    window.rig.timing.running = false;
    return window.rig.timing;
  });
  result.summary = summarize(intervals);
  result.draws = draws;
  result.resources = resources;
  const bins = [];
  let time = 0;
  for (const ms of intervals) {
    const bin = Math.floor(time / 60000);
    bins[bin] ??= [];
    bins[bin].push(ms);
    time += ms;
  }
  result.minutes = bins.map(summarize);
  assert.ok(result.summary.seconds >= 310 && result.encounters.length >= 3);
  assert.ok(result.encounters.some((e) => e.outcome === "victory"));
  result.totals = Object.fromEntries(
    ["swings", "hits", "bites", "blocks", "evades", "interrupts"].map((k) => [
      k,
      result.encounters.reduce((n, e) => n + e[k], 0),
    ]),
  );
  console.log(result.summary, result.totals);
});
