// World metres. Through routes follow 34:2, local connectors reconcile 16/19/23/25:2.
// Circular tangent arcs avoid diagonal shortcuts at the inside of tight bends.
export function fillet(points, radius) {
	const result = [points[0]],
		radii = [];
	for (let i = 1; i < points.length - 1; i++) {
		const [x, z] = points[i];
		const vector = ([a, b]) => {
			const d = Math.hypot(a - x, b - z);
			return [(a - x) / d, (b - z) / d, d];
		};
		const [a, b, l] = vector(points[i - 1]),
			[c, d, m] = vector(points[i + 1]);
		const turn = Math.acos(Math.max(-1, Math.min(1, -a * c - b * d)));
		if (turn < 0.001) {
			result.push(points[i]);
			continue;
		}
		// At the Crags hairpin adjacent bends consume less than 4 m of either long leg.
		const fraction = turn > 2 && Math.min(l, m) > 26 ? 0.58 : 0.49;
		const t = Math.min(radius * Math.tan(turn / 2), l * fraction, m * fraction),
			r = t / Math.tan(turn / 2);
		const sign = Math.sign(b * c - a * d),
			cx = x + a * t + b * r * sign,
			cz = z + b * t - a * r * sign;
		const start = Math.atan2(a * sign, -b * sign);
		const n = Math.ceil((turn * r) / 1.25);
		for (let j = 0; j <= n; j++) {
			const angle = start + (sign * turn * j) / n;
			result.push([cx + r * Math.cos(angle), cz + r * Math.sin(angle)]);
		}
		radii.push(r);
	}
	result.push(points.at(-1));
	return { points: result, radii };
}
export const bridge = { x: -112, z: 63.15, half: 10, clear: 6.16, deck: 0.24 };
export const routes = [];
function add(id, width, controls, radius = 9) {
	routes.push({ id, width, controls, ...fillet(controls, radius) });
}
// Split at shared junctions. The current east house and future barn leave a short neck.
add(
	"Trade west",
	6,
	[
		[0, 46],
		[-12, 49],
		[-23, 50.5],
		[-40, 50],
		[-76, 62],
		[-94, 63.15],
		[-112, 63.15],
		[-131, 63.15],
		[-148, 64],
		[-165, 64],
	],
	17,
);
add("Trade east", 6, [
	[0, 46],
	[10, 49],
]);
add(
	"East neck",
	4.6,
	[
		[10, 49],
		[21, 49.6],
		[29, 49.6],
		[38, 47],
	],
	16,
);
add(
	"Redwood road",
	6,
	[
		[38, 47],
		[65, 43],
		[95, 25],
		[140, 15],
	],
	20,
);
add("Alderfall", 5, [
	[0, 46],
	[0, 24],
	[0, -12.8],
]);
add(
	"Spine",
	5,
	[
		[0, -12.8],
		[-12, -13.3],
		[-24, -17],
		[-24, -42],
		[0, -55],
		[20, -65],
		[41, -108],
		[56, -153],
	],
	13,
);
add("Northwatch", 5, [
	[56, -153],
	[60, -152],
]);
add(
	"East loop",
	4,
	[
		[140, 15],
		[170, -50],
		[191, -131],
		[155, -160],
		[84, -156],
		[60, -152],
	],
	16,
);
add(
	"Highland approach",
	3,
	[
		[60, -152],
		[68, -155],
		[78, -173],
		[89, -174],
	],
	9,
);
add(
	"Stable",
	4,
	[
		[0, 46],
		[10, 54],
		[10, 65],
		[11, 74],
		[40, 100],
		[71, 149],
		[117, 151],
		[125, 144],
		[159, 147],
		[136, 164],
		[121, 172],
		[48, 217],
		[-5, 161],
		[-40, 151],
		[-52, 148],
	],
	13,
);
add(
	"Farm",
	4,
	[
		[-76, 62],
		[-65, 71],
		[-65, 128],
		[-65.8, 149],
		[-52, 148],
	],
	10,
);
add("South entrance", 5, [
	[0, 46],
	[0, 85],
]);
add("Stable gate", 4, [
	[0, 57],
	[10, 57],
]);
add(
	"Reedbank",
	6,
	[
		[-165, 64],
		[-174, 60.25],
		[-184, 60],
		[-193, 62],
		[-210, 64],
	],
	12,
);
add(
	"West loop",
	3,
	[
		[-165, 64],
		[-163.4, 58],
		[-164, 44],
		[-171, 4],
		[-183, -117],
		[-193, -169],
		[-140, -163],
		[-109, -122],
		[-97, -122],
		[-85, -122],
		[-59, -94],
		[-40, -65],
		[-24, -42],
	],
	12,
);
add(
	"West lane",
	3,
	[
		[-24, -17],
		[-44, -10],
		[-44, 28],
		[-37, 38],
		[-36, 50.16],
	],
	7,
);
add(
	"East lane",
	3,
	[
		[0, -12.8],
		[43, -12],
		[43, 33],
		[38, 47],
	],
	8,
);
add("Reedbank north", 3, [
	[-164, 44],
	[-188, 44],
]);
add(
	"Reedbank south",
	3,
	[
		[-165, 64],
		[-165.8, 70],
		[-165, 86],
		[-190, 86],
	],
	7,
);
add(
	"Campside",
	2,
	[
		[-52, 148],
		[-53, 155],
		[-52.5, 162],
		[-54, 169],
		[-54, 177],
		[-45, 181],
		[-26, 184],
		[-12, 176],
		[-5, 161],
	],
	6,
);
add("Fire access", 2, [
	[-53, 155],
	[-54.4, 154.5],
]);
add(
	"South wood",
	2.5,
	[
		[-26, 184],
		[-49, 193],
		[-55, 219],
		[-18, 235],
		[21, 231],
		[48, 213.1],
	],
	12,
);
add(
	"Redwood path",
	2.5,
	[
		[140, 15],
		[159, 46],
		[164, 84],
		[152, 119],
		[145, 157],
	],
	14,
);
add(
	"Hartwood",
	2.5,
	[
		[-183, -117],
		[-158, -132],
		[-128, -156],
		[-140, -163],
	],
	8,
);
add(
	"Barrow ridge",
	2.3,
	[
		[-185, -167],
		[-186, -192],
		[-195, -217],
		[-168, -207],
		[-140, -163],
	],
	10,
);
add("Court access", 2.4, [
	[0, -12.8],
	[0, -15],
]);
add("Camp west", 2.5, [
	[-64, 147],
	[-73, 151],
	[-80, 153],
]);
add(
	"Hill walk",
	2.5,
	[
		[78, -173],
		[50, -181],
		[37, -189],
		[20, -180],
		[18, -149],
		[41, -108],
	],
	10,
);
export const roads = routes.filter((r) => r.width >= 4).map((r) => r.points);
export const trails = routes.filter((r) => r.width < 4).map((r) => r.points);
