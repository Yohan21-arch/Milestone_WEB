import * as T from "three";

// Same material, batching and ownership as the existing prop kit. Local +Z faces the road.
export function tradeKit({ box, add, bake, wood, dark, rope, iron, r }) {
	function triangles(vertices, color) {
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
		g.computeVertexNormals();
		add(g, 0, 0, 0, color);
	}
	for (const [id, width, depth, h, rise, roof, boards] of [
		["guildhall", 12, 9, 5.4, 3.6, 0x664236, 0xe4cea5],
		["warehouse", 12, 8, 4.2, 2.85, 0x454449, 0x967256],
		["barn", 10, 12, 4.5, 3.3, 0x69503d, 0x994f32],
		["shed", 6, 8, 2.75, 1.67, 0x51463d, 0x946b44],
	]) {
		const hall = id === "guildhall",
			small = id === "shed",
			w = width / 2 - 0.42,
			d = depth / 2 - 0.46;
		const a = Math.atan(rise / w),
			length = (w + 0.42) / Math.cos(a);
		box(0, h / 2 - 0.06, 0, 2 * w, h, 2 * d, boards);
		box(0, 0.24, 0, 2 * w + 0.21, 0.64, 2 * d + 0.21, 0x71665b);
		for (const s of [-1, 1]) {
			triangles(
				[-w, h - 0.1, s * d, w, h - 0.1, s * d, 0, h + rise, s * d],
				boards,
			);
			box(0, h, s * d, 2 * w + 0.2, 0.26, 0.29, dark);
			box(0, h + rise * 0.46, s * d, 0.22, rise, 0.24, dark);
			box(
				(s * (w + 0.42)) / 2,
				h + rise - length * 0.5 * Math.sin(a),
				0,
				length,
				0.2,
				depth,
				roof,
				-s * a,
			);
			for (let i = 1; i <= 8; i++) {
				const t = (i * length) / 8;
				box(
					s * t * Math.cos(a),
					h + rise - t * Math.sin(a) + 0.095,
					0,
					0.075,
					0.085,
					depth,
					roof,
					-s * a,
				);
			}
			for (const k of [-1, 1]) {
				box(
					(s * w) / 2,
					h + rise / 2,
					k * (d + 0.1),
					Math.hypot(w, rise),
					0.24,
					0.24,
					dark,
					-s * a,
				);
				box(
					s * w * 0.41,
					h + rise * 0.29,
					k * (d + 0.1),
					0.16,
					rise * 0.59,
					0.18,
					wood,
				);
			}
			for (const t of [1, h * 0.59, h - 0.16])
				box(s * w, t, 0, 0.18, 0.17, 2 * d, dark);
			for (let j = -2; j <= 2; j++) {
				box(s * w, h / 2, (j * d) / 2, 0.26, h, 0.23, dark);
				box((j * w) / 2, h / 2, s * d, 0.19, h, 0.18, dark);
				if (j < 2) {
					box(
						s * (w + 0.05),
						h * 0.32,
						((j + 0.5) * d) / 2,
						0.09,
						h * 0.6,
						0.155,
						wood,
						0,
						j % 2 ? 0.61 : -0.61,
					);
					box(
						s * (w + 0.08),
						h * 0.79,
						((j + 0.5) * d) / 2,
						0.09,
						h * 0.29,
						1.08,
						0x322f2c,
					);
					for (let n = -2; n <= 2; n++)
						box(
							s * (w + 0.14),
							h * 0.79,
							((j + 0.5) * d) / 2 + n * 0.22,
							0.07,
							h * 0.3,
							0.066,
							wood,
						);
				}
			}
			if (!small) {
				const x = s * w * 0.72;
				box(x, 1.97, d + 0.095, 1.39, 1.71, 0.17, dark);
				box(x, 1.98, d + 0.19, 1.14, 1.46, 0.05, hall ? 0xb9b191 : 0x352825);
				for (const k of [-1, 1])
					box(
						x + k * 0.72,
						1.97,
						d + 0.24,
						0.29,
						1.6,
						0.1,
						hall ? 0x345254 : wood,
					);
				box(x, 1.97, d + 0.22, 0.09, 1.52, 0.09, dark);
				box(x, 1.97, d + 0.22, 1.19, 0.09, 0.09, dark);
				box(x, 1.08, d + 0.24, 1.7, 0.16, 0.42, wood);
			}
		}
		box(0, h + rise + 0.1, 0, 0.35, 0.28, depth + 0.06, dark);
		const door = small ? 1 : hall ? 1.12 : 1.78,
			lintel = small ? 2.27 : 3.16;
		box(0, lintel / 2, d + 0.14, door * 2 + 0.35, lintel + 0.16, 0.16, dark);
		for (const s of [-1, 1]) {
			for (let j = 0; j < 6; j++)
				box(
					(s * door * (j + 0.5)) / 6,
					lintel / 2,
					d + 0.24,
					door / 6 - 0.016,
					lintel - 0.14,
					0.095,
					hall ? 0x385657 : wood,
				);
			box(
				(s * door) / 2,
				lintel / 2,
				d + 0.31,
				0.126,
				Math.hypot(door, lintel - 0.41),
				0.1,
				rope,
				-s * Math.atan(door / (lintel - 0.41)),
			);
			for (const y of [0.23, lintel - 0.21])
				box((s * door) / 2, y, d + 0.36, door, 0.138, 0.09, dark);
			box(s * 0.17, 1.27, d + 0.4, 0.09, 0.3, 0.08, iron);
		}
		if (!small) {
			box(0, h + 0.92, d + 0.14, 1.66, 1.62, 0.19, dark);
			for (let j = -3; j <= 3; j++)
				box(
					j * 0.208,
					h + 0.92,
					d + 0.27,
					0.177,
					1.36,
					0.1,
					hall ? 0x295358 : wood,
				);
			if (hall) {
				box(0, h + 0.92, d + 0.35, 0.79, 0.79, 0.09, rope, Math.PI / 4);
				box(0, h + 0.92, d + 0.41, 0.44, 0.44, 0.09, dark, Math.PI / 4);
				for (const s of [-1, 1]) {
					box(s * 1.84, 1.78, d + 0.35, 0.23, 3.56, 0.23, dark);
					box(s * 2.43, 4.09, d + 0.19, 0.86, 2.42, 0.08, 0x285455);
					box(s * 2.43, 3.6, d + 0.24, 0.49, 0.49, 0.05, rope, 0.785);
				}
				box(0, 3.51, d + 0.35, 4.26, 0.17, 1.06, roof, 0, 0.24);
			} else {
				box(0, h + 1.92, d + 0.44, 0.2, 0.24, 1.48, dark);
				box(0, h + 1.2, d + 1, 0.04, 1.32, 0.04, rope);
				add(new T.TorusGeometry(0.12, 0.029, 4, 8), 0, h + 0.52, d + 1, iron);
			}
		}
		bake(id);
	}
	for (let i = 0; i < 6; i++)
		box(0, 0.057 + i * 0.109, 0, 1.24, 0.118, 0.73, 0xd4a54e);
	for (const x of [-0.36, 0.36]) box(x, 0.335, 0, 0.052, 0.69, 0.77, 0x77542b);
	bake("bale");
	box(0, 0.46, 0, 1.72, 0.12, 0.42, dark);
	for (const x of [-0.71, 0.71]) box(x, 0.57, 0, 0.1, 1.18, 0.16, wood);
	for (const x of [-0.45, 0, 0.45]) {
		box(x, 0.79, 0.16, 0.057, 1.7, 0.062, rope, 0, -0.15);
		if (!x) box(x, 1.57, 0.05, 0.27, 0.39, 0.08, iron);
		else {
			box(x, 1.48, 0.055, 0.35, 0.065, 0.06, iron);
			for (let i = -2; i <= 2; i++)
				box(x + i * 0.078, 1.61, 0.045, 0.029, 0.26, 0.04, iron);
		}
	}
	bake("tools");
	// Double-sided cut blades, eight cereal heads or layered leafy rosettes per instance.
	for (const id of ["wheat", "reed", "greens"]) {
		const leaf = id === "greens",
			reed = id === "reed";
		for (let j = 0; j < (leaf ? 12 : 16); j++) {
			const a = j * 2.4,
				rad = leaf ? 0.05 : Math.sqrt(r()) * 0.4,
				x = Math.sin(a) * rad,
				z = Math.cos(a) * rad;
			const w = leaf ? 0.124 : 0.043,
				u = Math.cos(a) * w,
				v = -Math.sin(a) * w;
			const reach = leaf ? 0.32 - j * 0.023 : 0.127,
				h = leaf ? 0.19 + j * 0.021 : (reed ? 1.34 : 1) * (0.58 + r() * 0.39);
			const b = x + Math.sin(a) * reach,
				c = z + Math.cos(a) * reach;
			triangles(
				[x - u, -0.16, z - v, x + u, -0.16, z + v, b, h, c],
				leaf ? 0x4c7735 : reed ? 0x788341 : 0xc09a36,
			);
			if (leaf)
				triangles(
					[
						x,
						0,
						z,
						b + u,
						h,
						c + v,
						b - u,
						h,
						c - v,
						b + u,
						h,
						c + v,
						b,
						h + 0.056,
						c,
						b - u,
						h,
						c - v,
					],
					j < 7 ? 0x639243 : 0xaabd54,
				);
			else if (j % 2 === 0)
				triangles(
					[
						b - u,
						h - 0.21,
						c - v,
						b + u,
						h - 0.21,
						c + v,
						b,
						h + 0.1,
						c,
						b - u,
						h - 0.21,
						c - v,
						b + u,
						h - 0.21,
						c + v,
						(x + b) / 2,
						h - 0.34,
						(z + c) / 2,
					],
					reed ? 0x75492a : 0xffce54,
				);
		}
		bake(id);
	}
}
