import { height, road, random } from "./land.ts";
import { river } from "./region.js";
import { buildings, booths, fields, edges, occupied } from "./riverside.js";
import house from "./house.json" with { type: "json" };
import plants from "./plants.json" with { type: "json" };

export function buildRiverside(place, box) {
	const rng = random(2424),
		pi = Math.PI;
	const prop = (id, x, z, a = 0, s = 1, kind = "prop") =>
		place(id, x, height(x, z), z, a, [s, s, s], kind);
	const sizes = {
		barrel: [0.65, 0.92, 0.65],
		crate: [0.77, 0.63, 0.69],
		sacks: [0.83, 0.72, 0.83],
		bale: [1.24, 0.66, 0.74],
		tools: [1.74, 1.6, 0.5],
		sign: [0.23, 2, 0.23],
		cart: [1.97, 1.27, 4.12],
		cordwood: [2.5, 1, 1],
		notices: [1.8, 2, 0.3],
	};
	function cargo(id, x, z, a = 0, stack = 1) {
		const [w, h, d] = sizes[id],
			o = prop(id, x, z, a);
		for (let i = 1; i < stack; i++) prop(id, x, z, a + 0.035 * i).y += h * i;
		box(
			o,
			[0, (h * stack) / 2, id === "cart" ? 0.96 : 0],
			[w / 2, (h * stack) / 2, d / 2],
			id === "barrel",
		);
	}
	const kit = {
		"Trade hall": "guildhall",
		Warehouse: "warehouse",
		Barn: "barn",
		"Tool shed": "shed",
	};
	for (const [i, [name, x, z, w, d, deg]] of buildings.entries()) {
		const a = (deg * pi) / 180;
		if (kit[name]) {
			const o = prop(kit[name], x, z, a, 1, "hall");
			o.plot = name;
			const [u, v] = deg === -90 ? [d, w] : [w, d],
				h = { guildhall: 5.4, warehouse: 4.2, barn: 4.5, shed: 2.75 }[o.id];
			box(o, [0, h / 2, 0], [u / 2 - 0.29, h / 2, v / 2 - 0.32]);
			box(o, [0, h + 0.5, 0], [u * 0.41, 0.64, v / 2]);
			continue;
		}
		const sx = (deg === -90 ? d : w) * 0.146,
			sz = (deg === -90 ? w : d) * 0.116;
		const o = place("house", x, height(x, z) - 0.02, z, a, [
			sx,
			1 + (i % 3) * 0.046,
			sz,
		]);
		o.tint = [0xe5dfc5, 0xe6d0b2, 0xd1dfda, 0xeec5a1][i % 4];
		o.plot = name;
		for (const b of house.fixedCollisionBoxes) box(o, b.centre, b.halfExtents);
		box(o, [0, 5.22, 0], [2.35, 0.64, 3.65]);
		const front = (u, v) => [
			x + u * Math.cos(a) + v * sz * Math.sin(a),
			z - u * Math.sin(a) + v * sz * Math.cos(a),
		];
		prop("flowerbox", ...front(1.06, 4.16), a, 0.91);
		cargo(i % 2 ? "crate" : "barrel", ...front(2.37, 4.4), a);
		prop("forest_bush", ...front(-2.64, 3.91), a, 0.75);
	}
	for (const [i, [x, z]] of booths.entries()) {
		// Leave room for the High Water tablet on the western edge of booth 1.
		const o = prop(
			"stall",
			x + (i === 0 ? 0.38 : 0),
			z,
			i < 2 ? 0 : pi,
			i === 0 ? 0.9 : 1,
		);
		o.tint = [0xfff1de, 0xaccdde, 0xc3daab, 0xffd699][i];
		box(o, [0, 1, 0], [1.57, 1, 0.86]);
	}
	for (const args of [
		["sign", -141, 59, 0.18],
		["notices", -143.25, 46, -0.23],
		["barrel", -148.8, 45.5],
		["barrel", -149.3, 46.15],
		["sacks", -147.7, 59],
		["crate", -153, 58, 0.07, 2],
		["barrel", -160, 69],
		["sacks", -159.1, 69],
		["crate", -152.6, 70, 0.14],
		["cart", -175, 70, pi / 2],
		["barrel", -176.5, 70],
		["cart", -134, 74, pi],
		["crate", -138.6, 71, 0.05, 2],
		["crate", -137.7, 71],
		["barrel", -138, 72],
		["sacks", -142, 79],
		["sacks", -143, 79],
		["crate", -134, 79, 0, 2],
		["crate", -135, 79],
		["barrel", -148, 79],
		["barrel", -149, 79],
		["cordwood", -181, 82],
		["sign", -61, 75, -1],
		["bale", -58, 89, 0.06, 2],
		["bale", -59.36, 89],
		["bale", -58.4, 89.84],
		["tools", -58, 96, -pi / 2],
		["barrel", -58, 97.45],
		["bale", -49, 99, 0, 2],
		["bale", -50.3, 99],
		["cart", -37, 114, pi],
		["cart", -40, 109, pi],
		["tools", -56, 119, -pi / 2],
		["sacks", -56, 123],
		["crate", -57, 123],
		["cordwood", -39, 128],
		["crate", -37, 124, 0, 2],
		["crate", -38, 124],
		["barrel", -37, 125],
		["sacks", -41, 124],
		["sacks", -41, 125],
	])
		cargo(...args);
	function fence(x, z, u, v) {
		const count = Math.ceil(Math.hypot(x - u, z - v) / 3.2),
			dx = (u - x) / count,
			dz = (v - z) / count;
		for (let i = 0; i < count; i++) {
			const a = x + dx * (i + 0.5),
				b = z + dz * (i + 0.5);
			const o = place(
				"fence",
				a,
				height(a, b) - 0.07,
				b,
				-Math.atan2(dz, dx),
				[Math.hypot(dx, dz) / 3, 1, 1],
				"prop",
			);
			box(o, [0, 0.55, 0], [1.5, 0.55, 0.08]);
		}
	}
	for (const args of [
		[-189, 48, -189, 55],
		[-189, 73, -189, 81],
		[-187, 71, -181, 71],
		[-160, 41, -153, 41],
		[-139, 80, -132, 80],
		[-132, 80, -132, 70],
		[-35, 105, -35, 117],
		[-35, 122, -35, 129],
		[-67.7, 76, -67.7, 88],
		[-67.7, 92, -67.7, 106],
		[-67.7, 108, -67.7, 118],
		[-67.7, 122, -67.7, 143],
		[-61.75, 129.85, -61.75, 134],
		[-61.75, 138, -61.75, 144],
		[-38.8, 130, -38.8, 144],
		[-61.75, 129.85, -39, 129.85],
		[-58, 144.2, -39, 144.2],
		[-92, 143.25, -68, 143.25],
		[-91, 75.75, -68, 75.75],
		[-80.6, 106.22, -68, 106.22],
	])
		fence(...args);

	for (const [i, [, start, end]] of fields.entries()) {
		const step = i === 1 ? 0.78 : 0.86;
		for (let z = start + 0.5; z < end - 0.32; z += step) {
			const [l, r] = edges(i, z);
			for (let x = r - 0.5; x > l + 0.33; x -= 0.91)
				prop(
					i === 1 ? "greens" : "wheat",
					x + rng() * 0.1 - 0.05,
					z + rng() * 0.16 - 0.08,
					rng() * 6,
					0.86 + rng() * 0.29,
					"crop",
				);
		}
	}
	for (const [i, [x, z]] of [
		[-190, 52],
		[-187, 39],
		[-174, 39],
		[-160.6, 50],
		[-137, 50],
		[-134, 56],
		[-189, 69],
		[-177, 82],
		[-158, 84],
		[-131, 84],
		[-60, 84],
		[-41, 85],
		[-41, 96],
		[-60, 112],
		[-34, 120],
		[-33, 138],
		[-80, 73],
		[-96, 142],
		[-140, 91],
		[-130, 70],
	].entries()) {
		const id = i % 3 ? "young_tree" : "mature_oak",
			s = 0.79 + rng() * 0.2;
		if (road(x, z) < 2.1) continue;
		const o = prop(id, x, z, rng() * 6, s, "tree"),
			c = plants[id][0];
		o.y -= 0.045;
		box(o, c.center, [c.radius, c.halfHeight, c.radius], true);
		for (let j = 0; j < 10; j++) {
			const u = x + rng() * 5 - 2.5,
				v = z + rng() * 5 - 2.5;
			if (road(u, v) > 1 && !occupied(u, v))
				prop(
					j < 2 ? "forest_bush" : "fern",
					u,
					v,
					rng() * 6,
					0.6 + rng() * 0.5,
					"ground",
				);
		}
	}
	for (const side of [-1, 1])
		for (let z = 40; z < 145; z += 0.34) {
			if ((side === -1 && z > 93) || Math.abs(z - 63.15) < 5 || rng() < 0.31)
				continue;
			const x = river(z) + side * (5.3 + rng() * 5);
			if (height(x, z) > -1.18 && road(x, z) > 1.4 && !occupied(x, z))
				prop("reed", x, z, rng() * 6, 0.76 + rng() * 0.54, "crop");
		}
}
