import * as T from "three";
import { actor } from "../player/labActors.js";
import { height } from "../world/land.ts";
import { bindEyes } from "./eyes.js";
import { sample } from "./beast.ts";

export function beastView(scene, enemy) {
	const { w, spec } = enemy,
		a = actor("boar"),
		eyes = bindEyes(a.model);
	scene.add(a.root);
	a.root.name = spec.name;
	const up = new T.Vector3(0, 1, 0),
		normal = new T.Vector3(),
		tilt = new T.Quaternion();
	let current,
		previous,
		blend = 0,
		elapsed = 0;
	function reset() {
		a.reset();
		eyes.reset();
		current = previous = undefined;
		elapsed = blend = 0;
	}
	function frame(pos, camera, dt) {
		const x = w.x,
			z = w.z,
			d = Math.hypot(pos.x - x, pos.z - z);
		a.root.visible = d < 52;
		if (!a.root.visible) return;
		if (!w.health) eyes.defeat();
		else if (w.engaged) eyes.detect();
		else eyes.disengage();
		eyes.update(dt);
		eyes.material.color.setRGB(1, 1 - w.flash * 0.073, 1 - w.flash * 0.073);
		elapsed += dt;
		if (current && d > 25 && elapsed < 0.1) return;
		a.root.position.set(x, height(x, z), z);
		normal
			.set(
				height(x - 0.5, z) - height(x + 0.5, z),
				1,
				height(x, z - 0.5) - height(x, z + 0.5),
			)
			.normalize();
		a.root.quaternion
			.setFromAxisAngle(up, w.yaw + Math.PI)
			.premultiply(tilt.setFromUnitVectors(up, normal));
		a.lod(camera.position.distanceTo(a.root.position));
		const { clip, time } = sample(
			enemy,
			(n) => a.actions[n].getClip().duration,
		);
		const action = a.actions[clip];
		if (action !== current) {
			previous?.stop();
			previous = current;
			current = action;
			current.reset().play();
			blend = previous ? 0 : 1;
		}
		blend = Math.min(1, blend + elapsed / 0.104);
		current.time = Math.min(time, current.getClip().duration - 0.00001);
		current.setEffectiveWeight(blend);
		if (previous) {
			previous.setEffectiveWeight(1 - blend);
			if (blend === 1) {
				previous.stop();
				previous = undefined;
			}
		}
		a.mixer.update(0);
		elapsed = 0;
		Object.assign(a.root.userData, {
			mode: w.mode,
			clip,
			eyes: eyes.level,
			health: w.health,
		});
	}
	return {
		frame,
		reset,
		close() {
			scene.remove(a.root);
			eyes.dispose();
			a.close();
		},
	};
}
