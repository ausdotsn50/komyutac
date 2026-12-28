import { describe, expect, it } from "vitest";

import { routeRepository } from "../lib/data";
import { km } from "../lib/types";
import {
  airconGuide7,
  guide10,
  guide7,
  guide8,
  guide9,
  GUIDES,
} from "./fare-guides.fixture";
import { checkGuide, checkPairs, sameLandmarks } from "./guide-fares.mts";
import { GUIDE_ROUTES } from "./guide-routes.mts";

/** A route of data/ and its stops, as the app reads them. */
const dataOf = (lptrpNo: number) => {
  const route = routeRepository
    .listRoutes({ includeIncomplete: true })
    .find((candidate) => candidate.lptrp_no === lptrpNo)!;
  return { route, stops: routeRepository.routeStops(route) };
};

describe("the printed rows for tests", () => {
  it("hold every guide of data/routes.json", () => {
    const missing = routeRepository
      .listRoutes({ includeIncomplete: true })
      .flatMap((route) =>
        route.fare_guides
          .filter(({ plate }) => !GUIDES.some((guide) => guide.plate === plate))
          .map(
            ({ plate }) =>
              `route ${route.lptrp_no}: copy the printed rows of guide ${plate} into GUIDES in scripts/fare-guides.fixture.ts`,
          ),
      );
    expect(missing).toEqual([]);
  });
});

