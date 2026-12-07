# Character asset provenance

The B1-A Rookie Swordsman is an original code-authored model created in this project with OpenAI Codex for the repository owner. The source of record is the local feature branch of [Milestone_WEB](https://github.com/Yohan21-arch/Milestone_WEB). There is no upstream character download.

| Asset | Source | Construction |
|---|---|---|
| Body, armour, sword, sheath and cloak | [armour.ts](../src/player/armour.ts), [skin.ts](../src/player/skin.ts) | Original profile meshes, seams, fittings and skin weights |
| Surface wear and embroidered crest | [finishes.ts](../src/player/finishes.ts) | Original seeded textures and vector paths rendered locally |
| Skeleton and animation | [rig.ts](../src/player/rig.ts), [motion.ts](../src/player/motion.ts) | Original hierarchy, sockets, pose curves and ankle targets |
| Fallback | [warrior.ts](../src/player/warrior.ts) | Original B0 character retained as supplied |

**Rights and attribution.** No third-party asset, motion capture, reference texture or commercial game file is incorporated. There are no third-party character attribution or source-redistribution conditions. The owner can include these original project files with the browser game. A public reuse licence for the owner's project remains the owner's decision. The existing Three.js dependency is separately [MIT licensed](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

**Selection.** The B0 checkout contained no GLB or glTF. A [CC0 base character pack](https://quaternius.com/packs/universalbasecharacters.html) was considered. Authoring the clothed mesh and skeleton together allowed direct control over armour articulation, equipment scale and the existing capsule. No third-party model was modified or redistributed.

## B1-B Forest Wolf and sword motion

The Forest Wolf was authored for this project in [wolfModel.ts](../src/combat/wolfModel.ts). Its body, ruff, skull, muzzle, ears, eyes, brush and jointed limbs are generated from original profiles. One shared vertex-coloured skin supplies its coat markings. The rig, gait and encounter poses are original procedural work. The sword geometry and fittings are the accepted B1-A asset. [Combat poses and trail](../src/player/combatPose.ts) are original curves and a reusable two-triangle ribbon. B1-B adds no downloaded models, images, motion capture, audio or asset dependencies.

## Validation audit

The character loader imports the local Swordsman module. Its model, animation and textures come from source in this repository. The validation build adds one JavaScript chunk for the character and ships no external model, clip or texture file. No unlicensed third-party character assets were found in the integration.
