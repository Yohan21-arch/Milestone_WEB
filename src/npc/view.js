import * as T from "three";
import { actor } from "../player/labActors.js";
import { articulation } from "../player/humanoid.js";
import { distance } from "./routine.ts";

// Development appearances share the loaded hero's geometry and texture maps.
const models = { rookie: () => actor("hero") };
export function residentView(scene, n, support, offset) {
	const a = models[n.def.model]();
	const { root, model, mixer, actions, parts } = a;
	root.name = "Resident_" + n.def.id;
	const idle = actions[n.def.clips.idle],
		walk = actions[n.def.clips.walk];
	const outfit = parts.filter((o) => o.name.startsWith("Outfit_"));
	const cloth = outfit[0].material.clone();
	cloth.color.multiply(new T.Color(n.def.tint));
	for (const part of parts) {
		if (outfit.includes(part)) part.material = cloth;
		else part.visible = false;
	}
	const distribute = articulation(model);
	const feet = ["LeftFoot", "RightFoot"].map((name) =>
		model.getObjectByName(name),
	);
	const point = new T.Vector3();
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
	let elapsed = 0,
		walking = false,
		posed = false;
	function reset() {
		if (posed) distribute(0, true);
		a.reset();
		walking = false;
		posed = false;
		elapsed = 0;
		idle.reset().play();
		idle.time = offset * idle.getClip().duration;
	}
	reset();
	function frame(player, camera, dt, showLabel, highlight) {
		const d = distance(player, n);
		root.visible = n.available && d < 40;
		if (!root.visible) {
			label.hidden = true;
			return;
		}
		const floor = support(n.x, n.z);
		root.position.set(n.x, floor, n.z);
		model.rotation.y = n.yaw;
		shadow.position.y = 0.027;
		const tier = d < 5 ? "Medium" : "Low";
		for (const mesh of outfit) mesh.visible = mesh.name.endsWith("_" + tier);
		elapsed += dt;
		if (
			!posed ||
			walking !== n.moving ||
			elapsed >= (d < 7 ? 0 : d < 18 ? 1 / 24 : 1 / 10)
		) {
			if (posed) distribute(0, true);
			if (walking !== n.moving) {
				walking = n.moving;
				const [start, end] = walking ? [walk, idle] : [idle, walk];
				end.fadeOut(0.17);
				start.reset().fadeIn(0.17).play();
			}
			mixer.update(elapsed);
			distribute(0);
			elapsed = 0;
			posed = true;
			model.position.y = 0;
			let lift = -Infinity;
			for (const foot of feet) {
				foot.getWorldPosition(point);
				lift = Math.max(lift, support(point.x, point.z) + 0.078 - point.y);
			}
			model.position.y = T.MathUtils.clamp(lift, -0.12, 0.14);
		}
		if (showLabel && d < 10) {
			point.set(n.x, floor + 2.08, n.z).project(camera);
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
			label.remove();
			root.removeFromParent();
			a.close();
			cloth.dispose();
			shadow.geometry.dispose();
			shadow.material.dispose();
		},
	};
}
