# Fantasy Open-World RPG — Game Design

Version: 0.1 · Date: 13 November 2026 · Status: proposed design baseline

This document combines the creator's brief and the referenced “Game Idea Review” conversation. It defines the full vision and a deliberately small first playable prototype. It is a planning artifact; no game implementation has begun.

## 1. Decision status and product intent

**Confirmed direction:** high-quality 3D fantasy visuals; multiplayer exploration with solo play; medieval, Arabian-inspired, ancient Indian-inspired, Japanese-inspired, and African-inspired regions; guilds and teams; five learnable combat roles with one active role per ranked team mission; player and mission ranks; monster AI and cooperative hunts; gold/silver, materials, magic stones, crafting and trading; duels, friends, NPC interactions, daily rewards, and world events.

**Proposed defaults:** Windows PC first, third-person action combat, one to four players in the prototype, authored terrain, online server authority, and a 20–30 minute mission loop. Engine choice, hardware requirements, dates, population limits, balance values, and commercial model remain unapproved proposals.

**Interpretation of the earlier chat:** “like Minecraft” establishes open-world freedom, but does not confirm voxel graphics, infinite terrain, mining every surface, or player construction. Those features would materially change the project and are outside this baseline. Earlier assistant suggestions are not automatically requirements.

**Pitch:** Explore culturally distinct fantasy regions, master combat disciplines, prepare with friends, and defeat readable but reactive monsters to earn equipment and adventurer status.

### Design pillars

1. **Cooperation with room for solo mastery.** Roles create opportunities for teamwork without making a particular composition compulsory.
2. **A world worth exploring.** Routes, landmarks, resources, and local stories matter between battles.
3. **Readable, responsive combat.** Players can identify threats and learn counters; difficulty comes from decisions rather than hidden rules.
4. **Progression through accomplishment.** Equipment, skills, and rank reward exploration and successful challenges.
5. **Visual ambition within measurable limits.** One polished location establishes quality before expanding world size.

## 2. Core gameplay loops

### Moment to moment

Observe terrain and enemy cues → position → attack, defend, heal, or interrupt → manage stamina/resources → exploit an opening → recover or retreat.

### A normal session

Arrive at a settlement → collect a mission → choose a role and equipment → assemble a party or depart solo → explore and encounter enemies → defeat the objective → receive rewards → return to upgrade equipment and plan the next expedition.

### Long-term progression

Learn disciplines → demonstrate mastery → increase adventurer rank → unlock missions and regions → contribute to a guild → pursue rare materials, builds, and achievements.

### Prototype session example

| Segment | Target duration | Player activity |
|---|---:|---|
| Preparation | 3–5 minutes | Speak to the warden, accept a hunt, choose a role, ready the party |
| Exploration | 5–8 minutes | Follow tracks through two possible forest routes, gather one resource |
| Encounters | 4–6 minutes | Fight wolves and a forest brute, practise dodges and interruption |
| Boss | 5–8 minutes | Defeat the Thornback Guardian through two readable phases |
| Reward | 2–3 minutes | Claim personal rewards, return to the smith, craft one upgrade |

These are pacing hypotheses, not limits. Exploration can extend the session. Test whether players want a second hunt before adding more content.

## 3. Scope by development stage

| System | First playable prototype | Later direction |
|---|---|---|
| World | One compact medieval valley, village, forest, ruin arena | Connected regions with five cultural inspirations |
| Population | One to four players per private session | Larger regional populations after load tests; no MMO concurrency promise |
| Roles | All five, each with a basic action and two abilities | Deeper trees, specialties, equipment interactions |
| Progression | Levels 1–5; Rookie and Elite test ranks | Broader progression and promotion challenges |
| Missions | Tutorial plus one repeatable hunt | Multiple mission types, ranks, daily selection |
| Monsters | Two ordinary archetypes and one boss | Regional ecologies, encounter variants, world bosses |
| Economy | Silver, gold display, two materials, one magic stone, one recipe | Trading, richer crafting, market and sinks |
| Social | Party roster, ready checks, pings | Friends, guilds, meetings, moderation |
| Persistence | Local server-owned profiles for private testing | Account-bound durable storage and recovery |
| PvP | Excluded | Consensual unranked duels, then separately evaluated modes |
| Events | Excluded | Scheduled or triggered regional events |
| Visuals | Greybox first, then one polished route and arena | Consistent production quality across regions |

