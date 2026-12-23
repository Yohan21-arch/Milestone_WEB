import {wolfHomes} from '../src/world/habitats.ts'
import {roads,trails} from '../src/world/region.js'
import {height} from '../src/world/land.ts'
import {layout} from '../src/world/settlement.js'
import {simulate} from '../src/core/simulation.ts'
import {encounter} from '../src/combat/encounter.ts'
import R from '@dimforge/rapier3d-compat'

import assert from 'node:assert/strict'
await R.init()
const d=layout(),sim=simulate(d.solids),p=sim.p
const base={forward:1,yaw:0,right:0,sprint:true,jump:false,dodge:false}
const records=[],problems=[]
function route(path,name){
 sim.reset();sim.place(...path[0])
 let ticks=0,travel=0,maxError=0
 for(const [x,z] of path.slice(1)){
  let prev=1e9,bad=0
  while(Math.hypot(x-p.pos.x,z-p.pos.z)>.62){
   const a=p.pos
   sim.tick({...base,yaw:Math.atan2(a.x-x,a.z-z)})
   travel+=Math.hypot(p.pos.x-a.x,p.pos.z-a.z);ticks++
   const now=Math.hypot(x-p.pos.x,z-p.pos.z)
   bad=prev-now<.003?bad+1:0;prev=now
   maxError=Math.max(maxError,Math.abs(p.pos.y-.9-height(p.pos.x,p.pos.z)))
   if(bad>50||ticks>18000){const point=[p.pos.x,p.pos.z].map(v=>+v.toFixed(2));problems.push({name,point,goal:[x,z],near:d.solids.filter(o=>Math.hypot(o.x-point[0],o.z-point[1])<4).map(o=>o.tag)});return}
  }
 }
 records.push({name,ticks,travel,maxError})
}
roads.forEach((v,i)=>{route(v,'road'+i)});trails.forEach((v,i)=>{route(v,'trail'+i)})
route([[0,24],...roads[0],...roads[0].slice().reverse(),[0,24]],'roundtrip')
route([[-135,68],[-94,68]],'bank')
route([[-112,45],[-112,59]],'shallows')
for(const s of [-1,1])for(const axis of ['x','z']){
 const wall=d.solids.find(o=>o.tag==='boundary'&&s*o[axis]>0)
 assert(wall)
 const limit=Math.abs(wall[axis])-wall[axis==='x'?'w':'d']/2
 let ok=false
 for(let cross=-190;cross<=190;cross+=10){
 sim.place(...(axis==='x'?[s*(limit-5),cross]:[cross,s*(limit-5)]))
 for(let i=0;i<140;i++)sim.tick({...base,yaw:axis==='x'?-s*Math.PI/2:s===1?Math.PI:0})
 const v=s*p.pos[axis]
 assert(v<limit);if(v>limit-.5){ok=true;records.push({axis,s,cross,v});break}
 }
 assert(ok)
}
const f=encounter(sim,d.solids,false,wolfHomes)
for(const {x,z} of wolfHomes){
 sim.place(x,z+3)
 for(let i=0;i<75;i++)f.tick({...base,forward:0})
 records.push({x,z,mode:f.w.mode});assert.notEqual(f.w.mode,'idle')
}
sim.reset();f.reset();assert.equal(p.pos.z,24);assert(f.enemies.every(e=>e.w.mode==='idle'))
sim.dispose()
console.log('Completed',records.length,'checks',problems)

assert.equal(problems.length,0)
