import * as T from "three";
import { daylight } from "./time.ts";
import { lampLevel } from "./surfaces.js";

const color = (hex) => new T.Color(hex);
const night = color(0x111d39),
	blue = color(0x528fc1),
	dusk = color(0x6b6590);
const farNight = color(0x354666),
	farDay = color(0xd6dedb),
	coral = color(0xf4a374);
const sunWhite = color(0xfff1d6),
	gold = color(0xffae68),
	moon = color(0xabcaff);
const air = color(0xe0ebfd),
	soil = color(0xc3b095),
	earth = color(0x625e78);
const nightGrass = color(0x627393),
	grass = color(0xf2efda);
export function skyMaterial() {
	const uniforms = {
		zenith: { value: blue.clone() },
		horizon: { value: farDay.clone() },
		solar: { value: new T.Vector3() },
		stars: { value: 0 },
		warm: { value: 0 },
	};
	return new T.ShaderMaterial({
		uniforms,
		side: T.BackSide,
		depthWrite: false,
		toneMapped: false,
		vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
		fragmentShader: `varying vec3 ray;
   uniform vec3 zenith,horizon,solar;
   uniform float stars,warm;
   float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   void main(){
    vec3 d=normalize(ray);
    float y=max(0.,d.y);
    float s=dot(d,solar);
    vec3 sky=mix(horizon,zenith,1.-exp(-y*3.45));
    sky+=warm*vec3(.53,.19,.045)*pow(max(0.,s),6.);
    if(stars>.001&&d.y>.02){
     vec2 p=d.xz/(d.y+1.)*180.;
     float t=hash(floor(p));
     float r=length(fract(p)-.5);
     sky+=vec3(.86,.9,1.)*smoothstep(.94,1.,t)*(1.-smoothstep(.01,.16,r))*stars*smoothstep(.02,.25,d.y);
    }
    vec3 glow=mix(vec3(.98,.91,.68),vec3(1.,.58,.24),warm);
    float gate=smoothstep(-.16,.03,solar.y);
    sky+=glow*gate*(.35*pow(max(s,0.),44.)+1.3*smoothstep(.99955,.99976,s));
    sky+=vec3(.69,.85,1.)*(1.-gate)*(.13*pow(max(-s,0.),70.)+.9*smoothstep(.99952,.99966,-s));
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`,
	});
}

export function atmosphere(scene, env, sun, fill) {
	const u = env.sky.material.uniforms;
	const ground = new T.Color(),
		direction = new T.Vector3(),
		prior = new T.Vector3();
	const white = color(0xffffff),
		haze = color(0x8696ba);
	let last = -1;
	return (time, q) => {
		const { angle, day, stars, warmth, lamps } = daylight(time.hour);
		const t = time.animation;
		lampLevel.value = lamps;
		u.zenith.value
			.copy(night)
			.lerp(blue, day)
			.lerp(dusk, warmth * 0.51);
		u.horizon.value
			.copy(farNight)
			.lerp(farDay, day)
			.lerp(coral, warmth * 0.83);
		u.stars.value = stars;
		u.warm.value = warmth;
		const solar = u.solar.value
			.set(Math.cos(angle), Math.sin(angle), Math.sin(angle) * 0.43)
			.normalize();
		direction.copy(solar).multiplyScalar(solar.y >= 0 ? 1 : -1);
		direction.y = Math.max(0.13, direction.y);
		direction.normalize();
		sun.position.copy(sun.target.position).addScaledVector(direction, 72);
		// Exchange the shadow caster at zero light. Reuse cached depth between small rotations.
		const altitude = T.MathUtils.smoothstep(Math.abs(solar.y), 0, 0.34);
		sun.intensity = altitude * (solar.y > 0 ? 2.04 : 0.48);
		if (solar.y > 0) sun.color.copy(sunWhite).lerp(gold, warmth * 0.94);
		else sun.color.copy(moon);
		if (
			prior.distanceToSquared(direction) > (q === "Low" ? 0.00023 : 0.000056) ||
			t < last
		) {
			prior.copy(direction);
			sun.shadow.needsUpdate = true;
			last = t;
		}
		fill.color
			.copy(moon)
			.lerp(air, day)
			.lerp(coral, warmth * 0.31);
		fill.groundColor.copy(earth).lerp(soil, day);
		fill.intensity = 0.46 + day * 0.84 + warmth * 0.19;
		scene.environmentIntensity = 0.105 + 0.32 * day;
		scene.fog.color.copy(u.horizon.value);
		scene.fog.density =
			(q === "Low" ? 0.0128 : 0.011) + 0.0016 * (1 - day) + 0.0013 * warmth;
		env.peaks.material.color
			.copy(haze)
			.multiplyScalar(0.18)
			.lerp(white, day)
			.lerp(coral, 0.35 * warmth);
		ground
			.copy(nightGrass)
			.lerp(grass, day)
			.lerp(coral, 0.34 * warmth);
		env.land.grass.animate(t, ground);
		env.land.flow.update(t, day, u.horizon.value, direction, altitude);
	};
}
