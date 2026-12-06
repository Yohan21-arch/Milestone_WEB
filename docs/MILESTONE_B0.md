# Milestone B0 validation · Alderfall Valley

**Accepted for the tested desktop scope.** The local production build is playable. Clean installation, strict TypeScript, lint, build, five physics tests, Chrome and Edge gameplay checks, all three presets and repeated scene restarts passed. On the reference laptop, the isolated Low run averaged **59.93 FPS over 310 seconds** and met the 30 FPS average objective. Testing took place on 6 December 2026. This report was finalized on 7 December 2026.

[Installation and test commands](../README.md) · [Controls](CONTROLS.md) · [Architecture and asset provenance](ARCHITECTURE.md)

## Gameplay and build

Alderfall Valley opens on the southern rise above the village. The articulated Swordsman can walk, sprint, jump and dodge. Rapier resolves terrain and solid obstacle collisions. The third-person camera follows the character, supports pointer lock, right-drag and zoom, and shortens its arm near obstructions. The HUD shows health, stamina and the exploration objective. Pause offers sensitivity, Low, Medium and High graphics, an FPS readout and restart. Health remains full in B0.

| Check | Evidence |
|---|---|
| Clean dependency installation | `npm ci` installed 48 packages in an empty directory using copies of the project manifest and lockfile. npm audited 49 packages and reported zero vulnerabilities at install time. |
| TypeScript, lint and production build | Strict TypeScript and Vite build passed. Biome passed across 22 files including the validation scripts. Vite emitted a large-chunk warning for the 5,495.65 kB minified JS bundle, 1,990.36 kB gzip. |
| Physics | All five tests passed. Covered four directions, camera-relative and diagonal movement, sprint, braking, jump and landing, stamina recovery, dodge direction and cooldown, reset, and camera and body collision against box and cylinder obstacles. |
| Chromium gameplay | Chrome and Microsoft Edge passed movement, sprint, jump, dodge, mouse rotation and zoom, sensitivity, pointer capture and pause on release, settings, FPS, HUD values, gate collision and restart. No page or console errors were recorded in the passing suites. |
| Edge startup | Default Playwright launch exited before navigation. An isolated local Edge profile over a loopback debugging port passed after raising the navigation timeout to 60 seconds. README documents the launch option. |

## Graphics presets

The production script verified the active drawing buffer, shadow map dimensions, visible foliage layers and fog. Chrome and Edge also verified the camera far plane, shadow size and drawing-buffer width after switching presets.

| Preset | Drawing buffer | Far plane | Shadow map | Foliage layers | Fog density | Draw calls at spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 921 × 518 | 125 m | 1024² | 1 | 0.012 | 49 |
| Medium | 1280 × 720 | 160 m | 2048² | 2 | 0.0105 | 75 |
| High | 1280 × 720 | 200 m | 4096² | 3 | 0.0105 | 101 |

Device pixel ratio 1 capped the High drawing buffer at the Medium dimensions. The shadow map, foliage and far plane still increased.

## Sustained performance

**Host.** Windows x64 build 26300, Core i5-1135G7, 7.79 GiB usable RAM and Intel Iris Xe via ANGLE Direct3D 11. The production benchmark used GPU-accelerated headless Chrome 158.0.8127.108 at a 1280 × 720 viewport. Gameplay and restarts also passed on Edge 158.0.4370.61. Test tools used Node 24.20.0 and npm 11.19.0.

**Method.** The script alternated direction on the main path and scheduled sprint, jump and dodge inputs every nine seconds. It counted actual travel, observed jump height, roll animation and frames moving at sprint speed. The isolated Low run covered 1,373 m along the route axis, 29 turns, 35 jumps, 35 dodges and 3,949 frames at sprint speed. Interval statistics use animation-frame timestamps while Three.js' render counter advanced. FPS is the rendered frame count divided by elapsed time. GPU execution time and physical display presentation were outside the measurement.

| Run | Preset | Duration | Avg FPS | p50 | p95 | p99 | Max | Intervals > 50 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| First, overlapping browser launches | Low | 310.01 s | 59.10 | 16.7 ms | 17.4 ms | 19.3 ms | 616.7 ms | 29 |
| First | Medium | 30.02 s | 58.87 | 16.7 ms | 17.3 ms | 22.3 ms | 149.9 ms | 4 |
| First | High | 30.02 s | 55.50 | 16.7 ms | 32.2 ms | 49.3 ms | 195.3 ms | 12 |
| Second, isolated | Low | 310.01 s | 59.93 | 16.7 ms | 16.9 ms | 17.2 ms | 166.7 ms | 3 |
| Second | Medium | 30.02 s | 58.60 | 16.7 ms | 16.9 ms | 17.5 ms | 333.4 ms | 3 |
| Second | High | 30.02 s | 60.00 | 16.7 ms | 16.9 ms | 17.1 ms | 18.2 ms | 0 |

