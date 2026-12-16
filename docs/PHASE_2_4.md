# Phase 2.4 and 2.4.1 acceptance

The owner personally accepted Phase 2.4 at 8/10 across thirteen gameplay categories, including combat, AI, animations, damage feedback and target lock. Phase 2.4.1 received 8/10 across twelve categories. The owner accepted potions, campfire rest, parrying, blocking, controls and performance, and said “The performance is smooth and I am content.” Pack Boar Experiments 017 v001 and v002 are both personally accepted. The local game uses v002. The Phase 2.3 integration baseline is `2330a1ee7b059d29b54b95154dcc1a713be60cb1`.

## Play locally

1. In Milestone_WEB, run `npm ci` with Node.js 24.
2. Run `npm run dev -- --host 127.0.0.1 --port 5244` and open [Alderfall Valley](http://127.0.0.1:5244/).
3. For a production check, run `npm run build`, then `npm run preview -- --host 127.0.0.1`. Production includes wolves, survival and the existing world.

The local development server optionally reads `../../Milestone_WEB_AssetLab/exports/017-brute-v002/brute_v002.glb` relative to the repository root. Keep the export outside the checkout with the accepted AssetLab files. The development route only serves loopback requests with a loopback Host. Missing assets and `MILESTONE_PACK_BOAR=off` disable both encounters and the five related dialogue options. Production builds omit the local fetch path and the asset. See [asset provenance](ASSET_LICENSES.md).

When the private asset loads, visit the southern woodland at X 29, Z 73 or the northern woodland at X 126, Z −57. The [south](http://127.0.0.1:5244/?encounter=1) and [north](http://127.0.0.1:5244/?encounter=2) development links start just outside detection range. The [camp link](http://127.0.0.1:5244/?camp) starts at Hunter’s camp with 45 HP and 32 stamina for survival checks.

## Accepted balance

| Pack Boar attack | Damage | Wind-up / active / recovery | Parry |
|---|---:|---|---|
| Tusk Swipe | 12 HP | 450 / 133 / 650 ms | Yes |
| Raging Charge | 24 HP | 900 / up to 750 / 1,500 ms | No |
| Heavy Stomp | 20 HP | 1,100 / 100 / 1,300 ms | No |
| Tusk Uppercut | 16 HP | 650 / 150 / 900 ms | Yes |

Each boar has 150 HP. Lock and movement use the existing camera and fixed-step simulation. Swept blade contact determines actual hits and displayed damage. Bram, Alden, Jory, Hal and Ivo retain their original topics and offer provisional boar reports when the encounters are active.

A parry opens for 12 ticks (0.2 s). The separate cooldown runs for 48 ticks (0.8 s) from the attempt. A displayed **0.5 s** is time remaining before another parry. It can still show after a successful parry, while holding block or after the active window expires. A successful parry negates one eligible hit and staggers the enemy for 0.8 s. The [controls](CONTROLS.md) document browser shortcuts, potion interruption and safe rest.

## Review evidence and limitations

Previous evidence remains local under `test-results/phase24/` and `test-results/phase241/`. Recorded Low-preset Iris Xe samples at 1280 × 720 averaged about 60 FPS with 16.8 ms p95 frame intervals. The samples were short and refresh-limited.

Foliage, tents and overlapping silhouettes can obscure the close camera. Body volumes approximate the animated surface, and the uppercut shares the Lunge clip with charge. Strafing adapts the existing gait using directional foot targets. The drinking gesture reaches a closed visor, and minor cape, equipment and stool overlap can occur while seated.

Chrome and Edge reserve Ctrl+W for closing a tab. The game calls `preventDefault()` on gameplay key events it receives, but browser chrome can handle that shortcut before the page. Start moving with W, then hold Left Ctrl, and release Ctrl before pressing W again. A future opt-in sprint rebind such as Caps Lock would avoid the chord while keeping Left Ctrl and Left Shift as defaults. [Chrome shortcuts](https://support.google.com/chrome/answer/157179?hl=en) · [Edge shortcuts](https://support.microsoft.com/en-us/edge/keyboard-shortcuts-in-microsoft-edge)
