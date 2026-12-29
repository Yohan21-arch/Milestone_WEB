import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, inhabitant } from "../src/npc/routine.ts";
import { village, graphs } from "../src/npc/village.ts";
import { interactions } from "../src/npc/interaction.ts";
import { wander } from "../src/combat/wander.ts";
import { navigation } from "../src/combat/navigation.ts";
import { wolfHomes } from "../src/world/habitats.ts";

test("both shifts preserve all identities, conversation holds position and resumes the route", () => {
	const all = interactions(village, graphs, () => true);
	assert.equal(all.people.length, 39);
	assert.equal(all.people.filter((p) => p.def.role === "hunter").length, 5);
	for (const hour of [10, 23]) {
		all.reset();
		for (const n of all.people) {
			const step = (talk = false) =>
				advance(
					n,
					n.neighbours,
					{ x: n.x + 7, z: n.z },
					talk,
					() => true,
					1 / 60,
					hour,
				);
			step();
			assert.equal(n.night, hour === 23);
			const x = n.x,
				z = n.z;
			for (let i = 0; i < 120; i++) step(true);
			assert.deepEqual([n.x, n.z, n.state], [x, z, "interacting"]);
			for (let i = 0; i < 135; i++) step();
			if (n.def.waypoints || n.def.roam)
				assert.ok(Math.hypot(x - n.x, z - n.z) > 0.1, n.def.name);
			else assert.equal(n.moving, false);
		}
	}
});
test("courier backs off a blocked leg without crossing the obstruction", () => {
	const n = inhabitant(village[1]);
	let turned = false,
		low = Infinity;
	for (let i = 0; i < 460; i++) {
		advance(n, [], { x: 10, z: 20 }, false, (_a, b) => b.z >= 20, 1 / 60, 10);
		low = Math.min(low, n.z);
		if (n.z > low + 1) turned = true;
	}
	assert.ok(low >= 20 && low < 20.1 && turned);
});
test("a blocked wildlife path stops, then selects a different reachable destination", () => {
	const nav = navigation([]),
		h = wolfHomes[0],
		w = { ...h, yaw: 0, tick: 0 };
	const path = wander(nav, h, false);
	let choices = 0,
		steps = 0,
		active = false,
		blocked = false;
	for (let i = 0; i < 1050; i++) {
		w.tick++;
		if (!active) {
			if (path.choose(w)) {
				choices++;
				active = true;
				w.tick = 0;
			}
			continue;
		}
		const ok = path.step(
			w,
			(yaw, speed) => {
				if (!blocked) {
					blocked = true;
					return false;
				}
				w.x -= (Math.sin(yaw) * speed) / 60;
				w.z -= (Math.cos(yaw) * speed) / 60;
				steps++;
				return true;
			},
			1.32,
		);
		if (!ok) {
			active = false;
			w.tick = 0;
		}
	}
	assert.ok(blocked && choices >= 2 && steps > 75);
});
test("watch remains active at night while daytime workers extend their stops", () => {
	for (const id of ["bryn", "alden", "ralf", "tor"]) {
		const def = village.find((n) => n.id === id);
		assert.ok(def);
		const duration = (hour: number) => {
			const n = inhabitant(def);
			n.wait = 0;
			n.waypoint = 1;
			advance(n, [], { x: n.x + 5, z: n.z }, false, () => true, 1 / 60, hour);
			return n.wait;
		};
		if (id === "bryn") assert.ok(duration(0) > 2 * duration(12));
		else assert.equal(duration(0), duration(12));
	}
});
