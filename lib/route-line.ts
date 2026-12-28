// A route line (data/lines) checked against the route plan (LPTRP) and the
// fare guide, T8 to T11. A route only counts as complete when its line passes:
//   T8  its streets, in order, are the LPTRP's: names of one road count as one,
//       a listing the line only crosses is left out, the terminal's own
//       street may start and end it, and a place listed between the terminals
//       is a point it must pass, not a street
//   T9  the downtown loop runs once, one way, in the LPTRP's order
//   T10 its length is within 0.5 km of the closer of the two official lengths
//   T11 from each pinned landmark to the next, it is within 0.2 km of the guide,
//       and each landmark with no pin has a stand-in pin on it; a short
//       stretch the route names is within 0.2 km of the LPTRP's streets
// The limits are in ADR 0021, short stretches in ADR 0026, long ones in ADR
// 0032, same roads and
// crossed listings in ADR 0027, and places between the terminals in ADR 0029.
import { distanceKm, type LatLng } from "./geo";
import type {
  Place,
  Route,
  RouteLine,
  RouteStop,
  ShortStretch,
} from "./schema";
import { km, type Km } from "./types";

/** T8: an unlisted link longer than this means the line left the LPTRP streets. */
export const MAX_UNLISTED_KM = km(0.15);
/** T8: how far the line may stay from a place the LPTRP lists on the way. */
export const MAX_PASSED_PLACE_KM = km(0.05);
/** T10: how far the line's length may be from the closer official length. */
export const MAX_LENGTH_DIFFERENCE_KM = km(0.5);
/** T11: how far a stretch between two landmarks may be from the fare guide's. */
export const STRETCH_TOLERANCE_KM = km(0.2);

/** A distance to the metre, for messages: 20.1574 is 20.157. */
export const toMetre = (distance: number): Km =>
  km(Number(distance.toFixed(3)));

/**
 * How far a difference is over its limit, to the metre: 16.22 − 14.22 is
 * exactly 2 km here, whatever the floating point says. Undefined within it.
 */
export function kmOverLimit(difference: number, limit: Km): Km | undefined {
  const over = toMetre(difference - limit);
  return over > 0 ? over : undefined;
}

type Position = RouteLine["geometry"]["coordinates"][number];

const toLatLng = ([lng, lat]: Position): LatLng => ({ lat, lng });

/** The line's length, along every bend. */
export function lineLengthKm(line: RouteLine): Km {
  const points = line.geometry.coordinates;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distanceKm(toLatLng(points[i - 1]!), toLatLng(points[i]!));
  }
  return km(total);
}

/**
 * The km along the line of its point nearest to `pin`, looking only between
 * `fromKm` and `toKm`: a loop passes some places twice (Robinsons at km 2 and
 * km 12), and the window says which pass is meant. Undefined when the window
 * is off the line.
 */
export function kmAlongLine(
  line: RouteLine,
  pin: LatLng,
  fromKm: number,
  toKm: number,
): Km | undefined {
  // A flat projection around the pin, in km: accurate to well under a metre
  // over the few km a window covers.
  const kmPerLng = 111.32 * Math.cos((pin.lat * Math.PI) / 180);
  const kmPerLat = 110.574;
  const flat = ([lng, lat]: Position) => ({
    x: (lng - pin.lng) * kmPerLng,
    y: (lat - pin.lat) * kmPerLat,
  });

  const points = line.geometry.coordinates;
  let best: { offKm: number; along: number } | undefined;
  let startKm = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const segmentKm = distanceKm(toLatLng(a), toLatLng(b));
    const endKm = startKm + segmentKm;
    if (segmentKm > 0 && endKm >= fromKm && startKm <= toKm) {
      // How far along this segment (0 to 1) the window allows.
      const tMin = Math.max(0, (fromKm - startKm) / segmentKm);
      const tMax = Math.min(1, (toKm - startKm) / segmentKm);
      const p = flat(a);
      const q = flat(b);
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const t = Math.min(
        tMax,
        Math.max(tMin, -(p.x * dx + p.y * dy) / (dx * dx + dy * dy)),
      );
      const offKm = Math.hypot(p.x + t * dx, p.y + t * dy);
      if (!best || offKm < best.offKm) {
        best = { offKm, along: startKm + t * segmentKm };
      }
    }
    startKm = endKm;
  }
  return best && km(best.along);
}

