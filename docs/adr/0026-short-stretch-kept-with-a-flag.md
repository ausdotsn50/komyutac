# A short stretch keeps the guide's km, with a flag

Status: accepted, 2026-12-24. It changes one rule of ADR 0021.

ADR 0021 sets a limit for the stretch from each pinned landmark to the next one. On the route line, it must be within 0.2 km of the guide. On routes 1, 3, 12 and 13, the guide fits the road within 0.2 km for most of a direction. Near one end, it gives more km than the streets of the route plan hold. Route 1 is an example. On the way back, JE Mondejar College (km 9) to Kassel City (km 12) is 3 km in the guide. On the route plan's streets, it is 1.73 km.

No pin can fix this, because the gap sits between pins that fit. A via-point cannot fix it without leaving the streets of the route plan, which fails T8. So these routes can never pass T11 as it was.

The maintainer does not know these routes first-hand. The decision on issue #81 is to follow the documents and leave the question of why to acceptance testing.

## Rules

- A route can name a short stretch: the chainage of its first and last landmark, and the km of the route plan's streets between them. The tables of `scripts/build-routes.mts` name it, and `pnpm data:routes` writes it into `data/routes.json`.
- T11 compares a short stretch with its km on the route plan's streets, from end to end, within 0.2 km. The stretches between the landmarks inside it are not checked on their own.
- A short stretch that passes is a flag, not a problem. `pnpm data:routes` writes a flag on the route, and `pnpm data:status` prints it with the km along the line, in the guide and on the streets.
- Both ends of a short stretch must be landmarks with a pin.
- Every other stretch keeps the 0.2 km limit.
- The guide's km and fares stay as printed. A fare never uses the km of the road.
- A short stretch names a disagreement of the sources. Nobody names one to pass a check, or in place of a pin that can be moved to its place.

## Why it is safe

- The fare uses the guide's km, so a commuter pays what LTFRB prints.
- The line stays on the streets that the route plan names.
- The route still needs its one final check (ADR 0025) before it goes live. The flag shows in that check and in acceptance testing.

## Considered options

- Park each route until a commuter or LTFRB answers. Rejected: the maintainer does not know these routes, and the answer can take months.
- A wider T11 limit at the end of each direction. Rejected: it lets any route pass a larger gap there, named or not.
- Draw the line off the route plan's streets to make up the km. Rejected: no document shows such a way, and T8 fails.
