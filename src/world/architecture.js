import {buildShelters} from "./shelters.js"
import {finishEstate} from "./surfaces.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { complexes } from "./district.js";

// Low also supplies the shadow geometry. Higher tiers reuse its PBR materials.
export function architecture(bank, resources, textures) {
	if(!import.meta.env.LOCAL_ESTATE){
   return {
     revision:0,preload(){buildShelters(bank,resources)},tier(){return "low"},close(){}
   }
 }
 const cache = new Map(),
		materials = new Map();
	let closed = false,
		revision = 0;
	async function build(id, tier) {
		const loader = new GLTFLoader();
		const palette = materials.get(id);
		if (palette)
			loader.register(() => ({
				name: "estatePalette",
				loadMaterial: (i) => Promise.resolve(palette[i]),
			}));
		const { scene, parser } = await loader.loadAsync(
			"/models/estate/" + id + "-" + tier + ".glb",
		);
		if (!palette) materials.set(id, await parser.getDependencies("material"));
		const groups = new Map();
		scene.updateMatrixWorld(true);
		scene.traverse((o) => {
			if (!o.isMesh) return;
			const m = o.material;
			if (!groups.has(m)) groups.set(m, []);
			groups.get(m).push(o.geometry.applyMatrix4(o.matrixWorld));
		});
		const parts = [];
		for (const [material, pieces] of groups) {
			if (!closed) {
				if(!palette)finishEstate(material)
                const geometry = mergeGeometries(pieces);
				resources.add(geometry);
				resources.add(material);
				for (const v of Object.values(material))
					if (v?.isTexture) textures.add(v);
				parts.push({ geometry, material });
			}
			for (const g of pieces) g.dispose();
		}
		if (!closed) {
			bank.set(id + ":" + tier, parts);
			revision++;
		}
	}
	function request(id, tier) {
		const key = id + ":" + tier;
		if (!cache.has(key)) cache.set(key, build(id, tier));
		return cache.get(key);
	}
	return {
		get revision() {
			return revision;
		},
		preload: () =>
			Promise.all(Object.keys(complexes).map((id) => request(id, "low"))),
		tier(id, quality, dist) {
			const target =
				quality === "Low" || dist > 49
					? "low"
					: quality === "High" && dist < 24
						? "high"
						: "medium";
			if (bank.has(id + ":" + target)) return target;
			if (!cache.has(id + ":" + target))
				request(id, target).catch((e) =>
					console.warn("Estate detail unavailable", id, e),
				); // keep the validated low mesh if a streaming request fails
			return "low";
		},
		close() {
			closed = true;
			cache.clear();
			materials.clear();
		},
	};
}
