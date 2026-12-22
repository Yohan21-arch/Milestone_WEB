// Public structures use game-space envelopes and original primitives.
// No external mesh, baked texture, source atlas or extracted GLB is required.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { complexes } from "./district.js";

export function buildShelters(bank, resources) {
	const surface = new T.MeshLambertMaterial({ vertexColors: true });
	resources.add(surface);
	for (const [id, { boxes }] of Object.entries(complexes)) {
		const pieces = [];
		const wood = 0x63412d,
			oak = 0x956638,
			lime = 0xd6c19c,
			stone = 0x847b69,
			tile = 0x533e37;
		function block(x, y, z, w, h, d, color, tilt = 0) {
			const g = new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z);
			const a = new Float32Array(g.attributes.position.count * 3),
				c = new T.Color(color);
			for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
			g.setAttribute("color", new T.BufferAttribute(a, 3));
			pieces.push(g);
		}
		function roof(x, y, z, w, d) {
			const tilt = 0.48;
			for (const side of [-1, 1])
				block(
					x,
					y + d * 0.125,
					z + (side * d) / 4,
					w + 0.8,
					0.22,
					d * 0.57 + 0.45,
					tile,
					side * tilt,
				);
			block(x, y + 0.02, z, w + 0.5, 0.28, d + 0.56, wood);
			for (let i = 0; i < 9; i++)
				block(x, y + 0.13 + (i * d) / 36, z, w, 0.3, d * (1 - i / 9), oak);
		}
		for (const [part, x, y, z, w, h, d] of boxes) {
			if (
				["Hall", "WestWing", "EastWing", "Masonry", "TackRoom"].includes(part)
			) {
				block(x, y, z, w, h, d, lime);
				block(x, 0.35, z, w + 0.04, 0.7, d + 0.05, stone);
				const bays = Math.max(2, Math.ceil(w / 2.3));
				for (let j = 0; j <= bays; j++)
					block(x - w / 2 + (w * j) / bays, y, z, 0.16, h, d + 0.18, wood);
				for (let j = 0; j < bays; j++) {
					const px = x - w / 2 + (w * (j + 0.5)) / bays;
					if (Math.abs(px) < 1.65 && w > 6) continue;
					for (const sign of [-1, 1])
						for (let row = 1.8; row < h; row += 3.2) {
							block(px, row, z + (sign * d) / 2, 0.85, 1.21, 0.12, wood);
							block(px, row, z + (sign * d) / 2, 0.65, 1, 0.15, 0x374347);
							block(px, row, z + (sign * d) / 2, 0.07, 1, 0.18, oak);
						}
				}
				if (h > 5) block(x, 3.6, z, w + 0.2, 0.24, d + 0.21, wood);
				if (id !== "stable") roof(x, h, z, w, d);
			} else if (part.startsWith("Run")) {
				const n = Math.ceil(Math.max(w, d) / 2.5);
				for (let j = 0; j <= n; j++)
					block(
						x + (w > d ? w * (j / n - 0.5) : 0),
						y,
						z + (d > w ? d * (j / n - 0.5) : 0),
						0.19,
						h,
						0.19,
						wood,
					);
				for (const t of [0.46, 1.13]) block(x, t, z, w, 0.16, d, oak);
			} else
				block(
					x,
					y,
					z,
					w,
					h,
					d,
					/Step|Rail|Landing|Forge|Wall/.test(part)
						? stone
						: /Bales/.test(part)
							? 0xbc8c3a
							: wood,
				);
		}
		if (id === "stable") {
			roof(0, 4.15, 0, 17.6, 7.2);
			roof(10, 3.35, 10, 5.5, 5.5);
		}
		if (id === "manor") {
			for (let i = 0; i < 6; i++)
				block(
					0,
					0.075 * (6 - i),
					4.6 + i * 0.25,
					2.8,
					0.15 * (6 - i),
					0.25,
					stone,
				);
			block(0, 2.28, 4.12, 2.5, 2.8, 0.09, oak);
			block(0, 2.28, 4.18, 0.1, 2.8, 0.08, wood);
		}
		if (id === "smithy") roof(9, 3.3, 5, 5.8, 5.6);
		const geometry = mergeGeometries(pieces);
		resources.add(geometry);
		for (const g of pieces) g.dispose();
		for (const tier of ["low", "medium", "high"])
			bank.set(`${id}:${tier}`, [{ geometry, material: surface }]);
	}
}
