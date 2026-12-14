import * as T from "three";
// Solve the visible arm back from the authored prop. Preserve both original sword markers.
// No state is carried into the mixer, transition snapshots, or simulation.
export function fitPalm(root) {
	const get = (n) => root.getObjectByName(n),
		arm = get("RightArm"),
		elbow = get("RightForearm"),
		hand = get("RightHand"),
		grip = get("RightGrip"),
		socket = get("DrawnSocket"),
		contact = get("Hand_Grip_Contact"),
		sword = get("Sword");
	if (!get("RightIndex1") || !contact) return { restore() {}, apply() {} };
	const vector = () => new T.Vector3(),
		quaternion = () => new T.Quaternion(),
		matrix = () => new T.Matrix4();
	const saved = [arm, elbow, hand, grip].map((b) => ({
		b,
		p: vector(),
		q: quaternion(),
	}));
	const socketInverse = matrix().copy(socket.matrix).invert(),
		m = matrix(),
		dest = matrix();
	const pivot = vector(),
		wrist = vector(),
		pole = vector(),
		axis = vector(),
		goal = vector(),
		old = vector(),
		dir = vector(),
		u = vector(),
		v = vector(),
		tip = vector();
	const q = quaternion(),
		parent = quaternion(),
		target = quaternion(),
		turn = quaternion().setFromAxisAngle(vector().set(1, 0, 0), -Math.PI / 2);
	// In the V3 bind the first phalanges start at -57 mm, PIP at -83 mm.
	// The leather closes around a line parallel to local Z between the PIP and the thumb pad.
	const centre = vector().set(-0.011, -0.087, 0);
	let dirty = false,
		tracking = false;
	const authored = quaternion(),
		previous = quaternion(),
		radial = vector(),
		local = quaternion();
	const forward = vector().set(0, -1, 0);
	function restore() {
		if (!dirty) return;
		for (const { b, p, q } of saved) {
			b.position.copy(p);
			b.quaternion.copy(q);
		}
		dirty = false;
	}
	function aim(b, child, destination) {
		b.getWorldPosition(u);
		child.getWorldPosition(v).sub(u).normalize();
		dir.subVectors(destination, u).normalize();
		b.parent.getWorldQuaternion(parent);
		q.setFromUnitVectors(v, dir).multiply(parent).multiply(b.quaternion);
		b.quaternion.copy(parent.invert().multiply(q));
		b.updateWorldMatrix(false, true);
	}
	function apply(c, alpha, dt) {
		const frame = c.equip
			? c.armed
				? c.equip - alpha
				: 26 - c.equip + alpha
			: c.armed
				? 26
				: 0;
		const w = T.MathUtils.smootherstep(frame, 7, 16);
		if (!w) {
			tracking = false;
			if (import.meta.env.DEV) root.userData.wrap = 0;
			return;
		}
		for (const { b, p, q } of saved) {
			p.copy(b.position);
			q.copy(b.quaternion);
		}
		dirty = true;
		dest.copy(socket.matrixWorld);
		contact.getWorldPosition(tip);
		sword.getWorldQuaternion(target);
		// Rotate the fist around the cylindrical handle to follow forearm pronation.
		// Choose the radial direction closest to the elbow-to-contact vector.
		elbow.getWorldPosition(old);
		dir.subVectors(tip, old).applyQuaternion(q.copy(target).invert());
		// Search the rotational degree of freedom about the handle. Score positional
		// reach and the best attainable wrist flexion on the two-link elbow circle.
		arm.getWorldPosition(pivot);
		const upper = old.distanceTo(pivot),
			lower = hand.getWorldPosition(wrist).distanceTo(old);
		const roll = Math.atan2(dir.x, dir.z);
		// Use the actual blended socket, including the draw-to-idle crossfade.
		const seatedError = u
			.copy(contact.position)
			.applyQuaternion(socket.quaternion)
			.add(socket.position)
			.applyQuaternion(grip.quaternion)
			.add(grip.position)
			.distanceTo(centre);
		const carry =
			c.attack || /^Armed(Ready|Walk|Run)$/.test(root.userData.clip)
				? 1 - T.MathUtils.smootherstep(seatedError, 0.001, 0.032)
				: 0;
		const tilt = T.MathUtils.clamp(-dir.y * 1.7, -0.26, 0.26) * (1 - carry);
		hand.getWorldQuaternion(authored);
		let best = Infinity;
		for (let i = -16; i < 16; i++) {
			const angle = roll + (i * Math.PI) / 16;
			local
				.copy(target)
				.multiply(q.setFromAxisAngle(v.set(0, 1, 0), angle))
				.multiply(turn);
			local.multiply(q.setFromAxisAngle(v.set(1, 0, 0), tilt));
			radial.copy(forward).applyQuaternion(local);
			axis.copy(tip).sub(u.copy(centre).applyQuaternion(local)).sub(pivot);
			const d = axis.length(),
				reach = Math.max(0, d - upper - lower);
			const dot = axis.normalize().dot(radial);
			const cone = T.MathUtils.clamp(
				(lower * lower + d * d - upper * upper) /
					(2 * lower * Math.max(d, 0.001)),
				-1,
				1,
			);
			const flex = Math.abs(
				Math.acos(T.MathUtils.clamp(dot, -1, 1)) - Math.acos(cone),
			);
			const step = tracking ? previous.angleTo(local) : 0;
			const deviation = 1 - Math.cos(angle - roll);
			const score =
				carry * 5 * local.angleTo(authored) ** 2 +
				20000 * reach * reach +
				4 * Math.max(0, flex - 0.77) ** 2 +
				0.14 * flex * flex +
				(0.51 * step * step + 0.16 * deviation) +
				(c.equip ? 6 * Math.max(0, step - 0.54) ** 2 : 0);
			if (score < best) {
				best = score;
				parent.copy(local);
			}
		}
		target.copy(parent).slerp(authored, carry);
		hand.getWorldQuaternion(q);
		target.copy(q.slerp(target, w));
		if (tracking && w < 0.999)
			target.copy(previous.rotateTowards(target, Math.min(0.46, dt * 18)));
		previous.copy(target);
		tracking = true;
		goal.copy(centre).applyQuaternion(target);
		hand.getWorldPosition(wrist).lerp(v.subVectors(tip, goal), w);
		arm.getWorldPosition(pivot);
		elbow.getWorldPosition(old);
		const l1 = pivot.distanceTo(old),
			l2 = hand.getWorldPosition(v).distanceTo(old);
		axis.subVectors(wrist, pivot);
		let len = Math.max(0.002, axis.length());
		axis.normalize();
		if (len > l1 + l2) {
			// A limited forward shoulder glide covers near-extension without lengthening the bones.
			const slide = Math.min(0.026, len - l1 - l2 + 0.0001);
			arm.position.addScaledVector(
				u.copy(axis).applyQuaternion(arm.parent.getWorldQuaternion(q).invert()),
				slide,
			);
			pivot.addScaledVector(axis, slide);
			len -= slide;
			arm.updateWorldMatrix(false, true);
		}
		// A target elbow on the wrist ray minimizes wrist flexion on the reach circle.
		pole
			.subVectors(old, pivot)
			.lerp(
				u.set(0, l2, 0).applyQuaternion(target).add(wrist).sub(pivot),
				0.84 * w * (1 - carry),
			);
		pole.addScaledVector(axis, -pole.dot(axis));
		if (pole.lengthSq() < 1e-7)
			pole.set(1, 0, 0).applyQuaternion(root.quaternion).projectOnPlane(axis);
		const a = T.MathUtils.clamp(
			(l1 * l1 - l2 * l2 + len * len) / (2 * len),
			-l1,
			l1,
		);
		goal
			.copy(pivot)
			.addScaledVector(axis, a)
			.addScaledVector(
				pole.normalize(),
				Math.sqrt(Math.max(0, l1 * l1 - a * a)),
			);
		aim(arm, elbow, goal);
		aim(elbow, hand, wrist);
		elbow.getWorldQuaternion(parent);
		hand.quaternion.copy(parent.invert().multiply(target));
		hand.updateWorldMatrix(false, false);
		// Reconstruct the socket parent in the solved wrist frame. This also avoids double offsets on release.
		m.copy(hand.matrixWorld)
			.invert()
			.multiply(dest)
			.multiply(socketInverse)
			.decompose(grip.position, grip.quaternion, v);
		grip.updateWorldMatrix(false, true);
		if (import.meta.env.DEV) {
			root.userData.wrap = w;
			root.userData.palmMM =
				hand.localToWorld(u.copy(centre)).distanceTo(tip) * 1000;
			root.userData.socketMM =
				socket.getWorldPosition(u).distanceTo(v.setFromMatrixPosition(dest)) *
				1000;
			root.userData.flex =
				(Math.acos(
					T.MathUtils.clamp(
						u
							.set(0, -1, 0)
							.applyQuaternion(hand.quaternion)
							.dot(v.set(0, -1, 0)),
						-1,
						1,
					),
				) *
					180) /
				Math.PI;
			root.userData.wristAngle =
				(hand.quaternion.angleTo(q.identity()) * 180) / Math.PI;
		}
	}
	return { apply, restore };
}
