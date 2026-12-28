# The line can start before the fare guide's km 0

Status: accepted, 2026-12-28. It follows from ADR 0032, for routes 6 and 11.

The route plan (LPTRP) and the fare guide name different ends for two routes. On route 6, the route plan starts at New Kawayan, and the guide starts at New Kawayan Junction, 1.44 km along the road. On route 11, the route plan starts at Villa Sofia, and the guide starts at Tagpuro, 1.38 km along the road.

A line started at the pin of km 0. It then left out a part of the road that the route plan gives.

## Rules

- The line starts and ends at the terminal of the route plan. In `route-<n>-via.json`, a via-point with an `after_km` below 0 is that start.
- Km 0 stays at the landmark of the guide, and every fare keeps the km of the guide.
- The part beyond km 0 has no landmark in the guide, so no trip starts or ends there. It is a question for acceptance testing.
- The stretch back to km 0 goes by the terminal. A route names it as a long stretch (ADR 0032).
- On the map, a trip that ends at km 0 stops where the line first reaches it.

## Considered options

- Start the line at the guide's km 0. Rejected: the route plan decides the road, and its length fits only from its own terminal.
- Move km 0 to the terminal. Rejected: each fare would then be for a ride longer than its km.
