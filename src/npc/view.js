import { station } from "./stations.js";
import { roles } from "./professions.js";
import { occupation } from "./occupation.js";
// Only request clips authored for the resident's wardrobe. Blend short
// upper-body actions over the original planted feet and carried tools.
function workClip(role, n, speaking, age, turning) {
	const busy = speaking || n.state === "facing",
		phase = n.phase;
	if (n.def.seated) return "Seated";
	if (n.moving)
		return role === "Guard" ? "Patrol" : role === "Farmer" ? "Carry" : "Walk";
	if (busy)
		return ["Guard", "Smith", "Farmer"].includes(role)
			? "RestTool"
			: age % 8.5 < 2.28
				? "Gesture"
				: "ConversationIdle";
	if (turning && !n.def.stall && role !== "Farmer") return null;
	switch (role) {
		case "Warden":
			return phase % 13 < 8 ? "Survey" : "Idle";
		case "Merchant":
			return phase % (n.night ? 28 : 10) < 4 ? "Offer" : "Idle";
		case "Guard":
			return phase % 16 < 13 ? "StandWatch" : "RestTool";
		case "Smith":
			return phase % (n.night ? 18 : 11) < (n.night ? 4 : 7.8)
				? "Forge"
				: "RestTool";
		case "Farmer":
			return n.state === "patrol" &&
				!turning &&
				phase % (n.night ? 28 : 10) < (n.night ? 2 : 7)
				? "Tend"
				: "RestTool";
	}
	if (n.duty === "gather" && phase % (n.night ? 23 : 14) < 2.1)
		return "Gesture";
	if (n.duty === "cart" || n.duty === "watch" || n.duty === "scout")
		return "ConversationIdle";
	return "Idle";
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
	const site = job && job !== "Smith" ? station(job) : null;
	if (site) {
		const { x, z, yaw } = n.def.spawn;
		site.position.set(x, support(x, z), z);
		site.rotation.y = yaw;
		scene.add(site);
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
	const task = occupation(model, n);
	let adjusted = false;
	function removeLean() {
		task.undo();
		if (!adjusted) return;
		backbone.quaternion.copy(spineBase);
		neck.quaternion.copy(headBase);
		adjusted = false;
	}
	let rest = 0,
		liftY = 0,
		wasVisible = false,
		turnRate = 0,
		drawYaw = n.yaw;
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
			actions[active].fadeOut(0.22);
			incoming.fadeIn(0.22);
		}
		incoming.play();
		active = key;
		root.userData.clip = key;
	}
	function reset() {
		removeLean();
		rest = 0;
		wasVisible = false;
		turnRate = liftY = 0;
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
	function frame(player, camera, dt, showLabel, highlight, frustum, sync=false) {
		const d = distance(player, n);
		if (site) site.visible = d < 52;
		root.visible = n.available && d < 40;
		if (!root.visible) {
			label.hidden = true;
			wasVisible = false;
			return;
		}
		const floor = support(n.x, n.z);
		bounds.center.set(n.x, floor + 0.9, n.z);
		if (!frustum.intersectsSphere(bounds)) {
			root.visible = false;
			label.hidden = true;
			wasVisible = false;
			return;
		}
		const smooth =
			wasVisible &&
			root.position.distanceToSquared(bounds.center) < 1.6 &&
			dt > 0;
		if (smooth) {
			const k = 1 - Math.exp(-dt * (d < 10 ? 34 : 23));
			root.position.x += (n.x - root.position.x) * k;
			root.position.z += (n.z - root.position.z) * k;
			root.position.y += (floor - root.position.y) * k;
			drawYaw += (n.yaw - drawYaw) * k;
		} else if (!wasVisible || dt > 0) {
			root.position.set(n.x, floor, n.z);
			drawYaw = n.yaw;
		}
		if (!wasVisible) {
			yaw = n.yaw;
			turnRate = 0;
			elapsed = 0;
		}
		wasVisible = true;
		model.rotation.y = drawYaw;
		shadow.position.y = 0.027;
		const tier = d < 4.1 ? "High" : d < 10 ? "Medium" : "Low";
		root.userData.lod = tier;
		for (const mesh of parts) mesh.visible = mesh.name.endsWith("_" + tier);
		if (dt <= 0) {
      const duty=sync&&workClip(job,n,false,age,false)
      if(duty && duty!==active&&!n.moving){
        removeLean()
        mixer.stopAllAction()
        active=""
        play(duty)
        mixer.update(0)
      }
			label.hidden = true;
			wasVisible = false;
			return;
		}
		root.userData.duty = n.duty;
		root.userData.state = n.state;
		turnRate = T.MathUtils.damp(turnRate, (n.yaw - yaw) / dt, 15, dt);
		const delta = turnRate;
		yaw = n.yaw;
		if (previousState !== n.state) {
			age = 0;
			previousState = n.state;
		}
		age += dt;
		const turning = Math.abs(delta) > (active.startsWith("Turn") ? 0.45 : 1.25);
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
		if (active !== next || elapsed >= (d < 8 ? 0 : d < 18 ? 1 / 30 : 1 / 14)) {
			removeLean();
			play(next);
			if (
				n.moving &&
				(next === "Walk" || next === "Carry" || next === "Patrol")
			) {
				actions[next].timeScale =
					T.MathUtils.clamp(n.speed / 1.2, 0.3, 1.1) / stature;
			}
			mixer.update(elapsed);
			rest = T.MathUtils.damp(
				rest,
				!fixed &&
					!seated &&
					(next === "Idle" || next === "ConversationIdle" || next === "Survey")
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
			task.pose(elapsed, next);
			const poseDelta = elapsed;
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
				liftY = T.MathUtils.damp(
					liftY,
					T.MathUtils.clamp(lift, -0.12, 0.14),
					32,
					poseDelta,
				);
				model.position.y = liftY;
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
			task.close();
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
