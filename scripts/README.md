# Data scripts

The scripts here write everything in `data/`. Never edit those files by hand. Each script's header comment gives its arguments and what it reads. This page gives the commands for a route and the pitfalls.

The source files are local only. Most scripts take their folder as an argument, usually `exclude/docs/data-sources` for sources and `exclude/drafts` for working files.

## The commands for a route

`docs/route-data-sop.md` has the steps for a route: their order, who does each one, the limits and the checklist. This section has only the commands.

A route goes through two stages (ADR 0025). In research, one agent for each route writes only `exclude/drafts/route-<n>-*` files and runs none of the commands below that write `data/` or `scripts/`. Several routes can be in research at the same time. In the build, one route at a time, an agent adds the route to the tables and runs the commands. The build ends with `exclude/drafts/route-<n>-final-check.md`, for the one final check by a person. After that check, the agent writes the results into the landmark list and the pins file, runs `pnpm data:routes`, and traces again with `--checked-by-eye`.

- `pnpm data:preflight <n> [<draft>]` runs T8, T10 and T11 on the road of the route, drawn in memory from its streets (step 1 of the SOP). It writes nothing, so research can run it. See "The preflight" below.
- `pnpm data:draw-road <n> <drafts>` draws the road of the route along the streets of the route plan, with no landmarks. For a new route, run `pnpm data:routes` first, to get its fare guide total. See "The road" below.
- `pnpm data:draft-pins <n> <sources> <drafts>` drafts a pin for each fare-guide landmark that has no pin yet (ADR 0018). The route must be in the script's `ROUTE_GUIDES` table. The pins go on the road in `<drafts>/route-<n>-lptrp.geojson`, and the script stops when that file does not exist. A draft from an OpenStreetMap place, such as a place with the same name, a hint or the terminal, goes on the point of the road nearest to the place (ADR 0024). Open the link in `<drafts>/route-<n>-review-url.txt` to see the drafts. It also adds each draft to the landmark list of the route. A landmark that already has an accepted pin gets no draft: a pin in `data/places.json`, or one in the pins file of a route in `GUIDE_ROUTES`. See "The landmark list" below.
- Accepted pins go in `<sources>/route-<n>-pins.geojson`. Keep the `id` of each pin. An accepted pin always wins over a draft. Each one also needs its source in the landmark list.
- The scripts read only the pins files of the routes in `GUIDE_ROUTES` in `scripts/guide-routes.mts`. The pins file of any other route waits until that route is built, so its pins never count for a route that shares their places. `pnpm data:draft-pins` finds those routes in `data/routes.json`, as the routes with a fare guide, so run `pnpm data:routes` after you add a route to `GUIDE_ROUTES`.
- `pnpm data:routes <sources>` builds `routes.json`, `places.json` and `route-stops.json`. The route must be in its `GUIDE_ROUTES` table, with one fare guide for each vehicle type. The first guide gives the stops and km. Run it again after the pins or a landmark list change.
- `pnpm data:trace <n> <traces> --refresh` traces the final line through the pins into `data/lines/<n>.geojson`. The route needs its street names in the `STREETS` table of `scripts/route-streets.mts`. After a person checks the line by eye, trace again with `--checked-by-eye`. If a stop's pin is on a street beside the route plan's, a via-point with `"instead_of_stop": true` in `<sources>/route-<n>-via.json` takes its place in the trace, and the pin does not move.
- `pnpm data:places <sources>` updates which routes pass near each place on the map. Run it after the line changes.
- `pnpm data:status` lists what each route still needs. When a route's status changes, update its row in `lib/route-status.test.ts`.
- `pnpm data:fares-check <sources>` checks every fare of each route in `data/route-stops.json`. See "The fare check" below. A new route needs its five trips in `scripts/five-trips.mts` first.
- `pnpm data:trips-check [<n>]` opens the five trips of each route, or of route `<n>`, in a browser, and compares each trip page with the fare check. See "The fare check" below.

A route needs six parts to show in production:

- stops with km
- a fare guide total within 2 km of the length in the route plan
- a line that passes the checks T8 to T11
- a line checked by eye
- a fare guide whose vehicle type has a fare period
- no draft pins

