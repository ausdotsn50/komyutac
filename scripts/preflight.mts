// Runs the line checks T8, T10 and T11 on the proposed streets of a route,
// before the route is built (docs/route-data-sop.md, step 1). It draws the
// road in memory along the streets of the route plan, as pnpm data:draw-road
// does, and compares it with the route plan and the route's first fare guide.
//
//   pnpm data:preflight <lptrp_no> [<draft.json>]
//   pnpm data:preflight 7
//   pnpm data:preflight 4 exclude/drafts/route-4-preflight.json
//
// Without a draft, the route's streets and places come from STREETS and
// PLACES in scripts/route-streets.mts, and its guide from GUIDE_ROUTES in
// scripts/guide-routes.mts. A draft is a JSON file in exclude/drafts/ with the
// route's proposed entries, so research can run this without changing
// scripts/:
//
//   {
//     "STREETS": { "Real Street": [], "Sabang Road": ["Mendiola Boulevard"] },
//     "PLACES": { "Cabalawan": [124.957828, 11.298307] },
//     "GUIDE_ROUTES": { "guides": [{ "file": "modern", "page": 2 }], "inbound": 1 }
//   }
//
// Each part has the shape of the route's entry in its table. The draft's
// STREETS and GUIDE_ROUTES replace the route's entries, and its PLACES are
// added to the table's. A part left out comes from the table.
//
// Reads the route plan and the pins from data/ through lib/data.ts, the guide
// from exclude/docs/data-sources/fare-matrices/guides.json, and the roads from
// public/map/tacloban.pmtiles. It writes nothing. It exits with 1 when a check
// fails or the road can't be drawn. T11 is not checked when fewer than two
// landmarks have a pin; that alone doesn't fail, and the build checks it.
import { readFileSync } from "node:fs";
import { register } from "node:module";
import path from "node:path";

import * as z from "zod";

import type { LoopGuide } from "./guide-loop.mts";
import { GUIDE_ROUTES, type GuideRoute } from "./guide-routes.mts";
import { PLACES, STREETS } from "./route-streets.mts";

register("./lib-imports.mts", import.meta.url);

const { routeRepository } = await import("../lib/data");
const { readRoads } = await import("./map-roads.mts");
const { preflight } = await import("./line-preflight.mts");

const GUIDES_FILE = "exclude/docs/data-sources/fare-matrices/guides.json";