/** How far past its km a stop is looked for while the line comes closer. */
const MAX_LOOK_AHEAD_KM = 2.5;

/** A pinned stop and where it sits along the line. */
export type StopOnLine = {
  stop: RouteStop;
  place: Place & { coords: NonNullable<Place["coords"]> };
  /** Km along the line; undefined when the stop isn't found near it. */
  lineKm: Km | undefined;
};

/**
 * Each pinned stop's place along the line, in chainage order. Each is looked
 * for within 1 km either side of where its chainage puts it, counting on from
 * the previous pinned stop's place on the line, so a place passed twice
 * (Robinsons at km 2 and km 12) is matched on the right pass even when the
 * stops between have no pin. The window grows while the line still comes closer. Stops without a pin are left out.
 */
export function stopsAlongLine(
  line: RouteLine,
  stops: readonly RouteStop[],
  places: readonly Place[],
): StopOnLine[] {
  const placesById = new Map(places.map((place) => [place.id, place]));
  const found: StopOnLine[] = [];
  let previous = { chainageKm: 0, lineKm: 0 };
  for (const stop of [...stops].sort((a, b) => a.chainage_km - b.chainage_km)) {
    const place = placesById.get(stop.place_id);
    const coords = place?.coords;
    if (!place || !coords) continue;
    const expectedKm =
      previous.lineKm + (stop.chainage_km - previous.chainageKm);
    const fromKm = Math.max(previous.lineKm, expectedKm - 1);
    let endKm = expectedKm + 1;
    let lineKm = kmAlongLine(line, coords, fromKm, endKm);
    // Nearest at the very end of the window: the line still comes closer, as
    // where a long stretch (ADR 0032) holds over 1 km more than the guide.
    while (
      lineKm !== undefined &&
      lineKm > endKm - 0.001 &&
      endKm < expectedKm + MAX_LOOK_AHEAD_KM
    ) {
      endKm += 0.25;
      lineKm = kmAlongLine(line, coords, fromKm, endKm);
    }
    found.push({ stop, place: { ...place, coords }, lineKm });
    if (lineKm !== undefined)
      previous = { chainageKm: stop.chainage_km, lineKm };
  }
  return found;
}

/** Longitude, latitude: a point of the line. */
type LngLat = [lng: number, lat: number];

/** The km along the line at each of its points. */
function vertexKms(line: RouteLine): number[] {
  const coords = line.geometry.coordinates;
  const vertexKm = [0];
  for (let i = 1; i < coords.length; i++) {
    vertexKm.push(
      vertexKm[i - 1]! +
        distanceKm(toLatLng(coords[i - 1]!), toLatLng(coords[i]!)),
    );
  }
  return vertexKm;
}

/** The point `along` km down the line, between its two nearest points. */
function pointAtKm(
  line: RouteLine,
  vertexKm: readonly number[],
  along: number,
): LngLat {
  const coords = line.geometry.coordinates;
  let i = 1;
  while (i < vertexKm.length - 1 && vertexKm[i]! < along) i++;
  const [aLng, aLat] = coords[i - 1]!;
  const [bLng, bLat] = coords[i]!;
  const span = vertexKm[i]! - vertexKm[i - 1]!;
  const t = span > 0 ? (along - vertexKm[i - 1]!) / span : 0;
  return [aLng + t * (bLng - aLng), aLat + t * (bLat - aLat)];
}

/**
 * A landmark with no pin, placed on the line by its km in the fare guide.
 * Used only to judge a wrong-way trip and its walk, and to end the stretch
 * of a ride the map draws: never saved, never on the map as a pin, never
 * used for a fare.
 */
export type StandInPin = {
  /** The landmark's place id, which trips look pins up by. */
  id: string;
  stop: RouteStop;
  lineKm: Km;
  coords: LatLng;
};

/**
 * A stand-in pin for each stop of a landmark with no pin: on the line between
 * the pinned landmarks either side, as far along as its km is between
 * theirs. Mikyu Mart (km 1) on route 7 goes halfway from NIA (km 0) to
 * Robinsons (km 2). Before the first pinned landmark or after the last, the
 * loop wraps past km 0. Empty when no landmark of the route is pinned.
 */
