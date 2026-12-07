# Browser development roadmap

The browser adaptation follows this sequence. The original design remains the reference for the world and mechanics. Dates and balance remain open.

| Milestone | Scope | Validation focus |
|---|---|---|
| B0 · Completed | Browser foundation | [Validated movement, camera, settings and performance](MILESTONE_B0.md) |
| B1-A · Accepted | Character realism and skeletal animation | [Visual review, motion, fallback and performance](MILESTONE_B1_A.md) |
| B1-B | Sword combat and first enemy | [Sword timing, defence, wolf behaviour and performance](MILESTONE_B1_B.md) |
| B1-C | Architecture and terrain realism | Believable scale, navigable routes and accurate collisions |
| B1-D | Lighting, vegetation and atmosphere | Readability across presets and performance on Iris Xe |
| B2 | Advanced combat and AI | Role kits, counters, threat, navigation and leash rules |
| B3 | Missions and boss battles | Preparation, Guardian hunt, failure, rewards and return |
| B4 | Progression and Supabase | Rank, equipment, durable transactions and safe retries |
| B5 | Multiplayer and Colyseus | Private sessions, authoritative simulation, reconciliation and reconnect |
| B6 | Civilizations and biome expansion | Cultural review, regional travel and streaming costs |
| B7 | Advanced graphical refinement | Representative full-hunt performance and accessibility |

## Multiplayer boundary

Keep input intent, simulation and visual pose separate. A future server should validate movement, resources, hits and role locks. Remote clients can interpolate transforms and derive poses from replicated motion and action timing. Skeleton transforms and animation events must never authorize damage or rewards. B4 persistence should support atomic grants keyed by attempt and character. B5 should test reconnection, role retention and duplicate delivery under latency. B1-A runs entirely locally.
