import {lampLevel} from './surfaces.js'
import {campKit} from './campKit.js'
import {tradeKit} from './tradeKit.js'
import {makeReadables} from '../lore/models.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bank} from './assets.js'
import {bridge} from './routes.js'
import {random} from './land.ts'
// Bake small kit pieces into a single shared vertex-coloured Lambert draw per prop.
export function makeProps(){
 const disposeReadables=makeReadables()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),r=random(443),owned=[]
 const heat={value:1}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{heat,lamps:lampLevel})
  s.vertexShader='attribute float glow; varying float lit;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   lit=glow;`)
  s.fragmentShader='varying float lit; uniform float heat,lamps;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(1.,.43,.085)*lamps*max(0.,lit)+vec3(1.,.14,.012)*heat*max(0.,-lit);`)
 }
 mat.userData.heat=heat
 const wood=0x795842,dark=0x40342c,rope=0xb49968,iron=0x36383a,cloth=0x83795f
 let parts=[]
 function add(g,x,y,z,c,az=0,ax=0,ay=0){
   if(g.index)g=g.toNonIndexed()
   g.deleteAttribute('uv')
   g.rotateZ(az).rotateX(ax).rotateY(ay).translate(x,y,z)
   const col=new T.Color(c).multiplyScalar(.8+.33*r())
   const v=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<v.length;i+=3){
    const p=g.attributes.position
    const u=p.getX(i/3), y=p.getY(i/3), z=p.getZ(i/3)
    const wear=(.945+.055*Math.sin(7*u+4.4*y+9*z))*(.76+.24*T.MathUtils.smoothstep(y,-.12,.84))
    v[i]=col.r*wear;v[i+1]=col.g*wear;v[i+2]=col.b*wear
   }
   g.setAttribute('color',new T.BufferAttribute(v,3))
   const glow=c===0x37211b?-.43:c===0xffc268?2.25:c===0xc68d49||c===0xb9b191?.85:0
   g.setAttribute('glow',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(glow),1))
   parts.push(g)
 }
 const box=(x,y,z,w,h,d,c,...a)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,...a)
 function bake(id){
   const geometry=mergeGeometries(parts);parts=[]
   bank.set(id+':low',[{geometry,material:mat}]);owned.push({id,geometry})
 }
 // Sawn transverse boards on paired bents with iron-bound caps and alternating braces.
 const rail=bridge.clear/2+.12
 for(let i=0;i<60;i++)box(-10+(i+.5)/3,-.08,0,.331,.16,6.64,wood)
 for(const s of [-1,1]){
   for(const offset of [1,2.82])box(0,-.29,s*offset,20,.27,.3,dark)
   for(let j=-10;j<=10;j+=2){
     box(j,-.48,s*rail,.24,3.04,.24,wood)
     box(j,1.06,s*rail,.24,.12,.24,iron)
     if(j!==10){
       box(j+1,.98,s*rail,2,.14,.20,wood)
       box(j+1,.21,s*rail,2,.13,.17,dark)
       box(j+1,.60,s*rail,2.08,.105,.11,wood,j%4?.35:-.35)
     }
     if(s>0 && j%4===0)box(j,-.5,0,.28,.16,6.64,dark)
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
 for(let i=-1;i<=1;i++){
  for(let j=0;j<4;j++)add(new T.CylinderGeometry(.31+.006*j,.306+.006*j,.044,13,1,true),i*.83,.886+.044*j,.02,j%2?0xbc8655:0x926139)
  for(let j=0;j<9;j++)add(new T.IcosahedronGeometry(.082),i*.83+.18*Math.cos(j*2.4),1.054+r()*.085,.02+.18*Math.sin(j*2.4),[0xa24227,0x829245,0xc79334][i+1])
 }
 bake('stall')
 for(const s of [-1,1]){
   const panel=new T.PlaneGeometry(2.61,3.96,12,24)
   const attr=panel.attributes.position
   for(let i=0;i<attr.count;i++){
    const t=attr.getX(i)/2.61+.5,z=attr.getY(i)
    attr.setZ(i,Math.sin(t*Math.PI)*(.048*Math.cos(6*z+t)+.019*Math.cos(14*z-2*t)-.076))
   }
   panel.rotateX(-Math.PI/2);panel.computeVertexNormals()
   add(panel,s*.83,.90,0,cloth,-s*.844)
   for(let i=-2;i<=2;i++)box(.836*s,.918,i*.95,2.59,.019,.023,0x594435,-s*.844)
   for(let j=0;j<2;j++){
    add(new T.CylinderGeometry(.147,.147,.83,11),s*.71,.27,1.14-j*1.52,j?0x685842:0x52513a,Math.PI/2)
    for(const dx of [-.26,.26])add(new T.CylinderGeometry(.153,.153,.05,11),s*.71+dx,.27,1.14-j*1.52,dark,Math.PI/2)
   }
   for(const z of [-1.83,1.83])box(s*.81,.9,z,2.85,.09,.1,dark,-s*.845)
   box(s*1.66,.12,0,.13,.16,4.1,dark)
 }
 box(0,1.88,0,.12,.14,4.48,dark)
 const back=new T.BufferGeometry()
 back.setAttribute('position',new T.Float32BufferAttribute([-1.69,0,0,1.69,0,0,0,1.89,0],3));back.computeVertexNormals()
 add(back,0,0,-1.82,0x75644d)
 box(0,.09,0,1.85,.15,3.15,0x433637)
 bake('tent')
 for(let j=0;j<12;j++)add(new T.DodecahedronGeometry(.17),.62*Math.cos(.524*j),.07,.62*Math.sin(.524*j),0x595751)
 for(let j=0;j<5;j++){
  box(0,.2,0,1,.13,.16,0x37211b,0,0,j)
  r();r();r();r() // retain the original kit colour draws after replacing static flames
 }
 for(const side of [-1,1])box(side*.57,.52,.12,.045,1.43,.046,dark,side*.38)
 box(0,1.1,.12,1.7,.048,.054,iron);box(0,.98,.12,.022,.27,.022,iron)
 add(new T.CylinderGeometry(.195,.14,.195,13),0,.768,.12,iron)
 add(new T.CylinderGeometry(.199,.2,.025,13),0,.868,.12,0x6b6353)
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
 // Common-yard furniture and supplies. Authored once per instanced kit.
 for(let j=0;j<4;j++)for(let i=0;i<14;i++){
  const a=(i+j*.5)*Math.PI/7
  box(.84*Math.sin(a),j*.19+.073,.84*Math.cos(a),.379,.181,.248,j===3?0xa29780:0x857c6d,0,0,a)
 }
 add(new T.CylinderGeometry(.76,.76,.02,16),0,.29,0,0x183231)
 for(const sign of [-1,1]){
  box(sign*.8,1.23,0,.137,2.51,.16,dark)
  for(let j=-4;j<=4;j++)box(j*.26,2.36,sign*.47,.251,.105,1.31,0x584739,0,sign*.55)
 }
 add(new T.CylinderGeometry(.099,.099,2.14,12),0,1.56,0,wood,Math.PI/2)
 box(.28,1.08,0,.032,.87,.027,rope)
 add(new T.CylinderGeometry(.18,.145,.32,11),.28,.72,0,wood)
 bake('well')
 for(const sign of [-1,1]){
  const x=sign*.805
  for(let j=0;j<12;j++){
    const t=j*Math.PI/6
    box(x,.56+.54*Math.cos(t),.54*Math.sin(t),.109,.083,.289,wood,0,t)
    if(j<6)box(x,.56,0,.065,1.035,.051,dark,0,t)
  }
  add(new T.CylinderGeometry(.12,.12,.29,8),x,.56,0,iron,Math.PI/2)
  for(let j=0;j<4;j++)box(.65*sign,.77+j*.137,0,.065,.119,2.04,wood)
  for(const t of [-1,1])box(.69*sign,.973,t*.86,.06,.739,.086,dark)
  box(.49*sign,.51,.96,.107,.113,4.31,dark,0,.19)
 }
 for(let i=-4;i<=4;i++)box(i*.15,.64,0,.144,.11,2.02,wood)
 for(let j=0;j<4;j++)box(0,.77+j*.137,-.964,1.3,.119,.065,wood)
 bake('cart')
 for(let j=0;j<5;j++)for(let i=0;i<8-j;i++){
   const x=(i-(7-j)/2)*.187
   add(new T.CylinderGeometry(.087,.091,.64+r()*.1,7),x,.076+j*.165,0,0x503827,0,Math.PI/2)
   add(new T.CylinderGeometry(.073,.076,.022,7),x,.076+j*.165,.366,0xad7444,0,Math.PI/2)
 }
 bake('cordwood')
 for(let j=0;j<5;j++)box(0,.059+.123*j,0,.76,.119,.64,wood)
 for(const x of [-.317,.317])for(const z of [-.331,.331])box(x,.31,z,.067,.629,.045,dark)
 for(const z of [-.337,.337])box(0,.325,z,.808,.061,.035,0x986942,.675)
 bake('crate')
 for(let i=0;i<11;i++){
  const u=r()*1.15-.58,v=r()*.68-.34
  add(new T.IcosahedronGeometry(.064+r()*.153).scale(1,.72,1),u,.025,v,i%3?0x7a7767:0x596139,0,0,r()*4)
 }
 bake('scree')
 // A split ochre pennant, a hooded lantern and a pegged rail post.
 box(0,1.93,0,.31,4.05,.31,dark)
 box(0,.26,0,.51,.53,.51,0x73695c)
 box(0,3.63,0,1.43,.115,.16,wood)
 box(0,4.01,0,.43,.18,.43,iron)
 for(const s of [-1,1]){
   box(0,2.85,s*.192,.91,1.4,.036,0x214941)
   box(0,2.14,s*.193,.64,.64,.038,0x214941,Math.PI/4)
   for(const dx of [-.385,.385])box(dx,2.85,s*.218,.035,1.38,.018,0xddaa4b)
   box(0,2.8,s*.23,.346,.346,.025,0xe5b751,Math.PI/4)
   box(0,2.8,s*.25,.172,.172,.025,0x344339,Math.PI/4)
   box(0,1.57,s*.32,.24,.37,.25,0xffb849)
   for(const h of [1.35,1.79])box(0,h,s*.32,.34,.09,.33,iron)
 }
 bake('standard')
 for(const s of [-1,1])box(.77*s,1.08,0,.138,2.22,.17,dark)
 for(let i=0;i<6;i++)box(0,1.02+.185*i,0,1.83,.18,.11,wood)
 box(0,2.13,0,2.06,.119,.51,dark,0,.13)
 for(let i=0;i<3;i++){
  const x=-.5+i*.5,y=1.49+i%2*.08
  box(x,y,.073,.397,.52,.02,0xebce90,i*.057)
  for(let j=0;j<4;j++)box(x,y+.13-.061*j,.09,.233,.019,.014,dark)
  box(x+.06,y-.16,.097,.094,.087,.024,0x942d20)
 }
 bake('notices')
 for(const x of [-.18,.18]){
  add(new T.DodecahedronGeometry(.28,0).scale(.84,1.32,.84),x,.31,x,0xd9ad71)
  add(new T.CylinderGeometry(.086,.047,.15,8),x,.695,x,0xb5895c)
 }
 bake('sacks')
 box(0,.21,0,.9,.42,.42,wood)
 for(const h of [.05,.39])box(0,h,0,.94,.065,.47,dark)
 for(let j=0;j<13;j++){
  const x=r()*.78-.39,z=r()*.28-.14
  add(new T.IcosahedronGeometry(.128),x,.48,z,0x576b31)
  add(new T.IcosahedronGeometry(.055),x,.6+r()*.09,z,j%2?0xe6bb51:0xc56346)
 }
 bake('flowerbox')
 tradeKit({box,add,bake,wood,dark,rope,iron,r})
 campKit({box,add,bake,wood,dark,rope,iron,r})
 return ()=>{disposeReadables();for(const {geometry,id} of owned){geometry.dispose();bank.delete(id+':low')}mat.dispose()}
}
