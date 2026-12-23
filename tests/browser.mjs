import { layout } from "../src/world/settlement.js";
import { launch } from "./launch.mjs";
import assert from "node:assert/strict";
const channel = process.env.BROWSER || "chrome";
const { browser, close } = await launch(channel);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
      console.error(msg.text());
    }
  });
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(60000);
  await page.goto(process.env.URL || "http://127.0.0.1:5173");
  const canvas = page.locator("canvas");
  const probe = async () => JSON.parse(await canvas.getAttribute("data-probe"));
  const wait = async (check) => {
    const end = Date.now() + 9000;
    while (Date.now() < end) {
      if (check(await probe())) return;
      await page.waitForTimeout(20);
    }
    throw Error(`Timed out: ${check} ${JSON.stringify(await probe())}`);
  };
  await page.locator("canvas[data-probe]").waitFor({ timeout: 60000 });
  await wait((s) => s.draws > 5 && s.ground);
  console.log(
    browser.version(),
    await canvas.evaluate((c) => {
      const gl = c.getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown GPU";
    }),
    await probe(),
  );
  await page.screenshot({ path: `test-results/${process.env.MILESTONE || 'b1-a'}/${channel}/dev.png` });
  const key = page.keyboard,
    mouse = page.mouse;
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const meter = (name) => page.getByRole("meter", { name }).getAttribute("value");
  const menu = () => key.press("Escape");
  const reset = async () => {
    await menu();
    await click("Restart scene");
    await wait(
      (s) => Math.abs(s.pos.z - 24) < 0.03 && Math.abs(s.pos.x) < 0.03 && s.ground && s.view.yaw === 0,
    );
  };
  assert.equal(await meter("Health"), "100");
  assert.equal(await meter("Stamina"), "100");
  for (const [k, axis, sign] of [
    ["w", "z", -1],
    ["s", "z", 1],
    ["a", "x", -1],
    ["d", "x", 1],
  ]) {
    const start = (await probe()).pos[axis];
    await key.down(k);
    await wait((s) => sign * (s.pos[axis] - start) > 0.65);
    await key.up(k);
    await reset();
  }
  await key.press("Space");
  await wait((s) => !s.ground);
  await wait((s) => s.ground);
  await key.press("ShiftLeft");
  await wait((s) => s.roll > 0);
  assert.ok(Number(await meter("Stamina")) <= 76);
  await reset();
  await mouse.move(600, 360);
  await mouse.down({ button: "right" });
  await mouse.move(880, 430);
  await mouse.up({ button: "right" });
  await mouse.wheel(0, 80);
  await wait((s) => s.view.yaw < -0.5 && s.view.pitch > 0.12 && s.view.range > 4.6);
  await key.down("w");
  await wait((s) => s.pos.x > 0.45);
  await key.up("w");
  await reset();
  // A single press opens parry, held RMB becomes guard, and focus loss clears both.
  const combat = label => page.waitForFunction(label => document.querySelector(".combat-state")?.textContent === label, label)
  await key.press("x")
  await combat("Armed")
  await mouse.down({button:"right"})
  await combat("Parrying")
  await combat("Blocking")
  await mouse.up({button:"right"})
  await combat("Armed")
  await key.down("f")
  await combat("Blocking")
  await key.up("f")
  await combat("Armed")
  await mouse.down({button:"right"})
  await key.down("w")
  await key.down("ControlLeft")
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")))
  await click("Resume")
  await combat("Armed")
  await page.waitForTimeout(550)
  const stopped=(await probe()).pos
  await page.waitForTimeout(200)
  assert.deepEqual((await probe()).pos,stopped)
  await mouse.up({button:"right"})
  await key.up("ControlLeft")
  await key.up("w")
  await reset()
  await canvas.click();
  await page.waitForFunction(() => document.pointerLockElement);
  // Exercise the public game with real keydown/keyup under pointer lock.
  const marker = page.locator(".atlas i");
  await key.down("w");
  await wait((s) => s.pos.z < 23.8);
  await key.press("m");
  await marker.waitFor();
  const onOpen = (await probe()).pos.z;
  await wait((s) => s.pos.z < onOpen - 1.5);
  await key.up("w");
  // Click in place. Moving a locked pointer rotates the camera and would
  // offset the absolute yaw expected by the later sensitivity test.
  await mouse.down();
  await mouse.up();
  await page.waitForTimeout(520);
  const onMap = (await probe()).pos;
  const coords = await marker.evaluate((el) =>
    [el.style.left, el.style.top].map((n) => (parseFloat(n) - 50) * 5.5),
  );
  assert.ok(Math.hypot(coords[0] - onMap.x, coords[1] - onMap.z) < 0.15);
  assert.equal(await page.evaluate(() => document.pointerLockElement === document.querySelector("canvas")), true);
  await combat("Sheathed");
  await key.down("s");
  await wait((s) => s.pos.z > onMap.z + 0.6);
  await key.press("m");
  await marker.waitFor({ state: "detached" });
  await wait((s) => s.pos.z > onMap.z + 1.4);
  await key.up("s");
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), true);
  console.log("M overlay kept pointer lock, movement and marker", onOpen, onMap, coords);
  await page.evaluate(() => document.exitPointerLock());
  await page.getByRole("dialog").waitFor();
  await page.getByLabel("Show FPS").check();
  await page.getByRole("slider").focus();
  await key.press("End");
  assert.equal(await page.getByRole("slider").inputValue(), "2.5");
  const initial = await probe();
  for (const [q, far, map, width] of [
    ["High", 200, 4096, 1280],
    ["Medium", 160, 2048, 1280],
    ["Low", 125, 1024, 921],
  ]) {
    await click(q);
    await wait((s) => s.far === far && s.map === map);
    await page.waitForFunction((w) => document.querySelector("canvas").width === w, width);
  }
  await key.down("w");
  await page.waitForTimeout(250);
  await key.up("w");
  assert.deepEqual((await probe()).pos, initial.pos);
  await click("Resume");
  await mouse.move(500, 350);
  await mouse.down({ button: "right" });
  await mouse.move(600, 350);
  await mouse.up({ button: "right" });
  await wait((s) => Math.abs(s.view.yaw + 0.6) < 0.02);
  await reset();
  await page.waitForTimeout(1500);
  console.log(await page.locator(".stats").textContent());
  await key.down("w");
  await key.down("ControlLeft");
  const timings = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let start, last;
        const intervals = [];
        function sample(t) {
          if (last) intervals.push(t - last);
          start ??= t;
          last = t;
          if (t - start >= 6000) resolve(intervals);
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),
  );
  console.log(
    "Low FPS",
    (1000 * timings.length) / timings.reduce((a, b) => a + b, 0),
    "p95 ms",
    timings.sort((a, b) => a - b)[Math.floor(0.95 * timings.length)],
    await probe(),
  );
  assert.ok(Number(await meter("Stamina")) < 100);
  await wait((s) => s.pos.z < -23.8);
  await page.waitForTimeout(600);
  // The closed manor now terminates this walk at its landing.
  const north = layout().solids.find(s => s.tag === "boundary" && s.z < 0);
  assert.ok(north, "Missing northern perimeter collider");
  const northEdge = north.z + north.d / 2;
  const position = (await probe()).pos;
  assert.ok(position.z > northEdge && position.z < -23.8 && position.z > -25, "Reach the manor without passing the closed door");
  await key.up("ControlLeft");
  await key.up("w");
  await reset();
  assert.equal(await meter("Stamina"), "100");
  assert.equal((await probe()).far, 125);
  // Terrain tiles are pooled. Compare consecutive restarts with the same
  // camera and warmed Low preset instead of the cold pre-exploration cache.
  const settledGeometry = async () => canvas.evaluate(async (element) => {
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
    return JSON.parse(element.dataset.probe).geos;
  });
  const warmed = await settledGeometry();
  await reset();
  assert.equal(await settledGeometry(), warmed, "Restart allocated extra geometries");
  await key.down("w");
  await wait((s) => s.pos.z < 23);
  await key.up("w");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await close();
}
