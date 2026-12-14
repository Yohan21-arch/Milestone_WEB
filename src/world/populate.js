import {plots,forts,river} from './region.js'
import {height,road} from './land.ts'
export function populate({trees,place,box,plants,houses,rng},population){
 const prop=(id,x,z,angle=0,s=1,drop=0)=>place(id,x,height(x,z)-drop,z,angle,[s,s,s],"prop")
 const solid=(id,x,z,w,h,d,angle=0,s=1,round=false,drop=0)=>{
   const o=prop(id,x,z,angle,s,drop);box(o,[0,h/2,0],[w/2,h/2,d/2],round);return o
 }
 const homes=[]
 for(const [x,z,deg,s] of plots){
   const o=place("house",x,height(x,z)-.04,z,deg*Math.PI/180,[s,s*(.92+rng()*.13),s])
   homes.push(o)
   o.tint=[0xffefcc,0xf3d4b3,0xdae4db,0xffe0cd][homes.length%4]
   box(o,[0,2.55,0],[2.82,2.55,3.76])
   const a=o.yaw
   const bx=x+4.37*s*Math.sin(a)+1.9*Math.cos(a), bz=z+4.37*s*Math.cos(a)-1.9*Math.sin(a)
   solid('barrel',bx,bz,.65,.9,.65,a,1,true)
 }
 const bridge=prop('bridge',-112,64);bridge.y=-.1
 for(const side of [-1,1])box(bridge,[0,.49,side*1.84],[10,.54,.086])
 for(const [x,z,r] of [[-19,45,0],[-35,54,Math.PI],[-161,69,Math.PI],[5,39,-Math.PI/2]])solid('stall',x,z,3,1.9,1.58,r)
 for(const [x,z,r] of [[-61,153,1.5],[-56,159,3.2],[-63,158,2.36]])solid('tent',x,z,3,1.68,3.6,r)
 prop('fire',-58,155)
 for(const [x,z,r] of [[-50,155,1],[54,-158,.2],[-166,59,2],[6,44,-.9],[-86,61,1.6],[-38,-43,0],[92,23,-.3],[143,153,0],[28,44,1],[48,213,.6]])solid('sign',x,z,.22,2,.22,r)
 for(const [x,z,a] of [[-40,55,0],[-149,70,0],[-160,48,0],[26,37,0],[-50,146,0],[-143,55,0],[32,48,.3],[-6,56,.1]]){
  for(let j=0;j<4;j++)solid('fence',x+3*j*Math.cos(a),z-3*j*Math.sin(a),3,.98,.15,a,1,false,.13)
 }
 solid('watch',58,-163,7.3,15,7.3,0,1,true)
 for(const [x,z] of forts.slice(1)){
   prop('cairn',x,z,1)
   for(let i=-1;i<=1;i++){
     const u=x+i*2.7,v=z+(z>0?2:-2)+Math.abs(i)
     const o=place(i?'broken_pillar':'tall_pillar',u,height(u,v)-.17,v,rng(),[1,1,1],'ruin')
     box(o,[0,i?1:1.9,0],[.49,i?1:1.9,.49])
   }
 }
 const free=(x,z,p)=>Math.max(Math.abs(x),Math.abs(z))>35+p && road(x,z)>p &&
 Math.abs(x-river(z))>7+p && !plots.some(([a,b])=>Math.abs(x-a)<5+p&&Math.abs(z-b)<5+p)
 && !forts.some(([a,b])=>(x-a)**2+(z-b)**2<(6+p)**2)&&Math.hypot(x+56,z-155)>9+p
 &&!houses.some(([a,b])=>Math.hypot(x-a,z-b)<6+p)
 const occupied=(x,z,r)=>obstacles.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+r)**2)
 const obstacles=[]
 for(let i=0;i<1450;i++){
   const x=rng()*494-247,z=rng()*494-247
   if(height(x,z)<12&&Math.abs(x-river(z))>14&&rng()<.86)continue
   const n=2+Math.floor(rng()*4)
   for(let j=0;j<n;j++){
    const u=x+5*rng(),v=z+5*rng(),s=.37+rng()**2*2.3
    if(!free(u,v,s*1.22))continue
    const o=solid('rock',u,v,1.59,1.44,1.59,rng()*6,s,true,s*.36)
    o.tint=rng()>.5?0xddd6c2:0xffffff
    obstacles.push({x:u,z:v,r:s})
   }
 }
 const stands=[[-60,-90,36],[131,15,39],[181,48,47],[-60,148,38],[-197,-110,39],[56,62,48],[5,129,47],[104,-103,40],[-174,146,50],[-24,-177,41]]
 for(let i=0;trees.length<population&&i<50000;i++){
   const [a,b,r]=stands[Math.floor(rng()*stands.length)]
   const cluster=rng()<.75,x=cluster?a+(rng()+rng()-1)*r:rng()*492-246,z=cluster?b+(rng()+rng()-1)*r:rng()*492-246
   if(Math.abs(x)>246||Math.abs(z)>246||!free(x,z,1.1)||occupied(x,z,1.3)||trees.some(o=>(x-o.x)**2+(z-o.z)**2<9))continue
   const y=height(x,z),s=.85+rng()*.52,id=rng()<.19?'young_tree':rng()<(y>10||z< -65?.76:.37)?'pine':'mature_oak'
   const o=place(id,x,y-.1,z,rng()*6.28,[s,s,s],'tree'), c=plants[id][0]
   trees.push(o);box(o,c.center,[c.radius,c.halfHeight,c.radius],true)
   for(let j=0;j<6;j++){
     const u=x+(rng()-.5)*9,v=z+(rng()-.5)*9,k=.76+rng()*.68
     if(free(u,v,.16))place(['forest_bush','fern','grass_cluster'][j%3],u,height(u,v)-.035,v,rng()*6,[k,k,k],'ground')
   }
 }

 // Continuous visible pale at the collision perimeter.
 for(const side of [-1,1])for(let j=0;j<167;j++){
   const a=-248.5+3*j
   for(const [x,z,yaw] of [[a,250*side,0],[250*side,a,Math.PI/2]])prop('fence',x,z,yaw,1.1,.08)
 }
 for(let i=0;i<9800;i++){
   const z=rng()*496-248,x=i<850?river(z)+(i%2?-1:1)*(5+rng()*4):rng()*496-248
   if(road(x,z)<.06||height(x,z)<-1||Math.max(Math.abs(x),Math.abs(z))<36)continue
   const s=.72+rng()*.9
   place(i%11?'grass_cluster':'forest_bush',x,height(x,z)-.03,z,rng()*6,[s,s,s],'ground')
 }

 // Decorative pass follows all accepted placement draws. Never advance the collision RNG before then.
 for(const [id,x,z,a=0,s=1] of [
  ['well',-5.2,29.8],['cart',-12.4,44.96,1.37],['cart',-36,51.8,1.81,.9],
  ['cart',-171,68.7,1.44],['cordwood',-6.5,34.6,1.45],['cordwood',6.65,35.33,-1.45],
  ['cordwood',-6.1,15.64],['cordwood',5.92,29.81],['cordwood',-61.2,150.86,1.56,.84],
  ['crate',-56.14,156.67,.32,.91],['crate',-55.44,156.82,-.21,.67],['crate',-60.2,151.22,.3],
  ['crate',-161,67.2],['crate',-159.97,67.46,.23,.81],['crate',-17.15,45,.4],
  ['crate',-6.45,40.43,.3],['crate',5.99,36.73,.25],['crate',6.8,36.7,-.12,.68],
  ['sign',-3.42,26.9,-.48],['fence',-9,29.75,.07],['fence',-12,30,-.15],
  ['fence',14,34.46,.17],['fence',17,34.28,-.05]
 ])prop(id,x,z,a,s,.029)
 for(const [x,z] of [[-6,-20],[6,-22],[7,-26],[-6,-31],[4,-34],[-8,-26],[5,-21],...forts]){
  prop('scree',x,z,rng()*6,1.37)
  for(let j=0;j<6;j++){
    const a=x+rng()*2-1,b=z+rng()*1.2-.6
    place(j%2?'fern':'grass_cluster',a,height(a,b)-.01,b,rng()*6,[.78,.76,.78],'ground').rank=.15
  }
 }
 for(const [x,z] of [...houses,...plots])for(let i=0;i<11;i++){
   const a=x+(i%2===0?1:-1)*(4.7+rng()*.6),b=z+rng()*8-4
   if(road(a,b)<.21)continue
   const s=.57+rng()*.69
   place(i%4?'grass_cluster':'forest_bush',a,height(a,b)-.025,b,rng()*6,[s,s,s],'ground').rank=.22
 }
}
