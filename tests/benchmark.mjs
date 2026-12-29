// Run against vite preview after building. RAF measures browser cadence, not GPU execution time.
import { chromium } from "playwright-core";
import { cpus, totalmem } from "node:os";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome", args: ["--enable-gpu"] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(process.env.URL || "http://127.0.0.1:4173");
  const key = page.keyboard;
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  await page.locator("canvas").waitFor();
  await page.waitForTimeout(2500);
  assert.equal(await page.locator("canvas").getAttribute("data-probe"), null);
  console.log(
    cpus()[0].model,
    totalmem() / 2 ** 30,
    "GiB",
    browser.version(),
    await page.locator("canvas").evaluate((c) => {
      const gl = c.getContext("webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown renderer";
    }),
  );
  await page.screenshot({ path: "test-results/production.png" });
  for (const preset of ["Low", "Medium", "High"]) {
    await key.press("Escape");
    await click(preset);
    await click("Restart scene");
    await page.waitForTimeout(1800);
    await key.down("w");
    await key.down("ControlLeft");
    const data = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const times = [];
          let last, first;
          function count(t) {
            first ??= t;
            if (last) times.push(t - last);
            last = t;
            if (t - first < 8500) requestAnimationFrame(count);
            else {
              const c = document.querySelector("canvas");
              times.sort((a, b) => a - b);
              resolve({
                width: c.width,
                height: c.height,
                frames: times.length,
                fps: (1000 * times.length) / (t - first),
                p95: times[Math.floor(0.95 * times.length)],
                max: times.at(-1),
              });
            }
          }
          requestAnimationFrame(count);
        }),
    );
    await key.up("ControlLeft");
    await key.up("w");
    assert.ok(Number(await page.getByRole("meter", { name: "Stamina" }).getAttribute("value")) < 100);
    console.log(preset, data);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