**Explicit exclusions from the prototype:** infinite generation, destructible terrain, building, mounts, housing, auction houses, guild wars, territorial politics, voice chat, public matchmaking, commercial payments, generative NPC dialogue, seamless cross-server travel, and large raids. A feature can return only with a clear milestone and capacity to build it.

## 4. World and cultural direction

Use fictional societies with specific research references. Architecture, clothing, ecology, music, occupations, and daily life should fit together. Avoid treating a continent or historical region as one uniform culture. Budget cultural review before final art and narrative production; do not casually reuse sacred imagery as generic enemies or loot.

| Regional inspiration | Environment and settlement possibilities | Gameplay identity proposed for later |
|---|---|---|
| Medieval | Temperate forests, villages, keeps, mountain ruins | Introductory hunts, guild activity, defensive encounters |
| Arabian-inspired | Oases, desert trade towns, sandstone ruins | Caravan routes, sand hazards, visibility and cover |
| Ancient Indian-inspired | River settlements, forest ruins, mountain cities | Vertical exploration, river crossings, magical guardians |
| Japanese-inspired | Mountain villages, bamboo forests, volcanic coast | Tight routes, precision encounters, terrain hazards |
| African-inspired | Select specific regional references for savanna, highland, forest, or desert societies | Tracking, migration events, resource expeditions |

These are starting prompts, not fixed cultural assignments. Every region needs civilian life and several types of encounter, rather than a single stereotyped theme.

### Prototype location: Alderfall Valley (working name)

An authored map approximately 400 × 400 metres, adjusted to walking time rather than filled to a size quota. Include a safe village, training yard, two looping forest paths, a resource clearing, and a ruined boss enclosure. Use mountains, fallen trees, and visible paths to explain boundaries. Place a lookout that reveals the destination early.

The village has three functional NPCs: a warden for missions, a smith for upgrades, and a farmer for the introduction. A static lighting/time setup is sufficient initially. Ambient schedules, weather simulation, and regional travel come later.

## 5. Player movement and combat

### Movement and camera

Propose third-person over-the-shoulder movement, free camera, optional soft targeting, walk/run, sprint, jump, and dodge. Keyboard/mouse is the first supported input; maintain input actions so controller support can be added. Do not build climbing or swimming in the prototype.

### Shared rules

- Health governs survival; stamina limits sprinting, dodging, and defensive actions. Role abilities use cooldowns and, where appropriate, a role resource.
- Basic attacks remain usable without mana. Animation commitments and cancellation windows must be explicit and consistent.
- Enemy attack cues combine animation, shape, and sound. Colour alone must never convey the counter.
- The server validates damage, cooldowns, resources, range, line of sight, and role permissions. Local animation can respond immediately without granting local authority over results.
- Friendly fire is off for PvE. Players do not block one another in narrow village paths.
- A dodge has a short proposed invulnerability window, tuned in latency tests. Blocking reduces frontal damage at a stamina cost; it is not permanent immunity.
- Start with damage, healing, blocking, and one interrupt effect. Add layered status effects only after these are readable.

### Prototype role kits

All names and values are tuning proposals. Each role has one basic action and two abilities; dodge and interaction are shared.

| Role | Basic action | Ability A | Ability B | Team contribution and solo viability |
|---|---|---|---|---|
| Mage | Arcane bolt | Fire burst with ground telegraph | Short protective barrier | Ranged burst; barrier creates breathing room alone |
| Swordsman | Sword combo | Gap-closing slash | Interrupting strike | Consistent melee damage and interruption |
| Tank | Shield-and-sword strike | Guard stance | Challenge shout | Absorbs pressure; challenge influences valid threat targets, not every boss attack |
| Arrowmaster | Aimed arrow | Piercing shot | Slowing trap | Ranged precision and space control; starter ammunition unlimited |
| Healer | Radiant bolt | Targeted restoration, including self | Small healing field | Sustained recovery with sufficient damage for solo content |

Healing threat, damage contribution, cooldowns, and enemy pressure need measured tuning. A Tank does not guarantee aggro and a Healer does not erase avoidable damage. No hunt requires all five roles: a four-person party necessarily leaves at least one out.

### Learning multiple roles and mission lock

