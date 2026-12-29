import { bank } from "./assets.js";
import * as T from "three";
import { campfires } from "../combat/survival.ts";
import { height, random } from "./land.ts";

// Each group adds one flame tongue, two sparks and a soft smoke wisp.
// A single small, premultiplied billboard mesh per hearth. No particle uploads.
export function hearths(group) {
	const rng = random(3061);
	const geometry = new T.BufferGeometry(),
		positions = [],
		data = [],
		index = [];
	function quad(kind, phase, scale, x, z) {
		const n = positions.length / 3;
		for (const [u, v] of [
			[-1, 0],
			[1, 0],
			[-1, 1],
			[1, 1],
		]) {
			positions.push(u, v, kind);
			data.push(phase, scale, x, z);
		}
		index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
	}
	for (let i = 0; i < 12; i++) {
		const a = i * 2.4,
			r = Math.sqrt(i / 12) * 0.29;
		quad(0, rng(), 0.7 + rng() * 0.42, Math.cos(a) * r, Math.sin(a) * r);
		quad(1, rng(), 0.65 + rng(), 0, 0);
		quad(1, rng(), 0.65 + rng(), 0, 0);
		quad(2, rng(), 0.8 + rng() * 0.44, 0, 0);
	}
	geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	geometry.setAttribute("seed", new T.Float32BufferAttribute(data, 4));
	geometry.setIndex(index);
	const t = { value: 0 };
	const material = new T.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		premultipliedAlpha: true,
		uniforms: { t },
		vertexShader: `attribute vec4 seed;
   varying vec3 uvKind;
   varying float age;
   uniform float t;
   void main(){
    uvKind=position;
    float k=position.z,u=position.x,v=position.y,r=seed.x*41.;
    float phase=t*5.3+r;
    vec4 p=modelViewMatrix*vec4(seed.z,.19,seed.w,1.);
    age=fract(seed.x+t*(k<1.5?.68:.28)/seed.y);
    if(k<.5){
     float h=seed.y*(.57+.11*sin(phase)+.076*sin(phase*1.72));
     p.xy+=vec2(.165*u*seed.y+.096*v*v*sin(phase+v*3.1)+.045*v*sin(t*3.),v*h);
    }else if(k<1.5){
     p.xy+=vec2(.012*u+.19*sin(r+age*4.)+.23*age*age,.08+.057*v+age*1.52*seed.y);
    }else{
     p.xy+=vec2(.32*age+.17*sin(r+age*3.),.29+age*2.6);
     p.xy+=vec2(u,(v-.5)*2.)*(.17+age*.46);
    }
    gl_Position=projectionMatrix*p;
   }`,
		fragmentShader: `varying vec3 uvKind;
   varying float age;
   void main(){
    float x=uvKind.x,y=uvKind.y,k=uvKind.z;
    float r=length(vec2(x,y*2.-1.));
    if(k<.5){
     float hot=1.-smoothstep(.0,1.,abs(x)*1.12+y*y);
     vec3 flame=mix(vec3(1.,.22,.025),vec3(1.,.95,.49),hot*hot);
     float a=hot*smoothstep(.0,.16,y);
     gl_FragColor=vec4(flame*a,a*.78);
    }else if(k<1.5){
     float a=(1.-smoothstep(.1,1.,r))*(1.-age);
     gl_FragColor=vec4(vec3(1.,.62,.15)*a,a*.4);
    }else{
     float a=.115*(1.-smoothstep(.08,1.,r))*sin(3.14159*age);
     gl_FragColor=vec4(vec3(.49,.46,.43)*a,a);
    }
   }`,
	});
	const meshes = campfires.map(({ x, z }) => {
		const m = new T.Mesh(geometry, material);
		m.name = "Hearth flame and sparks";
		m.position.set(x, height(x, z), z);
		m.frustumCulled = false;
		group.add(m);
		return m;
	});
	return {
		update(seconds, camera, q) {
			t.value = seconds;
			bank.get("fire:low")[0].material.userData.heat.value =
				0.86 + 0.2 * Math.sin(seconds * 8.9) + 0.11 * Math.sin(seconds * 3.5);
			const low = q === "Low";
			geometry.setDrawRange(0, 24 * (low ? 6 : q === "Medium" ? 9 : 12));
			for (const m of meshes)
				m.visible =
					camera.position.distanceToSquared(m.position) < (low ? 32 : 54) ** 2;
		},
		close() {
			for (const m of meshes) m.removeFromParent();
			material.dispose();
			geometry.dispose();
		},
	};
}