The limits that `pnpm data:status` checks (ADR 0021, ADR 0022, ADR 0026, ADR 0027 and ADR 0029):

| Check  | What it compares                                                                | Limit             |
| ------ | ------------------------------------------------------------------------------- | ----------------- |
| Length | The fare guide total (`circuit_km`) and the length in the route plan            | 2 km              |
| T8     | The streets of the line and the streets of the route plan, in order             | 0.15 km elsewhere |
| T9     | The downtown loop of the line and of the route plan                             | Once, and one way |
| T10    | The length of the line, and the fare guide total or the plan length, the closer | 0.5 km            |
| T11    | Each stretch from one pinned landmark to the next, on the line and in the guide | 0.2 km            |
| T11    | The stand-in pins of one landmark with no pin, when the route passes it twice   | 0.2 km apart      |
| T11    | A short stretch, on the line and on the streets of the route plan               | 0.2 km            |

- If the two lengths differ by 2 km or less, the route continues with a flag. `pnpm data:routes` writes the flag. If they differ by more, the route stays out of production.
- A one-way plan length (ADR 0030) is a length in the route plan that a person decided covers one way only. Name it in `GUIDE_ROUTES`: `planLengthOneWay: true`. The 2 km check and T10 then use twice the length, and the route gets a flag. Never set it to pass a check.
- T11 measures each stretch on its own, so a small difference does not add up along the route. The last stretch goes from the last landmark back to the first one, where the loop closes.
- A short stretch (ADR 0026) is where the guide gives more km than the streets of the route plan hold, from one pinned landmark to a later one, and no pin can fix it. Name it in `GUIDE_ROUTES` in `scripts/guide-routes.mts`: `shortStretches: [{ fromKm: 9, toKm: 12, roadKm: 1.73 }]`. `toKm` can be the circuit, where the loop closes. T11 then compares the whole stretch with `roadKm` and skips the stretches inside it. `pnpm data:routes` writes a flag on the route, and `pnpm data:status` prints it. The guide's km and fares stay as printed. Never name one to pass a check.
- A long stretch (ADR 0032) is the opposite: the streets of the route plan hold more km than the guide. Name it in the same `shortStretches` list, with a `roadKm` above the guide's km.
- `planDecides: true` (ADR 0032) lets a route continue when its two lengths differ by more than 2 km. The difference is then a flag. Only a person names such a route, and T8 and T10 still apply.
- `leftOut` (ADR 0034) lists the km along the loop of each guide stop that the route plan's road does not pass on that way. The route has no such stop, and `pnpm data:status` prints a flag for it.
- A road that the route plan lists without a name (ADR 0036), as on route 18, takes its position in `PLACES`, under the name that the plan gives it. T8 then allows the unnamed piece of the line that passes within 50 m of it.
- `terminalRoad: true` (ADR 0033) allows a road with no name on the map between the terminal and the first and last street of the route plan. `pnpm data:status` prints its length as a flag.
- Where the route plan decides, T10 also takes the guide's total with each named stretch at its `roadKm` (ADR 0033).
- A guide's way out starts where its way in ends. Where the way out starts earlier and passes that place later (route 3: Gomez St Junction, then Savemore at its km 1), it starts that many km before, so the shared km count once (ADR 0028). The route builder, the pin drafts and the fare check share `outboundStartKm` in `scripts/guide-loop.mts`.
- A same road (ADR 0027) is two or more route plan names for one road on the map. Name it in `GUIDE_ROUTES`, first name first: `sameRoads: [["Luzon Avenue Extension", "Entrance Road", "Kassel City Entrance Road"]]`. T8 and T9 then take each name as the first one. `STREETS` in `scripts/route-streets.mts` needs only that first name, with the map's names for the road.
- A crossed street (ADR 0027) is a listing that the line only crosses at a junction. Name it by its number among that street's listings between the terminals: `crossedStreets: [{ street: "Montilla Street", nth: 1 }]`. T8 and T9 leave that listing out. `pnpm data:routes` writes a flag for each same road and crossed street, and `pnpm data:status` prints it. Never name one to pass a check.
- A passed place (ADR 0029) is a place that the route plan lists between the terminals, such as "New Bus Terminal" on route 4. Give its position in `PLACES` in `scripts/route-streets.mts`. T8 leaves it out of the street order, and fails when the line stays more than 50 m from it. `pnpm data:routes` writes it into the route. A place with no position in `PLACES` still counts as a street, so T8 reports it.
- The map street that the route plan names the terminal by, such as Mindanao Drive for "Kassel City Mindanao Drive", can start and end the line at any length. Away from the ends, the 0.15 km limit holds.
- On a rotonda, `pnpm data:trace` names a piece by the rotonda only when `STREETS` lists the rotonda's name. Otherwise the piece keeps the name of its exit road.
- The router leaves two street names out, and `pnpm data:trace` takes them from our own street map (`scripts/line-pieces.mts`). Where the end or the start of a step runs on the road of the next or the previous step, that part takes the name of that road. Where the line only touches a rotonda at one point, and `STREETS` lists the rotonda, the line gets a piece of 0 m with its name, so T8 sees it. Every other piece keeps the router's name.
- For each limit that a route is over, `pnpm data:status` prints the difference and how many km are over the limit.
- A landmark with no pin gets a stand-in pin: the point of the line at its km, between the pinned landmarks either side. The app uses it only to find a wrong-way trip and its walk, and to end the stretch of a ride that the map draws. `pnpm data:status` prints each stand-in pin with its position, for a check by eye. A route with no pinned landmark has no stand-in pins, so it fails T11.

