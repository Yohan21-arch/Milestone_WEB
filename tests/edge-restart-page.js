/* Test page only. The game modules are served from the production build. */
const observed = new WeakMap();
const add = EventTarget.prototype.addEventListener;
const remove = EventTarget.prototype.removeEventListener;
const track = (target) => target === window || target === document || target instanceof HTMLCanvasElement;
const captureValue = (options) => (typeof options === "boolean" ? options : Boolean(options?.capture));
EventTarget.prototype.addEventListener = function (type, listener, options) {
  add.call(this, type, listener, options);
  if (!track(this) || !listener || options?.signal?.aborted) return;
  const capture = captureValue(options);
  if (!observed.has(this)) observed.set(this, []);
  const records = observed.get(this);
  if (
    records.some((entry) => entry.type === type && entry.listener === listener && entry.capture === capture)
  )
    return;
  const record = { type, listener, capture, signal: options?.signal };
  records.push(record);
};
EventTarget.prototype.removeEventListener = function (type, listener, options) {
  remove.call(this, type, listener, options);
  if (!track(this)) return;
  const capture = captureValue(options);
  const records = observed.get(this) ?? [];
  const index = records.findIndex(
    (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
  );
  if (index >= 0) records.splice(index, 1);
};
const bus = new EventTarget();
window.__THREE_DEVTOOLS__ = bus;
let scene, renderer;
bus.addEventListener("observe", ({ detail }) => {
  if (detail.isScene) scene = detail;
  if (detail.isWebGLRenderer) renderer = detail;
});
const result = { userAgent: navigator.userAgent, warmup: 5, samples: [], cyclesCompleted: 0, errors: [] };
window.addEventListener("error", (event) => result.errors.push(event.message));
window.addEventListener("unhandledrejection", (event) => result.errors.push(String(event.reason)));
const byText = (text) =>
  [...document.querySelectorAll("button")].find((button) => button.textContent.trim() === text);
const until = async (check, label) => {
  const deadline = performance.now() + 8000;
  while (!check()) {
    if (performance.now() >= deadline) throw Error(label);
    await new Promise(requestAnimationFrame);
  }
};
const assert = (condition, label) => {
  if (!condition) throw Error(label);
};
function key(code, down = true) {
  window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, cancelable: true }));
}
function tap(code) {
  key(code);
  key(code, false);
}
async function run() {
  const canvas = renderer.domElement;
  const hero = scene.getObjectByName("Player");
  const sword = hero.getObjectByName("Sword");
  const trail = hero.getObjectByName("Sword trail");
  const wolf = scene.getObjectByName("Forest Wolf");
  const shade = scene.getObjectByName("GroundShadow");
  const combat = () => hero.userData.combat;
  canvas.addEventListener("webglcontextlost", () => result.errors.push("WebGL context lost"));
  const gl = renderer.getContext();
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  result.gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null;
  function snapshot(count) {
    const resources = {
      ...renderer.info.memory,
      programs: renderer.info.programs.length,
      skeleton: hero.getObjectByName("Hips").uuid,
      wolf: wolf.uuid,
      trail: trail.uuid,
      canvases: document.querySelectorAll("canvas").length,
    };
    const listeners = [window, document, canvas].map((target) => {
      const counts = {};
      for (const entry of observed.get(target) ?? []) {
        if (!entry.signal?.aborted) counts[entry.type] = (counts[entry.type] ?? 0) + 1;
      }
      return counts;
    });
    assert(
      resources.canvases === 1 && listeners[0].keydown === 1 && listeners[2].mousedown > 0,
      "Invalid baseline",
    );
    if (count > 0) {
      assert(
        JSON.stringify(resources) === JSON.stringify(result.samples[0].resources),
        "Renderer resources changed",
      );
      assert(
        JSON.stringify(listeners) === JSON.stringify(result.samples[0].listeners),
        "Active listener registrations changed",
      );
    }
    result.samples.push({ count, resources, listeners });
  }
  for (let cycle = 0; cycle < 35; cycle++) {
    tap("KeyX");
    await until(() => combat() === "Armed", "Draw");
    if (cycle === 0) {
      await until(() => document.pointerLockElement === canvas, "Initial pointer lock");
      canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
      await until(() => trail.visible, "Active sword trail");
      await until(() => combat() === "Armed", "Attack recovery");
      result.swordTrailExercised = true;
    }
    key("KeyW");
    await until(() => hero.position.z < 23.6, "Move");
    key("KeyF");
    await until(() => combat() === "Blocking", "Block");
    tap("Escape");
    await until(() => byText("Restart scene"), "Pause settings");
    await until(() => !document.pointerLockElement, "Release pointer lock");
    byText("Restart scene").click();
    await until(
      () =>
        !document.querySelector("dialog") && combat() === "Sheathed" && Math.abs(hero.position.z - 24) < 0.03,
      "Reset",
    );
    await new Promise((resolve) => setTimeout(resolve, 140));
    assert(
      Math.abs(hero.position.z - 24) < 0.03 && combat() === "Sheathed",
      "Held input persisted through reset",
    );
    key("KeyW", false);
    key("KeyF", false);
    assert(
      sword.parent.name === "Scabbard" &&
        !trail.visible &&
        hero.userData.swings === 0 &&
        wolf.userData.state === "idle",
      "Combat reset",
    );
    tap("KeyH");
    await until(() => !document.querySelector(".controls"), "Hide guide");
    tap("KeyH");
    await until(() => document.querySelector(".controls"), "Show guide");
    result.cyclesCompleted++;
    if (cycle >= 4 && (cycle - 4) % 5 === 0) snapshot(cycle - 4);
    document.title = `Edge restart validation ${result.cyclesCompleted}/35`;
  }
  tap("ControlLeft");
  await until(() => hero.getObjectByName("Hips").rotation.x < -0.7, "Dodge after restart");
  assert(document.querySelector('meter[aria-label="Stamina"]').value === 76, "Dodge stamina");
  await until(() => hero.getObjectByName("Hips").rotation.x > -0.7, "Dodge completion");
  tap("Space");
  await until(() => hero.position.y - shade.position.y > 0.55, "Jump after restart");
  assert(result.errors.length === 0, "Page errors");
  result.postRestartInputs = { dodge: true, jump: true };
}
async function start() {
  const status = document.getElementById("edge-run");
  try {
    await until(
      () => scene?.getObjectByName("Player")?.userData.model === "swordsman",
      "Production game load",
    );
    const canvas = renderer.domElement;
    status.textContent = "Click here to start 35 Edge restart cycles";
    status.addEventListener(
      "click",
      async () => {
        status.hidden = true;
        try {
          await canvas.requestPointerLock();
          await run();
          status.textContent = "Passed 35 consecutive Edge restarts";
        } catch (error) {
          result.errors.push(error.message);
          status.textContent = `Edge validation failed: ${error.message}`;
        }
        document.title = status.textContent;
        status.hidden = false;
        await fetch("/result", { method: "POST", body: JSON.stringify(result) });
      },
      { once: true },
    );
  } catch (error) {
    status.textContent = error.message;
  }
}
document.addEventListener("DOMContentLoaded", start, { once: true });
