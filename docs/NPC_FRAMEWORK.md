# Alderfall village interactions

Phase 2.1 uses three development placeholders. The player and villagers have independent skeletons and animation mixers. The villagers share the loaded Rookie geometry and textures, hide equipment and tint their outfits. The same adapter also supports the Stage 1 fallback.

## Phase 2.1 acceptance

The owner accepted Phase 2.1 on 14 December 2026, scoring all seven review categories 8/10. The sole concern was that the villagers resemble recoloured versions of the player. Phase 2.2 should give each profession a distinct character model.

The existing validation run passed 39 tests and 35 world checks. TypeScript and the production build passed. Lint completed with warnings. Chrome verified dialogue, movement, combat, map, retry and the Stage 1 fallback. The full browser run passed the corrected valley boundary check, then compared a cold geometry count of 73 with 130 after streaming. A focused follow-up verified 68 geometries across consecutive restarts with the same warmed terrain. The short Low preset spawn comparison on Iris Xe averaged 60.1 FPS with a 16.8 ms p95 frame interval in both builds. Draw calls rose from 57 to 63.

## Playtest

Face a nearby resident and press **T** when the prompt appears. Select a reply with a number, click, or use the arrow keys and Enter. Escape closes the conversation. Click the world to recapture mouse look. The game keeps running during dialogue. Opening a conversation consumes pending controls, clears the attack buffer and releases the cursor. Combat, leaving range, loss of a clear path, pause, unavailability and restart close the conversation.

- Elin stands just left of spawn. Ask about the court, then choose “I have another question.” The new question about the arches depends on the earlier reply. A fresh conversation starts with fresh history.
- Orin walks the east side of the lane between z = 22 and z = 14. He stops for conversation and resumes his route after you leave.
- Maud stands west of the lane at z = 12.9. Ask about her carving.

## Runtime

[Scene](../src/core/Scene.tsx) advances [routines](../src/npc/routine.ts) on the existing fixed tick. [Interaction](../src/npc/interaction.ts) filters by availability, radius, facing and the encounter's indexed collision queries. It ranks eligible speakers by distance plus a turn penalty and holds one active conversation. [Dialogue](../src/npc/dialogue.ts) owns node history, reply conditions and typed hooks. A response from an old page cannot advance the current page.

[Session](../src/npc/session.ts) connects these modules to the game store. The replaceable [dialogue panel](../src/ui/Dialogue.tsx) receives the speaker, page and callbacks. [Presentation](../src/npc/view.js) samples ground support under the feet, projects labels and switches from Medium to Low at 5 m. Animation updates drop from every frame to approximately 24 and 10 Hz at 7 and 18 m. Rendering stops at 40 m and routines sleep beyond 42 m.

## Adding a resident in Phase 2.2

1. Copy a definition in [village.ts](../src/npc/village.ts). Give it a unique stable ID, name, role, profession, model reference, tint, clip names, radius and dialogue key. Set spawn X/Z in metres and yaw in radians. Zero faces north along −Z.
2. Choose `idle` or `patrol`. For patrol, supply ordered waypoints. The last loops to the first. Check the spawn and each straight segment against village collision proxies. An obstructed route fails validation. Villagers yield to the player and wait for blocked paths. They can stall in tight spaces.
3. Add a graph under the dialogue key with a `start` node. Each node contains a line and replies. Provide at least one unconditional reply per node. Use `next: null` to finish. A conditional example from Elin is shown below.

```ts
{
  text: "Who carved the arches?",
  next: "carver",
  when: { type: "heard", node: "court" }
}
```

4. For a future flag check, supply a `flag` predicate through the fourth argument of `interactions`. The optional `dispatch` callback receives the speaker ID and a typed mission or trade reference. The demo supplies neither callback.
5. Register a new appearance in the model factory in `view.js`. Check the [rig standard](HUMANOID_RIG_STANDARD_V1.md), clip names, independent skeleton, material ownership, foot height and LOD meshes. Verify the approach from both sides, interruption, restart and fallback. The focused checks are in [npc.test.ts](../tests/npc.test.ts).
