import * as T from "three";
import type { encounter } from "./encounter.ts";
import { height } from "../world/land.ts";
import "../ui/encounter.css";
export function combatOverlay(
	scene: T.Scene,
	camera: T.Camera,
	fight: ReturnType<typeof encounter>,
) {
	const layer = document.createElement("div");
	layer.className = "encounter-layer";
	document.body.append(layer);
	function element(name: string) {
		const node = document.createElement("div");
		node.className = name;
		layer.append(node);
		node.style.opacity = "0";
		return node;
	}
	const bar = element("quarry"),
		pin = element("focus-pin");
	const heading = document.createElement("strong"),
		title = document.createElement("span"),
		hp = document.createElement("small"),
		meter = document.createElement("i"),
		fill = document.createElement("b"),
		label = document.createElement("em");
	heading.append(title, hp);
	meter.append(fill);
	bar.append(heading, meter, label);
	const proj = new T.Vector3();
	function place(
		node: HTMLElement,
		x: number,
		y: number,
		z: number,
		offset: number,
		alpha: number,
		rotate = false,
	) {
		proj.set(x, y, z).project(camera);
		const visible =
			proj.z >= -1 &&
			proj.z <= 1 &&
			Math.abs(proj.x) < 1 &&
			Math.abs(proj.y) < 1;
		node.style.opacity = visible ? String(alpha) : "0";
		if (visible)
			node.style.transform =
				"translate(" +
				(((1 + proj.x) * innerWidth) / 2 + offset) +
				"px," +
				((1 - proj.y) * innerHeight) / 2 +
				"px) translate(-50%,-50%)" +
				(rotate ? " rotate(45deg)" : "");
	}
	const pool = Array.from({ length: 10 }, () => ({
		node: element("impact-count"),
		age: 1,
		x: 0,
		y: 0,
		z: 0,
		offset: 0,
	}));
	let next = 0,
		age = 1;
	const dust = new T.Points(
		new T.BufferGeometry(),
		new T.PointsMaterial({
			size: 0.047,
			color: 0xffd598,
			transparent: true,
			depthWrite: false,
		}),
	);
	const positions = new T.BufferAttribute(new Float32Array(24 * 3), 3);
	dust.geometry.setAttribute("position", positions);
	dust.frustumCulled = false;
	dust.visible = false;
	scene.add(dust);
	let stomp = false;
	function reset() {
		for (const p of pool) {
			p.age = 1;
			p.node.style.opacity = "0";
		}
		bar.style.opacity = pin.style.opacity = "0";
		dust.visible = false;
		age = 1;
		next = 0;
	}
	function frame(dt: number, pos: T.Vector3, hidden: boolean) {
		layer.hidden = hidden;
		const boss = fight.beasts.find(
			({ w }) =>
				w === fight.lock.current ||
				(w.engaged &&
					w.health > 0 &&
					Math.hypot(w.x - pos.x, w.z - pos.z) < 22),
		);
		if (boss) {
			const { w, spec } = boss,
				y = height(w.x, w.z);
			const locked = fight.lock.current === w;
			if (title.textContent !== spec.name) title.textContent = spec.name;
			const count = w.health + " / " + spec.health;
			if (hp.textContent !== count) {
				hp.textContent = count;
				fill.style.transform = "scaleX(" + w.health / spec.health + ")";
			}
			const cue =
				w.mode === "windup" || w.mode === "active"
					? w.move.label
					: w.mode === "recovery"
						? "Recovering"
						: w.mode === "alert" || w.mode === "threat"
							? "Alerted"
							: "";
			if (label.textContent !== cue) label.textContent = cue;
			place(bar, w.x, y + 2.15, w.z, 0, 1);
			place(pin, w.x, y + 1.18, w.z, 0, locked ? 1 : 0, true);
		} else bar.style.opacity = pin.style.opacity = "0";
		const focus = fight.lock.current;
		if (focus?.kind === "wolf")
			place(pin, focus.x, height(focus.x, focus.z) + 1.28, focus.z, 0, 1, true);
		for (const e of fight.events) {
			stomp = e.type === "stomp";
			age = 0;
			dust.position.set(e.x, stomp ? e.y + 0.08 : e.y - 0.43, e.z);
			if (stomp) continue;
			const item = pool[next++ % pool.length];
			Object.assign(item, {
				age: 0,
				x: e.x,
				y: e.y,
				z: e.z,
				offset: e.type !== "damage" ? -86 : (next % 2 ? 1 : -1) * 18,
			});
			item.node.dataset.enemy = e.enemyId ?? "";
			item.node.textContent =
				e.type === "parry"
					? "Parried"
					: e.type === "block"
						? "Blocked"
						: String(e.amount);
			item.node.className = "impact-count " + e.type;
		}
		fight.events.length = 0;
		for (const p of pool)
			if (p.age < 1) {
				p.age = Math.min(1, p.age + dt / 0.84);
				place(
					p.node,
					p.x,
					p.y + 0.78 * p.age,
					p.z,
					p.offset,
					Math.min(1, 3 * (1 - p.age)),
				);
			}
		if (age < 1) {
			age = Math.min(1, age + dt / 0.34);
			dust.visible = age < 1;
			dust.material.opacity = 0.95 * (1 - age);
			for (let i = 0; i < positions.count; i++) {
				const r = stomp ? 0.58 + 2 * age : age * (0.18 + 0.055 * (i % 6)),
					a = i * 2.4;
				positions.setXYZ(
					i,
					r * Math.cos(a),
					Math.sin(age * Math.PI) * (0.06 + 0.052 * (i % 5)),
					r * Math.sin(a),
				);
			}
			positions.needsUpdate = true;
		}
	}
	return {
		frame,
		reset,
		close() {
			layer.remove();
			scene.remove(dust);
			dust.geometry.dispose();
			dust.material.dispose();
		},
	};
}
