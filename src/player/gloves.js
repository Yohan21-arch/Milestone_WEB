import * as T from "three";
// Replace the open-ended glove cords in the private runtime mesh, before outfit batching.
export function gloves(m) {
	const g = m.geometry,
		bones = m.skeleton.bones,
		atts = g.attributes,
		ids = atts.skinIndex;
	const digit = (i) =>
		/^(Left|Right)(Thumb|Little|Middle|Ring|Index)/.test(
			bones[ids.getX(i)].name,
		);
	const index = [],
		rings = m.name.endsWith("High") ? 9 : m.name.endsWith("Medium") ? 6 : 4;
	for (let i = 0; i < g.index.count; i += 3) {
		const face = Array.from(g.index.array.subarray(i, i + 3));
		if (!face.some(digit)) index.push(...face);
	}
	const arrays = Object.fromEntries(
		Object.entries(atts).map(([k, a]) => [k, Array.from(a.array)]),
	);
	const vector = (...a) => new T.Vector3(...a);
	for (const side of ["Right", "Left"]) {
		const sign = side === "Right" ? 1 : -1;
		const hand = bones.findIndex((b) => b.name === side + "Hand");
		const bind = m.skeleton.boneInverses[hand].clone().invert();
		for (const [i, digit] of [
			"Little",
			"Ring",
			"Middle",
			"Index",
			"Thumb",
		].entries()) {
			const z = (1.5 - i) * 0.019,
				thumb = i === 4;
			const points = thumb
				? [
						[-0.013, -0.027, -0.017, 13],
						[-0.024, -0.039, -0.03, 14],
						[-0.034, -0.056, -0.035, 12],
						[-0.042, -0.073, -0.031, 11],
						[-0.046, -0.084, -0.019, 10],
						[-0.045, -0.089, -0.007, 8],
						[-0.044, -0.09, -0.003, 1],
					]
				: [
						[0.012, -0.046, z, 10],
						[0.019, -0.063, z, 11],
						[0.018, -0.084, z, 10],
						[0.011, -0.104, z, 9.7],
						[-0.007, -0.113, z, 9.6],
						[-0.026, -0.108, z, 9],
						[-0.036, -0.093, z, 8],
						[-0.035, -0.084, z, 6],
						[-0.033, -0.081, z, 0.6],
					];
			const path = points.map(([x, y, z]) =>
				vector(x * sign, y + (i === 0 ? 0.003 : 0), z),
			);
			const begin = arrays.position.length / 3;
			path.forEach((p, j) => {
				const t = path[Math.min(path.length - 1, j + 1)]
					.clone()
					.sub(path[Math.max(0, j - 1)])
					.normalize();
				const a = vector(0, 0, 1).cross(t).normalize(),
					b = t.clone().cross(a);
				const id = bones.findIndex(
					(o) => o.name === side + digit + (j < 2 ? 1 : j < 4 ? 2 : 3),
				);
				for (let n = 0; n < rings; n++) {
					const u = n / rings,
						theta = Math.PI * 2 * u;
					const normal = a
						.clone()
						.multiplyScalar(Math.cos(theta))
						.addScaledVector(b, Math.sin(theta));
					const position = p
						.clone()
						.addScaledVector(
							normal,
							points[j][3] * 0.001 * (i === 0 ? 0.89 : 1),
						)
						.applyMatrix4(bind);
					arrays.position.push(...position.toArray());
					arrays.normal.push(...normal.toArray());
					arrays.tangent?.push(...t.toArray(), 1);
					arrays.uv.push(0.756 + u * 0.108, 0.272 + (0.183 * j) / path.length);
					arrays.skinIndex.push(id, hand, 0, 0);
					const w = j === 0 ? 0.31 : 1;
					arrays.skinWeight.push(w, 1 - w, 0, 0);
					if (j) {
						const a = begin + (j - 1) * rings + n,
							b = begin + (j - 1) * rings + ((n + 1) % rings);
						index.push(a, b, a + rings, b, b + rings, a + rings);
					}
				}
			});
			// Overlapping knuckle scales have a separate UV island, avoiding interpolation across atlas rows.
			if (!thumb && rings > 4)
				for (let j = 1; j <= 3; j++) {
					const a = path[j],
						b = path[j + 1],
						d = b.clone().sub(a).normalize();
					const face = vector(-d.y * sign, d.x * sign, 0).normalize(),
						start = arrays.position.length / 3;
					for (let k = 0; k < 2; k++)
						for (let l = -1; l <= 1; l++) {
							const pos = (k ? b : a)
								.clone()
								.addScaledVector(face, l === 0 ? 0.012 : 0.009)
								.addScaledVector(d, k ? 0.001 : -0.001);
							pos.z += l * 0.008;
							pos.applyMatrix4(bind);
							arrays.position.push(...pos.toArray());
							arrays.normal.push(...face.toArray());
							arrays.tangent?.push(...d.toArray(), 1);
							arrays.uv.push(0.805 + l * 0.028, 0.84 + 0.057 * k);
							arrays.skinIndex.push(
								bones.findIndex(
									(o) => o.name === side + digit + (j === 1 ? 1 : 2),
								),
								hand,
								0,
								0,
							);
							arrays.skinWeight.push(1, 0, 0, 0);
						}
					for (let l = 0; l < 2; l++) {
						const i = start + l;
						index.push(i, i + 1, i + 3, i + 1, i + 4, i + 3);
					}
				}
		}
	}
	for (const [k, attr] of Object.entries(atts))
		g.setAttribute(
			k,
			new T.BufferAttribute(
				new attr.array.constructor(arrays[k]),
				attr.itemSize,
				attr.normalized,
			),
		);
	g.setIndex(index);
}
