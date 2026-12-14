import * as T from "three";
import { random, height, road } from "./land.ts";
// Seeded tufts. One cell per m² close to ground. Only rebuild on 4 m crossings.
export function meadow(group) {
	const rng = random(197),
		geometry = new T.BufferGeometry(),
		positions = [],
		colors = [];
	const color = new T.Color();
	for (let i = 0; i < 36; i++) {
		const a = rng() * 6.28,
			r = 0.67 * Math.sqrt(rng()),
			x = Math.sin(a) * r,
			z = Math.cos(a) * r;
		const h = 0.12 + rng() * 0.195,
			w = 0.008 + rng() * 0.016,
			k = rng() * 6.28,
			dx = Math.sin(k) * w,
			dz = Math.cos(k) * w;
		positions.push(
			x - dx,
			-0.064,
			z - dz,
			x + dx,
			-0.064,
			z + dz,
			x + dz * 5,
			h,
			z - dx * 5,
		);
		color.set([0x626933, 0x859747, 0x999849, 0x708238, 0x676d30][i % 5]);
		colors.push(
			...color.clone().multiplyScalar(0.27).toArray(),
			...color.clone().multiplyScalar(0.53).toArray(),
			...color.multiplyScalar(1.32).toArray(),
		);
		if (i % 9 === 3) {
			const u = x + dz * 5,
				v = z - dx * 5;
			positions.push(
				u - 0.025,
				h - 0.029,
				v,
				u + 0.025,
				h - 0.02,
				v,
				u,
				h + 0.055,
				v + 0.036,
			);
			for (let j = 0; j < 3; j++)
				colors.push(...new T.Color(j === 2 ? 0xffde76 : 0xd19227).toArray());
		}
	}
	geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	const mat = new T.MeshBasicMaterial({
		vertexColors: true,
		side: T.DoubleSide,
	});
	const mesh = new T.InstancedMesh(geometry, mat, 4200),
		obj = new T.Object3D();
	mesh.frustumCulled = false;
	mesh.name = "Valley verge";
	mesh.count = 0;
	group.add(mesh);
	let old = "";
	function update(cam, q) {
		const cx = Math.round(cam.position.x / 4) * 4,
			cz = Math.round(cam.position.z / 4) * 4;
		const id = cx + "/" + cz + q;
		if (id === old) return;
		old = id;
		const range = q === "Low" ? 13 : q === "High" ? 34 : 25;
		mesh.count = 0;
		for (let i = cx - range; i <= cx + range; i++)
			for (let j = cz - range; j <= cz + range; j++) {
				const d = (i - cx) ** 2 + (j - cz) ** 2;
				if (d > range * range || Math.abs(i) > 249 || Math.abs(j) > 249)
					continue;
				const rand = random(Math.imul(i, 73856093) ^ Math.imul(j, 19349663)),
					x = i + rand(),
					z = j + rand();
				const y = height(x, z),
					edge = road(x, z);
				if (
					y < -0.96 ||
					edge < -0.06 ||
					(Math.abs(x + 58) < 6 && Math.abs(z - 155) < 5) ||
					(Math.abs(x) < 7 && Math.abs(z + 27) < 6)
				)
					continue;
				if (
					rand() >
					(edge < 1.7 ? 0.98 : 0.61 + 0.23 * Math.sin(x * 0.46 + z * 0.57))
				)
					continue;
				obj.position.set(x, y - 0.024, z);
				obj.scale.setScalar(
					(0.68 + rand() * 0.83) * (1 - (0.62 * d) / range ** 2),
				);
				obj.rotation.y = rand() * 6.28;
				obj.updateMatrix();
				mesh.setMatrixAt(mesh.count++, obj.matrix);
			}
		mesh.instanceMatrix.needsUpdate = true;
	}
	return {
		update,
		close() {
			mesh.removeFromParent();
			mesh.dispose();
			geometry.dispose();
			mat.dispose();
		},
	};
}
export function grain(material) {
	const n = 256,
		r = random(365),
		pixels = new Uint8Array(n * n * 4);
	for (let i = 0; i < n * n; i++) {
		const v = 95 + 62 * r() + 31 * (r() - 0.5);
		pixels.set([v, v + (r() - 0.5) * 11, v - 2, 255], i * 4);
	}
	for (let i = 0; i < 3800; i++) {
		const x = (r() * n) | 0,
			y = (r() * n) | 0,
			dx = r() * 2 - 1,
			dy = r() * 2 - 1,
			len = 1 + r() ** 3 * 9,
			val = r() < 0.5 ? 85 : 164;
		for (let j = 0; j < len; j++) {
			const k =
				4 *
				((Math.round(x + j * dx) & 255) + n * (Math.round(y + j * dy) & 255));
			pixels.set([val, val - 2, val - 6, 255], k);
		}
	}
	const tex = new T.DataTexture(pixels, n, n);
	tex.wrapS = tex.wrapT = T.RepeatWrapping;
	tex.generateMipmaps = true;
	tex.minFilter = T.LinearMipMapLinearFilter;
	tex.magFilter = T.LinearFilter;
	tex.needsUpdate = true;
	material.onBeforeCompile = (s) => {
		s.uniforms.fibre = { value: tex };
		s.fragmentShader =
			"uniform sampler2D fibre;\n" +
			s.fragmentShader.replace(
				"#include <map_fragment>",
				`#include <map_fragment>
   vec2 p=vMapUv*104.;
   vec3 micro=texture2D(fibre,p).rgb;
   vec3 grit=texture2D(fibre,mat2(1.54,-1.21,1.21,1.54)*p).rgb;
   diffuseColor.rgb*=max(vec3(.34),1.+(micro-.49)*1.38+(grit-.49)*.72);`,
			);
	};
	return tex;
}
