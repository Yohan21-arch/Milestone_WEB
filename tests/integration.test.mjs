import assert from "node:assert/strict";
import { test } from "node:test";
import R from "@dimforge/rapier3d-compat";
import { layout } from "../src/world/settlement.js";
import { simulate } from "../src/core/simulation.ts";
import { height } from "../src/world/land.ts";
import { encounter } from "../src/combat/encounter.ts";
import { pilot } from "./pilot.js";
await R.init();
const design = layout(),
	a = {
		yaw: 0,
		forward: 1,
		right: 0,
		sprint: false,
		dodge: false,
		jump: false,
	};
test("repeatable population and fourteen residential plots", () => {
	assert.equal(layout().trees,design.trees);
	assert.equal(design.items.filter(o=>o.plot?.startsWith("H")).length,14);
});
for (const tag of [
	"house",
	"mature_oak",
	"manor",
	"stall",
	"barrel",
])
	test("capsule stops at " + tag, () => {
		const solid = design.solids.find((o) => o.tag === tag && (tag !== "mature_oak" || Math.abs(height(o.x,o.z)-height(o.x,o.z+2))<0.1 && Math.abs(height(o.x+1,o.z)-height(o.x-1,o.z))<0.08));
		const start = solid.z + Math.max(solid.w,solid.d)/2 + 1;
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
test("village to east trail combat, manor steps by continuous player input", () => {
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
		assert.ok(sim.p.pos.z < -24.13);
		assert.ok(sim.p.pos.y > height(0, -24) + 1.38);
	} finally {
		sim.dispose();
		delete globalThis.window;
	}
});
