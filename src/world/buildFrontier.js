import {
	camp,
	triangle,
	inCamp,
	inCourt,
	atWatch,
	ridges,
	guardian,
	court,
} from "./frontier.js";
import { height, road, random } from "./land.ts";
import plants from "./plants.json" with { type: "json" };
import ruin from "./ruin.json" with { type: "json" };

// Ridge rocks can arrive after the seeded woodland. Their deformed visual radius
// reaches 1.196 times scale, beyond the smaller physics cylinder.
export function clearNorthernTrunks(items, solids) {
	const rocks = items.filter((o) => o.id === "rock" && o.z < 8);
	for (const tree of items) {
		if (tree.kind !== "tree" || tree.z >= 0) continue;
		const radius = plants[tree.id][0].radius * tree.scale[0];
		const crowded = (x, z) =>
			rocks.some((rock) => {
				const gap = 1.2 * rock.scale[0] + radius + 0.35;
				return (
					Math.abs(x - rock.x) < gap &&
					(x - rock.x) ** 2 + (z - rock.z) ** 2 < gap ** 2
				);
			});
		if (!crowded(tree.x, tree.z)) continue;
		const trunk = solids.find(
			(s) => s.tag === tree.id && s.x === tree.x && s.z === tree.z,
		);
		// Search outward without advancing either placement random stream.
		for (let i = 0; i < 192; i++) {
			const angle = i * 2.399963,
				distance = 0.55 * Math.sqrt(i + 1);
			const x = tree.x + distance * Math.cos(angle),
				z = tree.z + distance * Math.sin(angle);
			if (
				Math.max(Math.abs(x),Math.abs(z)) > 272 ||
				road(x, z) < 2.6 ||
				inCourt(x, z) ||
				atWatch(x, z) ||
				crowded(x, z) ||
				Math.hypot(x - guardian[0], z - guardian[1]) < 43 ||
				height(x, z) < 0 ||
				solids.some(
					(s) =>
						s !== trunk && s.tag !== "boundary" &&
						Math.hypot(x - s.x, z - s.z) < 2.1 + Math.max(s.w, s.d) / 2,
				)
			)
				continue;
			const dy = height(x, z) - height(tree.x, tree.z);
			tree.x = trunk.x = x;
			tree.z = trunk.z = z;
			tree.y += dy;
			trunk.y += dy;
			break;
		}
	}
}