export function standInPins(
  line: RouteLine,
  stops: readonly RouteStop[],
  places: readonly Place[],
  circuitKm: number,
): StandInPin[] {
  const anchors = stopsAlongLine(line, stops, places).flatMap((found) =>
    found.lineKm === undefined
      ? []
      : [{ chainageKm: found.stop.chainage_km, lineKm: found.lineKm }],
  );
  const first = anchors[0];
  const last = anchors.at(-1);
  if (!first || !last) return [];
  const lengthKm = lineLengthKm(line);
  const vertexKm = vertexKms(line);
  const pinned = new Set(
    places.flatMap((place) => (place.coords ? [place.id] : [])),
  );

  return stops
    .filter((stop) => !pinned.has(stop.place_id))
    .map((stop) => {
      const atKm = stop.chainage_km;
      const before = anchors.findLast((a) => a.chainageKm <= atKm) ?? {
        chainageKm: last.chainageKm - circuitKm,
        lineKm: last.lineKm - lengthKm,
      };
      const after = anchors.find((a) => a.chainageKm >= atKm) ?? {
        chainageKm: first.chainageKm + circuitKm,
        lineKm: first.lineKm + lengthKm,
      };
      const spanKm = after.chainageKm - before.chainageKm;
      const along =
        before.lineKm +
        (spanKm > 0
          ? ((atKm - before.chainageKm) / spanKm) *
            (after.lineKm - before.lineKm)
          : 0);
      const lineKm = ((along % lengthKm) + lengthKm) % lengthKm;
      const [lng, lat] = pointAtKm(line, vertexKm, lineKm);
      return {
        id: stop.place_id,
        stop,
        lineKm: km(lineKm),
        coords: { lat, lng },
      };
    });
}

// Consecutive pieces of the same street become one.
const collapse = (names: readonly string[]) =>
  names.filter((name, i) => name !== names[i - 1]);

const listOf = (names: readonly string[]) => names.join(" → ");

/**
 * The name the line checks use for an LPTRP street: the first name of its
 * same road (ADR 0027), or its own name. "Kassel City Entrance Road" is
 * "Luzon Avenue Extension" on route 1.
 */
export function roadNameOf(
  route: Pick<Route, "same_roads">,
  name: string,
): string {
  return route.same_roads.find((road) => road.includes(name))?.[0] ?? name;
}

/**
 * The LPTRP's street sequence as the line must run it, terminals included:
 * each street under its road's name, the listings that the line only
 * crosses left out, and one road listed in a row counted once (ADR 0027).
 */
export function roadSequence(
  route: Pick<Route, "street_sequence" | "same_roads" | "crossed_streets">,
): string[] {
  const first = route.street_sequence[0]!;
  const last = route.street_sequence.at(-1)!;
  // Listings are counted between the terminals, as the schema counts them.
  const seen = new Map<string, number>();
  const streets = route.street_sequence.slice(1, -1).filter((name) => {
    const nth = (seen.get(name) ?? 0) + 1;
    seen.set(name, nth);
    return !route.crossed_streets.some(
      (crossed) => crossed.street === name && crossed.nth === nth,
    );
  });
  return collapse([
    first,
    ...streets.map((name) => roadNameOf(route, name)),
    last,
  ]);
}

