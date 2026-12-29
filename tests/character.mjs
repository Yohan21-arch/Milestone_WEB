import assert from "node:assert/strict";
import { check } from "./production.mjs";

await check("character", async ({ page, result, restart }) => {
  const key = page.keyboard;
  result.model = await page.evaluate(() => {
    const { hero } = window.rig;
    const parts = hero.getObjectsByProperty("isSkinnedMesh", true);
    const skeleton = parts[0].skeleton;
    const animated = new Set();
    const states = new Set();
    window.rig.log = { animated, states };
    function observe() {
      states.add(hero.userData.animation);
      for (const bone of skeleton.bones) if (Math.abs(bone.rotation.x) > 0.25) animated.add(bone.name);
      requestAnimationFrame(observe);
    }
    observe();
    return {
      triangles: parts.reduce((n, p) => n + p.geometry.index.count / 3, 0),
      meshes: parts.length,
      skeletons: new Set(parts.map((p) => p.skeleton)).size,
      bones: skeleton.bones.map((b) => b.name),
    };
  });
  assert.equal(result.model.skeletons, 1);
  for (const bone of ["LeftGrip", "RightGrip", "BackSocket", "Scabbard", "Sword"])
    assert.ok(result.model.bones.includes(bone));
  const state = (name) => page.waitForFunction((n) => window.rig.hero.userData.animation === n, name);
  await state("idle");
  await key.down("w");
  await state("run");
  await key.down("ControlLeft");
  await state("sprint");
  await key.press("Space");
  await state("airborne");
  await page.waitForFunction(() => window.rig.hero.position.y - window.rig.shade.position.y > 0.55);
  await state("landing");
  await key.up("ControlLeft");
  await key.press("ShiftLeft");
  await state("dodge");
  await page.waitForFunction(() => window.rig.hero.getObjectByName("Hips").rotation.x < -2);
  await key.up("w");
  await state("idle");
  result.observed = await page.evaluate(() => ({
    states: [...window.rig.log.states],
    bones: [...window.rig.log.animated],
  }));
  for (const name of ["idle", "walk", "run", "sprint", "takeoff", "airborne", "landing", "dodge"])
    assert.ok(result.observed.states.includes(name), name);
  for (const name of ["Hips", "Spine", "LeftThigh", "RightShin", "RightArm", "LeftForearm"])
    assert.ok(result.observed.bones.includes(name), name);
  await restart();
  await state("idle");
  await page.route("**/swordsman-*.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: 'throw new Error("Test: model unavailable")' }),
  );
  await page.reload();
  await page.waitForFunction(
    () => window.rig.scene?.getObjectByName("Player")?.userData.model === "fallback",
  );
  await page.evaluate(() => {
    window.rig.hero = window.rig.scene.getObjectByName("Player");
  });
  await key.down("w");
  await page.waitForFunction(() => window.rig.hero.position.z < 23);
  await key.up("w");
  await restart();
  assert.ok(
    await page.evaluate(
      () =>
        window.rig.hero.visible && window.rig.hero.getObjectsByProperty("isInstancedMesh", true).length > 0,
    ),
  );
  if (process.env.MILESTONE === "b1-b") {
    const { playEncounter } = await import("./combat-play.mjs");
    await page.locator("canvas").click({ position: { x: 600, y: 350 } });
    await page.waitForFunction(() => !!document.pointerLockElement);
    result.fallbackCombat = await page.evaluate(playEncounter, { strategy: "assault" });
    assert.equal(result.fallbackCombat.outcome, "victory");
    assert.ok(result.fallbackCombat.hits > 0);
  }
  result.fallback = "passed";
  console.log(result);
});
