// Local coordinates in metres. Building fronts face +Z before yaw.
import estate from "./publicLots.json" with { type: "json" };
export const homes = [
	[-12, -5, 90],
	[12, -5, -90],
	[-12, 8, 90],
	[12, 8, -90],
	[-12, 19, 90],
	[12, 19, -90],
	[-33, -4, -90],
	[-33, 10, 90],
	[-33, 23, -90],
	[33, -3, 90],
	[33, 11, -90],
	[33, 25, 90],
	[-32, 61, 180],
	[-18, 69, 180],
];
export const outbuildings = [
	[-14, -29, 0],
	[14, -29, 0],
];
export const stalls = [
	[-9, 27],
	[9, 27],
	[-9, 34],
	[9, 34],
];
export const complexes = estate;
// Each large module has a continuous foundation. Feather the village skirts
// into the accepted grid without changing the remote scatter height field.
const levels = [
	[-36, 2.42],
	[-17, 2.42],
	[-9, 1.68],
	[1, 1.68],
	[4, 1],
	[12, 1],
	[15, 2.26],
	[23, 2.26],
	[25, 3.18],
	[37, 3.18],
	[47, 3.18],
	[52, 3.82],
	[74, 3.82],
	[78, 3.82],
];
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function districtHeight(x, z, base) {
	if (x < -59 || x > 53 || z < -47 || z > 87) return base;
	const north = smooth((z + 26) / 9),
		west = smooth((z - 50) / 7);
	const edge = Math.min(
		(x + 33 + 26 * north) / 12,
		(35 + 18 * north - x) / 12,
		(z + 47) / 11,
		(87 - z) / 13,
	);
	if (edge <= 0) return base;
	let y = levels[0][1];
	for (let i = 1; i < levels.length; i++) {
		const [b, h] = levels[i],
			[a, l] = levels[i - 1];
		if (z >= a) y = l + (h - l) * smooth((z - a) / (b - a));
	}
	if (z >= 11 && z <= 19)
		y += (1 + 1.26 * smooth((z - 15) / 4) - y) * smooth((Math.abs(x) - 20) / 8);
	if (z >= 19 && z <= 32)
		y +=
			(2.26 + 0.92 * smooth((z - 29) / 3) - y) *
			smooth((Math.abs(x) - 17) / 10);
	if (x < -37 && z >= 13 && z <= 37)
		y += (1 + 2.18 * smooth((z - 14) / 23) - y) * smooth((-37 - x) / 5);
	// Southern homes sit on the lower western bank, away from the stable shelf.
	y += (1.36 - y) * smooth((-3 - x) / 10) * west;
	if (z >= 16 && z <= 28)
		y +=
			(2.26 + 0.92 * smooth((z - 17) / 10) - y) * smooth((7 - Math.abs(x)) / 4);
	if (x < -26 && z > 37)
		y +=
			(base - y) *
			smooth((-x - 27) / 8) *
			smooth((z - 37) / 8) *
			smooth((57 - z) / 6 + smooth((-x - 36) / 6));
	return base + (y - base) * smooth(edge);
}
// Residential paths take a lighter mowing pattern than the main approach.
export function sideLane(x, z) {
	const u = Math.abs(x);
	if (u < 3.65 || u > 46) return false;
	if (z > -10 && z < 41)
		return !(u < 11 && z > 23 && z < 38) && !(x < -9 && x > -28 && z >= 32);
	return x < -10 && z > 54 && z < 66;
}
export const paths = [
	[-16, -22.7, 16, -22.7, 2.5],
	[0, -23, 0, -14, 3.6],
	[-14, -23, -14, -25, 2],
	[14, -23, 14, -25, 2],
	[-19, -13, -19, 30, 2.6],
	[21, -12, 21, 44, 2.6],
	[-44, 1, 43, 1, 1.85],
	[-44, 14, 43, 14, 1.8],
	[-38, 29, -29, 29, 2.3],
	[-29, 29, -4, 30, 2.3],
	[0, 31, 42, 31, 2],
	[-30, 29, -30, 51, 2.3],
	[-17, 30, -17, 46, 1.75],
	[-13, 43, -13, 49, 2.6],
	[-21, 39, -21, 50, 2.2],
	[10, 57, 14, 61.4, 3],
	[14, 61.4, 34, 61.4, 2.7],
	[26.88, 59, 26.88, 65, 2.8],
	[10, 76, 34, 76, 3.2],
	[22, 72, 22, 76, 3.3],
	[34, 68, 34, 76, 2.2],
	[-31, 50, -31, 57, 2],
	[-31, 55, -18, 55, 2],
	[-18, 55, -18, 65, 2],
];
for (const [x, z, deg] of homes.slice(0, 12)) {
	const s = Math.sign(deg);
	paths.push([
		x + s * 4,
		z + s * 0.72,
		Math.abs(x) === 12
			? 0
			: s === Math.sign(x)
				? s * (x > 0 ? 43 : 44)
				: x > 0
					? 21
					: -19,
		z + s * 0.72,
		1.55,
	]);
}
