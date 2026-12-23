import {clearGround} from './frontier.js'
import {occupied} from "./riverside.js"
import { walkLimit } from "./bounds.ts";
import { sideLane } from "./district.js";
import * as T from "three";
import { random, height, road } from "./land.ts";
import { village } from "../npc/village.ts"
import { sites } from "../lore/sites.ts"
import { river } from "./region.js"
import { homes,outbuildings } from "./district.js"
import { buildings } from "./riverside.js"

// A small set of excluded metre cells keeps foliage away from doors and conversations.
const quiet = new Set()
function reserve(x,z,r){
 for(let a=Math.floor(x-r);a<=Math.ceil(x+r);a++)
 for(let b=Math.floor(z-r);b<=Math.ceil(z+r);b++)
 if(Math.hypot(a-x,b-z)<r)quiet.add(a*1024+b)
}
for(const s of sites)reserve(s.x,s.z,1.5)
for(const n of village){
 let p=n.spawn
 for(const q of [n.spawn,...(n.waypoints??[])]){
 const count=Math.max(1,Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)))
 for(let i=0;i<=count;i++)reserve(p.x+(q.x-p.x)*i/count,p.z+(q.z-p.z)*i/count,1.15)
 p=q
 }
}
for(const [x,z,deg] of [...homes,...outbuildings,...buildings.map(([,x,z,,,a])=>[x,z,a])]){
 const a=deg*Math.PI/180
 for(let i=3;i<=6;i++)reserve(x+i*Math.sin(a),z+i*Math.cos(a),1.6)
}
const protectedCell=(x,z)=>quiet.has(Math.round(x)*1024+Math.round(z))
export function meadow(group){
 const rng=random(197),geometry=new T.BufferGeometry(),positions=[],colors=[],indices=[],tiers=[]
 const palette=[0x778446,0xa4ab5f,0x858d42,0x879b59,0x9b994f]
 function vertex(x,y,z,c,luma){
  positions.push(x,y,z);colors.push(c.r*luma,c.g*luma,c.b*luma)
 }
 // Seeded patches with a curved ribbon for the close blades and single
 // triangles for their neighbours. Each draw range includes complete patches.
 for(let i=0;i<52;i++){
  const angle=rng()*6.283,patch=i%7*2.4,r=.31*Math.sqrt(rng())
  const x=.36*Math.cos(patch)+Math.cos(angle)*r,z=.36*Math.sin(patch)+Math.sin(angle)*r
  const width=.014+.014*rng(),h=.14+.29*rng()**1.5,yaw=rng()*6.283
  const dx=width*Math.sin(yaw),dz=width*Math.cos(yaw),bend=(rng()*.43+.11)*h
  const u=Math.cos(yaw)*bend,v=-Math.sin(yaw)*bend
  const color=new T.Color(palette[(rng()*5)|0])
  const n=positions.length/3
  vertex(x-dx,-.06,z-dz,color,.21);vertex(x+dx,-.06,z+dz,color,.28)
  if(i%3===0){
   vertex(x+u*.22-dx*.7,h*.63,z+v*.22-dz*.7,color,.73)
   vertex(x+u*.22+dx*.7,h*.63,z+v*.22+dz*.7,color,.91)
   indices.push(n,n+1,n+2,n+2,n+1,n+3,n+2,n+3,n+4)
  }else indices.push(n,n+1,n+2)
  vertex(x+u,h,z+v,color,1.18)
  if(i===10||i===33){
   const start=positions.length/3
   const petal=new T.Color(i===10?0xefcb71:0xe3dfc3)
   vertex(x+u,h-.014,z+v,petal,.69)
   for(let k=0;k<5;k++){
    vertex(x+u+.034*Math.cos(k*1.257),h+.018,z+v+.034*Math.sin(k*1.257),petal,1.12)
    indices.push(start,start+k+1,start+(k+1)%5+1)
   }
  }
  if([29,39,51].includes(i))tiers.push(indices.length)
 }
 geometry.setIndex(indices)
 geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const breeze={value:0},limit={value:13}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{breeze,grassLimit:limit})
  s.vertexShader='uniform float breeze,grassLimit;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 anchor=instanceMatrix[3].xyz;
  float rank=fract(sin(dot(anchor.xz,vec2(1.7,2.9)))*319.);
  float farEdge=grassLimit-3.-rank*grassLimit*.22;
  float fade=1.-smoothstep(farEdge-3.,farEdge,length(anchor.xz-cameraPosition.xz));
  transformed.y=mix(-.09,position.y,fade);
  `).replace('#include <project_vertex>',`#include <project_vertex>
   float gust=.67*sin(dot(anchor.xz,vec2(.54,.25))-breeze*1.74)+.33*sin(dot(anchor.xz,vec2(-.31,.74))-breeze*2.22);
   vec3 wind=vec3(1.,-.08,.41)*(.037+.075*gust)*pow(max(0.,transformed.y*2.3),2.);
   gl_Position+=projectionMatrix*viewMatrix*vec4(wind,0.);
   vColor.rgb*=.82+.29*rank;`)
 }
const mesh = new T.InstancedMesh(geometry, mat, 7600),
		obj = new T.Object3D();
	mesh.frustumCulled = false;
	mesh.name = "Valley verge";
	mesh.count = 0;
	group.add(mesh);
	const keys=new Int32Array(72*72).fill(-2147483648),counts=new Uint8Array(72*72),cached=new Float32Array(72*72*32)
 function fill(i,j){
  const rand = random(Math.imul(i, 73856093) ^ Math.imul(j, 19349663)),
					x = i + rand(),
					z = j + rand();
				const y = height(x, z),
					edge = road(x, z);
				const lane = edge < 0.45 && sideLane(x, z);
				if (
					protectedCell(x,z) || y < -0.96 || occupied(x,z) || clearGround(x,z) ||
					(!lane && edge < .43) ||
					(Math.abs(x) < 3.46 && z > -17 && z < 85) ||
					(Math.abs(x + 58) < 6 && Math.abs(z - 155) < 5) ||
					(Math.abs(x) < 10 && z > -35 && z < -16) ||
					(x > -28 && x < -9 && z > 32 && z < 46.5) ||
					(x > 15 && x < 33 && z > 52 && z < 60) ||
					(Math.abs(x) < 10.5 && z > 24 && z < 37)
				)
					return;
				const garden = Math.abs(x) < 41 && z > -36 && z < 78;
				if (
					!garden &&
					!lane &&
					rand() >
						(edge < 1.7 ? 0.98 : 0.7 + 0.22 * Math.sin(x * 0.46 + z * 0.57))
				)
					return;
				obj.position.set(x, y - 0.024, z);
				const bank=Math.abs(x-river(z))<11
     const spread=.72+.29*rand()
     const rise=(lane?.37:edge<1.55?.55:garden?.72:bank?1.23:.98)*(.69+.68*rand())
     obj.scale.set(spread,rise,spread)
     obj.rotation.y=rand()*6.28;
				obj.updateMatrix();
				mesh.setMatrixAt(mesh.count++, obj.matrix);
				// Fill gaps with an offset, shorter tuft in the same instance buffer.
				// Two per cell at most, even at the 34 m High radius.
				if (
					(garden && edge > 0.65 && rand() < 0.78) ||
					(lane && rand() < 0.72)
				) {
					const u = x + rand() - 0.5,
						v = z + rand() - 0.5;
					if(protectedCell(u,v)||clearGround(u,v)||occupied(u,v))return
                    if (
						lane
							? !sideLane(u, v)
							: road(u, v) < 0.48 || (Math.abs(u) < 3.46 && v > -17 && v < 85)
					)
						return;
					obj.position.set(u, height(u, v) - 0.026, v);
					obj.scale.multiplyScalar(0.76);
					obj.rotation.y += 1.8;
					obj.updateMatrix();
					mesh.setMatrixAt(mesh.count++, obj.matrix);
				}
 }
 let old = "";
	function update(cam, q) {
		const cx = Math.round(cam.position.x / 4) * 4,
			cz = Math.round(cam.position.z / 4) * 4;
		const id = cx + "/" + cz + q;
		if (id === old) return;
		old = id;
		const range = q === "Low" ? 13 : q === "High" ? 34 : 25;
		limit.value=range
    geometry.setDrawRange(0,tiers[q==="Low"?0:q==="Medium"?1:2])
    mesh.count = 0;
    for (let i = cx - range; i <= cx + range; i++)
			for (let j = cz - range; j <= cz + range; j++) {
				const d = (i - cx) ** 2 + (j - cz) ** 2;
				if (
					d > range * range ||
					Math.abs(i) > walkLimit ||
					Math.abs(j) > walkLimit
				)
					continue;
				// Cache both accepted and empty cells. A 72 m rolling window
        // covers the largest visible diameter without touching the seed.
        const slot=((i+576)%72)*72+(j+576)%72,key=i*1024+j
        const at=mesh.count*16,buf=mesh.instanceMatrix.array,base=slot*32
        if(keys[slot]===key){
          const n=counts[slot]
          for(let k=0;k<n*16;k++)buf[at+k]=cached[base+k]
          mesh.count+=n
        }else{
          const before=mesh.count
          fill(i,j)
          keys[slot]=key
          counts[slot]=mesh.count-before
          for(let k=0;k<counts[slot]*16;k++)cached[base+k]=buf[at+k]
        }
			}
		mesh.instanceMatrix.clearUpdateRanges();if(mesh.count)mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);mesh.instanceMatrix.needsUpdate = true;
	}
	return {
		update,
        animate(t,light){breeze.value=t;mat.color.copy(light)},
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
   float patchTone=texture2D(fibre,p*.097).r-.49;
   vec3 micro=texture2D(fibre,p+patchTone*.052).rgb;
   vec3 grit=texture2D(fibre,mat2(1.54,-1.21,1.21,1.54)*p).rgb;
   float green=smoothstep(-.02,.055,diffuseColor.g-diffuseColor.r);
   diffuseColor.rgb*=mix(vec3(.91,.91,.935),vec3(.83,.88,.99),green);
   diffuseColor.rgb*=max(vec3(.49),1.+(micro-.49)*1.05+(grit-.49)*.56+patchTone*vec3(.86,.53,.28));`,
			);
	};
	return tex;
}
