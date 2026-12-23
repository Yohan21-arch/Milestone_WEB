import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { beast, homes, packBoar, sample, sight } from "../src/combat/beast.ts";
import { bindEyes } from "../src/combat/eyes.js";
import { navigation } from "../src/combat/navigation.ts";
import { distance, targetLock, lockRules } from "../src/combat/target.ts";
import { simulate, type Action } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";
import { type Intent, phase } from "../src/combat/rules.ts";
import { height } from "../src/world/land.ts";
import { follow } from "../src/player/camera.ts";
import { graphs, village } from "../src/npc/village.ts";
import { conversation, validateGraph } from "../src/npc/dialogue.ts";
import { sites } from "../src/lore/sites.ts";
await R.init();
const home = homes[0],
	near = (d: number) => ({ ...home, z: home.z + d });
const nav = navigation([], packBoar.radius);
const idle = {
	yaw: 0,
	forward: 0,
	right: 0,
	jump: false,
	sprint: false,
	dodge: false,
};
function setup(t: TestContext, d = 1.45) {
	const sim = simulate([]);
	t.after(sim.dispose);
	sim.place(home.x, home.z + d);
	for (let i = 0; i < 10; i++) sim.tick(idle);
	const fight = encounter(sim, [], true);
	fight.c.armed = true;
	const tick = (a: Partial<Action & Intent> = {}) =>
		fight.tick({ ...idle, ...a });
	return { sim, fight, tick, boss: fight.beasts[0], p: sim.p };
}
test("Only visible, eligible and living enemies lock. Sustained LOS loss, despawn, range and defeat release.", () => {
	let clear = true;
	const lock = targetLock(() => clear);
	const all = [
		{ ...near(1), health: 10, kind: "wolf" },
		{ ...near(2), health: 0, kind: "mini-boss" },
		...[19, 12, 9].map((d) => ({ ...near(d), health: 1, kind: "mini-boss" })),
	];
	const step = (toggle = false) => lock.update(home, true, all, toggle);
	step(true);
	assert.equal(lock.current, all[4]);
	step(true);
	assert.equal(lock.current, null);
	clear = false;
	step(true);
	assert.equal(lock.current, null);
	clear = true;
	step(true);
	clear = false;
	for (let i = 0; i < lockRules.blindTicks - 1; i++) step();
	assert.equal(lock.current, all[4]);
	step();
	assert.equal(lock.current, null);
	clear = true;
	step(true);
	all.pop();
	step();
	assert.equal(lock.current, null);
	step(true);
	all[3].z += 30;
	step();
	assert.equal(lock.current, null);
	step(true);
	assert.equal(lock.current, null);
	all[3].z -= 30;
	step(true);
	lock.update(home, false, all);
	assert.equal(lock.current, null);
	const wall = navigation([
		{
			...near(3),
			w: 4,
			h: 5,
			d: 0.4,
			y: height(home.x, home.z + 3),
			round: false,
		},
	]);
	assert.equal(sight(wall, home, near(6)), false);
});
test("Camera damps across yaw wrap, honours a sudden obstruction and retains free yaw on release", (t) => {
	const { sim } = setup(t);
	const camera = new T.PerspectiveCamera(),
		view = { pitch: 0, yaw: -3.1, range: 5 },
		pos = new T.Vector3(home.x, height(home.x, home.z), home.z);
	let limit = 6;
	const orbit = follow(
		{ ...sim, clearance: (_a, _b, d) => Math.min(d, limit) },
		camera,
	);
	orbit(pos, view, 0.016, true);
	orbit(pos, view, 0.016, false, near(4));
	assert.ok(Math.abs(view.yaw + 3.1) < 0.08 && view.yaw !== -3.1);
	limit = 0.51;
	assert.ok(orbit(pos, view, 0.016, false, near(4)) <= limit);
	const last = view.yaw;
	limit = 6;
	assert.ok(orbit(pos, view, 0.016, false) < 2);
	assert.equal(view.yaw, last);
});
test("Alert, threat, pursuit, committed charge, recovery, cooldown and habitat return", () => {
	const e = beast(nav, home),
		w = e.w,
		p = near(7),
		states = new Set<string>();
	for (let i = 0; i < 200; i++) {
		e.tick(p, true);
		states.add(w.mode);
		if (w.mode === "windup" && w.tick === 40) break;
	}
	assert.deepEqual([...states], ["alert", "threat", "pursuit", "windup"]);
	assert.equal(w.move.label, "Raging Charge");
	assert.equal(e.choose(7), -1);
	const yaw = w.yaw;
	p.x += 3;
	for (let i = 0; i < 65; i++) {
		e.tick(p, true);
		assert.equal(w.yaw, yaw);
		assert.equal(e.contact(p), false);
	}
	assert.equal(w.mode, "recovery");
	for (let i = 0; i < 450 && String(w.mode) !== "idle"; i++) {
		e.tick(near(25), true);
		assert.ok(distance(home, w) <= packBoar.leash);
	}
	assert.equal(w.engaged, false);
	assert.ok(distance(home, w) < 0.3);
	assert.equal(String(w.mode), "idle");
	for (let i = 0; i < 195; i++) e.tick(near(25), true);
	assert.equal(String(w.mode), "roam");
});
test("Every pattern first becomes dangerous on its authored contact pose and spends only one hit", () => {
	for (const move of packBoar.moves) {
		const e = beast(nav, home, { ...packBoar, moves: [move] }),
			p = near(move.drive ? 5 : 1.4);
		for (let i = 0; i < 120 && e.w.mode !== "windup"; i++) e.tick(p, true);
		assert.equal(String(e.w.mode), "windup");
		for (let i = 0; i < move.wind; i++) {
			assert.equal(e.contact(p), false);
			e.tick(p, true);
		}
		assert.equal(String(e.w.mode), "active");
		assert.deepEqual(
			sample(e, () => 2),
			{ clip: move.clip, time: move.contact },
		);
		assert.ok(e.contact(near(1.4)));
		assert.equal(e.contact(near(1.4)), false);
	}
});
test("Per-instance eyes follow detection, 190 ms fade, disengagement and defeat", () => {
	const mesh = () =>
		new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshStandardMaterial());
	const first = mesh(),
		second = mesh();
	const a = bindEyes(first),
		b = bindEyes(second);
	a.detect();
	a.update(0.095);
	assert.equal(a.level, 0.5);
	a.update(0.095);
	assert.equal(a.level, 1);
	assert.equal(b.level, 0);
	a.disengage();
	a.update(0.19);
	assert.equal(a.level, 0);
	a.defeat();
	a.detect();
	a.update(0.19);
	assert.equal(first.material.emissiveIntensity, 0);
	assert.equal(second.material.emissiveIntensity, 1);
	a.dispose();
	b.dispose();
});
test("Locked movement is relative, sprint and jump remain available", (t) => {
	const { tick, p, boss } = setup(t, 8);
	tick({ target: true });
	for (let i = 0; i < 13; i++) tick({ yaw: Math.PI, forward: 1, sprint: true });
	const d = distance(boss.w, p.pos);
	assert.ok(d < 7.5 && p.stamina < 100);
	for (let i = 0; i < 24; i++) tick({ forward: -1 });
	assert.ok(distance(boss.w, p.pos) > d);
	for (let i = 0; i < 15; i++) tick({ right: 1 });
	assert.ok(p.pos.x > home.x + 0.3 && Math.abs(p.facing) < 0.3);
	tick({ jump: true });
	assert.ok(p.vy > 0);
});
test("Guard, evade, hit and defeat resolve at contact. Restart clears state and feedback.", (t) => {
	for (const mode of ["guard", "roll", "death"]) {
		const { boss, tick, p, fight } = setup(t);
		tick({ target: true });
		Object.assign(boss.w, { mode: "windup", tick: 26 });
		if (mode === "roll") p.roll = 24;
		if (mode === "death") fight.c.health = 10;
		tick({ block: mode === "guard" });
		assert.equal(
			fight.c.health,
			mode === "guard" ? 96 : mode === "roll" ? 100 : 0,
		);
		assert.equal(
			fight.events.some((e) => e.type === "block"),
			mode === "guard",
		);
		if (mode === "death") assert.equal(fight.lock.current, null);
		fight.reset();
		assert.equal(fight.lock.current, null);
		assert.equal(fight.events.length, 0);
		assert.equal(boss.w.health, 150);
	}
});
test("Locked attacks use real reach, freeze facing, and report only one actual HP delta per swing", (t) => {
	for (const d of [1.5, 7]) {
		const { boss, tick, p, fight } = setup(t, d);
		boss.w.health = 10;
		tick({ target: true, attack: true });
		for (let i = 0; i < 25; i++) {
			const yaw = p.facing;
			tick({ yaw: 1 });
			if (phase("slash", fight.c.age) === "active") assert.equal(p.facing, yaw);
			else if (i < 14) assert.equal(fight.events.length, 0);
		}
		assert.deepEqual(
			fight.events.map((e) => e.amount),
			d < 2 ? [10] : [],
		);
		if (d < 2) {
			assert.equal(boss.w.mode, "defeat");
			assert.equal(fight.lock.current, null);
		}
	}
});
test("All residents and stones remain. Five speakers have optional reports and exits.", () => {
	assert.equal(village.length, 39);
	assert.equal(sites.length, 8);
	for (const key of ["warden", "alden", "jory", "hal", "ivo"]) {
		const g = graphs[key];
		validateGraph(g);
		const witness = conversation(key, g, {
			flag: (_npc, id) => id === "pack-boar-available",
		});
		assert.ok(witness.page?.replies.some((r) => r.next === "boar"));
		assert.equal(
			conversation(key, g).page?.replies.some((r) => r.next === "boar"),
			false,
		);
		assert.equal(g.boar.replies[0].next, "start");
	}
});
