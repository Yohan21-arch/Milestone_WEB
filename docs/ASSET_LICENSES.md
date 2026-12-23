# Alderfall Valley runtime assets

The project owner authorized the accepted AssetLab 012 game integration. The original barrel, three house tiers, modular ruins, forest vegetation, wolf, Rookie Swordsman and equipment are the eight runtime models under public/models. The baked soil texture and valley map are generated world assets. Impact audio is synthesized locally. Git records exact file versions.

The owner supplied Adobe Mixamo motion for locomotion and combat. The game embeds edited, retargeted tracks on the original equipped character, including work derived from Run With Sword, Stable Sword Inward Slash and Outward Slash, Thrust Slash, Stand To Roll and Two Hand Sword Combo. [Adobe's Mixamo FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) permits royalty-free game use. No independent right to redistribute the motion library is granted here. Keep FBX downloads, raw tracks and authoring files private. The owner's Adobe account entitlement has not been independently audited.

## Stage 2 Rookie Swordsman

The owner authorized integration of Experiment 013.1. The ninth runtime model, rookie-013-1.glb, contains the project-built outfit, procedural textures, original insignia, accepted equipment and edited character animation. The Mixamo terms and account caveat above apply. The supplied Tripo Swordsman was a visual reference only. No Tripo geometry, textures or bakes are included. The revised run uses original curves informed by the supplied video and motion study. No source video, raw motion files, Blender projects or reference models are distributed here. No separate redistribution rights to reference materials are assumed.

## Stage 2 civilian, profession and environment assets

The project owner accepted AssetLab 014 v002, 015 and 016 and authorized integration on develop/stage2. The following original assets are for use in Milestone WEB. This record grants no separate licence to redistribute source libraries.

| Runtime file | Source and use |
|---|---|
| civilian-F-v002.glb and civilian-M-v002.glb | Experiment 014 v002. Locally authored Blender meshes, two embedded atlas maps per library, 66-joint civilian rigs and seven in-place actions. Selected idle and walk rotations adapt the accepted Rookie motion. |
| professions-v001.glb | Experiment 015. Locally authored modular outfits, tools, portraits, two embedded maps and fourteen actions. Uses the same civilian rig and motion provenance. |
| soil.png and valley.svg | Experiment 016. Original procedural terrain bake and coordinate-derived vector map replacing the earlier assets at their existing paths. |
| Runtime geometry and shading | Original Three.js station props, camp furniture, settlement decorations, vegetation detail, NPC tailoring, gauntlets and pose adjustments. |

The Adobe game-use terms and account caveat above apply to inherited motion. The supplied character and landscape images, player captures and Terrain3D archive were references only. No external art, Terrain3D code, raw motion, Blender sources or review media ship with this change.

## Phase 2.4 Pack Boar

Experiments 017 v001 and v002 contain Tripo-derived work. Redistribution rights remain unverified. The accepted v002 GLB, embedded textures, original Tripo input and Blender sources stay in the private AssetLab. The repository includes original game code for the encounter, eye shader, survival props and pose adapter. It includes no new model, texture or media files for this phase.

The optional development loader serves the private GLB from outside the checkout over loopback. Production builds and clean checkouts can play the valley without either boar encounter. [Setup and acceptance](PHASE_2_4.md).

## Historical B1-A and B1-B records

### Character asset provenance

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

### Historical validation audit

The character loader imports the local Swordsman module. Its model, animation and textures come from source in this repository. The validation build adds one JavaScript chunk for the character and ships no external model, clip or texture file. No unlicensed third-party character assets were found in the integration.

## Phase 2.4.2 distribution boundary

The historical B1 descriptions above concern their original checkpoints. Stage 2 production retains the twelve model files already present at eeae1c0. This change grants no new rights to those files. The terrain colour map and valley atlas were baked from the project's world data. The public manor, stable and smithy use project-authored primitive geometry and simplified game-space lots.

Do not distribute AssetLab experiments 017 (Pack Boar), 018 (Basil), or 019 to 021 (estate buildings) through this repository. The boar has unresolved third-party generation terms. Local Blender authorship and subsequent edits do not establish public redistribution clearance for the other exports. Private meshes, textures, collision exports, the viewer-derived seat solver and AssetLab source stay out of the integration history and production output. No third-party rights determination is implied.

Full local testing uses the original reconstruction branch, its resident adapter, optional loopback asset service and local architecture. Without these resources, the production build supports on-foot play with wolves and simplified buildings. Do not publish the private branch or copy its ignored resources into public assets.
