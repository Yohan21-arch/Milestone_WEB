import * as T from "three";

// Merge each kit piece once through the shared props material and disposal path.
export function campKit({ box, add, bake, wood, dark, rope, iron, r }) {
	const bark = 0x51392a,
		cedar = 0x8b6241,
		canvas = 0x69704a;
	const log = (x, y, z, radius, h, c, az = 0, ax = 0) =>
		add(
			new T.CylinderGeometry(radius, radius * 1.08, h, 7),
			x,
			y,
			z,
			c,
			az,
			ax,
		);
	function lantern(x, y, z) {
		box(x, y, z, 0.21, 0.32, 0.21, 0xffc268);
		for (const s of [-1, 1]) {
			box(x, y + s * 0.17, z, 0.29, 0.054, 0.29, iron);
			for (const t of [-1, 1])
				box(x + s * 0.096, y, z + t * 0.096, 0.022, 0.35, 0.022, iron);
		}
		add(new T.ConeGeometry(0.24, 0.18, 4), x, y + 0.28, z, iron, 0.0, 0, 0.785);
		add(new T.TorusGeometry(0.067, 0.014, 3, 7), x, y + 0.41, z, iron);
	}
	function roof(w, d, h, rise, colour) {
		const a = Math.atan2(rise, w / 2),
			len = Math.hypot(w / 2, rise);
		for (const s of [-1, 1]) {
			box((s * w) / 4, h + rise / 2, 0, len, 0.14, d, colour, -s * a);
			for (let i = 0; i < 6; i++) {
				const u = (i + 0.5) / 6;
				box(
					(s * u * w) / 2,
					h + rise * (1 - u) + 0.082,
					0,
					len / 6 + 0.04,
					0.06,
					d + 0.04,
					colour,
					-s * a,
				);
			}
			for (const t of [-1, 1])
				box(
					(s * w) / 4,
					h + rise / 2,
					(t * d) / 2,
					len,
					0.2,
					0.13,
					bark,
					-s * a,
				);
		}
		log(0, h + rise + 0.1, 0, 0.13, d + 0.2, bark, 0, Math.PI / 2);
	}
	function bow(x, y, z) {
		const points = [];
		for (let j = 0; j <= 10; j++) {
			const a = j * 0.18 - 0.9;
			points.push(
				new T.Vector3(
					x + 0.85 * (Math.cos(a) - 0.62),
					y + 0.96 * Math.sin(a),
					z,
				),
			);
		}
		add(
			new T.TubeGeometry(new T.CatmullRomCurve3(points), 10, 0.026, 4),
			0,
			0,
			0,
			0xb88348,
		);
		box(x, y, z, 0.011, 1.51, 0.011, rope);
		box(x + 0.32, y, z, 0.07, 0.27, 0.07, dark);
	}
	for (const [id, width, depth, h] of [
		["lodge", 7, 5, 2.75],
		["leanTo", 5, 4, 2.07],
		["smokehouse", 5, 4, 2.23],
		["gear", 4, 3, 2.14],
	]) {
		const lodge = id === "lodge",
			store = id === "gear",
			w = width / 2 - 0.33,
			d = depth / 2 - 0.36,
			rise = lodge ? 1.95 : 1.15;
		roof(
			width,
			depth,
			h,
			rise,
			lodge ? 0x523c31 : id === "leanTo" ? canvas : 0x755039,
		);
		for (const s of [-1, 1]) {
			for (const t of [-1, 1]) {
				log(s * w, h / 2 - 0.06, t * d, 0.127, h + 0.31, bark);
				box(
					s * w,
					h - 0.36,
					t * (d - 0.32),
					0.12,
					0.94,
					0.13,
					wood,
					0,
					-t * 0.76,
				);
			}
			log(s * w, h, 0, 0.112, depth, wood, 0, Math.PI / 2);
			log(0, h, s * d, 0.112, width - 0.24, bark, Math.PI / 2);
			for (let j = 0; j < 9; j++)
				box(s * w, ((j + 0.48) * h) / 9, 0, 0.125, h / 9 - 0.01, d * 2, cedar);
			for (let j = 0; j < 8; j++)
				box(
					0,
					h + (rise * (j + 0.5)) / 8,
					s * d,
					width * (1 - (j + 0.46) / 8),
					rise / 8,
					0.1,
					wood,
				);
			box(0, h + rise * 0.48, s * (d + 0.08), 0.14, rise, 0.13, bark);
		}
		for (let j = 0; j < 10; j++)
			box(0, ((j + 0.5) * h) / 10, -d, 2 * w, h / 10 - 0.01, 0.14, wood);
		if (lodge || store) {
			for (const s of [-1, 1]) {
				for (let j = 0; j < 11; j++)
					log(
						(s * (w + 0.68)) / 2,
						((j + 0.46) * h) / 11,
						d,
						h / 21,
						w - 0.68,
						wood,
						Math.PI / 2,
					);
				box(0.68 * s, 1.12, d + 0.1, 0.14, 2.3, 0.2, bark);
				if (lodge) {
					const x = 1.99 * s;
					box(x, 1.54, d + 0.17, 1.18, 1.23, 0.1, dark);
					box(x, 1.54, d + 0.24, 0.93, 0.99, 0.06, 0xc68d49);
					for (const k of [-1, 0, 1])
						box(x + k * 0.26, 1.54, d + 0.28, 0.058, 1, 0.075, iron);
					box(x, 1.54, d + 0.29, 1.14, 0.07, 0.06, wood);
					box(x, 0.9, d + 0.22, 1.31, 0.13, 0.34, cedar);
				}
			}
			for (let j = -3; j <= 3; j++)
				box(j * 0.177, 1.05, d, 0.17, 2.1, 0.12, cedar);
			for (const y of [0.24, 1.82]) box(0, y, d + 0.1, 1.2, 0.135, 0.08, bark);
			box(0, 1, d + 0.11, 0.115, 1.92, 0.089, wood, -0.58);
			box(0, 2.19, d + 0.04, 1.57, 0.21, 0.3, dark);
			lantern(0.91, 1.87, d + 0.31);
			if (lodge) {
				for (const s of [-1, 1]) {
					box(s * 0.4, 3.43, d + 0.13, 0.105, 1.23, 0.11, rope, -s * 0.88);
					for (let j = 0; j < 3; j++)
						box(
							s * (0.32 + 0.2 * j),
							3.58 + j * 0.16,
							d + 0.12,
							0.066,
							0.4,
							0.061,
							rope,
							s * 0.26,
						);
				}
				for (let j = 0; j < 9; j++)
					box(-2.37, 2.53 + j * 0.26, -0.87, 0.69, 0.25, 0.73, 0x756b60);
			}
		} else {
			box(0, 0.12, 0, w * 2, 0.26, d * 2, wood);
			if (id === "leanTo") {
				for (const s of [-1, 1]) {
					box(s * 0.94, 0.37, -0.16, 1.18, 0.24, 2.6, 0x857351);
					log(s * 0.94, 0.59, -1.14, 0.21, 1.09, 0xbbb28c, Math.PI / 2);
					box(s * 0.94, 0.51, 0.4, 1.2, 0.12, 1.3, 0x485447);
				}
				box(0, h - 0.32, d, w * 2, 0.65, 0.11, canvas);
			} else {
				log(0, 1.91, 0.52, 0.065, 2 * w, bark, Math.PI / 2);
				for (let i = -2; i <= 2; i++) {
					box(i * 0.7, 1.73, 0.52, 0.023, 0.41, 0.023, rope);
					add(
						new T.DodecahedronGeometry(0.24).scale(0.87, 1.64, 0.73),
						i * 0.7,
						1.25 + r() * 0.13,
						0.52,
						0x883f2a,
					);
				}
				box(0, 0.62, 0.38, w * 2, 0.14, 0.86, wood);
			}
		}
		bake(id);
	}
	for (const s of [-1, 1]) {
		for (const t of [-1, 1]) log(s * 0.75, 1.83, t * 0.75, 0.105, 3.89, bark);
		for (const h of [2.6, 3.29]) {
			box(0, h, s * 0.75, 1.65, 0.115, 0.12, wood);
			box(s * 0.75, h, 0, 0.12, 0.115, 1.65, wood);
		}
		box(s * 0.75, 1.35, 0, 0.13, 2.68, 0.135, wood, 0, 0.56 * s);
	}
	box(0, 2.39, 0, 1.98, 0.22, 1.98, wood);
	roof(2, 2, 3.74, 0.77, canvas);
	lantern(0.76, 1.8, 0.9);
	bake("perch");
	for (let j = 0; j < 12; j++)
		box(0, 0.11 + j * 0.211, 0, 4.97, 0.207, 0.21, wood);
	for (const x of [-2.31, 0, 2.31]) log(x, 1.23, -0.16, 0.107, 2.78, dark);
	for (const x of [-1.16, 1.16]) {
		for (const [i, c] of [
			0xc69f63, 0x733424, 0xeee1bb, 0x923625, 0xe7bd66,
		].entries())
			add(
				new T.CylinderGeometry(
					0.78 - 0.16 * i,
					0.78 - 0.16 * i,
					i ? 0.022 : 0.18,
					18,
				),
				x,
				1.26,
				0.21 + i * 0.029,
				c,
				0,
				Math.PI / 2,
			);
		for (let j = 0; j < 3; j++)
			box(
				x - 0.22 + r() * 0.46,
				1.1 + r() * 0.42,
				0.59,
				0.019,
				0.019,
				0.62,
				rope,
				0,
				0.12,
			);
	}
	bake("butts");
	for (const s of [-1, 1]) {
		log(s * 1, 0.94, 0, 0.067, 2.08, dark);
		box(0, 0.92 + s * 0.68, 0, 2.11, 0.11, 0.14, wood);
	}
	for (const x of [-0.89, -0.36, 0.17]) bow(x, 1, 0.14);
	for (let i = 0; i < 8; i++) {
		const x = 0.6 + r() * 0.28,
			y = 1.06 + r() * 0.24;
		box(x, y - 0.4, 0.15, 0.018, 1.34, 0.02, rope);
		box(x, y + 0.16, 0.15, 0.051, 0.19, 0.029, i % 2 ? 0xa93e2c : 0xc9c0a9);
	}
	box(0.72, 0.54, 0.13, 0.43, 0.88, 0.41, bark);
	bake("bowStand");
	log(0, 1.13, 0, 0.071, 2.55, bark);
	box(0.19, 2.26, 0, 0.8, 0.11, 0.125, wood);
	lantern(0.48, 1.78, 0);
	bake("lantern");
    box(0,.09,0,.13,.46,.14,bark)
    box(0,.44,.15,.08,.075,.46,iron)
    lantern(0,0,.31)
    bake("sconce")
    log(0,.44,0,.075,1,bark)
    box(0,.91,0,.28,.09,.28,iron)
    lantern(0,1.13,0)
    bake("railLamp")
}
