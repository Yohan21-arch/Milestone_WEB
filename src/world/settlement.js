import {buildWoodland} from "./woodland.js"
import {inCamp,inCourt,atWatch} from './frontier.js'
import {buildFrontier,clearNorthernTrunks} from './buildFrontier.js'
import {district as riverside} from './riverside.js'
import {buildRiverside} from './buildRiverside.js'
import {half,limit} from './bounds.ts'
import { sites, shapes } from '../lore/sites.ts'
import {makeProps} from './props.js'
import {populate} from './populate.js'
import * as T from "three";
import {buildVillage} from "./buildVillage.js";
import {homes} from "./district.js";
import { bank, buildings } from "./assets.js";
import { height, road, seedRoad, random } from "./land.ts";
import ruins from "./ruin.json" with { type: "json" };

import plants from "./plants.json" with { type: "json" };
export const houses = homes
const seedHomes = [
	[-7, 19, 90],
	[7, 26, -90],
	[-8, 6, 90],
	[9, 4, -90],
	[-10, -5, 90],
	[9, -6, -90],
];
const up = new T.Vector3(0, 1, 0),
	rot = (v, y) => new T.Vector3(...v).applyAxisAngle(up, y);
export function layout(population=980) {
	const items = [],
		solids = [],
		trees = [],
		rng = random(80041);
	const removed=new Set();
 let seeding=true;
	const place = (
		id,
		x,
		y,
		z,
		yaw = 0,
		scale = [1, 1, 1],
		kind = "structure",
	) => {
		const item = { id, x, y, z, yaw, scale, kind, rank: rng(), tier: null };
		// Keep rank draws stable even for culled instances and their collision proxies.
        const gap=road(x,z)
        const margin=kind==='tree'?2.45*scale[0]:kind==='ground'?.5:
          id==='rock'?1.22*scale[0]:({fence:1.6,sign:.42,barrel:.4,crate:.64,cart:2.15,cordwood:1.35,fallen_log:2.35})[id]
        const district=Math.abs(x)<41 && z> -38 && z<78
        const corridor=population>250 && ((margin!==undefined && gap<margin) || (kind==='ground' && y<-1))
        const frontier=seeding && (inCamp(x,z)&&id!=='fire'||inCourt(x,z)||atWatch(x,z)&&id!=='watch')
        if(seeding && (district || corridor || riverside(x,z)||frontier)) removed.add(item)
        else items.push(item);
		return item;
	};
	function box(o, c, e, round = false) {
		if(removed.has(o))return;
		const p = rot(
			c.map((n, i) => n * o.scale[i]),
			o.yaw,
		);
		solids.push({
			tag: o.id,
			x: o.x + p.x,
			y: o.y + p.y,
			z: o.z + p.z,
			w: e[0] * 2 * o.scale[0],
			h: e[1] * 2 * o.scale[1],
			d: e[2] * 2 * o.scale[2],
			round,
			yaw: o.yaw,
		});
	}
	// Consume the historical rank draws to preserve scenery outside the district.
	for(let i=0;i<seedHomes.length*4+ruins.instances.length;i++)rng()
	function free(x, z, pad) {
		return (
			Math.abs(x) < 34 &&
			Math.abs(z) < 34 &&
			seedRoad(x, z) > pad &&
			!(Math.abs(x) < 8 + pad && Math.abs(z + 27) < 7 + pad) &&
			!seedHomes.some(
				([a, b]) => Math.abs(x - a) < 4.5 + pad && Math.abs(z - b) < 4.7 + pad,
			) &&
			!(x > 1 && x < 16 && z > 12 && z < 24)
		);
	}
	for (let i = 0; trees.length < (population>250?100:population) && i < 140000; i++) {
		const x = rng() * 68 - 34,
			z = rng() * 68 - 34;
		if (
			!free(x, z, 1.2) ||
			trees.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 4.1)
		)
			continue;
		const v = rng(),
			id = v < 0.36 ? "mature_oak" : v < 0.72 ? "pine" : "young_tree",
			s = 0.75 + rng() * 0.4,
			o = place(
				id,
				x,
				height(x, z) - 0.025,
				z,
				rng() * 6.28,
				[s, s, s],
				"tree",
			);
		trees.push(o);
		const c = plants[id][0];
		box(o, c.center, [c.radius, c.halfHeight, c.radius], true);
		for (let j = 0; j < 5; j++) {
			const a = x + (rng() - 0.5) * 6,
				b = z + (rng() - 0.5) * 6;
			if (!free(a, b, 0.12)) continue;
			const id = [
					"forest_bush",
					"fern",
					"grass_cluster",
					"grass_cluster",
					"fern",
				][j],
				s = 0.76 + rng() * 0.55;
			place(id, a, height(a, b) - 0.012, b, rng() * 6.28, [s, s, s], "ground");
		}
	}
	for (const [x, z] of [
		[16, -8],
		[-17, 11],
		[22, -17],
		[-12, -17],
	]) {
		const o = place(
			"fallen_log",
			x,
			height(x, z) - 0.06,
			z,
			0,
			[1, 1, 1],
			"log",
		);
		if(removed.has(o))continue;
		const c = plants.fallen_log[0];
		solids.push({
			x: x + c.center[0],
			y: o.y + c.center[1],
			z: z + c.center[2],
			tag: "fallen_log",
			h: 0.84,
			w: 4.5,
			d: 0.84,
			round: false,
			capsule: true,
		});
	}
	if(population>250)populate({place,box,plants,trees,rng,houses:seedHomes},population)
 seeding=false
 buildVillage(place,box,solids)
 buildRiverside(place,box)
 buildFrontier(place,box,solids)
 for (const s of [-1, 1])
		for (const side of [true, false])
			solids.push({
				x: side ? 0 : s * (limit + 2),
				y: 6,
				z: side ? s * (limit + 2) : 0,
				w: side ? 2 * limit + 10 : 4,
				h: 110,
				d: side ? 4 : 2 * limit + 10,
				round: false,
				tag: "boundary",
			});
	// Append after all seeded placements so existing scenery is identical.
 for(const site of sites){
   const {x,z,type,yaw}=site, {foot,height:h}=shapes[type]
   const o=place('lore_'+type,x,height(x,z),z,yaw,[1,1,1],'prop')
   box(o,[0,h/2,0],[foot,h/2,foot],true)
 }
 clearNorthernTrunks(items,solids)
 if(population>250)buildWoodland(items,solids,place,box)
 return { items, solids, trees: items.filter(o=>o.kind==="tree").length };
}
export function scenery(group,items){
 const disposeProps=makeProps(),cells=new Map(),capacities=new Map()
 const matrix=new T.Matrix4()
 const batches=new Map(),eye=new T.Vector3(9999,0,9999),rotation=new T.Quaternion()
 const frustum=new T.Frustum(),proj=new T.Matrix4(),ball=new T.Sphere()
 const levels=['high','medium','low','impostor']
 for(const o of items){
   const key=Math.floor(o.x/32)+32*Math.floor(o.z/32)
   if(!cells.has(key))cells.set(key,{all:[],solid:[]})
   const cell=cells.get(key)
   cell.all.push(o)
   if(o.kind!=='ground')cell.solid.push(o)
   capacities.set(o.id,(capacities.get(o.id)||0)+1)
 }
 const color=new T.Color()
 const treeLods={Low:[7,15,24],Medium:[11,23,36],High:[16,32,48]}
 const builtLods={Low:[8,19,Infinity],Medium:[13,28,Infinity],High:[19,40,Infinity]}
 let revision=-1,changes=0,updates=0,lastQ='',sx=Infinity,sz=Infinity,visible=0,active=0
 function draw(o,tier,shadow,dx,dz){
   const key=(shadow?'#':'')+o.id+':'+tier
   let b=batches.get(key)
   if(!b){
     const parts=bank.get(o.id+':'+tier)
     if(!parts)throw Error('Missing mesh '+key)
     b=parts.map(p=>{
       const m=new T.InstancedMesh(p.geometry,p.material,capacities.get(o.id))
       m.name=key;m.count=0;m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=!shadow
       m.instanceMatrix.setUsage(T.DynamicDrawUsage)
       if(shadow)m.layers.set(1)
       group.add(m);return m
     })
     batches.set(key,b)
   }
   const yaw=tier==='impostor'?Math.atan2(dx,dz):o.yaw,c=Math.cos(yaw),s=Math.sin(yaw)
   const x=o.scale[0],y=o.scale[1],z=o.scale[2]
   matrix.set(c*x,0,s*z,o.x,0,y,0,o.y,-s*x,0,c*z,o.z,0,0,0,1)
   for(const m of b){
     if(!shadow&&(o.id==='house'||o.id==='rock'||o.id==='stall'))m.setColorAt(m.count,color.set(o.tint??0xffffff))
     m.setMatrixAt(m.count++,matrix)
   }
 }
 function update(camera,q,force=false,sun){
   if(!force&&revision===buildings.revision&&lastQ===q&&eye.distanceToSquared(camera.position)<.66&&Math.abs(rotation.dot(camera.quaternion))>.9988)return
   revision=buildings.revision;updates++;lastQ=q;eye.copy(camera.position);rotation.copy(camera.quaternion)
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const shadow=force||Math.hypot(eye.x-sx,eye.z-sz)>23
   if(shadow&&sun){
    sx=eye.x;sz=eye.z
    const y=height(sx,sz)
    sun.position.sub(sun.target.position);sun.target.position.set(sx,y,sz);sun.position.add(sun.target.position)
    sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true
   }
   for(const [k,b] of batches)if(shadow||k[0]!=='#')for(const m of b)m.count=0
   const low=q==='Low',mid=q==='Medium',range=low?112:mid?144:176
   const tree=treeLods[q],built=builtLods[q]
   visible=active=0
   for(let i=Math.max(-half/32,Math.floor((eye.x-range)/32));i<=Math.min(half/32-1,Math.floor((eye.x+range)/32));i++)
   for(let j=Math.max(-half/32,Math.floor((eye.z-range)/32));j<=Math.min(half/32-1,Math.floor((eye.z+range)/32));j++){
    const cell=cells.get(i+j*32);if(!cell||Math.hypot(eye.x-i*32-16,eye.z-j*32-16)>range+23)continue
    active++
    // Reuse original order. Even the nearest corner of a far cell is
    // beyond the herb cutoff. Ground plants never cast the proxy shadows.
    const far=Math.hypot(eye.x-i*32-16,eye.z-j*32-16)>(low?19:mid?29:42)+23
    for(const o of far?cell.solid:cell.all){
      const dx=eye.x-o.x,dz=eye.z-o.z,d2=dx*dx+dz*dz
      const herb=o.kind==='ground',wood=o.kind==='tree'
      const crop=o.kind==='crop'
      if(shadow&&!herb&&!crop&&d2<78**2)draw(o,'low',true,dx,dz)
      const max=crop?(low?67:92):herb?(low?19:mid?29:42):wood?(low?73:mid?98:124):o.id==='watch'?range+6:o.kind==='prop'&&o.id!=='bridge'?range*.7:range
      if(d2>max*max||herb&&o.rank>(low?.38:mid?.72:1))continue
      const dist=Math.sqrt(d2)
      ball.center.set(o.x,o.y+(wood?4:o.id==='watch'?8:1),o.z)
      ball.radius=(o.kind==='estate'?23:herb?1.9:wood?11:o.id==='watch'||o.id==='bridge'?12:o.kind==='hall'?12:o.kind==='structure'?8:crop?1.6:4)+dist*.16+1
      if(!frustum.intersectsSphere(ball))continue
      if(o.kind==='estate'){
        const tier=buildings.tier(o.id,q,dist)
        o.tier=levels.indexOf(tier);visible++;draw(o,tier,false,dx,dz);continue
      }
      if(crop){visible++;draw(o,'low',false,dx,dz);continue}
      const thresholds=wood?tree:built
      let l=o.tier??0
      while(l<3&&dist>thresholds[l]+1.2)l++
      while(l>0&&dist<thresholds[l-1]-1.2)l--
      if(o.tier!==null&&o.tier!==l)changes++
      o.tier=l;visible++
      draw(o,o.kind==='hall'||o.kind==='prop'||o.id==='barrel'?'low':levels[l],false,dx,dz)
    }
   }
   for(const [k,b] of batches)if(shadow||k[0]!=='#')for(const m of b){
    m.visible=m.count>0
    if(m.count)for(let i=0;i<(m.instanceColor?2:1);i++){const a=i?m.instanceColor:m.instanceMatrix;
      a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
    }
   }
 }
 return {update,stats:()=>({batches:batches.size,lodChanges:changes,visible,active,updates}),close(){
  for(const b of batches.values())for(const m of b){m.dispose();m.removeFromParent()}
  batches.clear();cells.clear();disposeProps()
 }}
}
