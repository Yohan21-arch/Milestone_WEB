import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { simulate } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";
import { layout } from "../src/world/settlement.js";
import { routes } from "../src/world/routes.js";
import { river } from "../src/world/region.js";
import { worldTime, formatTime } from "../src/world/time.ts";
import { bridleways, riding, stall } from "../src/player/riding.ts";
await R.init();
const { solids } = layout();
const nav = bridleways(solids);
const sim = simulate(solids),
	fight = encounter(sim, solids);
const people = [];
const r = riding(sim, fight.c, sim.obstacles, people);
const { h } = r;
const idle = {
	forward: 0,
	right: 0,
	jump: false,
	dodge: false,
	sprint: false,
	yaw: Math.PI,
};
function run(frames, inputs = {}) {
	for (let i = 0; i < frames; i++) {
		const a = { ...idle, ...inputs };
		fight.tick(a, r.tick(a));
	}
}
test("two-hour clock jumps, midnight, repeated use and ordinary resume", () => {
	for (const [hour, time] of [
		[8, "10:00"],
		[17.5, "19:30"],
		[23.25, "01:15"],
	]) {
		const clock = worldTime(hour);
		clock.advanceTwoHours();
		assert.equal(formatTime(clock.hour), time);
		for (let i = 0; i < 11; i++) clock.advanceTwoHours();
		assert.equal(clock.hour, hour);
		assert.equal(clock.animation, 0);
		clock.step(150, false);
		assert.equal(clock.hour, (hour + 1) % 24);
	}
});
test("clear stable, paddock, obstacles, water and limits", () => {
	for (let z = stall.z; z < 70; z += 0.05)
		assert.ok(nav.fits(stall.x, z, stall.yaw));
	for (const [x, z] of [
		[28.45, 56],
		[25.14, 59.33],
		[26.78, 72.87],
		[river(0), 0],
		[275, 0],
		[-111, 59.95],
	])
		assert.ok(!nav.fits(x, z, 0));
	for (const tag of ["rock", "mature_oak", "house"]) {
		const obstruction = solids.find((s) => s.tag === tag);
		assert.ok(obstruction, tag);
		assert.ok(!nav.fits(obstruction.x, obstruction.z, 0), tag);
	}
});
test("mounted route envelopes at 20 cm spacing", () => {
	let samples = 0;
	for (const { id, points } of routes) {
		for (let i = 1; i < points.length; i++) {
			const [x, z] = points[i - 1],
				[u, v] = points[i],
				n = Math.ceil(Math.hypot(u - x, v - z) * 5);
			for (let j = 0; j < n; j++) {
				const a = x + ((u - x) * j) / n,
					b = z + ((v - z) * j) / n;
				assert.ok(
					nav.fits(a, b, Math.atan2(x - u, z - v)),
					`${id} ${a},${b}`,
				);
				samples++;
			}
		}
	}
	console.log(routes.length, "routes", samples, "samples");
});
test("roaming is local and remains mountable inside the stable", () => {
	let max = 0,
		lateSteps = 0;
	for (let i = 0; i < 7200; i++) {
		r.tick(idle);
		if (i > 5400 && h.speed > 0.1) lateSteps++;
		max = Math.max(max, Math.hypot(h.x - stall.x, h.z - stall.z));
		assert.ok(nav.fits(h.x, h.z, h.yaw));
	}
	console.log("stall excursion", max, h.x, h.z, h.yaw);
	assert.ok(max > 0.5 && max <= 4 && lateSteps > 10);
});
test("context, transfer locks, combat input suppression, exit and new centre", () => {
	r.reset();
	sim.place(27.53, 58.65);
	run(20);
	fight.c.inCombat = true;
	assert.equal(r.interact(), false);
	fight.c.inCombat = false;
	assert.ok(r.interact());
	assert.ok(!r.interact());
	run(200);
	assert.equal(h.mode, "ride");
	fight.c.health = 70;
	run(165, {
		forward: 1,
		attack: true,
		potion: true,
		draw: true,
		dodge: true,
		jump: true,
		block: true,
		target: true,
	});
	assert.equal(h.speed, 3.5);
	assert.equal(sim.p.roll, 0);
	assert.ok(sim.p.ground);
	assert.ok(
		!fight.c.armed &&
			!fight.c.drinking &&
			!fight.c.attack &&
			!fight.c.guard &&
			!fight.c.targeting,
	);
	assert.equal(fight.c.health, 70);
	assert.ok(h.z > 64);
	assert.ok(!r.interact());
	run(50);
	people.push(r.landing(true));
	assert.ok(!r.interact());
	people.pop();
	assert.ok(r.interact());
	assert.ok(!r.interact());
	run(110);
	assert.equal(h.mode, "free");
	assert.ok(sim.p.pos.x > h.x + 0.8);
	assert.ok(h.home.z > 64);
	sim.place(10, 57);
	let max = 0;
	for (let i = 0; i < 7200; i++) {
		r.tick(idle);
		assert.ok(nav.fits(h.x, h.z, h.yaw));
		max = Math.max(max, Math.hypot(h.x - h.home.x, h.z - h.home.z));
	}
	console.log("paddock excursion", max);
	assert.ok(max > 0.6 && max <= 4);
});
test("gait targets, real hostile damage, no dismount in combat and safe retry", () => {
	Object.assign(h, { mode: "ride", x: 0, z: 43, yaw: 0, speed: 0 });
	for (const [walk, sprint, v] of [
		[true, false, 2],
		[false, false, 3.5],
		[true, true, 6.5],
		[false, true, 11],
	]) {
		run(90, { forward: 1, yaw: 0, walk, sprint });
		assert.equal(h.speed, v);
	}
	run(100);
	fight.addEnemy(h.x, h.z - 1.6);
	run(65);
	assert.ok(fight.c.inCombat);
	assert.ok(!r.interact());
	run(800);
	assert.equal(fight.c.health, 0);
	assert.equal(h.speed, 0);
	assert.ok(!r.interact());
	r.reset();
	sim.reset();
	fight.reset();
	assert.equal(h.mode, "free");
	assert.equal(fight.c.health, 100);
	sim.dispose();
});
