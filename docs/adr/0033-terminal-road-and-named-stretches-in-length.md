# An unnamed road can join the terminal, and named stretches count in the length

Status: accepted, 2026-12-28. It changes T8 and T10 of ADR 0021, for the routes that a person names.

Two checks stopped routes whose road follows the route plan.

First, the route plan names a terminal and then a street, but not the road between them. On routes 6, 11, 15 and 16, the map has a road there with no name. On route 15, it is 1.39 km from the Santa Elena Barangay Hall to the Tacloban-Babatngon Road. T8 allows 0.15 km.

Second, ADR 0032 lets a route name a long stretch, where the road holds more km than the guide. T10 still compared the whole line with the guide's total, without that stretch. On route 17, a stretch of 1 km downtown is 2 km on the road, so T10 failed for a difference that the route already names.

## Rules

- `terminalRoad` in `GUIDE_ROUTES` lets a road with no name on the map start and end the line. A road with a name that the route plan does not list still fails T8, and so does an unnamed road anywhere else on the line.
- `pnpm data:status` prints a flag with the length of that road at both ends.
- Where the route plan decides (ADR 0032), T10 also takes the guide's total with each named stretch at its km on the streets. The limit stays 0.5 km.
- T11 still checks every stretch, named or not.

## Considered options

- Put the terminal where the named street starts. Rejected: the map would show a terminal that no document names.
- Move the terminal of route 17 to Bagacay, where the length fits. Rejected: both documents name Peerless Village.
- Raise the limits of T8 and T10 for every route. Rejected: a line on the wrong road would pass.
