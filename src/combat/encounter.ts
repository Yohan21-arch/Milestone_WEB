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
import { forestWolf } from "./wolf.ts";

export function encounter(sim: Simulation, solids: Solid[]) {
	const p = sim.p,
		nav = navigation(solids),
		enemy = forestWolf(nav);
	const enemies=[enemy];
 function nearest(){
   let w=enemy.w;
   for(const e of enemies)if((e.w.x-p.pos.x)**2+(e.w.z-p.pos.z)**2<(w.x-p.pos.x)**2+(w.z-p.pos.z)**2)w=e.w;
   return w;
 }
	const initial = {
		health: rules.health,
 threatDistance:Infinity,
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
		p.facing = yaw;
		const ahead = height(p.pos.x - Math.sin(yaw), p.pos.z - Math.cos(yaw));
		c.pitch = Math.max(
			-0.31,
			Math.min(0.31, Math.atan(ahead - height(p.pos.x, p.pos.z))),
		);
		if (id === "gap" || id === "interrupt") c[id] = d.cooldown;
		return true;
	}
	function tick(a: Action & Intent) {
		for (const key of [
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
		if (!c.health) {
			for (const other of enemies) other.tick(p.pos, false);
			return;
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
		if (!p.roll && !c.broken && !c.hurt && !c.equip) {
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
		c.guard = Boolean(
			c.armed &&
				a.block &&
				!c.attack &&
				!c.equip &&
				!c.broken &&
				!c.hurt &&
				!p.roll &&
				!a.dodge,
		);
		const locked = Boolean(c.attack || c.guard || c.broken);
		if (c.guard) {
			p.facing = a.yaw;
			p.rest = 2;
		}
		const dash =
			c.attack === "gap" && c.age >= 4 && c.age < attacks.gap.windup + 5;
		const w=nearest();const distance = Math.hypot(p.pos.x - w.x, p.pos.z - w.z);
		c.threatDistance=w.health?distance:Infinity;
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
		sim.tick(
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
		);
		for (const [idx, enemy] of enemies.entries()) {
			const w = enemy.w;
			enemy.tick(p.pos, c.health > 0);
			if (!c.health) continue;
			const closeHeight = Math.abs(p.pos.y - 0.9 - height(w.x, w.z)) < 1.15;
			if (
				c.attack &&
				w.health &&
				phase(c.attack, c.age) === "active" &&
				!victims.has(String(idx))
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
					) &&
					nav.clear(p.pos, w)
				) {
					victims.add(String(idx));
					c.hits++;
					if (enemy.hit(d.damage, c.attack === "interrupt")) {
						c.interrupts++;
						message("Interrupted");
					} else message(w.health ? "Strike landed" : "Forest Wolf defeated");
				}
			}
			if (
				w.mode === "lunge" &&
				!w.bit &&
				closeHeight &&
				inArc(w, p.pos, w.yaw, rules.wolf.biteReach, 1.25) &&
				nav.clear(w, p.pos)
			) {
				w.bit = true;
				c.bites++;
				if (invulnerable(p.roll)) {
					c.evades++;
					message("Evaded");
					continue;
				}
				let damage = rules.wolf.damage;
				if (c.guard && inArc(p.pos, w, p.facing, 2, rules.guardArc)) {
					c.blocks++;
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
					message("Wolf bite");
				}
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
				}
			}
		}
	}
	return {
		enemies,
		clearPath: nav.clear,
		addEnemy(x: number, z: number) {
			enemies.push(forestWolf(nav,{x,z}));
   // Independent homes normally never meet. Reject only inward motion into a live neighbour.
   for(const e of enemies)e.avoid((x,z)=>enemies.some(({w})=>{
    if(w===e.w||!w.health)return false
    const d=(x-w.x)**2+(z-w.z)**2
    return d<(2*rules.wolf.radius+.1)**2&&d<(e.w.x-w.x)**2+(e.w.z-w.z)**2
   }))
		},
		c,
  get w(){return nearest()},
		tick,
		clear,
		reset() {
			Object.assign(c, initial);
			for (const other of enemies) other.reset();
			victims.clear();
		},
	};
}
export type CombatState = ReturnType<typeof encounter>["c"];
