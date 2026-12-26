// Builds every LPTRP route into data/routes.json, and the stops and places of
// the routes with a fare guide into data/places.json and data/route-stops.json,
// from:
//   - the LPTRP (LTFRB MC 2024-035): all 20 routes' structure, as street lists
//   - the LTFRB fare guides (fare-matrices/guides.json, ADR 0017): each
//     route's landmarks and their km
//   - the pins of each route's landmarks
//
//   pnpm data:routes <folder holding the source files>
//
// Every route is listed and has a page with its LPTRP facts.
// Routes in GUIDE_ROUTES take their landmarks and km from their LTFRB fare
// guide. Their pins come from route-<n>-pins.geojson (placed or accepted by
// eye) and, for the rest, route-<n>-pins.draft.geojson (placed by a script,
// ADR 0018), which keep the route out of production until accepted. The pins
// files of routes outside GUIDE_ROUTES are not read. The
// landmark lists, route-<n>-landmarks.json, must give each accepted pin a
// source, and a landmark that is "not found" there gets no pin and doesn't
// hold its route back. No source goes into data/. Each route's line comes from
// pnpm data:trace, not from here. It rewrites these files whole.
// lib/dataset.ts checks the result on every build and test run.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { outboundStartKm } from "./guide-loop.mts";
import { guidePlaceId } from "./guide-places.mts";
import {
  landmarkResults,
  listProblems,
  pinProblems,
  readLandmarkLists,
} from "./landmark-list.mts";

const LPTRP_FILE = "lptrp-2024-035-routes.json";

const LPTRP_ROUTES = 20;
const LPTRP_NO = 7;

// Other names a place goes by, so later guides can be matched to it.
const NAMES_SEEN: Record<string, string[]> = {
  // "Robinsons South" is the LPTRP's name for it (routes 9 and 19).
  "robinsons-south": ["Robinsons South", "Robinsons Tacloban"],
};

// ADR 0017: the LTFRB fare guides each route takes (their file and page in
// guides.json), one for each vehicle type, and which of the first guide's two
// printed directions runs from the terminal to downtown. The first guide
// gives the stops and km. Every other guide must list the same landmarks at
// the same km, or the script stops: a person decides what the route takes.
// Route 7 has two traditional guides with the same landmarks and km
// (HVU429 and HVU766); it takes the first, and the fare check compares the
// other.
//
// A short stretch (ADR 0026) is where the guide gives more km than the LPTRP's
// streets hold, from one landmark to a later one, and no pin can fix it. It
// names the chainage of both ends (`toKm` can be the circuit, where the loop
// closes) and `roadKm`, the km of the LPTRP's streets between them. T11 then
// compares that stretch with `roadKm`, and the route gets a flag. Name one
// only when the sources disagree, never to pass a check.
//
// A same road (ADR 0027) is a list of LPTRP street names that are one road
// on the map, first name first: route 1's "Luzon Avenue Extension", "Entrance
// Road" and "Kassel City Entrance Road" are one Luzon Avenue. A crossed street
// is a listing that the line only crosses at a junction: `nth` counts the
// street's listings between the terminals, from 1. The line checks take both
// as written, and the route gets a flag for each. Name one only where the map
// shows it, never to pass a check.
const GUIDES_FILE = "fare-matrices/guides.json";
type ShortStretch = { fromKm: number; toKm: number; roadKm: number };
type CrossedStreet = { street: string; nth: number };
const GUIDE_ROUTES: Record<
  number,
  {
    guides: { file: string; page: number }[];
    inbound: 0 | 1;
    shortStretches?: ShortStretch[];
    sameRoads?: string[][];
    crossedStreets?: CrossedStreet[];
  }
