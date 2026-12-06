import { check } from "./production.mjs";

await check("captures", async ({ page, restart, click, out, result }) => {
  result.captures = [];
  async function capture(file) {
    await page.screenshot({ path: `${out}/${file}.png` });
    result.captures.push(file);
  }
  const key = page.keyboard;
  for (const preset of ["Low", "Medium", "High"]) {
    await restart(preset);
    await page.waitForTimeout(850);
    await capture(preset.toLowerCase());
  }
  await key.press("Escape");
  await capture("settings");
  await click("Resume");
  await key.press("h");
  await key.down("w");
  await key.down("Shift");
  await page.waitForFunction(() => window.rig.hero.position.z < 17);
  await key.press("Space");
  await page.waitForFunction(() => window.rig.hero.position.y - window.rig.shade.position.y > 0.65);
  await capture("jump");
  await page.waitForFunction(() => window.rig.hero.position.z < 3);
  await key.up("Shift");
  await key.press("Control");
  await page.waitForFunction(() => window.rig.hero.children[0].rotation.x < -0.95);
  await capture("roll");
  await key.up("w");
  await page.waitForTimeout(700);
  await page.mouse.move(730, 290);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(320, 365);
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(300);
  await capture("village");
});
