import {lightingPlan} from './lamps.js'
import {skyMaterial} from './atmosphere.js'
import {layout,scenery} from './settlement.js';
import * as T from "three";

import {random} from './land.ts'; import {tiles} from './tiles.js';
function mountains() {
  const r = random(981),
    vertices: number[] = [],
    colors: number[] = [];
  for (let peak = 0; peak < 34; peak++) {
    const t = peak * 2.4,
      dist = 68 + r() * 23,
      cx = Math.sin(t) * dist,
      cz = Math.cos(t) * dist;
    const high = 8 + r() * 10 + 5*Math.sin(t*3.2);
    const rings: T.Vector3[][] = [];
    const spurs = Array.from({ length: 15 }, () => 0.72 + r() * 0.63);
    for (let j = 0; j <= 6; j++) {
      const ring = [];
      for (let k = 0; k < 15; k++) {
        const a = (k * 2 * Math.PI) / 15,
          rad = (6 - j) * (4.95 + r() * 0.45) * spurs[k];
        ring.push(
          new T.Vector3(
            cx + Math.sin(a) * rad * 1.24 + j,
            (high * j) / 6 - 4 + (j < 6 ? r() * 2.5 : 0) - (j===0?40:0),
            cz + Math.cos(a) * rad,
          ),
        );
      }
      rings.push(ring);
    }
    for (let j = 1; j <= 6; j++)
      for (let k = 0; k < 15; k++) {
        const l = (k + 1) % 15;
        for (const tri of [
          [rings[j - 1][k], rings[j - 1][l], rings[j][k]],
          [rings[j][k], rings[j - 1][l], rings[j][l]],
        ]) {
          const snowline = 16 + 3 * Math.sin(k * 1.4 + peak) + r() * 1.7;
          const color = new T.Color(tri[0].y > snowline ? "#e2e3da" : j < 3 ? "#737e78" : "#808794");
          for (const v of tri) {
            vertices.push(...v.toArray());
            colors.push(...color.clone().lerp(new T.Color("#d3dada"),.84-j*.045+.025*Math.sin(k)).toArray());
          }
        }
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,depthWrite:false}));
}
export function valley() {
  const design=layout();
  const solids=design.solids;
  const group=new T.Group();
  const lights=lightingPlan(design);
  const plants=scenery(group,design.items.concat(lights.fixtures));
  const land=tiles(group),peaks=mountains();peaks.renderOrder=-90;group.add(peaks);
  const skyGeo = new T.SphereGeometry(94, 32, 22);
  const sky = new T.Mesh(skyGeo,skyMaterial());
  sky.renderOrder = -100;
  group.add(sky);
  return {
    group,
    solids,design,plants,land,peaks,lights,
    sky,
    close() {
      plants.close();land.close();skyGeo.dispose();sky.material.dispose();peaks.geometry.dispose();peaks.material.dispose();

    },
  };
}