> = {
  // Both guides print the same landmarks and km ("Abucay to Kassel").
  1: {
    guides: [
      { file: "traditional", page: 24 },
      { file: "modern", page: 8 },
    ],
    inbound: 1,
    // The way back from JE Mondejar College to Kassel City: 3 km in the
    // guide, against about 1.73 km on the LPTRP's streets. Accepted for
    // acceptance testing on 2026-12-25 (#81).
    shortStretches: [{ fromKm: 9, toKm: 12, roadKm: 1.73 }],
    // OpenStreetMap names this whole road Luzon Avenue.
    sameRoads: [
      ["Luzon Avenue Extension", "Entrance Road", "Kassel City Entrance Road"],
    ],
    // On the way out, the line only crosses Montilla Street from Luzon
    // Avenue Extension to Entrance Road, which are one road. On the way in,
    // it only passes the Naga-Naga Rotonda (the LPTRP's Naga-naga Highway) at
    // one node, where Maharlika Highway meets the ring and Anibong Road
    // leaves it.
    crossedStreets: [
      { street: "Montilla Street", nth: 1 },
      { street: "Naga-naga Highway", nth: 1 },
    ],
  },
  7: {
    guides: [
      { file: "traditional", page: 1 },
      { file: "modern", page: 18 },
    ],
    inbound: 1,
  },
  8: {
    guides: [
      { file: "traditional", page: 3 },
      { file: "modern", page: 9 },
    ],
    inbound: 1,
  },
  9: { guides: [{ file: "traditional", page: 26 }], inbound: 1 },
  10: { guides: [{ file: "traditional", page: 22 }], inbound: 1 },
  // LTFRB has two pairs of guides for route 12. They differ only at km 6 of
  // the way out. The "V&G (Phase 3 & 6)" pair puts it at the corner of Doña
  // Gorgonia Avenue and Caimito Street, both on the LPTRP's streets. The
  // "V&G (Phase 2 & 3)" pair (traditional p. 13, modern p. 6) puts it at the
  // corner of Santan and Palmera Streets, which are not (ADR 0021).
  12: {
    guides: [
      { file: "traditional", page: 14 },
      { file: "modern", page: 5 },
    ],
    inbound: 1,
    // Accepted for acceptance testing on 2026-12-25 (#81): Hotel Estrella
    // (km 5) to Savemore (km 7) on the way in, and the corner of Doña
    // Gorgonia Avenue and Caimito Street (km 13) back to Melon St. (km 14).
    shortStretches: [
      { fromKm: 5, toKm: 7, roadKm: 1.57 },
      { fromKm: 13, toKm: 14, roadKm: 0.69 },
    ],
    // OpenStreetMap has one Doña Gorgonia Avenue from Caimito Street to
    // Calanipawan Road, and one Don Julio Street, which the LPTRP calls
    // "V&G Don Julio Street" on the way back.
    sameRoads: [
      ["Doña Gorgonia Avenue Extension", "Doña Gorgonia Avenue"],
      ["Don Julio Street", "V&G Don Julio Street"],
    ],
  },
};

const VEHICLE_CLASSES = new Set([
  "traditional_puj",
  "aircon_modern_puj",
  "non_aircon_modern_puj",
]);

type LptrpRoute = {
  lptrp_no: number;
  /** "r07-marasbaras": the slug, after the route number. */
  id: string;
  name: string;
  mode: string;
  authorized_units: number;
  official_length_km: number;
  sequence: { name: string }[];
  /** Notes made while transcribing the LPTRP, not the LTFRB's words. */
  flags?: string[];
};

type Direction = "inbound" | "outbound";

type Pins = {
  features: {
    properties: { id?: unknown };
    geometry: { type: string; coordinates: unknown[] };
  }[];
};

const folder = process.argv[2];
if (!folder) {
  console.error("Usage: pnpm data:routes <folder holding the source files>");
  process.exit(1);
}

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(path.join(folder, file), "utf8"));

// Everything wrong is collected, then reported at once, before anything is written.
const problems: string[] = [];

// --- The routes, from the LPTRP ---

const lptrpRoutes = (readJson(LPTRP_FILE) as { routes: LptrpRoute[] }).routes;

