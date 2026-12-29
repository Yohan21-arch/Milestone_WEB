import { half, side } from "./bounds.ts";
import { river } from "./region.js";

// Measured footprints from 34:2. These are grading masks only, never scene placements.
// Full dimensions in metres. Keep the reserve natural outside the original ruin pad.
const parcels = [
	[0, -29, 20, 12], // Warden manor
	[-14, -29, 6, 7], // Guard lodge
	[14, -29, 6, 7], // Storehouse
	[-12, -5, 8, 7], // H01
	[12, -5, 8, 7], // H02
	[-12, 8, 8, 7], // H03
	[12, 8, 8, 7], // H04
	[-12, 19, 8, 7], // H05
	[12, 19, 8, 7], // H06
	[-33, -4, 8, 7], // H07
	[-33, 10, 8, 7], // H08
	[-33, 23, 8, 7], // H09
	[33, -3, 8, 7], // H10
	[33, 11, 8, 7], // H11
	[33, 25, 8, 7], // H12
	[-32, 61, 8, 7], // H13
	[-18, 69, 8, 7], // H14
	[-22, 36, 10, 8], // Blacksmith
	[-13, 41, 6, 6], // Workshop
	[24, 56, 18, 8], // Stable
	[34, 66, 6, 6], // Hay shed
	[0, -19, 18, 5], // Warden courtyard
	[22, 68, 16, 10], // Stable paddock
	[-23, 44, 10, 5], // Forge work yard
	[-182, 51, 9, 8], // R01
	[-172, 51, 8, 8], // R02
	[-153, 51, 9, 8], // R03
	[-182, 77, 9, 8], // R04
	[-172, 77, 8, 8], // R05
	[-153, 77, 9, 8], // R06
	[-145, 42, 12, 9], // Trade hall
	[-145, 85, 12, 8], // Warehouse
	[-51, 80, 12, 9], // Farmhouse
	[-51, 93, 12, 10], // Barn
	[-51, 108, 10, 7], // Workers hut
	[-51, 121, 8, 6], // Tool shed
	[-136, 75, 8, 10], // Loading yard
	[-39, 111, 8, 12], // Cart parking
	[-64, 159, 7, 5], // Leader lodge
	[-65, 167, 5, 4], // Shelter A
	[-58, 173, 5, 4], // Shelter B
	[-50, 173, 5, 4], // Shelter C
	[-46, 160, 4, 3], // Gear store
	[-46, 166, 5, 4], // Meat shelter
	[-64, 173, 5, 5], // Supply yard
	[-40, 169, 5, 12], // Archery lane
	[58, -156, 12, 10], // Northwatch apron
];
const corridors = [
	[
		16,
		[
			[-165, 64],
			[-112, 64],
			[-76, 62],
			[-40, 49],
			[0, 46],
			[35, 46],
			[65, 43],
			[95, 25],
			[140, 15],
		],
	], // Trade
	[
		16,
		[
			[0, 46],
			[0, -10],
			[-24, -17],
			[-24, -42],
			[0, -55],
			[20, -65],
			[41, -108],
			[58, -156],
		],
	], // Spine
	[
		16,
		[
			[140, 15],
			[170, -50],
			[191, -131],
			[155, -160],
			[58, -156],
		],
	], // East loop
	[
		16,
		[
			[0, 46],
			[10, 53],
			[10, 62],
			[40, 100],
			[71, 149],
			[145, 157],
			[121, 172],
			[48, 221],
			[-5, 161],
			[-40, 155],
			[-56, 153],
			[-65, 145],
			[-65, 72],
			[-76, 62],
		],
	], // South loop
	[
		8,
		[
			[-165, 64],
			[-183, -117],
			[-193, -169],
			[-140, -163],
			[-97, -122],
			[-59, -94],
			[-40, -65],
			[-24, -42],
		],
	], // West loop
	[
		16,
		[
			[58, -156],
			[78, -178],
			[92, -181],
		],
	], // Ruins
] as const;

