import assert from "node:assert/strict";
import { check } from "./production.mjs";

await check("restarts", async ({ page, cdp, restart, result, heap, save }) => {
  const keyboard = page.keyboard;
  async function exercise() {
    if (process.env.MILESTONE === "b1-b") {
      await page.locator("canvas").click({ position: { x: 600, y: 350 } });
      await page.waitForFunction(() => !!document.pointerLockElement);
      await keyboard.press("x");
      await page.waitForFunction(() => window.rig.hero.userData.combat === "Armed");
      await page.mouse.down();
      await page.mouse.up();
      await page.waitForFunction(() => window.rig.hero.getObjectByName("Sword trail").visible);
    }
    await keyboard.down("w");
    await page.waitForFunction(() => window.rig.hero.position.z < 23.6);
    if (process.env.MILESTONE === "b1-b") {
      await keyboard.down("f");
      await page.waitForFunction(() => window.rig.hero.userData.combat === "Blocking");
    }
    await restart();
    // No keyup before restart. Verify the old key state was discarded.
    await page.waitForTimeout(140);
    await keyboard.up("w");
    if (process.env.MILESTONE === "b1-b") {
      await keyboard.up("f");
      assert.deepEqual(
        await page.evaluate(() => {
          const { scene, hero } = window.rig;
          return [
            hero.userData.combat,
            hero.userData.swings,
            hero.getObjectByName("Sword").parent.name,
            hero.getObjectByName("Sword trail").visible,
            scene.getObjectByName("Forest Wolf").userData.state,
          ];
        }),
        ["Sheathed", 0, "Scabbard", false, "idle"],
      );
    }
    assert.ok(await page.evaluate(() => Math.abs(window.rig.hero.position.z - 24) < 0.03));
    await keyboard.press("g");
    await page.locator(".controls").waitFor({ state: "hidden" });
    await keyboard.press("g");
    await page.locator(".controls").waitFor();
  }
  async function snapshot(count) {
    const { result: events } = await cdp.send("Runtime.evaluate", {
      expression: `[window, document, document.querySelector('canvas')].map(target =>
     Object.fromEntries(Object.entries(getEventListeners(target)).map(([type,list])=>[type,list.length])))`,
      includeCommandLineAPI: true,
      returnByValue: true,
    });
    assert.ok(events.value[0].keydown && events.value[2].wheel);
    const resources = await page.evaluate(() => {
      const { renderer, scene, hero } = window.rig;
      return {
        ...renderer.info.memory,
        programs: renderer.info.programs.length,
        skeleton: hero.getObjectByName("Hips").uuid,
        skinnedMeshes: hero.getObjectsByProperty("isSkinnedMesh", true).length,
        wolf: scene.getObjectByName("Forest Wolf")?.uuid,
        trail: hero.getObjectByName("Sword trail")?.uuid,
        heroAttached: scene.children.includes(hero),
        canvases: document.querySelectorAll("canvas").length,
      };
    });
    assert.ok(resources.heroAttached && resources.canvases === 1);
    await cdp.send("HeapProfiler.collectGarbage");
    const memory = await heap();
    const dom = await cdp.send("Memory.getDOMCounters");
    result.samples.push({ count, resources, listeners: events.value, dom, memory });
    console.log(count, resources, dom, memory.usedSize);
    save();
    const baseline = result.samples[0];
    assert.deepEqual(events.value, baseline.listeners);
    assert.deepEqual(resources, baseline.resources);
  }
  result.warmup = 5;
  result.samples = [];
  for (let i = 0; i < result.warmup; i++) await exercise();
  await snapshot(0);
  for (let i = 1; i <= 30; i++) {
    await exercise();
    if (i % 5 === 0) await snapshot(i);
  }
  await keyboard.press("ShiftLeft");
  await page.waitForFunction(() => window.rig.hero.getObjectByName("Hips").rotation.x < -0.7);
  assert.equal(await page.getByRole("meter", { name: "Stamina" }).getAttribute("value"), "76");
  await page.waitForFunction(() => window.rig.hero.getObjectByName("Hips").rotation.x > -0.7);
  await keyboard.press("Space");
  await page.waitForFunction(() => window.rig.hero.position.y - window.rig.shade.position.y > 0.55);
  console.log("Restart checks passed");
});
