import { defence } from "./survival.ts";
import type { Navigation } from "./navigation.ts";
import { bearing, inArc, type Point } from "./rules.ts";
import { distance, turn } from "./target.ts";
import { height } from "../world/land.ts";

export type Pattern = {
	label: string;
	parryable: boolean;
	clip: string;
	contact: number;
	damage: number;
	wind: number;
	active: number;
	recover: number;
	cooldown: number;
	min: number;
	max: number;
	reach: number;
	arc: number;
	drive: number;
};
export type Species = {
	name: string;
	kind: string;
	health: number;
	radius: number;
	notice: number;
	leash: number;
	chase: number;
	walk: number;
	volumes: number[][];
	moves: Pattern[];
	clips: Record<Mode, string>;
};
type Mode =
	| "idle"
	| "roam"
	| "alert"
	| "threat"
	| "pursuit"
	| "windup"
	| "active"
	| "recovery"
	| "hit"
	| "return"
	| "defeat";
export const homes = [
	{ x: 29, z: 73 },
	{ x: 126, z: -57 },
];
// Contact is authored clip time in seconds. Durations and cooldowns use 60 Hz ticks.
export const packBoar: Species = {
	name: "Pack Boar",
	kind: "mini-boss",
	health: 150,
	radius: 0.57,
	notice: 14,
	leash: 22,
	chase: 3.25,
	walk: 1.05,
	volumes: [
		[0.94, 0.14, 0.55, 0.59, 0.87],
		[0.88, -0.74, 0.41, 0.42, 0.49],
		[0.4, 0.45, 0.39, 0.31, 0.31],
		[0.4, -0.38, 0.39, 0.31, 0.28],
	],
	clips: {
		idle: "Idle",
		roam: "Walk",
		alert: "Alert",
		threat: "Threat",
		pursuit: "Run",
		windup: "",
		active: "",
		recovery: "Recovery",
		hit: "Hit",
		return: "Walk",
		defeat: "Defeat",
	},
	moves: [
		{
			label: "Tusk Swipe",
			parryable: true,
			clip: "Strike",
			contact: 0.52,
			damage: 12,
			wind: 27,
			active: 8,
			recover: 39,
			cooldown: 125,
			min: 0,
			max: 1.85,
			reach: 1.8,
			arc: 1.19,
			drive: 0,
		},
		{
			label: "Raging Charge",
			parryable: false,
			clip: "Lunge",
			contact: 0.73,
			damage: 24,
			wind: 54,
			active: 45,
			recover: 90,
			cooldown: 365,
			min: 4,
			max: 8.4,
			reach: 1.65,
			arc: 0.72,
			drive: 9.6,
		},
		{
			label: "Heavy Stomp",
			parryable: false,
			clip: "Heavy",
			contact: 1.18,
			damage: 20,
			wind: 66,
			active: 6,
			recover: 78,
			cooldown: 290,
			min: 0,
			max: 2.35,
			reach: 2.55,
			arc: Math.PI,
			drive: 0,
		},
		{
			label: "Tusk Uppercut",
			parryable: true,
			clip: "Lunge",
			contact: 0.73,
			damage: 16,
			wind: 39,
			active: 9,
			recover: 54,
			cooldown: 155,
			min: 0,
			max: 1.7,
			reach: 1.74,
			arc: 0.62,
			drive: 0,
		},
	],
};
export function sight(nav: Navigation, a: Point, b: Point) {
	if (!nav.clear(a, b)) return false;
	const n = Math.ceil(distance(a, b)),
		y = height(a.x, a.z) + 1.12,
		dy = height(b.x, b.z) + 1 - y;
	for (let j = 1; j < n; j++)
		if (
			height(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n) >
			y + (dy * j) / n
		)
			return false;
	return true;
}
export function beast(nav: Navigation, home: Point, spec = packBoar) {
	const initial = {
		...home,
		kind: spec.kind,
		radius: spec.radius,
		health: spec.health,
		mode: "idle" as Mode,
		tick: 0,
		yaw: Math.PI,
		engaged: false,
		move: spec.moves[0],
		spent: false,
		travel: 0,
		flash: 0,
		hitTicks: 21,
	};
	const w = { ...initial },
		ready = spec.moves.map(() => 0),
		history: number[] = [];
	let clock = 0,
		blind = 0,
		route = 0,
		plan = 0,
		goal = home,
		point = home;
	function enter(mode: Mode) {
		w.mode = mode;
		w.tick = plan = 0;
	}
	function reset() {
		Object.assign(w, initial);
		clock = blind = route = 0;
		ready.fill(0);
		history.length = 0;
		enter("idle");
	}
	function choose(d: number) {
		let best = -1,
			score = -1;
		spec.moves.forEach((a, i) => {
			if (d < a.min || d > a.max || clock < ready[i]) return;
			const priority = history.includes(i) ? history.indexOf(i) : 3;
			if (priority > score) {
				score = priority;
				best = i;
			}
		});
		return best;
	}
	function advance(yaw: number, speed: number, p: Point) {
		const x = w.x - (Math.sin(yaw) * speed) / 60,
			z = w.z - (Math.cos(yaw) * speed) / 60;
		const next = { x, z };
		if (
			distance(next, home) > spec.leash ||
			!nav.open(x, z) ||
			Math.abs(height(x, z) - height(w.x, w.z)) > (speed / 60) * 0.85 ||
			(distance(next, p) < spec.radius + 0.52 &&
				distance(next, p) < distance(w, p))
		)
			return false;
		w.x = x;
		w.z = z;
		w.travel += speed / 60;
		return true;
	}
	function walk(to: Point, speed: number, p: Point) {
		if (--plan <= 0 || distance(w, point) < 0.13) {
			point = nav.waypoint(w, to);
			plan = 20;
		}
		if (distance(w, point) < 0.01) return;
		const heading = bearing(w, point);
		w.yaw = turn(w.yaw, heading, 0.103);
		if (Math.cos(w.yaw - heading) > 0.74 && !advance(heading, speed, p))
			plan = 0;
	}
	function tick(p: Point, alive: boolean) {
		const d = distance(w, p);
		if (!w.engaged && d > 52 && w.mode !== "return" && w.mode !== "defeat")
			return;
		clock++;
		w.tick++;
		if (w.flash) w.flash--;
		if (!w.health) return;
		const near = distance(home, p) <= spec.leash;
		const visible = alive && near && d <= spec.leash && sight(nav, w, p);
		if (w.engaged) {
			blind = visible ? 0 : blind + 1;
			if (!alive || !near || d > spec.leash || blind > 150) {
				w.engaged = false;
				enter("return");
			}
		} else if (
			visible &&
			d <= spec.notice &&
			(w.mode !== "return" || distance(home, w) < 2)
		) {
			w.engaged = true;
			blind = 0;
			enter("alert");
			return;
		}
		const face = () => {
			w.yaw = turn(w.yaw, bearing(w, p), 0.095);
		};
		switch (w.mode) {
			case "idle":
				if (w.tick > 190) {
					const angle = ++route * 2.4;
					goal = {
						x: home.x + 3 * Math.cos(angle),
						z: home.z + 3 * Math.sin(angle),
					};
					if (nav.open(goal.x, goal.z)) enter("roam");
					else w.tick = 0;
				}
				break;
			case "roam":
			case "return": {
				const to = w.mode === "return" ? home : goal;
				if (distance(w, to) < 0.22 || (w.mode === "roam" && w.tick > 400)) {
					if (w.mode === "return") w.health = spec.health;
					enter("idle");
				} else walk(to, w.mode === "return" ? spec.walk * 1.85 : spec.walk, p);
				break;
			}
			case "alert":
			case "threat":
				face();
				if (w.tick >= (w.mode === "alert" ? 33 : 49))
					enter(w.mode === "alert" ? "threat" : "pursuit");
				break;
			case "pursuit": {
				const i = visible ? choose(d) : -1;
				if (i >= 0) {
					face();
					if (inArc(w, p, w.yaw, spec.leash, 0.36)) {
						w.move = spec.moves[i];
						ready[i] = clock + w.move.cooldown;
						history.unshift(i);
						history.length = Math.min(history.length, 2);
						w.spent = false;
						enter("windup");
					}
				} else if (d > 1.3) walk(p, spec.chase, p);
				else face();
				break;
			}
			case "windup":
				if (w.tick < w.move.wind - (w.move.drive ? 23 : 10)) face();
				if (w.tick >= w.move.wind) enter("active");
				break;
			case "active":
				if (
					w.tick >= w.move.active ||
					(w.move.drive && (w.spent || !advance(w.yaw, w.move.drive, p)))
				)
					enter("recovery");
				break;
			case "recovery":
				if (w.tick >= w.move.recover) enter("pursuit");
				break;
			case "hit":
				if (w.tick >= w.hitTicks) enter("pursuit");
				break;
		}
	}
	function hit(amount: number, interrupt: boolean) {
		if (!w.health) return false;
		w.health = Math.max(0, w.health - amount);
		w.flash = 9;
		if (!w.health) {
			w.engaged = false;
			enter("defeat");
			return false;
		}
		const cancel = interrupt && w.mode === "windup";
		w.engaged = true;
		blind = 0;
		// Ordinary hits cannot restart a telegraph or shorten the punish window.
		if (cancel || !["windup", "active", "recovery", "hit"].includes(w.mode)) {
			w.hitTicks = 21;
			enter("hit");
		}
		return cancel;
	}
	function contact(p: Point) {
		const a = w.move;
		if (
			w.mode !== "active" ||
			w.spent ||
			!inArc(w, p, w.yaw, a.reach, a.arc) ||
			!nav.clear(w, p)
		)
			return false;
		w.spent = true;
		return true;
	}
	function parried() {
		w.hitTicks = defence.stagger;
		w.flash = 0;
		enter("hit");
	}
	return { w, home, spec, tick, hit, reset, contact, choose, parried };
}
export type Beast = ReturnType<typeof beast>;
// Preserve the contact pose during travel. Finish the animation before settling.
export function sample({ w, spec }: Beast, duration: (name: string) => number) {
	const a = w.move,
		t = w.tick;
	if (w.mode === "windup")
		return { clip: a.clip, time: (a.contact * t) / a.wind };
	if (w.mode === "active")
		return { clip: a.clip, time: a.contact + (0.1 * t) / a.active };
	if (w.mode === "recovery") {
		const tail = Math.round(a.recover * 0.55);
		if (t < tail)
			return {
				clip: a.clip,
				time:
					a.contact + 0.1 + ((duration(a.clip) - a.contact - 0.1) * t) / tail,
			};
		return {
			clip: spec.clips.recovery,
			time: (duration(spec.clips.recovery) * (t - tail)) / (a.recover - tail),
		};
	}
	const clip = spec.clips[w.mode],
		length = duration(clip);
	const time =
		w.mode === "pursuit"
			? ((w.travel / 0.93) * length) % length
			: w.mode === "roam" || w.mode === "return"
				? ((w.travel / 0.485) * length) % length
				: w.mode === "idle"
					? (t / 60) % length
					: w.mode === "defeat"
						? t / 60
						: (length * t) /
							(w.mode === "alert" ? 33 : w.mode === "threat" ? 49 : w.hitTicks);
	return { clip, time };
}
