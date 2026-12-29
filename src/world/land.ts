import {frontierGrade,walks} from './frontier.js'
import {riversideGrade,paths as riversidePaths} from './riverside.js'
import {districtHeight,paths as lanes} from './district.js'
import {prepare} from './foundation.ts'
import {routes,bridge} from './routes.js'
import {grade} from './grade.ts'
import {river,legacyRoads as roads,legacyTrails as trails,plots,forts} from './region.js'
// Metres, Y up, north toward negative Z. All consumers sample the same triangulation.
import {half,side} from './bounds.ts';
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export type Solid = { x: number; y: number; z: number; w: number; h: number; d: number; round: boolean; yaw?: number; capsule?: boolean; vertices?: number[][]; triangles?: number[][] };
function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
function old(x: number, z: number) {
  const south = Math.max(0, z - 10),
    north = Math.max(0, -z - 12);
  const bank = smooth((Math.abs(x) - 13) / 18);
  return (
    0.37 * Math.cos(0.17 * z) +
    0.39 * Math.sin(x * 0.14 + z * 0.04) +
    south * smooth(south / 8) * 0.19 +
    north * smooth(north / 9) * 0.205 +
    bank * (1.38 * Math.sin(0.14 * z + 0.09 * x) + 0.72 * Math.cos(0.21 * x - 0.085 * z)) +
    0.12 * Math.sin(x * 0.41 + z * 0.26) * Math.cos(z * 0.34)
  );
}
function relief(x:number,z:number){
 const m=Math.max(Math.abs(x),Math.abs(z))
 if(m<34)return old(x,z)
 const a=Math.abs(x-river(z))
 const hill=(u:number,v:number,w:number)=>Math.exp(-((x-u)**2+(z-v)**2)/(w*w))
 let h=4+2.8*Math.cos(.047*z+.02*x)+2.1*Math.sin(x*.046-z*.012)+1.25*Math.sin(z*.091+x*.049)
 +.47*Math.cos(x*.17+z*.1)+.22*Math.sin(.29*z-.17*x)+.1*Math.cos(x*.46+z*.37)
 +27*hill(157,165,74)+19*hill(61,-180,72)+12*hill(-196,-177,58)+14*hill(215,-95,56)
 +10*smooth((m-211)/46)
 const edge=smooth((a-5)/24)
 h=(-1.51+1.36*smooth((a-2.6)/5))*(1-edge)+h*edge
 const ford=smooth((Math.abs(z-64)-2)/3)
 if(Math.abs(x+112)<19)h+=(-.10-h)*(1-ford)*(1-smooth((Math.abs(x+112)-10)/9))
 return h+(old(x,z)-h)*(1-smooth((m-34)/33))
}
// Level each occupied plot and blend its skirts into the surrounding grade over 3 m.
const pads = [
  [-7,19,4.45,3.45],
  [7,26,4.45,3.45],
  [-8,6,4.45,3.45],
  [9,4,4.45,3.45],
  [-10,-5,4.45,3.45],
  [9,-6,4.45,3.45],
  [0,-27,7.5,7], ...plots.map(([x,z])=>[x,z,4.6,4.6]), ...forts.map(([x,z])=>[x,z,4,4]),[-58,155,7,6],
];
const heights = new Float32Array(side * side);
for (let z = -half; z <= half; z++)
  for (let x = -half; x <= half; x++) {
    let h = relief(x, z);
    for (const [cx, cz, w, d] of pads) {
      if(Math.abs(x-cx)>w+10 || Math.abs(z-cz)>d+10)continue; const distance = Math.hypot(Math.max(0, Math.abs(x - cx) - w), Math.max(0, Math.abs(z - cz) - d));
      const skirt = cz === -27 || Math.abs(cx)>15 || cz>30 ? 9 : 3;
      if (distance < skirt) h += (relief(cx, cz) - h) * (1 - smooth(distance / skirt));
    }
    heights[(z + half) * side + x + half] = h;
  }