**Frame-time spikes.** The first Low run's 616.7 ms maximum landed in minute three, when the validation session was also troubleshooting Edge launch. In the isolated run, the 166.7 ms maximum occurred in minute one. All three intervals over 50 ms fell within the first two minutes. Low averaged 59.70 FPS in the first minute and 60.00 FPS in minutes four and five, with a steady 16.9 ms p95. The same route showed no progressive slowdown. Reduced contention is consistent with the improvement, but the 333.4 ms Medium outlier shows that isolated runs can still hitch. The saved data aggregates timings by minute and lacks a browser trace, so the cause of individual hitches is unresolved. The 30-second results do not establish a long-session ranking for Medium and High.

### Windows renderer memory

The isolated benchmark sampled about every ten seconds and at each segment's boundaries. The Windows reading sums `WorkingSet64` across three renderer processes reported by Chrome. These are resident process pages and can include shared pages counted more than once. The measurement excludes the browser and GPU processes and cannot establish total game memory, private committed memory or VRAM. JS heap is the page target's used heap from the Chrome DevTools Protocol. It was measured without forcing garbage collection during play.

| Preset | Renderer working set start → end | Sampled min–max | Used JS heap start → end | Sampled heap min–max |
|---|---:|---:|---:|---:|
| Low | 138.38 → 75.92 MiB | 65.97–182.55 MiB | 23.50 → 9.56 MiB | 9.40–24.63 MiB |
| Medium | 65.49 → 91.23 MiB | 65.49–91.23 MiB | 9.84 → 10.25 MiB | 9.84–10.87 MiB |
| High | 94.26 → 80.86 MiB | 80.84–94.32 MiB | 10.29 → 9.99 MiB | 9.52–10.30 MiB |

Low peaked at about 40 seconds. The working set dropped from 137.21 to 72.93 MiB between the 140- and 150-second samples while the renderer count remained three. Frame pacing stayed steady through that minute. The saved samples cannot distinguish OS working-set trimming from freed allocations. Low showed no sustained increase in renderer working set or JS heap. Reported backing storage stayed at 14.60 MiB throughout both runs. The first run had no Windows working-set sampler and its Low JS heap ranged from 13.25 to 25.78 MiB.

## Scene restart and listener checks

Chrome and Edge each passed five warm-up restarts and 30 measured restarts on Medium. The test held W through the restart, checked that input cleared, and toggled the controls guide twice per cycle. One dodge after the last restart consumed exactly 24 stamina, and jump still worked.

| Browser | Post-GC JS heap before → after 30 measured restarts | Change | DOM nodes / JS event listeners |
|---|---:|---:|---:|
| Chrome | 12.28 → 12.48 MiB | +0.21 MiB | 154 / 198 throughout |
| Edge | 11.99 → 12.34 MiB | +0.35 MiB | 154 / 198 throughout |

At every checkpoint, listener counts by event type on window, document and canvas matched baseline. The renderer retained one canvas, 16 geometries, three textures and seven shader programs. Heap changes use unrounded bytes and largely leveled off. No duplicated input listeners or growing renderer resource counts were observed. This bounded test leaves slow leaks and GPU allocations unverified.

## Evidence

- Unedited Chrome production captures of the same gameplay viewpoint on [Low](validation/low.png), [Medium](validation/medium.png) and [High](validation/high.png).
- Live captures of [jump](validation/jump.png), [dodge](validation/roll.png), [rotated village view](validation/village.png), [settings](validation/settings.png) and [Edge gameplay](validation/edge.png).
- [First performance run](validation/soak-overlap.json), [isolated repeat](validation/soak.json), [Chrome restarts](validation/chrome-restarts.json), [Edge restarts](validation/edge-restarts.json), [capture metadata](validation/captures.json) and the [source SHA-256 manifest](validation/source.sha256).

Both saved benchmark runs are complete. Their frame totals, minimum durations and activity counts were checked against the saved records. The second run also contains finite Windows working-set readings at every sample. The finalization reused retained results and screenshots.

## Source integrity and Git synchronization

All 18 local game, configuration, dependency and design files matched the recorded SHA-256 manifest byte-for-byte. Local `GAME_DESIGN.md` also matches the baseline Git blob after line-ending normalization. The copy uploaded to GitHub uses CRLF and is byte-identical to the validated local working copy.

Before publication, the local checkout was at `6f763db`. Its uncommitted work and retained validation outputs were backed up and verified. Local `main` then fast-forwarded through the [project upload](https://github.com/Yohan21-arch/Milestone_WEB/commit/93c209fbeb07868f596f247f2efcfe545b419a42) and the [expanded ignore rules](https://github.com/Yohan21-arch/Milestone_WEB/commit/7e4072c355bf2dca8415403160be4a8889705b55). The 18 source hashes were rechecked after restoring the validated checkout line endings. The B0 publication commit adds this report and the linked evidence. Dependencies, generated builds and temporary test outputs remain excluded.

## Outstanding limitations

No blocker remains for B0 acceptance on the tested desktop configuration. Occasional frame-time spikes and the production bundle-size warning remain open. Sustained testing covered the Chrome Low route. Medium and High used 30-second samples, and Edge was tested for gameplay and restarts. High-DPI, other hardware, longer thermal sessions and GPU memory remain unverified. Buildings and the keep are closed, colliders approximate visual silhouettes, and settings persist across scene restart but reset on page reload. B1 remains outside this validation.
