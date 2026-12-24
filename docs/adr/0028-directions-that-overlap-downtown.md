# Directions that overlap downtown count the shared km once

Status: accepted, 2026-12-25. It changes one rule of ADR 0017.

ADR 0017 builds a route's km from its fare guide. The direction that leaves the terminal comes first, and the other direction continues from its last km. So each direction must start where the other ends.

Route 3's guide does not do that. Its way in ends at Savemore, at km 10.7. Its way out starts at Gomez St Junction, the corner of Real Street and P. Gomez Street, and reaches Savemore at its km 1. The units drive the stretch from the Gomez corner to Savemore once, but the guide counts it in both directions. The scripts refused the guide. Issue #76 records the case.

## Rules

- The way out starts where the way in ends, as before, or before that place where the two overlap. It then starts at the way in's last km minus the km at which the way out reaches that place.
- On route 3, Gomez St Junction is at km 10.7 − 1 = 9.7. Both directions put Savemore at km 10.7, and the loop is 19.9 km.
- A route's two full trips each follow one printed direction from end to end. On route 3, these are Rainbow Village Junction to Savemore, and Gomez St Junction to Rainbow Village Junction.
- The way out must pass the place where the way in ends, no further from its start than the way in is long. If it does not, the route builder stops.
- The route builder, the pin drafts and the fare check use one shared function, `outboundStartKm` in `scripts/guide-loop.mts`. So all three give each landmark the same km.
- A guide whose directions do not overlap gets the same km as before.

## Why it is safe

- Every fare that the guide prints stays a ride of its printed km. Rainbow Village Junction to Savemore is 10.7 km, and Gomez St Junction to EVSU is 2 km.
- A trip through downtown adds the two directions without the shared kilometre. Leyte Sports Development Center to EVSU is 3.7 km, which matches the road.
- A person accepts the pin of Gomez St Junction in the one final check (ADR 0025).

## Considered options

- Put the directions end to end: Gomez St Junction at km 10.7, Savemore again at km 11.7, and a loop of 20.9 km. Rejected: a trip through downtown counts a kilometre that is not on the road.
