# Alderfall Valley

Alderfall Valley is a solo third-person browser adaptation of the [fantasy RPG design](GAME_DESIGN.md). The accepted 500 m valley has 13 locations and four wolf encounters. M opens the map. Hold C to walk. Draw with X and face the Forest Wolf. Click once to capture the mouse, then click to strike. Hold left Ctrl to sprint and tap left Shift to roll. Right-click to parry or hold to guard. F also guards. H drinks a potion, T rests at the hunters’ fire, L toggles mini-boss lock and G toggles controls. Q interrupts the wolf's crouch and E closes distance. Retry after defeat or restart from Settings. The existing village and keep remain open for exploration.

## Integration status

Experiment 012 received 8/10 in all eight personal playtest categories. The Stage 2 branch defaults to the accepted [Humanoid Rig V1](docs/HUMANOID_RIG_STANDARD_V1.md) Rookie. Append `?stage1` to use the original character. The loader also retries with Stage 1 if the new model fails to load or prepare. The integrated session retains fixed-step Rapier, preset controls, retry and WebGL fallback. The B1-B documents describe the previous build at cef7921. Missing required game assets show a loading error. Roll back the whole session together with its models and timing data.

Run npm test for simulation and world checks. Known issues include stair sliding, occasional cape and hand clipping, large initial downloads and inconsistent Edge pacing. See [asset terms](docs/ASSET_LICENSES.md).

## Run locally

Use Node.js 24 with npm and recent Chrome or Edge with WebGL 2, WebAssembly and graphics acceleration enabled. Run these commands from this folder in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the local game](http://127.0.0.1:5173/). Use WASD immediately. Click the world to capture the mouse, or middle-drag to look around. Press Escape for settings or restart. If performance is uneven, choose Low and reduce the window size.

## Check and build

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Build checks TypeScript and writes the production application to `dist`. Preview serves it [locally](http://127.0.0.1:4173/). Stop a server with Ctrl+C. Use `npm` instead of `npm.cmd` on Unix.

## Browser checks

In a second terminal, run `npm.cmd run test:browser` with the development server running. Run `node tests/benchmark.mjs` with the production preview running. Both scripts use installed Chrome through Playwright Core and save screenshots in the ignored `test-results` directory. Set `$env:BROWSER = "msedge"` to run Edge. Set `$env:URL` if using another port. The gameplay suite requires the development diagnostics.

For sustained testing, start the production preview and run the following commands in a second terminal. The scripts use a fresh headless browser and write JSON results and unedited captures under `test-results/b1-a/<browser>/`.

```powershell
node --test tests/motion.test.ts
node tests/character.mjs
node tests/soak.mjs
node tests/restarts.mjs
node tests/screenshots.mjs
node tests/record.mjs
```

The soak traverses the village for 310 seconds on Low and 30 seconds each on Medium and High. The restart check compares listeners and renderer resources and samples heap after garbage collection. These production checks observe the scene through Three.js DevTools events. They do not enable diagnostics in the shipped application.

If Edge exits before opening the page with Playwright's default connection, the gameplay and production checks support a temporary local profile and an ephemeral loopback debugging port. Set these variables in the test terminal, adjusting the path for your installation.

```powershell
$env:BROWSER = "msedge"
$env:EDGE_PATH = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```

Close that terminal or remove the two variables to return to Chrome.

- [Controls](docs/CONTROLS.md)
- [Architecture and asset provenance](docs/ARCHITECTURE.md)
- [B0 validation and limitations](docs/MILESTONE_B0.md)
- [B1-A character, evidence and acceptance](docs/MILESTONE_B1_A.md)
- [Character asset provenance](docs/ASSET_LICENSES.md)
- [Sword combat, first enemy and B1-B evidence](docs/MILESTONE_B1_B.md)
- [Combat rules and wolf behaviour](docs/COMBAT_SYSTEM.md)
- [Browser roadmap through B7](docs/WEB_ROADMAP.md)

### B1-B validation

Use the production preview for the encounter, soak and restart scripts. Set the output milestone so B1-A evidence stays in its own folder. These commands use the standard ports documented above.

```powershell
$env:MILESTONE = "b1-b"
$env:URL = "http://127.0.0.1:4173"
node tests/encounter.mjs
node tests/character.mjs
node tests/restarts.mjs
node tests/soak.mjs
node tests/combat-soak.mjs
```

For an isolated Low route, set `$env:LOW_ONLY = "1"` before running the exploration soak. Run `node tests/browser.mjs` and `node tests/combat-cleanup.mjs` against the development server by switching `URL` to port 5173. Use the Edge settings above to run the browser regressions there.

If headless Edge cannot hold an automation session, run `node tests/edge-restart-desktop.mjs` after the production build. Open the [local restart harness](http://127.0.0.1:4177/) in desktop Edge and select **Click here to start 35 Edge restart cycles**. Keep the tab visible. The harness records the checkpoints under `test-results/b1-b/msedge/`.

[Phase 2.4 combat and survival acceptance, including the optional local Pack Boar setup](docs/PHASE_2_4.md)