const words = (name: string) =>
  ` ${name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

/**
 * Whether a map street is the terminal's own street: the LPTRP names the
 * terminal by it, as "Kassel City Mindanao Drive" names Mindanao Drive. T8
 * allows it at either end of the line, at any length.
 */
export function isTerminalStreet(
  route: Pick<Route, "street_sequence">,
  osmName: string,
): boolean {
  const street = words(osmName);
  if (street.trim() === "") return false;
  const ends = [route.street_sequence[0]!, route.street_sequence.at(-1)!];
  return ends.some((end) => words(end).includes(street));
}

/**
 * The route plan's length for the whole loop: as printed, or twice that for a
 * route whose length is one way (ADR 0030). Only the checks use it. The
 * screens show the printed length.
 */
export function planLoopKm(
  route: Pick<Route, "official_length_km" | "plan_length_one_way">,
): Km {
  return route.plan_length_one_way
    ? toMetre(2 * route.official_length_km)
    : route.official_length_km;
}

/**
 * The fare guide's total with each named stretch at its km on the streets
 * (ADR 0033): route 17's 20 km and a 1 km stretch that is 2 km on the road
 * make 21 km. Only a route where the route plan decides uses it.
 */
function guideOnStreetsKm(
  route: Pick<Route, "circuit_km" | "plan_decides" | "short_stretches">,
): Km | undefined {
  if (!route.plan_decides || route.circuit_km === undefined) return undefined;
  if (route.short_stretches.length === 0) return undefined;
  return toMetre(
    route.short_stretches.reduce(
      (total, { from_km, to_km, road_km }) =>
        total + road_km - (to_km - from_km),
      route.circuit_km as number,
    ),
  );
}

/** The line's length compared with the closest of its expected lengths. */
export type LengthOffOfficial = {
  source: "route plan" | "fare guide" | "fare guide with its named stretches";
  officialKm: Km;
  /** How far apart they are, to the metre. */
  offKm: Km;
  /** How far that is over the limit, when it is. */
  overKm?: Km;
};

/**
 * T10: how far a line's length is from the closer official length. The fare
 * guide's total is the circuit; a route without a guide has only the route
 * plan's length. Where the route plan decides, the guide's total with its named
 * stretches counts too (ADR 0033).
 */
export function lengthOffOfficial(
  lengthKm: number,
  route: Pick<
    Route,
    "official_length_km" | "plan_length_one_way" | "circuit_km"
  > &
    Partial<Pick<Route, "plan_decides" | "short_stretches">>,
): LengthOffOfficial {
  const guideKm = route.circuit_km;
  const onStreetsKm = guideOnStreetsKm({ short_stretches: [], ...route });
  type Expected = Pick<LengthOffOfficial, "source" | "officialKm">;
  const expected: Expected[] = [
    { source: "route plan", officialKm: km(planLoopKm(route)) },
  ];
  if (guideKm !== undefined) {
    expected.push({ source: "fare guide", officialKm: km(guideKm) });
  }
  if (onStreetsKm !== undefined) {
    expected.push({
      source: "fare guide with its named stretches",
      officialKm: onStreetsKm,
    });
  }
  const offBy = (each: Expected) => Math.abs(lengthKm - each.officialKm);
  const closer = expected.reduce((best, each) =>
    offBy(each) < offBy(best) ? each : best,
  );
  const difference = Math.abs(lengthKm - closer.officialKm);
  const overKm = kmOverLimit(difference, MAX_LENGTH_DIFFERENCE_KM);
  const compared = { ...closer, offKm: toMetre(difference) };
  return overKm === undefined ? compared : { ...compared, overKm };
}

/** What to call a stretch the route names, and the decision that allows it. */
export const stretchKind = (stretch: ShortStretch) =>
  stretch.road_km < stretch.to_km - stretch.from_km
    ? { words: "short stretch", adr: "ADR 0026" }
    : { words: "long stretch", adr: "ADR 0032" };

/** A pinned landmark found along the line. */
type LandmarkOnLine = { name: string; chainageKm: number; lineKm: number };

/**
 * T11 for the stretches between pinned landmarks. Each stretch is measured on
 * its own, so a small difference doesn't add up along the route. The line is
 * a loop: the last landmark's next one is the first, past the end of the line.
 *
 * A short or a long stretch the route names (ADR 0026, ADR 0032) is compared with its km on the
 * LPTRP's streets instead of the guide's, as one stretch from end to end, and
 * comes back as a flag when it passes. The stretches between the landmarks
 * inside it aren't checked on their own: the guide's km don't fit there.
 */
function stretchResults(
  route: Route,
  line: RouteLine,
  stops: readonly RouteStop[],
  places: readonly Place[],
): { problems: string[]; flags: string[] } {
  const problems: string[] = [];
  const flags: string[] = [];
  const found: LandmarkOnLine[] = [];
  for (const { stop, place, lineKm } of stopsAlongLine(line, stops, places)) {
    if (lineKm === undefined) {
      problems.push(`T11: ${place.name} isn't found along the line`);
    } else {
      found.push({ name: place.name, chainageKm: stop.chainage_km, lineKm });
    }
  }
  const first = found[0];
  if (first && found.length > 1 && route.circuit_km !== undefined) {
    found.push({
      name: first.name,
      chainageKm: toMetre(first.chainageKm + route.circuit_km),
      lineKm: first.lineKm + lineLengthKm(line),
    });
  }

  const inShortStretch = (from: LandmarkOnLine, to: LandmarkOnLine) =>
    route.short_stretches.some(
      (stretch) =>
        stretch.from_km <= from.chainageKm && to.chainageKm <= stretch.to_km,
    );
  found.slice(1).forEach((to, i) => {
    const from = found[i]!;
    if (inShortStretch(from, to)) return;
    const onLineKm = to.lineKm - from.lineKm;
    const inGuideKm = to.chainageKm - from.chainageKm;
    const offKm = Math.abs(onLineKm - inGuideKm);
    const overKm = kmOverLimit(offKm, STRETCH_TOLERANCE_KM);
    if (overKm !== undefined) {
      problems.push(
        `T11: ${from.name} (km ${from.chainageKm}) to ${to.name} (km ${to.chainageKm}) is ${toMetre(onLineKm)} km along the line and ${toMetre(inGuideKm)} km in the fare guide, ${toMetre(offKm)} km apart (${overKm} km over the ${STRETCH_TOLERANCE_KM} km limit)`,
      );
    }
  });

  for (const stretch of route.short_stretches) {
    const kind = stretchKind(stretch);
    const from = found.find((each) => each.chainageKm === stretch.from_km);
    const to = found.find((each) => each.chainageKm === stretch.to_km);
    if (!from || !to) {
      problems.push(
        `T11: the ${kind.words} from km ${stretch.from_km} to km ${stretch.to_km} needs a pinned landmark at each end`,
      );
      continue;
    }
    const onLineKm = to.lineKm - from.lineKm;
    const inGuideKm = toMetre(to.chainageKm - from.chainageKm);
    const offKm = Math.abs(onLineKm - stretch.road_km);
    const overKm = kmOverLimit(offKm, STRETCH_TOLERANCE_KM);
    const what = `T11: ${from.name} (km ${from.chainageKm}) to ${to.name} (km ${to.chainageKm}) is a ${kind.words}: ${toMetre(onLineKm)} km along the line`;
    if (overKm === undefined) {
      flags.push(
        `${what}, ${inGuideKm} km in the fare guide and ${stretch.road_km} km on the LPTRP's streets (${kind.adr})`,
      );
    } else {
      problems.push(
        `${what} and ${stretch.road_km} km on the LPTRP's streets, ${toMetre(offKm)} km apart (${overKm} km over the ${STRETCH_TOLERANCE_KM} km limit)`,
      );
    }
  }
  return { problems, flags };
}

