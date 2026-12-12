import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bank} from './assets.js'
import {random} from './land.ts'
// Bake small kit pieces into a single shared vertex-coloured Lambert draw per prop.
export function makeProps(){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),r=random(443),owned=[]
 const wood=0x72513a,dark=0x44352c,rope=0xc19a60,iron=0x353635,cloth=0xb28a54
 let parts=[]
 function add(g,x,y,z,c,az=0,ax=0,ay=0){
   if(g.index)g=g.toNonIndexed()
   g.deleteAttribute('uv')
   g.rotateZ(az).rotateX(ax).rotateY(ay).translate(x,y,z)
   const col=new T.Color(c).multiplyScalar(.8+.33*r())
   const v=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<v.length;i+=3)col.toArray(v,i)
   g.setAttribute('color',new T.BufferAttribute(v,3));parts.push(g)
 }
 const box=(x,y,z,w,h,d,c,...a)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,...a)
 function bake(id){
   const geometry=mergeGeometries(parts);parts=[]
   bank.set(id+':low',[{geometry,material:mat}]);owned.push({id,geometry})
 }
 for(let i=0;i<60;i++)box(-10+(i+.5)/3,.014+r()*.009,0,.33,.066,3.94+r()*.12,wood)
 for(const s of [-1,1]){
   box(0,-.17,s*1.52,20,.32,.29,dark)
   for(let j=-10;j<=10;j+=2){
     box(j,-.27,s*1.84,.21,2.85,.21,wood)
     box(j,1,s*1.84,.23,.12,.23,iron)
     if(j!==10){
       box(j+1,.98,s*1.84,2.04,.12,.14,wood)
       box(j+1,.42,s*1.84,2.19,.1,.1,dark,j%4?.39:-.39)
     }
   }
 }
 bake('bridge')
 for(const s of [-1,1]){
   box(1.45*s,.42,0,.14,1.55,.15,dark)
   box(0,.61+s*.24,0,3,.135,.1,wood,s*.022)
 }
 bake('fence')
 box(0,.97,0,.17,2.46,.17,dark)
 for(const i of [-1,1]){
   box(.28*i,1.68+i*.19,0,1.18,.27,.11,wood)
   box(.87*i,1.68+i*.19,0,.19,.19,.1,rope,.785)
   box(.42*i,1.68+i*.19,.06,.31,.055,.02,rope)
 }
 bake('sign')
 for(const x of [-1.4,1.4])for(const z of [-.72,.72])box(x,1,z,.11,2.46,.11,dark)
 box(0,.81,0,3.14,.12,1.7,wood)
 for(let i=0;i<10;i++){
   box(-1.44+i*.32,2.21,0,.321,.055,2.16,i%2?0x983e2a:0xe0c280,0,.16)
   box(-1.44+i*.32,1.94,1.05,.321,.23,.05,i%2?0x983e2a:0xe0c280)
   box(-1.36+i*.3,.35,.73,.296,.79,.08,wood)
 }
 for(let i=0;i<52;i++)add(new T.IcosahedronGeometry(.1),r()*2.54-1.27,.93+r()*.14,r()*.85-.25,i%3?0xaa5424:0x839345)
 bake('stall')
 for(const s of [-1,1]){
   box(s*.83,.87,0,2.61,.055,3.96,cloth,-s*.844)
   for(const z of [-1.83,1.83])box(s*.81,.9,z,2.85,.09,.1,dark,-s*.845)
   box(s*1.66,.12,0,.13,.16,4.1,dark)
 }
 box(0,1.88,0,.12,.14,4.48,dark)
 add(new T.ConeGeometry(1.74,1.91,4,1,true,Math.PI/2),0,.93,-1.8,0x846035)
 box(0,.09,0,1.85,.15,3.15,0x433637)
 bake('tent')
 for(let j=0;j<12;j++)add(new T.DodecahedronGeometry(.17),.62*Math.cos(.524*j),.07,.62*Math.sin(.524*j),0x595751)
 for(let j=0;j<5;j++){
  box(0,.2,0,1,.13,.16,0x37211b,0,0,j)
  add(new T.ConeGeometry(.14,.27+.27*r(),5),r()*.39-.2,.35,r()*.37-.17,j%2?0xff8724:0xe75215)
 }
 bake('fire')
 const rock=new T.DodecahedronGeometry(1,1)
 const pos=rock.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   pos.setXYZ(i,x*1.14+.1*Math.sin(y*6+z*4),.68+y*.85+.12*x+.08*Math.cos(z*5+x*4),z*.91+.09*Math.sin(x*4-y*3))
 }
 rock.computeVertexNormals();add(rock,0,0,0,0x797971);
 for(let i=0;i<pos.count;i++){
  const c=new T.Color(0x565349).lerp(new T.Color(0xaaa598),Math.max(0,pos.getY(i)*.57))
  rock.attributes.color.setXYZ(i,c.r,c.g,c.b)
 }bake('rock')
 for(let j=0;j<6;j++)add(new T.DodecahedronGeometry(1).scale(.82-j*.1,.22,.55-j*.06),0,j*.32+.08,0,0x87847a,0,0,j)
 bake('cairn')
 // Battered stone drum, broken parapet, slit openings and the remains of a signal frame.
 for(let row=0;row<34;row++){
  const radius=3.68-.017*row+(row%10===0?.16:0)+(row>28?.36:0)
  for(let j=0;j<20;j++){
   if(row>=31&&(j%2||j>14)||row>=25&&j>=6&&j<=9&&row>25+Math.abs(j-7))continue
   const a=(j+(row%2&&row<31?.5:0))*Math.PI/10
   box(Math.sin(a)*radius,row*.46-.09,Math.cos(a)*radius,radius*.317,.45,.46+r()*.11,[0x888278,0x736d62,0x9a9487,0x87867f][Math.floor(r()*4)],0,0,a)
  }
 }
 for(let j=0;j<6;j++){
   const a=j*Math.PI/3
   for(const y of [5.9,11.4]){
     const x=Math.sin(a)*(4.01-y*.04),z=Math.cos(a)*(4.01-y*.04)
     box(x,y,z,.36,1.47,.18,0x292b29,0,0,a)
     box(x,y+.77,z,.94,.21,.36,0x5b554d,0,0,a)
   }
 }
 for(let j=-1;j<=1;j+=2)box(j*1.19,1.28,3.85,.46,3.2,.77,0x655d53)
 for(let j=0;j<9;j++)box((j-4)*.24,1.36,4.04,.229,2.9,.11,dark)
 for(const y of [.6,2.19])box(0,y,4.14,2.23,.19,.1,iron)
 box(0,2.96,3.9,3.1,.45,.8,0x9b9482)
 box(-1.8,15.44,1.6,.16,5.9,.16,dark,.08)
 for(let i=0;i<12;i++)box(-1.96-i*.21,17.39-i*.024,1.61+.13*Math.sin(i*.7),.23,1.52-r()*.42,.045,0x953e29)
 bake('watch')
 return ()=>{for(const {geometry,id} of owned){geometry.dispose();bank.delete(id+':low')}mat.dispose()}
}