// All of the circuit's routes, numbered 1 to 20 in order, each ID starting
// with its own number ("r07-").
if (lptrpRoutes.length !== LPTRP_ROUTES) {
  problems.push(
    `${LPTRP_FILE} has ${lptrpRoutes.length} routes, not ${LPTRP_ROUTES}`,
  );
}
lptrpRoutes.forEach((route, i) => {
  if (route.lptrp_no !== i + 1) {
    problems.push(`route ${i + 1} is numbered ${route.lptrp_no}`);
  }
  const prefix = `r${String(route.lptrp_no).padStart(2, "0")}-`;
  if (!route.id.startsWith(prefix)) {
    problems.push(
      `route ${route.lptrp_no}'s ID "${route.id}" isn't "${prefix}…"`,
    );
  }
});

// --- Routes from the LTFRB fare guides (ADR 0017) ---

type GuideRow = { km: number; landmark: string };
type Guide = {
  file: string;
  page: number;
  vehicle_class: string;
  plate: string | null;
  case_no: string | null;
  lptrp_no: number | null;
  directions: { printed_name: string; rows: GuideRow[] }[];
};
type GuideStop = {
  lptrp_no: number;
  place_id: string;
  chainage_km: number;
  printed_direction: Direction;
  printed_km: number;
  matrix_plate: string;
};
type PinSource = "manual" | "draft";

const guides = (readJson(GUIDES_FILE) as { guides: Guide[] }).guides;
const guideRoutes = new Map<
  number,
  {
    /** The guide that gives the stops and km. */
    guide: Guide;
    /** All guides of the route, the first one included. */
    guides: Guide[];
    circuitKm: number;
    stops: GuideStop[];
  }
>();
// Route 7's places under its guide's spelling. They keep only that name, as
// they did when route 7 came from the photo of the same sticker.
const names = new Map<string, string>();
// The other routes' places: each one's name and other spellings, in the order
// first seen.
const guideNames = new Map<string, Set<string>>();

/**
 * A guide's two directions as one loop from km 0, the start of `inbound`.
 * Undefined when the guide has no such direction, or when outbound doesn't
 * pass where inbound ends.
 */
function guideLoop(
  guide: Guide,
  inbound: number,
  lptrpNo: number,
): { circuitKm: number; stops: GuideStop[] } | undefined {
  const inRows = guide.directions[inbound]?.rows ?? [];
  const outRows = guide.directions[1 - inbound]?.rows ?? [];
  if (inRows.length === 0 || outRows.length === 0) return undefined;
  // Inbound starts at the LPTRP terminal end, which is km 0 of the loop.
  // Outbound starts where inbound ends, or before it where the two overlap
  // downtown (ADR 0028).
  const outStart = outboundStartKm(inRows, outRows);
  if (outStart === undefined) return undefined;
  const circuitKm = Number((outStart + outRows.at(-1)!.km).toFixed(3));
  const stops: GuideStop[] = [];
  for (const [direction, rows] of [
    ["inbound", inRows],
    ["outbound", outRows],
  ] as const) {
    const start = direction === "inbound" ? 0 : outStart;
    // A direction's last row is a row of the other direction: a terminal is
    // printed twice, and the stop keeps the other direction's row. Where the
    // two overlap downtown, that row is not km 0 (route 3's Savemore).
    for (const row of rows.slice(0, -1)) {
      stops.push({
        lptrp_no: lptrpNo,
        place_id: guidePlaceId(row.landmark.normalize("NFC")),
        chainage_km: Number(((start + row.km) % circuitKm).toFixed(3)),
        printed_direction: direction,
        printed_km: row.km,
        matrix_plate: guide.plate ?? "",
      });
    }
  }
  stops.sort((a, b) => a.chainage_km - b.chainage_km);
  return { circuitKm, stops };
}

/** "Savemore at km 7 (outbound)", to name a stop in a problem. */
const stopWords = (stop: GuideStop) =>
  `${stop.place_id} at km ${stop.chainage_km} (${stop.printed_direction})`;