/**
 * The short stretches of a route (ADR 0026) that pass T11, one line each, as
 * flags for a person to see. Empty when the route names none.
 */
export function shortStretchFlags(
  route: Route,
  line: RouteLine,
  stops: readonly RouteStop[],
  places: readonly Place[],
): string[] {
  return stretchResults(route, line, stops, places).flags;
}

/** Whether the LPTRP lists a road by its lack of a name, as on route 18. */
export const isUnnamedListing = (name: string) =>
  /^\(unnamed road\b/i.test(name);

/**
 * Whether an unnamed piece of the line is the unnamed road that the LPTRP
 * lists: it passes the position that a person gave for it (ADR 0036).
 */
function isUnnamedPlanRoad(
  route: Route,
  line: RouteLine,
  street: RouteLine["properties"]["streets"][number],
): boolean {
  if (street.osm_name !== "") return false;
  return route.passed_places.some((place) => {
    if (!isUnnamedListing(place.name)) return false;
    const nearest = kmAlongLine(line, place, street.from_km, street.to_km);
    if (nearest === undefined) return false;
    const [lng, lat] = pointAtKm(line, vertexKms(line), nearest);
    const offKm = distanceKm(place, { lat, lng });
    return kmOverLimit(offKm, MAX_PASSED_PLACE_KM) === undefined;
  });
}

/**
 * The LPTRP's names along the line, without each link of `MAX_UNLISTED_KM` or
 * less on a listed street that is not the next one in the list: 50 m of Real
 * Street joins Calanipawan Road and Esperas Avenue on route 18 (ADR 0036). A
 * street that the LPTRP lists once is in the downtown loop, and always counts,
 * so T9 still finds a loop run twice.
 */
function withoutLinks(
  streets: RouteLine["properties"]["streets"],
  listed: readonly string[],
  route: Route,
): string[] {
  const names: string[] = [];
  for (const { lptrp_name, from_km, to_km } of streets) {
    if (lptrp_name === null) continue;
    const name = roadNameOf(route, lptrp_name);
    if (names.at(-1) === name) continue;
    const inLoop = listed.indexOf(name) === listed.lastIndexOf(name);
    if (
      !inLoop &&
      name !== listed[names.length] &&
      to_km - from_km <= MAX_UNLISTED_KM
    ) {
      continue;
    }
    names.push(name);
  }
  return names;
}

/**
 * What's wrong with a route's line, one line per problem, each starting with
 * the test it fails. Empty when the line passes T8 to T11.
 */
export function lineProblems(
  route: Route,
  line: RouteLine,
  stops: readonly RouteStop[],
  places: readonly Place[],
): string[] {
  const problems: string[] = [];
  const streets = line.properties.streets;

  // T8. The street sequence starts and ends at the terminal, a place. A
  // street of the terminal's own may start and end the line.
  // A place in between is left out of the order, so the two listings of the
  // street either side of it are one run on that street.
  const passed = new Set(route.passed_places.map((place) => place.name));
  const listed = collapse(
    roadSequence(route)
      .slice(1, -1)
      .filter((name) => !passed.has(name)),
  );
  for (const [i, street] of streets.entries()) {
    const lengthKm = street.to_km - street.from_km;
    const atAnEnd = i === 0 || i === streets.length - 1;
    if (
      street.lptrp_name === null &&
      lengthKm > MAX_UNLISTED_KM &&
      !(atAnEnd && isTerminalStreet(route, street.osm_name)) &&
      !(atAnEnd && route.terminal_road && street.osm_name === "") &&
      !isUnnamedPlanRoad(route, line, street)
    ) {
      problems.push(
        `T8: ${Math.round(lengthKm * 1000)} m on ${street.osm_name || "an unnamed road"} from km ${street.from_km.toFixed(2)}, a street the LPTRP doesn't list`,
      );
    }
  }
  const namesOf = (pieces: typeof streets) =>
    collapse(
      pieces.flatMap((street) =>
        street.lptrp_name === null ? [] : roadNameOf(route, street.lptrp_name),
      ),
    );
  // A street that the line only touches at a point, such as the Naga-Naga
  // Rotonda on route 17's way out, counts only where the LPTRP lists it. So
  // does a short link on a listed street, out of its turn (ADR 0036).
  const allOnLine = namesOf(streets);
  const longer = streets.filter((street) => street.to_km > street.from_km);
  const onLine =
    [allOnLine, namesOf(longer), withoutLinks(longer, listed, route)].find(
      (names) => listOf(names) === listOf(listed),
    ) ?? namesOf(longer);
  if (listOf(onLine) !== listOf(listed)) {
    problems.push(
      `T8: the line runs ${listOf(onLine)}; the LPTRP lists ${listOf(listed)}`,
    );
  }

  const wholeKm = lineLengthKm(line);
  for (const place of route.passed_places) {
    const nearestKm = kmAlongLine(line, place, 0, wholeKm)!;
    const [lng, lat] = pointAtKm(line, vertexKms(line), nearestKm);
    const offKm = distanceKm(place, { lat, lng });
    if (kmOverLimit(offKm, MAX_PASSED_PLACE_KM) !== undefined) {
      problems.push(
        `T8: the line doesn't pass ${place.name}, which the LPTRP lists on the way: it stays ${Math.round(offKm * 1000)} m away (the limit is ${MAX_PASSED_PLACE_KM * 1000} m)`,
      );
    }
  }

  // T9. The downtown loop is the streets the LPTRP lists only once, by road;
  // the rest are passed both ways.
  const loop = listed.filter(
    (name) => listed.indexOf(name) === listed.lastIndexOf(name),
  );
  const loopOnLine = onLine.filter((name) => loop.includes(name));
  if (listOf(loopOnLine) !== listOf(loop)) {
    problems.push(
      `T9: the downtown loop runs ${listOf(loopOnLine)}; the LPTRP lists ${listOf(loop)}, once and one way`,
    );
  }

  // T10.
  const lengthKm = wholeKm;
  const { source, officialKm, offKm, overKm } = lengthOffOfficial(
    lengthKm,
    route,
  );
  if (overKm !== undefined) {
    problems.push(
      `T10: the line is ${toMetre(lengthKm)} km, ${offKm} km from the ${source}'s ${officialKm} km (${overKm} km over the ${MAX_LENGTH_DIFFERENCE_KM} km limit)`,
    );
  }

  problems.push(...stretchResults(route, line, stops, places).problems);

  // T11 for a landmark with no pin: a trip to it needs its stand-in pin to
  // judge the wrong way. A landmark passed both ways, such as Mikyu Mart at
  // km 1 and km 13, has one each way, and both must land at the same place.
  if (route.circuit_km !== undefined) {
    const standIns = standInPins(line, stops, places, route.circuit_km);
    const nameOf = (id: string) =>
      places.find((place) => place.id === id)?.name ?? id;
    const unpinned = [
      ...new Set(
        stops
          .map((stop) => stop.place_id)
          .filter((id) => !places.find((place) => place.id === id)?.coords),
      ),
    ];
    for (const id of unpinned) {
      const own = standIns.filter((pin) => pin.id === id);
      if (own.length === 0) {
        problems.push(
          `T11: ${nameOf(id)} has no pin, and no pinned landmark to place a stand-in pin between`,
        );
        continue;
      }
      const apartKm = Math.max(
        ...own.flatMap((a) => own.map((b) => distanceKm(a.coords, b.coords))),
      );
      const overKm = kmOverLimit(apartKm, STRETCH_TOLERANCE_KM);
      if (overKm !== undefined) {
        problems.push(
          `T11: ${nameOf(id)} has no pin, and its stand-in pins at ${own.map((pin) => `km ${pin.stop.chainage_km}`).join(" and ")} are ${toMetre(apartKm)} km apart (${overKm} km over the ${STRETCH_TOLERANCE_KM} km limit)`,
        );
      }
    }
  }

  return problems;
}

/**
 * The stretch of the line a trip rides, from where you board to where you
 * get off, for the map to draw. `pass` is the trip's pair of stops
 * (`shortestForwardPass`) and `stopsOnLine` places the pinned stops on the
 * line (`stopsAlongLine`); a stop without a pin is placed at its stand-in pin
 * (`standInPins`), as the wrong-way check places it. Only a stop with neither,
 * on a route with no pinned landmark, falls back to its chainage scaled to
 * the line's length. A pass that wraps past km 0 (Robinsons at km 12 to NIA)
 * runs on from the line's end to its start. On a line that starts before km 0
 * (ADR 0035), a ride back to km 0 ends where the line first reaches it, not
 * after the terminal beyond it.
 */
export function lineStretch(
  line: RouteLine,
  stopsOnLine: readonly StopOnLine[],
  standIns: readonly StandInPin[],
  pass: { from: RouteStop; to: RouteStop },
  circuitKm: number,
): LngLat[] {
  const coords = line.geometry.coordinates;
  const vertexKm = vertexKms(line);
  const lineKm = vertexKm.at(-1)!;

  const sameStop = (stop: RouteStop) => (found: { stop: RouteStop }) =>
    found.stop.place_id === stop.place_id &&
    found.stop.chainage_km === stop.chainage_km;
  const stopKm = (stop: RouteStop) =>
    stopsOnLine.find(sameStop(stop))?.lineKm ??
    standIns.find(sameStop(stop))?.lineKm ??
    (stop.chainage_km * lineKm) / circuitKm;
  const fromKm = stopKm(pass.from);
  const toKm = stopKm(pass.to);

  const pointAt = (along: number) => pointAtKm(line, vertexKm, along);
  // The line between two km, its ends cut exactly where the stops are.
  const between = (startKm: number, endKm: number): LngLat[] => [
    pointAt(startKm),
    ...coords
      .filter((_, i) => vertexKm[i]! > startKm && vertexKm[i]! < endKm)
      .map(([lng, lat]): LngLat => [lng, lat]),
    pointAt(endKm),
  ];

  if (toKm <= fromKm && toKm > 0 && pass.to.chainage_km === 0) {
    const [lng, lat] = pointAt(toKm);
    const startKm = Math.max(fromKm, lineKm - toKm - 1);
    const backKm = kmAlongLine(line, { lat, lng }, startKm, lineKm);
    if (backKm !== undefined) {
      const [backLng, backLat] = pointAt(backKm);
      const offKm = distanceKm({ lat, lng }, { lat: backLat, lng: backLng });
      if (offKm <= MAX_PASSED_PLACE_KM) return between(fromKm, backKm);
    }
  }

  return toKm > fromKm
    ? between(fromKm, toKm)
    : [...between(fromKm, lineKm), ...between(0, toKm).slice(1)];
}
