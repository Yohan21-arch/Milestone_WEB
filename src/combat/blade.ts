import paths from "./blade-samples.json" with { type: "json" };
export const combatClips = {
	slash: "CutIn",
	reverse: "CutOut",
	finish: "Drive",
	gap: "Overhead",
	interrupt: "QuickPoint",
} as const;
type Vec = { x: number; y: number; z: number };
type Target = { x: number; z: number; yaw: number };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// Transform the rigid blade into the target's local frame. Test its length against
// torso and head volumes, including intermediate poses during a fast crossing.
export function bladeContact(
	id: keyof typeof combatClips,
	age: number,
	previous: Vec,
	current: Vec,
	facing: number,
	w: Target,
	ground: number,
	out?: Vec,
	pitch = 0,
	volumes = [
		[0.6, 0.02, 0.24, 0.35, 0.61],
		[0.84, -0.6, 0.2, 0.23, 0.32],
	],
	prior: Target = w,
	previousGround = ground,
) {
	const path = paths[combatClips[id]],
		now = path[Math.min(age, path.length - 1)],
		last = path[Math.max(0, Math.min(age - 1, path.length - 1))];
	const sn = Math.sin(facing),
		cs = Math.cos(facing);
	const turn = Math.atan2(
		Math.sin(w.yaw - prior.yaw),
		Math.cos(w.yaw - prior.yaw),
	);
	const cp = Math.cos(pitch),
		sp = Math.sin(pitch);
	// The visual spine rotates around the same sampled pivot in character space.
	function endpoint(
		j: number,
		u: number,
		ws: number,
		wc: number,
		wx: number,
		wz: number,
		floor: number,
	) {
		const x = mix(last[j][0], now[j][0], u);
		const py = mix(last[2][1], now[2][1], u),
			pz = mix(last[2][2], now[2][2], u);
		const dy = mix(last[j][1], now[j][1], u) - py,
			dzLocal = mix(last[j][2], now[j][2], u) - pz;
		const y = py + cp * dy - sp * dzLocal,
			z = pz + sp * dy + cp * dzLocal;
		const dx = mix(previous.x, current.x, u) + cs * x + sn * z - wx;
		const dz = mix(previous.z, current.z, u) - sn * x + cs * z - wz;
		return [
			wc * dx - ws * dz,
			mix(previous.y, current.y, u) - 0.9 + y - floor,
			ws * dx + wc * dz,
		];
	}
	for (const u of [0, 0.25, 0.5, 0.75, 1]) {
		const yaw = prior.yaw + turn * u,
			ws = Math.sin(yaw),
			wc = Math.cos(yaw),
			wx = mix(prior.x, w.x, u),
			wz = mix(prior.z, w.z, u),
			floor = mix(previousGround, ground, u);
		const base = endpoint(0, u, ws, wc, wx, wz, floor),
			tip = endpoint(1, u, ws, wc, wx, wz, floor);
		// Trail_Base is 0.30 m along the blade. Extend to just past the guard.
		for (let k = 0; k < 3; k++) base[k] += (base[k] - tip[k]) * 0.46;
		for (const [y, z, rx, ry, rz] of volumes) {
			const x0 = base[0] / rx,
				y0 = (base[1] - y) / ry,
				z0 = (base[2] - z) / rz;
			const dx = (tip[0] - base[0]) / rx,
				dy = (tip[1] - base[1]) / ry,
				dz = (tip[2] - base[2]) / rz;
			const t = Math.min(
				1,
				Math.max(
					0,
					-(x0 * dx + y0 * dy + z0 * dz) / (dx * dx + dy * dy + dz * dz || 1),
				),
			);
			if ((x0 + t * dx) ** 2 + (y0 + t * dy) ** 2 + (z0 + t * dz) ** 2 <= 1) {
				if (out) {
					const lx = base[0] + t * (tip[0] - base[0]),
						lz = base[2] + t * (tip[2] - base[2]);
					out.x = wx + wc * lx + ws * lz;
					out.z = wz - ws * lx + wc * lz;
					out.y = floor + base[1] + t * (tip[1] - base[1]);
				}
				return true;
			}
		}
	}
	return false;
}