prepare(heights,pads)
const original=heights.slice()
export function height(x: number, z: number) {return sample(heights,x,z)}
export function walkingHeight(x:number,z:number) {
 return Math.abs(x-bridge.x)<=bridge.half && Math.abs(z-bridge.z)<=3.32 ? bridge.deck : height(x,z)
}
export function seedHeight(x:number,z:number){return sample(original,x,z)}
function sample(heights:Float32Array,x:number,z:number){
  const gx = Math.max(0, Math.min(side - 1, x + half)),
    gz = Math.max(0, Math.min(side - 1, z + half));
  const ix = Math.min(side - 2, Math.floor(gx)),
    iz = Math.min(side - 2, Math.floor(gz)),
    u = gx - ix,
    v = gz - iz;
  const i = iz * side + ix,
    a = heights[i],
    b = heights[i + 1],
    c = heights[i + side],
    d = heights[i + side + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function terrain() {
  const positions = new Float32Array(side * side * 3),
    indices = new Uint32Array((side - 1) ** 2 * 6);
  let j = 0;
  for (let z = 0; z < side; z++)
    for (let x = 0; x < side; x++) {
      const i = z * side + x;
      positions[i * 3] = x - half;
      positions[i * 3 + 1] = heights[i];
      positions[i * 3 + 2] = z - half;
      if (x < side - 1 && z < side - 1) {
        indices.set([i, i + side, i + 1, i + 1, i + side, i + side + 1], j);
        j += 6;
      }
    }
  return { positions, indices };
}

type TrailPoint = [number, number];
export const forestCircuit: TrailPoint[] = [
  [0, 20],
  [6, 21.9],
  [13, 17],
  [17.2, 12.5],
  [21, 5],
  [20, -4],
  [17, -12],
  [12, -17.8],
  [5, -21.8],
  [0, -23],
  [-6, -24.4],
  [-13, -24.5],
  [-19, -18],
  [-21, -8],
  [-20, 0],
  [-18, 8],
  [-14, 15],
  [-7, 19],
  [0, 20],
];
// Rasterize segment distances once. Both vegetation placement and texture synthesis
// query the same field. Rounded joins leave the main corridor and wolf approach open.
const step = 0.5,
  extent = (half * 2) / step + 1;
let paths = new Float32Array(extent * extent).fill(12);
const legacy=paths
function trail(points: TrailPoint[], width: number) {
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1],
      [x1, z1] = points[i],
      dx = x1 - x0,
      dz = z1 - z0,
      den = dx * dx + dz * dz;
    const pad = width + (paths===legacy ? 4 : 11);
    for (
      let z = Math.max(0, Math.floor((Math.min(z0, z1) + half - pad) / step));
      z <= Math.min(extent - 1, (Math.max(z0, z1) + half + pad) / step);
      z++
    )
      for (
        let x = Math.max(0, Math.floor((Math.min(x0, x1) + half - pad) / step));
        x <= Math.min(extent - 1, (Math.max(x0, x1) + half + pad) / step);
        x++
      ) {
        const px = x * step - half - x0,
          pz = z * step - half - z0,
          t = Math.max(0, Math.min(1, (px * dx + pz * dz) / den));
        const idx = z * extent + x;
        paths[idx] = Math.min(paths[idx], Math.hypot(px - dx * t, pz - dz * t) - width);
      }
  }
}
trail(
  [
    [0, 36],
    [0, 24],
    [-0.5, 13],
    [1.15, 4],
    [-0.9, -6],
    [0.5, -15],
    [0, -28.5],
  ],
  2.18,
);
trail(forestCircuit, 1.37);
trail(
  [
    [0, 5],
    [-3.5, 4],
    [-7, 3],
  ],
  1.3,
);
trail(
  [
    [0, 6],
    [4, 6],
    [8, 6],
  ],
  1.23,
);
trail(
  [
    [1, -9],
    [7, -10.5],
    [10, -10],
  ],
  1.05,
);
trail(
  [
    [0, -5],
    [-6, -3],
    [-12, -4],
  ],
  1.12,
);
trail(
  [
    [0, -14],
    [-4.8, -16.4],
    [-8.2, -17],
  ],
  1.6,
);
trail(
  [
    [21, 4],
    [27, 6],
    [31, 3],
  ],
  1.05,
);
for(const r of roads)trail(r as TrailPoint[],2.02)
for(const r of trails)trail(r as TrailPoint[],.91)
// Reproduce C.1 scatter decisions before pruning only scenery inside new envelopes.
const seedPaths=paths
paths=new Float32Array(extent*extent).fill(12)
for(const r of routes)trail(r.points as TrailPoint[],r.width/2)
grade(heights,pads,road)
for(let z=-47;z<=87;z++)for(let x=-59;x<=53;x++){
 const k=(z+half)*side+x+half
 heights[k]=districtHeight(x,z,heights[k])
}
for(let z=22;z<=150;z++)for(let x=-207;x<=-22;x++){
 const k=(z+half)*side+x+half
 heights[k]=riversideGrade(x,z,heights[k])
}
const fireLevel=height(-58,155), crest=height(89,-174), courtLevel=height(110,-211)
for(const [left,right,north,south] of [[-81,-29,149,183],[-13,158,-268,-129]]){
 for(let z=north;z<=south;z++)for(let x=left;x<=right;x++){
  const k=(z+half)*side+x+half
  heights[k]=frontierGrade(x,z,heights[k],fireLevel,crest,courtLevel,road(x,z))
 }
}
for(const [x,z,u,v,w] of [...lanes,...riversidePaths,...walks])trail([[x,z],[u,v]],w/2)
export const field=new Float32Array(side*side)
for(let x=0;x<side;x++)for(let z=0;z<side;z++)field[x*side+z]=heights[z*side+x]
export function road(x:number,z:number) {return distance(paths,x,z)}
export function seedRoad(x:number,z:number){return distance(seedPaths,x,z)}
function distance(paths:Float32Array,x:number,z:number){
  const gx = Math.min(extent - 1, Math.max(0, (x + half) / step)),
    gz = Math.min(extent - 1, Math.max(0, (z + half) / step));
  const ix = Math.min(extent - 2, Math.floor(gx)),
    iz = Math.min(extent - 2, Math.floor(gz)),
    u = gx - ix,
    v = gz - iz,
    i = iz * extent + ix;
  return (
    (1 - v) * ((1 - u) * paths[i] + u * paths[i + 1]) +
    v * ((1 - u) * paths[i + extent] + u * paths[i + extent + 1])
  );
}