Characters may learn every role. During early prototype tests all roles are unlocked so testers can compare them; progression unlocks can be tested later.

1. In the village, a player selects a learned role and equips its valid loadout.
2. A ranked team mission publishes its roster, rank, and intended roles.
3. Every participant readies; a role/loadout change cancels that player's ready state.
4. Server validation locks each player's role and ability loadout when the mission starts.
5. Death, disconnect, reconnect, and party leadership changes preserve that lock.
6. Completion or abandonment ends the lock. Free exploration permits switching only outside combat in a safe location.

Equipment changes during a ranked mission are also locked in the prototype to prevent replacing the role indirectly. Consumables cannot grant another role's signature abilities. Role experience goes to the selected role. Duplicate roles are allowed.

### Death and failure

For cooperative play, use a proposed 20-second downed window and a three-second ally revive channel that damage interrupts. A downed player cannot attack. If all remaining participants are downed or dead, the attempt fails and resets to the village. Solo death fails the attempt directly in the prototype.

No permanent item loss. Failed hunts grant no boss reward, but do not remove already committed earlier rewards. Consumable use remains spent. Restarting creates a new attempt identifier. Later repair penalties require an economy review.

## 6. Monster AI and boss encounters

“AI-driven” initially means authored game AI with perception, threat evaluation, navigation, and explicit attack states. Generative model inference is not needed in the combat loop.

### Ordinary enemies

- **Wolf:** patrol, investigate, pursue, telegraph lunge, recover, retreat when isolated. A limited number can attack at once.
- **Forest brute:** slow approach, frontal strike, occasional charge, long punishable recovery.
- Shared states: idle → alerted → pursuing → attacking → recovering; add dead, returning, and disabled states.
- Enemies leash to a documented territory, reset health when returning after abandonment, and cannot be farmed safely across the village boundary.
- Validate navigation before committing an attack. Stuck recovery must never teleport a monster onto a player.

### Boss: Thornback Guardian

**Fantasy:** a large forest guardian whose bark armour opens after committed attacks.

| Attack | Cue | Counter | Purpose |
|---|---|---|---|
| Frontal sweep | Raised arm and broad ground arc | Move behind or block | Teaches orientation |
| Root eruption | Marked circles with rising sound | Leave marked positions | Encourages movement |
| Charge | Facing lock and wind-up | Sidestep; attack during recovery | Creates a shared damage window |

At 50% health, phase two adds a second root wave and shorter downtime, while keeping cues readable. Target a 5–8 minute first successful group fight and shorter skilled repeats. Balance health and attack frequency separately rather than multiplying damage with player count.

**Limited adaptive behaviour:** after repeated long-range pressure, the boss may choose a charge if its cooldown and navigation allow. Healing can increase threat, but retargeting requires a minimum dwell time and visible warning. Avoid omniscient reactions to inputs, unavoidable attacks, or learning systems that become stronger indefinitely.

### Party scaling and exploitation rules

Determine difficulty from the eligible roster at mission start and freeze it for the attempt. A late joiner can wait in the village but cannot enter an active ranked encounter. A reconnecting roster member resumes the same role and participation record. Disconnecting must not lower boss health or increase rewards. Keep the reconnect grace at a proposed two minutes; after it expires, the encounter remains at its starting difficulty until reset.

Solo variants reduce pressure and health and omit any mechanic needing simultaneous players. Each role must complete the hunt solo in testing. No AI companions are required initially.

## 7. Missions, ranks, and progression

### Mission model

A mission definition contains an identifier, version, narrative, minimum rank, supported party sizes, objective graph, encounter references, reward table, and eligibility rules. Each attempt has a separate server-owned state and unique ID.

Lifecycle: available → accepted → preparing → active → succeeded or failed/abandoned → reward committed or closed. Completion is distinct from reward delivery so delivery can retry safely.

The prototype has an introductory interaction/training mission and a repeatable Guardian hunt. Later objective families include escort, defence, exploration, gathering, rescue, and multi-stage hunts. All need explicit failure, restart, and disconnect behaviour.

### Progression dimensions

| Track | Purpose | Prototype treatment |
|---|---|---|
| Character level | Modest overall progression | Levels 1–5; avoid large power gaps |
| Role mastery | Skill familiarity and later specialization | Per-role experience, small milestone feedback |
| Adventurer rank | Access based on demonstrated capability | Rookie → Elite via first successful hunt and tutorial |
| Equipment | Build choices and earned improvements | One visible upgrade with a modest stat benefit |
| Mission rank | Expected challenge and eligibility | Rookie training and Elite-labelled hunt; onboarding exception allows first promotion hunt |

