import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { simulate } from "../src/core/simulation.ts";
import { advanceGait } from "../src/player/locomotion.mjs";
import { strideOffset, supportField } from "../src/player/grounding.js";
import { layout } from "../src/world/settlement.js";
import { height } from "../src/world/land.ts";
await R.init();
const lengths = { Idle: 11.47, Walk: 1.4, Run: 0.8, Sprint: 0.5 };
const contacts = { Walk: 0.476, Run: 0.385, Sprint: 0.385 };
test("walk is camera-relative, diagonals normalized, sprint takes precedence", () => {
	const sim = simulate([]);
	const action = {
		forward: 1,
		right: 1,
		walk: true,
		yaw: Math.PI / 2,
		sprint: false,
		jump: false,
		dodge: false,
	};
	try {
		for (let i = 0; i < 78; i++) sim.tick(action);
		assert.ok(Math.abs(Math.hypot(sim.p.vx, sim.p.vz) - 1.2) < 0.01);
		assert.ok(sim.p.vx < 0 && sim.p.vz < 0);
		assert.equal(sim.p.stamina, 100);
		for (let i = 0; i < 60; i++) sim.tick({ ...action, sprint: true });
		assert.ok(Math.hypot(sim.p.vx, sim.p.vz) > 6.98);
		assert.ok(sim.p.stamina < 90);
	} finally {
		sim.dispose();
	}
});
test("equal world travel preserves stride phase across frame rates and a blocked motor holds phase", () => {
	for (const [speed, metres] of [
		[1.2, 1.68],
		[3.6, 2.88],
		[7, 3.5],
	])
		for (const fps of [30, 60, 120]) {
			let phase = 0.19;
			for (let i = 0; i < fps; i++)
				phase = advanceGait(
					phase,
					speed,
					metres / fps,
					lengths,
					contacts,
				).phase;
			assert.ok(Math.abs(phase - 0.19) < 0.00001);
			assert.equal(
				advanceGait(phase, speed, 0, lengths, contacts).phase,
				phase,
			);
		}
});
test("swing reaches the stance endpoint without overextending the recovering leg", () => {
	for (const [span, duty, rear] of [
		[1.68, 0.46, 0.045],
		[2.88, 0.245, 0.125],
		[3.5, 0.16, 0.215],
	]) {
		const h = span * duty * 0.5,
			at = (t) => strideOffset(t, h, h + rear, h + 0.032, span * (1 - duty));
		assert.equal(at(0), h);
		assert.ok(Math.abs(at(1) + h) < 1e-6);
		for (let i = 0; i <= 100; i++) assert.ok(Math.abs(at(i / 100)) < 0.54);
	}
});
test("stance support follows the six treads and the raised landing", () => {
	const y = supportField(layout(100).solids);
	// C.3 manor centre and the six 251 mm treads, measured from the south edge.
	const floor = height(0, -29) + 0.032;
	for (let i = 0; i < 6; i++)
		assert.ok(
			Math.abs(y(0, -23.025 - (i + 0.5) * 0.251) - floor - (i + 1) * 0.1445) < 0.005,
		);
	assert.ok(Math.abs(y(0, -24.73) - floor - 0.867) < 0.005);
});