for (const [no, config] of Object.entries(GUIDE_ROUTES)) {
  const lptrpNo = Number(no);
  const routeGuides: Guide[] = [];
  for (const { file, page } of config.guides) {
    const where = `guide ${file} p. ${page}`;
    const guide = guides.find(
      (candidate) => candidate.file === file && candidate.page === page,
    );
    if (!guide) {
      problems.push(`route ${lptrpNo}: no ${where}`);
      continue;
    }
    if (guide.lptrp_no !== lptrpNo) {
      problems.push(
        `route ${lptrpNo}: ${where} is matched to route ${guide.lptrp_no}`,
      );
    }
    if (!VEHICLE_CLASSES.has(guide.vehicle_class)) {
      problems.push(
        `route ${lptrpNo}: ${where} is a ${guide.vehicle_class} guide, not a vehicle type with a rate`,
      );
    }
    if (!guide.plate || !guide.case_no) {
      problems.push(
        `route ${lptrpNo}: ${where} prints no plate or no case number`,
      );
    }
    if (
      routeGuides.some((other) => other.vehicle_class === guide.vehicle_class)
    ) {
      problems.push(
        `route ${lptrpNo}: ${where} is a second ${guide.vehicle_class} guide; keep one guide for each vehicle type`,
      );
    }
    routeGuides.push(guide);
  }
  const [guide, ...others] = routeGuides;
  if (!guide) continue;

  const inRows = guide.directions[config.inbound]?.rows ?? [];
  const outRows = guide.directions[1 - config.inbound]?.rows ?? [];
  // The two directions make one loop: outbound passes where inbound ends,
  // usually at its start (ADR 0028), and ends where inbound starts.
  const passesEnd =
    inRows.length === 0 || outboundStartKm(inRows, outRows) !== undefined;
  if (!passesEnd) {
    problems.push(`route ${lptrpNo}: outbound doesn't pass where inbound ends`);
  }
  if (outRows.at(-1)?.landmark !== inRows[0]?.landmark) {
    problems.push(
      `route ${lptrpNo}: outbound doesn't end where inbound starts`,
    );
  }
  const loop = guideLoop(guide, config.inbound, lptrpNo);
  if (!loop) {
    // Already a problem above when outbound misses where inbound ends.
    if (passesEnd) {
      problems.push(
        `route ${lptrpNo}: guide ${guide.plate} has no two directions`,
      );
    }
    continue;
  }
  // As the stops: a direction's last row is a row of the other direction.
  for (const row of [...inRows.slice(0, -1), ...outRows.slice(0, -1)]) {
    const landmark = row.landmark.normalize("NFC");
    const placeId = guidePlaceId(landmark);
    if (lptrpNo === LPTRP_NO) {
      names.set(placeId, landmark);
      // A route numbered below 7 is built first and may have listed it.
      guideNames.delete(placeId);
    } else if (!names.has(placeId)) {
      const seen = guideNames.get(placeId) ?? new Set<string>();
      seen.add(landmark);
      guideNames.set(placeId, seen);
    }
  }

  // The other guides, such as the one for another vehicle type, share the
  // first guide's stops: each must give every landmark the same km.
  const startId = guidePlaceId((inRows[0]?.landmark ?? "").normalize("NFC"));
  for (const other of others) {
    const otherInbound = other.directions.findIndex(
      ({ rows }) =>
        rows[0] && guidePlaceId(rows[0].landmark.normalize("NFC")) === startId,
    );
    const otherLoop =
      otherInbound === -1 ? undefined : guideLoop(other, otherInbound, lptrpNo);
    const name = `route ${lptrpNo}: guide ${other.plate} (${other.vehicle_class})`;
    if (!otherLoop) {
      problems.push(`${name} has no direction that starts at ${startId}`);
      continue;
    }
    const words = (stops: GuideStop[]) => stops.map(stopWords);
    const mine = words(loop.stops);
    const theirs = words(otherLoop.stops);
    const onlyMine = mine.filter((stop) => !theirs.includes(stop));
    const onlyTheirs = theirs.filter((stop) => !mine.includes(stop));
    if (onlyMine.length > 0 || onlyTheirs.length > 0) {
      problems.push(
        `${name} differs from guide ${guide.plate}: it has ${onlyTheirs.join(", ") || "nothing more"}, and not ${onlyMine.join(", ") || "anything less"}. A person decides which the route takes.`,
      );
    }
  }

  guideRoutes.set(lptrpNo, {
    guide,
    guides: routeGuides,
    circuitKm: loop.circuitKm,
    stops: loop.stops,
  });
}

