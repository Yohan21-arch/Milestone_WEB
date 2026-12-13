import {
	conversation,
	validateGraph,
	type Conversation,
	type Graph,
	type Hooks,
} from "./dialogue.ts";
import {
	distance,
	inhabitant,
	type Clear,
	type Definition,
	type Point,
	type Resident,
} from "./routine.ts";
type Observer = Point & { facing: number };
function inReach(n: Resident, p: Point, clear: Clear) {
	return n.available && distance(n, p) <= n.def.radius && clear(p, n);
}
export function selectNearby(people: Resident[], p: Observer, clear: Clear) {
	let best: Resident | null = null;
	let score = Infinity;
	for (const n of people) {
		if (!inReach(n, p, clear)) continue;
		const d = distance(p, n);
		const dot =
			((p.x - n.x) * Math.sin(p.facing) + (p.z - n.z) * Math.cos(p.facing)) /
			Math.max(d, 0.001);
		if (dot < 0.48) continue;
		const cost = d + 1.6 * (1 - dot);
		if (cost < score) {
			best = n;
			score = cost;
		}
	}
	return best;
}
export function interactions(
	defs: Definition[],
	graphs: Record<string, Graph>,
	clear: Clear,
	hooks: Hooks = {},
) {
	const people = defs.map(inhabitant);
	if (new Set(defs.map((d) => d.id)).size !== defs.length)
		throw Error("Duplicate resident ID");
	for (const n of people) {
		const def = n.def;
		if (
			!graphs[def.dialogue] ||
			def.radius <= 0 ||
			(def.routine === "patrol" && !def.waypoints?.length)
		)
			throw Error("Invalid resident " + def.id);
		validateGraph(graphs[def.dialogue]);
		if (!clear(n, n)) throw Error("Blocked spawn for " + def.id);
		let from: Point = n;
		for (const to of [
			...(def.waypoints ?? []),
			def.waypoints?.[0] ?? def.spawn,
		]) {
			if (!clear(from, to)) throw Error("Blocked route for " + def.id);
			from = to;
		}
	}
	let active: { npc: Resident; dialogue: Conversation } | null = null;
	function cancel() {
		active?.dialogue.cancel();
		active = null;
	}
	return {
		people,
		get active() {
			return active;
		},
		open(p: Observer) {
			if (active) return false;
			const npc = selectNearby(people, p, clear);
			if (!npc) return false;
			active = {
				npc,
				dialogue: conversation(npc.def.id, graphs[npc.def.dialogue], hooks),
			};
			return true;
		},
		check(p: Point) {
			if (active && (!active.dialogue.page || !inReach(active.npc, p, clear)))
				cancel();
		},
		cancel,
		reset() {
			cancel();
			for (const n of people) Object.assign(n, inhabitant(n.def));
		},
	};
}
