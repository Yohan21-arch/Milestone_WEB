import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { simulate, type Action } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";
import {
	campfires,
	defence,
	potion,
	restStep,
	safeRest,
} from "../src/combat/survival.ts";
import { type Intent, rules } from "../src/combat/rules.ts";
import { interactions } from "../src/npc/interaction.ts";
import { village, graphs } from "../src/npc/village.ts";
import { sites } from "../src/lore/sites.ts";
import { homes } from "../src/combat/beast.ts";

await R.init();
function scenario(t: TestContext, boss = false) {
	const sim = simulate([]);
	t.after(sim.dispose);
	const { x, z } = boss ? homes[0] : campfires[0];
	sim.place(x, z + (boss ? 1.45 : 2));
	const fight = encounter(sim, [], boss);
	const p = sim.p,
		c = fight.c;
	const tick = (input: Partial<Action> & Intent = {}, n = 1) => {
		for (let i = 0; i < n; i++)
			fight.tick({
				forward: 0,
				right: 0,
				yaw: 0,
				dodge: false,
				sprint: false,
				jump: false,
				...input,
			});
	};
	tick({}, 12);
	c.armed = true;
	function bite() {
		fight.addEnemy(p.pos.x,p.pos.z-1.08);
		Object.assign(fight.w, {
			x: p.pos.x,
			z: p.pos.z - 1.08,
			mode: "lunge",
			yaw: Math.PI,
			bit: false,
			tick: 0,
		});
	}
	return { fight, p, c, tick, bite };
}
test("Three finite potions, no overheal, full-health refusal and reset", (t) => {
	const { fight, c, tick } = scenario(t);
	tick({ potion: true });
	assert.equal(c.drinking, 0);
	for (const hp of [25, 90, 42]) {
		c.health = hp;
		tick({ potion: true });
		tick(
			{ block: true, attack: true, jump: true, dodge: true },
			potion.duration - 2,
		);
		assert.equal(c.health, hp);
		assert.equal(c.drinking, 1);
		assert.equal(c.guard, false);
		assert.equal(c.swings, 0);
		tick();
		assert.equal(c.health, Math.min(100, hp + 35));
	}
	assert.equal(c.potions, 0);
	tick({ potion: true });
	assert.equal(c.drinking, 0);
	fight.reset();
	assert.equal(c.potions, 3);
});
test("Damage wins on the final drink tick and on defeat. Interrupted drinks are retained.", (t) => {
	for (const health of [44, 10]) {
		const { c, tick, bite } = scenario(t);
		c.health = health;
		tick({ potion: true });
		tick({}, potion.duration - 2);
		bite();
		tick({ block: true, parry: true });
		assert.equal(c.health, Math.max(0, health - rules.wolf.damage));
		assert.equal(c.potions, 3);
		assert.equal(c.drinking, 0);
	}
});
test("Campfire shares resolver, cancels on range and unsafe state and never revives enemies", (t) => {
	const { p, c, tick, fight } = scenario(t);
	const world = interactions(
		village,
		graphs,
		() => true,
		{},
		sites,
		undefined,
		campfires,
		() => safeRest(c, p),
	);
	const view = { ...p.pos, facing: 0 };
	c.health = 44;
	p.stamina = 12;
	fight.enemies[0].hit(100, false);
	assert.ok(world.open(view));
	assert.ok(world.resting);
	assert.equal(world.open({ x: -1.25, z: 23, facing: 0 }), false);
	for (let i = 0; i < 60; i++) {
		p.rest = 2;
		tick();
		assert.ok(restStep(c, p));
	}
	assert.equal(c.health, 54);
	assert.equal(p.stamina, 42);
	assert.equal(fight.w.health, 0);
	assert.equal(c.potions, 3);
	world.check({ ...view, z: view.z + 2 });
	assert.equal(world.busy, false);
	c.resting = 0;
	assert.ok(world.open(view));
	world.cancel();
	assert.equal(world.resting, false);
	c.inCombat = true;
	assert.equal(world.open(view), false);
	assert.equal(restStep(c, p), false);
	assert.equal(c.health, 54);
	c.inCombat = false;
	c.hurt = 4;
	assert.equal(world.open(view), false);
	c.hurt = 0;
	assert.ok(world.open({ x: -1.25, z: 23, facing: 0 }));
	assert.ok(world.active);
	assert.equal(world.open(view), false);
});
test("Parry is a 12-tick frontal window. Cooldown and stamina gate second attempts.", (t) => {
	const { fight, c, p, tick, bite } = scenario(t);
	tick({ parry: true });
	assert.equal(p.stamina, 100 - defence.cost);
	tick({}, defence.window - 2);
	bite();
	tick();
	assert.equal(c.parries, 1);
	assert.equal(c.health, 100);
	assert.equal(fight.w.mode, "recovery");
	assert.equal(fight.events[0].type, "parry");
	tick({ parry: true });
	assert.equal(c.parry, 0);
	tick({}, defence.cooldown);
	p.stamina = 1;
	tick({ parry: true });
	assert.equal(c.parry, 0);
});
test("Late parry, rear contact, held block and F do not trigger counters", (t) => {
	for (const mode of ["late", "rear", "held", "F"]) {
		const { c, tick, bite } = scenario(t);
		if (mode === "late" || mode === "held")
			tick({ parry: true, block: mode === "held" }, defence.window);
		bite();
		tick({
			block: mode === "held" || mode === "F",
			parry: mode === "rear",
			yaw: mode === "rear" ? Math.PI : 0,
		});
		assert.equal(c.parries, 0);
		assert.equal(c.health, mode === "held" || mode === "F" ? 95 : 82);
	}
});
test("Tusk attacks stagger in locked and free combat. Charge and stomp use the normal guard.", (t) => {
	for (const target of [false, true])
		for (const i of [0, 1, 2, 3]) {
			const { c, p, fight, tick } = scenario(t, true);
			const enemy = fight.beasts[0],
				move = enemy.spec.moves[i];
			Object.assign(enemy.w, {
				mode: "windup",
				move,
				tick: move.wind - 1,
				engaged: true,
				spent: false,
				yaw: Math.PI,
			});
			tick({ target, parry: true, block: true });
			assert.equal(c.targeting, target);
			const eligible = i === 0 || i === 3;
			assert.equal(c.parries, Number(eligible));
			assert.equal(
				c.health,
				eligible ? 100 : 100 - Math.round(move.damage * rules.guardDamage),
			);
			if (eligible) {
				assert.equal(enemy.w.mode, "hit");
				tick({ attack: true });
				assert.ok(c.attack);
				tick({}, defence.stagger - 2);
				assert.equal(enemy.w.mode, "hit");
			}
			assert.ok(p.stamina < 100);
		}
});
