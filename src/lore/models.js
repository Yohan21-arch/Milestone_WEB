import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bank } from "../world/assets.js";
import { random } from "../world/land.ts";

// Four shared swatches, all generated locally. The incised tree repeats on the paper seal.
function surfaces(r) {
	const c = document.createElement("canvas");
	c.width = c.height = 512;
	const p = c.getContext("2d");
	for (let i = 0; i < 4; i++) {
		p.save();
		p.translate((i % 2) * 256, i > 1 ? 256 : 0);
		p.beginPath();
		p.rect(0, 0, 256, 256);
		p.clip();
		p.fillStyle = ["#e2dbcc", "#ae8157", "#284340", "#f0d39b"][i];
		p.fillRect(0, 0, 256, 256);
		for (let j = 0; j < 2200; j++) {
			p.fillStyle = r() > 0.52 ? "#ffffff24" : "#28160529";
			const x = r() * 256,
				y = r() * 256;
			if (i === 1) p.fillRect(x, y, 1 + r() * 2, r() * 50);
			else {
				const s = i === 0 && j % 8 === 0 ? r() * 13 : r() * 3;
				p.beginPath();
				p.arc(x, y, s, 0, 7);
				p.fill();
			}
		}
		if (i >= 2) {
			const ink = i === 2 ? "#dfb974" : "#583324";
			p.strokeStyle = ink;
			p.lineWidth = 3;
			p.strokeRect(14, 14, 228, 228);
			p.lineWidth = 1;
			p.strokeRect(20, 20, 216, 216);
			p.beginPath();
			p.arc(128, 84, 48, 0, Math.PI * 2);
			p.stroke();
			p.lineWidth = 5;
			p.stroke(
				new Path2D(
					"M128 122V46 M102 74L128 98 154 74 M109 56L128 75 147 56 M108 121L128 107 148 121 M128 35L135 45 128 54 121 45Z",
				),
			);
			for (let k = 0; k < 5; k++) {
				const n = 6 + (k % 3);
				p.lineWidth = 2;
				for (let j = 0; j < n; j++) {
					const x = 128 + (j - n / 2) * 20,
						y = 151 + k * 16;
					p.beginPath();
					p.moveTo(x, y + 9);
					p.lineTo(x, y);
					p.lineTo(x + 9, y + r() * 9);
					p.lineTo(x + 11, y + 8);
					p.stroke();
				}
			}
		}
		p.restore();
	}
	const map = new T.CanvasTexture(c);
	map.colorSpace = T.SRGBColorSpace;
	return map;
}

