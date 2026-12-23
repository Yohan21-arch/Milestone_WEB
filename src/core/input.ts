import { pause, useGame } from "./state";
export function controls(canvas: HTMLCanvasElement, interact: () => void) {
  const keys = new Set<string>();
  const input = { yaw: 0, pitch: -0.018, range: 4.55, jump: false, dodge: false };
  let defending=false;
  const combat = { potion:false,parry:false, target:false, draw: false, attack: false, interrupt: false, gap: false };
  const consume = () => {
    combat.potion = combat.parry = combat.target = combat.draw = combat.attack = combat.interrupt = combat.gap = false;
  };
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const clear = () => {
    defending=false;
    keys.clear();
    consume();
    input.jump = input.dodge = false;
  };
  let releasingForInteraction = false;
  function playing(){const s=useGame.getState();return !s.interaction&&!s.paused&&!s.atlas&&s.health>0}
  function lock() {
    if (!playing()) return;
    if (!document.pointerLockElement)
      canvas.requestPointerLock?.()?.catch(() => {}); // Middle drag is the uncaptured fallback.
  }
  canvas.addEventListener(
    "mousedown",
    (e) => {
      if(!playing())return
      if(e.button===2){
        if(!defending)combat.parry=true
        defending=true
      }
      if(e.button===1)e.preventDefault()
      if(e.button===0&&document.pointerLockElement===canvas)combat.attack=true
    },
    options,
  );
  canvas.addEventListener("click", lock, options);
  window.addEventListener("mouseup",e=>{if(e.button===2)defending=false},options)
  canvas.addEventListener("contextmenu",e=>{if(playing() || useGame.getState().atlas)e.preventDefault()},options)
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
  window.addEventListener("blur", ()=>{clear();pause()}, options);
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
      if(s.interaction?.type==="rest"){
        if(e.repeat)return
        if(e.code==="Escape"||e.code==="KeyT"){
          e.preventDefault()
          s.interaction.cancel()
          return
        }
        if(!/^(Key[WASD]|Space|ShiftLeft)$/.test(e.code))return
        s.interaction.cancel()
      }else if (s.interaction) {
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
      if(e.code==="KeyM"&&!e.repeat&&!s.paused&&s.health>0&&!e.ctrlKey&&!e.metaKey&&!e.altKey){useGame.setState({atlas:!s.atlas});return}
      if(s.atlas && !/^(Key[WASDC]|ControlLeft|Space)$/.test(e.code))return
      if (!s.health || s.paused || e.metaKey || e.altKey) return;
      if(e.code==="KeyL"&&!s.atlas&&!e.ctrlKey){
        e.preventDefault()
        if(!e.repeat&&!keys.has(e.code))combat.target=true
        keys.add(e.code)
        return
      }
      if (e.code === "KeyT" && !e.repeat && !e.ctrlKey) {
        interact();
        return;
      }
      if (!/^(Key[WASDHGXFQEC]|Space|ShiftLeft|ControlLeft)$/.test(e.code)) return;
      e.preventDefault();
      if (e.repeat||keys.has(e.code)) return;
      keys.add(e.code);
      if (e.code === "KeyX") combat.draw = true;
      if (e.code === "KeyQ") combat.interrupt = true;
      if (e.code === "KeyE") combat.gap = true;
      if (e.code === "Space") input.jump = true;
      if (e.code==="ShiftLeft") input.dodge = true;
      if(e.code==="KeyH")combat.potion=true
      if (e.code === "KeyG") useGame.setState({ help: !s.help });
    },
    options,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), options);
  window.addEventListener(
    "mousemove",
    (e) => {
      const s = useGame.getState();
      const drag=(e.buttons&4)||((e.buttons&2)&&(s.combatState==="Sheathed"||s.combatState==="Riding"))
      if ((s.interaction&&s.interaction.type!=="rest") || s.paused || (!s.locked && !drag)) return;
      const rate = 0.0024 * s.sensitivity;
      input.yaw -= e.movementX * rate;
      input.pitch = Math.max(-0.32, Math.min(1.18, input.pitch + e.movementY * rate));
    },
    options,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (playing() || useGame.getState().atlas)
        input.range = Math.max(2.65, Math.min(6.4, input.range + Math.sign(e.deltaY) * 0.35));
    },
    options,
  );
  const unsubscribe = useGame.subscribe((s, prev) => {
    if (!s.health && prev.health) {
      clear();
      if (s.atlas) useGame.setState({atlas:false});
    }
    // Keep held locomotion keys and pointer capture when opening the live atlas.
    if (s.atlas && !prev.atlas) {
      defending=false;
      keys.delete("KeyF");
      consume();
      input.dodge=false;
    }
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
        block: defending||keys.has("KeyF"),
        walk: keys.has("KeyC"),
        right: Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        forward: Number(keys.has("KeyW")) - Number(keys.has("KeyS")),
        sprint: keys.has("ControlLeft"),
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
