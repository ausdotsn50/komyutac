# How a route gets its data

These are the steps that every route follows, from the official documents to the app. They say who does each step, when a route stops, and when it is done. The commands are in `scripts/README.md`. The words in this page are in `GLOSSARY.md`.

"The agent" is Claude Code or another coding agent. "The person" is the maintainer, who knows the city.

## Where each number comes from

| What                               | Source                                       |
| ---------------------------------- | -------------------------------------------- |
| Route number, streets, terminal    | The route plan (LPTRP, LTFRB MC 2024-035)    |
| Landmarks, and the km between them | The LTFRB fare guide of the route            |
| Pesos                              | The current LTFRB rate, in `data/fares.json` |
| Where a landmark is on the map     | A source that shows the place, not its km    |

Nobody changes a number in an official document to make a check pass. The reasons are in ADR 0017, ADR 0018, ADR 0021 and ADR 0022.

If a person decides that the route plan is the document to follow for a route, ADR 0032 to ADR 0035 apply to that route only. The entry of the route in `GUIDE_ROUTES` names each exception, and `pnpm data:status` prints a flag for it. Each flag becomes a question in the final check.

## The two stages

Agents do steps 1 to 6 without a stop for a person. The person checks the route once, at the end, before it goes live (ADR 0025).

1. Research, which can run for several routes at the same time. One agent for each route compares the documents, maps the street names, finds the terminal, searches for each landmark and proposes the five trips. It writes only its own files, `exclude/drafts/route-<n>-*`. It changes nothing in `data/`, `scripts/`, `lib/` or `app/`.
2. Build, one route at a time on `main`. One agent adds the route to the tables in `scripts/`, runs the scripts, makes sure that every check passes, and commits. Every route edits the same tables, and `pnpm data:routes` writes `data/` for all routes at once. So two builds at the same time would overwrite each other. The scripts take seconds, so this stage is short.

A landmark that several routes share has one result. A later route takes the result of an earlier one.

## Steps

Each route has one GitHub issue with the checklist at the end of this page.

Each route goes through every step with its own documents. No route takes its stops or its line from another route.

### 1. Compare the documents (agent)

1. Find the fare guide of the route for each vehicle type.
2. Add the last km of its two directions together, and compare the total with the length in the route plan.
3. If they differ by 2 km or less, write the difference as a flag on the route and continue.
4. If they differ by more than 2 km, park the route.
5. Write the route's proposed `STREETS`, `PLACES` and `GUIDE_ROUTES` entries in `exclude/drafts/route-<n>-preflight.json`, and run `pnpm data:preflight <n> exclude/drafts/route-<n>-preflight.json`. The command draws the road in memory and runs T8, T10 and T11 on it. T11 compares only the landmarks that already have a pin, such as a place that another route shares. It writes nothing.

If a route has several guides for one vehicle type, use the one whose landmarks are on the streets of the route plan. If two guides for one vehicle type list the same landmarks and km, use either one. The fare check compares the other. If a route has no guide, it stays in the list with no fare, and these steps end here.

Step 1 ends on the preflight result. If a check fails, the result names the street, the length or the stretch, and the route is blocked on that check. If fewer than two landmarks have a pin, T11 is "not checked". This result is not a pass: the build checks T11 again in step 5. If no check fails, the route goes on.

### 2. Draw the road (agent)

1. The agent adds the fare guide of the route to `GUIDE_ROUTES` in `scripts/guide-routes.mts` and runs `pnpm data:routes`. The line is compared with the total of this guide. The agent also writes the five trips of the route now (see step 6), because `pnpm check` fails without them.
2. The agent draws the line along the streets of the route plan, in order (`pnpm data:draw-road`). It uses no landmarks.

The landmarks can go on the road before a person looks at it. The person checks the road in the final check. A wrong road moves every landmark after it, but the script places them again in seconds. A search in OpenStreetMap goes by name, so its result stays when the road changes.

### 3. Find the landmarks (agent)

1. The script puts a draft pin for each landmark at its km along the road.
   If OpenStreetMap has the place, the pin goes to the point of the road that is nearest to it (ADR 0024).
2. The agent searches for each landmark in OpenStreetMap, in street photos, and in local pages that give an address.
3. The agent writes the result of each search in the landmark list of the route. This list is a local working file.

### 4. Propose a result for each landmark (agent)

The agent writes a proposed result for each landmark in the landmark list, with its evidence. The landmark stays a draft until the person gives it its result in the final check.

The agent proposes "accepted" only when both of these are true:

- Exactly one OpenStreetMap place near the road has the name of the guide. A different word order and extra words are allowed. "Rizal Plaza" matches "Plaza Rizal", and "Tacloban New Bus Terminal" matches "New Bus Terminal".
- The point of the road nearest to that place is within 0.2 km (the T11 limit) of the landmark's km.

If no source shows the place, the agent proposes "not found", with the date and the places searched.

