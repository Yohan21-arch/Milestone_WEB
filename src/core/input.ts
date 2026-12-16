import { pause, useGame } from "./state";
export function controls(canvas: HTMLCanvasElement, interact: () => void) {
  const keys = new Set<string>();
  const input = { yaw: 0, pitch: -0.018, range: 4.55, jump: false, dodge: false };
  const combat = { draw: false, attack: false, interrupt: false, gap: false };
  const consume = () => {
    combat.draw = combat.attack = combat.interrupt = combat.gap = false;
  };
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const clear = () => {
    keys.clear();
    consume();
    input.jump = input.dodge = false;
  };
  let releasingForInteraction = false;
  function lock() {
    if (useGame.getState().interaction) return;
    if (!useGame.getState().paused && useGame.getState().health > 0 && !document.pointerLockElement)
      canvas.requestPointerLock?.()?.catch(() => {}); // Right drag always works.
  }
  canvas.addEventListener(
    "mousedown",
    (e) => {
      if (
        !useGame.getState().interaction &&
        e.button === 0 &&
        document.pointerLockElement === canvas &&
        !useGame.getState().paused &&
        useGame.getState().health > 0
      )
        combat.attack = true;
    },
    options,
  );
  canvas.addEventListener("click", lock, options);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), options);
  document.addEventListener(
    "pointerlockchange",
    () => {
      const locked = document.pointerLockElement === canvas;
      const was = useGame.getState().locked;
      useGame.setState({ locked });
      if (!locked && was && !releasingForInteraction && useGame.getState().health > 0) pause();
      releasingForInteraction = false;
      const s = useGame.getState();
      if (locked && (s.paused || s.interaction)) {
        releasingForInteraction = !!s.interaction;
        document.exitPointerLock();
      }
    },
    options,
  );
  window.addEventListener("blur", pause, options);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) pause();
    },
    options,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      const s = useGame.getState();
      if (s.interaction) {
        if (e.code === "Escape") {
          e.preventDefault();
          s.interaction.cancel();
        } else if (s.interaction.type === "talk" && /^(Digit|Numpad)[1-9]$/.test(e.code)) {
          e.preventDefault();
          if (!e.repeat) s.interaction.choose(Number(e.code.at(-1)) - 1);
        } else if (e.repeat && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
        }
        return;
      }
      if (e.code === "Escape" && !e.repeat) {
        e.preventDefault();
        // A browser may swallow Escape and report only pointerlockchange.
        if (s.paused) useGame.setState({ paused: false });
        else pause();
        return;
      }
      if(e.code==="KeyM"&&!e.repeat&&!s.paused)useGame.setState({atlas:!s.atlas});
      if (!s.health || s.paused || e.metaKey || e.altKey) return;
      if (e.code === "KeyT" && !e.repeat && !e.ctrlKey) {
        interact();
        return;
      }
      if (!/^(Key[WASDHXFQEC]|Space|Shift(Left|Right)|Control(Left|Right))$/.test(e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === "KeyX") combat.draw = true;
      if (e.code === "KeyQ") combat.interrupt = true;
      if (e.code === "KeyE") combat.gap = true;
      if (e.code === "Space") input.jump = true;
      if (e.code.startsWith("Control")) input.dodge = true;
      if (e.code === "KeyH") useGame.setState({ help: !s.help });
    },
    options,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), options);
  window.addEventListener(
    "mousemove",
    (e) => {
      const s = useGame.getState();
      if (s.interaction || s.paused || (!s.locked && !(e.buttons & 2))) return;
      const rate = 0.0024 * s.sensitivity;
      input.yaw -= e.movementX * rate;
      input.pitch = Math.max(-0.32, Math.min(1.18, input.pitch + e.movementY * rate));
    },
    options,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!useGame.getState().paused && !useGame.getState().interaction)
        input.range = Math.max(2.65, Math.min(6.4, input.range + Math.sign(e.deltaY) * 0.35));
    },
    options,
  );
  const unsubscribe = useGame.subscribe((s, prev) => {
    if (s.paused !== prev.paused || !!s.interaction !== !!prev.interaction) clear();
    if (s.interaction && !prev.interaction) releasingForInteraction = document.pointerLockElement === canvas;
    if (s.restart !== prev.restart) {
      clear();
      Object.assign(input, { yaw: 0, pitch: -0.018, range: 4.55 });
    }
  });
  return {
    input,
    read() {
      const action = {
        ...input,
        ...combat,
        block: keys.has("KeyF"),
        walk: keys.has("KeyC"),
        right: Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        forward: Number(keys.has("KeyW")) - Number(keys.has("KeyS")),
        sprint: keys.has("ShiftLeft") || keys.has("ShiftRight"),
      };
      input.jump = input.dodge = false;
      consume();
      return action;
    },
    dispose() {
      abort.abort();
      unsubscribe();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      useGame.setState({ locked: false });
    },
  };
}
