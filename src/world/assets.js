import {finishHouse} from './surfaces.js'
import {architecture} from './architecture.js'
import {gloves} from '../player/gloves.js'
import {loadCivilians} from '../npc/wardrobe.js'
import {prepareMotion} from '../player/humanoid.js'
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
const loader = new GLTFLoader();
export const bank = new Map(),
	characters = {},
	resources = new Set(),
	textures = new Set();
export let buildings
export let soilImage
export async function loadAssets() {
 buildings=architecture(bank,resources,textures)
 const decoded=new Image()
 decoded.src='/soil.png'
 const soilReady=decoded.decode()

	const fallback = "rookie-swordsman_combat-v001";
 const names = {
		barrel: "medieval-wooden-barrel_v001",
		ruin: "modular-ancient-stone-ruins_v001",
		plants: "alderfall-forest-vegetation_v002",
		hero: new URLSearchParams(location.search).has("stage1") ? fallback : "rookie-013-1",
		wolf: "forest-wolf_v002",
		...Object.fromEntries(
			["high", "medium", "low"].map((t) => [
				"house_" + t,
				"medieval-timber-frame-house_v001_" + t,
			]),
		),
	};
	const [files] = await Promise.all([Promise.all(
		Object.entries(names).map(async ([key, file]) => {
   const load = async (name) => {
    const asset = await loader.loadAsync("/models/" + name + ".glb");
    if (key === "hero" && name !== fallback) {prepareMotion(asset);asset.scene.traverse(m=>{if(m.isSkinnedMesh&&m.name.startsWith('Gauntlets_'))gloves(m)})}
    return [key, asset];
   };
   try {
    return await load(file);
   } catch (error) {
    if (key !== "hero" || file === fallback) throw error;
    console.warn("Rookie unavailable, loading Stage 1", error);
    return load(fallback);
   }
  }),
	), buildings.preload()]);
	if(import.meta.env.DEV){
    await Promise.all([['boar','pack-boar'],['horse','horse']].map(async ([key,id])=>{
      try {
        const response=await fetch(`/__local/${id}.glb`)
        if(response.status===200) files.push([key,await loader.parseAsync(await response.arrayBuffer(),'')])
      } catch {
        console.warn(`Local ${id} unavailable.`)
      }
    }))
  }
  await loadCivilians(loader,characters,resources,textures);
 await soilReady;soilImage=decoded;let houseMat;
	for (const [key, g] of files) {
		g.scene.traverse((o) => {
			if (!o.isMesh) return;
			// All house tiers use the high palette. Drop unused decoded images here.
      if(key==="house_low"||key==="house_medium"){
        for(const tex of Object.values(o.material))if(tex?.isTexture){tex.dispose();tex.image?.close?.()}
        o.material.dispose()
        resources.add(o.geometry)
        return
      }
      resources.add(o.geometry);
			resources.add(o.material);
			for (const v of Object.values(o.material))
				if (v?.isTexture) textures.add(v);
			if (key === "house_high") {
       houseMat = o.material;
       // One atlas and program. Vary roof stain and painted shutters per instance.
       houseMat.onBeforeCompile = shader => {
         shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
         #ifdef USE_INSTANCING_COLOR
           vec2 lot = instanceMatrix[3].xz;
           if(abs(lot.x)<40.0) {
             float t=fract(dot(lot,vec2(.179,.311)));
             if(position.y>4.57) vColor.rgb*=mix(vec3(.49,.56,.65),vec3(1.14,.85,.68),t);
             if(position.z>3.68 && position.y>1.25 && position.y<4.25 && (position.y>2.65 || position.x>.3))
               vColor.rgb*=mix(vec3(.32,.68,.7),vec3(1.,.56,.33),t);
           }
         #endif`);
       }
     }
		});
	}
	finishHouse(houseMat)
	for (const [key, g] of files) {
		if (key === "hero" || key === "wolf" || key === "boar" || key === "horse") {
			const raw = [];
			g.scene.traverse((o) => {
				if (o.isSkinnedMesh) raw.push(o);
			});
			if (key === "hero") {
				for (const tier of ["High", "Medium", "Low"]) {
					const groups = new Map();
					for (const m of raw.filter((o) => o.name.endsWith("_" + tier))) {
						if (!groups.has(m.material)) groups.set(m.material, []);
						groups.get(m.material).push(m);
					}
					for (const [mat, parts] of groups) {
						const first = parts[0],
							geom = mergeGeometries(parts.map((x) => x.geometry));
						resources.add(geom);
						const m = new T.SkinnedMesh(geom, mat);
						m.name =
							(parts.some((o) => o.name.startsWith("Equipment"))
								? "Equipment"
								: "Outfit") +
							"_" +
							tier;
						m.bind(first.skeleton, first.bindMatrix);
						first.parent.add(m);
					}
				}
				for (const m of raw){m.removeFromParent();resources.delete(m.geometry);m.geometry.dispose()}
			}
			characters[key] = {scene:g.scene,animations:g.animations};
			continue;
		}
		g.scene.traverse((node) => {
			const assoc = g.parser.associations.get(node);
			if (assoc?.nodes == null) return;
			const spec = g.parser.json.nodes[assoc.nodes];
			if (spec.mesh == null) return;
			const ex = spec.extras ?? {};
			let id = key,
				tier = "low";
			if (key === "ruin") {
				id = ex.module_id;
				tier = ex.lod;
			} else if (key === "plants") {
				id = ex.asset_id;
				tier = ex.lod;
				if (!id || !tier || id.includes("vegetation")) return;
			} else if (key.startsWith("house_")) {
				id = "house";
				tier = key.slice(6);
			}
			if (!id || !tier) return;
			const parts = [];
			node.traverse((m) => {
				if (m.isMesh) {
					const material = id === "house" ? houseMat : m.material;
					parts.push({ geometry: m.geometry, material });
				}
			});
			bank.set(id + ":" + tier, parts);
		});
	}
}
// Pay first-visible texture costs while loading, including reverse views and wildlife.
// Collect actual material references, never every unused entry in the GLTF parser.
export function warmMaps(renderer){
 const materials=new Set(),maps=new Set()
 for(const parts of bank.values())for(const p of parts)materials.add(p.material)
 for(const actor of Object.values(characters))actor.scene.traverse(o=>{if(o.isMesh)materials.add(o.material)})
 for(const m of materials)if(m)for(const t of Object.values(m))if(t?.isTexture && t.image?.width)maps.add(t)
 for(const map of maps)renderer.initTexture(map)
}
export function closeAssets() {
	buildings?.close();
	for (const r of resources) r.dispose();
	const images = new Set();
	for (const t of textures) {
		images.add(t.image);
		t.dispose();
	}
	for (const image of images) image?.close?.();
	for (const g of Object.values(characters))
		g.scene.traverse((o) => {
			if (o.isSkinnedMesh) o.skeleton.dispose();
		});
	for (const key of Object.keys(characters)) delete characters[key];
	soilImage=null;bank.clear();
	resources.clear();
	textures.clear();
}
