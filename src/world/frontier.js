// World metres, frame 23:2. Facade yaw in degrees from +Z.
export const camp = [
	["Leader lodge", -64, 159, 7, 5, 0, "lodge"],
	["Shelter A", -65, 167, 5, 4, 180, "leanTo"],
	["Shelter B", -58, 173, 5, 4, 180, "leanTo"],
	["Shelter C", -50, 173, 5, 4, 180, "leanTo"],
	["Gear store", -46, 160, 4, 3, 0, "gear"],
	["Meat shelter", -46, 166, 5, 4, 0, "smokehouse"],
	["Campfire recovery zone", -58, 155, 5, 5],
	["Supply yard", -64, 173, 5, 5],
	["Archery lane", -40, 169, 5, 12],
	["Target backstop", -40, 175, 5, 1, 180, "butts"],
	["Watch post -70", -70, 158, 2, 2, 0, "perch"],
	["Watch post -42", -42, 156, 2, 2, 0, "perch"],
];
export const triangle = [
	[-58, 150.6],
	[-60.42, 157.7],
	[-54.7, 157.7],
];
export const guardian = [205, -220, 38];
export const court = [110, -211];
export const approach = [
	[89, -174],
	[92, -182],
	[96, -191],
	[102, -198],
	[110, -202],
	[110, -205],
];
export const walks = [
	[-53, 159, -58, 163, 1.8],
	[-58, 163, -69, 163, 1.9],
	[-61, 163, -61, 170, 1.7],
	[-64, 163, -64, 161, 1.5],
	[-61, 169, -64, 172, 1.6],
	[-61, 169, -53, 169, 1.8],
	[-58, 169, -58, 171, 1.45],
	[-54, 169, -46, 169, 1.7],
	[-53, 162, -41, 162.8, 1.55],
	[-69, 163, -73, 166, 1.6],
	[-53, 155, -46, 156, 1.6],
	[-46, 156, -42, 156, 1.25],
	[-58, 157, -58, 163, 1.35],
	...approach.slice(1).map(([x, z], i) => [...approach[i], x, z, 2.6]),
];
export const inCamp = (x, z) => x >= -74 && x <= -36 && z >= 149 && z <= 177;
export const inCourt = (x, z) =>
	Math.abs(x - 110) <= 11 && Math.abs(z + 211) <= 11;
export const atWatch = (x, z) =>
	Math.abs(x - 58) < 12 && Math.abs(z + 161) < 12;
export function clearGround(x, z) {
	return (
		(inCourt(x, z) && Math.abs(x - 110) < 6.5 && Math.abs(z + 211) < 6.5) ||
		(inCamp(x, z) &&
			camp.some(
				([, u, v, w, d]) => Math.abs(u - x) < w / 2 && Math.abs(v - z) < d / 2,
			))
	);
}
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
// Rounded shoulders, separated from the tower, old trails, reserve and ruin pad.
export const ridges = [
	[34, -217, 23, 6],
	[68, -203, 16, 4],
	[82, -236, 18, 5],
	[131, -192, 15, 4],
	[138, -222, 18, 6],
	[105, -247, 20, 5],
	[1, -163, 13, 3],
	[74, -140, 11, 2.5],
];
export function frontierGrade(x, z, h, fire, top, base, gapToRoad) {
	if (z > 148) {
		const t =
			smooth((z - 149) / 6) *
			smooth((183 - z) / 7) *
			smooth((x + 81) / 9) *
			smooth((-29 - x) / 8);
		const keep = Math.max(
			smooth((gapToRoad - 0.45) / 1.36),
			smooth((z - 154) / 3) * smooth((179 - z) / 3),
		);
		return h + t * keep * (fire - h);
	}
	for (const [u, v, r, rise] of ridges) {
		const a = 1 - ((x - u) ** 2 + (z - v) ** 2) / r ** 2;
		if (a > 0) h += rise * a * a;
	}
	// Follow the graded descent to the original level stone footprint.
	if (x < 80 || x > 120 || z > -174 || z < -211) return h;
	let gap = Infinity;
	for (let i = 1; i < approach.length; i++) {
		const [a, b] = approach[i - 1],
			[u, v] = approach[i],
			dx = u - a,
			dz = v - b;
		const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
		gap = Math.min(gap, Math.hypot(x - a - dx * t, z - b - dz * t));
	}
	const target = top + (base - top) * clamp((-z - 174) / 29);
	return h + (target - h) * smooth((10 - gap) / 7) * smooth(-z - 174);
}
