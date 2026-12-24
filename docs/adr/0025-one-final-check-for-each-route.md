# One final check by a person for each route

Status: accepted, 2026-12-24

The SOP stopped each route four times for the maintainer: to check the road, to accept the pins, to check the final line and to compare the five trips. Each stop held the route until the maintainer had time. Most routes still wait for their turn.

Now agents build each route through steps 1 to 6 of the SOP without a stop for a person. The four checks become one check at the end, before the route goes live. Questions that only a person who rides the route can answer go to acceptance testing.

## Rules

- Agents do steps 1 to 6 of the SOP without a stop for a person.
- The checks of the road, the pins, the final line and the five trips become one final check, before the route goes live.
- The production gate stays as it is. A route with a draft pin, or with a line not checked by eye, never shows in production.
- The agent proposes a result for each landmark, with its evidence. Two things must be true before it proposes "accepted":
  - Exactly one OpenStreetMap place near the road has the name of the guide.
  - The point of the road nearest to that place is within 0.2 km of the landmark's km.
- If no source shows the place, the agent proposes "not found", with the date and the places searched.
- In every other case, the agent proposes nothing and asks the maintainer.
- A proposal is not a result. The landmark stays a draft until the maintainer gives it its result.
- ADR 0018 stays. The maintainer still accepts each pin, but all the pins of a route in one check.
- Research can run for several routes at the same time. The build runs one route at a time, because every route edits the same tables and `pnpm data:routes` writes `data/` for all routes at once.

## Why it is safe

- The scripts place the landmarks again in seconds. A search in OpenStreetMap goes by name, so it survives a change of road.
- A wrong road costs agent work, not a wrong fare, because nothing goes live before the final check.
- The rule for a proposal never matches a renamed place. St. Paul's Hospital on the guide is Divine Word Hospital on the map, so that case goes to the maintainer.

## Considered options

- Keep the four stops. Rejected: each stop waits for the maintainer, and only one route can move at a time.
- Let agents accept the pins. Rejected: a wrong pin sends a commuter to the wrong place to wait (ADR 0018). "Visit" and "local knowledge" stay the maintainer's sources only.
