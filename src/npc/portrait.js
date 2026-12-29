import { Float32BufferAttribute } from "three";
// Single bind-space tailoring pass. Slot boundaries come from the modular library.
// Geometry is already merged into a private copy. UVs, weights and skeleton stay shared.
export function tailor(g, slots, role, female = false) {
	const { position: p, uv } = g.attributes,
		colors = new Float32Array(3 * p.count);
	const scale = female ? 0.933 : 1,
		warden = role === "Warden",
		smith = role === "Smith";
	const { sin, cos, exp, abs, atan2, min, max } = Math;
	let i = 0;
	for (const part of slots) {
		const name = part.name,
			head = name.includes("Head"),
			hair = name.includes("Hair"),
			hands = name.includes("Hands");
		const end = i + part.geometry.attributes.position.count;
		for (; i < end; i++) {
			let x = p.getX(i) / scale,
				y = p.getY(i) / scale,
				z = -p.getZ(i) / scale;
			const a = abs(x),
				s = x < 0 ? -1 : 1,
				h = y - 1.538,
				angle = atan2(x, z);
			const tile = Math.floor(uv.getY(i) * 4) * 8 + Math.floor(uv.getX(i) * 8);
			let shade = 1,
				warm = 0;
			if (head && tile < 8 && z > 0.03) {
				const lobe = (u, v, w, d) =>
					exp(-(((a - u) / w) ** 2 + ((h - v) / d) ** 2));
				const socket = lobe(0.032, 0.105, 0.022, 0.013),
					cheek = lobe(0.045, 0.083, 0.024, 0.016);
				const temple = lobe(0.061, 0.113, 0.014, 0.03),
					lip = lobe(0.007, 0.042, 0.021, 0.005);
				const fold = lobe(0.022 - 0.25 * (h - 0.049), 0.049, 0.003, 0.018);
				const age = warden
					? 1
					: role === "Merchant"
						? 0.68
						: smith
							? 0.44
							: female
								? 0.12
								: 0.23;
				const brow = lobe(0.031, 0.12, 0.025, 0.008);
				z +=
					0.0033 * brow -
					0.003 * socket +
					0.0022 * cheek +
					0.001 * lip +
					0.002 * lobe(0, 0.016, 0.019, 0.01);
				z +=
					(0.002 + 0.002 * age) * lobe(0, 0.084, 0.008, 0.025) -
					age * (0.0025 * fold + 0.003 * lobe(0.041, 0.053, 0.016, 0.019));
				x *=
					1 -
					0.036 * temple +
					(smith ? 0.07 : female ? -0.047 : 0.007) *
						lobe(0.05, 0.028, 0.032, 0.022);
				const crease =
					lobe(0.035, 0.093, 0.016, 0.0019) +
					lobe(0.016, 0.128, 0.002, 0.009) +
					lobe(0.023, 0.141, 0.031, 0.002);
				shade =
					1 -
					0.21 * socket -
					0.13 * temple +
					0.084 * cheek -
					0.14 * lip -
					0.25 * lobe(0.01, 0.065, 0.007, 0.003) -
					age * (0.29 * crease + 0.29 * fold) -
					0.18 * age * lobe(0.028, 0.1, 0.024, 0.007);
				warm = 0.067 * cheek + 0.043 * lobe(0, 0.072, 0.019, 0.014);
			} else if (head && a > 0.07 && abs(z) < 0.026) {
				x *= 0.967;
				z += 0.002 * sin(h * 140);
				shade = 0.79 + 0.12 * cos(h * 175);
				warm = 0.07;
			} else if (head) {
				shade = 0.84 + 0.14 * Math.tanh(22 * h);
			} else if (hair) {
				const beard = warden && h < 0.071 && z > 0.02;
				const lock =
					sin(33 * angle + 22 * h + 1.7 * sin(24 * h)) +
					sin(63 * angle - 39 * h);
				if (beard || (role !== "Guard" && h > 0.04)) {
					const d = 0.0011 * lock;
					x += sin(angle) * d;
					z += cos(angle) * d;
					y += (beard ? 0.0025 : 0.001) * lock;
					if (beard)
						y -= 0.009 * exp(-((x / 0.031) ** 2)) * max(0, 1 - h / 0.071);
				}
				shade =
					(warden ? 1.05 : 0.94) +
					0.11 * lock -
					0.17 * max(0, cos(19 * angle + 15 * h));
			} else if (hands) {
				const k = min(1, max(0, (0.856 - y) / 0.045));
				if (!smith && role !== "Guard" && role !== "Farmer") {
					const axis = female ? 0.163 : 0.181;
					x = s * (axis + (a - axis) * (1 - 0.09 * k));
					y -= k * (0.004 + 0.005 * cos(68 * z));
					z += 0.001 * k * sin(130 * z);
				}
				shade = 0.94 + 0.064 * sin(y * 220) - 0.15 * k;
				warm = 0.045;
			} else if (
				!/Detail|Tool|Weapon|Belt|Armour|Helm/.test(name) &&
				y < 1.49
			) {
				const waist = exp(-(((y - 0.99) / 0.18) ** 2)),
					knee = exp(-(((y - 0.51) / 0.11) ** 2));
				const bias = sin(angle * 7 + y * 3),
					rib = sin(14 * angle + 3.7 * y + 0.32 * sin(9 * y));
				const crease = sin(78 * y + 4 * bias + 7 * x);
				const panel = a < 0.164 && y > 0.54;
				const d =
					(panel ? 0.0027 * rib * (1 + waist) : 0.0009 * bias) +
					0.0027 * crease * (waist + knee);
				x += sin(angle) * d;
				z += cos(angle) * d;
				shade =
					0.98 +
					0.06 * rib +
					0.09 * crease * (waist + knee) -
					0.16 * exp(-(((y - 0.98) / 0.035) ** 2));
				if (y < 0.29) shade *= 0.85 + 0.11 * sin(31 * y + angle);
			} else
				shade =
					0.94 +
					0.06 * cos(y * 51 + 4 * angle) -
					(warden ? 0.12 * exp(-(((y - 1.41) / 0.052) ** 2)) : 0);
			p.setXYZ(i, x * scale, y * scale, -z * scale);
			colors.set(
				[shade + warm, shade - warm * 0.48, shade - warm * 0.6],
				i * 3,
			);
		}
	}
	g.setAttribute("color", new Float32BufferAttribute(colors, 3));
	g.computeVertexNormals();
}
