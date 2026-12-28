# A fare guide stop that the plan's road does not pass is left out

Status: accepted, 2026-12-28. It follows from ADR 0032, for the routes that a person names.

The route plan (LPTRP) sends routes 6, 11, 15 and 16 into town by Sergio Osmeña Avenue, the New Bus Terminal and Congressman Mate Avenue. Their fare guides list landmarks on Anibong Road for the same way in. On route 15, these are the Tacloban City Mosque (km 14) and the Tacloban Buddhist Temple (km 15). The route plan's road passes both only on the way out.

ADR 0032 says that the route plan decides the road. A trip that boards at the mosque on the way in would then show a fare and a line for a road that the plan does not give.

## Rules

- `leftOut` in `GUIDE_ROUTES` names each such stop by its km along the loop. The route has no such stop, so no trip starts or ends there on that way.
- The other way keeps its stop, when the road passes it.
- The other stops keep the km of the guide. Nothing is measured again.
- The two ends of a route always stay.
- `pnpm data:status` prints a flag for each stop left out, and each one is a question for acceptance testing.

## The risk

If the jeepneys still come in by Anibong Road, the app does not show a trip that exists. A missing trip is safer than a fare on a road that the unit does not take. Acceptance testing settles it.

## Considered options

- Draw the way in by Anibong Road, as the guide does. Rejected: the maintainer decided that the route plan is the document to follow.
- Keep the stop and place it on the nearest part of the line. Rejected: the map would show a place where the unit does not pass.
