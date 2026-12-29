import * as T from "three";
import { height, road } from "./land.ts";
import { bridge } from "./routes.js";
import { campfires } from "../combat/survival.ts";
import { lampLevel } from "./surfaces.js";
import { sites } from "../lore/sites.ts";
import { village } from "../npc/village.ts";

// A source describes a bulb, not a Three light. The optional fixture is
// rendered by the same instancing pass as the accepted camp lanterns.
export function lightingPlan({ items, solids }) {
	const sources = [],
		fixtures = [];
	function source(x, y, z, kind = "lamp") {
		sources.push({ x, y, z, kind });
	}
	function fixture(id, x, y, z, yaw = 0) {
		fixtures.push({
			id,
			x,
			y,
			z,
			yaw,
			rank: 0,
			tier: null,
			kind: "prop",
			scale: [1, 1, 1],
		});
	}
	function local(o, u, h, v, wall = false) {
		const c = Math.cos(o.yaw),
			s = Math.sin(o.yaw);
		const x = o.x + c * u + s * v,
			y = o.y + h,
			z = o.z - s * u + c * v;
		if (wall) fixture("sconce", x, y, z, o.yaw);
		source(x + (wall ? 0.31 * s : 0), y, z + (wall ? 0.31 * c : 0));
	}
	for (const o of items) {
		switch (o.id) {
			case "stall":
				local(o, -1.4, 1.57, 0.72, true);
				break;
			case "house":
				local(
					o,
					-1.59 * o.scale[0],
					1.87 * o.scale[1],
					3.69 * o.scale[2],
					true,
				);
				break;
			case "guildhall":
				local(o, -1.86, 2.39, 4.08, true);
				local(o, 1.86, 2.39, 4.08, true);
				break;
			case "warehouse":
				local(o, -2.32, 2.32, 3.61, true);
				break;
			case "barn":
				local(o, 2.35, 2.31, 5.6, true);
				break;
			case "shed":
				local(o, 1.6, 1.93, 3.61, true);
				break;
			case "watch":
				for (const i of [-1, 1]) local(o, i * 1.18, 2.32, 4.25, true);
				break;
			case "perch":
				local(o, 0.76, 1.8, 0.9);
				break;
			case "lantern":
				local(o, 0.48, 1.78, 0);
				break;
			case "leanTo":
				local(o, 1.83, 1.52, 1.56, true);
				break;
			case "gear":
			case "lodge":
				local(o, 0.91, 1.87, o.id === "gear" ? 1.45 : 2.45);
				break;
			case "manor":
				for (const i of [-1, 1]) local(o, i * 1.876, 2.89, 4.493);
				break;
			case "smithy":
				source(o.x + 8.059, o.y + 1.28, o.z + 4.21, "forge");
				break;
		}
	}
	// The rail is 3.20 m off centre. Extend it outwards, keeping the inside edge clear.
	for (const dx of [-10, 0, 10])
		for (const s of [-1, 1]) {
			const x = bridge.x + dx,
				z = bridge.z + s * 3.35;
			fixture("railLamp", x, bridge.deck + 1.09, z);
			source(x, bridge.deck + 2.22, z);
		}
	const people = village.flatMap((n) => [n.spawn, ...(n.waypoints ?? [])]);
	const clear = (x, z) =>
		road(x, z) > 0.62 &&
		![...sites, ...people, ...campfires].some(
			(p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 2.25,
		) &&
		!solids.some((o) => {
			if (o.tag === "boundary") return false;
			const dx = x - o.x,
				dz = z - o.z;
			if (Math.abs(dx) > o.w + o.d + 1 || Math.abs(dz) > o.d + o.w + 1)
				return false;
			const c = Math.cos(o.yaw || 0),
				s = Math.sin(o.yaw || 0);
			return (
				Math.abs(c * dx - s * dz) < o.w / 2 + 0.4 &&
				Math.abs(s * dx + c * dz) < o.d / 2 + 0.4
			);
		});
	for (const [u, v] of [
		[-4.6, 76],
		[4.6, 76],
		[-4.6, 57],
		[4.6, 57],
		[-6, 43],
		[5, 42],
		[-4, 31],
		[4, 30],
		[-4.5, 14],
		[4.4, 2],
		[-5, -9],
		[5, -9],
		[-6, -20],
		[6, -20],
		[-15, 43],
		[-11, 39],
		[17, 52],
		[30, 52],
		[24, 61],
		[35, 61],
		[-77, 56],
		[-134, 58],
		[-158, 63],
		[-153, 65],
		[-170, 69],
		[-188, 55],
		[-61, 75],
		[-61, 101],
		[-61, 126],
		[-55, 149],
		[-67, 172],
		[-49, 176],
		[59, -154],
	]) {
		for (let i = 0; i < 28; i++) {
			const x = u + 0.49 * Math.sqrt(i) * Math.cos(i * 2.4),
				z = v + 0.49 * Math.sqrt(i) * Math.sin(i * 2.4);
			if (
				!clear(x, z) ||
				sources.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 5)
			)
				continue;
			const yaw = x > 0 ? Math.PI : 0;
			fixture("lantern", x, height(x, z), z, yaw);
			source(x + 0.48 * Math.cos(yaw), height(x, z) + 1.78, z);
			break;
		}
	}
	for (const f of campfires) source(f.x, height(f.x, f.z) + 0.66, f.z, "fire");
	return { sources, fixtures };
}

