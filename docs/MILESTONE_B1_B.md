# B1-B · Sword combat and first enemy

## Checkpoint log

- Baseline verified. The clean B1-A checkout and remote main both pointed to `cf3eb52fe71dff3eeac38308a741c2c9cedc19e7`. The new local branch is `feature/b1-b-combat`. The original design file's raw Git blob is `3b134d9e853327fbcf86aaf12bbf4442d2411f7a`.
- B1-B.1 · Defined combat intent, attack data and fixed-step encounter rules. Tests cover swing timing, single-hit delivery and combo buffering.
- B1-B.2 · Inspected the B1-A bind-space construction. The blade, grip and guard are all weighted to one Sword bone. The visual layer moves that bone between the existing scabbard and right grip, then layers combat poses over locomotion.
- B1-B.3 · Added frontal guard, guard break, bounded roll evasion and two independent ability timers. The gap slash moves through the existing Rapier motor.
- B1-B.4 · Authored an articulated, vertex-coloured Forest Wolf with a jaw, ruff, brush and four jointed limbs. Added perception, navigation, committed lunges, recovery and return.
- B1-B.5 · Placed one wolf on the eastern trail, wired HUD health, ability feedback and retry, and exercised combat rules against obstacle and timing fixtures.
- B1-B.6 · First production build passed. All five original physics tests, both motion tests and eleven new combat tests passed. Final browser results follow below.
- GitHub's annotated `v0.2.0-b1a` object is `19e199748e87a882dd9fe4a205e8f8105f517dae`. A fresh remote ref lookup verified its peeled target against accepted B1-A.

## Play the encounter

From the southern rise, bear northeast toward the eastern trail. The wolf detects the player within 6.3 m of its position. Press X to draw, face the wolf and click once to capture the mouse. Further clicks strike. Hold F to guard, tap Ctrl to roll, Q to interrupt anticipation, or E to close distance. Settings offers a full scene restart after victory. The defeat interface offers a one-click retry.

[Controls](CONTROLS.md) · [Attack timings, damage resolution and enemy decisions](COMBAT_SYSTEM.md) · [Original art and animation provenance](ASSET_LICENSES.md)

## Implementation scope

| Area | Changed files |
|---|---|
| Simulation and encounter | `src/combat/{rules,encounter,navigation,wolf}.ts`, `src/core/{input,simulation,state}.ts`, `src/core/Scene.tsx` |
| Player and wolf visuals | `src/player/{rig,skin,swordsman,character,armour,combatPose}.ts`, `src/combat/wolfModel.ts` |
| HUD | `src/ui/HUD.tsx`, `src/ui/style.css` |
| Validation | `package.json`, combat unit tests, encounter and soak drivers, browser regression, character, cleanup and restart checks under `tests/` |
| Documentation and evidence | README, controls, architecture, asset licences, roadmap, this report, combat reference and `docs/validation/b1-b/` |

The game design SHA-256 remains `9e2c9912c25a2b28e1cfd0d659eee021bdb6beeb8abf15816ad62f66b44ab7a9`. The camera, world sources, B0 fallback warrior, eight-state B1-A locomotion and dependency lockfile match accepted B1-A. The scene passes combat state to the model. The player motor gained an optional forward drive for the gap slash.

## Measurement method

The production harness observes the live Three.js scene and sends keyboard and mouse input. Movement, hits, blocks, invulnerability, interrupts and defeats all pass through the same simulation as interactive play. Exploration follows the B0/B1-A village route with timed sprint, jump and roll. The combat benchmark starts at spawn, walks to the wolf, fights, restarts and repeats on Low. Combat cadence includes approach and retry/reset time. Screenshots and video are captured in a separate run. Action PNGs are direct WebGL captures. Preset and retry PNGs include the DOM HUD.

FPS uses browser animation-frame timestamps while the renderer's frame counter advances. JS heap comes from the Chrome DevTools Protocol. Windows working set sums the renderer processes' resident pages and may count shared pages more than once. GPU-process memory, VRAM, GPU execution time and physical display presentation were outside the measurement.

## Reference-laptop performance

Windows x64, i5-1135G7, Iris Xe via ANGLE Direct3D 11, 7.79 GiB usable RAM. Production Chrome 158, 1280 × 720 viewport, DPR 1.

| Route | Seconds | Average FPS | p95 / p99 | Longest | Intervals over 50 ms |
|---|---:|---:|---:|---:|---:|
| B1-A Low exploration | 310 | 59.92 | 16.9 / 17.4 ms | 316.6 ms | 2 |
| B1-B Low exploration | 310.01 | 59.96 | 16.8 / 17.1 ms | 83.4 ms | 2 |
| B1-B Low repeated combat | 310.43 | 59.97 | 16.8 / 17.1 ms | 83.4 ms | 1 |
| B1-B Medium exploration | 30.02 | 60.00 | 16.8 / 17.0 ms | 18.7 ms | 0 |
| B1-B High exploration | 30.02 | 59.83 | 16.9 / 18.5 ms | 33.4 ms | 0 |

Exploration included 1,375 m of travel, 29 turns, 35 jumps and 35 dodges. No other gameplay browser ran during that route. Some local unit and lint checks overlapped it. The separate sustained combat run completed 36 victories, 216 strikes landed, 60 bite contacts, 12 blocks, 12 successful evades and 36 interrupts. Combat averaged 59.87 FPS in minute one and 59.98 in minute five. Neither run showed progressive slowdown. Individual hitch causes remain unresolved without a trace.

