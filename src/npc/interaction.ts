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
	linkRoutes,
	type Clear,
	type Definition,
	type Point,
	type Resident,
} from "./routine.ts";
import { discoveries } from "../lore/discovery.ts";
import { inscriptions } from "../lore/inscriptions.ts";
import { shapes, type Site } from "../lore/sites.ts";
type Readable = Point & { site: Site; available: boolean };
type Fire = Point & {
	fire: true;
	radius: number;
	min: number;
	available: boolean;
};
type Mount = Point & { horse: true; available: boolean };
type Target = Resident | Readable | Fire | Mount;
type Observer = Point & { facing: number };
function inReach(n: Target, p: Point, clear: Clear) {
	if (!n.available) return false;
	if ("horse" in n) return distance(n, p) <= 3.25 && clear(p, n);
	if ("fire" in n) {
		const d = distance(n, p);
		return d >= n.min && d <= n.radius && clear(p, n);
	}
	if (!("site" in n)) return distance(n, p) <= n.def.radius && clear(p, n);
	const d = distance(n, p);
	if (d > n.site.radius || d < 0.001) return false;
	// Stop just outside the readable's own inflated navigation footprint.
	const fraction = Math.min(1, (shapes[n.site.type].foot + 0.34) / d);
	return clear(p, {
		x: n.x + (p.x - n.x) * fraction,
		z: n.z + (p.z - n.z) * fraction,
	});
}
export function selectNearby<T extends Target>(
	people: T[],
	p: Observer,
	clear: Clear,
) {
	let best: T | null = null;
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
	sites: Site[] = [],
	ledger = discoveries(),
	fires: Array<Point & { radius: number; min: number }> = [],
	restAllowed: () => boolean = () => true,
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
	linkRoutes(people);
	const ids = new Set(defs.map((d) => d.id));
	const objects: Readable[] = sites.map((site) => {
		if (
			ids.has(site.id) ||
			!site.id ||
			!Object.hasOwn(inscriptions, site.lore) ||
			!(site.radius > 0) ||
			![site.x, site.z, site.yaw, site.radius].every(Number.isFinite)
		)
			throw Error("Invalid readable " + site.id);
		ids.add(site.id);
		return {
			x: site.x,
			z: site.z,
			site,
			get available() {
				const condition = site.when;
				if (!condition) return true;
				return condition.type === "discovered"
					? ledger.has(condition.id)
					: !!hooks.flag?.(site.id, condition.id);
			},
		};
	});
	const targets: Target[] = [
		...people,
		...objects,
		...fires.map((f) => ({
			...f,
			fire: true as const,
			get available() {
				return restAllowed();
			},
		})),
	];
	let resting: Fire | null = null;
	const select = (p: Observer) => selectNearby(targets, p, clear);
	let reading: Readable | null = null;
	let active: { npc: Resident; dialogue: Conversation } | null = null;
	function cancel() {
		reading = null;
		resting = null;
		active?.dialogue.cancel();
		active = null;
	}
	return {
		people,
		include(mount: Mount) {
			targets.push(mount);
		},
		select,
		get reading() {
			return reading?.site ?? null;
		},
		get resting() {
			return resting !== null;
		},
		get busy() {
			return !!(active || reading || resting);
		},
		get lore() {
			return ledger;
		},
		get active() {
			return active;
		},
		open(p: Observer) {
			if (active || reading || resting) return false;
			const npc = select(p);
			if (!npc || "horse" in npc) return false;
			if ("fire" in npc) {
				resting = npc;
				return true;
			}
			if ("site" in npc) {
				reading = npc;
				ledger.record(npc.site);
				return true;
			}
			active = {
				npc,
				dialogue: conversation(npc.def.id, graphs[npc.def.dialogue], hooks),
			};
			return true;
		},
		check(p: Point, safe = true) {
			if (
				!safe ||
				(resting && !inReach(resting, p, clear)) ||
				(reading && !inReach(reading, p, clear))
			)
				return cancel();
			if (active && (!active.dialogue.page || !inReach(active.npc, p, clear)))
				cancel();
		},
		cancel,
		reset() {
			cancel();
			for (const n of people)
				Object.assign(n, inhabitant(n.def), {
					neighbours: n.neighbours,
					barriers: n.barriers,
				});
		},
	};
}
