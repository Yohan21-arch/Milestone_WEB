import * as T from "three";
// Convert desired model-space limb directions to each joint's local frame.
// Save and undo the overlay around each mixer update, including unkeyed bones.
export function occupation(model, n) {
	const archery = n.duty === "archery";
	const joints = [
		"Spine",
		"Head",
		"LeftArm",
		"LeftForearm",
		"RightArm",
		"RightForearm",
	].map((name) => model.getObjectByName(name));
	const saved = joints.map(() => new T.Quaternion());
	const [spine, head, left, fore, right, elbow] = joints;
	const q = new T.Quaternion(),
		dir = new T.Vector3(),
		down = new T.Vector3(0, -1, 0);
	const leftHand = model.getObjectByName("LeftGrip"),
		rightHand = model.getObjectByName("RightGrip");
	let bow,
		string,
		weight = 0,
		inspection = 0,
		modified = false;
	if (archery) {
		const curve = new T.CatmullRomCurve3(
			[-1, -0.7, -0.25, 0, 0.25, 0.7, 1].map(
				(y) => new T.Vector3(0, 0.65 * y, 0.17 * y * y),
			),
		);
		bow = new T.Mesh(
			new T.TubeGeometry(curve, 20, 0.014, 6, false),
			new T.MeshStandardMaterial({ color: 0xa96830, roughness: 0.83 }),
		);
		const g = new T.BufferGeometry();
		g.setAttribute(
			"position",
			new T.Float32BufferAttribute(
				[0, -0.65, 0.17, 0, 0, 0.17, 0, 0.65, 0.17],
				3,
			),
		);
		string = new T.Line(g, new T.LineBasicMaterial({ color: 0xead9ac }));
		string.frustumCulled = false;
		bow.add(string);
		model.add(bow);
	}
	function aim(bone, x, y, z, w) {
		bone.parent.getWorldQuaternion(q).invert().multiply(model.quaternion);
		dir.set(x, y, z).normalize().applyQuaternion(q);
		bone.quaternion.slerp(q.setFromUnitVectors(down, dir), w);
	}
	function undo() {
		if (!modified) return;
		for (let i = 0; i < joints.length; i++) joints[i].quaternion.copy(saved[i]);
		modified = false;
	}
	function pose(dt, clip) {
		const t = n.phase,
			d = n.duty;
		const busy =
			n.moving ||
			n.state === "interacting" ||
			n.state === "facing" ||
			n.state === "returning";
		const watch = d === "watch" || d === "scout" || d === "survey";
		const hands =
			archery ||
			d === "crop" ||
			d === "bind" ||
			d === "stores" ||
			d === "rails" ||
			d === "inspect";
		const onDuty = watch || !n.night || t % 23 < 4;
		weight = T.MathUtils.damp(weight, !busy && onDuty ? 1 : 0, 7, dt);
		for (let i = 0; i < joints.length; i++) saved[i].copy(joints[i].quaternion);
		modified = true;
		const wave = 0.5 - 0.5 * Math.cos(t * 1.75);
		head.rotateY(weight * (watch ? 0.51 : 0.14) * Math.sin(t * 0.93));
		if (n.def.seated) spine.rotateX(0.07 + 0.045 * Math.sin(t * 1.3));
		inspection = T.MathUtils.damp(
			inspection,
			clip === "RestTool" || (d === "market" && clip === "Idle") ? 1 : 0,
			10,
			dt,
		);
		head.rotateX(0.18 * weight * wave * inspection);
		if (hands && weight > 0.002) {
			const deep = d === "crop" || d === "bind";
			const bend = archery
				? 0
				: weight * (deep ? 0.27 + 0.48 * wave : 0.1 + 0.23 * wave);
			spine.rotateX(bend);
			head.rotateX(bend * 0.48);
			if (archery) {
				const u = t % 4.8;
				const draw =
					T.MathUtils.smoothstep(u, 0.45, 2.1) *
					(1 - T.MathUtils.smoothstep(u, 3.45, 4.6));
				const raise = 0.22 + 0.78 * draw;
				aim(left, -0.15, raise - 1, -0.95, weight);
				aim(fore, 0.18, raise - 0.85, -1, weight);
				aim(right, 0.86, 0.72 * raise - 0.84, -0.85 + 0.95 * draw, weight);
				aim(elbow, -0.95, 0.48, -0.99 + draw * 0.65, weight);
			} else {
				const reach = weight * (0.66 + 0.32 * wave);
				aim(right, 0.15, -0.8, -0.8, reach);
				aim(elbow, -0.54, deep ? -0.4 : 0.14, -0.88, reach);
				aim(left, -0.21, -0.91, -0.55, weight * 0.68);
				aim(fore, 0.44, -0.08, -1, weight * 0.77);
			}
		}
		if (bow) {
			leftHand.getWorldPosition(dir);
			bow.position.copy(model.worldToLocal(dir));
			bow.rotation.x = 0.61 * (1 - weight);
			rightHand.getWorldPosition(dir);
			bow.worldToLocal(dir);
			const p = string.geometry.attributes.position;
			p.setXYZ(
				1,
				dir.x * weight,
				dir.y * weight,
				0.17 + (Math.max(0.17, dir.z) - 0.17) * weight,
			);
			p.needsUpdate = true;
		}
	}
	return {
		undo,
		pose,
		close() {
			if (bow) {
				bow.removeFromParent();
				for (const o of [bow, string]) {
					o.geometry.dispose();
					o.material.dispose();
				}
			}
		},
	};
}
