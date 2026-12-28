import { describe, expect, it } from "vitest";

import { routeFlags } from "./route-flags";
import { RouteSchema } from "./schema";
import { route7 } from "./test-fixtures";

// Route 7's tables with a short stretch, a same road and a crossed street
// named, and no line yet, so no stops or places are read.
const route = RouteSchema.parse({
  ...route7,
  short_stretches: [{ from_km: 5, to_km: 7, road_km: 1.57 }],
  same_roads: [["Justice Romualdez Street", "Rizal Avenue"]],
  crossed_streets: [{ street: "Real Street", nth: 2 }],
});

describe("routeFlags", () => {
  it("lists each same road and crossed street next to the length and short-stretch flags", () => {
    expect(routeFlags(route, undefined, [], [])).toEqual([
      "the fare guide's 14 km and the route plan's 14.22 km are 0.22 km apart (within the 2 km limit)",
      "km 5 to km 7 is a short stretch: 2 km in the fare guide and 1.57 km on the LPTRP's streets (ADR 0026)",
      '"Justice Romualdez Street" and "Rizal Avenue" are one road on the map, a same road (ADR 0027)',
      'the line only crosses "Real Street" at its second listing in the route plan, a crossed street (ADR 0027)',
    ]);
  });

  it("lists three names of one road with commas", () => {
    const threeNames = RouteSchema.parse({
      ...route7,
      same_roads: [["Real Street", "Justice Romualdez Street", "Rizal Avenue"]],
    });
    expect(routeFlags(threeNames, undefined, [], [])).toContain(
      '"Real Street", "Justice Romualdez Street" and "Rizal Avenue" are one road on the map, a same road (ADR 0027)',
    );
  });

  it("names a long stretch, and a length over the limit where the plan decides (ADR 0032)", () => {
    const planDecides = RouteSchema.parse({
      ...route7,
      official_length_km: 18,
      plan_decides: true,
      short_stretches: [{ from_km: 5, to_km: 7, road_km: 3 }],
    });
    expect(routeFlags(planDecides, undefined, [], [])).toEqual([
      "the fare guide's 14 km and the route plan's 18 km are 4 km apart (over the 2 km limit, and the route plan decides, ADR 0032)",
      "km 5 to km 7 is a long stretch: 2 km in the fare guide and 3 km on the LPTRP's streets (ADR 0032)",
    ]);
  });

  it("names an unnamed road at the terminal (route 15, ADR 0033)", () => {
    const withRoad = RouteSchema.parse({ ...route7, terminal_road: true });
    expect(routeFlags(withRoad, undefined, [], [])).toContain(
      "an unnamed road joins the terminal to the streets of the route plan (ADR 0033)",
    );
  });

  it("names a guide stop left out because the road doesn't pass it (ADR 0034)", () => {
    const withStop = RouteSchema.parse({
      ...route7,
      left_out_stops: [{ landmark: "Tacloban City Mosque", km: 14 }],
    });
    expect(routeFlags(withStop, undefined, [], [])).toContain(
      "the fare guide lists Tacloban City Mosque at km 14, but the route plan's road doesn't pass it on that way: left out of the trips (ADR 0034)",
    );
  });

  it("lists none of them when the route names none", () => {
    expect(routeFlags(RouteSchema.parse(route7), undefined, [], [])).toEqual([
      "the fare guide's 14 km and the route plan's 14.22 km are 0.22 km apart (within the 2 km limit)",
    ]);
  });
});