describe("checkGuide", () => {
  it("gives ₱20.75 and ₱16.50 for Airport to SaveMore, 8.8 km, at the 2022 rate", () => {
    const { fares } = checkGuide({ ...dataOf(10), guide: guide10 });
    expect(fares).toContainEqual({
      from: "DZR Airport",
      to: "Savemore",
      km: 8.8,
      regular: 2075,
      discounted: 1650,
    });
  });

  // Each route with landmarks, against the guide its stops come from.
  const built = routeRepository
    .listRoutes({ includeIncomplete: true })
    .map(
      (route) => [route.lptrp_no, routeRepository.routeStops(route)] as const,
    )
    .filter(([, stops]) => stops.length > 0)
    .map(([lptrpNo, stops]) => [lptrpNo, stops[0]!.matrix_plate] as const);

  /**
   * What makes a route fail its guide check. A print error that
   * KNOWN_PRINT_ERRORS lists for the guide doesn't, as in
   * scripts/fare-check.mts: checkGuide sets it apart in printErrors, and any
   * other wrong fare is one of the problems.
   */
  const whatIsWrong = (input: Parameters<typeof checkGuide>[0]) =>
    checkGuide(input).problems;

  it.each(built)("finds nothing wrong with route %i", (lptrpNo, plate) => {
    const guide = GUIDES.find((each) => each.plate === plate)!;
    const { placeIds: routePlaceIds, leftOut } = GUIDE_ROUTES[lptrpNo] ?? {};
    expect(
      whatIsWrong({ ...dataOf(lptrpNo), guide, routePlaceIds, leftOut }),
    ).toEqual([]);
  });

  // As on route 3's guide, AXA9498: the discounted fare at km 10.2 is printed
  // ₱20.75, and the printed rate gives ₱18.50. KNOWN_PRINT_ERRORS lists it.
  const route3Like = (plate: string, discountedAt10_2: string) => {
    const row = (
      km: number,
      landmark: string,
      regular: string,
      discounted: string,
    ) => ({
      km,
      landmark,
      regular_printed: regular,
      discounted_printed: discounted,
    });
    const guide = {
      ...guide8,
      plate,
      directions: [
        {
          rows: [
            row(0, "Terminal", "0.00", "0.00"),
            row(10, "Church", "22.75", "18.25"),
            row(10.2, "Junction", "23.25", discountedAt10_2),
          ],
        },
        {
          rows: [
            row(0, "Junction", "0.00", "0.00"),
            row(1, "Hotel", "12.00", "9.50"),
            row(2, "Terminal", "12.00", "9.50"),
          ],
        },
      ],
    };
    const stop = (
      place_id: string,
      chainage_km: number,
      printed_direction: "inbound" | "outbound",
      printed_km: number,
    ) => ({
      lptrp_no: 3,
      place_id,
      chainage_km: km(chainage_km),
      printed_direction,
      printed_km,
      matrix_plate: plate,
    });
    return {
      route: { lptrp_no: 3, circuit_km: km(12.2) },
      stops: [
        stop("terminal", 0, "inbound", 0),
        stop("church", 10, "inbound", 10),
        stop("junction", 10.2, "outbound", 0),
        stop("hotel", 11.2, "outbound", 1),
      ],
      guide,
    };
  };

  it("lets a route pass with a print error that KNOWN_PRINT_ERRORS lists for its guide", () => {
    expect(whatIsWrong(route3Like("AXA9498", "20.75"))).toEqual([]);
  });

  it.each([
    ["another wrong fare on that row", "AXA9498", "20.50"],
    ["the same wrong fare on a guide it isn't listed for", "HVU899", "20.75"],
  ])("fails a route with %s", (_, plate, printed) => {
    expect(whatIsWrong(route3Like(plate, printed))).toEqual([
      `Terminal to Junction, discounted: the guide prints ₱${printed}, and the printed rate gives ₱18.50 for 10.2 km`,
    ]);
  });

  // The route-3-like fixture, where the guide prints "Sto Niño St Junction" for
  // the hotel and the route has its own place for that spelling.
  const OWN_PLACE = { "Sto Niño St Junction": "own-corner" };
  const withOwnPlace = () => {
    const { route, stops, guide } = route3Like("AXA9498", "20.75");
    return {
      route,
      stops: stops.map((stop) =>
        stop.place_id === "hotel" ? { ...stop, place_id: "own-corner" } : stop,
      ),
      guide: {
        ...guide,
        directions: guide.directions.map(({ rows }) => ({
          rows: rows.map((row) =>
            row.landmark === "Hotel"
              ? { ...row, landmark: "Sto Niño St Junction" }
              : row,
          ),
        })),
      },
    };
  };

  it("finds a route's own place for a guide spelling", () => {
    expect(
      whatIsWrong({ ...withOwnPlace(), routePlaceIds: OWN_PLACE }),
    ).toEqual([]);
  });

  it("misses that place without the route's own spellings", () => {
    expect(whatIsWrong(withOwnPlace())).toEqual([
      "Sto Niño St Junction (outbound) is in the guide and not in the data",
      "own-corner (outbound) is in the data and not in the guide",
    ]);
  });

  it("finds a wrong km below 4 km, where every fare is the same", () => {
    const { route, stops } = dataOf(9);
    const moved = stops.map((stop) =>
      stop.chainage_km === 2 ? { ...stop, chainage_km: km(2.4) } : stop,
    );
    expect(checkGuide({ route, stops: moved, guide: guide9 }).problems).toEqual(
      [
        "Kalipayan Road (inbound) is at km 2.4 of the route, and at km 2 by the guide",
      ],
    );
  });

  it("finds a wrong km above 4 km, and the fare it changes", () => {
    const { route, stops } = dataOf(7);
    const moved = stops.map((stop) =>
      stop.chainage_km === 6 ? { ...stop, chainage_km: km(5) } : stop,
    );
    expect(checkGuide({ route, stops: moved, guide: guide7 }).problems).toEqual(
      [
        "Sto Niño Church (inbound) is at km 5 of the route, and at km 6 by the guide",
        "NIA to Sto Niño Church, regular: the guide prints ₱15.50, and the printed rate gives ₱13.75 for 5 km",
        "NIA to Sto Niño Church, discounted: the guide prints ₱12.50, and the printed rate gives ₱11.00 for 5 km",
      ],
    );
  });

  it("finds a km in the guide's own direction that differs", () => {
    const { route, stops } = dataOf(8);
    const moved = stops.map((stop) =>
      stop.chainage_km === 4.9 ? { ...stop, printed_km: 2 } : stop,
    );
    expect(checkGuide({ route, stops: moved, guide: guide8 }).problems).toEqual(
      [
        "Quezon Blvd (outbound) is written as km 2 of its direction, and the guide prints km 1",
      ],
    );
  });

  it("finds a wrong total for the loop", () => {
    const { route, stops } = dataOf(8);
    const { problems } = checkGuide({
      route: { ...route, circuit_km: km(6) },
      stops,
      guide: guide8,
    });
    expect(problems).toContain(
      "The loop is 6 km in the data, and 5.9 km by the guide",
    );
  });

  it("finds a landmark that only one of them has", () => {
    const { route, stops } = dataOf(8);
    const renamed = stops.map((stop) =>
      stop.place_id === "plaza-rizal"
        ? { ...stop, place_id: "city-hall" }
        : stop,
    );
    expect(
      checkGuide({ route, stops: renamed, guide: guide8 }).problems,
    ).toEqual([
      "Plaza Rizal (inbound) is in the guide and not in the data",
      "city-hall (inbound) is in the data and not in the guide",
    ]);
  });

  it("finds a guide that doesn't start where the route starts", () => {
    expect(checkGuide({ ...dataOf(8), guide: guide9 }).problems).toEqual([
      "No direction of the guide starts at new-bus-terminal, the start of the route, or its outbound doesn't pass where its inbound ends",
    ]);
  });

  // ADR 0028: as on route 3, inbound ends at the market, and outbound starts
  // 1 km before it, at the corner. The corner is km 1.5 of the loop.
  it("checks a guide whose two directions overlap downtown", () => {
    const row = (km: number, landmark: string) => ({
      km,
      landmark,
      regular_printed: km === 0 ? "0.00" : "12.00",
      discounted_printed: km === 0 ? "0.00" : "9.50",
    });
    const guide = {
      ...guide8,
      directions: [
        { rows: [row(0, "Terminal"), row(1, "School"), row(2.5, "Market")] },
        {
          rows: [
            row(0, "Corner"),
            row(1, "Market"),
            row(2, "Church"),
            row(3, "Terminal"),
          ],
        },
      ],
    };
    const { route } = dataOf(8);
    const stop = (
      place_id: string,
      chainage_km: number,
      printed_direction: "inbound" | "outbound",
      printed_km: number,
    ) => ({
      lptrp_no: 8,
      place_id,
      chainage_km: km(chainage_km),
      printed_direction,
      printed_km,
      matrix_plate: guide8.plate,
    });
    const stops = [
      stop("terminal", 0, "inbound", 0),
      stop("school", 1, "inbound", 1),
      stop("corner", 1.5, "outbound", 0),
      stop("market", 2.5, "outbound", 1),
      stop("church", 3.5, "outbound", 2),
    ];
    const result = checkGuide({
      route: { ...route, circuit_km: km(4.5) },
      stops,
      guide,
    });
    expect(result.problems).toEqual([]);
    expect(
      result.fares.map(({ from, to, km }) => `${from} to ${to} ${km}`),
    ).toEqual([
      "Terminal to School 1",
      "Terminal to Market 2.5",
      "Corner to Market 1",
      "Corner to Church 2",
      "Corner to Terminal 3",
    ]);
  });

  it("finds a route's own place for a guide spelling stored decomposed", () => {
    const row = (km: number, landmark: string) => ({
      km,
      landmark,
      regular_printed: km === 0 ? "0.00" : "12.00",
      discounted_printed: km === 0 ? "0.00" : "9.50",
    });
    const guide = {
      ...guide8,
      directions: [
        {
          rows: [
            row(0, "Terminal"),
            // "ñ" as "n" and a combining tilde.
            row(1, "Sto Nin\u0303o St Junction"),
            row(2, "Market"),
          ],
        },
        { rows: [row(0, "Market"), row(2, "Terminal")] },
      ],
    };
    const { route } = dataOf(8);
    const stop = (
      place_id: string,
      chainage_km: number,
      printed_direction: "inbound" | "outbound",
      printed_km: number,
    ) => ({
      lptrp_no: 8,
      place_id,
      chainage_km: km(chainage_km),
      printed_direction,
      printed_km,
      matrix_plate: guide8.plate,
    });
    const { problems } = checkGuide({
      route: { ...route, circuit_km: km(4) },
      stops: [
        stop("terminal", 0, "inbound", 0),
        stop("own-corner", 1, "inbound", 1),
        stop("market", 2, "outbound", 0),
      ],
      guide,
      routePlaceIds: { "Sto Niño St Junction": "own-corner" },
    });
    expect(problems).toEqual([]);
  });

  it("sets a known print error apart from the problems", () => {
    const result = checkGuide({ ...dataOf(7), guide: airconGuide7 });
    expect(result.problems).toEqual([]);
    expect(result.printErrors).toEqual([
      "Savemore to Robinsons, regular: the guide prints ₱16.20, and the printed rate gives ₱16.25 for 5 km",
    ]);
  });

  it("still finds another wrong fare on the km of a known print error", () => {
    const [outbound, inbound] = airconGuide7.directions;
    const misprinted = {
      ...airconGuide7,
      directions: [
        {
          rows: outbound!.rows.map((row) =>
            row.km === 5 ? { ...row, regular_printed: "16.30" } : row,
          ),
        },
        inbound!,
      ],
    };
    expect(checkGuide({ ...dataOf(7), guide: misprinted }).problems).toEqual([
      "Savemore to Robinsons, regular: the guide prints ₱16.30, and the printed rate gives ₱16.25 for 5 km",
    ]);
  });
});

