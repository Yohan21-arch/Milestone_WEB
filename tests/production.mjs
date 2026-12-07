import { workingSet } from "./working-set.mjs";
import { launch } from "./launch.mjs";
import { cpus, totalmem, release } from "node:os";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

export async function check(name, run) {
  const channel = process.env.BROWSER || "chrome";
  const { browser, close } = await launch(channel);
  let working;
  const out = `test-results/${process.env.MILESTONE || 'b1-a'}/${channel}`;
  mkdirSync(out, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.setDefaultNavigationTimeout(60000);
    const cdp = await page.context().newCDPSession(page);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    // Observe Three.js objects via its DevTools events. No game state is written.
    await page.addInitScript(() => {
      const bus = new EventTarget();
      window.__THREE_DEVTOOLS__ = bus;
      const rig = {};
      window.rig = rig;
      bus.addEventListener("observe", ({ detail: o }) => {
        if (o.isWebGLRenderer) rig.renderer = o;
        if (o.isScene) rig.scene = o;
      });
    });
    if (process.env.LOOPBACK_RESPONSE === "1") {
      const origin = new URL(process.env.URL).origin;
      if (new URL(origin).hostname !== "127.0.0.1") throw Error("Expected loopback preview");
      await page.route(`${origin}/**`, async route => {
        const response = await fetch(route.request().url());
        await route.fulfill({status:response.status,contentType:response.headers.get("content-type") || "application/octet-stream",body:Buffer.from(await response.arrayBuffer())});
      });
    }
    await page.goto(process.env.URL || "http://127.0.0.1:4173");
    await page.waitForFunction(
      () => window.rig.scene?.children.length >= 5 && window.rig.renderer?.info.render.calls > 5,
    );
    const info = await page.evaluate(() => {
      const { scene, renderer } = window.rig;
      const gl = renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const [env, hero, sun, shade] = ["Valley", "Player", "Sun", "GroundShadow"].map((n) =>
        scene.getObjectByName(n),
      );
      if (
        !sun.isDirectionalLight ||
        !hero.isGroup ||
        !shade.isMesh ||
        document.querySelector("canvas").dataset.probe
      )
        throw Error("Expected production B0 scene");
      Object.assign(window.rig, { env, hero, sun, shade });
      return { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown", dpr: devicePixelRatio };
    });
    await page.waitForFunction(() => window.rig.hero.userData.model === "swordsman");
    const result = {
      channel,
      version: browser.version(),
      os: release(),
      cpu: cpus()[0].model,
      ramBytes: totalmem(),
      ...info,
      errors,
    };
    const click = (label) => page.getByRole("button", { name: label, exact: true }).click();
    const restart = async (preset) => {
      await page.keyboard.press("Escape");
      if (preset) await click(preset);
      await click("Restart scene");
      await page.waitForFunction(
        () => !document.querySelector("dialog") && Math.abs(window.rig.hero.position.z - 24) < 0.03,
      );
    };
    if (name === "soak" || name === "soak-low" || name === "combat-soak") working = await workingSet(browser);
    const heap = async () => ({ ...(await cdp.send("Runtime.getHeapUsage")), ...(await working?.read()) });
    const save = () => writeFileSync(`${out}/${name}.json`, `${JSON.stringify(result, null, 2)}\n`);
    console.log(result);
    await run({ page, cdp, result, click, restart, heap, save, out });
    save();
    assert.deepEqual(errors, []);
  } finally {
    working?.close();
    await close();
  }
}