Long-term proposed adventurer names: Rookie, Adventurer, Elite, Veteran, Master, Grandmaster. Final names and thresholds are open. Character level alone does not grant promotion. Ranked missions here mean rank-gated PvE, not competitive matchmaking or a leaderboard.

### Daily mission rewards

The original idea limited missions to four or five per day. This document proposes **five bonus-eligible completions per server UTC day, with unlimited standard-reward missions afterward**. This change remains a design decision to confirm.

Show the remaining bonus count and local reset time. Claiming a bonus must be atomic with the mission reward and keyed by character, UTC date, and attempt ID. Client clocks cannot reset it. Use only a small bonus while testing; do not make missed days permanently disadvantageous. The prototype may expose a developer-only day override for tests, never a public client command.

## 8. Economy, loot, crafting, and trading

### Currency and items

Propose 100 silver = 1 gold. Store currency as an integer number of silver units; gold is a display denomination, avoiding floating-point balances. Copper is not included.

Prototype items: iron ore, guardian bark, one bound magic stone, and one weapon upgrade recipe. A provisional hunt reward is 50 silver, two bark, and one magic stone on the first clear; the upgrade costs 30 silver, two bark, and one stone. These illustrative amounts prove the loop, not a launch economy. Repeats must remain useful through silver and materials without requiring endless upgrades.

Items specify definition ID, instance ID where unique, stack limit, rarity, binding, allowed equipment role, and data version. Validate inventory capacity before reward presentation. For the prototype, reserved reward capacity prevents losing earned mission items when normal slots are full.

### Loot eligibility

Use personal rewards for eligible mission roster members, avoiding contested last hits. Participation includes dealing damage, receiving pressure, healing, and meaningful objective involvement. Do not score support roles only by damage. Initial private tests can use presence at encounter start plus a minimal participation flag; public play needs stronger anti-idle rules.

Rewards use a unique grant key per attempt and player. Repeated requests, reconnects, and crashes must not duplicate currency or items. The first-clear bonus also has its own persistent unique eligibility flag.

### Crafting

The smith lists known recipes and exact costs. The server validates ownership and ingredients, then consumes costs and creates the output in one transaction. A failed operation consumes nothing. Prototype crafting is deterministic; no random failure or premium acceleration.

### Later economy

Sources: missions, gathering, monster drops, and NPC sales. Sinks: crafting fees, repairs if adopted, consumables, cosmetic purchases, and market fees. Track currency creation/destruction and item concentration before balancing prices.

Player trading arrives after reliable persistence. Require both players to confirm the exact offer; any edit resets both confirmations. Lock offered assets, validate proximity/session rules, and commit both inventories atomically. Disconnect or timeout releases locks and cancels safely. Delay auction houses, cross-region markets, and guild banks until duplication and recovery tests pass. Real-money trading and monetization are undecided.

## 9. Social play, NPCs, duels, and events

### Parties and friends

Prototype parties support invites within a private test session, roster display, leader transfer, role display, ready check, and world pings. A departing leader transfers leadership; this does not change encounter authority. Friends later support request/accept/remove/block, presence privacy, and join permissions.

### Guilds and team meetings

Later guilds have membership, owner/officer/member permissions, invitations, a description, and a meeting place. Start with a shared map, pings, role assignments, and ready checks for meetings. Add persistent map annotations only after collaboration and moderation requirements are clear. Guild treasury and territorial control are separate expansions.

### NPC interactions

Use authored dialogue and menu choices for missions, services, and regional stories. Interaction checks include distance and availability. Background NPCs can be visual-only until simulation serves a gameplay purpose. The earlier chat mentioned enslaved NPCs; that theme is not required by the current brief and remains undecided. If retained, scope it as authored narrative rather than assuming a player ownership mechanic.

### PvP duels

Later duels require mutual acceptance, a designated boundary, countdown, and cancellation before combat. A duel ends on defeat, surrender, boundary timeout, or disconnect; defeat restores the player safely without inventory loss. Separate PvP tuning from PvE data. Ranked PvP, unrestricted killing, and guild wars are outside the initial roadmap commitment.