describe("checkPairs", () => {
  const places = routeRepository.places();
  const periods = routeRepository.farePeriods();
  const tripDate = "2026-09-28";
  const vehicleClass = "traditional_puj" as const;

  it("gives ₱23.50 and ₱19.00 for Airport to SaveMore from 28 September 2026", () => {
    const { rides, problems } = checkPairs({
      ...dataOf(10),
      guide: guide10,
      places,
      periods,
      tripDate,
      vehicleClass,
    });
    expect(problems).toEqual([]);
    expect(rides).toContainEqual({
      from: "DZR Airport",
      to: "SaveMore",
      km: 8.8,
      regular: 2350,
      discounted: 1900,
    });
  });

  it("covers every pair of landmarks, and gives a backward trip no fare", () => {
    const { rides, wrongWay, problems } = checkPairs({
      ...dataOf(8),
      guide: guide8,
      places: [], // Without pins, no trip is backward.
      periods,
      tripDate,
      vehicleClass,
    });
    expect(problems).toEqual([]);
    expect(wrongWay).toBe(0);
    expect(rides).toHaveLength(5 * 4);

    // SaveMore back to Sto Niño Church is a walk, not 13 km round the loop.
    const route7 = checkPairs({
      ...dataOf(7),
      guide: guide7,
      places,
      periods,
      tripDate,
      vehicleClass,
    });
    expect(route7.rides.length + route7.wrongWay).toBe(9 * 8);
    expect(
      route7.rides.filter(
        (ride) => ride.from === "SaveMore" && ride.to === "Santo Niño Parish",
      ),
    ).toEqual([]);
  });

  it("finds a pair whose fare isn't the one for the guide's km", () => {
    const { route, stops } = dataOf(7);
    const moved = stops.map((stop) =>
      stop.chainage_km === 6 ? { ...stop, chainage_km: km(5.5) } : stop,
    );
    const { problems } = checkPairs({
      route,
      stops: moved,
      guide: guide7,
      places,
      periods,
      tripDate,
      vehicleClass,
    });
    expect(problems).toContain(
      "National Irrigation Administration Regional Office VIII to Santo Niño Parish: ₱17.00 and ₱13.50 for 5.5 km, and the guide's 6 km gives ₱18.00 and ₱14.50",
    );
  });

  it("finds a wrong row in the table of the current rate", () => {
    const wrongTable = periods.map((period) => ({
      ...period,
      table: period.table.map((row) =>
        row.km === 7
          ? { ...row, discounted: 1650 as typeof row.discounted }
          : row,
      ),
    }));
    const { problems } = checkPairs({
      ...dataOf(7),
      guide: guide7,
      places,
      periods: wrongTable,
      tripDate,
      vehicleClass,
    });
    expect(problems).toContain(
      "SaveMore to National Irrigation Administration Regional Office VIII: ₱20.00 and ₱16.50 for 7 km, and the guide's 7 km gives ₱20.00 and ₱16.00",
    );
  });

  it("compares the fares to a route's own place for a guide spelling", () => {
    // The fixture of checkGuide, with the route's own place 0.5 km too far.
    const plate = "AXA9498";
    const row = (km: number, landmark: string) => ({
      km,
      landmark,
      regular_printed: "0.00",
      discounted_printed: "0.00",
    });
    const stop = (
      place_id: string,
      chainage_km: number,
      printed_direction: "inbound" | "outbound",
      printed_km: number,
    ) => ({
      lptrp_no: 3,
      place_id,
      chainage_km: km(chainage_km),
      printed_direction,
      printed_km,
      matrix_plate: plate,
    });
    const input = {
      route: { lptrp_no: 3, circuit_km: km(12.2) },
      stops: [
        stop("terminal", 0, "inbound", 0),
        stop("church", 10, "inbound", 10),
        stop("junction", 10.2, "outbound", 0),
        stop("own-corner", 11.7, "outbound", 1),
      ],
      guide: {
        ...guide8,
        plate,
        directions: [
          {
            rows: [
              row(0, "Terminal"),
              row(10, "Church"),
              row(10.2, "Junction"),
            ],
          },
          {
            rows: [
              row(0, "Junction"),
              row(1, "Sto Niño St Junction"),
              row(2, "Terminal"),
            ],
          },
        ],
      },
      places: [],
      periods,
      tripDate,
      vehicleClass,
    };
    expect(
      checkPairs({
        ...input,
        routePlaceIds: { "Sto Niño St Junction": "own-corner" },
      }).problems,
    ).toContain(
      "terminal to own-corner: ₱29.50 and ₱23.50 for 11.7 km, and the guide's 11.2 km gives ₱28.50 and ₱22.75",
    );
    // Without the route's own spellings, the guide has no km for that place.
    expect(checkPairs(input).problems).toEqual([]);
  });

  it("finds a route whose vehicle type has no current rate", () => {
    const { problems } = checkPairs({
      ...dataOf(9),
      guide: guide9,
      places,
      periods: [],
      tripDate,
      vehicleClass,
    });
    expect(problems).toContain(
      "Robinsons Place Tacloban to SaveMore: no rate for 5 km on 2026-09-28",
    );
  });
});

