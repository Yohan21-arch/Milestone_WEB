import { height } from "../src/world/land.ts";
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { simulate, type Action } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";
import { bladeContact } from "../src/combat/blade.ts";
import { navigation } from "../src/combat/navigation.ts";
import { forestWolf } from "../src/combat/wolf.ts";
import {
	attacks,
	invulnerable,
	phase,
	rules,
	type Intent,
} from "../src/combat/rules.ts";
await R.init();
const idle = {
	yaw: 0,
	forward: 0,
	right: 0,
	jump: false,
	dodge: false,
	sprint: false,
};
function fixture(t: TestContext) {
	const sim = simulate([]);
	t.after(sim.dispose);
	for (let i = 0; i < 240; i++)
		sim.tick({ ...idle, right: i < 180 ? 1 : 0, forward: i < 180 ? 1 : 0 });
	const fight = encounter(sim, []),
		{ w, c } = fight;
	function step(n = 1, input: Partial<Action> & Intent = {}) {
		for (let i = 0; i < n; i++) fight.tick({ ...idle, ...input });
	}
	function place(mode: typeof w.mode = "recovery") {
		Object.assign(w, {
			x: sim.p.pos.x,
			z: sim.p.pos.z - 1.1,
			yaw: Math.PI,
			mode,
			tick: 0,
			bit: false,
		});
	}
	function arm() {
		step(1, { draw: true });
		step(rules.equip);
		assert.ok(c.armed);
	}
	return { ...fight, sim, step, arm, place };
}
test("all attacks have non-overlapping windup, active and recovery steps", () => {
	for (const [id, d] of Object.entries(attacks)) {
		const k = id as keyof typeof attacks;
		assert.equal(phase(k, d.windup - 1), "windup");
		assert.equal(phase(k, d.windup), "active");
		assert.equal(phase(k, d.windup + d.active - 1), "active");
		assert.equal(phase(k, d.windup + d.active), "recovery");
	}
});
test("single hit and bounded combo input; a premature click cannot skip recovery", (t) => {
	const { arm, place, step, w, c } = fixture(t);
	arm();
	place();
	step(1, { attack: true });
	step(attacks.slash.windup - 1, { attack: true });
	assert.equal(w.health, 100);
	assert.equal(c.buffer, 0);
	step(attacks.slash.active + 1);
	assert.equal(w.health, 83);
	assert.equal(c.hits, 1);
	// A buffered follow-up consumes the final seven recovery ticks.
	step(1, { attack: true });
	step(attacks.slash.recovery - 8);
	assert.equal(c.attack, "reverse");
	assert.equal(c.swings, 2);
	step(attacks.reverse.windup + attacks.reverse.active);
	step(1, { attack: true });
	step(attacks.reverse.recovery - 8);
	assert.equal(c.attack, "finish");
});
test("stamina gates attacks and each ability spends its own cooldown", (t) => {
	const { arm, step, c, sim } = fixture(t);
	arm();
	sim.p.stamina = 3;
	step(1, { attack: true });
	assert.equal(c.swings, 0);
	sim.p.stamina = 100;
	step(1, { gap: true });
	assert.equal(c.gap, 300);
	assert.equal(c.interrupt, 0);
	step(47);
	step(1, { gap: true });
	assert.equal(c.swings, 1);
	step(1, { interrupt: true });
	assert.equal(c.interrupt, 210);
});
test("frontal block absorbs damage and stamina, rear bite bypasses guard", (t) => {
	const { arm, place, step, c, sim } = fixture(t);
	arm();
	place("lunge");
	step(1, { block: true });
	assert.equal(c.health, 95);
	assert.equal(sim.p.stamina, 82);
	place("lunge");
	step(1, { block: true, yaw: Math.PI });
	assert.equal(c.health, 77);
	assert.equal(c.blocks, 1);
});
test("depleting guard leaves the player vulnerable for a bounded period", (t) => {
	const { arm, place, step, c, sim } = fixture(t);
	arm();
	sim.p.stamina = 10;
	place("lunge");
	step(1, { block: true });
	assert.equal(c.broken, rules.guardBreak);
	assert.equal(sim.p.stamina, 0);
	place("lunge");
	step(1, { block: true });
	assert.equal(c.health, 77);
	assert.equal(c.guard, false);
	step(rules.guardBreak);
	assert.equal(c.broken, 0);
});
test("only the specified roll steps evade a committed bite", (t) => {
	for (let age = 1; age <= 30; age++)
		assert.equal(invulnerable(30 - age), age >= 4 && age <= 14);
	const { place, sim, c, step } = fixture(t);
	place("lunge");
	sim.p.roll = 26;
	step();
	assert.equal(c.evades, 1);
	assert.equal(c.health, 100);
});
test("only anticipation is interruptible; defeat terminates the AI", () => {
	const wolf = forestWolf(navigation([]));
	for (const mode of [
		"idle",
		"investigate",
		"pursue",
		"lunge",
		"recovery",
		"return",
	] as const) {
		wolf.w.mode = mode;
		assert.equal(wolf.hit(1, true), false);
		assert.equal(wolf.w.mode, mode);
	}
	wolf.w.mode = "anticipation";
	assert.equal(wolf.hit(1, true), true);
	assert.equal(wolf.w.mode, "recovery");
	wolf.hit(100, false);
	const { x, z } = wolf.w;
	for (let i = 0; i < 90; i++) wolf.tick({ x, z: z + 1 }, true);
	assert.equal(wolf.w.mode, "defeat");
	assert.equal(wolf.w.x, x);
	assert.equal(wolf.w.z, z);
});
test("telegraph, committed lunge direction, full recovery and home leash", () => {
	const wolf = forestWolf(navigation([])),
		w = wolf.w,
		target = { x: w.x, z: w.z - 2 };
	wolf.tick(target, true);
	assert.equal(w.mode, "investigate");
	for (let i = 0; i <= rules.wolf.investigate; i++) wolf.tick(target, true);
	assert.equal(w.mode, "anticipation");
	const yaw = w.yaw;
	target.x += 1.5;
	for (let i = 1; i < rules.wolf.windup; i++) wolf.tick(target, true);
	assert.equal(w.mode, "anticipation");
	wolf.tick(target, true);
	assert.equal(w.mode, "lunge");
	for (let i = 0; i < rules.wolf.lunge; i++) wolf.tick(target, true);
	assert.equal(w.yaw, yaw);
	assert.equal(w.mode, "recovery");
	for (let i = 1; i < rules.wolf.recovery; i++) wolf.tick(target, true);
	assert.equal(w.mode, "recovery");
	wolf.tick(target, true);
	assert.equal(w.mode, "pursue");
	w.health = 5;
	for (let i = 0; i < 180; i++) wolf.tick({ x: 0, z: 32 }, true);
	assert.equal(w.mode, "idle");
	assert.equal(w.health, 100);
});
test("pursuit detours around an intervening solid without crossing its footprint", () => {
	const { homeX: x, homeZ: z } = rules.wolf;
	const nav = navigation([
		{ x, z: z - 2, y: 1, w: 2, h: 6, d: 0.7, round: false },
	]);
	const wolf = forestWolf(nav),
		target = { x, z: z - 5 };
	wolf.w.mode = "pursue";
	assert.equal(nav.clear(wolf.w, target), false);
	let sidestep = 0;
	for (let i = 0; i < 240 && wolf.w.mode === "pursue"; i++) {
		wolf.tick(target, true);
		assert.ok(nav.open(wolf.w.x, wolf.w.z));
		sidestep = Math.max(sidestep, Math.abs(wolf.w.x - x));
	}
	assert.ok(sidestep > 1.3);
	assert.equal(wolf.w.mode, "anticipation");
});
test("player defeat, retry, and pause clearing discard pending combat", (t) => {
	const f = fixture(t);
	f.arm();
	f.c.buffer = 12;
	f.c.guard = true;
	f.clear();
	assert.equal(f.c.buffer, 0);
	assert.equal(f.c.guard, false);
	for (let i = 0; i < 6; i++) {
		f.place("lunge");
		f.step();
	}
	assert.equal(f.c.health, 0);
	f.step(60, { attack: true });
	assert.equal(f.c.swings, 0);
	f.sim.reset();
	f.reset();
	assert.equal(f.c.health, 100);
	assert.equal(f.c.armed, false);
	assert.equal(f.w.health, 100);
	assert.equal(f.w.mode, "idle");
	assert.equal(f.sim.p.pos.z, 24);
});
test("gap slash uses the player motor and cannot pass a wall", (t) => {
	const blocks = [{ x: 0, z: 22.4, w: 4, d: 0.4, h: 8, y: 2, round: false }];
	const sim = simulate(blocks);
	t.after(sim.dispose);
	const f = encounter(sim, blocks);
	for (let i = 0; i < 90; i++)
		f.tick({ ...idle, draw: i === 12, gap: i === 45 });
	assert.equal(f.c.swings, 1);
	assert.ok(sim.p.pos.z > 22.9 && sim.p.pos.z < 23.3);
});

