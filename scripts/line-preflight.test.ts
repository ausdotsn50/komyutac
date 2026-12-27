import { describe, expect, it } from "vitest";

import { RouteSchema, type Place } from "../lib/schema";
import { km } from "../lib/types";
import type { GuideRoute } from "./guide-routes.mts";
import { preflight, type PreflightInput } from "./line-preflight.mts";
import type { Position, Road } from "./route-road.mts";

// Metres to degrees as lib/geo.ts measures them, so 1000 m here is 1 km there.
const KM_PER_DEGREE = (6371.0088 * Math.PI) / 180;
/** A point so many metres east and north of a corner in the city. */
const at = (east: number, north: number): Position => [
  125 + east / (1000 * KM_PER_DEGREE * Math.cos((11.24 * Math.PI) / 180)),
  11.24 + north / (1000 * KM_PER_DEGREE),
];
const road = (
  name: string,
  points: [east: number, north: number][],
  oneway = false,
): Road => ({ name, oneway, line: points.map(([x, y]) => at(x, y)) });
const pin = (id: string, name: string, east: number, north: number): Place => {
  const [lng, lat] = at(east, north);
  return { id, name, names_seen: [], coords: { lat, lng, source: "manual" } };
};

// A town with its terminal at the end of a two-way road 3 km long, and a
// one-way loop of 2 km downtown. The school is 2 km from the terminal, and
// the plaza is the far corner of the loop, 4 km from it:
//
//                              Plaza
//                       +------<-----+
//   Terminal ---------- +            |
//      Long Road  School+------>-----+
//                          Loop Street
const longRoad = road("Highway 1", [
  [0, 0],
  [3000, 0],
]);
const loop = road(
  "Loop Street",
  [
    [3000, 0],
    [3500, 0],
    [3500, 500],
    [3000, 500],
    [3000, 0],
  ],
  true,
);
const route = RouteSchema.parse({
  lptrp_no: 20,
  name: "Terminal – Plaza",
  slug: "plaza",
  lptrp_mode: "PUJ Class 2",
  authorized_units: 10,
  official_length_km: 8,
  street_sequence: [
    "Terminal",
    "Long Road",
    "Loop Street",
    "Long Road",
    "Terminal",
  ],
});
const entry: GuideRoute = {
  guides: [{ file: "traditional", page: 99 }],
  inbound: 0,
};
// The guide's km, in two directions: out to the plaza and back.
const guide = {
  plate: "ABC123",
  directions: [
    {
      rows: [
        { km: 0, landmark: "Terminal" },
        { km: 2, landmark: "School" },
        { km: 4, landmark: "Plaza" },
      ],
    },
    {
      rows: [
        { km: 0, landmark: "Plaza" },
        { km: 2, landmark: "School" },
        { km: 4, landmark: "Terminal" },
      ],
    },
  ],
};
const passing: PreflightInput = {
  route,
  entry,
  guide,
  streetNames: { "Long Road": ["Highway 1"], "Loop Street": [] },
  places: { Terminal: at(0, 0) },
  roads: [longRoad, loop],
  pins: [
    pin("terminal", "Terminal", 0, 0),
    pin("school", "School", 2000, 10),
    pin("plaza", "Plaza", 3500, 500),
  ],
};

const resultOf = (input: PreflightInput, test: "T8" | "T10" | "T11") =>
  preflight(input).checks.find((check) => check.test === test)!;

describe("preflight", () => {
  it("passes T8, T10 and T11 for a road along the route plan's streets that fits the guide", () => {
    const { checks } = preflight(passing);
    expect(checks.map(({ test, result }) => [test, result])).toEqual([
      ["T8", "passed"],
      ["T10", "passed"],
      ["T11", "passed"],
    ]);
  });

  it("fails T8 and names the street when the road leaves the route plan's streets", () => {
    // The map calls the loop Ring Road, and STREETS doesn't give that name,
    // so the road never finds Loop Street and turns back on Long Road.
    const ringRoad = { ...loop, name: "Ring Road" };
    const t8 = resultOf({ ...passing, roads: [longRoad, ringRoad] }, "T8");
    expect(t8.result).toBe("failed");
    expect(t8.problems).toEqual([
      "the line runs Long Road; the LPTRP lists Long Road → Loop Street → Long Road",
    ]);
  });

  it("takes a place between the terminals as a point, not a street", () => {
    const { checks } = preflight({
      ...passing,
      route: {
        ...route,
        street_sequence: [
          "Terminal",
          "Long Road",
          "Bus Station",
          "Long Road",
          "Loop Street",
          "Long Road",
          "Terminal",
        ],
      },
      places: { ...passing.places, "Bus Station": at(1000, 0) },
    });
    expect(checks[0]).toEqual({ test: "T8", result: "passed", problems: [] });
  });

  it("fails T10 and names the lengths when the road is too long for both documents", () => {
    // The route plan and the guide both give 7 km; the road is 8 km.
    const shorter = {
      ...guide,
      directions: [
        guide.directions[0]!,
        {
          rows: [
            { km: 0, landmark: "Plaza" },
            { km: 3, landmark: "Terminal" },
          ],
        },
      ],
    };
    const t10 = resultOf(
      {
        ...passing,
        route: { ...route, official_length_km: km(7) },
        guide: shorter,
      },
      "T10",
    );
    expect(t10).toEqual({
      test: "T10",
      result: "failed",
      problems: [
        "the line is 8 km, 1 km from the route plan's 7 km (0.5 km over the 0.5 km limit)",
      ],
    });
  });

  it("fails T11 and names each stretch that is too far from the guide's km", () => {
    // The school's pin is 300 m past its km, on both passes.
    const t11 = resultOf(
      {
        ...passing,
        pins: passing.pins.map((place) =>
          place.id === "school" ? pin("school", "School", 2300, 10) : place,
        ),
      },
      "T11",
    );
    expect(t11.result).toBe("failed");
    expect(t11.problems).toEqual([
      "Terminal (km 0) to School (km 2) is 2.3 km along the line and 2 km in the fare guide, 0.3 km apart (0.1 km over the 0.2 km limit)",
      "School (km 2) to Plaza (km 4) is 1.7 km along the line and 2 km in the fare guide, 0.3 km apart (0.1 km over the 0.2 km limit)",
      "Plaza (km 4) to School (km 6) is 1.7 km along the line and 2 km in the fare guide, 0.3 km apart (0.1 km over the 0.2 km limit)",
      "School (km 6) to Terminal (km 8) is 2.3 km along the line and 2 km in the fare guide, 0.3 km apart (0.1 km over the 0.2 km limit)",
    ]);
  });

  it("leaves T11 not checked when only one landmark has a pin", () => {
    // The plaza is on the loop once: no stretch has a pin at both ends.
    const { checks, landmarks } = preflight({
      ...passing,
      pins: passing.pins.filter((place) => place.id === "plaza"),
    });
    expect(landmarks).toEqual({ pinned: 1, all: 3 });
    expect(checks.find((check) => check.test === "T11")).toEqual({
      test: "T11",
      result: "not checked",
      problems: [],
    });
  });

  it("leaves out the landmarks with no pin, so they aren't a failure", () => {
    // Research comes before the pins.
    const { checks, landmarks } = preflight({ ...passing, pins: [] });
    expect(landmarks).toEqual({ pinned: 0, all: 3 });
    expect(checks.find((check) => check.test === "T11")).toEqual({
      test: "T11",
      result: "not checked",
      problems: [],
    });
  });
});