// --- The landmark lists: what happened to each landmark (ADR 0018) ---

const { lists: landmarkLists, problems: listFileProblems } =
  readLandmarkLists(folder);
const { results: landmarkResult, problems: disagreements } =
  landmarkResults(landmarkLists);
problems.push(...listFileProblems, ...disagreements);
for (const [lptrpNo, { stops: routeStops }] of guideRoutes) {
  // Each direction starts at one end of the route.
  const endOf = (direction: Direction) =>
    routeStops.find(
      (stop) => stop.printed_direction === direction && stop.printed_km === 0,
    )?.place_id ?? "";
  problems.push(
    ...listProblems(
      {
        lptrp_no: lptrpNo,
        terminal: endOf("inbound"),
        downtownEnd: endOf("outbound"),
        landmarks: routeStops.map((stop) => stop.place_id),
      },
      landmarkLists,
      landmarkResult,
    ),
  );
}
const isNotFound = (id: string) =>
  landmarkResult.get(id)?.state === "not found";

// --- Pins: accepted ones first, then drafts ---

// Only the pins files of the routes in GUIDE_ROUTES. The pins of another
// route wait until that route is built, so they never count as accepted for
// a route that shares their places (#77). The accepted pins of all these
// routes are read before any draft, so a draft never wins over an accepted
// pin of a route with a higher number.
const coords = new Map<
  string,
  { lat: number; lng: number; source: PinSource }
>();
for (const source of ["manual", "draft"] as const) {
  for (const lptrpNo of guideRoutes.keys()) {
    const placesOfRoute = new Set(
      guideRoutes.get(lptrpNo)?.stops.map((stop) => stop.place_id),
    );
    const file =
      source === "manual"
        ? `route-${lptrpNo}-pins.geojson`
        : `route-${lptrpNo}-pins.draft.geojson`;
    if (!existsSync(path.join(folder, file))) continue;
    const features = (readJson(file) as Pins).features;
    const seen = new Set<string>();
    features.forEach((feature, i) => {
      const id = feature.properties.id;
      const [lng, lat] = feature.geometry.coordinates;
      if (typeof id !== "string") {
        problems.push(`${file} pin ${i} has no id`);
      } else if (
        feature.geometry.type !== "Point" ||
        typeof lng !== "number" ||
        typeof lat !== "number"
      ) {
        problems.push(
          `${file} pin ${i}: "${id}" has no longitude and latitude`,
        );
      } else if (source === "manual" && seen.has(id)) {
        problems.push(`${file} pin ${i}: "${id}" is pinned twice`);
      } else if (
        source === "manual" &&
        placesOfRoute.size > 0 &&
        !placesOfRoute.has(id)
      ) {
        problems.push(
          `${file} pin ${i}: "${id}" is not one of route ${lptrpNo}'s places`,
        );
      } else if (source === "draft" && isNotFound(id)) {
        // A draft from before the landmark was looked for.
      } else if (!coords.has(id)) {
        // A pin placed or accepted by eye is never replaced by a draft.
        coords.set(id, { lat, lng, source });
      }
      if (typeof id === "string") seen.add(id);
    });
  }
}

problems.push(
  ...pinProblems(
    new Map(
      [...names.keys(), ...guideNames.keys()].map((id) => [
        id,
        coords.get(id)?.source,
      ]),
    ),
    landmarkResult,
  ),
);

if (problems.length > 0) {
  console.error(
    `Nothing written. ${problems.length} problem(s):\n- ${problems.join("\n- ")}`,
  );
  process.exit(1);
}

