import { tailor } from "./portrait.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SkinnedMesh } from "three";

export const roles = ["Warden", "Smith", "Merchant", "Farmer", "Guard"];
export async function loadProfessions(loader, characters, resources, textures) {
	const source = await loader.loadAsync("/models/professions-v001.glb");
	const pieces = [];
	source.scene.traverse((node) => {
		if (node.isSkinnedMesh) pieces.push(node);
	});
	const first = pieces[0];
	const mat = first.material;
	resources.add(mat);
	for (const map of [mat.map, mat.metalnessMap, mat.roughnessMap])
		if (map) textures.add(map);
	// Clone a single skinned mesh with its armature to preserve the bind transforms.
	for (const part of pieces.slice(1)) part.removeFromParent();
	for (const role of roles) {
		const scene = clone(source.scene);
		const skin = scene.getObjectByName(first.name);
		for (const tier of ["High", "Medium", "Low"]) {
			const slots = pieces.filter(
				(o) => o.name.startsWith(role + "_") && o.name.endsWith("_" + tier),
			);
			if (!slots.length) throw Error("Missing " + role + " " + tier);
			const geometry = mergeGeometries(slots.map((part) => part.geometry));
			mat.vertexColors = true;
			tailor(geometry, slots, role);
			resources.add(geometry);
			const mesh = new SkinnedMesh(geometry, mat);
			mesh.name = role + "_" + tier;
			mesh.bind(skin.skeleton, skin.bindMatrix);
			skin.parent.add(mesh);
		}
		skin.removeFromParent();
		characters[role] = { scene, animations: source.animations };
	}
}