## The preflight

`pnpm data:preflight 7` runs the line checks T8, T10 and T11 on the road of route 7 before the route is built. It draws the road as `pnpm data:draw-road` does, but keeps it in memory. It compares the road with the route plan and with the first fare guide of the route.

- Without a draft, it reads the route's entries in `STREETS` and `PLACES` in `scripts/route-streets.mts`, and in `GUIDE_ROUTES` in `scripts/guide-routes.mts`.
- In research, write the proposed entries in a draft file, such as `exclude/drafts/route-4-preflight.json`, and give its path: `pnpm data:preflight 4 exclude/drafts/route-4-preflight.json`. Each part has the shape of the route's entry in its table. A part that is left out comes from the table. The draft's `PLACES` are added to the table's.

```json
{
  "STREETS": { "Real Street": [], "Sabang Road": ["Mendiola Boulevard"] },
  "PLACES": { "Cabalawan": [124.957828, 11.298307] },
  "GUIDE_ROUTES": { "guides": [{ "file": "modern", "page": 2 }], "inbound": 1 }
}
```

- It reads the route plan and the pins from `data/`, the guide from `exclude/docs/data-sources/fare-matrices/guides.json`, and the roads from `public/map/tacloban.pmtiles`.
- T11 compares only the landmarks that already have a pin in `data/places.json`. A landmark with no pin is left out, because research comes before the pins.
- If fewer than two landmarks have a pin, T11 is "not checked". This result is not a pass. The build checks T11 again on the final line, where a route with no pinned landmark fails.
- It prints each check as passed, failed or not checked, with the street, the length or the stretch that fails. If a check fails, or if the road cannot be drawn, it exits with 1. A "not checked" T11 alone exits with 0, and the last line names it. It writes nothing.

## The road

`pnpm data:draw-road 10 exclude/drafts` draws the road of route 10 (step 2 of the SOP). It takes less than a second, uses no network, and gives the same line each time.

- The streets and their order come from the route plan (`street_sequence` in `data/routes.json`). Their shape and one-way directions come from our own street map, `public/map/tacloban.pmtiles`.
- A new route first needs its fare guide total. Add the route to `GUIDE_ROUTES` in `scripts/guide-routes.mts`, then run `pnpm data:routes <sources>`, then `pnpm data:draw-road`. Without the total, the script stops and writes nothing, because it cannot check the limits.
- A new route also needs two things in `scripts/route-streets.mts`: the map's names for its streets in `STREETS`, and the position of its terminal in `PLACES`. Never take that position from the km of a landmark.
- It writes `<drafts>/route-<n>-lptrp.geojson`, with the line and the point where each street starts. Open the link in `<drafts>/route-<n>-lptrp-url.txt` to check the line by eye.
- It prints the length of the line, the length in the route plan and the fare guide total, with the limits of ADR 0021 and ADR 0022. It writes the line also when a limit is exceeded, because a person must look at it.
- It prints the streets in order, each street that the line misses or adds, and each place where the line turns back on the same road.
- The map does not know where a jeepney turns or which side road it takes to a terminal. A person decides if the line is correct.