Low spawn draws rose from 28 to 29. At one encounter viewpoint a paired render measured 20 calls without the wolf, 21 with the wolf, and 23 with the wolf and double-sided trail. The wolf has 3,296 triangles and 17 bones. The trail uses two triangles. Combat resources stabilized after first use at 17 geometries, eight textures and eleven programs.

Low exploration JS heap sampled 15.2–38.0 MiB and ended at 36.8 MiB. Combat sampled 10.7–39.6 MiB and ended at 11.1 MiB. Combined renderer working sets sampled 91.7–309.4 MiB during exploration and 129.7–313.7 MiB during combat, ending at 136.1 and 129.7 MiB respectively. B1-A exploration peaked at 256.75 MiB and ended at 76.73 MiB. B1-B had a higher resident footprint on this host. These samples include browser allocation and operating-system paging effects.

[B1-A reference](validation/b1-a/chrome-soak.json) · [Exploration measurements](validation/b1-b/exploration-presets.json) · [Repeated combat measurements](validation/b1-b/combat-soak.json)

## Gameplay evidence

[Combat recording](validation/b1-b/combat.webm) · [Low](validation/b1-b/low.png) · [Medium](validation/b1-b/medium.png) · [High](validation/b1-b/high.png)

[Drawn sword](validation/b1-b/drawn.png) · [First slash](validation/b1-b/slash.png) · [Reverse slash](validation/b1-b/reverse.png) · [Finisher](validation/b1-b/finish.png) · [Guard](validation/b1-b/block.png)

[Wolf anticipation](validation/b1-b/anticipation.png) · [Lunge](validation/b1-b/lunge.png) · [Evade](validation/b1-b/dodge.png) · [Interrupt](validation/b1-b/interrupt.png) · [Victory](validation/b1-b/victory-hud.png) · [Defeat and retry](validation/b1-b/retry.png)

## Regression results

TypeScript, lint, production build and all 18 deterministic tests passed. Chrome and Edge both passed the existing gameplay, camera, physics, preset and eight-state locomotion checks. Both browsers won fights on all three presets, demonstrated blocking, evasion and interruption, and passed player defeat, retry, pointer capture while armed, input clearing on blur, sheathing and combat with the B0 fallback.

Both browsers observed single disposal events for all three tracked wolf resources and all thirteen tracked Swordsman resources, including the trail, material maps and bone textures. The restart harness now verifies walking before engaging guard, then holds both inputs through reset. Chrome completed five warm-ups and thirty measured combat restarts with one canvas, 199 JS listeners, 17 geometries, eight textures and eleven programs. Its post-GC JS heap rose from 13.40 to 13.98 MiB. That small increase leaves longer-term heap behaviour open.

[Unit tests](validation/b1-b/unit.txt) · [Chrome gameplay](validation/b1-b/chrome-gameplay.txt) · [Edge gameplay](validation/b1-b/msedge-gameplay.txt) · [Chrome encounter](validation/b1-b/chrome-encounter.json) · [Edge encounter](validation/b1-b/msedge-encounter.json) · [Chrome character and fallback](validation/b1-b/chrome-character.json) · [Edge character and fallback](validation/b1-b/msedge-character.json) · [Chrome restarts](validation/b1-b/chrome-restarts.json) · [Chrome disposal](validation/b1-b/chrome-cleanup.json) · [Edge disposal](validation/b1-b/msedge-cleanup.json) · [Source hashes](validation/b1-b/source.sha256)

The balance is forgiving on this single outdoor encounter. The wolf uses procedural fur colouring and joint poses, and both combatants can visually overlap at close range. The fallback warrior has functional combat with its original rigid equipment. The sustained measurements cover one reference laptop on Chrome. Edge sustained FPS, human difficulty ratings, VRAM and longer thermal sessions remain unmeasured. Vite retains its large-entry-chunk warning.

### Edge restart verification

Desktop Edge 158 completed **35 consecutive scene restarts** in one tab on Iris Xe. The test ran five warm-ups and 30 measured cycles with seven checkpoints. The original canvas, player skeleton, wolf and ribbon retained their identities. Three.js reported 17 geometries, eight textures and 11 shader programs at each checkpoint. Event registrations by type on window, document and canvas matched the baseline after every five cycles. Dodge and jump still worked after the last restart. The run recorded zero page errors or WebGL context losses.

A real click started the desktop test and acquired pointer capture. The harness then drove the normal input and restart handlers. The first warm-up exercised the sword trail. Every cycle moved and blocked, held both inputs through the reset, checked the sword, wolf and spawn state, then toggled the guide twice. The loopback harness served the production JavaScript and styles unchanged and measured listeners from registration and removal on the three targets. The earlier headless run measured page-wide listener counts and post-GC heap through CDP. Its final recorded checkpoint remained at 199 listeners and 13.60 MiB after 25 measured cycles. The desktop test did not measure page-wide listeners or post-GC heap.

The headless launcher reproduced failures before gameplay, including a Playwright pipe timeout at `about:blank`, a browser AppContainer creation failure, and an Edge process exit during navigation after Crashpad reported that its crash server failed to launch. These failures point to the Windows automation environment. The exact trigger of the original target closure remains unknown because its log lacked process diagnostics. The same production build completed the desktop run with all 31 recorded source hashes intact.

[Desktop restart measurements](validation/b1-b/msedge-restarts-desktop.json) · [Previous headless checkpoint](validation/b1-b/msedge-restarts-partial.json) · [Original interruption](validation/b1-b/msedge-restart-interruption.txt) · [Headless launcher diagnostics](validation/b1-b/msedge-headless-diagnostics.txt)

**Recommendation.** Accept B1-B for desktop playtesting on the reference system. The Edge restart criterion passed in the installed desktop browser. Headless Edge startup and navigation on this Windows test host remain intermittent.
