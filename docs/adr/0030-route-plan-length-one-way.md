# A route's length in the route plan can be one way

Status: accepted, 2026-12-28. It changes one rule of ADR 0021, for the routes that a person names.

ADR 0021 takes the length in the route plan (LPTRP) as printed, and does not double it. The circular does not say if a length is one way or there and back. ADR 0022 stops a route when that length and the fare guide's total are more than 2 km apart.

Route 19, Robinsons South to Robinsons Norte, stopped there. Its guide gives 5.5 km each way, 11 km in all, and the route plan gives 5.03 km. The streets of the route plan measure 10.49 km there and back. Twice 5.03 km is 10.06 km. So three measures agree if the 5.03 km is one way. The maintainer decided this on 2026-12-28, for acceptance testing.

## Rules

- A person can decide that a route's length in the route plan is one way. `GUIDE_ROUTES` in `scripts/guide-routes.mts` names it with `planLengthOneWay`, and `pnpm data:routes` writes it into `data/routes.json`.
- The 2 km check of ADR 0022 and T10 then use twice the length. The limits stay the same.
- The route gets a flag, and `pnpm data:status` prints both lengths.
- The length in the route plan stays as printed in `data/` and on the screens.
- "One way" is about the printed length only. The units carry passengers both ways, and the fare guide prints fares for both ways.
- Nobody sets it to pass a check. The guide and the streets must both be close to twice the length.

## Why it is safe

A fare uses the km of the guide. The length in the route plan never changes the pesos.

## Considered options

- Wait for LTFRB. Rejected for route 19: the measures agree, and acceptance testing can check the route sooner.
- Double the length of every route that looks one way. Rejected: routes 2, 5, 6, 11, 15, 16 and 17 have other open questions. Each one needs its own decision.
