# Milestone B1-A · Rookie Swordsman

B1-A is implemented locally on `feature/b1-a-character-realism`, based on B0 `5b9b3ce6b3c142ab2d34e39c30f28021037f021b`. Start the production preview with the commands in the [README](../README.md).

| Checkpoint | Result |
|---|---|
| A1 · Asset and architecture | Reviewed the B0 implementation and selected original code-authored geometry and animation. See [asset provenance](ASSET_LICENSES.md). |
| A2 · Integration and materials | Added a skinned armoured character with a helmet, articulated plate, leather fittings, teal cloak, sword and scabbard. The original B0 warrior appears immediately and remains usable if loading fails. |
| A3 · Skeletal animation | Implemented idle, walk, run, sprint, takeoff, airborne, landing and dodge. Distance-driven gait and procedural ankle targets reduce sliding during steady travel. Torso, arm and cloak motion follow the pose. |
| A4 · Validation | Retained TypeScript and production build, five B0 physics tests, lint, two motion tests, browser animation and fallback, and restart checks verified. |
| A5 · Evidence | Production screenshots and retained benchmark records are linked below. |

## Character architecture and asset costs

The player visual module owns the model and its pose lifecycle. The imported Swordsman contains 17,592 indexed triangles across four skinned meshes, four materials and one 22-bone skeleton. Sockets are available for both grips, the back, sword and scabbard. Analytic pose curves blend according to measured travel speed, air and landing weights. They run in place using the existing simulation for world movement and collision. Scene restart resets pose time and reuses the same skeleton and meshes.

The lazy character chunk is **11.98 kB minified / 5.77 kB gzip**. Geometry, skin weights, pose curves and textures are generated on the client. There are no separate GLB, animation or image downloads. A 512 × 512 wear map is shared by three finishes, and a 512 × 1024 map supplies cloak embroidery on every preset. At RGBA8 that is nominally 3 MiB of base-level texels, or about 4 MiB with mipmaps, before driver overhead. A generated bone texture supplies skinning matrices to the four meshes. These are estimates for texture data. Actual GPU memory was not measured.

| Production JavaScript | B0 | B1-A |
|---|---:|---:|
| Entry file, minified / gzip | 5,495.65 / 1,990.36 kB | 5,498.22 / 1,991.48 kB |
| Character chunk, minified / gzip | — | 11.98 / 5.77 kB |
| Total, minified / gzip | 5,495.65 / 1,990.36 kB | 5,510.20 / 1,997.25 kB |

The entry contains about 4.11 MB of encoded Rapier WebAssembly. The focused loading change isolates the new art and pose code. The existing physics bootstrap and Vite large-chunk warning remain.

## Performance on the reference laptop

GPU-accelerated headless Chrome 158 on Windows, Intel Core i5-1135G7, Iris Xe and 7.79 GiB usable RAM. The retained isolated production run used the B0 route and input schedule for 310 seconds on Low and 30 seconds each on Medium and High. Low included 29 turns, 35 jumps, 35 dodges and 3,888 sprint-speed frames. Frame times measure browser render cadence.

| Run | FPS | p95 | p99 | Longest interval | Intervals > 50 ms | Spawn draws / geometries / textures |
|---|---:|---:|---:|---:|---:|---:|
| B0 Low | 59.93 | 16.9 ms | 17.2 ms | 166.7 ms | 3 | 49 / 16 / 3 |
| B1-A Low | 59.92 | 16.9 ms | 17.4 ms | 316.6 ms | 2 | 28 / 15 / 6 |
| B1-A Medium | 59.93 | 17.1 ms | 17.5 ms | 37.7 ms | 0 | 54 / 15 / 6 |
| B1-A High | 60.00 | 17.0 ms | 17.4 ms | 19.9 ms | 0 | 80 / 15 / 6 |

Both Low spikes occurred in the first minute. The longest was 149.9 ms worse than B0, while the count above 50 ms fell from three to two. Later full minutes were at 59.97–60.00 FPS. The trace-free interval log cannot identify the cause of the 316.6 ms outlier. The Low run met the preferred average target and showed no progressive degradation. Medium and High data represent short samples.

At DPR 1, the three presets retained 921 × 518, 1280 × 720 and 1280 × 720 drawing buffers, with shadows of 1024², 2048² and 4096² and one, two and three foliage layers. Browser regression coverage also checks changes to the camera far plane and shadow size.

