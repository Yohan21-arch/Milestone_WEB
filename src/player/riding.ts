import { footprints } from "../combat/navigation.ts";
import { bearing, type Point } from "../combat/rules.ts";
import {
	random,
	road,
	walkingHeight as ground,
	type Solid,
} from "../world/land.ts";
import { campfires } from "../combat/survival.ts";
import { sites } from "../lore/sites.ts";
import { bridge } from "../world/routes.js";
import { river } from "../world/region.js";
import type { Action, Simulation } from "../core/simulation.ts";
import type { CombatState } from "../combat/encounter.ts";

export const stall = { x: 26.78, z: 56.45, yaw: Math.PI };
export const gait = { Walk: 2, Trot: 3.5, Canter: 6.5, Gallop: 11 };
const dt = 1 / 60;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, r: number) => Math.max(-r, Math.min(r, x));
type Pose = Point & { yaw: number };
type Mode = "free" | "approach" | "mount" | "ride" | "dismount";
function offset(p: Pose, x: number, z: number) {
	const s = Math.sin(p.yaw),
		c = Math.cos(p.yaw);
	return { x: p.x + c * x + s * z, z: p.z + c * z - s * x };
}
function dry(x: number, z: number) {
	return (
		Math.abs(x - river(z)) > 5.25 ||
		Math.abs(z + 122) < 2.6 ||
		(Math.abs(x - bridge.x) <= bridge.half &&
			Math.abs(z - bridge.z) < bridge.clear / 2)
	);
}
export function bridleways(solids: Solid[]) {
	const body = footprints(solids, 0.54, 2.85),
		foot = footprints(solids, 0.37, 1.85);
	function fits(x: number, z: number, yaw: number) {
		const s = Math.sin(yaw),
			c = Math.cos(yaw),
			y = ground(x, z);
		for (const t of [-1.04, -0.52, 0, 0.46, 0.86]) {
			const u = x + t * s,
				v = z + t * c;
			if (
				!dry(u, v) ||
				!body.open(u, v) ||
				Math.abs(ground(u, v) - y) > 0.12 + 0.62 * Math.abs(t)
			)
				return false;
		}
		return (
			Math.abs(
				ground(x + 0.45 * c, z - 0.45 * s) - ground(x - 0.45 * c, z + 0.45 * s),
			) < 0.53
		);
	}
	function path(a: Point, b: Point) {
		const n = Math.max(1, Math.ceil(distance(a, b) / 0.15));
		let y = ground(a.x, a.z);
		for (let i = 1; i <= n; i++) {
			const x = a.x + ((b.x - a.x) * i) / n,
				z = a.z + ((b.z - a.z) * i) / n,
				h = ground(x, z);
			if (!foot.open(x, z) || !dry(x, z) || Math.abs(h - y) > 0.14)
				return false;
			y = h;
		}
		return true;
	}
	return { fits, path };
}
export function riding(
	sim: Simulation,
	c: CombatState,
	solids: Solid[],
	people: Point[],
) {
	const nav = bridleways(solids),
		p = sim.p;
	const initial = {
		...stall,
		speed: 0,
		turn: 0,
		backing: false,
		mode: "free" as Mode,
		progress: 0,
		home: { ...stall } as Point,
		wait: 5,
		goal: null as Point | null,
		stable: true,
	};
	const h = { ...initial };
	let rnd = random(1801),
		approach: Point[] = [],
		side: Point = stall,
		elapsed = 0;
	const occupied = (q: Point, r = 0.85) =>
		people.some((n) => distance(n, q) < r);
	const ready = () =>
		!!c.health &&
		!c.inCombat &&
		!c.armed &&
		!c.equip &&
		!c.targeting &&
		!c.hurt &&
		!c.attack &&
		!c.resting &&
		!c.drinking &&
		!c.broken &&
		!c.guard &&
		!c.parry &&
		!p.roll &&
		p.ground &&
		c.threatDistance > 7;
	function landing(down: boolean) {
		const spot = down ? offset(h, -0.87, 0.093) : offset(h, -0.82, -0.005);
		if (
			(down && campfires.some((f) => distance(h, f) < f.radius + 1)) ||
			occupied(spot) ||
			!nav.path(h, spot) ||
			Math.abs(ground(spot.x, spot.z) - ground(h.x, h.z)) > 0.28
		)
			return null;
		return spot;
	}
	// Approach the near stirrup without walking through the barrel or a divider.
	function route(spot: Point) {
		const local =
			(p.pos.x - h.x) * Math.cos(h.yaw) - (p.pos.z - h.z) * Math.sin(h.yaw);
		const depth =
			(p.pos.x - h.x) * Math.sin(h.yaw) + (p.pos.z - h.z) * Math.cos(h.yaw);
		const paths: Point[][] = [];
		if (local <= -0.53) paths.push([spot]);
		for (const z of depth < 0 ? [-1.94, 1.65] : [1.65, -1.94]) {
			const near = offset(h, -0.88, z);
			if (depth * z > 0 && Math.abs(depth) > 1.42) paths.push([near, spot]);
			if (local > 0) paths.push([offset(h, 0.94, z), near, spot]);
		}
		return paths.find((path) =>
			path.every(
				(q, i) => nav.path(i ? path[i - 1] : p.pos, q) && !occupied(q, 0.68),
			),
		);
	}
	function interact() {
		if (!ready() || h.speed > 0.15) return false;
		if (h.mode === "ride") {
			const q = landing(true);
			if (!q) return false;
			h.mode = "dismount";
			side = q;
		} else if (h.mode === "free" && distance(h, p.pos) <= 3.25) {
			const q = landing(false),
				path = q && route(q);
			if (!q || !path) return false;
			approach = path;
			side = q;
			h.mode = "approach";
		} else return false;
		h.goal = null;
		h.speed = h.turn = h.progress = elapsed = 0;
		return true;
	}
	function steer(yaw: number, speed: number, step: number) {
		// Back out of a narrow bay instead of forcing a full turn through a partition.
		const reverse =
			h.stable &&
			h.mode === "free" &&
			Math.abs(angle(yaw - Math.PI)) > Math.PI / 2;
		const diff = angle(yaw + (reverse ? Math.PI : 0) - h.yaw);
		const rate = clamp(
			diff * 5,
			h.mode === "free" ? 1.18 : 2.05 - 0.102 * h.speed,
		);
		h.turn += clamp(rate - h.turn, 7 * step);
		const next = h.yaw + h.turn * step;
		if (nav.fits(h.x, h.z, next)) h.yaw = next;
		else {
			h.turn = 0;
			if (h.mode === "free" && !h.stable) {
				h.goal = null;
				h.wait = 1;
				speed = 0;
			}
		}
		const retreat =
			h.mode === "ride" && !h.turn && Math.abs(diff) > 1.55 && speed > 0;
		if (h.speed < 0.05) h.backing = reverse || retreat;
		const target =
			h.backing !== (reverse || retreat)
				? 0
				: retreat
					? 1
					: speed * Math.max(0, 1 - Math.abs(diff) / 1.38);
		h.speed += clamp(
			target - h.speed,
			step * (h.mode === "free" ? 2.6 : target < h.speed ? 8 : 3.6),
		);
		const advance = h.speed * step * (h.backing ? -1 : 1);
		const x = h.x - Math.sin(h.yaw) * advance,
			z = h.z - Math.cos(h.yaw) * advance;
		if (
			h.speed &&
			(!nav.fits(x, z, h.yaw) ||
				Math.abs(ground(x, z) - ground(h.x, h.z)) > 0.155 ||
				(h.mode === "free" &&
					(distance({ x, z }, h.home) > 4 || occupied({ x, z }, 1.8))))
		) {
			h.speed = 0;
			h.goal = null;
			h.wait = 1;
		} else {
			h.x = x;
			h.z = z;
		}
	}
	function choose() {
		for (let i = 0; i < 18; i++) {
			const theta = rnd() * Math.PI * 2,
				r = 1 + 2.88 * rnd();
			const q = h.stable
				? { x: 26.57 + rnd() * 0.42, z: 55.55 + 1.78 * rnd() }
				: {
						x: h.home.x + r * Math.sin(theta),
						z: h.home.z + r * Math.cos(theta),
					};
			const d = distance(h, q),
				yaw = bearing(h, q);
			if (
				campfires.some((f) => distance(f, q) < f.radius + 1) ||
				sites.some((s) => distance(s, q) < s.radius + 1)
			)
				continue;
			if (d < 0.8 || occupied(q, 2) || (!h.stable && road(q.x, q.z) < 0.25))
				continue;
			let pass = true;
			for (let j = 0; j <= Math.ceil(d / 0.2); j++) {
				const t = Math.min(1, (j * 0.2) / d);
				if (!nav.fits(h.x + (q.x - h.x) * t, h.z + (q.z - h.z) * t, yaw)) {
					pass = false;
					break;
				}
			}
			if (pass) return q;
		}
		return null;
	}
	let distant = 0;
	function roam() {
		const d = distance(p.pos, h);
		if (d > 65) return;
		distant += dt;
		if (d > 22 && distant < 0.099) return;
		const step = distant;
		distant = 0;
		if (d < 3.65) {
			h.goal = null;
			h.wait = 2;
		}
		if (!h.goal) h.wait -= step;
		if (!h.goal && h.wait <= 0) {
			h.goal = choose();
			h.wait = 2 + rnd() * 4;
		}
		if (h.goal && distance(h, h.goal) < 0.12) h.goal = null;
		const yaw = h.goal ? bearing(h, h.goal) : h.stable ? Math.PI : h.yaw;
		steer(yaw, h.goal ? Math.min(1.38, distance(h, h.goal) * 2) : 0, step);
	}
	function release() {
		h.mode = "free";
		h.wait = 3;
		h.progress = h.turn = h.speed = 0;
		h.home = { x: h.x, z: h.z };
		h.stable = false;
	}
	function tick(a: Action) {
		if (!c.health) {
			h.speed = h.turn = 0;
			return h.mode !== "free";
		}
		if (h.mode === "free") {
			roam();
			return false;
		}
		if (h.mode === "approach") {
			if (!ready() || !landing(false)) {
				h.mode = "free";
				return false;
			}
			const q = approach[0],
				d = distance(p.pos, q),
				f = Math.min(1, (2.45 * dt) / Math.max(0.001, d));
			sim.carry(
				p.pos.x + (q.x - p.pos.x) * f,
				p.pos.z + (q.z - p.pos.z) * f,
				bearing(p.pos, q),
			);
			p.speed = 2.45;
			if (f === 1) {
				approach.shift();
				if (!approach.length) {
					h.mode = "mount";
					p.speed = 0;
				}
			}
			return true;
		}
		if (h.mode === "ride") {
			const move = a.forward || a.right;
			steer(
				move ? a.yaw + Math.atan2(-a.right, a.forward) : h.yaw,
				!move
					? 0
					: a.sprint
						? a.walk
							? gait.Canter
							: gait.Gallop
						: a.walk
							? gait.Walk
							: gait.Trot,
				dt,
			);
			sim.carry(h.x, h.z, h.yaw);
		} else {
			const down = h.mode === "dismount";
			elapsed++;
			h.progress = Math.min(1, elapsed / (down ? 108 : 120));
			const t = down ? h.progress : 1 - h.progress;
			sim.carry(
				h.x + (side.x - h.x) * t,
				h.z + (side.z - h.z) * t,
				h.yaw - 1.13 * t,
			);
			if (h.progress === 1) {
				if (down && occupied(side, 0.62)) {
					// A pedestrian entered the reserved space during transfer.
					h.mode = "mount";
					elapsed = 0;
					h.progress = 0;
				} else if (down) release();
				else h.mode = "ride";
			}
		}
		return true;
	}
	return {
		h,
		tick,
		interact,
		ready,
		landing,
		reset() {
			Object.assign(h, initial);
			rnd = random(1801);
			distant = 0;
			approach = [];
		},
		get mounted() {
			return h.mode !== "free";
		},
		get seat() {
			return h.mode === "ride"
				? 1
				: h.mode === "mount"
					? h.progress
					: h.mode === "dismount"
						? 1 - h.progress
						: 0;
		},
	};
}
export type Riding = ReturnType<typeof riding>;
