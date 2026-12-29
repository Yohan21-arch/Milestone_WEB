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
  await key.press("g");
  // Rotate with the same mouse input used during gameplay.
  async function orbit() {
    await page.mouse.move(950, 360);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(295, 360);
    await page.mouse.up({ button: "middle" });
    await page.waitForTimeout(550);
  }
  await orbit();
  await capture("side");
  await orbit();
  await capture("front");
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(600);
  await capture("armour");
  await restart();
  await key.down("w");
  await key.down("ControlLeft");
  await page.waitForFunction(() => window.rig.hero.position.z < 17);
  await capture("sprint");
  await key.press("Space");
  await page.waitForFunction(() => window.rig.hero.position.y - window.rig.shade.position.y > 0.65);
  await capture("jump");
  await page.waitForFunction(() => window.rig.hero.position.z < 3);
  await key.up("ControlLeft");
  await key.press("ShiftLeft");
  await page.waitForFunction(() => window.rig.hero.getObjectByName("Hips").rotation.x < -0.95);
  await capture("roll");
  await key.up("w");
  await page.waitForTimeout(700);
  await page.mouse.move(730, 290);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(320, 365);
  await page.mouse.up({ button: "middle" });
  await page.waitForTimeout(300);
  await capture("village");
});
