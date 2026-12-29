// Durations are integer steps of the 60 Hz simulation. Distances are metres.
export const rules = {
	health: 100,
	guardCost: 18,
	guardDamage: 0.3,
	guardArc: 1.15,
	guardBreak: 48,
	dodgeFirst: 4,
	dodgeLast: 14,
	equip: 26,
	chainGrace: 13,
	wolf: {
		homeX: 12,
		homeZ: 15.23,
		notice: 6.3,
		leash: 12,
		investigate: 22,
		reach: 2.2,
		windup: 45,
		lunge: 18,
		recovery: 55,
		damage: 18,
		parryable:true,
		biteReach: 1.38,
		chaseSpeed: 3.8,
		returnSpeed: 2.6,
		lungeSpeed: 6.6,
		radius: 0.33,
	},
};
export const attacks = {
	slash: {
		windup: 15,
		active: 8,
		recovery: 23,
		cost: 9,
		damage: 17,
		range: 1.94,
		arc: 1.12,
		cooldown: 0,
	},
	reverse: {
		windup: 18,
		active: 9,
		recovery: 21,
		cost: 11,
		damage: 20,
		range: 2,
		arc: 1.23,
		cooldown: 0,
	},
	finish: {
		windup: 17,
		active: 15,
		recovery: 9,
		cost: 14,
		damage: 25,
		range: 2.14,
		arc: 0.89,
		cooldown: 0,
	},
	gap: {
		windup: 17,
		active: 7,
		recovery: 20,
		cost: 17,
		damage: 23,
		range: 2,
		arc: 0.9,
		cooldown: 300,
	},
	interrupt: {
		windup: 8,
		active: 11,
		recovery: 4,
		cost: 12,
		damage: 14,
		range: 2.2,
		arc: 0.91,
		cooldown: 210,
	},
} as const;
export type Attack = keyof typeof attacks;
export const combo = ["slash", "reverse", "finish"] as const;
export type Intent = {
	draw?: boolean;
	target?: boolean;
	attack?: boolean;
	block?: boolean;
	parry?:boolean;
	potion?:boolean;
	interrupt?: boolean;
	gap?: boolean;
};
export type Point = { x: number; z: number };
export function bearing(from: Point, to: Point) {
	return Math.atan2(from.x - to.x, from.z - to.z);
}
export function inArc(
	from: Point,
	to: Point,
	yaw: number,
	range: number,
	halfAngle: number,
) {
	const dx = to.x - from.x,
		dz = to.z - from.z,
		length = Math.hypot(dx, dz);
	return (
		length <= range &&
		-dx * Math.sin(yaw) - dz * Math.cos(yaw) >=
			length * Math.cos(halfAngle) - 1e-8
	);
}
export function phase(id: Attack, tick: number) {
	const d = attacks[id];
	return tick < d.windup
		? "windup"
		: tick < d.windup + d.active
			? "active"
			: "recovery";
}
export function invulnerable(roll: number) {
	const age = 30 - roll;
	return roll > 0 && age >= rules.dodgeFirst && age <= rules.dodgeLast;
}
