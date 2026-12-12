import assert from "node:assert/strict";
import { test } from "node:test";
import R from "@dimforge/rapier3d-compat";
import { layout } from "../src/world/settlement.js";
import { simulate } from "../src/core/simulation.ts";
import { height } from "../src/world/land.ts";
import { encounter } from "../src/combat/encounter.ts";
import { pilot } from "./pilot.js";
await R.init();
const design = layout(100),
	a = {
		yaw: 0,
		forward: 1,
		right: 0,
		sprint: false,
		dodge: false,
		jump: false,
	};
test("repeatable tree populations and six occupied village plots", () => {
	assert.equal(design.trees, 100);
	assert.equal(layout(250).trees, 250);
	assert.deepEqual(layout(100).trees, design.trees);
	assert.equal(design.items.filter((o) => o.id === "house").length, 6);
});
for (const tag of [
	"house",
	"mature_oak",
	"fallen_log",
	"intact_arch",
	"barrel",
])
	test("capsule stops at " + tag, () => {
		const solid = design.solids.find((o) => o.tag === tag);
		const start = solid.z + (tag === "house" ? 5 : 2);
		const endpoints = [];
		for (const solids of [[], [solid]]) {
			const sim = simulate(solids);
			try {
				sim.place(solid.x, start);
				for (let i = 0; i < 155; i++) sim.tick(a);
				endpoints.push(sim.p.pos.z);
			} finally {
				sim.dispose();
			}
		}
		assert.ok(endpoints[1] > endpoints[0] + 1, JSON.stringify(endpoints));
	});
test("village to east trail combat, arch and ramp by continuous player input", () => {
	const sim = simulate(design.solids),
		fight = encounter(sim, design.solids);
	const l = { sim, fight, actions: { input: { yaw: 0 } } };
	globalThis.window = { lab: l };
	try {
		pilot("film");
		for (let i = 0; i < 3500 && !l.done; i++) fight.tick(l.driver(a));
		assert.ok(l.done);
		assert.equal(fight.w.health, 0);
		assert.ok(fight.c.health > 0);
		assert.ok(sim.p.pos.z < -30.45);
		assert.ok(sim.p.pos.y > height(0, -31) + 1.63);
	} finally {
		sim.dispose();
		delete globalThis.window;
	}
});
