import { create } from "zustand";
export const presets = {
  Low: { ratio: 0.72, far: 125, map: 1024, detail: 0 },
  Medium: { ratio: 1, far: 160, map: 2048, detail: 1 },
  High: { ratio: 1.5, far: 200, map: 4096, detail: 2 },
};
export type Quality = keyof typeof presets;
export const useGame = create(() => ({
  mx:0,mz:24,atlas:false,paused: false,
  locked: false,
  help: false,
  quality: "Low" as Quality,
  sensitivity: 1,
  showFPS: false,
  restart: 0,
  stamina: 100,
  health: 100,
  wolfHealth: 100,
  wolfMode: "idle",
  combatState: "Sheathed",
  feedback: "",
  gap: 0,
  interrupt: 0,
  heading: 0,
  fps: 0,
  stats: "",
}));
export function pause() {
  useGame.setState({ paused: true });
  if (document.pointerLockElement) document.exitPointerLock();
}
