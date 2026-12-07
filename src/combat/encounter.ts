import type { Action, Simulation } from "../core/simulation.ts";
import { height, type Solid } from "../world/land.ts";
import { attacks, combo, phase, inArc, invulnerable, rules, type Attack, type Intent } from "./rules.ts";
import { navigation } from "./navigation.ts";
import { forestWolf } from "./wolf.ts";

export function encounter(sim: Simulation, solids: Solid[]) {
  const p = sim.p,
    nav = navigation(solids),
    enemy = forestWolf(nav),
    w = enemy.w;
  const initial = {
    health: rules.health,
    armed: false,
    equip: 0,
    attack: null as Attack | null,
    age: 0,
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
    if (p.stamina < d.cost || ((id === "gap" || id === "interrupt") && c[id] > 0)) return false;
    c.attack = id;
    c.age = 0;
    c.guard = false;
    c.buffer = 0;
    c.swings++;
    victims.clear();
    p.stamina -= d.cost;
    p.rest = 42;
    p.facing = yaw;
    if (id === "gap" || id === "interrupt") c[id] = d.cooldown;
    return true;
  }
  function tick(a: Action & Intent) {
    for (const key of ["gap", "interrupt", "broken", "hurt", "impact", "notice", "buffer"] as const)
      if (c[key] > 0) c[key]--;
    if (c.grace && !--c.grace) c.next = 0;
    if (!c.health) {
      enemy.tick(p.pos, false);
      return;
    }
    if (c.equip && !--c.equip) c.armed = !c.armed;
    if (c.attack) {
      const d = attacks[c.attack];
      if (++c.age >= d.windup + d.active + d.recovery) {
        const idx = (combo as readonly Attack[]).indexOf(c.attack);
        c.next = idx >= 0 ? (idx + 1) % 3 : 0;
        c.grace = rules.chainGrace;
        c.attack = null;
      }
    }
    if (!p.roll && !c.broken && !c.equip) {
      if (!c.attack && a.draw) {
        c.equip = rules.equip;
        clear();
      } else if (c.armed && !a.dodge) {
        if (c.attack) {
          if (a.attack && phase(c.attack, c.age) === "recovery") c.buffer = rules.buffer;
        } else if (a.interrupt) start("interrupt", a.yaw);
        else if (a.gap) start("gap", a.yaw);
        else if (a.attack || c.buffer) start(combo[c.next], a.yaw);
      }
    }
    c.guard = Boolean(c.armed && a.block && !c.attack && !c.equip && !c.broken && !p.roll && !a.dodge);
    const locked = Boolean(c.attack || c.guard || c.broken);
    if (c.guard) {
      p.facing = a.yaw;
      p.rest = 2;
    }
    const dash = c.attack === "gap" && c.age >= 4 && c.age < attacks.gap.windup + 5;
    const distance = Math.hypot(p.pos.x - w.x, p.pos.z - w.z);
    const drive = dash
      ? Math.min(8, w.health && inArc(p.pos, w, p.facing, 4, 0.55) ? Math.max(0, distance - 0.94) * 60 : 8)
      : 0;
    sim.tick(locked ? { ...a, forward: 0, right: 0, sprint: false, jump: false, dodge: false } : a, drive);
    enemy.tick(p.pos, true);
    const closeHeight = Math.abs(p.pos.y - 0.9 - height(w.x, w.z)) < 1.15;
    if (c.attack && w.health && phase(c.attack, c.age) === "active" && !victims.has("wolf")) {
      const d = attacks[c.attack];
      if (closeHeight && inArc(p.pos, w, p.facing, d.range, d.arc) && nav.clear(p.pos, w)) {
        victims.add("wolf");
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
        return;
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
      if (!c.health) {
        c.attack = null;
        clear();
        p.prev = p.pos;
        p.speed = 0;
      }
    }
  }
  return {
    c,
    w,
    tick,
    clear,
    reset() {
      Object.assign(c, initial);
      enemy.reset();
      victims.clear();
    },
  };
}
export type CombatState = ReturnType<typeof encounter>["c"];
