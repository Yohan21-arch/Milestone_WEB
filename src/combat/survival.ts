import { rules } from "./rules.ts";
import type { CombatState } from "./encounter.ts";
import type { Simulation } from "../core/simulation.ts";

// Durations use the same 60 Hz clock as combat. Reserve nothing until completion.
export const potion = { starting: 3, amount: 35, duration: 90 };
export const defence = { window: 12, cooldown: 48, cost: 8, stagger: 48 };
export const campfires = [{ x: -58, z: 155, radius: 2.65, min: 1.15 }];
export const restRates = { health: 10, stamina: 30 };
type Vital = { health: number };
export function restore(v: Vital, amount: number) {
	const delta = Math.max(0, Math.min(rules.health - v.health, amount));
	if (v.health <= 0) return 0;
	v.health += delta;
	return delta;
}
export function drink(c: CombatState) {
	if (
		!c.health ||
		c.health >= rules.health ||
		!c.potions ||
		c.drinking ||
		c.resting
	)
		return false;
	c.drinking = potion.duration;
	return true;
}
export function advanceDrink(c: CombatState) {
	if (!c.drinking || --c.drinking) return 0;
	const gain = restore(c, potion.amount);
	if (gain) c.potions--;
	return gain;
}
export function safeRest(c: CombatState, p: Simulation["p"]) {
	return (
		c.health > 0 &&
		!c.attack &&
		!c.broken &&
		!c.guard &&
		!c.parry &&
		!c.equip &&
		!c.hurt &&
		!c.drinking &&
		!c.inCombat &&
		!c.targeting &&
		c.threatDistance > 7 &&
		p.ground &&
		!p.roll
	);
}
export function restStep(c: CombatState, p: Simulation["p"]) {
	if (!safeRest(c, p)) {
		c.resting = 0;
		return false;
	}
	// Consume discrete ticks, even when several fixed steps share a frame.
	const before = c.resting++;
	const units = (rate: number) =>
		Math.floor((c.resting * rate) / 60) - Math.floor((before * rate) / 60);
	restore(c, units(restRates.health));
	p.stamina = Math.min(100, p.stamina + units(restRates.stamina));
	p.rest = 2;
	return true;
}
