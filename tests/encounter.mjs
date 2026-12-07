import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { check } from "./production.mjs";
import { playEncounter } from "./combat-play.mjs";
await check("encounter", async ({ page, result, restart, out, save }) => {
  const canvas = page.locator("canvas");
  const begin = async () => {
    await canvas.click({ position: { x: 600, y: 350 } });
    await page.waitForFunction(() => !!document.pointerLockElement);
    assert.equal(await page.evaluate(() => window.rig.hero.userData.swings), 0);
  };
  const store = (run, prefix = "") => {
    const frames = {};
    for (const [label, { png, ...meta }] of Object.entries(run.images)) {
      writeFileSync(`${out}/${prefix}${label}.png`, Buffer.from(png.split(",")[1], "base64"));
      frames[label] = meta;
    }
    return { ...run, images: frames };
  };
  result.presets = [];
  for (const preset of ["Low", "Medium", "High"]) {
    await restart(preset);
    await begin();
    const record = preset === "Low" && result.channel === "chrome";
    if (record)
      await page.evaluate(() => {
        const stream = window.rig.renderer.domElement.captureStream(30),
          rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 1800000 });
        window.endCombatMovie = () =>
          new Promise((resolve) => {
            rec.ondataavailable = ({ data }) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result.split(",")[1]);
              reader.readAsDataURL(data);
              for (const track of stream.getTracks()) track.stop();
            };
            rec.stop();
          });
        rec.start();
      });
    const play = page.evaluate(playEncounter, {
      capture: preset === "Low",
      sideView: true,
      strategy: preset === "Low" ? "duel" : "assault",
    });
    await Promise.all([
      play,
      page
        .waitForFunction(
          () => window.rig.scene.getObjectByName("Forest Wolf").userData.state === "anticipation",
          undefined,
          { polling: "raf" },
        )
        .then(() => page.screenshot({ path: `${out}/${preset.toLowerCase()}.png` })),
    ]);
    const run = store(await play);
    if (record) {
      writeFileSync(
        `${out}/combat.webm`,
        Buffer.from(await page.evaluate(() => window.endCombatMovie()), "base64"),
      );
      result.cost = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const { hero, renderer, scene } = window.rig,
              wolf = scene.getObjectByName("Forest Wolf"),
              skin = wolf.getObjectByProperty("isSkinnedMesh", true),
              trail = hero.getObjectByName("Sword trail");
            const original = scene.onAfterRender;
            scene.onAfterRender = (_r, _s, camera) => {
              scene.onAfterRender = original;
              const draw = () => {
                renderer.render(scene, camera);
                return renderer.info.render.calls;
              };
              const baseline = draw();
              wolf.visible = false;
              const withoutWolf = draw();
              wolf.visible = true;
              trail.visible = true;
              const withTrail = draw();
              trail.visible = false;
              draw();
              resolve({
                baseline,
                withoutWolf,
                withTrail,
                wolfTriangles: skin.geometry.index.count / 3,
                wolfBones: skin.skeleton.bones.length,
                trailTriangles: trail.geometry.attributes.position.count / 3,
                ...renderer.info.memory,
              });
            };
          }),
      );
    }
    result.presets.push({ preset, ...run });
    save();
    assert.equal(run.outcome, "victory");
    if (preset === "Low") {
      assert.ok(run.blocks && run.evades && run.interrupts && run.counts.finish);
    }
    if (preset === "Low") {
      await page.waitForTimeout(550);
      await page.screenshot({ path: `${out}/victory-hud.png` });
    }
  }
  await restart("Low");
  await begin();
  result.defeat = store(
    await page.evaluate(playEncounter, { capture: true, strategy: "lose", sideView: true }),
    "loss-",
  );
  assert.equal(result.defeat.outcome, "defeat");
  await page.getByRole("button", { name: "Retry encounter" }).waitFor();
  await page.screenshot({ path: `${out}/retry.png` });
  await page.getByRole("button", { name: "Retry encounter" }).click();
  await page.waitForFunction(
    () => window.rig.hero.userData.combat === "Sheathed" && Math.abs(window.rig.hero.position.z - 24) < 0.03,
  );
  assert.equal(await page.getByRole("meter", { name: "Health", exact: true }).getAttribute("value"), "100");
  result.retry = true;
  const state = (label) => page.waitForFunction((s) => window.rig.hero.userData.combat === s, label);
  await page.keyboard.press("x");
  await state("Armed");
  await begin();
  assert.equal(
    await page.evaluate(() => window.rig.hero.getObjectByName("Sword").parent.parent.name),
    "RightGrip",
  );
  await page.keyboard.down("f");
  await state("Blocking");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("q");
  await page.keyboard.press("e");
  await page.keyboard.press("x");
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page.keyboard.up("f");
  await state("Armed");
  assert.equal(await page.evaluate(() => window.rig.hero.userData.swings), 0);
  await page.keyboard.press("x");
  await state("Sheathed");
  assert.equal(await page.evaluate(() => window.rig.hero.getObjectByName("Sword").parent.name), "Scabbard");
  result.captureFocusAndSheathe = true;
});