function smooth(v: number) {
	const t = Math.max(0, Math.min(1, v));
	return t * t * (3 - 2 * t);
}
const index = (x: number, z: number) => (z + half) * side + x + half;
// Flexible west edges retain approximately 1,452 m² with the fixed river and track.
export function cultivation(z: number): [number, number][] {
	const bands: [number, number][] = [];
	if ((z >= 76 && z <= 106) || (z >= 108 && z <= 143))
		bands.push([Math.max(-92, river(z) + 12.5), -68]);
	if (z >= 130 && z <= 144) bands.push([-62, -39]);
	return bands;
}

// Ease short waves in future corridors, without painting paths or setting final grades.
// Protect occupied foundations, interaction surfaces and the active water channel.
export function prepare(heights: Float32Array, occupied: number[][]) {
	const source = heights.slice(),
		influence = new Float32Array(source.length);
	function stamp(
		cx: number,
		cz: number,
		w: number,
		d: number,
		fade: number,
		strength: number,
	) {
		const r = w / 2 + fade,
			s = d / 2 + fade;
		for (let z = Math.ceil(cz - s); z <= cz + s; z++)
			for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
				const a = Math.hypot(
					Math.max(0, Math.abs(x - cx) - w / 2),
					Math.max(0, Math.abs(z - cz) - d / 2),
				);
				const i = index(x, z);
				influence[i] = Math.max(
					influence[i],
					strength * (1 - smooth(a / fade)),
				);
			}
	}
	for (const [x, z, w, d] of parcels) stamp(x, z, w, d, 8, 0.85);
	for (const [width, points] of corridors)
		for (let i = 1; i < points.length; i++) {
			const [x, z] = points[i - 1],
				dx = points[i][0] - x,
				dz = points[i][1] - z,
				n = Math.ceil(Math.hypot(dx, dz) / 2);
			for (let j = 0; j <= n; j++)
				stamp(x + (j * dx) / n, z + (j * dz) / n, 0, 0, width / 2 + 4, 0.58);
		}
	// Symmetric filter, using the same pre-grade samples for every destination.
	for (let z = -half + 6; z <= half - 6; z++)
		for (let x = -half + 6; x <= half - 6; x++) {
			const i = index(x, z),
				k = influence[i],
				bank = x - river(z);
			const farm = x >= -102 && x <= -30 && z >= 68 && z <= 152;
			const ruin = Math.max(Math.abs(x - 110), Math.abs(z + 211));
			if (!k && !farm && ruin >= 20) continue;
			let blend =
				farm && bank > 0
					? smooth((bank - 5.25) / 6.5)
					: smooth((Math.abs(bank) - 8) / 6);
			for (const [u, v, w, d] of occupied) {
				const gap = Math.max(Math.abs(x - u) - w, Math.abs(z - v) - d);
				if (gap < 6) blend = Math.min(blend, smooth(gap / 6));
			}
			if (!blend) continue;
			let y = source[i];
			if (k) {
				let sum = 0;
				for (let a = -6; a <= 6; a += 2)
					for (let b = -6; b <= 6; b += 2) sum += source[index(x + a, z + b)];
				y += k * (sum / 49 - y);
			}
			if (ruin < 20)
				y += (source[index(110, -211)] - y) * smooth((20 - ruin) / 12);
			if (farm) {
				// Low terraces follow the floodplain towards the existing camp on the rise.
				const west = Math.max(-92, river(z) + 12.5);
				const mask = Math.max(
					smooth((x - west + 14) / 13) *
						smooth((-60 - x) / 8) *
						smooth((z - 67) / 9) *
						smooth((152 - z) / 9),
					smooth((x + 70) / 8) *
						smooth((-31 - x) / 8) *
						smooth((z - 122) / 8) *
						smooth((152 - z) / 8),
				);
				const rise = smooth((z - 91) / 44);
				const floodplain =
					1.5 + 1.6 * rise + (0.035 + 0.075 * rise) * (x - west);
				const terrace =
					floodplain + (1.65 + 4.95 * rise - floodplain) * smooth((x + 68) / 6);
				// Spread the rise over the dry bank rather than stacking two steep skirts.
				y += (terrace - y) * mask;
			}
			heights[i] = source[i] + blend * (y - source[i]);
		}
}