The name rule never matches a renamed place. St. Paul's Hospital on the guide is Divine Word Hospital on the map. A case like that goes to the person with its evidence, and the agent proposes nothing. So does every other case. "Visit" and "local knowledge" are the person's sources only.

The results that the person gives are these:

- Accepted: a source other than the km shows the place. The list names the source. "Local knowledge" and "visit" are sources.
  The pin is always on the road. A pin from OpenStreetMap is the point of the road nearest to the place.
- Not found: no source shows the place. The list has the date and the places searched. The landmark has no pin, but it keeps its km and its fares.
  The app then uses a stand-in pin: the point of the line at the landmark's km. It uses this point only to find a wrong-way trip and its walk, and to end the stretch of a ride that the map draws. `pnpm data:status` prints it.

The person can look in any map service, and places a pin by hand in geojson.io. Do not copy a position from Google Maps, because its terms do not allow that. If only Google Maps shows a place, the landmark is "not found".

The terminal and the downtown end always need an accepted pin. If one of them is not found, park the route.

### 5. Draw the final line (agent)

1. The agent draws the line through the pins. They are still drafts, so the route shows only in the preview.
2. The agent makes sure that the line is within these limits:
   - Its length is within 0.5 km of the fare guide total or the route plan length, whichever is closer.
   - Each stretch from one pinned landmark to the next is within 0.2 km of the same stretch in the guide.
   - It follows the streets of the route plan, in order.

If the line is over a limit, the agent finds the wrong stretch and corrects the line or suggests a better pin. If the difference stays, park the route.

### 6. Check the fares (agent)

The agent runs the fare check (`pnpm data:fares-check`). It compares:

- the km of each landmark with the fare guide
- the fare of each landmark at the 2022 rate with the fare printed on the guide
- both fares, regular and discounted, for each pair of landmarks at the current rate

The agent writes the five trips of a new route in `scripts/five-trips.mts`, with their km from the fare guide. The fare check prints them with the expected km and both fares. Then `pnpm data:trips-check` opens the five trips in the preview, and compares the km and both fares on the screen with the expected ones:

1. a trip under 4 km
2. a trip over 4 km
3. the full trip to downtown
4. the full trip back
5. a trip that passes through downtown

If the guide has a part km, one of the five trips uses it. If a route is too short for one of them, take another pair of landmarks. The five trips stay the same for the life of the route.

The agent copies the printed rows of each guide of the route into `GUIDES` in `scripts/fare-guides.fixture.ts`, with its file and page. The real guides are local files, so `pnpm check` compares the route's fares with these rows on every run. A test names each guide whose rows are missing.

The agent commits the route. It shows in the preview, and not in production.

### 7. The final check (person)

The build ends with `exclude/drafts/route-<n>-final-check.md`, a local file. It holds, in this order:

1. The questions for the person or for acceptance testing, each with its evidence.
2. The links to the road and the final line in geojson.io, with their lengths and the T8 to T11 results from `pnpm data:status`.
3. Each landmark with its proposed result, its source and the distance from the pin to the place.
4. The result of `pnpm data:trips-check`, with the folder of its screenshots.

The person gives each landmark its result and looks at the line. The agent then writes the results into the landmark list and the pins file, and runs `pnpm data:routes`. It traces the line again with `--checked-by-eye`, and makes sure that `pnpm data:status` shows the route as complete.

### 8. Publish (person)

The agent commits the data. The person pushes, and the route is then live.

## When a route is parked

1. Write the difference as a flag on the route.
2. Open one GitHub issue with the exact question, and name who can answer it: the maintainer, a person who knows the road, or LTFRB.
3. Start the next route.

The route stays in the list with its streets and no fare. When the answer comes, continue from the step where the route stopped.

Questions for LTFRB go together in one letter, and the person sends it. Flags and questions never show on commuter screens.

## When the rate changes

Add the new rate through `scripts/build-fares.mts`. Then do step 6 again for every live route, with the same five trips: `pnpm data:fares-check`, then `pnpm data:trips-check`.

## Checklist for the route issue

When every box is ticked, the route is done.

```markdown
Agent:

- [ ] The fare guide and the route plan are compared, and any difference is a flag.
- [ ] The road is drawn along the streets of the route plan.
- [ ] Each landmark has a search result and, where the rule allows, a proposed result in the landmark list.
- [ ] The final line goes through the pins and is within the limits.
- [ ] The printed rows of each guide are in `scripts/fare-guides.fixture.ts`.
- [ ] The fare check, `pnpm data:trips-check` and `pnpm check` pass.
- [ ] The final check file is written.

Person, in the final check:

- [ ] The road and the final line use the correct roads.
- [ ] Each landmark is accepted or not found.
- [ ] The five trips pass in `pnpm data:trips-check`, and the screenshots look right.

Agent, after the final check:

- [ ] The results are in the landmark list and the pins file.
- [ ] The line is traced again with `--checked-by-eye`, and `pnpm data:status` shows the route as complete.

Person:

- [ ] The route is pushed.
```
