# Names of one road count as one street in the line checks

Status: accepted, 2026-12-24. It changes how T8 and T9 of ADR 0021 read the route plan.

T8 compares the streets of a route line with the street sequence of the route plan (LPTRP), in order. Each map street gets one route plan name. On routes 1, 12 and 13, the route plan gives one road on the map two or three names:

- Route 1: one Luzon Avenue is "Luzon Avenue Extension", "Entrance Road" and, on the way back, "Kassel City Entrance Road".
- Route 12: one Doña Gorgonia Avenue is "Doña Gorgonia Avenue Extension" and "Doña Gorgonia Avenue".
- Routes 12 and 13: one Don Julio Street is "Don Julio Street" going out and "V&G Don Julio Street" coming back.

The line can carry only one of these names, so T8 always finds the others missing. T9 also takes a name listed once as a downtown loop street. So "Don Julio Street" and "V&G Don Julio Street" look like part of the loop.

Two more cases fail T8 on route 1. The route plan lists Montilla Street on the way out, where the line only crosses it at a junction. The line also starts with 155 m on Mindanao Drive, the terminal's own street, which the route plan names only as the terminal. Issue #74 records all three cases.

## Rules

- A route can name a same road: route plan names that are one road on the map, first name first. T8 and T9 take each of those names as the first name. One road listed twice in a row counts once.
- A route can name a crossed street: the listing of a street that the line only crosses, by its number among that street's listings between the terminals. T8 and T9 leave that listing out, and the street's other listings stay.
- The tables of `scripts/build-routes.mts` name both, and `pnpm data:routes` writes them into `data/routes.json` with a flag for each.
- The map street that the route plan names the terminal by can start and end the line, at any length. Away from the ends, it is an unlisted street like any other.
- `pnpm data:draw-road` draws the road from the same reading of the sequence. So `STREETS` in `scripts/route-streets.mts` needs only the first name of each same road.
- A same road or a crossed street names what the map shows. Nobody names one to pass a check.

## Why it is safe

- The line still follows every street of the route plan, in its order. Only the names change, never the road.
- Each same road and crossed street is a flag on the route. The maintainer sees it in the one final check (ADR 0025).

## Considered options

- Split points: the route table gives the map point where each name starts, such as the Montilla Street corner on Luzon Avenue. Rejected: someone must choose a point for every split, and the map shows no point where Doña Gorgonia Avenue Extension ends.
- Skip any listed street shorter than a set length. Rejected: it hides a street that the line misses without a person naming it.