### World events

Introduce regional events only once ordinary sessions perform reliably. An event defines trigger, announcement, participant cap, phases, contribution rules, rewards, timeout, and recovery after a server restart. Begin with a small settlement defence using existing enemies, then evaluate larger bosses. Do not promise a 50-player encounter before profiling it.

### Public-play requirements

Before opening sessions publicly, add block/mute/report flows, invite throttling, text filtering where appropriate, moderator tools, and retention rules for reports. Voice chat is deferred. Minimize collected account data and keep private identifiers out of client-visible logs.

## 10. Technical architecture

### Provisional engine decision

**Candidate: Unreal Engine 5, with C++ for authoritative systems and Blueprints/data assets for content iteration.** This is a planning recommendation, not a selected version or a claim that the engine solves MMO scale. Epic documents its server-authoritative replication model and dedicated-server workflow [1][2]. World Partition is a later option for streaming larger maps [3]; streaming terrain does not distribute server simulation.

Before committing, run a time-boxed engine feasibility milestone: package a client, run a headless dedicated server, connect two remote clients, replicate movement and one attack, and profile a representative scene on available hardware. Pin a supported engine version only after this succeeds. If team skills or hardware make the candidate impractical, compare alternatives against the same scene and network test rather than migrating after content production.

Evaluate the engine's ability framework against a thin custom ability layer during this milestone; choose one approach before building five kits. Avoid creating a large general-purpose framework in advance.

### Logical structure

```mermaid
flowchart LR
    C[Client: input, camera, UI, animation] -->|Intent and requests| S[Authoritative session server]
    S -->|Relevant state and results| C
    S --> AI[Combat and monster AI]
    S --> M[Mission and reward rules]
    M --> P[Persistence interface]
    P --> D[Prototype local profile store]
    P -. Later .-> B[Account and persistence service]
    B -. Later .-> DB[Durable transactional database]
```

Start with a modular game server, not a fleet of microservices. Separate interfaces for identity, profile storage, sessions, missions, inventory, and social systems permit later deployment changes without pretending those future systems already exist.

### Authority boundaries

| Client responsibility | Server responsibility |
|---|---|
| Read input and render camera/UI | Validate player identity and permissions |
| Predict supported movement | Resolve movement limits and correction |
| Play speculative local feedback | Decide hits, health, cooldowns, AI, loot, and mission outcomes |
| Interpolate remote actors | Replicate relevant authoritative state |
| Request inventory or crafting actions | Validate and commit economic mutations |

Use engine movement prediction and reconciliation where supported. Remote actors interpolate updates; locally predicted effects reconcile to server results. Prefer state replication for durable facts and events for transient feedback. Late join and reconnect receive current state, not a replay of every old effect.

Propose a 30 Hz server simulation target, with per-actor update rates tuned by relevance. Render rate is independent. Budget bandwidth before increasing frequency; send only nearby relevant actor state and owner-only inventory data. Reliable messages are reserved for actions that need delivery, with rate limits to avoid queue growth. Do not broadcast an entire open world every frame.

Combat validation needs bounded tolerances for latency. Start with generous, telegraphed PvE attacks; evaluate timestamp validation and limited lag compensation before competitive duels. Never trust arbitrary client timestamps or client-reported hit damage.

### Session lifecycle

Create private session → authenticate test identity → load profile → join village → ready and lock mission → execute encounter → commit rewards → return or disconnect. The prototype uses a dedicated server process even when running locally; a listen server may help iteration but is not the acceptance environment.

Private test identities are explicitly non-production. Before public play, use real account authentication, expiring session tickets, encrypted account-service communication, and revocation. Clients never connect directly to the persistent database.

### Persistence and recovery

The initial store may be a server-local transactional store or an atomic snapshot plus journal, behind a storage interface. Select the concrete storage technology during the feasibility milestone. Permit one writer per profile. Multi-process shared persistence requires a transactional service before deployment expands.

Persist character progression, role mastery, inventory, currency, daily reward counters, first-clear flags, and committed reward IDs. Do not persist every monster position in the prototype. Save completed economic operations durably before acknowledging success. Periodic profile saves alone are insufficient for reward correctness.

