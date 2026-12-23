# Phase 2.4.2 C.8 · Alderfall Valley

C.8-A profiling, C.8-B optimization and C.8-C stabilization cover the accepted reconstruction through mounted travel. The private reference is Phase D at `31cfe78` on `feature/stage2-world-reconstruction`. The publication candidate is a single independent change over `develop/stage2` at `eeae1c0`. The local branch retains the earlier accepted checkpoints. Main and deployment are outside this change.

## Measured performance

Chrome 159.0.8154.110, Windows on battery before and after each run, i5-1135G7, Intel Iris Xe via ANGLE D3D11, 7,975 MiB visible RAM. Low at 921 × 518 in a 1280 × 720 viewport. Both paired trials used the same minified Vite production configuration with timing hooks, local private resource responses and timestamp collection. Clean public gameplay was tested separately. There is no powered acceptance result.

Each lap rotates the camera, sprints and dodges in Alderfall, performs 13 two-hour advances from dusk, visits night lighting, Hartwood, dense woodland, highlands and two active wolves, then mounts at the stable, gallops across Crowbridge and dismounts. The harness moves between regions and resets the horse before each mount. Times sum sampled animation-frame intervals within sections. Startup, artificial transfers and their settling windows are separate. The first lap includes first use after spawning. FPS uses total intervals divided by summed seconds. Percentiles use nearest rank.

| Measurement | Phase D · 2 laps | C.8 · 2 laps | C.8 · 6 laps |
| --- | ---: | ---: | ---: |
| Seconds / intervals | 67.433 / 3,944 | 67.450 / 4,013 | 202.430 / 12,089 |
| Average FPS | 58.49 | 59.50 | 59.72 |
| Median / P95 / P99 ms | 16.7 / 16.9 / 33.3 | 16.7 / 17.1 / 18.8 | 16.7 / 16.9 / 17.4 |
| Worst ms | 190.3 | 68.7 | 266.6 |
| Over 33.3 / 50 / 100 ms | 32 / 11 / 3 | 10 / 2 / 0 | 21 / 4 / 1 |
| Mean / peak draws | 65.94 / 115 | 65.84 / 115 | 65.88 / 115 |
| Mean triangles | 132,377 | 132,344 | 132,679 |
| Sampled heap peak / last MiB | 231.52 / 218.98 | 227.26 / 202.20 | 265.77 / 220.34 |
| Final geometries / textures / programs | 237 / 90 / 32 | 237 / 90 / 32 | 237 / 90 / 32 |
| First observed render from navigation, s | 19.86 | 21.27 | 21.89 |
| Largest transfer interval, ms | 299.1 | 183.3 | 216.7 |
| Browser long tasks including startup and transfers | 30 | 23 | 23 |
| CPU loop / render call, ms | 2.851 / 6.571 | 2.780 / 4.257 | 2.336 / 3.776 |
| Scenery / terrain tiles, ms | 0.551 / 0.106 | 0.338 / 0.089 | 0.272 / 0.070 |
| Player / fight / camera clearance, ms | 0.340 / 0.407 / 0.137 | 0.358 / 0.440 / 0.140 | 0.318 / 0.372 / 0.121 |
| NPC decisions / visuals / wildlife AI, ms | 0.048 / 0.428 / 0.025 | 0.051 / 0.420 / 0.031 | 0.050 / 0.366 / 0.018 |
| Ride tick / horse frame / carry, ms | 0.172 / 0.589 / 0.134 | 0.202 / 0.596 / 0.156 | 0.159 / 0.540 / 0.129 |
| Mixer / sky, ms | 0.299 / 0.024 | 0.305 / 0.026 | 0.272 / 0.019 |
| GPU sample median / P95, ms | 3.81 / 6.42 | 4.10 / 9.23 | 3.92 / 6.04 |
| Free system MiB before / after | 679 / 575 | 792 / 416 | 1,121 / 804 |

CPU values are instrumented sums per sampled interval. Timers overlap, include section edges and can include browser waits. Horse frame includes player posing. WebGL disjoint timer queries sampled roughly every twentieth render, with 193 / 197 / 594 usable section readings, labelled when retrieved. GPU P95 rose in the paired test even as CPU submission fell. Paired frame P95 also rose 0.2 ms. One pair cannot establish a repeatable change in GPU speed or small CPU differences.

## Priorities, changes and tradeoffs

