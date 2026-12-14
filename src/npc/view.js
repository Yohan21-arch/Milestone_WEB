import contact from "./contact.json" with { type: "json" };
import { station } from "./stations.js";
import { roles } from "./professions.js";
function workClip(role, n, speaking, age, turning) {
	const busy = speaking || n.state === "facing";
	switch (role) {
		case "Warden":
			return busy
				? age % 8.5 < 2.28
					? "Gesture"
					: "ConversationIdle"
				: age % 12 < 7
					? "Survey"
					: "Idle";
		case "Merchant":
			return busy
				? age % 7 < 2.28
					? "Gesture"
					: "ConversationIdle"
				: age % 9 < 3.3
					? "Offer"
					: "Idle";
		case "Guard":
			return n.moving ? "Patrol" : busy ? "RestTool" : "StandWatch";
		case "Smith":
			return busy ? "RestTool" : "Forge";
		case "Farmer":
			return busy
				? "RestTool"
				: n.moving || turning || n.state !== "patrol"
					? "Carry"
					: "Tend";
	}
}
import { campStool } from "./stool.js";
import * as T from "three";
import { actor } from "../player/labActors.js";
import { styles } from "./wardrobe.js";
import { distance } from "./routine.ts";
export function residentView(scene, n, support, offset) {
	const a = actor(n.def.model);
	const { root, model, mixer, actions, parts } = a;
	root.name = "Resident_" + n.def.id;
	const feet = ["LeftFoot", "RightFoot"].map((name) =>
		model.getObjectByName(name),
	);
	const point = new T.Vector3();
	const seated = !!n.def.seated;
	const job = roles.includes(n.def.model) ? n.def.model : null;
	const fixed = job === "Smith" || job === "Merchant";
	const site = job ? station(job) : null;
	if (site) {
		const { x, z, yaw } = n.def.spawn;
		site.position.set(x, support(x, z), z);
		if (job === "Smith") site.scale.x = 1.15;
		site.rotation.y = yaw;
		if (job === "Farmer") {
			site.position.x = -59.63;
			site.position.z = 55.88;
			site.rotation.y = -2.819842;
			const attr = site.geometry.attributes.position;
			for (let i = 0; i < attr.count; i++) {
				const q = new T.Vector3()
					.fromBufferAttribute(attr, i)
					.applyQuaternion(site.quaternion)
					.add(site.position);
				attr.setY(i, support(q.x, q.z) - site.position.y + attr.getY(i));
			}
		}
		scene.add(site);
	}
	const sparks =
		job === "Smith"
			? new T.Points(
					new T.BufferGeometry(),
					new T.PointsMaterial({
						color: 0xffc152,
						size: 0.031,
						transparent: true,
						depthWrite: false,
					}),
				)
			: null;
	if (sparks) {
		sparks.geometry.setAttribute(
			"position",
			new T.BufferAttribute(new Float32Array(36), 3),
		);
		sparks.frustumCulled = false;
		sparks.visible = false;
		site.add(sparks);
	}
	const stature = job || seated ? 1 : 0.951 + 0.099 * ((offset * 17) % 1);
	model.scale.set(
		job
			? job === "Smith"
				? 1.15
				: 1
			: stature * (0.932 + 0.136 * ((offset * 11) % 1)),
		stature,
		stature,
	);
	const bounds = new T.Sphere(new T.Vector3(), 1.42);
	const stool = seated ? campStool() : null;
	if (stool) root.add(stool);
	const label = document.createElement("div");
	label.className = "resident-label";
	label.textContent = n.def.name;
	label.style.transform = "translate(-50%,-100%)";
	label.hidden = true;
	document.body.append(label);
	const shadow = new T.Mesh(
		new T.CircleGeometry(0.43, 16),
		new T.MeshBasicMaterial({
			color: 0x291d18,
			transparent: true,
			opacity: 0.28,
			depthWrite: false,
		}),
	);
	shadow.rotation.x = -Math.PI / 2;
	root.add(shadow);
	scene.add(root);
	const backbone = model.getObjectByName("Spine"),
		neck = model.getObjectByName("Head");
	const spineBase = new T.Quaternion(),
		headBase = new T.Quaternion();
	let adjusted = false;
	function removeLean() {
		if (!adjusted) return;
		backbone.quaternion.copy(spineBase);
		neck.quaternion.copy(headBase);
		adjusted = false;
	}
	let rest = 0;
	let elapsed = 0,
		active = "",
		age = 0,
		yaw = n.yaw,
		previousState = "";
	function play(key) {
		if (active === key) return;
		const incoming = actions[key];
		incoming.reset();
		incoming.timeScale =
			key === "Walk"
				? 1 / stature
				: key === "Idle" || key === "Seated"
					? 0.86 + 0.23 * ((offset * 5) % 1)
					: 1;
		if (active) {
			actions[active].fadeOut(0.18);
			incoming.fadeIn(0.18);
		}
		incoming.play();
		active = key;
		root.userData.clip = key;
	}
	function reset() {
		removeLean();
		rest = 0;
		a.reset();
		active = "";
		previousState = "";
		age = 0;
		elapsed = 0;
		yaw = n.yaw;
		const restClip =
			workClip(job, n, false, 0, false) ?? (seated ? "Seated" : "Idle");
		play(restClip);
		actions[restClip].time =
			((offset * 13) % 1) * actions[restClip].getClip().duration;
		mixer.update(0);
	}
	reset();
	function frame(player, camera, dt, showLabel, highlight, frustum) {
		const d = distance(player, n);
		if (site) site.visible = d < 52;
		root.visible = n.available && d < 40;
		if (!root.visible) {
			label.hidden = true;
			return;
		}
		const floor = support(n.x, n.z);
		bounds.center.set(n.x, floor + 0.9, n.z);
		if (!frustum.intersectsSphere(bounds)) {
			root.visible = false;
			label.hidden = true;
			return;
		}
		root.position.set(n.x, floor, n.z);
		model.rotation.y = n.yaw;
		shadow.position.y = 0.027;
		const tier = d < 4.1 ? "High" : d < 10 ? "Medium" : "Low";
		root.userData.lod = tier;
		for (const mesh of parts) mesh.visible = mesh.name.endsWith("_" + tier);
		if (dt <= 0) {
			label.hidden = true;
			return;
		}
		const delta = n.yaw - yaw;
		yaw = n.yaw;
		if (previousState !== n.state) {
			age = 0;
			previousState = n.state;
		}
		age += dt;
		const turning = Math.abs(delta) > 0.012;
		const speaking = n.state === "interacting";
		const next =
			workClip(job, n, speaking, age, turning) ??
			(seated
				? "Seated"
				: speaking
					? age % 8.5 < 2.28
						? "Gesture"
						: "ConversationIdle"
					: n.moving
						? "Walk"
						: turning
							? delta > 0
								? "TurnLeft"
								: "TurnRight"
							: n.state === "facing"
								? "ConversationIdle"
								: "Idle");
		elapsed += dt;
		if (active !== next || elapsed >= (d < 6 ? 0 : d < 18 ? 1 / 24 : 1 / 10)) {
			removeLean();
			play(next);
			mixer.update(elapsed);
			if (sparks) {
				const t = actions.Forge.time - 1;
				sparks.visible = d < 16 && next === "Forge" && t >= 0 && t < 0.24;
				if (sparks.visible) {
					const p = sparks.geometry.attributes.position;
					for (let i = 0; i < 12; i++)
						p.setXYZ(
							i,
							contact.x + t * Math.sin(2.4 * i) * (1 + i * 0.06),
							contact.y + 0.01 + t * (0.8 + i * 0.116 - 5 * t),
							contact.z + t * Math.cos(2.4 * i),
						);
					p.needsUpdate = true;
					sparks.material.opacity = 1 - t / 0.24;
				}
			}
			rest = T.MathUtils.damp(
				rest,
				!fixed &&
					!seated &&
					["Idle", "ConversationIdle", "Survey"].includes(next)
					? 1
					: 0,
				8,
				elapsed,
			);
			if (rest > 0.001) {
				spineBase.copy(backbone.quaternion);
				headBase.copy(neck.quaternion);
				adjusted = true;
				const beat = actions[next].time * 1.6 + offset * 8;
				backbone.rotateZ(
					rest * (0.028 * Math.cos(offset * 18) + 0.013 * Math.sin(beat)),
				);
				backbone.rotateX(
					rest * ((job === "Warden" ? -0.027 : 0.019) + 0.007 * Math.cos(beat)),
				);
				neck.rotateY(rest * 0.042 * Math.sin(beat * 0.65));
			}
			elapsed = 0;
			model.position.y = 0;
			if (!seated && !fixed) {
				let lift = -Infinity;
				for (const foot of feet) {
					foot.getWorldPosition(point);
					lift = Math.max(
						lift,
						support(point.x, point.z) +
							(styles[n.def.model]?.body === "F" ? 0.073 : 0.078) -
							point.y,
					);
				}
				model.position.y = T.MathUtils.clamp(lift, -0.12, 0.14);
			}
		}
		if (showLabel && d < 10) {
			point
				.set(n.x, floor + (seated ? 1.56 : 1.99 * stature), n.z)
				.project(camera);
			if (
				Math.abs(point.x) < 1 &&
				Math.abs(point.y) < 1 &&
				Math.abs(point.z) < 1
			) {
				label.style.left = (point.x + 1) * 50 + "%";
				label.style.top = (1 - point.y) * 50 + "%";
				label.classList.toggle("selected", highlight);
				label.hidden = false;
				return;
			}
		}
		label.hidden = true;
	}
	return {
		frame,
		reset,
		close() {
			sparks?.geometry.dispose();
			sparks?.material.dispose();
			site?.removeFromParent();
			site?.geometry.dispose();
			site?.material.dispose();
			label.remove();
			root.removeFromParent();
			a.close();

			stool?.geometry.dispose();
			stool?.material.dispose();
			shadow.geometry.dispose();
			shadow.material.dispose();
		},
	};
}
