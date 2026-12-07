import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch } from "./launch.mjs";
const channel = process.env.BROWSER || "chrome";
const { browser, close } = await launch(channel);
try {
  const page = await browser.newPage();
  await page.goto(process.env.URL || "http://127.0.0.1:5173", { timeout: 60000 });
  await page.locator("canvas[data-probe]").waitFor({ timeout: 60000 });
  const result = await page.evaluate(async () => {
    const { wolfModel } = await import("/src/combat/wolfModel.ts");
    const { swordsman } = await import("/src/player/swordsman.ts");
    function check(make) {
      const model = make(),
        tracked = new Map();
      function track(resource) {
        if (!resource || tracked.has(resource)) return;
        tracked.set(resource, 0);
        resource.addEventListener("dispose", () => tracked.set(resource, tracked.get(resource) + 1));
      }
      const skeletons = new Set();
      model.root.traverse((obj) => {
        if (obj.isMesh) {
          track(obj.geometry);
          track(obj.material);
          track(obj.material.map);
          if (obj.skeleton) skeletons.add(obj.skeleton);
        }
      });
      for (const sk of skeletons) {
        sk.computeBoneTexture();
        track(sk.boneTexture);
      }
      model.close();
      return {
        resources: tracked.size,
        disposedOnce: [...tracked.values()].filter((v) => v === 1).length,
        skeletons: skeletons.size,
      };
    }
    return { wolf: check(wolfModel), hero: check(swordsman) };
  });
  for (const r of Object.values(result)) {
    assert.ok(r.resources >= 3);
    assert.equal(r.skeletons, 1);
    assert.equal(r.resources, r.disposedOnce);
  }
  const folder = `test-results/b1-b/${channel}`;
  await mkdir(folder, { recursive: true });
  await writeFile(`${folder}/cleanup.json`, JSON.stringify(result, null, 2));
  console.log(result);
} finally {
  await close();
}
