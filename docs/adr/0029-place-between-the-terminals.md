# A place between the terminals is a point of the line, not a street

Status: accepted, 2026-12-27. It changes how T8 of ADR 0021 reads the route plan.

T8 compares the streets of a route line with the street sequence of the route plan (LPTRP), in order. Eight routes list a place in the middle of that sequence. On route 4, the units leave Sergio Osmeña Avenue, go into the New Bus Terminal and come out on the same avenue. Routes 6, 11, 14, 15, 16 and 19 also list the New Bus Terminal. Route 20 lists it and the South Transport Terminal.

T8 took the terminal as a street with that name. No road has it, so T8 failed for any line. Issue #91 records the case.

## Rules

- A place that the route plan lists between the terminals is a passed place when `PLACES` in `scripts/route-streets.mts` has its position. `pnpm data:routes` writes it into `data/routes.json` for a route with a fare guide.
- T8 leaves a passed place out of the street order. The two listings of the street either side of it count as one.
- T8 fails when the line stays more than 50 m from a passed place. The accepted line of route 8, which ends at the New Bus Terminal, is 17 m from its point.
- A place with no position still counts as a street, so T8 reports it until a person gives its position.

## Why it is safe

- The line must still go into the terminal. A line that stays on the avenue fails.
- The street order on both sides of the place is checked as before.

## Considered options

- Leave the place out and check nothing. Rejected: a line that skips the terminal then passes, although the route plan sends the units there.

## Limits

T8 checks that the line passes the place, not how many times. Route 20 lists the South Transport Terminal twice, and it has no fare guide.
