import { height, road, random } from "./land.ts";
import { river } from "./region.js";
import { district } from "./riverside.js";
import { sites } from "../lore/sites.ts";
import { wolfHomes, boarHomes, overlooks } from "./habitats.ts";
import plants from "./plants.json" with { type: "json" };

// Digitised edges from the master plan. Thin the canopy across the highland seam.
export const woods = {
	Hartwood: [
		[-275, -245],
		[-155, -235],
		[-45, -150],
		[-35, -65],
		[-95, 5],
		[-275, 35],
	],
	Redwood: [
		[100, -140],
		[275, -160],
		[275, 220],
		[190, 210],
		[105, 130],
		[80, 35],
	],
	Southern: [
		[-145, 150],
		[-85, 145],
		[-20, 160],
		[65, 190],
		[85, 275],
		[-145, 275],
	],
};
export function woodland(x, z) {
	for (const [name, ring] of Object.entries(woods)) {
		let inside = false;
		for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
			const [a, b] = ring[i],
				[u, v] = ring[j];
			if (b > z !== v > z && x < a + ((u - a) * (z - b)) / (v - b))
				inside = !inside;
		}
		if (inside) return name;
	}
}
const glades = [
	...wolfHomes.map(({ x, z }) => [x, z, 6.5]),
	...boarHomes.map(({ x, z }) => [x, z, 10.5]),
	...Object.values(overlooks).map(([x, z]) => [x, z, 3]),
	[-225, -95, 7],
	[-85, 215, 7],
];
const clearing = (x, z, r) =>
	glades.some(([u, v, g]) => (x - u) ** 2 + (z - v) ** 2 < (g + r) ** 2);
const edge = (x, z, r) =>
	Math.max(Math.abs(x), Math.abs(z)) > 272 - r ||
	z < -160 ||
	Math.abs(x - river(z)) < 9 + r ||
	height(x, z) < -0.15 ||
	road(x, z) < 2.65 + r ||
	district(x, z) ||
	(x > -100 && x < -30 && z > 65 && z < 183) ||
	(x > -201 && x < -126 && z > 29 && z < 98) ||
	sites.some(
		(s) => (x - s.x) ** 2 + (z - s.z) ** 2 < (s.radius + r + 1.5) ** 2,
	);