test("active blade samples produce contact in front, miss beyond reach and reject vertical separation", () => {
	const body = { x: 0, y: 0.9, z: 0 },
		w = { x: 0, z: -1.1, yaw: Math.PI };
	for (const id of Object.keys(attacks) as (keyof typeof attacks)[]) {
		const d = attacks[id];
		let contacts = 0;
		for (let t = d.windup; t < d.windup + d.active; t++) {
			contacts += Number(bladeContact(id, t, body, body, 0, w, 0));
			assert.equal(
				bladeContact(id, t, body, body, 0, { ...w, z: -4 }, 0),
				false,
			);
			assert.equal(bladeContact(id, t, body, body, 0, w, 3), false);
		}
		assert.ok(contacts > 0, id);
	}
});

test("downhill pose and detector use the same slope correction", (t) => {
	const { arm, place, step, sim, c, w } = fixture(t);
	// Face downhill from the market terrace, clear of the new residential pads.
	sim.place(8,24.15);
	arm();
	place();
	step(1, { attack: true });
	assert.ok(c.pitch < -0.2);
	let levelHits = 0,
		adjustedHits = 0;
	for (let age = 15; age < 23; age++) {
		const floor = height(w.x, w.z);
		if (bladeContact("slash", age, sim.p.pos, sim.p.pos, 0, w, floor))
			levelHits++;
		if (
			bladeContact(
				"slash",
				age,
				sim.p.pos,
				sim.p.pos,
				0,
				w,
				floor,
				undefined,
				c.pitch,
			)
		)
			adjustedHits++;
	}
	assert.equal(levelHits, 0);
	assert.ok(adjustedHits > 0);
	step(25);
	assert.equal(c.hits, 1);
});
test("a late roll input queues one strike without extending evasion", (t) => {
	const { arm, step, sim, c } = fixture(t);
	arm();
	step(1, { dodge: true });
	step(22);
	assert.ok(sim.p.roll > 0 && sim.p.roll <= 8);
	step(1, { attack: true });
	assert.equal(c.attack, null);
	assert.equal(invulnerable(sim.p.roll), false);
	step(8);
	assert.equal(c.attack, "slash");
	assert.equal(c.swings, 1);
});
test("the combo cannot damage twice or accept a click before the link window", (t) => {
	const { arm, step, c, sim, w } = fixture(t);
	sim.place(9, 4);
	step(10);
	arm();
	Object.assign(w, { x: 9, z: 2.9, mode: "recovery", tick: 0, yaw: Math.PI });
	step(1, { attack: true });
	step(8);
	step(1, { attack: true });
	step(36);
	assert.equal(c.swings, 1);
	assert.equal(c.hits, 1);
	assert.equal(w.health, 83);
	assert.equal(c.buffer, 0);
});
