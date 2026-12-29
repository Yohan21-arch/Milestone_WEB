import * as T from "three";
// Presentation only. Apply over the live mixer sample before IK and transition fades.
export function readiness(model) {
	const bone = (n) => model.getObjectByName(n);
	const fitted = !!bone("Chest");
	const hips = bone("Hips"),
		spine = bone("Spine"),
		head = bone("Head"),
		right = bone("RightArm"),
		fore = bone("RightForearm"),
		hand = bone("RightHand"),
		socket = bone("DrawnSocket");
	const left = bone("LeftArm"),
		elbow = bone("LeftForearm"),
		hem = bone("Hem"),
		mantle = bone("Mantle");
	const angles = new T.Euler(),
		q = new T.Quaternion(),
		parent = new T.Quaternion(),
		goal = new T.Vector3(),
		aim = new T.Vector3();
	const { smoothstep, damp } = T.MathUtils;
	function blend(b, x, y, z, k) {
		b.quaternion.slerp(q.setFromEuler(angles.set(x, y, z)), k);
	}
	const grip = bone("RightGrip"),
		contact = bone("Hand_Grip_Contact");
	const seated = new T.Quaternion().setFromAxisAngle(
		new T.Vector3(1, 0, 0),
		Math.PI / 2,
	);
	const centre = new T.Vector3(-0.011, -0.087, 0);
	let intent = 0,
		linger = 0;
	function activity(c, dt) {
		if (c.attack || c.guard || c.hurt || c.broken) linger = 2.25;
		else linger = Math.max(0, linger - dt);
		if (!c.armed) linger = 0;
		const t = c.armed
			? Math.max(
					smoothstep(linger, 0, 0.76),
					1 - smoothstep(c.threatDistance ?? 100, 4.5, 8),
				)
			: 0;
		intent = damp(intent, t, t > intent ? 10 : 5, dt);
		return intent;
	}
	function apply(seconds, phase, armed, gait) {
		const { Idle, Walk, Run, Sprint } = gait.weights;
		const a = intent,
			k = armed * (Idle + Walk * 0.83 + Run * 0.14 + Sprint * 0.08);
		const breath = Math.sin(seconds * 2.07),
			step = Math.sin(phase * 2 * Math.PI) * Walk,
			settle = Math.sin(seconds * 1.17);
		const shift = 0.013 * settle + 0.012 * step;
		const soft = Idle * (1 - armed);
		hips.position.x += soft * (0.017 + 0.009 * settle);
		hips.position.y += soft * (-0.012 + 0.003 * breath);
		hips.rotateY(-0.067 * soft);
		spine.rotateY(0.043 * soft);
		spine.rotateZ(-0.029 * soft);
		spine.rotateX((-0.027 + 0.012 * breath) * soft);
		head.rotateX((0.031 - 0.009 * breath) * soft);
		head.rotateY((0.025 + 0.025 * settle) * soft);
		right.rotateZ(-0.042 * soft);
		left.rotateZ(0.048 * soft);
		fore.rotateX(0.074 * soft);
		elbow.rotateX(0.115 * soft);
		if (armed > 0.001) {
			// Keep the Mixamo run swing. Reduce the frozen twist and lower the free elbow at low speed.
			blend(
				hips,
				-0.04 - 0.07 * a,
				-0.18 - 0.23 * a + 0.058 * step,
				0.016 * settle,
				k,
			);
			blend(
				spine,
				-0.062 - 0.073 * a + 0.012 * breath,
				0.092 + 0.063 * a - 0.1 * step,
				-0.025 - 0.025 * a,
				k,
			);
			blend(
				head,
				0.096 + 0.1 * a - 0.012 * breath,
				0.088 + 0.159 * a + 0.037 * step,
				0.017,
				k,
			);
			blend(
				right,
				0.18 + 0.28 * a + 0.085 * step,
				0.32 + 0.2 * a,
				0.24 + 0.15 * a,
				k,
			);
			blend(
				fore,
				0.6 + 0.56 * a + 0.027 * breath,
				-0.13 + 0.12 * a,
				0.12 + 0.21 * a,
				k,
			);
			blend(left, -0.05 + 0.14 * a - 0.31 * step, -0.08, -0.19 - 0.22 * a, k);
			blend(elbow, 0.43 + 0.72 * a + 0.11 * step, 0.02, -0.1 - 0.2 * a, k);
			hips.position.y +=
				armed * Idle * (0.864 - 0.052 * a + 0.005 * breath - hips.position.y);
			hips.position.x += armed * Idle * (shift - 0.02 * a);
			// Align the grip by rotating the wrist, never by moving the prop off the socket.
			socket.updateWorldMatrix(true, false);
			aim.set(0, -1, 0).applyQuaternion(socket.getWorldQuaternion(q));
			goal
				.set(
					0.38 - 0.53 * a + 0.04 * step,
					-0.345 + 0.84 * a + 0.035 * breath,
					-0.96,
				)
				.normalize()
				.applyQuaternion(model.quaternion);
			hand.parent.getWorldQuaternion(parent);
			q.setFromUnitVectors(aim, goal)
				.multiply(parent)
				.multiply(hand.quaternion)
				.premultiply(parent.invert());
			hand.quaternion.slerp(q, k);
			// In relaxed carry, lead from the elbow and wrist. Seat the socket in
			// the closed hand before the transition fade and the equipment pass.
			carryArm(armed, a, breath, phase, gait.weights);
		}
		// Keep a little space behind the belt. The authored Mantle and Hem remain the only cloth joints.
		mantle.rotateX(-0.035 - 0.035 * armed);
		hem.rotateX(
			-0.065 -
				0.06 * armed -
				(fitted ? 0.014 : 0.075) * Sprint -
				(fitted ? 0.01 : 0.035) * Run,
		);
		hem.rotateZ(
			0.033 * armed + 0.022 * Math.sin(phase * 2 * Math.PI) * (1 - Idle),
		);
	}
	function carryArm(armed, a, breath, phase, { Idle, Walk, Run, Sprint }) {
		const travel = Walk + Run + Sprint;
		const carry = fitted && contact ? armed * (Idle + travel) : 0;
		if (carry > 0) {
			// Keep the carrying elbow under the shoulder and share swing between
			// upper arm and elbow. Wrist and grip remain in the same local frame.
			const ready = a * Idle;
			const stride = phase * 2 * Math.PI;
			const swing =
				Math.sin(stride) * (0.15 * Walk + 0.235 * Run + 0.29 * Sprint);
			const pace = 0.32 * Walk + Run + 1.16 * Sprint;
			blend(
				right,
				-0.19 + 0.009 * breath - 0.065 * pace + swing + 0.19 * ready,
				-0.27 - 0.055 * travel + 0.39 * ready,
				0.19 + 0.034 * pace + 0.052 * ready,
				carry,
			);
			blend(
				fore,
				0.34 +
					0.015 * breath +
					0.34 * pace +
					0.53 * ready -
					0.39 * swing +
					0.05 * pace * Math.cos(stride),
				-0.08 + 0.13 * ready,
				-0.015 - 0.08 * ready,
				carry,
			);
			blend(
				hand,
				-0.32 + 0.105 * pace + 0.14 * ready,
				-0.1 + 0.17 * ready,
				0.012,
				carry,
			);
			q.copy(seated).multiply(parent.copy(socket.quaternion).invert());
			goal
				.copy(contact.position)
				.applyQuaternion(socket.quaternion)
				.add(socket.position)
				.applyQuaternion(q);
			grip.position.lerp(aim.copy(centre).sub(goal), carry);
			grip.quaternion.slerp(q, carry);
		}
	}
	function recover(weight) {
		carryArm(weight, 1, 0, 0, { Idle: 1, Walk: 0, Run: 0, Sprint: 0 });
	}
	return {
		activity,
		apply,
		recover,
		reset() {
			intent = linger = 0;
		},
	};
}
