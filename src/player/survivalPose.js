import * as T from "three";
import { potion } from "../combat/survival.ts";
import { campStool } from "../npc/stool.js";

// Sample the hunters' Seated clip without importing civilian bind lengths or sockets.
export function survivalPose(actor, clip) {
	const { root, model } = actor;
	const bone = (name) => model.getObjectByName(name);
	const seat = campStool();
	const tracks = [];
	for (const t of clip?.tracks ?? []) {
		const [name, key] = t.name.split(".");
		if (
			key !== "quaternion" ||
			!bone(name) ||
			!/^(Hips|Spine|Head|(Left|Right)(Arm|Forearm|Foot|Shin|Thigh))$/.test(
				name,
			)
		)
			continue;
		tracks.push({ node: bone(name), sample: t.createInterpolant() });
	}
	const flask = new T.Group();
	flask.name = "Health potion";
	const body = new T.Mesh(
		new T.LatheGeometry(
			[
				[0, -0.066],
				[0.032, -0.06],
				[0.046, -0.03],
				[0.048, 0.006],
				[0.04, 0.025],
				[0.017, 0.052],
				[0.017, 0.081],
				[0, 0.081],
			].map(([r, y]) => new T.Vector2(r, y)),
			12,
		),
		new T.MeshStandardMaterial({ color: 0xb22224, roughness: 0.28 }),
	);
	const lip = new T.Mesh(
		new T.CylinderGeometry(0.023, 0.021, 0.015, 12),
		new T.MeshStandardMaterial({
			color: 0xe4ad50,
			metalness: 0.55,
			roughness: 0.38,
		}),
	);
	lip.position.y = 0.075;
	flask.add(body, lip);
	root.add(seat, flask);
	const arm = bone("LeftArm"),
		elbow = bone("LeftForearm"),
		hand = bone("LeftHand"),
		head = bone("Head");
	const q = new T.Quaternion(),
		inv = new T.Quaternion(),
		axis = new T.Vector3(),
		goal = new T.Vector3();
	const shoulder = new T.Vector3(),
		target = new T.Vector3(),
		line = new T.Vector3(),
		pole = new T.Vector3(),
		mid = new T.Vector3();
	let sit = 0;
	function reset() {
		sit = 0;
		flask.visible = seat.visible = false;
	}
	reset();
	function aim(joint, end, point, k) {
		joint.getWorldPosition(axis);
		goal.subVectors(point, axis).normalize();
		end.getWorldPosition(mid).sub(axis).normalize();
		joint.parent.getWorldQuaternion(inv).invert();
		q.setFromUnitVectors(
			mid.applyQuaternion(inv),
			goal.applyQuaternion(inv),
		).multiply(joint.quaternion);
		joint.quaternion.slerp(q, k);
	}
	function apply(c, dt) {
		if (c.attack || c.hurt || !c.health) sit = 0;
		sit = T.MathUtils.clamp(sit + dt * (c.resting ? 2.35 : -4.6), 0, 1);
		seat.visible = sit > 0.12;
		if (sit) {
			const k = T.MathUtils.smootherstep(sit, 0, 1);
			seat.rotation.y = model.rotation.y;
			const hips = bone("Hips");
			hips.position.y = T.MathUtils.lerp(hips.position.y, 0.518, k);
			for (const { node, sample } of tracks) {
				if (
					c.armed &&
					(node.name === "RightArm" || node.name === "RightForearm")
				)
					continue;
				node.quaternion.slerp(
					q.fromArray(sample.evaluate((c.resting / 60) % clip.duration)),
					k,
				);
			}
			// Let the belt pivot as the pelvis lowers, so the sheath clears the ground.
			bone("Scabbard")?.rotateX(-0.47 * k);
			if (c.armed) bone("RightArm").rotateZ(0.36 * k);
		}
		flask.visible = !!c.drinking;
		if (!flask.visible) return;
		const u = 1 - c.drinking / potion.duration;
		const k =
			T.MathUtils.smootherstep(u, 0, 0.39) *
			(1 - T.MathUtils.smootherstep(u, 0.71, 1));
		head.rotateX(0.24 * k);
		arm.getWorldPosition(shoulder);
		// Solve a bent elbow from the animated shoulder to the lower edge of the visor.
		target
			.set(-0.071, -0.032, -0.223)
			.applyQuaternion(model.quaternion)
			.add(head.getWorldPosition(mid));
		line.subVectors(target, shoulder);
		const a = elbow.position.length(),
			b = hand.position.length(),
			d = T.MathUtils.clamp(line.length(), 0.09, a + b - 0.01);
		line.normalize();
		pole.set(-0.46, -1, -0.15).applyQuaternion(model.quaternion);
		pole.addScaledVector(line, -pole.dot(line)).normalize();
		const along = (d * d + a * a - b * b) / (2 * d);
		goal
			.copy(shoulder)
			.addScaledVector(line, along)
			.addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
		const bend = pole.copy(goal);
		aim(arm, elbow, bend, k);
		aim(elbow, hand, target, k);
		hand.getWorldPosition(mid);
		// Keep the bottle in the free hand. Never touch the sword chain.
		goal.set(0, -0.072, 0).applyQuaternion(hand.getWorldQuaternion(q));
		root.worldToLocal(flask.position.copy(mid).add(goal));
		flask.quaternion.copy(model.quaternion);
		flask.rotateX(k * 1.86);
		flask.rotateZ(-0.35 * k);
		flask.scale.setScalar(
			0.001 + 0.999 * T.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.08),
		);
	}
	return {
		apply,
		reset,
		close() {
			for (const obj of [seat, body, lip]) {
				obj.material.dispose();
				obj.geometry.dispose();
			}
			seat.removeFromParent();
			flask.removeFromParent();
		},
	};
}
