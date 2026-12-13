import assert from "node:assert/strict";
import { test } from "node:test";
import { conversation, validateGraph } from "../src/npc/dialogue.ts";
import { interactions, selectNearby } from "../src/npc/interaction.ts";
import { advance, inhabitant, distance } from "../src/npc/routine.ts";
import { village, graphs } from "../src/npc/village.ts";
import { navigation } from "../src/combat/navigation.ts";
import { layout } from "../src/world/settlement.js";

const spawn = { x: 0, z: 24, facing: 0 };
const clear = () => true;

test("facing, distance, availability and obstruction select one speaker", () => {
	const a = inhabitant(village[0]),
		b = inhabitant(village[1]);
	const people = [a, b];
	assert.equal(selectNearby(people, spawn, clear), a);
	assert.equal(
		selectNearby(people, { ...spawn, facing: Math.PI }, clear),
		null,
	);
	assert.equal(
		selectNearby(people, spawn, () => false),
		null,
	);
	a.available = false;
	assert.equal(selectNearby(people, spawn, clear), b);
	b.z = 20;
	assert.equal(selectNearby(people, spawn, clear), null);
});
test("T is exclusive, cancellation, distance and loss of speaker release the interaction", () => {
	const w = interactions(village, graphs, clear);
	assert.ok(w.open(spawn));
	assert.equal(w.open(spawn), false);
	const d = w.active?.dialogue;
	w.cancel();
	assert.equal(d?.page, null);
	assert.ok(w.open(spawn));
	w.check({ ...spawn, z: 32 });
	assert.equal(w.active, null);
	assert.ok(w.open(spawn));
	w.people[0].available = false;
	w.check(spawn);
	assert.equal(w.active, null);
	w.reset();
	assert.ok(w.open(spawn));
});
test("conditional reply belongs to one conversation, stale inputs cannot skip nodes", () => {
	const d = conversation("elin", graphs.crossroads);
	const first = d.page;
	assert.equal(first?.replies.length, 3);
	d.choose(first, 0);
	d.choose(first, 1);
	assert.equal(d.page?.id, "court");
	d.choose(d.page, 1);
	assert.equal(d.page?.replies.length, 4);
	d.choose(d.page, 2);
	assert.equal(d.page?.id, "carver");
	d.choose(d.page, 1);
	assert.equal(d.page, null);
	assert.equal(conversation("elin", graphs.crossroads).page?.replies.length, 3);
});
test("typed hooks run once and invalid destinations fail validation", () => {
	const calls: string[] = [];
	const d = conversation(
		"demo",
		{
			start: {
				line: "Hello",
				replies: [
					{
						text: "Ask",
						next: null,
						when: { type: "flag", id: "known" },
						action: { type: "trade", id: "sample" },
					},
					{ text: "Exit", next: null },
				],
			},
		},
		{
			flag: (_, id) => id === "known",
			dispatch: (npc, action) => calls.push(npc + action.id),
		},
	);
	const page = d.page;
	d.choose(page, 0);
	d.choose(page, 0);
	assert.deepEqual(calls, ["demosample"]);
	assert.throws(() =>
		validateGraph({
			start: { line: "", replies: [{ text: "Go", next: "missing" }] },
		}),
	);
});
test("patrol stops, faces, talks, returns and sleeps at distance", () => {
	const n = inhabitant(village[1]);
	const step = (player = spawn, active = false) =>
		advance(n, [n], player, active, clear, 1 / 60);
	step();
	assert.equal(n.state, "walking");
	const z = n.z;
	step({ ...spawn, x: n.x, z: z + 1 });
	assert.equal(n.state, "facing");
	step(spawn, true);
	assert.equal(n.state, "interacting");
	assert.equal(n.z, z);
	step();
	assert.equal(n.state, "returning");
	for (let i = 0; i < 30; i++) step();
	assert.ok(n.z < z);
	step({ ...spawn, z: 100 });
	assert.equal(n.state, "inactive");
});
test("village paths clear actual solids and residents yield to the player", () => {
	const nav = navigation(layout().solids);
	const { people } = interactions(village, graphs, nav.clear);
	const courier = people[1],
		visitor = { x: courier.x, z: 18 };
	for (let i = 0; i < 240; i++)
		advance(courier, people, visitor, false, nav.clear, 1 / 60);
	assert.ok(distance(courier, visitor) > 1);
	const start = { x: courier.x, z: courier.z };
	advance(courier, people, start, false, nav.clear, 1 / 60);
	assert.ok(distance(courier, start) > 0);
	assert.throws(() => interactions(village, graphs, () => false));
});
