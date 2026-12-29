import { potion, defence, drink, advanceDrink } from "./survival.ts";
import type { Action, Simulation } from "../core/simulation.ts";
import { height, type Solid } from "../world/land.ts";
import {
	attacks,
	combo,
	phase,
	inArc,
	invulnerable,
	rules,
	type Attack,
	type Intent,
} from "./rules.ts";
import { navigation } from "./navigation.ts";
import { bladeContact } from "./blade.ts";
import { beast, homes, packBoar, sight } from "./beast.ts";
import { distance as range, lockRules, targetLock, turn } from "./target.ts";
import type { Home } from "../world/habitats.ts";
import { forestWolf } from "./wolf.ts";

export function encounter(
	sim: Simulation,
	solids: Solid[],
	localPack = false,
	spawns: Home[] = [],
) {
	const p = sim.p,
		nav = navigation(solids),
		enemy = forestWolf(nav, spawns[0]);
	const enemies = [enemy];
	const habitat = localPack ? navigation(solids, packBoar.radius) : nav;
	const beasts = localPack ? homes.map((h) => beast(habitat, h)) : [];
	const actors: (typeof enemy | (typeof beasts)[number])[] = [enemy, ...beasts];
	const candidates = actors.map((e) => e.w);
	const lock = targetLock<(typeof candidates)[number]>(
		(a, b) => sight(nav, a, b),
		{ ...lockRules, kinds: [...lockRules.kinds, "wolf"] },
	);
	const events: {
		x: number;
		y: number;
		z: number;
		amount: number;
		enemyId?: string;
		type: "damage" | "block" | "parry" | "stomp";
	}[] = [];
	function emit(
		type: (typeof events)[number]["type"],
		x: number,
		y: number,
		z: number,
		amount = 0,
		enemyId?: string,
	) {
		if (events.length >= 16) events.shift();
		events.push({ type, x, y, z, amount, enemyId });
	}
	function nearest() {
		const focus = lock.current;
		if (focus?.kind === "wolf" && !("move" in focus)) return focus;
		let w = enemy.w,
			best = Infinity;
		for (const e of enemies) {
			const d = range(e.w, p.pos);
			const score = d + (!e.w.health && d > 8 ? 1000 : !e.w.health ? 15 : 0);
			if (score < best) {
				best = score;
				w = e.w;
			}
		}
		return w;
	}
	const initial = {
		health: rules.health,
		potions: potion.starting,
		drinking: 0,
		resting: 0,
		inCombat: false,
		parry: 0,
		parryCooldown: 0,
		parries: 0,
		targeting: false,
		threatDistance: Infinity,
		armed: false,
		equip: 0,
		attack: null as Attack | null,
		age: 0,
		pitch: 0,
		next: 0,
		grace: 0,
		buffer: 0,
		guard: false,
		broken: 0,
		hurt: 0,
		impact: 0,
		gap: 0,
		interrupt: 0,
		feedback: "",
		notice: 0,
		contact: { x: 0, y: 0, z: 0 },
		swings: 0,
		hits: 0,
		bites: 0,
		blocks: 0,
		evades: 0,
		interrupts: 0,
	};
	const c = { ...initial },
		victims = new Set<string>();
	function message(label: string) {
		c.feedback = label;
		c.notice = 45;
	}
	function clear() {
		c.parry = 0;
		c.guard = false;
		c.buffer = 0;
		c.grace = 0;
		c.next = 0;
	}
	function start(id: Attack, yaw: number) {
		const d = attacks[id];
		if (
			p.stamina < d.cost ||
			((id === "gap" || id === "interrupt") && c[id] > 0)
		)
			return false;
		c.attack = id;
		c.age = 0;
		c.guard = false;
		c.buffer = 0;
		c.swings++;
		victims.clear();
		p.stamina -= d.cost;
		p.rest = 42;
		if (!lock.current) p.facing = yaw;
		yaw = p.facing;
		const ahead = height(p.pos.x - Math.sin(yaw), p.pos.z - Math.cos(yaw));
		c.pitch = Math.max(
			-0.31,
			Math.min(0.31, Math.atan(ahead - height(p.pos.x, p.pos.z))),
		);
		if (id === "gap" || id === "interrupt") c[id] = d.cooldown;
		return true;
	}
	function tick(a: Action & Intent, carried=false) {
    if(carried){
      lock.clear()
      a={yaw:p.facing,forward:0,right:0,jump:false,dodge:false,sprint:false}
    }
		for (const key of [
			"parry",
			"parryCooldown",
			"gap",
			"interrupt",
			"broken",
			"hurt",
			"impact",
			"notice",
			"buffer",
		] as const)
			if (c[key] > 0) c[key]--;
		if (c.grace && !--c.grace) c.next = 0;
		lock.update(p.pos, c.health > 0, candidates, a.target);
		const aim = lock.yaw(p.pos);
		c.targeting = aim !== undefined;
		if (aim !== undefined) {
			a = { ...a, yaw: aim, faceTarget: true };
			if (!p.roll && (!c.attack || c.age + 1 < attacks[c.attack].windup))
				p.facing = turn(p.facing, aim, 0.17);
		}
		if (!c.health) {
			c.drinking = c.resting = c.parry = 0;
			for (const other of actors)
				if (other.w.health && range(other.w, p.pos) < 65)
					other.tick(p.pos, false);
			return;
		}
		if (
			a.potion &&
			!c.attack &&
			!c.equip &&
			!p.roll &&
			p.ground &&
			!c.broken &&
			!c.hurt
		) {
			if (drink(c)) {
				clear();
				c.impact = 0;
				c.notice = 0;
			} else if (!c.drinking)
				message(c.health >= rules.health ? "Health full" : "No potions");
		}
		if (c.equip && !--c.equip) c.armed = !c.armed;
		if (c.attack) {
			const d = attacks[c.attack];
			++c.age;
			const total = d.windup + d.active + d.recovery;
			const idx = (combo as readonly Attack[]).indexOf(c.attack);
			const link =
				c.buffer > 0 &&
				idx >= 0 &&
				idx < 2 &&
				c.age >= total - 7 &&
				p.stamina >= attacks[combo[idx + 1]].cost;
			if (c.age >= total || link) {
				c.next = idx >= 0 ? (idx + 1) % 3 : 0;
				c.grace = rules.chainGrace;
				c.attack = null;
			}
		}
		if (c.armed && p.roll > 0 && p.roll <= 8 && a.attack) c.buffer = p.roll + 2;
		if (
			!c.drinking &&
			!c.resting &&
			!p.roll &&
			!c.broken &&
			!c.hurt &&
			!c.equip
		) {
			if (!c.attack && a.draw) {
				c.equip = rules.equip;
				clear();
			} else if (c.armed && !a.dodge) {
				if (c.attack) {
					const attack = attacks[c.attack];
					if (a.attack && c.age >= attack.windup + attack.active - 3) {
						// A single click survives until the next legal link or recovery end.
						c.buffer =
							attack.windup + attack.active + attack.recovery - c.age + 1;
					}
				} else if (a.interrupt) start("interrupt", a.yaw);
				else if (a.gap) start("gap", a.yaw);
				else if (a.attack || c.buffer) start(combo[c.next], a.yaw);
			}
		}
		const canDefend = Boolean(
			c.armed &&
				!c.drinking &&
				!c.resting &&
				!c.attack &&
				!c.equip &&
				!c.broken &&
				!c.hurt &&
				!p.roll &&
				!a.dodge,
		);
		if (!canDefend) c.parry = 0;
		else if (a.parry && !c.parryCooldown && p.stamina >= defence.cost) {
			p.stamina -= defence.cost;
			p.rest = 42;
			c.parry = defence.window;
			c.parryCooldown = defence.cooldown;
			if (!lock.current) p.facing = a.yaw;
		}
		c.guard = canDefend && !!a.block;
		const locked = Boolean(
			c.attack || c.guard || c.broken || c.drinking || c.resting,
		);
		if (c.guard) {
			if (!lock.current) p.facing = a.yaw;
			p.rest = Math.max(p.rest, 2);
		}
		const dash =
			c.attack === "gap" && c.age >= 4 && c.age < attacks.gap.windup + 5;
		let w: typeof enemy.w | (typeof candidates)[number] = nearest();
		for (const other of candidates)
			if (other.health && (!w.health || range(other, p.pos) < range(w, p.pos)))
				w = other;
		const distance = range(w, p.pos);
		c.threatDistance = w.health ? distance : Infinity;
		const drive = dash
			? Math.min(
					8,
					w.health && inArc(p.pos, w, p.facing, 4, 0.55)
						? Math.max(0, distance - 0.94) * 60
						: 8,
				)
			: 0;
		if (dash && !drive) p.vx = p.vz = 0;
		const stepIn =
			c.attack &&
			c.attack !== "gap" &&
			a.forward > 0 &&
			c.age < attacks[c.attack].windup &&
			distance > 1.03
				? 0.88
				: 0;
		if (c.resting) p.rest = 2;
		if(!carried) sim.tick(
			locked
				? {
						...a,
						forward: 0,
						right: 0,
						sprint: false,
						jump: false,
						dodge: false,
					}
				: a,
			drive || stepIn,
			candidates,
		);

		for (const enemy of actors) {
			const w = enemy.w;
			const big = "spec" in enemy;
			const d2 = (p.pos.x - w.x) ** 2 + (p.pos.z - w.z) ** 2;
			if (
				d2 > 65 ** 2 &&
				(w.mode === "idle" || w.mode === "roam" || w.mode === "defeat")
			)
				continue;
			const prior = c.attack ? { x: w.x, z: w.z, yaw: w.yaw } : undefined;
			enemy.tick(p.pos, c.health > 0);
			if (!c.health || d2 > 6 ** 2) continue;
			if (
				"move" in w &&
				w.mode === "active" &&
				w.tick === 0 &&
				w.move.arc === Math.PI
			)
				emit("stomp", w.x, height(w.x, w.z), w.z);
			const closeHeight = Math.abs(p.pos.y - 0.9 - height(w.x, w.z)) < 1.15;
			if (
				c.attack &&
				range(p.pos, w) < 4 &&
				w.health &&
				phase(c.attack, c.age) === "active" &&
				!victims.has(w.id)
			) {
				const d = attacks[c.attack];
				if (
					closeHeight &&
					bladeContact(
						c.attack,
						c.age,
						p.prev,
						p.pos,
						p.facing,
						w,
						height(w.x, w.z),
						c.contact,
						c.pitch,
						big ? enemy.spec.volumes : undefined,
						prior,
						prior ? height(prior.x, prior.z) : undefined,
					) &&
					nav.clear(p.pos, w)
				) {
					victims.add(w.id);
					c.hits++;
					const before = w.health;
					if (enemy.hit(d.damage, c.attack === "interrupt")) {
						c.interrupts++;
						message("Interrupted");
					} else
						message(
							w.health
								? "Strike landed"
								: big
									? "Pack Boar defeated"
									: "Forest Wolf defeated",
						);
					if (before > w.health)
						emit(
							"damage",
							w.x,
							height(w.x, w.z) + (big ? 1.58 : 1.08),
							w.z,
							before - w.health,
							w.id,
						);
					if (!w.health && lock.current === w) {
						lock.clear();
						c.targeting = false;
					}
				}
			}
			if (!closeHeight) continue;
			if (big) {
				if (!enemy.contact(p.pos)) continue;
			} else {
				if (
					w.mode !== "lunge" ||
					w.bit ||
					!inArc(w, p.pos, w.yaw, rules.wolf.biteReach, 1.25) ||
					!nav.clear(w, p.pos)
				)
					continue;
				w.bit = true;
				c.bites++;
			}
			{
				if (invulnerable(p.roll)) {
					c.evades++;
					message("Evaded");
					continue;
				}
				const eligible = big ? enemy.w.move.parryable : rules.wolf.parryable;
				if (
					c.parry &&
					eligible &&
					inArc(
						p.pos,
						w,
						p.facing,
						big ? enemy.w.move.reach : rules.wolf.biteReach,
						rules.guardArc,
					)
				) {
					c.parry = 0;
					c.parries++;
					c.impact = 9;
					enemy.parried();
					emit("parry", p.pos.x, p.pos.y + 0.62, p.pos.z, 0, w.id);
					message("Parried · Counter now");
					continue;
				}
				let damage = big ? enemy.w.move.damage : rules.wolf.damage;
				if (
					c.guard &&
					inArc(
						p.pos,
						w,
						p.facing,
						big ? enemy.w.move.reach : 2,
						rules.guardArc,
					)
				) {
					c.blocks++;
					emit("block", p.pos.x, p.pos.y + 0.52, p.pos.z, 0, w.id);
					c.impact = 12;
					damage = Math.round(damage * rules.guardDamage);
					p.stamina = Math.max(0, p.stamina - rules.guardCost);
					p.rest = 42;
					if (!p.stamina) {
						c.broken = rules.guardBreak;
						c.guard = false;
						message("Guard broken");
					} else message("Blocked");
				} else {
					c.hurt = 14;
					message(big ? enemy.w.move.label : "Wolf bite");
				}
				if (c.drinking) message("Drink interrupted");
				c.drinking = c.parry = c.resting = 0;
				c.health = Math.max(0, c.health - damage);
				if (c.hurt) {
					c.attack = null;
					clear();
				}
				if (!c.health) {
					c.attack = null;
					clear();
					p.prev = p.pos;
					p.speed = 0;
					lock.clear();
					c.targeting = false;
				}
			}
		}
		c.inCombat =
			beasts.some((e) => e.w.engaged) ||
			enemies.some(
				(e) =>
					e.w.mode !== "idle" &&
					e.w.mode !== "roam" &&
					e.w.mode !== "return" &&
					e.w.mode !== "defeat",
			);
		// A hit on the completion tick always interrupts before the potion is spent.
		const gained = advanceDrink(c);
		if (gained) message(`+${gained} HP`);
	}
	function addEnemy(x: number, z: number, spawn?: Home) {
		const wolf = forestWolf(
			nav,
			spawn ?? { x, z, id: `wolf-${enemies.length}` },
		);
		enemies.push(wolf);
		actors.push(wolf);
		candidates.push(wolf.w);
		// Allow separation moves even when two live neighbours already touch.
		for (const e of enemies)
			e.avoid((x, z) =>
				enemies.some(({ w }) => {
					if (w === e.w || !w.health) return false;
					const d = (x - w.x) ** 2 + (z - w.z) ** 2;
					return (
						d < (2 * rules.wolf.radius + 0.1) ** 2 &&
						d < (e.w.x - w.x) ** 2 + (e.w.z - w.z) ** 2
					);
				}),
			);
	}
	for (const h of spawns.slice(1)) addEnemy(h.x, h.z, h);
	return {
		enemies,
		beasts,
		lock,
		events,
		clearPath: nav.clear,
		addEnemy,
		c,
		get w() {
			return nearest();
		},
		tick,
		clear,
		reset() {
			Object.assign(c, initial);
			for (const other of actors) other.reset();
			lock.clear();
			events.length = 0;
			c.contact = { x: 0, y: 0, z: 0 };
			c.targeting = false;
			victims.clear();
		},
	};
}
export type CombatState = ReturnType<typeof encounter>["c"];
