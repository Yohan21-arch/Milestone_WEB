import * as T from "three";
import { actor } from "./labActors.js";
import { adapter } from "./rider.js";
import { walkingHeight as ground } from "../world/land.ts";

export const hasRider = typeof adapter === "function";

// Authored in-place rates in metres per second, from the 018 manifest.
const stride = { Walk: 1.62, Trot: 3.82, Canter: 6.16, Gallop: 9.35 };
function clip(h) {
	if (h.mode === "mount") return "Mount_Left";
	if (h.mode === "dismount") return "Dismount_Left";
	if (h.speed > 8.5) return "Gallop";
	if (h.speed > 4.9) return "Canter";
	if (h.speed > 2.65) return "Trot";
	if (h.speed > 0.1) return "Walk";
	if (Math.abs(h.turn) > 0.24) return h.turn > 0 ? "Turn_Left" : "Turn_Right";
	return h.mode === "ride" ? "Mounted_Idle" : "Idle";
}
export function basil(scene, hero, ride, contactTex) {
	const horse = actor("horse"),
		{ root, actions, mixer } = horse,
		h = ride.h;
	root.name = "Basil";
	const seat = adapter(root, hero.model);
	const bind = hero.parts[0].skeleton.bones.map((b) => [
		b,
		b.position.clone(),
		b.quaternion.clone(),
	]);
	const point = new T.Vector3();
	const label = document.createElement("div");
	label.className = "resident-label";
	label.textContent = root.name;
	label.hidden = true;
	label.style.transform = "translate(-50%,-100%)";
	document.body.append(label);
	const shadow = new T.Mesh(
		new T.PlaneGeometry(1.55, 3.3).rotateX(-Math.PI / 2),
		new T.MeshBasicMaterial({
			map: contactTex,
			transparent: true,
			depthWrite: false,
			color: 0x291b19,
			opacity: 0.58,
		}),
	);
	shadow.position.y = 0.035;
	root.add(shadow);
	scene.add(root);
	let current = "",
		attached = false,
		elapsed = 0;
	function restore() {
		hero.model.position.setScalar(0);
		hero.model.quaternion.identity();
		for (const [b, p, q] of bind) {
			b.position.copy(p);
			b.quaternion.copy(q);
		}
	}
	function reset() {
		if (attached) restore();
		attached = false;
		elapsed = 0;
		current = "";
		horse.reset();
		label.hidden = true;
		root.visible = false;
	}
	function frame(camera, dt, p, alpha, c, show, clear) {
		const pos = hero.root.position,
			dist = Math.hypot(h.x - pos.x, h.z - pos.z);
		const on = ride.mounted && h.mode !== "approach";
		if (on !== attached) {
			hero.reset();
			restore();
			attached = on;
		}
		if (!on) hero.pose(p, dt, alpha, c);
		label.hidden = true;
		const entering = !root.visible;
		root.visible = dist < 64;
		if (!root.visible) return;
		elapsed += dt;
		if (!entering && dist > 23 && elapsed < 0.095) return;
		const mounted = h.mode === "ride";
		const x = mounted ? pos.x : h.x,
			z = mounted ? pos.z : h.z;
		const s = Math.sin(h.yaw),
			co = Math.cos(h.yaw);
		const front = ground(x - 0.74 * s, z - 0.74 * co),
			back = ground(x + 0.74 * s, z + 0.74 * co);
		const pitch = Math.atan2(front - back, 1.48);
		const bank = Math.atan2(
			ground(x + 0.36 * co, z - 0.36 * s) - ground(x - 0.36 * co, z + 0.36 * s),
			0.72,
		);
		const k = entering ? 1 : 1 - Math.exp(-18 * elapsed);
		root.rotation.set(
			T.MathUtils.lerp(root.rotation.x, pitch, k),
			h.yaw,
			T.MathUtils.lerp(root.rotation.z, bank, k),
			"YXZ",
		);
		root.position.set(x, (front + back) * 0.5, z);
		horse.lod(camera.position.distanceTo(root.position));
		const name = clip(h),
			action = actions[name],
			transfer = name === "Mount_Left" || name === "Dismount_Left";
		if (current !== name) {
			if (current) actions[current].fadeOut(0.19);
			action.reset().play();
			if (current) action.fadeIn(0.19);
			current = name;
		}
		if (transfer) {
			action.time = Math.min(
				action.getClip().duration - 0.00001,
				h.progress * action.getClip().duration,
			);
			action.timeScale = 0;
		} else
			action.timeScale = stride[name]
				? (h.backing ? -1 : 1) *
					T.MathUtils.clamp(h.speed / stride[name], 0.24, 1.45)
				: name.startsWith("Turn")
					? Math.abs(h.turn) / 0.82
					: 1;
		mixer.update(elapsed);
		elapsed = 0;
		root.userData.clip = name;
		if (on)
			seat(
				name,
				transfer ? h.progress : action.time / action.getClip().duration,
				h.speed,
			);
		if (show && !ride.mounted && dist < 10 && clear(p.pos, h)) {
			point.copy(root.position);
			point.y += 2.58;
			point.project(camera);
			if (
				Math.abs(point.x) < 1 &&
				Math.abs(point.y) < 1 &&
				Math.abs(point.z) < 1
			) {
				label.style.left = `${(point.x + 1) * 50}%`;
				label.style.top = `${(1 - point.y) * 50}%`;
				label.hidden = false;
			}
		}
	}
	return {
		root,
		frame,
		reset,
		close() {
			reset();
			horse.close();
			scene.remove(root);
			label.remove();
			shadow.geometry.dispose();
			shadow.material.dispose();
		},
	};
}