1. **First-use texture uploads.** The cold reversal included a 146.9 ms render call with six 1024-square uploads. Woodland had an 85.6 ms call. A Hartwood transfer included a 106.9 ms upload. Initialize referenced scenery and character textures before play, release unused house palettes and merged source geometries, and retain only actor scenes and clips. First reversal maximum fell from 166.9 to 33.6 ms and woodland from 99.3 to 19.2 ms. Peak measured in-section texture subimage call fell from 106.9 to 3.0 ms. The first render arrived 1.41 s later. Loading now pays work earlier. Each paired run recorded 37 resource entries including one 4,071,968-byte horse and one 3,981,804-byte boar response. Local intercepted timings do not measure internet throughput.
2. **Repeated visibility work.** Scenery peaked at 64.2 ms. Skip ground entries only when an entire 32 m cell falls beyond the existing cutoff. Compose instance matrices directly, cache at most two deterministic tufts per cell in a bounded 72 × 72 array, and skip invisible actor matrix propagation. Scenery mean fell 39% and peak fell to 25.4 ms. All 44 grass matrix comparisons matched across preset switches and revisits. The cache costs about 0.66 MiB. Existing LOD cutoffs, shadow refresh, lamp pool, glass, foliage, draw ranges and simulation frequencies remain intact.
3. **Mounted allocation pressure.** The baseline included 1,721 carry calls. Reuse the rider solver's temporary vectors and quaternions and read sockets from refreshed world matrices. Horse frame peak fell from 18.3 to 6.8 ms in the pair, but the mean increased slightly and sustained peak reached 27.7 ms. Allocation sites were removed. There is no isolated GC, speed or heap saving attributable to Basil. Keep the four gaits and controls.
4. **Unexplained stalls.** Two cold wolf render calls near 149 ms had no matching large upload. The first wolf section maximum fell from 190.3 to 17.8 ms. No combat rewrite was justified. Frame timing alone cannot isolate shader work, scheduling, GC or GPU waits. Collision, terrain, obstacle queries, animation, HUD updates and spatial searches share larger timers. React commits, per-bone work, overdraw, individual decodes and GC pauses were not independently timed.

First-lap FPS and worst interval improved from 57.18 / 190.3 ms to 59.35 / 35.4 ms. Warm lap two changed from 59.79 / 33.9 ms to 59.64 / 68.7 ms. The latter maximum occurred at night. Two browser long tasks of 67 and 66 ms occurred in that part of the trace without a similarly long measured render call. Hartwood's first section maximum was 33.3 then 34.2 ms.

**Sustained exception.** Lap five, gallop interval 377 at approximately (−121.7, 62.5) near Crowbridge took 266.6 ms. Neighbours were 16.4, 17.4 and 16.1 ms. Draws stayed at 73, resources at 237 / 90 / 32 and gait at Gallop. No matching browser long task, upload or instrumented CPU call accounts for the gap. The last lap averaged 60.00 FPS with a 20.4 ms maximum. No recurring slowdown was evident. Zero warmed intervals above 100 ms remains unmet. Earlier multi-second stalls and Phase D's 284.1 ms interval remain unresolved.

Two invalid attempts are retained locally. One missed enemy activation and the second mount. Another recorded a 163,371.1 ms interruption and failed its first mount. Neither satisfied the composite protocol. All valid laps, including the 266.6 ms exception, are included.

## Regression and resource checks

