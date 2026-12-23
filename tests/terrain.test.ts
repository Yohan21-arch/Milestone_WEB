import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { Group, PerspectiveCamera } from "three";
import { atlasPercent, half, span, side, limit } from "../src/world/bounds.ts";
import { height, field, terrain } from "../src/world/land.ts";
import { cultivation } from "../src/world/foundation.ts";
import { tiles } from "../src/world/tiles.js";
import { layout } from "../src/world/settlement.js";
import {wolfHomes} from "../src/world/habitats.ts";
import { river } from "../src/world/region.js";
import { navigation } from "../src/combat/navigation.ts";
import { simulate } from "../src/core/simulation.ts";
import { encounter } from "../src/combat/encounter.ts";

await R.init();
const design = layout();
test("metric extent, atlas edges, old markers and 13 metre margin", () => {
	assert.deepEqual(
		[limit, half, span, side, half - limit],
		[275, 288, 576, 577, 13],
	);
	assert.deepEqual([-275, 0, 275].map(atlasPercent), [0, 50, 100]);
	for (const v of [-211, -112, 24, 64, 215])
		assert.ok(Math.abs((atlasPercent(v) - 50) * 5.5 - v) < 1e-10);
	const map = readFileSync("public/valley.svg", "utf8");
	assert.match(map, /viewBox="-275 -275 550 550"/);
	assert.match(map, /Crowbridge/);
});
test("all field samples, interpolation, expanded edges and continuity", () => {
	const { positions, indices } = terrain();
	assert.equal(positions.length, 577 ** 2 * 3);
	assert.equal(indices.length, 576 ** 2 * 6);
	for (let x = -half; x <= half; x++)
		for (let z = -half; z <= half; z++) {
			const i = ((z + half) * side + x + half) * 3;
			const h = height(x, z);
			assert.equal(field[(x + half) * side + z + half], h);
			assert.equal(positions[i], x);
			assert.equal(positions[i + 1], h);
			assert.equal(positions[i + 2], z);
			assert.ok(Number.isFinite(h));
			if (x === half || z === half) continue;
			const b = height(x + 1, z),
				c = height(x, z + 1),
				d = height(x + 1, z + 1);
			assert.ok(Math.max(Math.abs(h - b), Math.abs(h - c)) < 1.51);
			assert.ok(
				Math.abs(height(x + 0.25, z + 0.25) - (2 * h + b + c) / 4) < 1e-6,
			);
			assert.ok(
				Math.abs(height(x + 0.75, z + 0.75) - (b + c + 2 * d) / 4) < 1e-6,
			);
		}
});
test("pooled visual tiles use exact collision samples and a closed metre rim at both LODs", () => {
	const scene = new Group(),
		camera = new PerspectiveCamera(),
		land = tiles(scene);
	const coverage = new Set<string>();
	for (let x = -256; x <= 256; x += 128)
		for (let z = -256; z <= 256; z += 128) {
			camera.position.set(x, 12, z);
			land.update(camera, "Low");
			for (const mesh of scene.children) {
				if (!("geometry" in mesh) || !mesh.visible) continue;
				const geo = mesh.geometry as import("three").BufferGeometry;
				const p = geo.attributes.position;
				if (p.count !== 1089) continue;
				const key = [p.getX(0), p.getZ(0)].join(",");
				if (coverage.has(key)) continue;
				coverage.add(key);
				const ids = new Set(geo.index?.array);
				for (let i = 0; i < p.count; i++) {
					assert.equal(p.getY(i), height(p.getX(i), p.getZ(i)));
					if (i % 33 === 0 || i % 33 === 32 || i < 33 || i >= 1056)
						assert.ok(ids.has(i));
				}
			}
		}
	assert.equal(coverage.size, 324);
	land.close();
});
test("repeatable generation and woodland encounter populations, reset and local fallback", () => {
	assert.deepEqual(layout(), design);
	const sim = simulate(design.solids);
	try {
		for (const local of [false, true]) {
			const fight = encounter(sim, design.solids, local,wolfHomes);
			assert.equal(fight.beasts.length, local ? 3 : 0);
			assert.equal(fight.enemies.length, 6);
			fight.c.health = 0;
			fight.reset();
			assert.equal(fight.c.health, 100);
			assert.ok(fight.enemies.every((e) => e.w.health === 100));
		}
	} finally {
		sim.dispose();
	}
});
test("four boundaries, four diagonal corners, navigation, grounded movement and reset", () => {
	const walls = design.solids.filter((o) => o.tag === "boundary");
	assert.equal(walls.length, 4);
	const sim = simulate(design.solids),
		nav = navigation(design.solids);
	const step = (yaw: number, forward: number) =>
		sim.tick({
			yaw,
			forward,
			right: 0,
			jump: false,
			dodge: false,
			sprint: true,
		});
	try {
		for (const dx of [-1, 0, 1])
			for (const dz of [-1, 0, 1]) {
				if (!dx && !dz) continue;
				assert.ok(nav.open(dx * 273, dz * 273));
				assert.ok(!nav.open(dx * 275, dz * 275));
				sim.place(dx * 268, dz * 268);
				const yaw = Math.atan2(-dx, -dz);
				for (let i = 0; i < 180; i++) {
					step(yaw, 1);
					const { x, y, z } = sim.p.pos;
					assert.ok(
						Math.max(Math.abs(x), Math.abs(z)) < 275 && y > height(x, z),
					);
				}
				const { x, y, z } = sim.p.pos;
				assert.ok(
					(!dx || x * dx > 274.45) && (!dz || z * dz > 274.45),
					JSON.stringify({ x, y, z }),
				);
				assert.ok(sim.p.ground && Math.abs(y - height(x, z) - 0.9) < 0.15);
				assert.ok(
					sim.clearance(
						{ x, y: y + 1, z },
						{ x: dx / Math.hypot(dx, dz), y: 0, z: dz / Math.hypot(dx, dz) },
						6.4,
					) < 1,
				);
			}
		sim.reset();
		for (let j = 0; j < 30; j++) step(0, 0);
		assert.ok(sim.p.ground && Math.hypot(sim.p.pos.x, sim.p.pos.z - 24) < 0.01);
	} finally {
		sim.dispose();
	}
});
test("river continuity, dry acreage and original ruin-sized foundation inside the reserve", () => {
	let area = 0;
	for (let i = -half * 10; i <= half * 10; i++) {
		const z = i / 10,
			x = river(z);
		if (Math.abs(z - 64) > 5) assert.ok(height(x, z) < -1);
		for (const s of [-1, 1]) assert.ok(height(x + s * 8, z) > -0.98);
		for (const bounds of cultivation(z + 0.05)) {
			area += (bounds[1] - bounds[0]) / 10;
			for (let u = bounds[0]; u <= bounds[1]; u += 0.5) {
				assert.ok(u - river(z + 0.05) > 12 && height(u, z + 0.05) > 0);
			}
		}
	}
	assert.ok(Math.abs(area - 1452) < 3);
	for (let x = 103; x <= 117; x++)
		for (let z = -218; z <= -204; z++)
			assert.equal(height(x, z), height(110, -211));
});

test("camp vertices support standing and still permit a real jump", () => {
	const sim = simulate(design.solids);
	const action = {
		forward: 0,
		right: 0,
		sprint: false,
		yaw: 0,
		dodge: false,
		jump: false,
	};
	try {
		for (const [x, z] of [
			[-58, 157],
			[-56, 153],
			[-58.001, 157],
			[-58, 157.001],
		]) {
			sim.place(x, z);
			for (let i = 0; i < 12; i++) sim.tick(action);
			assert.ok(sim.p.ground);
			sim.tick({ ...action, jump: true });
			assert.ok(!sim.p.ground && sim.p.vy > 0);
			for (let i = 0; i < 70; i++) sim.tick(action);
			assert.ok(sim.p.ground);
		}
	} finally {
		sim.dispose();
	}
});
