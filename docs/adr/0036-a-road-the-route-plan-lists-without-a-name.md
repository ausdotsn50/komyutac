# A road that the route plan lists without a name

Status: accepted, 2026-12-28. It adds to ADR 0029 and changes two rules of T8.

The route plan (LPTRP) of route 18 says: turn right to Picas-San Jose-DZR Airport Road, then turn left to the road that goes towards Bliss Sagkahan. It gives no name for that road, and the map has none. T8 fails each unnamed road longer than 150 m, so it failed the road that the plan asks for.

The same line uses 50 m of Real Street to go from Calanipawan Road to Esperas Avenue. T8 allows such a short link on a street that the route plan does not list. It failed this one, because the plan lists Real Street later.

## Rules

- A person gives the position of the road in `PLACES`, as for a passed place (ADR 0029).
- An unnamed piece of the line counts as that road only when it passes within 50 m of the position. Every other unnamed road keeps the 150 m limit.
- A link of 150 m or less on a listed street does not count in the street order, when that street is not the next one in the list. The route plan must list the street more than once. A street of the downtown loop always counts, so T9 still finds a loop that runs twice.
- `pnpm data:status` prints a flag for the unnamed road, and it is a question for acceptance testing.

## The risk

A person can choose the wrong road. The flag stays until the final check (ADR 0025), and commuters answer the question first.

## Considered options

- Leave the road out of the line. Rejected: the route plan lists it.
- Give the road a name in `STREETS`. Rejected: every unnamed road on the route would then count as it.