If the session server crashes before a mission reward commits, the unfinished attempt is abandoned with no reward; if it crashes after commit, reconnect returns that same grant. For the prototype, encounter progress may be lost on crash and must be disclosed to testers. Guild and market data later require stronger recovery procedures.

| Record | Key fields and constraints |
|---|---|
| Character | Character ID, owner ID, version, level, rank |
| RoleProgress | Character ID + role ID, experience, unlocks |
| Inventory | Character ID, unique item ID or stack ID, count, binding |
| Wallet | Character ID, integer silver, nonnegative constraint |
| MissionAttempt | Attempt ID, mission version, roster, role locks, outcome |
| RewardGrant | Unique attempt ID + character ID; committed payload |
| DailyCounter | Character ID + UTC day, bonus count bounded by policy |
| Recipe/Item/Mission definitions | Stable IDs, versioned content references |

Version saves and content explicitly; reject unsupported versions cleanly. Keep test-data reset tools restricted to developers. Add backups and a restore rehearsal before any durable external playtest.

### AI execution and content pipeline

Run perception, navigation, threat, and attack decisions on the server. Clients render animation and effects. Reduce decision frequency for idle or distant AI; cap active attackers independently of population. Use configurable data assets for stats, abilities, attacks, rewards, and mission definitions, with validation for missing IDs and impossible costs.

Keep source and binary assets in version control with an appropriate large-file workflow. Record origin and licence for each imported asset. Require packaged-build checks, not only editor play, at each milestone. Freeze engine upgrades during a playtest cycle.

### Future world expansion

First enlarge one region and measure streaming, navigation, replication, and persistence. Then add distinct region servers with explicit travel/loading transitions if required. Region handoff must transfer profile ownership exactly once and prevent simultaneous active sessions. Seamless travel, global shards, and distributed combat are separate research projects, not inevitable consequences of using an open-world engine.

## 11. Visual, audio, UI, and accessibility direction

Aim for stylized realism: believable materials and lighting, clear silhouettes, restrained effects, and regional art direction. Greybox the loop before investing in final assets. Polish one route, three role effects, and the boss arena as a representative art/performance sample; do not infer whole-world cost from an empty scene.

Use scalable shadows, foliage, effects, textures, and draw distances. Measure lighting choices on target hardware; avoid requiring the most expensive setting for combat readability. Boss audio cues, impact sounds, and directional warnings take priority over a large soundtrack.

Minimum screens: start/join, party and ready check, role selection, HUD, mission log, inventory, smith, rewards, settings, and actionable connection errors. HUD shows health, stamina, role resource, abilities, objective, teammates, and essential boss cues. Include clear failure and reconnect states.

Provide rebindable inputs, readable text scaling, subtitles for instructions, separate audio controls, toggle/hold options, camera sensitivity, reduced camera shake, and shapes/icons alongside colour cues. Identify attack cues that remain understandable with sound muted.

## 12. Performance and validation targets

All numbers below are initial acceptance targets, not measured results or promised minimum specifications. Record a named client PC, GPU, resolution, quality preset, and server configuration during milestone 0; no performance gate can pass without that baseline.

| Area | Proposed prototype gate |
|---|---|
| Client | 1080p medium on agreed test PC; median ≥60 FPS and 95th-percentile frame time ≤25 ms during the hunt |
| Server | 30 Hz simulation; 95th-percentile tick time ≤25 ms with four players, boss, and up to 12 active ordinary enemies |
| Network | Complete a hunt at 100 ms round-trip latency, ±20 ms injected jitter, and 1% packet loss |
| Bandwidth | Initial target ≤100 KB/s average downstream per client during combat, measured and revised if justified |
| Stability | Four-player 60-minute soak without crash, stuck mission state, or lost committed rewards |
| Reconnect | Within two-minute grace, restore role, roster, and authoritative health; no new reward eligibility |
| Usability | At least 4 of 5 new testers accept a mission and reach the forest without developer instruction |
| Comprehension | At least 4 of 5 testers explain the boss cues and the one-role rule after playing |
| Solo | Each role completes a solo hunt with no mechanic requiring an absent teammate |

Measure memory and GPU memory, record peaks, and set budgets after the baseline scene; do not invent hardware fit. Fun criteria are qualitative: ask what players anticipated, where they felt agency, and whether they voluntarily want another hunt. Five testers provide early signals, not statistical proof.

### Required tests by risk