describe("sameLandmarks", () => {
  it("matches two guides of one route, whatever their vehicle types", () => {
    expect(sameLandmarks(guide7, airconGuide7)).toBe(true);
  });

  it("matches one place under two spellings", () => {
    const [toRobinsons, toDowntown] = guide9.directions;
    const respelled = {
      ...guide9,
      directions: [
        {
          rows: toRobinsons!.rows.map((row) =>
            row.landmark === "Robinsons Marasbaras"
              ? { ...row, landmark: "Robinsons" }
              : row,
          ),
        },
        toDowntown!,
      ],
    };
    expect(sameLandmarks(guide9, respelled)).toBe(true);
  });

  it("keeps a route's own spelling apart from the shared place", () => {
    // Route 7's guide prints "Corner Sto Niño St"; this one prints the
    // spelling that the route takes as its own place.
    const respelled = {
      ...guide7,
      directions: guide7.directions.map(({ rows }) => ({
        rows: rows.map((row) =>
          row.landmark === "Corner Sto Niño St"
            ? { ...row, landmark: "Sto Niño St Junction" }
            : row,
        ),
      })),
    };
    expect(sameLandmarks(guide7, respelled)).toBe(true);
    expect(
      sameLandmarks(guide7, respelled, {
        "Sto Niño St Junction": "own-corner",
      }),
    ).toBe(false);
  });

  it("doesn't match a guide that ends somewhere else", () => {
    expect(sameLandmarks(guide7, guide9)).toBe(false);
  });
});
