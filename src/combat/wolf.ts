import { wander } from "./wander.ts";
import { type Home, within } from "../world/habitats.ts";
import { defence } from "./survival.ts";
import { bearing, rules, type Point } from "./rules.ts";
import type { Navigation } from "./navigation.ts";
const tune = rules.wolf;
export type WolfMode =
	| "idle"
	| "roam"
	| "investigate"
	| "pursue"
	| "anticipation"
	| "lunge"
	| "recovery"
	| "return"
	| "defeat";
export function forestWolf(
	nav: Navigation,
	home: Home = { x: Number(tune.homeX), z: Number(tune.homeZ) },
) {
	const initial = {
		...home,
		id: home.id ?? "wolf",
		kind: "wolf" as const,
		radius: tune.radius,
		health: rules.health,
		mode: "idle" as WolfMode,
		tick: 0,
		yaw: 1.2,
		bit: false,
		hurt: 0,
		distance: 0,
	};
	const w = { ...initial };
	let occupied: ((x: number, z: number) => boolean) | undefined;
	let target: Point = home,
		plan = 0;
	const roaming = wander(nav, home, false);
	function stroll(yaw: number, speed: number) {
		return move(yaw, speed / 60);
	}
	function enter(mode: WolfMode) {
		w.mode = mode;
		w.tick = 0;
		plan = 0;
	}
	function move(yaw: number, d: number) {
		const x = w.x - Math.sin(yaw) * d,
			z = w.z - Math.cos(yaw) * d;
		if (within(home, x, z, tune.leash) && nav.open(x, z) && !occupied?.(x, z)) {
			w.x = x;
			w.z = z;
			w.distance += d;
			return true;
		}
	}
	function travel(to: Point, speed: number) {
		if (--plan <= 0 || Math.hypot(target.x - w.x, target.z - w.z) < 0.12) {
			target = nav.waypoint(w, to);
			plan = 24;
		}
		const d = Math.hypot(target.x - w.x, target.z - w.z);
		if (d > 0.02) {
			w.yaw = bearing(w, target);
			const stride = Math.min(d, speed / 60);
			if (!move(w.yaw, stride) && occupied) {
				// Slip past a live neighbour without coordinating attacks or moving it.
				for (const turn of [0.85, -0.85, 1.61, -1.61])
					if (move(w.yaw + turn, stride)) break;
				plan = 0;
			}
		}
	}
	function tick(player: Point, alive: boolean) {
		w.tick++;
		w.hurt = Math.max(0, w.hurt - 1);
		if (w.mode === "defeat") return;
		const distance = Math.hypot(player.x - w.x, player.z - w.z);
		if (
			w.mode !== "idle" &&
			w.mode !== "roam" &&
			w.mode !== "return" &&
			(!alive || !within(home, player.x, player.z, tune.leash))
		)
			enter("return");
		switch (w.mode) {
			case "idle":
			case "roam":
				if (
					alive &&
					distance <= tune.notice &&
					within(home, player.x, player.z, tune.leash) &&
					nav.clear(w, player)
				)
					enter("investigate");
				else if (w.mode === "roam") {
					if (!roaming.step(w, stroll, 1.32)) enter("idle");
				} else if (home.den && roaming.choose(w)) enter("roam");
				break;
			case "investigate":
				w.yaw = bearing(w, player);
				if (w.tick >= tune.investigate) enter("pursue");
				break;
			case "pursue":
				if (distance <= tune.reach && nav.clear(w, player)) {
					w.yaw = bearing(w, player);
					w.bit = false;
					enter("anticipation");
				} else travel(player, tune.chaseSpeed);
				break;
			case "anticipation":
				if (w.tick >= tune.windup) enter("lunge");
				break;
			case "lunge":
				if (distance > 0.88 || Math.cos(bearing(w, player) - w.yaw) < 0)
					move(w.yaw, tune.lungeSpeed / 60);
				if (w.tick >= tune.lunge) enter("recovery");
				break;
			case "recovery":
				if (w.tick >= tune.recovery) enter("pursue");
				break;
			case "return":
				if (Math.hypot(w.x - home.x, w.z - home.z) < 0.15) {
					w.health = rules.health;
					enter("idle");
				} else travel(home, tune.returnSpeed);
				break;
		}
	}
	function hit(damage: number, interrupt: boolean) {
		if (w.health === 0) return false;
		w.health = Math.max(0, w.health - damage);
		w.hurt = 12;
		const stopped = interrupt && w.mode === "anticipation" && w.health > 0;
		if (!w.health) enter("defeat");
		else if (stopped) enter("recovery");
		return stopped;
	}
	return {
		w,
		home,
		avoid(test: (x: number, z: number) => boolean) {
			occupied = test;
		},
		tick,
		hit,
		parried() {
			enter("recovery");
			w.tick = Math.max(0, tune.recovery - defence.stagger);
			w.hurt = 12;
		},
		reset() {
			Object.assign(w, initial);
			target = home;
			roaming.reset();
			plan = 0;
		},
	};
}
