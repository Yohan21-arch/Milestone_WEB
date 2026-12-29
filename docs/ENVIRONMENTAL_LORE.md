# Environmental lore · Phase 2.3

From the village spawn, take a step to the left toward the green plaque near Elin. Face the monument until **T · Examine** appears. **T** opens the selected target. Scroll with the wheel, arrow keys or Page Down. **Esc** or **Close** returns to play. Click the world to recapture mouse look.

## Provisional inscriptions

All eight entries await owner approval. Edit [the texts](../src/lore/inscriptions.ts) without changing their keys. World coordinates use metres with north along negative Z.

| Area | Object | X, Z | Title |
|---|---|---|---|
| Alderfall, west of spawn | Founders’ Monument | −3.1, 23 | The First Hearth |
| Old Court, beside the southern arch | Carved Tablet | 3.15, −18.85 | The Masons’ Measure |
| Hunter’s camp, near the woodpile | Hunter’s Journal | −58.45, 151.5 | Beyond the Snare Line |
| Crowbridge, eastern approach | Ferryman’s Stone | −100.5, 66.85 | The Ferryman’s Due |
| Reedbank, northeast of the market | Mill Notice | −158.6, 59.5 | The High Water Mark |
| Hartwood, southeast trail bend | Wayside Stone | −50.3, −66 | Bells in the Hartwood |
| Northwatch, southeast of the tower | Watchkeeper’s Tablet | 61.5, −156.05 | The Last Watch |
| Long Barrow, west of the ruined pillars | Briar Monument | −196.2, −170.6 | The Thornback Guardian |

## Extension points

1. Add a title and text to the inscription catalogue. Separate paragraphs with a blank line. Add a unique site in [sites.ts](../src/lore/sites.ts) with the lore key, name, shape, position, yaw in radians and radius. Local +Z is the front. Verify a clear approach and clearance from NPC paths and roads.
2. Optional `when` accepts a discovered lore ID or an externally supplied flag. An unset flag stays locked. Optional `onDiscover` supplies a typed signal only. No mission or reward logic runs.
3. [Interaction selection](../src/npc/interaction.ts) ranks residents and objects together. The first candidate wins exact ties. A circular solid blocks traversal. Sight checks stop before the target’s own inflated footprint. Both prompt and keypress use the same selector. The existing safe-state gate cancels reading on danger, damage, defeat, pause or loss of reach. The world keeps running.
4. [sessionLore](../src/lore/discovery.ts) exposes `has(id)`, `list()` and `subscribe(listener)` returning an unsubscribe function. Opening the first copy records its lore ID and emits one event. Retries retain the set. Reloading the page clears it. There is no storage or codex.
5. [Reader](../src/ui/Reader.tsx) consumes the single interaction state. Replace this component to restyle the panel. [Procedural models](../src/lore/models.js) share a generated 512 × 512 atlas, a material and the existing prop instancing, culling and disposal paths. Books and scrolls currently share the journal desk. These small objects use one mesh tier per design.

The original Alderfall Valley HTML prototype informed proximity interaction. Geometry, swatches, decorative marks and parchment graphics are original. No source art or new dependencies are required.

## Review

The focused tests in [lore.test.ts](../tests/lore.test.ts) cover shared selection, conditions, deduplication, cancellation and all eight approaches. The full run passed 44 tests and 35 world checks. TypeScript and production build passed. Lint reported three warnings. Chrome on Iris Xe averaged 59.0 FPS with a 16.9 ms p95 interval in the short Low sprint. This sample does not predict sustained performance throughout the valley.

Chrome opened the correct title at each site using test-only player positioning. The smoke check covered NPC exclusivity, map input, pointer release, combat input suppression, Escape, distance cancellation, scrolling at 390 × 330, scene restart and an attack after restart. The placement helper and captures are outside the shipped build.

## Personal acceptance · 16 December 2026

The owner accepted Phase 2.3 with 8/10 in each of nine playtest categories. The current stones and lore are satisfactory for this phase. Review stone placement and quantity in future development. All eight objects and their provisional texts remain unchanged. The original review screenshots and check logs remain local under test-results/phase23/.
