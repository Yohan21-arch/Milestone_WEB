import { river } from "./region.js";
import { cultivation } from "./foundation.ts";

// Frame 19:2. Plot centres, width, depth and direction of the public facade.
export const buildings = [
	["R01", -182, 51, 9, 8, 0],
	["R02", -172, 51, 8, 8, 0],
	["R03", -154.25, 49, 9, 8, 0],
	["R04", -182, 77, 9, 8, 180],
	["R05", -172, 77, 8, 8, 180],
	["R06", -153, 77, 9, 8, 180],
	["Trade hall", -146.25, 40, 12, 9, 0],
	["Warehouse", -145, 85, 12, 8, 180],
	["Farmhouse", -51, 80, 12, 9, -90],
	["Barn", -51, 93, 12, 10, -90],
	["Workers hut", -51, 108, 10, 7, -90],
	["Tool shed", -51, 121, 8, 6, -90],
];
export const yards = [
	["Loading yard", -136, 75, 8, 10],
	["Cart parking", -39, 111, 8, 12],
	["Compost and storage", -39, 126, 7, 7],
];
export const booths = [
	[-157, 59],
	[-150, 59],
	[-157, 69],
	[-150, 69],
];
export const fields = [
	["Wheat north", 76, 106],
	["Vegetables", 108, 143],
	["Wheat south", 130, 144],
];
export function edges(i, z) {
	return cultivation(z).at(i === 2 ? -1 : 0);
}
export const paths = [
	[-165, 64, -183, 68, 2.5],
	[-164, 56, -143, 56, 2.1],
	[-146.25, 44, -145, 64, 2.7],
	[-145, 64, -145, 81, 3],
	[-136, 64, -136, 74, 3.2],
	[-145, 76, -136, 76, 3],
	[-65, 79, -56, 79, 2.2],
	[-65, 93, -56, 93, 3.6],
	[-65, 107, -55, 107, 2],
	[-65, 121, -54, 121, 2],
	[-65, 102, -40, 102, 2.8],
	[-44, 102, -44, 126, 2.5],
	...buildings
		.slice(0, 6)
		.map(([, x, z]) => [
			x + (z < 60 ? -0.85 : 0.85),
			z,
			x + (z < 60 ? -0.85 : 0.85),
			z < 60 ? 56 : 68,
			1.5,
		]),
];
export function district(x, z) {
	return (
		(x >= -192 && x <= -130 && z >= 35 && z <= 91) ||
		(x >= -95 && x <= -33 && z >= 74 && z <= 146)
	);
}
const plots = [...buildings, ...yards];
export function occupied(x, z) {
	if (!district(x, z)) return false;
	return (
		cultivation(z).some(([l, r]) => x >= l - 0.35 && x <= r + 0.35) ||
		plots.some(
			([, u, v, w, d]) => Math.abs(u - x) < w / 2 && Math.abs(v - z) < d / 2,
		) ||
		(x >= -160 && x <= -147 && z >= 57 && z <= 71)
	);
}
const ramp = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => ramp(t) ** 2 * (3 - 2 * ramp(t));
// Keep the channel, bridge abutments and camp on their previous elevation.
// Make the east bank climb in stages with level pads at each doorway.
export function riversideGrade(x, z, h) {
	const bank = x - river(z);
	if (bank < -8) {
		const t =
			ease((x + 207) / 18) *
			ease((-124 - x) / 8) *
			ease((z - 20) / 15) *
			ease((107 - z) / 17) *
			ramp((-bank - 8) / (z < 39 ? 2.78 : 3.1));
		return h + t * (3.25 - h);
	}
	if (bank <= 8 || z <= 66 || z >= 150) return h;
	const t =
		ease(Math.max(z - 78, -x - 41) / 4) *
		ramp((bank - 8) / 4.5) *
		ease((-22 - x) / 12) *
		ease(Math.max((z - 70) / 6, (z - 66 + Math.min(0, x + 65) * 0.62) / 9)) *
		ease((150 - z) / 6);
	const service = ease((x + 47) / 4);
	const level =
		2.48 +
		1.72 * ramp((z - 98) / 6) +
		1.12 * ramp((z - 112 - 5 * service) / (6 - service)) +
		2.12 * ramp((z - 130) / 14);
	// Lower the outer rows gradually toward the river while keeping the track level across its width.
	// Leave a level headland at the gates before the planted rows descend.
	const fall = Math.max(0, -x - 71) * 0.094;
	return h + t * (level - fall - h);
}