const DraftSchema = z.strictObject({
  STREETS: z.record(z.string(), z.array(z.string())).optional(),
  PLACES: z.record(z.string(), z.tuple([z.number(), z.number()])).optional(),
  GUIDE_ROUTES: z
    .strictObject({
      guides: z
        .array(
          z.strictObject({
            file: z.string(),
            page: z.int(),
            noPlate: z.literal(true).optional(),
          }),
        )
        .min(1),
      inbound: z.union([z.literal(0), z.literal(1)]),
      planLengthOneWay: z.literal(true).optional(),
      planDecides: z.literal(true).optional(),
      terminalRoad: z.literal(true).optional(),
      leftOut: z.array(z.number()).optional(),
      shortStretches: z
        .array(
          z.strictObject({
            fromKm: z.number(),
            toKm: z.number(),
            roadKm: z.number(),
          }),
        )
        .optional(),
      sameRoads: z.array(z.array(z.string())).optional(),
      crossedStreets: z
        .array(z.strictObject({ street: z.string(), nth: z.int() }))
        .optional(),
      placeIds: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
});

const [lptrpArg, draftFile] = process.argv.slice(2);
const stop = (message: string): never => {
  console.error(message);
  process.exit(1);
};
if (!lptrpArg) {
  stop("Usage: pnpm data:preflight <lptrp_no> [<draft.json>]");
}
const lptrpNo = Number(lptrpArg);
const route =
  routeRepository
    .listRoutes({ includeIncomplete: true })
    .find((candidate) => candidate.lptrp_no === lptrpNo) ??
  stop(`No route ${lptrpArg} in data/routes.json`);

const draft = draftFile
  ? DraftSchema.safeParse(JSON.parse(readFileSync(draftFile, "utf8")))
  : undefined;
if (draft && !draft.success) {
  stop(`${draftFile} isn't a draft:\n${z.prettifyError(draft.error)}`);
}
const proposed = draft?.data ?? {};
const tableHint = (table: string, file: string) =>
  draftFile ? `${draftFile} or ${table} in ${file}` : `${table} in ${file}`;

const streetNames =
  proposed.STREETS ??
  STREETS[lptrpNo] ??
  stop(
    `Route ${lptrpNo} has no street names: add them to ${tableHint("STREETS", "scripts/route-streets.mts")}`,
  );
const entry: GuideRoute =
  proposed.GUIDE_ROUTES ??
  GUIDE_ROUTES[lptrpNo] ??
  stop(
    `Route ${lptrpNo} has no fare guide: add it to ${tableHint("GUIDE_ROUTES", "scripts/guide-routes.mts")}`,
  );
const { file, page } = entry.guides[0]!;
const { guides } = JSON.parse(readFileSync(GUIDES_FILE, "utf8")) as {
  guides: (LoopGuide & { file: string; page: number })[];
};
const guide =
  guides.find((each) => each.file === file && each.page === page) ??
  stop(`No guide ${file} p. ${page} in ${GUIDES_FILE}`);

let result: ReturnType<typeof preflight>;
try {
  result = preflight({
    route,
    entry,
    guide,
    streetNames,
    places: { ...PLACES, ...proposed.PLACES },
    roads: await readRoads(
      path.join(process.cwd(), "public/map/tacloban.pmtiles"),
    ),
    pins: routeRepository.places(),
  });
} catch (error) {
  stop(
    `Route ${lptrpNo}: the road can't be drawn. ${error instanceof Error ? error.message : String(error)}`,
  );
}
const { lengthKm, circuitKm, landmarks, checks } = result!;

// ---------- the report ----------

const PASSED = {
  T8: "the road runs the route plan's streets, in order",
  T10: "the road's length is within the limit",
  T11: "each stretch between pinned landmarks is within the limit",
};
console.log(`Route ${lptrpNo}, ${route.name}`);
console.log(`Streets and places: ${draftFile ?? "scripts/route-streets.mts"}`);
console.log(
  `Fare guide: ${file} p. ${page}, plate ${guide.plate ?? "not printed"}\n`,
);
console.log(
  `The road is ${lengthKm.toFixed(2)} km. The route plan gives ${route.official_length_km} km, and the fare guide ${circuitKm} km.`,
);
console.log(
  `${landmarks.pinned} of ${landmarks.all} landmarks ${landmarks.pinned === 1 ? "has" : "have"} a pin. T11 compares the stretches between them.\n`,
);
for (const { test, result: outcome, problems } of checks) {
  if (outcome === "passed") {
    console.log(`${test} passed: ${PASSED[test]}.`);
  } else if (outcome === "not checked") {
    console.log(
      `${test} not checked: fewer than two landmarks have a pin, so no stretch is compared.`,
    );
  } else {
    console.log(`${test} failed:`);
    for (const problem of problems) console.log(`  ${problem}`);
  }
}
const tests = (outcome: (typeof checks)[number]["result"]) =>
  checks.filter((check) => check.result === outcome).map(({ test }) => test);
const words = (names: string[]) =>
  names.length < 3
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const failed = tests("failed");
const notChecked = tests("not checked");
const unchecked =
  notChecked.length > 0 ? `; ${words(notChecked)} is not checked` : "";
// Only a failed check exits with 1: a check not done yet is done in the build.
if (failed.length > 0) {
  console.log(`\nRoute ${lptrpNo} is blocked on ${words(failed)}${unchecked}.`);
  process.exit(1);
}
console.log(`\nRoute ${lptrpNo} passes ${words(tests("passed"))}${unchecked}.`);