## The landmark list

`<sources>/route-<n>-landmarks.json` says what happened to each landmark of route `<n>` (steps 3, 4 and 7 of the SOP). It is a local file, and nothing in it goes into `data/` or the app.

```json
{
  "lptrp_no": 10,
  "landmarks": [
    { "id": "old-terminal", "name": "Old Terminal", "state": "draft" },
    {
      "id": "police-station",
      "name": "Police Station",
      "state": "accepted",
      "sources": [
        { "kind": "OpenStreetMap", "note": "way/123, 20 m from the pin" }
      ]
    },
    {
      "id": "tea-cup-cafe",
      "name": "Tea Cup Café",
      "state": "not found",
      "date": "2026-12-21",
      "searched": ["OpenStreetMap", "Mapillary"]
    },
    {
      "id": "fire-station",
      "name": "Fire Station",
      "state": "draft",
      "proposed": "accepted",
      "sources": [
        { "kind": "OpenStreetMap", "note": "node/456, 80 m from the km" }
      ]
    }
  ]
}
```

- A `draft` entry can hold the result that an agent proposes: `proposed` is `accepted` or `not found`, with the same `sources`, or `date` and `searched`, as the real result. The entry stays a draft. `pnpm data:routes` treats it as a draft, and the person gives the result in the final check.
- The agent proposes `accepted` only for a landmark whose name matches exactly one OpenStreetMap place near the road. A different word order and extra words are allowed. The point of the road nearest to that place must also be within 0.2 km of the landmark's km. In any other case where a source shows the place, the agent proposes nothing and asks. The full rule is in step 4 of the SOP.
- An agent never writes `visit` or `local knowledge` in a proposal.

- The `kind` of a source is `OpenStreetMap`, `street photo`, `local page`, `visit`, `local knowledge` or `Google Maps`. The last one is never enough alone, and a note with a Google link counts as Google Maps too. Each kind needs a `note`, except `visit` and `local knowledge`.
- Only the person writes `visit` or `local knowledge`. If you do not know the source of an accepted pin, leave `sources` empty (`[]`) and ask.
- `pnpm data:draft-pins` adds a `draft` entry for each landmark that it drafts. It never changes an entry that is there, and it drafts no pin for a `not found` landmark.
- `pnpm data:routes` writes nothing when an accepted pin has no source, or when the lists and the pins disagree. It ignores an old draft pin of a `not found` landmark.
- A landmark that several routes share has one result. An entry in the list of one route counts for all of them, and two lists cannot disagree.
- The terminal and the downtown end cannot be `not found`.

## The fare guides of a route

A route can have a fare guide for each vehicle type: traditional, aircon modern and non-aircon modern. List them all in `GUIDE_ROUTES`. The route keeps one list of stops, from its first guide.

- If another guide gives a landmark a different km, or lists other landmarks, `pnpm data:routes` stops and writes nothing. It names each difference. A person decides what the route takes.
- A guide that prints no plate and no case number stops `pnpm data:routes`. If the PDF shows that it is a blank copy, mark it in `GUIDE_ROUTES` with `noPlate: true` (ADR 0031).
- Keep one guide for each vehicle type. Route 7 has two traditional guides with the same km: the route takes HVU429, and the fare check compares HVU766.
- A vehicle type without a current rate in `data/fares.json` gives no fare. Today that is non-aircon modern.

## The rates

`pnpm data:fares exclude/docs/data-sources/traditional-puj-fares.json exclude/docs/data-sources/aircon-modern-puj-fares.json` rewrites `data/fares.json` from all the transcribed fare tables. Name every table each time, because the script writes only the ones it is given.

- It leaves out a computed table, and a rate with no start date.
- A rate in `PROVISIONAL` in `scripts/build-fares.mts` gets a Provisional mark. The aircon modern rate stays there until a person finds the same guide on https://ltfrb.gov.ph/fare-rates/.

