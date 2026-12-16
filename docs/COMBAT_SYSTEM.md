# Sword combat and the Forest Wolf

The [Phase 2.4 acceptance report](PHASE_2_4.md) covers the current Pack Boar, swept blade contact, target lock and survival additions. The B1-B combat notes below are historical.

## Encounter

From the southern rise, travel diagonally forward and right to the eastern trail. The wolf waits near (12, 15.23) in world X/Z. Turn the camera toward it before striking or blocking. Its lowered shoulders and open jaw signal a committed bite. Q can interrupt that anticipation. A late roll can evade the bite, and the recovery leaves time to counter. The pause menu restarts the encounter. Defeat also offers a retry at the original spawn.

## Fixed-step combat

Input emits draw, strike, gap, interrupt and dodge edges plus held guard. The first click captures the pointer. Combat buttons in the settings dialog are ignored. Blur or tab hiding pauses the simulation, releases pointer capture and clears held and buffered input. Resume continues the current action at its original phase. Each reset clears actions, health changes, damage history, cooldowns, feedback and wolf state.

The encounter advances at 60 steps per simulated second. The attack table specifies wind-up, active time, recovery, horizontal reach, cone, cost and damage. At the start of a swing the simulation records the view heading, spends stamina and clears that swing's victim set. A hit requires an active step, a live target in the cone, compatible elevation, clear space between both positions and a fresh target for this swing. A jump above reach or a solid obstacle can cause a miss. The wolf and Swordsman resolve in fixed order. A lethal or interrupting player strike can prevent a bite on that step.

| Action | Wind-up / active / recovery (steps) | Damage | Stamina | Reach | Cooldown |
|---|---:|---:|---:|---:|---:|
| First slash | 10 / 8 / 15 | 17 | 9 | 1.94 m | — |
| Reverse slash | 12 / 8 / 17 | 20 | 11 | 2.00 m | — |
| Finisher | 17 / 9 / 24 | 25 | 14 | 2.14 m | — |
| Gap slash (E) | 13 / 10 / 24 | 23 | 17 | 2.00 m after travel | 5 s |
| Interrupt (Q) | 5 / 8 / 19 | 14 | 12 | 2.20 m | 3.5 s |

One pending basic strike can be stored for 15 steps during recovery. Repeated clicks refresh that one request. When recovery ends, the next combo stage is available for 13 steps. Drawing and sheathing take 26 steps. Committed attacks lock movement and facing. The gap slash adds forward travel through the same Rapier controller that handles terrain and solid structures.

Player and wolf each start at 100 health. A bite deals 18 damage. Frontal guard covers 1.15 radians to either side of the player's heading, reduces a bite to 5 damage and costs 18 stamina. Exhausting stamina breaks guard for 48 steps. The B0 roll costs 24 stamina and retains its 30-step movement and 60-step cooldown. Roll ages 4 through 14 inclusive can evade a bite. A committed bite is consumed once on hit, block or evasion.

## Forest Wolf decisions

| State | Behaviour and exit |
|---|---|
| Idle | Detect a living player within 6.3 m through clear space. |
| Investigate | Face the player for 22 steps before pursuit. |
| Pursue | Approach at 3.8 m/s. Within 2.2 m and clear sight, lock the lunge heading. |
| Anticipation | Lower the body for 45 steps. A successful interrupt immediately starts recovery. |
| Lunge | Advance along the locked heading for up to 18 steps. Check a forward bite cone out to 1.38 m. |
| Recovery | Wait 55 steps before pursuing again. |
| Return | Disengage when the player dies or leaves the 12 m home territory. Walk home and restore health on arrival. |
| Defeat | Retain the fallen model until scene restart. |

Movement samples the same authored terrain height function and solid footprints. Footprints are expanded by the wolf radius. Direct travel checks short segments. When blocked, the wolf searches a cached one-metre, four-neighbour grid and chooses a visible waypoint. The lunge uses its own committed direction and checks every movement step. This navigation is intended for the outdoor, single-level valley.

## Rendering and extension points

`src/combat/rules.ts` owns reusable timing, direction and tuning. `encounter.ts` resolves the local Swordsman kit against `wolf.ts`, with terrain queries in `navigation.ts`. The character and wolf poses read simulation results. Neither animation events nor the HUD can award damage. A future role can supply attack definitions and its own action selection to the shared phase and geometry rules.

The Swordsman transfers the one weighted sword bone between scabbard and right grip. A reusable two-triangle strip follows the moving blade during active steps. The wolf uses one vertex-coloured skinned mesh with a jointed head, jaw, tail and four articulated legs. Restart reuses geometry, materials and skeletons. Session teardown disposes owned resources. The B0 fallback still receives combat inputs and displays the shared HUD. Its rigid warrior retains B0 locomotion and equipment visuals.
