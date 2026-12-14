import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import contact from "./contact.json" with { type: "json" };

// Geometry is in the work station's local frame. The character looks down -Z.
export function station(role) {
	const parts = [];
	function add(g, x, y, z, tint, rx = 0, ry = 0, rz = 0) {
		const c = new T.Color(tint),
			colors = [];
		g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
		for (let i = 0; i < g.attributes.position.count; i++)
			colors.push(c.r, c.g, c.b);
		g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
		parts.push(g);
	}
	const box = (x, y, z, w, h, d, c, rz = 0, ry = 0) =>
		add(new T.BoxGeometry(w, h, d), x, y, z, c, 0, ry, rz);
	const wood = 0x673f27,
		edge = 0xb28348,
		iron = 0x44464a,
		green = 0x174936,
		gold = 0xd2a650;
	if (role === "Smith") {
		const { x, y, z } = contact;
		add(
			new T.CylinderGeometry(0.193, 0.237, y - 0.188, 11),
			x,
			(y - 0.188) / 2 - 0.038,
			z,
			wood,
		);
		for (const h of [0.12, 0.455])
			add(
				new T.CylinderGeometry(0.226 - 0.058 * h, 0.229 - 0.058 * h, 0.032, 12),
				x,
				h,
				z,
				iron,
			);
		box(x, y - 0.21, z, 0.37, 0.06, 0.27, iron);
		box(x, y - 0.14, z, 0.193, 0.14, 0.169, iron);
		box(x, y - 0.059, z, 0.49, 0.093, 0.195, iron);
		box(x, y - 0.019, z, 0.526, 0.021, 0.202, 0x747984);
		add(
			new T.ConeGeometry(0.069, 0.22, 9),
			x + 0.35,
			y - 0.061,
			z,
			iron,
			0,
			0,
			-Math.PI / 2,
		);
		box(x, y - 0.005, z, 0.18, 0.01, 0.076, 0xff8a31);
		// Stone hearth with a stepped flue, charcoal and hot coals.
		const stone = [0x6c6055, 0x595452, 0x645951, 0x514945];
		const cx = -1.12;
		for (let j = 0; j < 6; j++) {
			box(
				cx + 0.123 * (j - 2.5),
				0.785,
				-0.289,
				0.049,
				0.056,
				0.59,
				j % 2 ? 0x763d25 : 0x49433a,
			);
			box(cx + 0.123 * (j - 2.5), 0.813, -0.552, 0.083, 0.065, 0.089, iron);
		}
		for (let j = 0; j < 13; j++)
			add(
				new T.IcosahedronGeometry(0.052),
				cx + 0.31 * Math.sin(j * 6.91),
				0.84 + 0.04 * Math.sin(j),
				-0.098 + 0.162 * Math.cos(j * 2.5),
				j % 2 ? 0xff852a : 0xc64212,
			);
		for (let j = 0; j < 3; j++)
			box(
				x - 0.2 + j * 0.174,
				0.16,
				z + 0.165,
				0.039,
				0.45,
				0.042,
				wood,
				0.31 - j * 0.22,
			);

		for (let j = 0; j < 4; j++)
			for (let k = -1; k <= 1; k++)
				box(
					cx + k * 0.356,
					0.047 + 0.18 * j,
					0.13,
					0.348,
					0.175,
					0.98,
					stone[(j + k + 2) % 4],
				);
		box(cx, 0.708, 0.12, 1.17, 0.12, 1.07, 0x363130);
		for (let j = 0; j < 6; j++) {
			for (const sign of [-1, 1])
				box(
					cx + 0.461 * sign,
					0.842 + 0.151 * j,
					0.27,
					0.206,
					0.147,
					0.68,
					stone[(j + sign + 1) % 4],
				);
			box(cx, 0.842 + 0.151 * j, 0.526, 0.724, 0.147, 0.18, stone[j % 4]);
		}
		box(cx, 1.706, 0.27, 1.19, 0.149, 0.82, stone[2]);
		for (let j = 0; j < 7; j++)
			box(
				cx,
				1.853 + j * 0.155,
				0.269,
				0.56 + 0.55 * Math.max(0, 1 - j * 0.34),
				0.149,
				0.59,
				stone[j % 4],
			);
		box(cx, 2.9, 0.269, 0.71, 0.12, 0.74, iron);
		for (let i = 0; i < 41; i++)
			add(
				new T.DodecahedronGeometry(0.066),
				cx + 0.305 * Math.cos(i * 7.1) * Math.sqrt(i / 41),
				0.793 + 0.05 * Math.cos(i),
				0.05 + 0.287 * Math.sin(i * 7.1) * Math.sqrt(i / 41),
				[0xff9927, 0x251e1b, 0xc84017, 0xff6126][i % 4],
			);
		for (let i = -2; i <= 2; i++)
			add(
				new T.ConeGeometry(0.066, 0.239 + 0.082 * Math.cos(i * 7), 6),
				cx + i * 0.114,
				0.951,
				0.057,
				0xf98723,
			);
	} else if (role === "Warden") {
		for (const x of [-1.27, 1.27]) {
			box(x, 1.39, 0.52, 0.105, 2.97, 0.105, wood);
			box(x, 2.646, 0.52, 0.89, 0.066, 0.073, edge);
			box(x, 2.051, 0.48, 0.7, 1.132, 0.046, green);
			box(x, 1.458, 0.48, 0.493, 0.493, 0.04, green, Math.PI / 4);
			for (const side of [-1, 1]) {
				box(x + 0.314 * side, 2.064, 0.447, 0.017, 1.09, 0.014, gold);
				for (let j = 0; j < 3; j++)
					box(
						x + 0.099 * side,
						1.9 + 0.145 * j,
						0.442,
						0.255,
						0.037,
						0.02,
						gold,
						side * 0.69,
					);
			}
			box(x, 1.984, 0.443, 0.04, 0.805, 0.015, gold);
			add(new T.OctahedronGeometry(0.083), x, 2.898, 0.52, gold);
		}
		box(0, 2.675, 0.532, 2.6, 0.21, 0.11, wood);
		box(0, 2.65, 0.462, 0.257, 0.257, 0.08, gold, Math.PI / 4);
		box(0, 2.65, 0.41, 0.175, 0.175, 0.04, green, Math.PI / 4);
	} else if (role === "Merchant") {
		// A low display at the open end of Reedbank's existing striped stall.
		box(0, 0.652, -0.83, 1.17, 0.085, 0.647, wood);
		for (const i of [-1, 1])
			for (const j of [-1, 1])
				box(i * 0.49, 0.291, -0.83 + j * 0.226, 0.085, 0.74, 0.085, wood);
		for (let k = -1; k <= 1; k++) {
			for (let h = 0; h < 4; h++)
				add(
					new T.CylinderGeometry(0.153, 0.147, 0.029, 12, 1, true),
					k * 0.358,
					0.783 + h * 0.029,
					-0.83,
					h % 2 ? 0x925828 : 0xb6854c,
				);
			box(k * 0.358, 0.736, -0.83, 0.347, 0.109, 0.51, edge);
			for (let i = 0; i < 12; i++)
				add(
					new T.IcosahedronGeometry(0.062, 0),
					k * 0.358 + ((i % 3) - 1) * 0.103,
					0.814 + 0.017 * Math.sin(i),
					-0.83 + (Math.floor(i / 3) - 1.5) * 0.111,
					[0x8da347, 0xc45433, 0xeba539][k + 1],
				);
		}
	} else if (role === "Farmer") {
		for (let row = 0; row < 4; row++)
			for (let j = 0; j < 22; j++) {
				const x = (j - 10.5) * 0.37,
					z = -0.94 - row * 0.46;
				box(x, 0.007, z, 0.38, 0.112, 0.39, 0x63432c);
				add(new T.IcosahedronGeometry(0.104, 0), x, 0.178, z, 0x9eae59);
				for (let k = 0; k < 4; k++)
					add(
						new T.ConeGeometry(0.061, 0.34 + 0.085 * Math.sin(j * 4 + k), 4),
						x + 0.055 * (k - 1.5),
						0.154,
						z,
						[0x757b32, 0x9a963e, 0x556834][(j + k) % 3],
						0.32 * Math.cos(k),
						0,
						(k - 1.5) * 0.36,
					);
			}
	}
	if (!parts.length) return null;
	const geo = mergeGeometries(
		parts.map((g) => (g.index ? g.toNonIndexed() : g)),
	);
	const mesh = new T.Mesh(
		geo,
		new T.MeshStandardMaterial({
			vertexColors: true,
			flatShading: true,
			roughness: 0.82,
		}),
	);
	mesh.name = role + "Station";
	return mesh;
}