## The fare check

Run `pnpm data:fares-check exclude/docs/data-sources` after the stops or the rate change. It writes nothing, takes about a second, and exits with 1 when a route has a problem. For each route it checks:

- The guide: the km of each landmark, and each printed fare at the rate printed on the same guide. The 2022 rate is read from the guide each time and never goes into `data/fares.json`.
- The other guides of the route, such as the one for aircon modern jeepneys. A guide that lists other landmarks is named and not compared.
- The current rate: both fares for each pair of landmarks, by the exact km, once for each vehicle type of the route that has a rate. A trip that goes the wrong way has no fare in the app, so it is only counted.
- The five trips: that each one is a ride in the app with the km written down. It prints the km, both fares and the page of each trip for each vehicle type.

Then run `pnpm data:trips-check`, or `pnpm data:trips-check <n>` for one route. It opens the page of each of the five trips in Chromium at a phone size, and compares what the screen shows with the same numbers:

- the km
- the regular and the discounted fare, which show together, each with 2 decimals
- the rate that the fares come from, and the Provisional tag only while the rate is provisional

It prints one line for each trip, and exits with 1 on any difference or an error on the page. It saves a screenshot of each page to `exclude/drafts/route-<n>-trips/`, for the final check. It builds the app with the routes in preview into its own folder, `.next-trips-check`, and starts it on a free port, which takes about a minute and a half. At the end it removes that folder, and the build in `.next` stays as it was. Before it builds, it stops with a message when the disk has less than 1.5 GiB free. To use a preview that is already running, give its address with `--url http://localhost:3000`. A plain `pnpm dev` does not show the routes that are not complete. The first time, install the browser with `pnpm exec playwright install chromium`.

The five trips are in `scripts/five-trips.mts`. Do not change them when the rate changes: only their km are written down, and the script works out the fares.

The tests run the route builder and the fare check on a copy of `data/`, with the printed rows of every guide in `GUIDES` in `scripts/fare-guides.fixture.ts`. A new route copies its guides' rows there, at the file and page of `GUIDE_ROUTES`. If a guide is missing, the route builder stops with "no guide" in the tests, and a test names the guide. The route counts and each route's downtown end come from `data/`, so no test needs a hand edit.

The fares that the guides print wrong are in `KNOWN_PRINT_ERRORS` in `scripts/guide-fares.mts`. The script shows them, and they do not make it fail. Add one only after you look at the guide itself.

## Pitfalls

- The route plan does not say if a length is the whole loop or one way. `pnpm data:status` warns when it is too short for the loop. If a person decides that it is one way, set `planLengthOneWay` (ADR 0030). Take ride km from the fare guide, never from this length.
- The public OSRM server times out over IPv6. The `data:trace` command already passes `--dns-result-order=ipv4first` to Node.
- Overpass, the public OpenStreetMap query service, is often down on every mirror. Street names come from the map tiles in `public/map/tacloban.pmtiles` instead. Only `data:areas` uses Overpass, and its saved file keeps later runs repeatable.
- The scripts run in Node directly. A script that imports `lib/` registers `scripts/lib-imports.mts` first and runs with `--experimental-transform-types`, as `data-status.mts` does. Scripts import each other's `.mts` files with the extension, as `./guide-places.mts`.
- Place IDs for guide landmarks come from `guide-places.mts`, so the route builder and the pin drafts always agree. Add a new spelling of a known place there.
- One spelling can name two places. Routes 10 and 12 print "Sto Niño St Junction" for route 7's corner, and route 3 prints it for another corner. Give that route its own place ID in its `GUIDE_ROUTES` entry: `placeIds: { "Sto Niño St Junction": "<its own ID>" }`. That spelling then gets the route's own ID on this route only. The other routes keep the ID from `guide-places.mts`. `pnpm data:routes`, `pnpm data:draft-pins` and `pnpm data:fares-check` all read it. The route's own place gets a draft pin like any other landmark.
- A pins file in `exclude/docs/data-sources/` counts only when its route is in `GUIDE_ROUTES`. Route 11's pins file is not read until route 11 is built, so a route that shares its places drafts its own pins for them (#77).
