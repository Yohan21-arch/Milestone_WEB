import { Quaternion, Vector3 } from "three";

// Split in local space and compensate the next translation. The original joint
// centre and orientation are conserved at each endpoint, including the grips.
export const chains = [
	["Spine", "Chest", [0, 0.238, 0], 0.61],
	["Head", "Neck", [0, 0.261, 0.003], 0.43],
	["LeftArm", "LeftClavicle", [-0.059, 0.191, 0.008], 0.15],
	["RightArm", "RightClavicle", [0.059, 0.191, 0.008], 0.15],
];
export const digits = ["Little", "Ring", "Middle", "Index", "Thumb"];
export const sides = ["Left", "Right"];
export function articulation(model) {
	const get = (n) => model.getObjectByName(n);
	if (!get("Chest")) return () => {};
	const pairs = chains.map(([name, extra, , fraction]) => {
		const base = get(name),
			joint = get(extra),
			chest = name === "Spine";
		const moving = chest ? joint : base;
		const rest = moving.position.clone();
		return { base, joint, rest, fraction, chest };
	});
	const fitted = get("Chest").position.y > 0.23;
	const inverse = new Quaternion(),
		original = new Quaternion();
	const limbs = sides.map((side) => ({
		collar: get(side + "Clavicle"),
		elbow: get(side + "Forearm"),
		fore: get(side + "ForearmTwist"),
		hand: get(side + "Hand"),
		thigh: get(side + "Thigh"),
		roll: get(side + "ThighTwist"),
		upper: get(side + "Arm"),
		plate: get(side + "Pauldron"),
		toe: get(side + "Toe"),
		wing: get(side + "Cape"),
		fan: get(side + "HipFold"),
		sign: side === "Left" ? -1 : 1,
		fingers: digits.flatMap((d, i) =>
			[1, 2, 3].map((k) => ({ bone: get(side + d + k), i, k })),
		),
	}));
	const up = new Vector3(0, 1, 0);
	function twist(target, q, fraction) {
		const angle = 2 * Math.atan2(q.y * Math.sign(q.w), Math.abs(q.w));
		target.quaternion.setFromAxisAngle(
			up,
			Math.max(-1.5, Math.min(1.5, angle)) * fraction,
		);
	}
	const hem = get("Hem"),
		identity = new Quaternion();
	return function distribute(grip = 0, restore = false) {
		for (const { base, joint, rest, fraction, chest } of pairs) {
			if (restore) {
				if (chest) base.quaternion.multiply(joint.quaternion);
				else base.quaternion.premultiply(joint.quaternion);
				joint.quaternion.identity();
				(chest ? joint : base).position.copy(rest);
				continue;
			}
			original.copy(base.quaternion).normalize();
			joint.quaternion.identity().slerp(original, fraction);
			inverse.copy(joint.quaternion).invert();
			base.quaternion.multiplyQuaternions(inverse, original);
			if (chest) joint.position.copy(rest).applyQuaternion(joint.quaternion);
			else base.position.copy(rest).applyQuaternion(inverse);
		}
		if (restore) return;
		for (const l of limbs) {
			if (fitted) {
				// Shoulder centres are 4 mm medial and 17 mm above the original bind.
				// Shift the elbow in the rotated arm frame to preserve the hand path.
				inverse.copy(l.collar.quaternion).multiply(l.upper.quaternion).invert();
				l.elbow.position
					.set(0.004 * l.sign, -0.017, 0)
					.applyQuaternion(inverse);
				l.elbow.position.y -= 0.301;
			}
			twist(l.fore, l.hand.quaternion, 0.42);
			twist(l.roll, l.thigh.quaternion, -0.34);
			l.fan.quaternion.identity().slerp(l.thigh.quaternion, 0.24);
			l.plate.quaternion
				.copy(l.upper.quaternion)
				.invert()
				.slerp(identity, fitted ? 0.73 : 0.8);
			l.wing.rotation.set(
				(fitted ? 0.23 : 0.14) * hem.quaternion.x,
				l.sign * 0.115 * hem.quaternion.x,
				0.095 * hem.quaternion.z,
			);
			const hold=l.sign>0?grip:0
            for(const {bone,i,k} of l.fingers){
                const curl=Math.min(1,hold*(1+.08*(3-i)))
                if(i===4)bone.rotation.set(.07*(1-hold),l.sign*.14*(1-hold),l.sign*.09*(1-hold))
                else bone.rotation.set((i-1.5)*.039*(1-curl),0,l.sign*((1-curl)*[0,.115,.28,.42][k]-.007*(3-i)*curl))
            }
		}
	};
}
// Bake files carry the split rotations. Recompose the original mixer input once
// at load, before readiness, fixed phase fades, foot planting and live re-split.
export function prepareMotion(g) {
	const chest = g.scene.getObjectByName("Chest");
	if (!chest) return;
	const q = new Quaternion(),
		r = new Quaternion();
	for (const clip of g.animations) {
		const tracks = new Map(clip.tracks.map((t) => [t.name, t]));
		const remove = new Set();
		for (const [base, extra] of chains) {
			const a = tracks.get(base + ".quaternion"),
				b = tracks.get(extra + ".quaternion");
			if (!a || !b || a.values.length !== b.values.length)
				throw Error("Invalid split " + clip.name);
			for (let i = 0; i < a.values.length; i += 4) {
				q.fromArray(a.values, i);
				r.fromArray(b.values, i);
				if (base === "Spine") q.multiply(r);
				else q.premultiply(r);
				q.normalize().toArray(a.values, i);
			}
			remove.add(b.name);
			remove.add((base === "Spine" ? extra : base) + ".position");
		}
		// These joints are re-evaluated after the live stance and foot targets.
		// Keep their baked channels in the portable GLB for offline players.
		const secondary =
			/^(Left|Right)(ForearmTwist|ThighTwist|HipFold|Pauldron|Cape|(Index|Middle|Ring|Little|Thumb)[123])\.quaternion$/;
		clip.tracks = clip.tracks.filter(
			(t) => !remove.has(t.name) && !secondary.test(t.name),
		);
	}
}
