# Browser architecture

## Frame and simulation

React mounts a React Three Fiber canvas after Rapier's bundled WebAssembly initializes. One session owns the static scene, simulation, input subscriptions and camera. Zustand holds settings, reset revision and small HUD values. Position, velocities and animation state remain outside React. HUD components subscribe to the values they display.

1. Input samples held directions and sprint, plus jump and dodge edges consumed once. Mouse look updates orientation independently.
2. The frame loop accumulates elapsed time, clamped to 120 ms per frame to bound catch-up. Pause freezes the accumulator. Each tick advances by 1/60 s.
3. The controller normalizes movement through its direction angle. It applies exponential acceleration, gravity, stamina and dodge rules. Rapier sweeps a kinematic capsule against fixed colliders, slides and snaps to walkable ground. Idle grounded bodies stay put. A fall below the map restores spawn.
4. The model interpolates the previous and current position. Its pose uses actual travel speed, grounded state and roll time. The camera shares that interpolated position, damps vertical movement and sweeps a sphere along the offset arm. Obstructions shorten the arm immediately. Clearance restores it gradually.
5. Restart clears input, resets the body, motion timers, pose and view, and settles the capsule. Static geometry and physics resources stay allocated. Unmount removes listeners, releases pointer capture, frees Rapier and disposes the owned scene resources.

The B1-A player group owns a replaceable visual model with pose, reset and close operations. It mounts the original B0 warrior immediately, then imports the Swordsman asynchronously. The rig and shared geometry survive scene restart. The model releases its geometry, materials, maps and skeleton on close. See [B1-A](MILESTONE_B1_A.md) for motion and rendering details. B1-B samples combat edges at the same fixed timestep. The encounter module owns player actions and damage and advances the wolf state machine. The scene publishes HUD changes and passes state to both skeletons. A later authoritative session will need validation and reconciliation. See [Combat system](COMBAT_SYSTEM.md).

## Scene and graphics

Coordinates use metres, Y up and north toward negative Z. The height grid supplies identical triangles to rendering and physics. Village and nature builders emit solids alongside the art. Tree trunks and rocks use cylinders. Buildings, fences, posts and perimeter walls use boxes. World generation uses fixed seeds.

The terrain uses one generated mipmapped colour texture. Instanced primitives share geometry and materials. Dense foliage uses spatial batches for frustum culling. Static sun shadows refresh on preset changes. The moving character receives light and casts a simple ground decal. Hemisphere fill, distance fog, a gradient sky and the Fiber canvas defaults for sRGB output and ACES tone mapping complete the scene.

| Preset | Pixel ratio cap | Far plane | Shadow map | Ground cover layers |
|---|---:|---:|---:|---:|
| Low | 0.72 | 125 m | 1024² | 1 |
| Medium | 1 | 160 m | 2048² | 2 |
| High | 1.5 | 200 m | 4096² | 3 |

The device pixel ratio is an additional ceiling. Low increases distance fog. All presets retain identical obstacles. Foliage batches are generated once and hidden by tier. The FPS readout counts rendered frames over short intervals. Development builds also expose draw calls, geometry and texture counts from Three.js and a read-only canvas snapshot for browser tests. Counts do not measure memory in bytes.

## Provenance and reference APIs

All geometry, terrain colour data, animation and HUD artwork are authored procedurally in this repository. Fonts use system fallbacks. No external model, texture, sound or Unreal content is loaded. Dependencies retain their upstream licences and are pinned in the npm lockfile.

- [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/)
- [Rapier scene queries](https://rapier.rs/docs/user_guides/javascript/scene_queries/)
- [React Three Fiber hooks](https://r3f.docs.pmnd.rs/api/hooks)
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)
