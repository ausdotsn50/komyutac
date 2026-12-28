// The line checks T8, T10 and T11 (lineProblems in lib/route-line.ts) on the
// road of a route as its proposed streets and places draw it, before the
// route is built (docs/route-data-sop.md, step 1). scripts/preflight.mts
// runs it. It reads and writes no file.
import { lineProblems, roadSequence } from "../lib/route-line";
import type { Place, Route, RouteLine } from "../lib/schema";
import { km } from "../lib/types";
import { guideLoop, type LoopGuide } from "./guide-loop.mts";
import type { GuideRoute } from "./guide-routes.mts";
import { drawRoad, type Position, type Road } from "./route-road.mts";
import { passedPlaces, type StreetNames } from "./route-streets.mts";

export type PreflightInput = {
  /** The route's record from the route plan (LPTRP). */
  route: Route;
  /** Its entry in GUIDE_ROUTES, proposed or in the table. */
  entry: GuideRoute;
  /** The first guide of the entry, which gives the stops and km. */
  guide: LoopGuide;
  /** Its STREETS entry: the map's names for each street of the route plan. */
  streetNames: StreetNames;
  /** Where the places of the route plan are, such as the terminal. */
  places: Readonly<Record<string, Position>>;
  /** The roads of the street map. */
  roads: readonly Road[];
  /** The places that already have a pin, of any route. */
  pins: readonly Place[];
};

export type LineCheck = {
  test: "T8" | "T10" | "T11";
  /**
   * "not checked" only for T11, when fewer than two stops have a pinned
   * landmark: no stretch has a pin at both ends. The build checks it again.
   */
  result: "passed" | "failed" | "not checked";
  /** What fails, one line each, without the test's name. */
  problems: string[];
};

export type Preflight = {
  /** The length of the drawn road. */
  lengthKm: number;
  /** The guide's total of its two directions. */
  circuitKm: number;
  /** How many of the guide's landmarks have a pin, of how many. */
  landmarks: { pinned: number; all: number };
  checks: LineCheck[];
};

/**
 * Draws the route's road along its proposed streets, from its terminal and
 * back, and runs T8, T10 and T11 on it against the route plan and the guide.
 * T11 compares the stretches between the landmarks that already have a pin,
 * and is not checked when fewer than two stops have one.
 * A landmark with no pin is left out: its stand-in pins depend on the pins
 * that research has yet to propose. Throws when the guide makes no loop or
 * the road can't be drawn.
 */
export function preflight({
  route,
  entry,
  guide,
  streetNames,
  places,
  roads,
  pins,
}: PreflightInput): Preflight {
  const loop = guideLoop(
    guide,
    entry.inbound,
    route.lptrp_no,
    entry.placeIds,
    entry.leftOut,
  );
  if (!loop) {
    throw new Error(
      `The fare guide (plate ${guide.plate}) has no two directions that make one loop from direction ${entry.inbound}`,
    );
  }
  // The route as pnpm data:routes would write it from this entry.
  const built: Route = {
    ...route,
    circuit_km: km(loop.circuitKm),
    plan_length_one_way: entry.planLengthOneWay,
    plan_decides: entry.planDecides,
    terminal_road: entry.terminalRoad,
    short_stretches: (entry.shortStretches ?? []).map(
      ({ fromKm, toKm, roadKm }) => ({
        from_km: km(fromKm),
        to_km: km(toKm),
        road_km: km(roadKm),
      }),
    ),
    same_roads: entry.sameRoads ?? [],
    crossed_streets: entry.crossedStreets ?? [],
    passed_places: passedPlaces(route.street_sequence, places),
  };
  const { coordinates, streets } = drawRoad(roadSequence(built), {
    roads,
    streetNames,
    places,
  });
  const line: RouteLine = {
    type: "Feature",
    properties: {
      lptrp_no: route.lptrp_no,
      path_source: "router_guess",
      path_confidence: "router_guess",
      streets: streets.map(({ lptrp_name, osm_name, from_km, to_km }) => ({
        lptrp_name,
        osm_name,
        from_km: km(from_km),
        to_km: km(to_km),
      })),
    },
    geometry: { type: "LineString", coordinates },
  };

  const pinned = new Set(
    pins.flatMap((place) => (place.coords ? [place.id] : [])),
  );
  const landmarks = new Set(loop.stops.map((stop) => stop.place_id));
  const pinnedStops = loop.stops
    .filter((stop) => pinned.has(stop.place_id))
    .map((stop) => ({ ...stop, chainage_km: km(stop.chainage_km) }));
  const problems = lineProblems(built, line, pinnedStops, pins);
  // T9 can fail only when T8 does: both compare the same streets in order.
  const checks = (["T8", "T10", "T11"] as const).map((test): LineCheck => {
    const own = problems
      .filter((problem) => problem.startsWith(`${test}: `))
      .map((problem) => problem.slice(test.length + 2));
    const result =
      own.length > 0
        ? "failed"
        : test === "T11" && pinnedStops.length < 2
          ? "not checked"
          : "passed";
    return { test, result, problems: own };
  });
  return {
    lengthKm: streets.at(-1)!.to_km,
    circuitKm: loop.circuitKm,
    landmarks: {
      pinned: [...landmarks].filter((id) => pinned.has(id)).length,
      all: landmarks.size,
    },
    checks,
  };
}