| Gate | Evidence and result |
| --- | --- |
| Isolated Windows checkout | Installed 48 locked packages with npm ci. Dependencies and lockfile unchanged. TypeScript and Vite production build passed. The 5.77 MB minified JS chunk still triggers Vite's size warning. Biome returned zero errors, two warnings and 89 informational findings, matching D. |
| Automated suite | 86 passed with no skips. The initial 85/86 run found an obsolete pre-C.3 manor test. Updated its fixed sample locations, step rise and landing to the accepted manor and retained the 5 mm tolerance. The six steps and landing passed in both layouts. No motor or physics change. |
| World | 41 traversal, perimeter and encounter checks passed in each layout. Additional tests exercise the 550 m playable square, 576 m mesh, terrain, water, ford, bridge, transport graph, terrain limits and return routes. Existing ruins, roads, forest density and camp layout retained. |
| Gameplay | Tests cover sword, guard, parry, dodge, potions, campfire, wolf and boar encounters, lore, interactions, hunter assignments and resident movement. Registry review preserved Bram's six-metre route, Rose at Alderfall and Rowan at Reedbank. The private route recorded 39 people, six wolves, three boars and two active attackers with two bites per lap. Retained D acceptance covers animation and visual fit. |
| Browsers | Chrome 159 and Edge 159.0.4402.72 completed the private composite, live atlas movement, Low / Medium / High switching and restart checks without recorded console errors or WebGL loss. Chrome also passed the repository controls script in the dev preview, including pointer lock, camera, movement, stamina and the closed manor. Its short debug sprint averaged 56.68 FPS and is separate from production measurements. |
| Travel and time | Tests cover stable, obstacles, four-metre roaming and 2 / 3.5 / 6.5 / 11 m/s gaits. Every valid lap mounted, traversed the bridge region and dismounted. The final private Chrome test reported a seated hip-to-socket distance of 0 m at idle. Each skip series ended at 19:30 with night schedules active and unchanged player position, horse state, stamina, health, potions and animation time. Clock tests cover the normal 60-minute cycle. |
| Public launch | Chrome loaded all requested resources with HTTP 200 and no private requests or errors. It showed 39 labels, moved the map marker while walking, advanced 08:01 to 10:01 and restarted with 39 labels. |

Six in-scene restarts per browser held 237 renderer geometries, 90 textures, 32 programs, 190 browser event listeners, 40 labels, one Basil, 46 observed mixers and a 1:1 loop/render count. No duplication signal appeared. Forced-GC heap from first to last restart was 48.47 → 48.51 MB in Chrome and 47.71 → 47.81 MB in Edge (decimal CDP bytes). Sustained end-of-lap sampled heap ranged from 201.40 to 222.13 MiB without a monotonic rise. The high-water mark still matters on an 8 GB machine.

The final scene inventory found 144 instanced meshes, 50 skeletons, 92 materials, 289 distinct geometries and 53 scene texture references. Attribute/index buffers total 43,071,632 bytes. An RGBA8 estimate with generated mipmaps is approximately 369.3 MiB. These count scene objects differently from renderer counters. Actual VRAM, total process working set, system paging and long-session leaks were not measured. Restart reuses scene resources and does not prove full browser teardown. The experimental rider still needs visual review for fingers, cape, scabbard, sharp turns and uneven ground. There is no individual hoof IK.

## Distribution and integration

The original branch includes private work and is excluded from integration history. The isolated worktree starts from the published Stage 2 tip. Only reviewed game source, tests, documentation, numerical evidence and generated terrain and atlas changes are included. Public buildings use original game primitives and independent lot data. The private manor, stable, smithy, their exported collision data, the viewer-derived rider adapter, Basil and the Pack Boar are excluded. Local development retains the complete accepted version. Clean public play is on foot without Pack Boars or the private architectural detail. See [asset boundaries](ASSET_LICENSES.md).

Vite production uses an explicit allowlist. The audit compares the 12 existing GLBs byte for byte with the Stage 2 base and the three map files with Git, checks all emitted paths, and scans changed blobs for restricted formats, embedded model payloads, secrets and personal paths. Across the two production builds, 17 files matched byte for byte, including JavaScript. Only index.html line endings differed. The audit also checks the protected design blob and single-parent publication history. GAME_DESIGN.md retained its raw working-file Git ID `3b134d9e853327fbcf86aaf12bbf4442d2411f7a`. The branch target is develop/stage2 only. The publication receipt, including remote verification and the exact final tree, is kept locally to avoid a self-referential commit.

## Evidence

[Priorities](validation/phase242c8/priorities.json) · [Baseline](validation/phase242c8/baseline-summary.json) · [Final](validation/phase242c8/final-summary.json) · [Sustained](validation/phase242c8/sustained-summary.json) · [Edge](validation/phase242c8/edge.json) · [Grass](validation/phase242c8/grass.json) · [Public Chrome](validation/phase242c8/public.json) · [Checks and distribution](validation/phase242c8/checks.json)

[Baseline raw](validation/phase242c8/baseline.json) · [Final raw](validation/phase242c8/final.json) · [Sustained raw](validation/phase242c8/sustained.json). Each section's raw rows contain interval ms, calls and triangles. Samples contain one-based interval, timestamp ms, heap MiB, renderer counts, player x/z and horse clip. Recompute with `node docs/validation/phase242c8/summary.mjs baseline final sustained`. Run the public smoke after building with `node docs/validation/phase242c8/public.mjs`. The full private profiling harness stays with the local evidence.
