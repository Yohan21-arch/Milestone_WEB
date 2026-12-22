import assert from "node:assert/strict";
import { test } from "node:test";
import R from "@dimforge/rapier3d-compat";
import { layout } from "../src/world/settlement.js";
import { routes, bridge } from "../src/world/routes.js";
import { river } from "../src/world/region.js";
import { height, walkingHeight, road } from "../src/world/land.ts";
import { simulate } from "../src/core/simulation.ts";
import { navigation } from "../src/combat/navigation.ts";
import { supportField } from "../src/player/grounding.js";

await R.init();
const { solids } = layout();
const nav = navigation(solids, 0.34);
const foot = supportField(solids);
const rails = solids
	.filter((o) => o.tag === "bridge" && o.w > 20)
	.sort((a, b) => a.z - b.z);
test("actual inner rail clearance, matching deck and bank landings", () => {
	assert.equal(rails.length, 2);
	const width = rails[1].z - rails[0].z - rails[0].d / 2 - rails[1].d / 2;
	assert.ok(width >= 6 && Math.abs(width - bridge.clear) < 1e-6);
	for (let z = bridge.z - 2.7; z <= bridge.z + 2.701; z += 0.1) {
		for (let x = -122; x <= -102; x += 0.25) {
			assert.ok(nav.open(x, z));
			assert.equal(foot(x, z), bridge.deck);
			assert.ok(height(x, z) < foot(x, z));
		}
		for (const x of [-122, -102])
			assert.ok(Math.abs(height(x, z) - bridge.deck) < 0.035);
	}
});
test("cross bridge on both sides and centre, then ford in both directions", () => {
	const sim = simulate(solids);
	try {
		for (const dir of [-1, 1])
			for (const offset of [-2.65, 0, 2.65, null]) {
				const ford = offset === null,
					z = ford ? -122 : bridge.z + offset,
					cx = ford ? -97 : bridge.x;
				sim.place(cx - dir * 14, z);
				let flight = 0;
				for (let i = 0; i < 440; i++) {
					sim.tick({
						forward: i < 10 ? 0 : 1,
						right: 0,
						yaw: (-dir * Math.PI) / 2,
						sprint: true,
						dodge: false,
						jump: false,
					});
					const { x, y, z: actual } = sim.p.pos;
					if (i > 10) {
						flight = sim.p.ground ? 0 : flight + 1;
						assert.ok(
							flight < 4 && Math.abs(y - walkingHeight(x, actual) - 0.9) < 0.12,
							JSON.stringify({ x, y, actual, flight }),
						);
					}
					if ((x - cx) * dir > 13) break;
				}
				assert.ok(
					(sim.p.pos.x - cx) * dir > 13,
					JSON.stringify({ dir, z, pos: sim.p.pos }),
				);
			}
	} finally {
		sim.dispose();
	}
});
test("continuous water, shallow ford and protected cultivation edge", () => {
	for (let i = -2880; i <= 2880; i++) {
		const z = i / 10,
			axis = river(z);
		assert.ok(height(axis, z) < -1.015);
		for (const s of [-1, 1]) assert.ok(height(axis + s * 8, z) > -0.98);
		if (Math.abs(z + 122) <= 1.5)
			for (let dx = -6; dx <= 6; dx += 0.1)
				assert.ok(height(axis + dx, z) > -1.2);
	}
	for (let i = 76; i < 143; i += 0.1) assert.ok(road(-68, i) > 0);
});
test("connected transportation graph and swept shoulders, including clear riding bends", () => {
	const clouds = routes.map(({ points, width, id, radii }) => {
		const samples = [];
		if (["Stable", "Farm", "East loop", "Spine", "Trade west"].includes(id))
			assert.ok(Math.min(...radii) >= 6, id);
		for (let j = 1; j < points.length; j++) {
			const [x, z] = points[j - 1],
				dx = points[j][0] - x,
				dz = points[j][1] - z,
				len = Math.hypot(dx, dz);
			for (let i = 0; i <= Math.ceil(len * 4); i++) {
				const t = i / Math.ceil(len * 4),
					u = x + dx * t,
					v = z + dz * t;
				samples.push([u, v]);
				assert.ok(road(u, v) < 0, id);
				// Reject the original 36% crossfall at the forge and sharp shoulder cuts.
				const cross =
					Math.abs(
						walkingHeight(
							u - (dz * width) / 2 / len,
							v + (dx * width) / 2 / len,
						) -
							walkingHeight(
								u + (dz * width) / 2 / len,
								v - (dx * width) / 2 / len,
							),
					) / width;
				assert.ok(cross < 0.16, id + " crossfall " + cross);
				for (const s of [-1, 0, 1]) {
					const off = s * (width / 2 - 0.43);
					assert.ok(
						nav.open(u - (dz / len) * off, v + (dx / len) * off),
						JSON.stringify({ id, u, v, s }),
					);
				}
			}
		}
		return samples;
	});
	const reached = new Set([0]);
	for (const i of reached)
		for (let j = 0; j < clouds.length; j++) {
			if (reached.has(j)) continue;
			const gap = (routes[i].width + routes[j].width) / 2 - 0.8;
			if (
				clouds[j].some(([x, z]) =>
					clouds[i].some(
						([u, v]) =>
							Math.abs(x - u) < gap && (x - u) ** 2 + (z - v) ** 2 < gap * gap,
					),
				)
			)
				reached.add(j);
		}
	assert.deepEqual(
		routes.filter((_, i) => !reached.has(i)).map((r) => r.id),
		[],
	);
});
