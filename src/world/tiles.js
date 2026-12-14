import {grain,meadow} from './meadow.js'
import {soilImage} from './assets.js'
import * as T from 'three'
import {river} from './region.js'
import {field,random} from './land.ts'
const side=33
// Y samples are already on the integer grid in X-major order. Cache the invariant normals.
const normals=new Float32Array(field.length*3)
for(let x=0;x<513;x++)for(let z=0;z<513;z++){
 const k=x*513+z,a=field[x?k-513:k]-field[x<512?k+513:k],b=field[z?k-1:k]-field[z<512?k+1:k],inv=1/Math.sqrt(4+a*a+b*b)
 normals[k*3]=a*inv;normals[k*3+1]=2*inv;normals[k*3+2]=b*inv
}
function index(coarse){
 const tris=[]
 for(let i=0;i<32;i+=coarse?2:1)for(let j=0;j<32;j+=coarse?2:1){
  const a=i+j*side
  if(!coarse){tris.push(a,a+33,a+1,a+1,a+33,a+34);continue}
  // Maintain 1 m border samples on coarse tiles. Fan only the four edge strips.
  if(i&&j&&i<30&&j<30)tris.push(a,a+66,a+2,a+2,a+66,a+68)
  else{
   const rim=[0,...(!i?[33]:[]),66,...(j===30?[67]:[]),68,...(i===30?[35]:[]),2,...(!j?[1]:[]),0]
   for(let k=1;k<rim.length;k++)tris.push(a+34,a+rim[k-1],a+rim[k])
  }
 }
 return new T.Uint16BufferAttribute(tris,1)
}
function stream(){
 const pos=[],col=[],idx=[],rng=random(81)
 for(let z=-256;z<=256;z++){
  const x=river(z)
  for(let i=-8;i<=8;i++){
   const n=pos.length/3
   pos.push(x+i,-1+.012*Math.sin(i*2+z*.61),z)
   const c=new T.Color(0x386b70).lerp(new T.Color(0x87a393),Math.min(1,i*i/32)).multiplyScalar(.95+.12*rng())
   col.push(...c.toArray())
   if(z<256&&i<8)idx.push(n,n+17,n+1,n+1,n+17,n+18)
  }
 }
 for(let j=0;j<2100;j++){
  const z=rng()*510-255,x=river(z)+rng()*9-4.5,n=pos.length/3
  pos.push(x,-.974,z,x+.16+rng()*.56,-.974,z+.025,x+.09,-.974,z-.012-rng()*.06)
  idx.push(n,n+1,n+2)
  for(let i=0;i<3;i++)col.push(.25,.42,.41)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}
export function tiles(group){
 const map=new T.Texture(soilImage);map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshLambertMaterial({map})
 const detail=grain(material), grass=meadow(group);const water=stream();group.add(water)
 const live=new Map(),pool=[],fine=index(false),coarse=index(true)
 let loads=0,drops=0,passes=0,peakMs=0,lastQ='',lastX=1e4,lastZ=1e4,swaps=0
 function bind(x,z){
   let m=pool.pop()
   if(!m){
     const geo=new T.BufferGeometry()
     for(const [key,n] of [['position',3],['normal',3],['uv',2]])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(1089*n),n).setUsage(T.DynamicDrawUsage))
     m=new T.Mesh(geo,material);m.receiveShadow=true;group.add(m)
   }
   const g=m.geometry,{position,normal,uv}=g.attributes
   for(let j=0;j<=32;j++)for(let i=0;i<=32;i++){
     const u=x+i,v=z+j,k=j*33+i
     const p=(u+256)*513+v+256
     position.setXYZ(k,u,field[p],v);uv.setXY(k,(u+256)/512,(256-v)/512)
     normal.setXYZ(k,normals[3*p],normals[3*p+1],normals[3*p+2])
   }
   position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true
   g.computeBoundingSphere();m.visible=true;loads++
   return m
 }
 function update(camera,q){
   grass.update(camera,q);const {x,z}=camera.position
   if(lastQ===q&&(x-lastX)**2+(z-lastZ)**2<2.25)return
   const start=performance.now()
   passes++;lastQ=q;lastX=x;lastZ=z
   const radius=q==='Low'?112:q==='Medium'?144:176
   water.visible=Math.abs(x+112)<radius+26
   const distance=(a,b)=>Math.hypot(Math.max(0,Math.abs(x-a-16)-16),Math.max(0,Math.abs(z-b-16)-16))
   for(const [key,o] of live)if(distance(o.a,o.b)>radius+5){
      o.m.visible=false;pool.push(o.m);live.delete(key);drops++
   }
   for(let a=-256;a<256;a+=32)for(let b=-256;b<256;b+=32){
    const d=distance(a,b)
    if(d>radius)continue
    const key=a+b*32
    if(!live.has(key))live.set(key,{a,b,m:bind(a,b)})
    const g=live.get(key).m.geometry,idx=d<(g.index===fine?33:28)?fine:coarse
    if(g.index!==idx){g.setIndex(idx);swaps++}
   }
   peakMs=Math.max(peakMs,performance.now()-start)
 }
 return {map,update,stats:()=>({live:live.size,spare:pool.length,loads,drops,swaps,passes,peakMs}),close(){
   for(const o of live.values())pool.push(o.m)
   for(const m of pool){m.removeFromParent();m.geometry.dispose()}
   pool.length=0;grass.close();detail.dispose();live.clear();material.dispose();map.dispose();water.geometry.dispose();water.material.dispose()
 }}
}