- Two and four separate packaged clients, including remote clients, see matching health, enemy states, and outcomes.
- Attempts to change locked roles, spoof damage, bypass cooldowns, use negative costs, or repeat reward requests fail safely.
- Kill/restart the server before and after reward commit; inspect inventory, wallet, first-clear flags, and daily counters.
- Retry crafting and disconnect during reward delivery; no partial deduction, duplication, or item loss.
- Test solo death, party wipe, leader departure, reconnect expiry, late joining, inventory full, and boss leash reset.
- Test the UTC reset boundary using server time and confirm it cannot award the same completion twice.
- Review the level with each role, muted sound, reduced effects, and supported input settings.

Use targeted automated tests for authority, mission transitions, reward idempotency, crafting atomicity, and save migration. Use human playtests for combat feel, navigation, and readability. Capture frame, network, and server traces when a budget fails.

## 13. Development roadmap and exit gates

Durations below are rough planning bands for a small experienced team with placeholder assets; staffing and experience are unknown. They exclude major learning time and custom art production. Milestones are sequential and can expand; this is not a delivery promise.

| Milestone | Indicative effort window | Deliverable | Exit gate |
|---|---|---|---|
| 0 — Feasibility and decisions | 1–2 weeks | Hardware baseline, pinned engine candidate, packaged network test, storage approach | Two remote clients connect to a dedicated server; movement and one attack validate correctly |
| 1 — Combat greybox | 2–4 weeks | Movement, shared combat rules, wolf, Swordsman and Healer | Solo and two-player fights feel understandable; initial latency test passes |
| 2 — Complete hunt | 2–4 weeks | Village, routes, Guardian, mission lifecycle, minimal rewards | A party completes preparation → hunt → reward → return |
| 3 — Roles and durable progression | 2–4 weeks | All five kits, role lock, rank/XP, upgrade, persistence, daily bonus | Solo role checks and reward/crash/reconnect tests pass |
| 4 — Playable prototype | 2–4 weeks | Representative art, audio, settings, packaged builds and onboarding | Four-player performance/soak tests and external usability checks pass |
| 5 — Vertical slice | Re-estimate after prototype | More encounters, richer NPCs, friend flow, controlled online test | Repeat play is engaging; operational and asset costs measured |
| 6 — Regional alpha | No date yet | Guild basics, trading, additional missions, first regional event | Public-play protections, transaction recovery, load targets pass |
| 7 — World expansion | No date yet | A second distinct region, then further biomes | Each addition meets content, travel, persistence, and performance gates |

The prototype bands sum to approximately 9–18 weeks under those assumptions. A solo beginner may need substantially longer. Do not commission all five biomes based on this estimate.

### First implementation backlog, once approved to build

1. Confirm target PC and available team skills; choose the engine version through the feasibility test.
2. Establish the repository, asset provenance records, client/server build process, and packaged smoke test.
3. Implement replicated movement and one server-validated attack in a small test arena.
4. Add one enemy with a telegraph and recovery; test latency before more combat content.
5. Prove mission completion and an idempotent reward through a minimal persistence interface.
6. Expand into the village-to-boss loop, then add roles, art, and progression in milestone order.

### Stop or reduce scope when

- Combat is not enjoyable in a greybox: improve movement, cues, and encounters before adding content.
- Multiplayer corrections obscure attacks: solve prediction and encounter timing before polished effects.
- Five kits overload production: keep Swordsman and Healer during early milestones, but restore all five before declaring the planned prototype complete or explicitly revise its scope.
- Representative art misses the budget: lower scene complexity or effects before increasing map size.
- Rewards cannot survive retries/crashes: postpone trading and public persistence.

## 14. Risks, cost drivers, and open decisions

| Risk | Early evidence | Response |
|---|---|---|
| MMO-sized scope | New systems arrive faster than completed loops | Freeze prototype list; require a milestone for additions |
| Combat under latency | Corrections and ambiguous hits in remote tests | Early dedicated server tests and generous PvE cues |
| Visual/content workload | One polished area takes longer than planned | Reusable environment kits, measured regional art budgets |
| Economy exploits | Duplicate or partial economic operations | Transactional mutations, unique grants, crash testing |
| Role imbalance | Some roles cannot solo or groups require a healer | Tune solo pressure and common recovery, not only damage |
| Cultural flattening | Regions are defined only by costumes or enemies | Specific references, civilian life, qualified review |
| Operating cost | CPU or traffic per session exceeds assumptions | Profile active AI, replication, session sizes, and server occupancy |
| Content exhaustion | Players understand the loop but decline a repeat | Improve encounter choices before expanding rewards |

