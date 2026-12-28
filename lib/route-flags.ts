// The flags of a route, in words, for the final check and acceptance testing
// (ADR 0025): the km between the fare guide and the route plan when within
// the limit (ADR 0022), each short or long
// stretch (ADR 0026, ADR 0032), each same road and
// each crossed street (ADR 0027). `pnpm data:status` prints them.
import { lengthDifference, MAX_GUIDE_PLAN_DIFFERENCE_KM } from "./completeness";
import {
  isUnnamedListing,
  kmOverLimit,
  planLoopKm,
  shortStretchFlags,
  stretchKind,
  toMetre,
} from "./route-line";
import type { Place, Route, RouteLine, RouteStop } from "./schema";

const ORDINALS = ["first", "second", "third", "fourth", "fifth"];
const ordinal = (n: number) => ORDINALS[n - 1] ?? `${n}th`;

/** "A" and "B", or "A", "B" and "C". */
const quoted = (names: readonly string[]) => {
  const each = names.map((name) => `"${name}"`);
  return `${each.slice(0, -1).join(", ")} and ${each.at(-1)}`;
};

/**
 * A route's flags, one line each. A short stretch reads T11's measure when
 * the route has a line, and the tables' words before it has one. A length
 * over the limit is not a flag: the route needs matching lengths.
 */
export function routeFlags(
  route: Route,
  line: RouteLine | undefined,
  stops: readonly RouteStop[],
  places: readonly Place[],
): string[] {
  const flags: string[] = [];
  const difference = lengthDifference(route);
  if (difference && difference.km > 0 && difference.overKm === undefined) {
    flags.push(
      `the fare guide's ${route.circuit_km} km and the route plan's ${route.official_length_km} km${route.plan_length_one_way ? ` one way, ${planLoopKm(route)} km both ways (ADR 0030),` : ""} are ${difference.km} km apart (${
        kmOverLimit(difference.km, MAX_GUIDE_PLAN_DIFFERENCE_KM) === undefined
          ? `within the ${MAX_GUIDE_PLAN_DIFFERENCE_KM} km limit`
          : `over the ${MAX_GUIDE_PLAN_DIFFERENCE_KM} km limit, and the route plan decides, ADR 0032`
      })`,
    );
  }
  flags.push(
    ...(line
      ? shortStretchFlags(route, line, stops, places)
      : route.short_stretches.map(
          (stretch) =>
            `km ${stretch.from_km} to km ${stretch.to_km} is a ${stretchKind(stretch).words}: ${toMetre(stretch.to_km - stretch.from_km)} km in the fare guide and ${stretch.road_km} km on the LPTRP's streets (${stretchKind(stretch).adr})`,
        )),
  );
  for (const { landmark, km } of route.left_out_stops) {
    flags.push(
      `the fare guide lists ${landmark} at km ${km}, but the route plan's road doesn't pass it on that way: left out of the trips (ADR 0034)`,
    );
  }
  if (route.terminal_road) {
    const own = line?.properties.streets ?? [];
    const lengths = [own[0], own.at(-1)].flatMap((street) =>
      street && street.osm_name === ""
        ? [`${toMetre(street.to_km - street.from_km)} km`]
        : [],
    );
    flags.push(
      `an unnamed road joins the terminal to the streets of the route plan${lengths.length > 0 ? `, ${lengths.join(" and ")}` : ""} (ADR 0033)`,
    );
  }
  for (const { name } of route.passed_places) {
    if (!isUnnamedListing(name)) continue;
    flags.push(
      `the route plan lists "${name}": a person chose this road on the map (ADR 0036)`,
    );
  }
  for (const names of route.same_roads) {
    flags.push(
      `${quoted(names)} are one road on the map, a same road (ADR 0027)`,
    );
  }
  for (const { street, nth } of route.crossed_streets) {
    flags.push(
      `the line only crosses "${street}" at its ${ordinal(nth)} listing in the route plan, a crossed street (ADR 0027)`,
    );
  }
  return flags;
}