// --- Write the three files ---

// Each landmark's record on the map, confirmed by eye: a link only. Our pin
// stays the reference, since the guide km belongs to it. `pnpm data:places`
// lists the candidates. Some landmarks have no
// record to link to yet. A linked landmark shows under the map's name.
const OSM_IDS: Record<string, string> = {
  nia: "way/100451173",
  "robinsons-south": "relation/16820706",
  "redemptorist-church": "node/11168504634",
  "sto-nino-church": "way/65160929",
  savemore: "node/3836785861",
  "new-bus-terminal": "way/105270169",
  "st-pauls-hospital": "way/118819354",
  "plaza-rizal": "way/201866819",
};

const places = [
  ...[...names].map(([id, name]) => ({
    id,
    name,
    names_seen: NAMES_SEEN[id] ?? [],
    coords: coords.get(id),
    osm_id: OSM_IDS[id],
  })),
  // The guide routes' own places, under the guide's first spelling.
  ...[...guideNames].map(([id, spellings]) => {
    const [name = id, ...others] = spellings;
    return {
      id,
      name,
      names_seen: [...others, ...(NAMES_SEEN[id] ?? [])],
      coords: coords.get(id),
      osm_id: OSM_IDS[id],
    };
  }),
];

// One record per LPTRP route, keys in the same order for every route. What
// only a fare guide can tell (circuit, fare class, franchise cases) is left
// out for a route without one, which JSON drops when undefined.
const routeRecord = (entry: LptrpRoute) => {
  const fromGuide = guideRoutes.get(entry.lptrp_no);
  if (fromGuide) return guideRouteRecord(entry, fromGuide);
  const streets = entry.sequence.map((item) => item.name);
  const first = streets[0];
  const last = streets.at(-1);
  return {
    lptrp_no: entry.lptrp_no,
    name: entry.name,
    slug: entry.id.replace(/^r\d{2}-/, ""),
    lptrp_mode: entry.mode,
    authorized_units: entry.authorized_units,
    official_length_km: entry.official_length_km,
    street_sequence: streets,
    circuit_km: undefined,
    fare_guides: [],
    // Notes and differences from the LPTRP, in words. Never fixed silently.
    flags: [
      ...(entry.flags ?? []).map((flag) => `LPTRP transcription: ${flag}`),
      // Each route is a loop; where the LPTRP doesn't close it (route 1),
      // it's kept as written. The quotes let the schema check both ends.
      ...(first === last
        ? []
        : [
            `The LPTRP's street sequence starts at "${first}" and ends at "${last}"; kept as written.`,
          ]),
    ],
  };
};

