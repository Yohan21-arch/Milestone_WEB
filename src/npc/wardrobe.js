import { tailor } from "./portrait.js";
import { loadProfessions } from "./professions.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SkinnedMesh } from "three";

// Each active outfit uses one merged draw per LOD. Keep the authored parts in the library.
export const styles = {
	Orin: { body: "M", head: "A", hair: "A", clothing: "A", belt: "A" },
	Bram: { body: "M", head: "B", hair: "B", clothing: "B", belt: "B" },
	Elin: { body: "F", head: "A", hair: "A", clothing: "A", belt: "A" },
	Maud: { body: "F", head: "B", hair: "B", clothing: "B", belt: "B" },
	Ash: { body: "M", head: "B", hair: "A", clothing: "A" },
	Reed: { body: "M", head: "A", hair: "B", clothing: "B", belt: "A" },
	Flax: { body: "M", head: "A", hair: "A", clothing: "B" },
	Slate: { body: "M", head: "B", hair: "B", clothing: "A", belt: "B" },
	Heather: { body: "F", head: "B", hair: "A", clothing: "A" },
	Rose: { body: "F", head: "A", hair: "B", clothing: "B", belt: "A" },
	Fern: { body: "F", head: "A", hair: "A", clothing: "B" },
	Mist: { body: "F", head: "B", hair: "B", clothing: "A", belt: "B" },
	HunterOak: { body: "M", head: "A", hair: "A", clothing: "Armour" },
	HunterAsh: { body: "M", head: "B", hair: "B", clothing: "Armour" },
};
export async function loadCivilians(loader, characters, resources, textures) {
	const libraries = {};
	// Shift the principal cloth panel within the same atlas, leaving skin and fittings alone.
	const wool = {
		Ash: 11,
		Reed: 10,
		Flax: 13,
		Slate: 9,
		Heather: 8,
		Rose: 15,
		Fern: 10,
		Mist: 9,
	};
	await Promise.all(
		["M", "F"].map(async (body) => {
			libraries[body] = await loader.loadAsync(
				"/models/civilian-" + body + "-v002.glb",
			);
		}),
	);
	const material = libraries.M.scene.getObjectByName("HeadA_High").material;
	resources.add(material);
	textures.add(material.map);
	textures.add(material.metalnessMap);
	const duplicate = libraries.F.scene.getObjectByName("HeadA_High").material;
	for (const tex of new Set([
		duplicate.map,
		duplicate.metalnessMap,
		duplicate.roughnessMap,
	])) {
		tex.dispose();
		tex.image?.close?.();
	}
	duplicate.dispose();
	for (const [name, style] of Object.entries(styles)) {
		const { body, head, hair, clothing, belt } = style;
		const item = libraries[body];
		const scene = clone(item.scene);
		const parts = [];
		scene.traverse((o) => {
			if (o.isSkinnedMesh) parts.push(o);
		});
		const names = [
			"Head" + head,
			"Hands" + head,
			"Hair" + hair,
			"Footwear",
			clothing === "Armour" ? "Armour" : "Clothing" + clothing,
		];
		if (belt) names.push("Belt" + belt);
		const skin = parts[0];
		for (const tier of ["High", "Medium", "Low"]) {
			const geometry = mergeGeometries(
				names.map((slot) => scene.getObjectByName(slot + "_" + tier).geometry),
			);
			if (wool[name] != null) {
				const srcTile = (body === "M" ? 8 : 10) + (clothing === "B" ? 1 : 0);
				const uv = geometry.attributes.uv;
				for (let i = 0; i < uv.count; i++) {
					const tile =
						Math.floor(uv.getX(i) * 8) + 8 * Math.floor(uv.getY(i) * 4);
					if (tile === srcTile)
						uv.setX(i, uv.getX(i) + (wool[name] - tile) / 8);
				}
			}
			material.vertexColors = true;
			tailor(
				geometry,
				names.map((slot) => scene.getObjectByName(slot + "_" + tier)),
				name,
				body === "F",
			);
			resources.add(geometry);
			const mesh = new SkinnedMesh(geometry, material);
			mesh.name = name + "_" + tier;
			mesh.bind(skin.skeleton, skin.bindMatrix);
			skin.parent.add(mesh);
		}
		for (const o of parts) o.removeFromParent();
		characters[name] = { scene, animations: item.animations };
	}
	await loadProfessions(loader, characters, resources, textures);
}
