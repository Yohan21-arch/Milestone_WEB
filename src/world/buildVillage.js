import { homes, stalls, outbuildings, complexes } from "./district.js";
import { height, road } from "./land.ts";
import plants from "./plants.json" with { type: "json" };
import house from "./house.json" with { type: "json" };

export function buildVillage(place, box, solids) {
	const prop = (id, x, z, a = 0, s = 1) =>
		place(id, x, height(x, z), z, a, [s, s, s], "prop");
	function solid(id, x, z, w, h, d, a = 0, s = 1) {
		const o = prop(id, x, z, a, s);
		box(o, [0, h / 2, 0], [w / 2, h / 2, d / 2], id === "barrel");
		return o;
	}
	for (const [id, { x, z, boxes }] of Object.entries(complexes)) {
		const o = place(id, x, height(x, z), z, 0, [1, 1, 1], "estate");
		for (const [name, u, y, v, w, h, d] of boxes) {
			box(o, [u, y, v], [w / 2, h / 2, d / 2]);
			solids.at(-1).part = name;
		}
	}
	const y = height(0, -29);
	// Two upward-facing faces over the six treads, flush with the closed landing.
	solids.push({
		x: 0,
		y: y + 0.032,
		z: -23.778,
		tag: "ramp",
		round: false,
		w: 2.814,
		h: 0.867,
		d: 1.506,
		vertices: [
			[-1.407, 0, 0.753],
			[1.407, 0, 0.753],
			[-1.407, 0.867, -0.753],
			[1.407, 0.867, -0.753],
		],
		triangles: [
			[0, 1, 2],
			[1, 3, 2],
		],
	});
	const paints = [0xffead3, 0xf2dfb6, 0xdce4dd, 0xf3cbb3, 0xfff6e4, 0xe2d5bd];
	for (const [i, [x, z, deg]] of [...homes, ...outbuildings].entries()) {
		const a = (deg * Math.PI) / 180,
			annex = i >= 14;
		const o = place("house", x, height(x, z) - 0.018, z, a, [
			annex ? 1 : deg === 180 ? 1.29 : 1.04,
			1 + (i % 4) * 0.035,
			annex || deg === 180 ? 0.91 : 1.02,
		]);
		o.tint = paints[(i * 5 + Math.floor(i / 4)) % 6];
		o.plot = annex
			? ["lodge", "store"][i - 14]
			: "H" + String(i + 1).padStart(2, "0");
		for (const b of house.fixedCollisionBoxes) box(o, b.centre, b.halfExtents);
		box(o, [0, 5.22, 0], [2.35, 0.64, 3.65]);
		const u = x + 4.6 * Math.sin(a) + 1.83 * Math.cos(a),
			v = z + 4.6 * Math.cos(a) - 1.83 * Math.sin(a);
		if (i % 3 === 1) solid("crate", u, v, 0.77, 0.63, 0.69, a);
		else solid("barrel", u, v, 0.65, 0.9, 0.65, a, 0.9);
		const tx = x - 4.7 * Math.sin(a),
			tz = z - 4.7 * Math.cos(a);
		if (!annex && i !== 5) {
			if (i % 3 !== 0)
				prop(
					"flowerbox",
					x + 4.15 * Math.sin(a) + 0.81 * Math.cos(a),
					z + 4.15 * Math.cos(a) - 0.81 * Math.sin(a),
					a,
					0.93,
				);
			prop(
				"forest_bush",
				x + 3.66 * Math.sin(a) - 2.52 * Math.cos(a),
				z + 3.66 * Math.cos(a) + 2.52 * Math.sin(a),
				a,
				0.71,
			).rank = 0;
			prop("forest_bush", tx, tz, a, 0.89).rank = 0;
			prop("fern", tx + 0.42, tz - 0.52, a, 0.94).rank = 0;
		}
	}
	for (const [i, [x, z]] of stalls.entries()) {
		const side = Math.sign(x);
		const o = solid("stall", x, z, 3.12, 2.1, 1.7, (-side * Math.PI) / 2);
		o.tint = [0xffffff, 0xceecff, 0xffda96, 0xcfebce][i];
		solid(
			i % 2 ? "sacks" : "crate",
			x + side * 1.68,
			z - 0.72,
			0.85,
			0.73,
			0.79,
		);
		solid("barrel", x + side * 1.62, z + 0.62, 0.65, 0.9, 0.65, 0, 0.87);
	}
	solid("well", -5.2, 29.8, 2.2, 2.5, 2.2);
	solid("notices", 4, 40, 1.87, 2.18, 0.25, -0.35);
	for (const s of [-1, 1]) {
		solid("standard", 3.85 * s, 67, 0.39, 4, 0.39, 0);
		solid("standard", 7.8 * s, -19, 0.39, 4, 0.39, 0, 0.83);
		solid("fence", s * 5.62, 67, 3, 1.12, 0.15);
		for (const [x, z] of [
			[18, -21],
			[10, -18],
			[25, -4],
			[27, 5],
			[27, 21],
			[39, 17],
			[28, 38],
			[12, 79],
		]) {
			const u = x * s;
			if ((s < 0 && z === 38) || (s > 0 && z === 79)) continue;
			const o = place(
				"young_tree",
				u,
				height(u, z) - 0.04,
				z,
				x,
				[0.93, 0.93, 0.93],
				"tree",
			);
			box(o, [0, 2, 0], [0.23, 2, 0.23], true);
		}
		for (const z of [-7, 6, 19]) {
			solid("fence", s * 23, z, 3, 1.12, 0.15, Math.PI / 2);
			prop("forest_bush", s * 24, z + 0.8, s, 1.1).rank = 0;
		}
	}
	// Place broader crowns in open yards. Keep doorways and the central vista clear.
	const gardens = [
		[-5.6, -8.2, 0.67],
		[5.8, -1.7, 1.12],
		[-5.9, 10.9, 1.18],
		[5.9, 4.3, 0.62],
		[-5.6, 16.9, 0.68],
		[5.65, 21.7, 1.26],
		[-15.3, 25.6, 0.77],
		[15.2, 27.1, 0.72],
		[-39.7, -7.4, 1.1],
		[-39.6, 6.3, 0.78],
		[-39.5, 20, 1.25],
		[39.5, -6.8, 0.72],
		[26.4, 8.4, 1.12],
		[39.1, 28.5, 1.2],
		[-24.6, 60, 0.86],
		[-12, 65.8, 0.78],
		[-36.8, 67.3, 1.2],
		[-6.4, 54, 0.72],
		[6.25, 63.5, 0.68],
		[38.7, 59, 1.22],
		[-14, 36, 1.08],
		[14.5, 36.5, 0.8],
	];
	for (const [x, z, s] of gardens) {
		const id = s < 1 ? "mature_oak" : "young_tree";
		const { center, radius, halfHeight } = plants[id][0];
		const tree = place(
			id,
			x,
			height(x, z) - 0.055,
			z,
			x + z,
			[s, s, s],
			"tree",
		);
		box(tree, center, [radius, halfHeight, radius], true);
		for (let i = 0; i < 6; i++) {
			const angle = x + i * 2.4,
				offset = 0.56 + 0.19 * i;
			const u = x + Math.cos(angle) * offset,
				v = z + Math.sin(angle) * offset;
			if (road(u, v) < 0.68) continue;
			const size = 0.78 + 0.22 * Math.sin(z + i);
			const herb = i === 0 ? "forest_bush" : i === 1 ? "fern" : "grass_cluster";
			place(
				herb,
				u,
				height(u, v) - 0.044,
				v,
				angle,
				[size, size, size],
				"ground",
			).rank = i * 0.06;
		}
	}
	solid("cordwood", 16, -24.3, 1.42, 0.89, 0.8);
	solid("crate", 12.4, -24.6, 0.8, 0.65, 0.68);
}
