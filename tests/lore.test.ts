import assert from "node:assert/strict";
import { test } from "node:test";
import { navigation } from "../src/combat/navigation.ts";
import { interactions } from "../src/npc/interaction.ts";
import { graphs, village } from "../src/npc/village.ts";
import { sites, type Site } from "../src/lore/sites.ts";
import { layout } from "../src/world/settlement.js";
import { road } from "../src/world/land.ts";

const player = { x: 0, z: 24, facing: 0 };
const near: Site = { ...sites[0], x: 0, z: 22 };
const clear = () => true;

test("one facing and distance ranking selects either a speaker or a readable", () => {
	const w = interactions(village, graphs, clear, {}, [near]);
	assert.ok(w.open(player));
	assert.equal(w.reading, near);
	assert.equal(Boolean(w.active), false);
	assert.equal(w.open(player), false);
	w.cancel();
	const lookLeft = { ...player, facing: 1.18 };
	assert.ok(w.open(lookLeft));
	assert.equal(w.active?.npc.def.id, "elin");
	assert.ok(!w.open(player) && !w.reading);
	w.cancel();
	assert.ok(!w.open({ ...player, facing: Math.PI }));
	assert.ok(!interactions([], {}, () => false, {}, [near]).open(player));
	assert.throws(() => interactions([], {}, clear, {}, [near, near]));
});

test("read once per lore ID across objects and retries, optional conditions and signals", () => {
	let enabled = false;
	const first: Site = {
		...near,
		when: { type: "flag", id: "ready" },
		onDiscover: { type: "signal", id: "found" },
	};
	const copy: Site = {
		...near,
		id: "copy",
		z: 26,
		when: { type: "discovered", id: near.lore },
	};
	const w = interactions([], {}, clear, { flag: () => enabled }, [first, copy]);
	const events: string[] = [];
	const stop = w.lore.subscribe((e) =>
		events.push(e.signal?.id ?? "unexpected"),
	);
	const back = { ...player, facing: Math.PI };
	assert.ok(!w.open(player) && !w.open(back));
	enabled = true;
	assert.ok(w.open(player));
	w.cancel();
	assert.ok(w.open(player));
	w.reset();
	assert.ok(!w.busy && w.open(back));
	assert.deepEqual(w.lore.list(), [near.lore]);
	assert.deepEqual(events, ["found"]);
	stop();
});

test("unsafe state, obstruction, distance and restart end a reading session", () => {
	let visible = true;
	const w = interactions([], {}, () => visible, {}, [near]);
	for (const interrupt of [
		() => w.check(player, false),
		() => w.check({ ...player, z: 32 }),
		() => {
			visible = false;
			w.check(player);
		},
		w.reset,
	]) {
		visible = true;
		assert.ok(w.open(player));
		interrupt();
		assert.equal(w.reading, null);
		assert.equal(w.busy, false);
	}
});

test("every placed object has a clear approach off the road and all 30 residents keep their paths", () => {
	const { solids, items } = layout();
	const nav = navigation(solids);
	const w = interactions(village, graphs, nav.clear, {}, sites);
	assert.equal(w.people.length, 30);
	assert.equal(items.filter((o) => o.id.startsWith("lore_")).length, 8);
	for (const s of sites) {
		const p = {
			x: s.x + 2 * Math.sin(s.yaw),
			z: s.z + 2 * Math.cos(s.yaw),
			facing: s.yaw,
		};
		assert.ok(
			road(s.x, s.z) > 0 && nav.open(p.x, p.z) && !nav.open(s.x, s.z),
			s.id,
		);
		assert.ok(w.open(p), s.id);
		assert.equal(w.reading, s);
		w.cancel();
	}
	assert.equal(w.lore.list().length, 8);
});
