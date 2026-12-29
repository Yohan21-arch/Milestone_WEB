import {potion} from '../combat/survival.ts'
import { create } from "zustand";
import type { Conversation } from "../npc/dialogue";
import type { Site } from "../lore/sites";
type DialogueView = {
  type: "talk";
  name: string;
  profession: string;
  speakerX: number;
  page: NonNullable<Conversation["page"]>;
  choose: (index: number) => void;
  cancel: () => void;
};
export const presets = {
  Low: { ratio: 0.72, far: 125, map: 1024, detail: 0 },
  Medium: { ratio: 1, far: 160, map: 2048, detail: 1 },
  High: { ratio: 1.5, far: 200, map: 4096, detail: 2 },
};
export type Quality = keyof typeof presets;
export const useGame = create(() => ({
  clock:"08:00", advanceTime:null as null | (()=>void), inCombat:false,mx:0,mz:24,atlas:false,paused: false,
  prompt: null as string | null,
  interaction: null as DialogueView | {type:'rest'; cancel:()=>void} | { type: 'reading'; site: Site; cancel: () => void } | null,
  locked: false,
  help: false,
  quality: "Low" as Quality,
  sensitivity: 1,
  showFPS: false,
  restart: 0,
  stamina: 100,
  health: 100,
  potions:potion.starting,drinkProgress:0,parryCooldown:0,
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
  useGame.getState().interaction?.cancel();
  useGame.setState({ paused: true, atlas: false });
  if (document.pointerLockElement) document.exitPointerLock();
}
