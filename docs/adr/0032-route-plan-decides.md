# The route plan decides the road, and a fare guide that disagrees is a flag

Status: accepted, 2026-12-28. It changes one rule of ADR 0022 and widens ADR 0026, for the routes that a person names.

The route plan (LPTRP) is the order that sets the road of each route. ADR 0021 takes the streets from it and the km from the LTFRB fare guide. It stops a route when the two documents give very different km. ADR 0026 lets a route continue where the guide gives more km than the streets hold, but not where it gives fewer.

Routes 5, 6, 11, 15, 16 and 17 stopped there. Their lengths in the route plan look like one way (ADR 0030). When we count them twice, the road along the streets of the plan is near them. The fare guide is what differs. On route 15, the guide gives 2 km from Divine Word Hospital to Savemore, and the streets of the plan give 3 km. On routes 6 and 11, the guide's total is 3.52 km and 4.8 km below the plan.

The maintainer decided on 2026-12-28 that the route plan is the document to follow, and that these routes go to acceptance testing.

## Rules

- A route can name a long stretch: the streets of the route plan hold more km than the guide, from one pinned landmark to a later one. It has the shape and the checks of a short stretch (ADR 0026), and `shortStretches` in `GUIDE_ROUTES` names both. T11 compares it with its km on the streets, within 0.2 km.
- A person can name a route as one where the route plan decides, with `planDecides` in `GUIDE_ROUTES`. The 2 km check of ADR 0022 then gives a flag and does not stop the route.
- Every other check stays. The line must still follow the streets of the plan (T8) and have the right length (T10).
- The guide's km and fares stay as printed.
- Nobody picks a terminal to make a length fit. If the documents do not settle the terminal, it is a question for acceptance testing.

## The risk

A fare uses the km of the guide. If the guide describes an older road, its km are not the km of the ride today. So each mismatch is a flag and a question for acceptance testing, and the route needs its one final check (ADR 0025) before it goes live.

## Considered options

- Wait for LTFRB. Rejected for acceptance testing: the road fits the plan, and commuters can check these routes sooner.
- Raise the 2 km limit for every route. Rejected: a route whose documents describe different trips would pass, and nobody would look at it.
- Take the km from the road and not from the guide. Rejected: a commuter pays by the guide.