export function lampPool(group, sources) {
	const slots = Array.from({ length: 2 }, () => {
		const lamp = new T.PointLight(0xffae59, 0, 7, 2);
		group.add(lamp);
		return { lamp, current: null, weight: 0 };
	});
	// A soft core seen through the glass. Depth-tested, one batch, no bloom.
	const g = new T.BufferGeometry();
	g.setAttribute(
		"position",
		new T.Float32BufferAttribute(
			sources.flatMap((o) => [o.x, o.y, o.z]),
			3,
		),
	);
	const size = { value: 500 };
	const mat = new T.ShaderMaterial({
		uniforms: { lampLevel, size },
		transparent: true,
		depthWrite: false,
		blending: T.AdditiveBlending,
		vertexShader: `uniform float size;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(size/max(1.,-p.z),2.,105.);
  }`,
		fragmentShader: `uniform float lampLevel;void main(){
   float r=length(gl_PointCoord-.5);
   float a=pow(max(0.,1.-r*2.),3.);
   gl_FragColor=vec4(1.,.55,.2,lampLevel*.42*a);
  }`,
	});
	const glow = new T.Points(g, mat);
	group.add(glow);
	const forward = new T.Vector3(),
		active = [];
	function update(camera, q, dt, t, bufferHeight, instant=false) {
		const level = lampLevel.value;
		glow.visible = level > 0.001;
		size.value = bufferHeight * (q === "Low" ? 0.93 : 1.14);
		const range = q === "Low" ? 13 : q === "Medium" ? 16 : 20;
		camera.getWorldDirection(forward);
		active.length = 0;
		for (const p of sources) {
			const x = p.x - camera.position.x,
				y = p.y - camera.position.y,
				z = p.z - camera.position.z;
			const d2 = x * x + y * y + z * z;
			p.strength = p.kind === "fire" ? 1 : p.kind === "forge" ? 0.8 : level;
			if (
				d2 > range * range ||
				p.strength === 0 ||
				x * forward.x + y * forward.y + z * forward.z < -3
			)
				continue;
			p.score =
				d2 *
				(p.kind === "lamp" ? 1 : 0.36) *
				(slots.some((s) => s.current === p) ? 0.72 : 1);
			p.gain = 1 - T.MathUtils.smoothstep(Math.sqrt(d2), range - 4, range);
			active.push(p);
		}
		active.sort((a, b) => a.score - b.score);
		active.length = Math.min(2, active.length);
		for (const s of slots) {
			if (!active.includes(s.current)) {
				s.weight = Math.max(0, s.weight - dt * 4);
				if (!s.weight)
					s.current = active.find((p) => !slots.some((a) => a.current === p));
			} else s.weight = Math.min(1, s.weight + dt * 4);
			if(instant){s.current=active[slots.indexOf(s)];s.weight=s.current?1:0}
			const p = s.current;
			if (!p) {
				s.lamp.intensity = 0;
				continue;
			}
			s.lamp.position.set(p.x, p.y, p.z);
			const flame = p.kind !== "lamp";
			const wave = flame
				? 1 + 0.1 * Math.sin(t * 7.3) + 0.055 * Math.sin(t * 13.7)
				: 1 + 0.025 * Math.sin(t * 4 + p.x);
			s.lamp.color.setHex(flame ? 0xff893e : 0xffb459);
			s.lamp.distance = q === "Low" ? 6.8 : q === "Medium" ? 7.8 : 9;
			s.lamp.intensity =
				(flame ? 10 : 11.2) * s.weight * p.gain * p.strength * wave;
		}
	}
	return {
		update,
		close() {
			for (const s of slots) {
				s.lamp.removeFromParent();
				s.lamp.dispose();
			}
			glow.removeFromParent();
			mat.dispose();
			g.dispose();
		},
	};
}
