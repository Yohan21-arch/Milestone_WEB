import { half, side } from "./bounds.ts";
import { river } from "./region.js";
import { bridge, routes } from "./routes.js";
function ease(v: number) {
	const u = Math.max(0, Math.min(1, v));
	return u * u * (3 - 2 * u);
}
// Relax a common surface across all junctions. Fix the centre of occupied pads,
// feather the shoulders and retain the original relief beyond the road verge.
export function grade(
	field: Float32Array,
	pads: number[][],
	edge: (x: number, z: number) => number,
) {
	const active: number[] = [],
		mobility = new Float32Array(field.length);
	for (let z = -half; z <= half; z++)
		for (let x = -half; x <= half; x++) {
			const k = (z + half) * side + x + half,
				gap = edge(x, z);
			const d = Math.abs(x - river(z)),
				ford = ease((9 - Math.abs(z + 122)) / 6);
			let y = field[k],
				rate = ease((11 - gap) / 10);
			if (rate)
				for (const [a, b, u, v] of pads) {
					const distance = Math.max(
						Math.abs(x - a) - u + 0.6,
						Math.abs(z - b) - v + 0.6,
					);
					if (distance < 3) rate = Math.min(rate, ease(distance / 3));
				}
			// Keep the existing downhill combat pocket east of the village spine.
			rate *= ease((Math.hypot(x - 12, z - 15.23) - 5) / 4);
			if (d < 19) {
				const width =
					4.9 + 0.48 * Math.sin(0.117 * z) + 0.29 * Math.sin(0.237 * z + 0.6);
				const rise = ease((d - width + 2.6) / 5.5);
				const bed = -1.68 + 0.08 * Math.cos(0.23 * z) + 1.57 * rise;
				y += (bed - y) * ease((19 - d) / 12);
				// A stony submerged shelf with a continuous, shallow thread of moving water.
				y +=
					(-1.1 + 0.09 * ease(d / 5) + 0.58 * ease((d - 4) / 5) - y) *
					ford *
					ease((15 - d) / 6);
				rate *= ease((d - 5) / 6);
			}
			const along = Math.abs(x - bridge.x),
				across = Math.abs(z - bridge.z);
			if (along < 24 && across < 13) {
				// Abutment shelves meet the underside at each end. The channel passes below.
				const weight = ease((10 - across) / 6) * ease((20 - along) / 10);
				const target =
					-1.65 + (bridge.deck - 0.015 + 1.65) * ease((along - 4) / 6);
				y += (target - y) * weight;
				rate *= 1 - weight;
			}
			if (d > 6 && d < 10) y = Math.max(y, -1.12 + 0.22 * (d - 6));
			if (d < 6 && across < 14 && along < 14)
				y = Math.min(y, -1.4 + 1.7 * ease((d - 2) / 4));
			field[k] = y;
			if (rate > 0) {
				active.push(k);
				mobility[k] = rate;
			}
		}
	const temp = field.slice();
	const constrained = active.filter(
		(i) =>
			edge((i % side) - half, Math.floor(i / side) - half) < 2.4 &&
			!(
				Math.abs((i % side) - half - bridge.x) < 10 &&
				Math.abs(Math.floor(i / side) - half - bridge.z) < 11
			),
	);
	const offsets = [1, side, side - 1, side + 1, -1, -side, 1 - side, -1 - side];
	for (let pass = 0; pass < 255; pass++) {
		if (pass < 145)
			for (const i of active) {
				const mean =
					(field[i - 1] + field[i + 1] + field[i - side] + field[i + side]) *
					0.25;
				temp[i] =
					field[i] + (pass < 80 ? 0.96 : 0.1) * mobility[i] * (mean - field[i]);
			}
		if (pass < 145) for (const i of active) field[i] = temp[i];
		// Limit local grade on mobile samples while allowing steeper shoulders.
		for (const i of constrained)
			for (let j0 = (pass % 2) * 4; j0 < (pass % 2) * 4 + 4; j0++) {
				const offset = offsets[j0],
					j = i + offset,
					delta = field[i] - field[j];
				const cap = j0 % 4 < 2 ? 0.113 : 0.16;
				if (
					Math.abs(delta) <= cap ||
					(!mobility[j] && Math.abs((i % side) - half - bridge.x) < 10)
				)
					continue;
				const move =
					((delta - Math.sign(delta) * cap) * 0.96) /
					(mobility[i] + mobility[j]);
				field[i] -= mobility[i] * move;
				field[j] += mobility[j] * move;
			}
	}
	// Reconcile shoulder cuts into the surrounding slope, including occupied pad edges.
	for (let pass = 0; pass < 14; pass++) {
		for (const i of active) {
			const mean =
				(field[i - 1] + field[i + 1] + field[i - side] + field[i + side]) *
				0.25;
			const amount = pass < 4 ? 0.82 : 0.42;
			temp[i] = field[i] + amount * mobility[i] * (mean - field[i]);
		}
		for (const i of active) field[i] = temp[i];
	}
	// Bench the carriageway about its centre line. At junctions, combine the
	// profiles of all touching routes rather than cutting one across another.
	const weight = new Float32Array(field.length);
	temp.fill(0);
	function interpolate(x: number, z: number) {
		const a = Math.floor(x),
			b = Math.floor(z),
			u = x - a,
			v = z - b,
			k = (b + half) * side + a + half;
		return (
			(1 - v) * ((1 - u) * field[k] + u * field[k + 1]) +
			v * ((1 - u) * field[k + side] + u * field[k + side + 1])
		);
	}
	for (const { points, width } of routes)
		for (let j = 1; j < points.length; j++) {
			const [x, z] = points[j - 1],
				dx = points[j][0] - x,
				dz = points[j][1] - z;
			const len = Math.hypot(dx, dz),
				n = Math.ceil(len * 2),
				radius = width / 2 + 3;
			for (let sample = 0; sample < n; sample++) {
				const a = x + (dx * (sample + 0.5)) / n,
					b = z + (dz * (sample + 0.5)) / n;
				if (Math.abs(a - bridge.x) < 13 && Math.abs(b - bridge.z) < 6) continue;
				const target = interpolate(a, b);
				for (let v = Math.ceil(b - radius); v <= b + radius; v++)
					for (let u = Math.ceil(a - radius); u <= a + radius; u++) {
						const i = (v + half) * side + u + half;
						if (!mobility[i]) continue;
						const along = ((u - a) * dx + (v - b) * dz) / len;
						const lateral = Math.abs(((u - a) * dz - (v - b) * dx) / len);
						const w =
							(ease((radius - lateral) / 2.7) *
								ease(1 - Math.abs(along) / 2.1) *
								len) /
							n /
							(1 + lateral * lateral);
						temp[i] += target * w;
						weight[i] += w;
					}
			}
		}
	for (const i of active) {
		const w = weight[i];
		if (!w) continue;
		const x = (i % side) - half,
			z = Math.floor(i / side) - half;
		const bank = ease((Math.abs(x - river(z)) - 7) / 7);
		let blend = bank * ease((Math.hypot(x - 12, z - 15.23) - 5) / 4);
		for (const [a, b, u, v] of pads) {
			const gap = Math.max(Math.abs(x - a) - u, Math.abs(z - b) - v);
			if (gap < 1.2) blend = Math.min(blend, ease((gap + 1) / 2.2));
		}
		field[i] +=
			(temp[i] / w - field[i]) *
			0.91 *
			blend *
			ease((3 - edge(x, z)) / 2.7) *
			ease(w / 0.05) *
			ease((Math.hypot(x - bridge.x, z - bridge.z) - 13) / 9);
	}
	// Keep the wet ribbon buried at both edges, even beside oblique abutments.
	for (let z = -half; z <= half; z++)
		for (let x = Math.floor(river(z)) - 18; x <= river(z) + 18; x++) {
			const i = (z + half) * side + x + half;
			const bank = Math.abs(x - river(z));
			if (bank > 6)
				field[i] = Math.max(field[i], -1.14 + 0.27 * Math.min(2.8, bank - 6));
		}
	for (let n = 0; n < 8; n++)
		for (let z = -half; z <= half; z++)
			for (let x = Math.floor(river(z)) - 22; x <= river(z) + 22; x++) {
				if (Math.abs(x - river(z)) < 9 || edge(x, z) < 0.1) continue;
				const i = (z + half) * side + x + half;
				const a = field[i - 1],
					b = field[i + 1],
					c = field[z === half ? i : i + side],
					d = field[z === -half ? i : i - side];
				field[i] = Math.max(
					Math.max(a, b, c, d) - 1.05,
					Math.min(field[i], Math.min(a, b, c, d) + 1.05),
				);
			}
}
