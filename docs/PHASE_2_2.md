# Phase 2.2 integration

The owner accepted AssetLab 014 v002, 015 and 016. Experiment 016 is the cumulative runtime source. The integration starts at `13203fd3ade3a411991b741e7b7cc67d7415f55f` on `develop/stage2`. The original experiments, evidence and authoring files remain in AssetLab.

The village now uses the [30-resident roster](NPC_FRAMEWORK.md), civilian and profession libraries, workstations and camp activities. The player retains the accepted stance, hand contact and recovery adjustments, plus the Stage 1 fallback at `?stage1`. The terrain bake, settlement details, lighting and parchment map keep the existing world coordinates. No combat rules or timings changed. See [asset provenance](ASSET_LICENSES.md).

## Checks

- 40 tests and 35 world checks passed. TypeScript and the production build passed. Lint completed with three warnings. The existing Chrome regression passed.
- Chrome smoke checks covered dialogue, map loading, armed running, blocking, striking and recovery. Sampled NPC spine and head rotations held across 60 paused frames.
- Targeted checks observed the Warden, forge, market, field and patrol activities, both seated hunters, Warden topic selection, return to routine for Bram and Edric, and drawing with the Stage 1 player.

## Village comparison

Chrome on Intel Iris Xe, Low, same fixed spawn, 1280 × 720 viewport and 921 × 518 drawing buffer. Each production build ran for 5.5 seconds after warmup.

| Build | Residents visible / total | FPS | p95 frame | Median draws | Median triangles |
|---|---:|---:|---:|---:|---:|
| Phase 2.1 | 3 / 3 | 59.8 | 17.0 ms | 63 | 133,242 |
| Phase 2.2 | 6 / 30 | 60.0 | 16.8 ms | 78 | 165,338 |

The fixed view approached the refresh ceiling. In the separate development browser regression, the Low sprint averaged 42.7 FPS with a 49.4 ms p95 frame. This moving sample has no matched baseline. Sustained 60 FPS during traversal remains unverified.

## Remaining limits

- The terrain PNG is 39.3 MiB. Vite warns about the 5.67 MB minified JavaScript chunk. Initial loading and streaming can interrupt smooth movement.
- Brief wrist flexion and cuff overlap can still occur during equipment transfers. The smoke checks do not establish perfect contact on every frame.
- Small scene decorations generally have no collision. The Warden uses fixed factual notes pending authored lines.
