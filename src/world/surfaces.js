import * as T from "three";

// Shared with the existing atlas materials, including late-loaded house tiers.
export const lampLevel = { value: 0 };
export function finishHouse(mat) {
	mat.roughness = 0.91;
	mat.color.setHex(0xf3ebdc);
	mat.normalScale.multiplyScalar(0.88);
	const stain = mat.onBeforeCompile;
	mat.onBeforeCompile = (s) => {
		stain(s);
		s.uniforms.lamps = lampLevel;
		s.vertexShader =
			"varying float pane; varying vec3 facade;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
    facade=position;
    // The house atlas reserves this tile for leaded glass on every tier.
    pane=(uv.x>.009 && uv.x<.237 && uv.y>.18 && uv.y<.332)?1.:0.;
    #ifdef USE_INSTANCING
    pane*=.65+.35*fract(dot(instanceMatrix[3].xz,vec2(.37,.11))+floor(position.y*.4)*.39);
    #endif`,
			);
		s.fragmentShader =
			"varying float pane; varying vec3 facade; uniform float lamps;\n" +
			s.fragmentShader
				.replace(
					"#include <map_fragment>",
					`#include <map_fragment>
   // Damp footing, worn plaster and cooler slate. Keep the original normal and roughness maps.
   float wear=smoothstep(.0,1.42+0.31*sin(facade.x*4.+facade.z*3.),facade.y);
   diffuseColor.rgb*=mix(vec3(.61,.67,.62),vec3(1.),wear);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.58,.12))),.105);
   if(facade.y>4.55)diffuseColor.rgb*=vec3(.83,.9,.99);`,
				)
				.replace(
					"#include <emissivemap_fragment>",
					`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(1.65,.65,.135)*lamps*smoothstep(.49,1.,pane);`,
				);
	};
}

export function finishEstate(material) {
	if (material.name.includes("amber glass")) {
		material.emissiveIntensity = 0.22;
		material.onBeforeCompile = (s) => {
			s.uniforms.lamps = lampLevel;
			s.fragmentShader =
				"uniform float lamps;\n" +
				s.fragmentShader.replace(
					"#include <emissivemap_fragment>",
					`#include <emissivemap_fragment>
     totalEmissiveRadiance*=1.+lamps*24.;`,
				);
		};
		return;
	}
	material.roughness = material.name.includes("stone") ? 0.98 : 0.89;
	material.color.setHex(material.name.includes("stone") ? 0xd7d4c9 : 0xefe4d5);
}
export function waterSurface() {
	const mat = new T.MeshBasicMaterial({
		vertexColors: true,
		side: T.DoubleSide,
	});
	const flow = { value: 0 },
		sky = { value: new T.Color() },
		key = { value: new T.Vector3() },
		shine = { value: 0 };
	mat.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, { flow, sky, key, shine });
		s.vertexShader =
			"varying vec3 channel;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
    channel=position;`,
			);
		s.fragmentShader =
			"varying vec3 channel; uniform vec3 sky,key; uniform float flow,shine;\n" +
			s.fragmentShader.replace(
				"#include <color_fragment>",
				`#include <color_fragment>
    vec2 p=channel.xz;
    float a=sin(dot(p,vec2(1.9,6.3))-flow*1.78+sin(p.x*3.1+flow*.41));
    float b=sin(dot(p,vec2(-3.8,13.8))-flow*2.1+2.*a);
    vec3 n=normalize(vec3(.046*b,1.,.064*a+.025*b));
    vec3 view=normalize(cameraPosition-channel);
    float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
    float glint=pow(max(dot(reflect(-view,n),key),0.),82.);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.90+.08*a+.045*b),sky,.09+.56*rim)
      +shine*vec3(1.,.91,.71)*(glint+.045*max(a*b,0.));`,
			);
	};
	return {
		mat,
		update(t, day, horizon, direction, altitude) {
			flow.value = t;
			sky.value.copy(horizon);
			key.value.copy(direction);
			shine.value = (0.16 + 0.84 * day) * altitude;
			mat.color.setRGB(0.14 + 0.61 * day, 0.23 + 0.64 * day, 0.39 + 0.55 * day);
		},
	};
}