No hosting vendor or paid service is selected. Estimate operating cost only after measuring server capacity: required instances ≈ peak concurrent players ÷ measured safe players per instance, with headroom; add bandwidth, account storage, monitoring, backups, and regional duplication. Measure session packing and empty capacity rather than assuming every instance is full.

### Decision register

| Decision | Working default | Resolve by |
|---|---|---|
| Platform and input | Windows PC, keyboard/mouse first | Before milestone 0 |
| Perspective | Third person | Before movement implementation |
| Engine and version | Unreal Engine 5 candidate | End of milestone 0 |
| Team, budget, hardware | Unknown | Before scheduling production |
| Persistent-world meaning | Persistent character; resettable sessions first | Before regional alpha architecture |
| Party size and server population | 1–4 for prototype; later population uncommitted | Prototype tests / alpha load planning |
| Daily cap | Five bonus completions, unlimited base rewards | Before daily system implementation |
| Solo/offline distinction | Solo on an authoritative session; offline mode undecided | Before persistence/account design expands |
| Construction/destruction | Excluded | Separate design proposal if requested |
| Cultural reference sets | Research before final assets | Before each region's art production |
| Monetization and audience rating | Undecided | Before public product/commerce commitments |
| Narrative dark themes | Undecided; not needed in prototype | Before narrative production |

## 15. Research notes and source boundaries

Technical recommendations are design judgments grounded in the following references, accessed 13 November 2026. Engine documentation is authoritative for engine behaviour; exact APIs and setup must be checked against the version selected during feasibility.

1. [Epic Games — Networking Overview](https://dev.epicgames.com/documentation/unreal-engine/networking-overview-for-unreal-engine): server authority, replication, and client/server concepts.
2. [Epic Games — Setting Up Dedicated Servers](https://dev.epicgames.com/documentation/unreal-engine/setting-up-dedicated-servers-in-unreal-engine): dedicated server setup and the authoritative host model; validate all build prerequisites during feasibility.
3. [Epic Games — World Partition](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine): world streaming reference for later expansion, not a promise of multiplayer scale.

### Community experience

Two inspected DEV posts offer adjacent project experience, not evidence that this RPG architecture is already proven. Both retrieved comment lists were empty, so no independent discussion corroboration was available.

- [“the server is the boss” by @tomerl1](https://dev.to/tomerl1/building-an-atomic-bomberman-clone-part-2-the-server-is-the-boss-1lhb) describes an authoritative Bomberman prototype. The useful lesson is a clear ownership boundary. Its full-state broadcasts and lack of client prediction are not adopted here; server authority also does not eliminate every form of cheating.
- [“Why Streaming Coordinates at 60 FPS Failed: How Deterministic Angular Damping Saved Our 15-Phone Party Game in Flutter” by @mert_koc_e1587654700e8cc8](https://dev.to/mert_koc_e1587654700e8cc8/why-streaming-coordinates-at-60-fps-failed-how-deterministic-angular-damping-saved-our-15-phone-enb) describes separating visual updates from network events and reconnecting from current state. That informs this document's bandwidth and reconnect questions; its simple deterministic animation is not a substitute for authoritative 3D combat replication.

## 16. Prototype completion checklist

- [ ] A new player can join, select a role, accept a hunt, and find the objective.
- [ ] One to four players can finish the complete loop on packaged builds.
- [ ] All five roles are playable; each can complete the solo variant.
- [ ] Ranked mission roles remain locked through reconnects and failure paths.
- [ ] Two ordinary enemy archetypes and the two-phase boss have readable counters.
- [ ] Rewards, one upgrade, progression, and daily bonuses persist without duplication.
- [ ] Defined latency, performance, recovery, and soak gates pass on recorded hardware.
- [ ] External testers understand the loop and provide repeat-play feedback.
- [ ] Asset provenance and known limitations accompany the build.
- [ ] The next scope decision uses test evidence before adding regions or social infrastructure.

This checklist defines the planned prototype. No boxes are checked because this delivery contains design work only.