export function buildWoodland(items, solids, place, box) {
	const rng = random(2426),
		angle = () => rng() * Math.PI * 2;
	const bins = new Map(),
		key = (x, z) => Math.floor(x / 10) + 64 * Math.floor(z / 10);
	function index(o) {
		const k = key(o.x, o.z);
		if (!bins.has(k)) bins.set(k, []);
		bins.get(k).push(o);
	}
	function occupied(x, z, r, skip, spacing = 0, rocksOnly = false) {
		const k = key(x, z);
		for (let i = -1; i <= 1; i++)
			for (let j = -1; j <= 1; j++) {
				const cell = bins.get(k + i + j * 64);
				if (!cell) continue;
				for (const s of cell) {
					if (s === skip || (rocksOnly && s.tag !== "rock")) continue;
					const dist =
						s.tag === "rock"
							? (s.w * 1.2) / 1.59
							: s.round
								? s.w / 2
								: Math.hypot(s.w, s.d) / 2;
					if (
						(x - s.x) ** 2 + (z - s.z) ** 2 <
						Math.max(r + dist + 0.38, plants[s.tag]?.length ? spacing : 0) ** 2
					)
						return true;
				}
			}
		return false;
	}
	const byPoint = new Map();
	for (const s of solids)
		if (s.tag !== "boundary") {
			index(s);
			if (s.tag === "rock" || plants[s.tag]?.length)
				byPoint.set(`${s.x},${s.z}`, s);
		}
	// Keep accepted draws intact. Move a conflicting mesh and its proxy together.
	for (const o of items) {
		if (o.kind !== "tree" && o.id !== "rock") continue;
		const r = o.scale[0] * (o.id === "rock" ? 1.2 : plants[o.id][0].radius);
		const s = byPoint.get(`${o.x},${o.z}`);
		if (!s) continue;
		const hit = clearing(o.x, o.z, r);
		if (
			!hit &&
			!(o.kind === "tree" && o.z >= 0 && occupied(o.x, o.z, r, s, 0, true))
		)
			continue;
		for (let i = 1; i <= 550; i++) {
			const a = i * 2.399963,
				d = 1.18 * Math.sqrt(i),
				x = o.x + d * Math.cos(a),
				z = o.z + d * Math.sin(a);
			if (edge(x, z, r) || clearing(x, z, r) || occupied(x, z, r, s, 3.3))
				continue;
			const prev = bins.get(key(o.x, o.z));
			prev.splice(prev.indexOf(s), 1);
			const dy = height(x, z) - height(o.x, o.z);
			o.from = [o.x, o.z];
			o.x = s.x = x;
			o.z = s.z = z;
			o.y += dy;
			s.y += dy;
			index(s);
			break;
		}
	}
	function scatter(x, z, id, s, yaw, kind, drop) {
		const o = place(id, x, height(x, z) - drop, z, yaw, [s, s, s], kind);
		o.wood = woodland(x, z);
		return o;
	}
	// Keep existing tall shrubs out of combat and sight lines.
	for (const o of items) {
		if (o.id !== "forest_bush" || !clearing(o.x, o.z, -1)) continue;
		for (let i = 1; i <= 320; i++) {
			const a = i * 2.399963,
				x = o.x + Math.sqrt(i) * Math.cos(a),
				z = o.z + Math.sqrt(i) * Math.sin(a);
			if (edge(x, z, 0.5) || clearing(x, z, 0.5) || occupied(x, z, 0.6))
				continue;
			o.from = [o.x, o.z];
			o.x = x;
			o.z = z;
			o.y = height(x, z) - 0.035;
			break;
		}
	}
	// Scatter in mixed-age stands and vary spacing within each stand. Understorey
	// shares the original mesh bank, rank thinning and short visibility radius.
	for (let i = 0; i < 4600; i++) {
		const cx = rng() * 540 - 270,
			cz = rng() * 423 - 153;
		const region = woodland(cx, cz);
		if (!region || (region === "Southern" && rng() > 0.46)) continue;
		const conifer =
			region === "Southern" ? 0.19 : region === "Hartwood" ? 0.69 : 0.44;
		const spread = 6 + rng() * 13,
			count = 3 + rng() * 6;
		for (let j = 0; j < count; j++) {
			const a = angle(),
				d = spread * Math.sqrt(rng()),
				x = cx + d * Math.cos(a),
				z = cz + d * Math.sin(a);
			if (woodland(x, z) !== region || (z < -125 && rng() > (z + 160) / 35))
				continue;
			const s = 0.76 + rng() * 0.61,
				id =
					rng() < 0.21 ? "young_tree" : rng() < conifer ? "pine" : "mature_oak";
			const c = plants[id][0],
				r = c.radius * s;
			if (
				edge(x, z, r) ||
				clearing(x, z, r) ||
				occupied(x, z, r, null, 3.35 + rng() * 2.6)
			)
				continue;
			const o = scatter(x, z, id, s, angle(), "tree", 0.1);
			box(o, c.center, [c.radius, c.halfHeight, c.radius], true);
			index(solids.at(-1));
			for (let n = 0; n < 4; n++) {
				const t = angle(),
					m = 1.1 + rng() * 3.4,
					u = x + m * Math.cos(t),
					v = z + m * Math.sin(t);
				if (edge(u, v, -0.45) || clearing(u, v, -1.7) || occupied(u, v, 0.18))
					continue;
				scatter(
					u,
					v,
					["forest_bush", "fern", "fern", "grass_cluster"][n],
					0.68 + rng() * 0.7,
					angle(),
					"ground",
					0.04,
				);
			}
		}
	}
	// Deadfall uses the library log, scaled down for exposed limbs. Place along
	// contours and rotate the collision footprint by the same heading as the mesh.
	for (let i = 0; i < 1450; i++) {
		const x = rng() * 536 - 268,
			z = rng() * 400 - 135;
		if (
			!woodland(x, z) ||
			edge(x, z, 2.4) ||
			clearing(x, z, 4) ||
			occupied(x, z, 2.4)
		)
			continue;
		const yaw = angle(),
			s = 0.38 + rng() * 0.62,
			u = 2 * s * Math.cos(yaw),
			v = -2 * s * Math.sin(yaw);
		if (
			Math.max(
				...[-1, 1].map((k) =>
					Math.abs(height(x + u * k, z + v * k) - height(x, z)),
				),
			) >
			0.16 * s
		)
			continue;
		const o = scatter(x, z, "fallen_log", s, yaw, "log", 0.07 * s);
		box(o, plants.fallen_log[0].center, [2.25, 0.42, 0.42]);
		index(solids.at(-1));
	}
}
