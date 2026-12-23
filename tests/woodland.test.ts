import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { layout } from "../src/world/settlement.js";
import { wolfHomes, boarHomes, within } from "../src/world/habitats.ts";
import { simulate } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";
import { distance } from "../src/combat/target.ts";
import { rules } from "../src/combat/rules.ts";
import { beast, packBoar } from "../src/combat/beast.ts";
import { navigation } from "../src/combat/navigation.ts";
await R.init();
const { solids } = layout();
const idle = {
	forward: 0,
	right: 0,
	jump: false,
	dodge: false,
	yaw: 0,
	sprint: false,
};

test("Both southern wolves detect, pursue, bite separately and return without a position jump", (t) => {
	const sim = simulate(solids);
	t.after(sim.dispose);
	const fight = encounter(sim, solids, true, wolfHomes);
	const [a, b] = fight.enemies.slice(-2);
	const bitten = new Set<string>();
	let gap = Infinity;
	sim.place(-86, 215);
	for (let i = 0; i < 420; i++) {
		if (i === 60) sim.place(-84, 215);
		if (i === 240) sim.place(-85, 232);
		const prev = [{ ...a.w }, { ...b.w }];
		fight.tick(idle);
		for (const [index, { w, home }] of [a, b].entries()) {
			assert.ok(within(home, w.x, w.z, rules.wolf.leash));
			assert.ok(distance(prev[index], w) <= rules.wolf.lungeSpeed / 60 + 1e-6);
			if (!prev[index].bit && w.bit) bitten.add(w.id);
		}
		gap = Math.min(gap, distance(a.w, b.w));
		if (i === 100) assert.deepEqual([a.w.mode, b.w.mode], ["pursue", "pursue"]);
	}
	assert.equal(bitten.size, 2);
	assert.equal(fight.c.bites, 2);
	assert.equal(fight.c.health, 100 - 2 * rules.wolf.damage);
	assert.ok(gap >= 0.76);
	for (const e of [a, b]) {
		assert.equal(e.w.mode, "idle");
		assert.ok(distance(e.home, e.w) < 0.15);
	}
	t.diagnostic(`Minimum centre spacing ${gap.toFixed(3)} m`);
});

test("L locks the nearer live wolf, sword hits only that wolf, death releases and L reacquires its mate", (t) => {
	const sim = simulate(solids);
	t.after(sim.dispose);
	const fight = encounter(sim, solids, true, wolfHomes);
	const [a, b] = fight.enemies.slice(-2);
	sim.place(a.w.x, a.w.z + 1.12);
	for (let i = 0; i < 12; i++) fight.tick(idle);
	fight.c.armed = true;
	a.hit(90, false);
	fight.tick({ ...idle, target: true, attack: true });
	assert.equal(fight.lock.current, a.w);
	for (let i = 0; i < 25; i++) fight.tick(idle);
	assert.equal(a.w.mode, "defeat");
	assert.equal(b.w.health, 100);
	assert.equal(fight.lock.current, null);
	assert.deepEqual(
		fight.events.map((e) => [e.enemyId, e.amount]),
		[["W4a", 10]],
	);
	fight.tick({ ...idle, target: true });
	assert.equal(fight.lock.current, b.w);
	assert.equal(fight.w, b.w);
	fight.tick({ ...idle, target: true });
	assert.equal(fight.lock.current, null);
	assert.equal(a.w.health, 0);
	assert.ok(fight.beasts.every((e) => e.w.health === 150 && !e.w.engaged));
});

test("Three independent boars engage, attack, disengage and return inside the approved boundaries", () => {
	const nav = navigation(solids, packBoar.radius);
	const actors = boarHomes.map((h) => beast(nav, h));
	for (const e of actors) {
		const { home, w } = e;
		const near = { x: home.x, z: home.z + 6 };
		const far = { x: home.x, z: home.z + 30 };
		const modes = new Set<string>();
		for (let i = 0; i < 1000; i++) {
			const p = i < 250 ? near : far;
			for (const actor of actors) actor.tick(p, true);
			modes.add(w.mode);
			assert.ok(within(home, w.x, w.z, packBoar.leash));
			assert.ok(actors.every((other) => other === e || !other.w.engaged));
			if (i > 250 && w.mode === "idle") break;
		}
		for (const mode of [
			"alert",
			"threat",
			"pursuit",
			"windup",
			"active",
			"return",
			"idle",
		])
			assert.ok(modes.has(mode), `${home.id} ${mode}`);
		assert.ok(distance(home, w) < 0.23);
	}
});