// A route from its fare guides (ADR 0017): each guide proves its vehicle
// type, and the first guide's out and back km make the circuit.
function guideRouteRecord(
  entry: LptrpRoute,
  {
    guide,
    guides: routeGuides,
    circuitKm: guideCircuitKm,
  }: { guide: Guide; guides: Guide[]; circuitKm: number },
) {
  const streets = entry.sequence.map((item) => item.name);
  const first = streets[0];
  const last = streets.at(-1);
  const official = entry.official_length_km;
  const shortStretches = GUIDE_ROUTES[entry.lptrp_no]?.shortStretches ?? [];
  const sameRoads = GUIDE_ROUTES[entry.lptrp_no]?.sameRoads ?? [];
  const crossedStreets = GUIDE_ROUTES[entry.lptrp_no]?.crossedStreets ?? [];
  const quoted = (names: string[]) =>
    names
      .map((name, i) => `${i === names.length - 1 ? "and " : ""}"${name}"`)
      .join(names.length > 2 ? ", " : " ");
  return {
    lptrp_no: entry.lptrp_no,
    name: entry.name,
    slug: entry.id.replace(/^r\d{2}-/, ""),
    lptrp_mode: entry.mode,
    authorized_units: entry.authorized_units,
    official_length_km: official,
    street_sequence: streets,
    circuit_km: guideCircuitKm,
    fare_guides: routeGuides.map((each) => ({
      vehicle_class: each.vehicle_class,
      plate: each.plate,
      case_no: each.case_no,
    })),
    flags: [
      ...(entry.flags ?? []).map((flag) => `LPTRP transcription: ${flag}`),
      ...(first === last
        ? []
        : [
            `The LPTRP's street sequence starts at "${first}" and ends at "${last}"; kept as written.`,
          ]),
      ...(guideCircuitKm !== official
        ? [
            `The LTFRB fare guide (plate ${guide.plate}) gives a ${guideCircuitKm} km circuit; the LPTRP gives ${official} km.`,
          ]
        : []),
      ...shortStretches.map(
        ({ fromKm, toKm, roadKm }) =>
          `The LTFRB fare guide (plate ${guide.plate}) gives ${Number((toKm - fromKm).toFixed(3))} km from km ${fromKm} to km ${toKm}; the LPTRP's streets give ${roadKm} km. The guide's km and fares are kept as printed (ADR 0026).`,
      ),
      ...sameRoads.map(
        (names) =>
          `The LPTRP names one road on the map ${quoted(names)}. The line checks take them as one street (ADR 0027).`,
      ),
      ...crossedStreets.map(
        ({ street, nth }) =>
          `The line only crosses "${street}" where the LPTRP lists it for the ${ordinal(nth)} time. T8 leaves that listing out (ADR 0027).`,
      ),
    ],
    // Left out when there are none, so other routes' records don't change.
    short_stretches:
      shortStretches.length > 0
        ? shortStretches.map(({ fromKm, toKm, roadKm }) => ({
            from_km: fromKm,
            to_km: toKm,
            road_km: roadKm,
          }))
        : undefined,
    same_roads: sameRoads.length > 0 ? sameRoads : undefined,
    crossed_streets: crossedStreets.length > 0 ? crossedStreets : undefined,
  };
}

const ordinal = (n: number) =>
  ["first", "second", "third", "fourth"][n - 1] ?? `${n}th`;

const routes = lptrpRoutes.map(routeRecord);

const write = (file: string, records: unknown[]) =>
  writeFileSync(
    path.join(process.cwd(), "data", file),
    `${JSON.stringify(records, null, 2)}\n`,
  );

write("routes.json", routes);
write("places.json", places);
write(
  "route-stops.json",
  [...guideRoutes.keys()]
    .sort((a, b) => a - b)
    .flatMap((lptrpNo) => guideRoutes.get(lptrpNo)!.stops),
);

// The landmarks without a pin: looked for and not found, or not done yet.
const withoutPin = (ids: string[]) =>
  [
    ["not found", ids.filter(isNotFound)] as const,
    ["not pinned yet", ids.filter((id) => !isNotFound(id))] as const,
  ]
    .filter(([, some]) => some.length > 0)
    .map(([word, some]) => `, ${word}: ${some.join(", ")}`)
    .join("");

console.log(`Wrote ${routes.length} routes from the LPTRP.`);
for (const [
  lptrpNo,
  { guide, guides: routeGuides, circuitKm: guideCircuitKm, stops: guideStops },
] of guideRoutes) {
  const ids = new Set(guideStops.map((stop) => stop.place_id));
  const drafted = [...ids].filter(
    (id) => places.find((place) => place.id === id)?.coords?.source === "draft",
  );
  const unpinned = [...ids].filter(
    (id) => !places.find((place) => place.id === id)?.coords,
  );
  console.log(
    `Route ${lptrpNo} from guide ${guide.file} p. ${guide.page} (plate ${guide.plate}${
      routeGuides.length > 1
        ? `, and the same km on ${routeGuides
            .slice(1)
            .map((other) => `${other.plate} ${other.vehicle_class}`)
            .join(", ")}`
        : ""
    }): ${guideStops.length} stops, a ${guideCircuitKm} km circuit, ${drafted.length} draft pins${withoutPin(unpinned)}`,
  );
}