export function makeReadables() {
	const r = random(2194),
		map = surfaces(r);
	const material = new T.MeshLambertMaterial({
		vertexColors: true,
  emissive:0x171917,emissiveMap:map,
		map,
		side: T.DoubleSide,
	});
	const owned = [],
		parts = [];
	function add(g, x, y, z, color, tile = 0, tilt = 0, roll = 0) {
		const m = g.index ? g.toNonIndexed() : g;
		m.rotateZ(roll).rotateX(tilt).translate(x, y, z);
		const uv = m.attributes.uv;
		const colors = [],
			tint = new T.Color(color);
		for (let i = 0; i < uv.count; i++) {
			uv.setXY(
				i,
				((tile % 2) + 0.01 + 0.98 * uv.getX(i)) * 0.5,
				((tile < 2 ? 1 : 0) + 0.01 + 0.98 * uv.getY(i)) * 0.5,
			);
			colors.push(tint.r, tint.g, tint.b);
		}
		m.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
		parts.push(m);
	}
	const box = (x, y, z, w, h, d, ...rest) =>
		add(new T.BoxGeometry(w, h, d), x, y, z, ...rest);
	const brass = 0xcf9654,
		moss = 0x657142,
		stone = 0x938f84,
		wood = 0xab987d;
	function finish(...names) {
		const geometry = mergeGeometries(parts);
		parts.length = 0;
		owned.push({ geometry, names });
		for (const name of names)
			bank.set("lore_" + name + ":low", [{ geometry, material }]);
	}
	// Worn octagonal courses with varied shoulders and a bevel around both ends.
	function slab(y, w, h, d, color, jag = 0) {
		const rings = [
			[-0.5, 0.89],
			[-0.5 + Math.min(0.18, 0.047 / h), 1],
			[0.5 - Math.min(0.18, 0.06 / h), 0.98],
			[0.5, 0.86],
		];
		const pos = [],
			uv = [],
			idx = [];
		for (const [j, [v, scale]] of rings.entries()) {
			for (const [x, z] of [
				[-0.78, 1],
				[0.78, 1],
				[1, 0.68],
				[1, -0.68],
				[0.78, -1],
				[-0.78, -1],
				[-1, -0.68],
				[-1, 0.68],
			]) {
				pos.push(
					x * scale * w * 0.5,
					v * h + (j > 1 ? jag * (x * 0.08 - r() * 0.08) : 0),
					z * scale * d * 0.5,
				);
				uv.push((x + 0.4 * z + 1.4) / 2.8, v + 0.5);
			}
			if (!j) continue;
			for (let k = 0; k < 8; k++) {
				const a = j * 8 + k,
					b = j * 8 + ((k + 1) % 8);
				idx.push(a - 8, b - 8, a, a, b - 8, b);
			}
		}
		for (let i = 1; i < 7; i++) idx.push(24, 24 + i, 25 + i, 0, i + 1, i);
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
		g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
		g.setIndex(idx);
		const m = g.toNonIndexed();
		m.computeVertexNormals();
		add(m, 0, y, 0, color);
	}
	function lichen(w, d) {
		for (let i = 0; i < 14; i++) {
			const a = i * 2.4;
			add(
				new T.IcosahedronGeometry(0.08 + 0.065 * r()).scale(
					1,
					0.38 + r() * 0.46,
					1,
				),
				w * Math.cos(a),
				0.036 + r() * 0.08,
				d * Math.sin(a),
				i % 3 ? moss : stone,
			);
		}
	}
	function plate(y, z, w, h, tile = 2) {
		box(0, y, z, w + 0.045, h + 0.05, 0.041, 0x574934);
		add(new T.PlaneGeometry(w, h), 0, y, z + 0.022, 0xffffff, tile);
		for (const a of [-1, 1])
			for (const b of [-1, 1])
				add(
					new T.IcosahedronGeometry(0.016),
					a * w * 0.462,
					y + b * h * 0.466,
					z + 0.026,
					brass,
				);
	}
	slab(0.015, 1.22, 0.64, 0.94, 0x787874);
	slab(0.39, 1.03, 0.18, 0.78, 0xb5ae9d);
	slab(1.075, 0.85, 1.24, 0.62, stone);
	slab(1.69, 0.98, 0.16, 0.75, 0xb5ac96);
	slab(1.81, 1.08, 0.13, 0.82, stone);
	slab(1.93, 0.79, 0.19, 0.59, 0xa69e8b);
	box(0, 2.03, 0, 0.23, 0.23, 0.24, brass, 0, 0, Math.PI / 4);
	plate(1.09, 0.308, 0.58, 0.89);
	lichen(0.53, 0.41);
	finish("monument");

	slab(0.06, 0.99, 0.42, 0.71, 0x716e60);
	slab(0.8, 0.84, 1.19, 0.47, 0xa4a091, 0.35);
	plate(0.82, 0.23, 0.55, 0.74);
	lichen(0.44, 0.32);
	finish("tablet");

	slab(0.89, 0.95, 2.27, 0.58, stone, 1);
	plate(1.08, 0.28, 0.59, 0.86);
	for (const x of [-0.22, 0, 0.22])
		box(x, 1.68, 0.29, 0.094, 0.094, 0.034, 0x51493b, 0, 0, Math.PI / 4);
	lichen(0.42, 0.26);
	finish("stone");

	box(0, 0.8, 0, 0.177, 2, 0.17, wood, 1);
	for (let j = 0; j < 5; j++)
		box(
			0,
			0.967 + j * 0.168,
			0.11,
			1.05 + r() * 0.045,
			0.163,
			0.08,
			wood,
			1,
			0,
			0.013 * r(),
		);
	box(0, 1.758, 0.11, 1.23, 0.105, 0.37, 0x735d4c, 1);
	plate(1.31, 0.161, 0.53, 0.66, 3);
	add(new T.CylinderGeometry(0.128, 0.128, 0.14, 10), 0, 0.135, 0, 0x55504a);
	finish("sign");

	// A trestle desk keeps the open field journal above the grass.
	for (const x of [-0.31, 0.31]) {
		for (const z of [-0.21, 0.21]) box(x, 0.37, z, 0.095, 1, 0.095, wood, 1);
		box(x, 0.28, 0, 0.08, 0.09, 0.55, wood, 1);
	}
	box(0, 0.36, 0, 0.69, 0.09, 0.08, wood, 1);
	for (let j = -1; j <= 1; j++)
		box(j * 0.294, 0.89, 0, 0.29, 0.1, 0.67, wood, 1);
	for (const s of [-1, 1]) {
		box(0.17 * s, 0.966, 0, 0.352, 0.048, 0.51, 0x723b25, 1);
		box(0.163 * s, 1.004, 0, 0.313, 0.049, 0.474, 0xecca91);
		add(
			new T.PlaneGeometry(0.309, 0.469),
			s * 0.163,
			1.031,
			0,
			0xffffff,
			3,
			-Math.PI / 2,
		);
	}
	box(0, 1.04, 0.175, 0.022, 0.012, 0.407, 0x932f21);
	finish("journal", "book", "scroll");
	return () => {
		for (const { geometry, names } of owned) {
			geometry.dispose();
			for (const name of names) bank.delete("lore_" + name + ":low");
		}
		map.dispose();
		material.dispose();
	};
}
