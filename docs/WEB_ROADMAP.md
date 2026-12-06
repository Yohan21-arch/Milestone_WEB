# Browser roadmap

B1–B5 are proposed checkpoints for this adaptation. The original design remains the reference for mechanics and creative direction. Dates, balance and hosting remain open.

| Stage | Scope | Exit check |
|---|---|---|
| B0 · Exploration | Local movement, camera, stamina, collisions and graphics settings | Reproducible browser play and measured frame cadence |
| B1 · Combat greybox | Swordsman basic attack and interrupt, defensive timing, wolf lunge and recovery, solo defeat/reset | Players can read and counter the lunge. Tests cover attack windows, resource limits and one hit per swing. |
| B2 · Cooperative feasibility | Private Colyseus sessions, movement prediction and reconciliation, authoritative combat, Healer | Two remote clients see matching outcomes under latency. Reconnect and spoofed input tests pass. |
| B3 · Guardian hunt | Warden, farmer, smith, two forest routes, brute, two-phase Thornback Guardian, locked roster and mission attempts | Solo and parties can prepare, finish or fail, and return. Reconnecting preserves the attempt and role. |
| B4 · Roles and progression | All five role kits, Rookie to Elite, personal rewards, deterministic upgrade and durable progression | Every role clears solo. Crashes, retries and reconnects cannot duplicate grants. Confirm daily bonus policy before implementing it. |
| B5 · Playable vertical slice | Representative art, sound, accessibility, onboarding and controlled four-player tests | Profile the full hunt on the reference laptop, test network and recovery budgets, run a four-player soak and observe new players. |

Reassess scope after each check. Public services, additional regions and trading require separate decisions.
