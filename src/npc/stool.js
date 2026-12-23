import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Low three-legged ash stools. The turned rim and tapered legs share one draw.
export function campStool() {
	const pieces = [];
	function part(g, hex) {
		const c = new T.Color(hex),
			p = g.attributes.position,
			rgb = [];
		for (let i = 0; i < p.count; i++) {
			const grain =
				0.92 +
				0.11 * Math.sin(78 * p.getX(i) + 6 * p.getZ(i)) +
				0.06 * Math.sin(32 * p.getY(i));
			rgb.push(c.r * grain, c.g * grain, c.b * grain);
		}
		g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
		pieces.push(g);
	}
	part(
		new T.CylinderGeometry(0.207, 0.226, 0.028, 18).translate(0, 0.416, 0),
		0x94683e,
	);
	part(
		new T.CylinderGeometry(0.226, 0.214, 0.042, 18).translate(0, 0.381, 0),
		0x69412c,
	);
	for (let i = 0; i < 3; i++) {
		const a = (i * 2 * Math.PI) / 3;
		part(
			new T.CylinderGeometry(0.039, 0.027, 0.43, 8)
				.rotateZ(0.145)
				.translate(0.15, 0.168, 0)
				.rotateY(a),
			0x63432e,
		);
		part(
			new T.CylinderGeometry(0.031, 0.033, 0.026, 8)
				.translate(0.169, 0.067, 0)
				.rotateY(a),
			0x40312a,
		);
	}
	const geom = mergeGeometries(pieces);
	for (const g of pieces) g.dispose();
	return new T.Mesh(
		geom,
		new T.MeshStandardMaterial({
			vertexColors: true,
			roughness: 0.9,
			flatShading: true,
		}),
	);
}
