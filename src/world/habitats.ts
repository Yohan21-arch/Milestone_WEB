// World metres, north is -Z. Discs follow 34:2 with the approved A112 correction.
export const habitats = [
	{ id: "W1", landmark: "Northwest Hartwood", x: -225, z: -95, r: 22 },
	{ id: "W2", landmark: "Hartwood Bells", x: -85, z: -65, r: 18 },
	{ id: "W3", landmark: "Redwood Hunt", x: 215, z: 65, r: 22 },
	{ id: "W4", landmark: "Southern woodland", x: -85, z: 215, r: 20 },
	{ id: "B1", landmark: "Sunward Crags", x: 205, z: 115, r: 20 },
	{ id: "B2", landmark: "Fox Hollow", x: 125, z: -80, r: 18 },
	{ id: "B3", landmark: "Western Hartwood", x: -211, z: -45, r: 20 },
];
export type Den = (typeof habitats)[number];
function spawn(id: string, zone: string, x?: number, z?: number) {
	const den = habitats.find((h) => h.id === zone);
	if (!den) throw new Error("Unknown habitat");
	return { id, den, x: x ?? den.x, z: z ?? den.z };
}
export const wolfHomes = [
	spawn("W1b", "W1", -220, -92), // former village wolf
	spawn("W3", "W3"),
	spawn("W2", "W2"),
	spawn("W1a", "W1", -230, -98),
	spawn("W4a", "W4", -90, 211),
	spawn("W4b", "W4", -80, 219),
];
export const boarHomes = habitats
	.filter((h) => h.id.startsWith("B"))
	.map((h) => spawn(h.id, h.id));
export type Home = { x: number; z: number; id?: string; den?: Den };
export const within = (home: Home, x: number, z: number, leash: number) =>
	(x - home.x) ** 2 + (z - home.z) ** 2 <= leash ** 2 &&
	(!home.den ||
		(x - home.den.x) ** 2 + (z - home.den.z) ** 2 <= home.den.r ** 2);

// Local development review positions. All face the habitat from the south.
export const overlooks = {
	east: [215, 76],
	northwest: [-225, -84],
	south: [-85, 224],
	hartwood: [-211, -34],
} as const;