export function buildFrontier(place, box, solids) {
	const rng = random(2425),
		pi = Math.PI;
	const prop = (id, x, z, a = 0, s = 1) =>
		place(id, x, height(x, z), z, a, [s, s, s], "prop");
	const sizes = {
		crate: [0.77, 0.63, 0.69],
		barrel: [0.65, 0.94, 0.65],
		sacks: [0.86, 0.73, 0.82],
		bowStand: [2.12, 2, 0.42],
		lantern: [0.16, 2.4, 0.16],
		cordwood: [2.55, 0.93, 0.96],
		standard: [0.22, 2, 0.22],
		sign: [0.24, 2, 0.24],
		cairn: [1.28, 1.6, 1.28],
	};
	function furnish(id, x, z, a = 0) {
		const o = prop(id, x, z, a),
			[w, h, d] = sizes[id];
		box(o, [0, h / 2, 0], [w / 2, h / 2, d / 2], id === "barrel");
	}
	for (const [name, x, z, w, d, deg, id] of camp) {
		if (!id) continue;
		const o = prop(id, x, z, (deg * pi) / 180);
		o.plot = name;
		if (id === "leanTo") {
			for (const s of [-1, 1]) box(o, [s * 2.15, 1.12, 0], [0.14, 1.12, 1.75]);
			box(o, [0, 1.12, -1.64], [2.22, 1.12, 0.12]);
			box(o, [0, 0.31, 0], [2.09, 0.31, 1.58]);
		} else {
			const h = { lodge: 4.3, gear: 3, smokehouse: 3, perch: 4.2, butts: 2.6 }[
				id
			];
			box(
				o,
				[0, h / 2, 0],
				[w / 2 - (id === "butts" ? 0 : 0.17), h / 2, d / 2 - 0.13],
			);
		}
	}
	for (const args of [
		["bowStand", -60.12, 159.8, pi / 2],
		["bowStand", -39.3, 161.9, 0],
		["barrel", -66.59, 161.72],
		["crate", -65.74, 161.8],
		["lantern", -62, 161.74],
		...triangle.map(([x, z], i) => ["lantern", x, z, i === 2 ? pi : 0]),
		["barrel", -65.65, 172.6],
		["barrel", -65.66, 173.48],
		["crate", -64.7, 174.56],
		["crate", -63.82, 174.56],
		["sacks", -62.5, 174.5],
		["sacks", -62.52, 173.54],
		["cordwood", -68.3, 166.8, pi / 2],
		["lantern", -60.9, 171.4],
		["sacks", -47.88, 168.18],
		["barrel", -44.1, 168.1],
		["crate", -43.41, 160.37],
		["sign", -50.36, 154.4],
		["lantern", -52, 170.82],
		["sign", -56.25, 177.1],
		["standard", 53.5, -160.6],
		["standard", 62.8, -161],
		["lantern", 54, -158.6],
		["crate", 63, -163],
		["barrel", 64, -163],
		["sign", 66, -158.4],
		["bowStand", 52.6, -162.7, 1.2],
		["cairn", 87, -178],
		["cairn", 99.6, -191],
		["cairn", 104, -204],
	])
		furnish(...args);
	for (const [x, z, u, v] of [
		[-72, 157, -72, 163],
		[-72, 168, -72, 175],
		[-72, 175, -67, 175],
		[-61, 176, -56, 176],
		[-51, 176, -44, 176],
		[-42.6, 165, -42.6, 174.5],
		[-37.4, 165, -37.4, 174.5],
		[-43, 157, -43, 159],
		[51, -165, 51, -160],
		[63, -166, 66, -164],
	]) {
		const n = Math.ceil(Math.hypot(u - x, v - z) / 3),
			dx = (u - x) / n,
			dz = (v - z) / n;
		for (let i = 0.5; i < n; i++) {
			const o = prop("fence", x + dx * i, z + dz * i, -Math.atan2(dz, dx));
			o.scale[0] = Math.hypot(dx, dz) / 3;
			o.y -= 0.075;
			box(o, [0, 0.54, 0], [1.5, 0.54, 0.08]);
		}
	}
	// The original Old Court manifest, including its authored stairs, scale and orientation.
	const [cx, cz] = court,
		floor = height(cx, cz) + 0.009;
	for (const v of ruin.instances) {
		const [x, y, z] = v.positionThree;
		const o = place(
			v.module,
			cx + x,
			floor + y,
			cz + z,
			(v.yawDegrees * pi) / 180,
			v.scaleThree,
			"ruin",
		);
		for (const b of ruin.modules[v.module].collision) {
			if (b.shape === "box") box(o, b.center, b.halfExtents);
			if (b.shape === "walkable_ramp_surface")
				solids.push({
					tag: "ramp",
					x: o.x,
					y: o.y,
					z: o.z,
					w: 2,
					h: 0.84,
					d: 3,
					round: false,
					vertices: b.vertices,
					triangles: b.triangles,
				});
		}
	}
	// Broken bands of exposed rock and thinning pine stands. Keep existing travel corridors open.
	const reserve = (x, z) =>
		inCamp(x, z) ||
		inCourt(x, z) ||
		atWatch(x, z) ||
		Math.hypot(x - guardian[0], z - guardian[1]) < 43;
	function tree(x, z, id, s) {
		if (
			road(x, z) < 2.35 ||
			reserve(x, z) ||
			solids.some(
				(b) => Math.hypot(b.x - x, b.z - z) < 2.1 + Math.max(b.w, b.d) / 2,
			)
		)
			return;
		const o = place(
				id,
				x,
				height(x, z) - 0.095,
				z,
				rng() * 6,
				[s, s, s],
				"tree",
			),
			c = plants[id][0];
		box(o, c.center, [c.radius, c.halfHeight, c.radius], true);
		for (let i = 0; i < 6; i++) {
			const u = x + rng() * 5 - 2.5,
				v = z + rng() * 5 - 2.5;
			if (road(u, v) > 1 && !reserve(u, v))
				prop(
					i < 2 ? "forest_bush" : "fern",
					u,
					v,
					rng() * 6,
					0.65 + rng() * 0.46,
				);
		}
	}
	for (let i = 0; i < 52; i++) {
		const a = i * 2.4,
			x = -55 + Math.sin(a) * (20 + rng() * 7),
			z = 162 + Math.cos(a) * (15 + rng() * 7);
		if (z > 150) tree(x, z, i % 3 ? "pine" : "mature_oak", 0.76 + rng() * 0.54);
	}
	for (const [u, v, r] of [
		...ridges,
		[82, -186, 9],
		[117, -191, 10],
		[52, -171, 8],
		[68, -167, 7],
		[123, -213, 6],
	]) {
		for (let j = 0; j < 16; j++) {
			const a = j * 2.4,
				x = u + Math.sin(a) * r * rng(),
				z = v + Math.cos(a) * r * rng();
			if (reserve(x, z) || road(x, z) < 4) continue;
			if (j > 6) {
				tree(x, z, "pine", 0.56 + rng() * 0.6);
				continue;
			}
			const s = 1.1 + rng() * 1.72;
			const o = prop("rock", x, z, rng() * 6, s);
			o.y -= s * 0.38;
			o.scale[1] *= 1 + rng() * 0.58;
			o.tint = j % 2 ? 0xd3d7d7 : 0xb2b6b7;
			box(o, [0, 0.36, 0], [0.81, 0.72, 0.81], true);
			prop("scree", x + 1, z + 0.7, rng() * 6);
		}
	}
	for (const [x, z] of [
		[-69, 161],
		[-68, 170],
		[-61.68, 167],
		[-47, 173],
		[-44.8, 157.95],
		[-38, 159],
		[52, -159],
		[64, -165],
		[104, -203],
		[117, -207],
		[103, -217],
	]) {
		prop("forest_bush", x, z, rng() * 6, 0.92);
		prop("fern", x + 0.55, z + 0.32, 2, 0.88);
	}
}