Low sampled JS heap ranged from 9.62 to 24.22 MiB, finishing at 14.97 MiB. B0 ranged from 9.40 to 24.63 MiB and ended at 9.56 MiB. The combined working set of three Windows Chrome renderer processes peaked at 256.75 MiB versus 182.55 MiB for B0, then finished at 76.73 MiB versus 75.92 MiB. These measurements are process-level samples. They exclude GPU memory and do not isolate the character's allocations. No sustained increase was visible over the Low run.

## Regression and integrity

Strict TypeScript, Vite production build, Biome lint, and all five retained physics tests passed. The two motion tests checked speed-dependent gait, pause and reset stability, and foot planting in straight, steady travel. Both Chrome and Edge observed all eight states and changes in the expected skeletal joints. Both passed the intentionally failed character import, with B0 movement and restart still functional. The recording shows real in-game transitions. An exploratory angular-velocity check found a right-thigh change of about 29° in one 60 Hz sample during gait. It used an ad hoc threshold and is retained as a visual limitation rather than a pass criterion. Animation is blended, but some stride transitions can look abrupt.

Both browsers completed 35 restarts each, including five warm-ups. Each retained one skeleton, four skinned meshes, 15 scene geometries, six textures, eight programs and 198 total JS event listeners. Listener counts on window, document and canvas matched at every checkpoint. After GC, Chrome JS heap went from 12.58 to 12.98 MiB and Edge from 12.50 to 12.77 MiB. No accumulation of renderer resources or input listeners was observed. Edge restart testing used the same local Vite response bodies through a loopback test adapter after direct navigation timed out. A separate Chrome teardown check observed disposal of all four geometries, four materials, both material maps and the bone texture, and verified that closing a pending load prevented late attachment. There is no animation mixer in this implementation.

[Chrome animation and fallback](validation/b1-a/chrome-character.json) · [Edge animation and fallback](validation/b1-a/msedge-character.json) · [Chrome restarts](validation/b1-a/chrome-restarts.json) · [Edge restarts](validation/b1-a/msedge-restarts.json)

Chrome and Edge both passed the full gameplay regression, including movement, sprint, jump, dodge, collisions, camera, pointer lock, pause, restart and preset changes. Edge initially timed out during launch or navigation. A subsequent direct gameplay run passed using the existing isolated-profile launcher.

The B0 simulation, input, camera, world, HUD, graphics settings, dependency files and fallback warrior match the tag. The only existing gameplay source diff is the scene's visual-model integration and semantic object names used by the tests. `GAME_DESIGN.md` remains byte-identical to the tagged blob `3b134d9e853327fbcf86aaf12bbf4442d2411f7a`.

## Production evidence

- Matching spawn views. [Original B0 Medium](validation/medium.png), [B1-A Medium and rear idle](validation/b1-a/medium.png).
- Presets. [Low](validation/b1-a/low.png), [High](validation/b1-a/high.png).
- Character angles. [Front](validation/b1-a/front.png), [side](validation/b1-a/side.png), [armour and equipment close-up](validation/b1-a/armour.png).
- Movement. [Sprint](validation/b1-a/sprint.png), [jump](validation/b1-a/jump.png), [dodge roll](validation/b1-a/roll.png).
- [Gameplay recording](validation/b1-a/motion.webm). This short WebGL capture shows motion with the DOM HUD outside the recording stream.
- Benchmark records. [B0](validation/soak.json), [B1-A](validation/b1-a/chrome-soak.json).

## Acceptance and remaining visual limits

**Recommendation: accept B1-A for local use.** The character, animation, fallback and resource lifecycle passed their functional checks. The 310-second benchmark met the performance target. The remaining issues are visual polish and an isolated frame-time spike with an unknown cause.

The finished character has anatomically scaled limbs, fitted armour and distinct skeletal poses. The art remains stylized. Cloth follows a two-bone rig, armour uses procedural wear, and movement uses analytic pose curves. Foot placement is tuned for steady travel and lacks terrain-aware foot placement, so some sliding or penetration can occur on slopes, in fast turns or during roll transitions. The terrain, lighting and environment retain the B0 art direction.

The working diff includes the seven new player modules, the scene integration, browser regression and capture scripts, two motion tests, the README and architecture notes, this report, the asset record and the [revised roadmap](WEB_ROADMAP.md). Validation outputs are preserved under `docs/validation/b1-a/` and the ignored `test-results/b1-a/` directory.
