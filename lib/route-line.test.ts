import { describe, expect, it } from "vitest";

import { parseDataset } from "./dataset";
import {
  isTerminalStreet,
  kmAlongLine,
  lengthOffOfficial,
  lineLengthKm,
  lineProblems,
  roadSequence,
  shortStretchFlags,
  standInPins,
  stopsAlongLine,
} from "./route-line";
import {
  completeDataset,
  places as fixturePlaces,
  route7,
  route7Line,
  route7Stops,
} from "./test-fixtures";
import { km } from "./types";

// The fixture: a there-and-back line, 7 km north and 7 km back, with
// Robinsons pinned 2 km from the start (km 2 north, km 12.02 back).
const parse = (raw = completeDataset()) => {
  const dataset = parseDataset(raw);
  const route = dataset.routes[0]!;
  const line = dataset.lines[0]!;
  return { dataset, route, line };
};
const robinsons = { lat: 11.2213, lng: 125.0016 };

const problemsWith = (
  change: (raw: ReturnType<typeof completeDataset>) => void,
) => {
  const raw = completeDataset();
  change(raw);
  const { dataset, route, line } = parse(raw);
  return lineProblems(route, line, dataset.routeStops, dataset.places);
};

describe("lineLengthKm", () => {
  it("adds up every segment", () => {
    expect(lineLengthKm(parse().line)).toBeCloseTo(14.02, 2);
  });
});

describe("kmAlongLine", () => {
  const { line } = parse();

  it("finds a place on the pass the window points at", () => {
    expect(kmAlongLine(line, robinsons, 0, 3)).toBeCloseTo(2, 2);
    expect(kmAlongLine(line, robinsons, 11, 13)).toBeCloseTo(12.02, 2);
  });

  it("finds nothing when the window is past the end of the line", () => {
    expect(kmAlongLine(line, robinsons, 20, 21)).toBeUndefined();
  });
});

describe("lineProblems", () => {
  it("passes a line that follows the LPTRP and the matrix", () => {
    const { dataset, route, line } = parse();
    expect(
      lineProblems(route, line, dataset.routeStops, dataset.places),
    ).toEqual([]);
  });

  it("T8: rejects a long stretch on a street the LPTRP doesn't list", () => {
    const problems = problemsWith((raw) => {
      raw.lines["7.geojson"] = structuredClone(route7Line);
      const streets = (raw.lines["7.geojson"] as typeof route7Line).properties
        .streets;
      streets[2] = { ...streets[2]!, osm_name: "Dadison Street", to_km: 6.9 };
    });
    expect(problems).toContain(
      "T8: 400 m on Dadison Street from km 6.50, a street the LPTRP doesn't list",
    );
  });

  it("T8: allows a short unnamed link", () => {
    // The fixture already has a 60 m unnamed link before Justice Romualdez St.
    const { line } = parse();
    expect(line.properties.streets[2]).toMatchObject({ lptrp_name: null });
    expect(problemsWith(() => {})).toEqual([]);
  });

  it("T8: rejects streets in another order", () => {
    const problems = problemsWith((raw) => {
      const line = structuredClone(route7Line);
      line.properties.streets[3]!.lptrp_name = "Rizal Avenue";
      line.properties.streets[4]!.lptrp_name = "Justice Romualdez Street";
      raw.lines["7.geojson"] = line;
    });
    expect(problems[0]).toMatch(
      /^T8: the line runs Tabuan National Highway → Real Street → Rizal Avenue → Justice Romualdez Street/,
    );
  });

  it("T9: rejects a downtown loop run twice", () => {
    const problems = problemsWith((raw) => {
      const line = structuredClone(route7Line);
      // Rizal Avenue again after Avenida Veteranos.
      line.properties.streets.splice(6, 0, {
        lptrp_name: "Rizal Avenue",
        osm_name: "Rizal Avenue",
        from_km: 7.5,
        to_km: 7.6,
      });
      raw.lines["7.geojson"] = line;
    });
    expect(problems).toContain(
      "T9: the downtown loop runs Justice Romualdez Street → Rizal Avenue → Avenida Veteranos → Rizal Avenue; the LPTRP lists Justice Romualdez Street → Rizal Avenue → Avenida Veteranos, once and one way",
    );
  });

  it("T10: rejects a line more than 0.5 km from the closer of the two lengths", () => {
    const problems = problemsWith((raw) => {
      raw.routes = [{ ...route7, circuit_km: 14.8, official_length_km: 15 }];
    });
    expect(problems).toContain(
      "T10: the line is 14.022 km, 0.778 km from the fare guide's 14.8 km (0.278 km over the 0.5 km limit)",
    );
  });

  it("T10: measures from the route plan's length when that is closer", () => {
    const problems = problemsWith((raw) => {
      raw.routes = [{ ...route7, circuit_km: 15, official_length_km: 14.8 }];
    });
    expect(problems).toContain(
      "T10: the line is 14.022 km, 0.778 km from the route plan's 14.8 km (0.278 km over the 0.5 km limit)",
    );
  });

  it("T10: allows a line close to only one of the two lengths", () => {
    // 1.98 km from the route plan's length, but 0.02 km from the fare guide's.
    expect(
      problemsWith((raw) => {
        raw.routes = [{ ...route7, official_length_km: 16 }];
      }),
    ).toEqual([]);
  });

  it("T11: rejects a stretch between two landmarks more than 0.2 km off the guide", () => {
    const problems = problemsWith((raw) => {
      raw.routeStops = route7Stops.map((stop) =>
        stop.place_id === "robinsons" && stop.chainage_km === 2
          ? { ...stop, chainage_km: 2.5 }
          : stop,
      );
    });
    expect(problems).toContain(
      "T11: Robinsons (km 2.5) to Robinsons (km 12) is 10.022 km along the line and 9.5 km in the fare guide, 0.522 km apart (0.322 km over the 0.2 km limit)",
    );
  });

  // Pins on the fixture's way north, at these km from its start.
  const pinnedNorth = (
    raw: ReturnType<typeof completeDataset>,
    kms: number[],
  ) => {
    raw.places = kms.map((atKm, i) => ({
      id: `landmark-${i + 1}`,
      name: `Landmark ${i + 1}`,
      coords: {
        lat: 11.203314 + (atKm * (11.266266 - 11.203314)) / 7,
        lng: 125.0016,
        source: "manual",
      },
    }));
    raw.routeStops = kms.map((_, i) => ({
      ...route7Stops[0]!,
      place_id: `landmark-${i + 1}`,
      chainage_km: i,
    }));
  };

  it("T11: doesn't add small differences up along the route", () => {
    // 0.15 km long on one stretch after the other: the fourth landmark is
    // 0.45 km past its km from the start, but every stretch is within 0.2 km.
    // The last stretch, back to the first landmark, is short: only the
    // stretches between the landmarks are under test.
    const problems = problemsWith((raw) =>
      pinnedNorth(raw, [0, 1.15, 2.3, 3.45]),
    );
    expect(problems).toEqual([
      expect.stringMatching(
        /^T11: Landmark 4 \(km 3\) to Landmark 1 \(km 14\)/,
      ),
    ]);
  });

  it("T11: checks the last landmark back to the terminal, where the loop closes", () => {
    // Every stretch is right but the last: the line is 0.322 km longer than the guide.
    const problems = problemsWith((raw) => {
      pinnedNorth(raw, [0, 1, 2]);
      raw.routes = [{ ...route7, circuit_km: 13.7 }];
    });
    expect(problems).toEqual([
      "T11: Landmark 3 (km 2) to Landmark 1 (km 13.7) is 12.022 km along the line and 11.7 km in the fare guide, 0.322 km apart (0.122 km over the 0.2 km limit)",
    ]);
  });
});

// ADR 0027: names of one road count as one street, a listing the line only
// crosses is left out, and the terminal's own street may start and end the
// line. The fixture is route 7, with its LPTRP names changed.
describe("lineProblems with same roads, crossed streets and the terminal's street", () => {
  // The LPTRP names Real Street "Real Street Extension" on the way back.
  const backAsExtension =
    (more: { same_roads?: string[][] } = {}) =>
    (raw: ReturnType<typeof completeDataset>) => {
      const sequence = [...route7.street_sequence];
      sequence[6] = "Real Street Extension";
      raw.routes = [{ ...route7, street_sequence: sequence, ...more }];
    };
  const oneRoad = { same_roads: [["Real Street", "Real Street Extension"]] };

  it("fails T8 and T9 when the LPTRP gives one road two names", () => {
    const problems = problemsWith(backAsExtension());
    expect(problems).toContain(
      "T8: the line runs Tabuan National Highway → Real Street → Justice Romualdez Street → Rizal Avenue → Avenida Veteranos → Real Street → Tabuan National Highway; the LPTRP lists Tabuan National Highway → Real Street → Justice Romualdez Street → Rizal Avenue → Avenida Veteranos → Real Street Extension → Tabuan National Highway",
    );
    expect(problems.some((problem) => problem.startsWith("T9:"))).toBe(true);
  });

  it("passes when the route names them as one road", () => {
    const problems = problemsWith(backAsExtension(oneRoad));
    expect(problems).toEqual([]);
  });

  it("takes a same road's name from the line too", () => {
    // The line carries the second name; it is still the one road.
    const problems = problemsWith((raw) => {
      backAsExtension(oneRoad)(raw);
      const line = structuredClone(route7Line);
      line.properties.streets[6]!.lptrp_name = "Real Street Extension";
      raw.lines["7.geojson"] = line;
    });
    expect(problems).toEqual([]);
  });

  it("counts two names of one road in a row once", () => {
    // Out: Tabuan National Highway, then its "Extension", both on one road.
    const problems = problemsWith((raw) => {
      const sequence = [...route7.street_sequence];
      sequence.splice(2, 0, "Tabuan Extension");
      raw.routes = [
        {
          ...route7,
          street_sequence: sequence,
          same_roads: [["Tabuan National Highway", "Tabuan Extension"]],
        },
      ];
    });
    expect(problems).toEqual([]);
  });

  // The LPTRP lists Dadison Street between the highway and Real Street.
  const crossingDadison =
    (more: { crossed_streets?: { street: string; nth: number }[] } = {}) =>
    (raw: ReturnType<typeof completeDataset>) => {
      const sequence = [...route7.street_sequence];
      sequence.splice(2, 0, "Dadison Street");
      raw.routes = [{ ...route7, street_sequence: sequence, ...more }];
    };

  it("fails T8 when the LPTRP lists a street the line only crosses", () => {
    expect(problemsWith(crossingDadison())[0]).toMatch(
      /^T8: the line runs .*; the LPTRP lists Tabuan National Highway → Dadison Street → Real Street/,
    );
  });

  it("passes when the route names that listing as crossed", () => {
    const problems = problemsWith(
      crossingDadison({
        crossed_streets: [{ street: "Dadison Street", nth: 1 }],
      }),
    );
    expect(problems).toEqual([]);
  });

  it("leaves out only the crossed listing, not the street's others", () => {
    // Real Street is listed twice; the second listing is crossed, so the
    // line's second run on it is one too many.
    const problems = problemsWith((raw) => {
      raw.routes = [
        { ...route7, crossed_streets: [{ street: "Real Street", nth: 2 }] },
      ];
    });
    expect(problems[0]).toMatch(
      /^T8: the line runs .*; the LPTRP lists Tabuan National Highway → Real Street → Justice Romualdez Street → Rizal Avenue → Avenida Veteranos → Tabuan National Highway$/,
    );
  });

  // The terminal is on Bliss Road, and the line starts with 200 m on it.
  const fromBlissRoad = (raw: ReturnType<typeof completeDataset>) => {
    const sequence = [...route7.street_sequence];
    sequence[0] = "Marasbaras Bliss Road";
    sequence[sequence.length - 1] = "Marasbaras Bliss Road";
    raw.routes = [{ ...route7, street_sequence: sequence }];
    const line = structuredClone(route7Line);
    line.properties.streets[0]!.from_km = 0.2;
    line.properties.streets.unshift({
      lptrp_name: null,
      osm_name: "Bliss Road",
      from_km: 0,
      to_km: 0.2,
    });
    raw.lines["7.geojson"] = line;
  };

  it("allows the terminal's own street at the start of the line", () => {
    expect(problemsWith(fromBlissRoad)).toEqual([]);
  });

  it("still rejects the terminal's street away from the ends", () => {
    const problems = problemsWith((raw) => {
      fromBlissRoad(raw);
      const streets = (raw.lines["7.geojson"] as typeof route7Line).properties
        .streets;
      // Move the Bliss Road piece to the middle of the line.
      streets.splice(4, 0, streets.shift()!);
    });
    expect(problems).toContain(
      "T8: 200 m on Bliss Road from km 0.00, a street the LPTRP doesn't list",
    );
  });
});

// ADR 0029: a place listed between the terminals is a point of the line. The
// fixture's Real Street now goes in to a terminal and comes out again.
describe("lineProblems with a place between the terminals", () => {
  const throughTerminal =
    (lng: number, named = true) =>
    (raw: ReturnType<typeof completeDataset>) => {
      const sequence = [...route7.street_sequence];
      sequence.splice(3, 0, "Old Terminal", "Real Street");
      raw.routes = [
        {
          ...route7,
          street_sequence: sequence,
          ...(named && {
            passed_places: [{ name: "Old Terminal", lat: 11.2213, lng }],
          }),
        },
      ];
    };

  it("passes a line that goes through the place, and counts the street either side once", () => {
    expect(problemsWith(throughTerminal(125.0016))).toEqual([]);
  });

  it("fails T8 when the line stays away from the place", () => {
    const problems = problemsWith(throughTerminal(125.0036));
    expect(problems).toEqual([
      "T8: the line doesn't pass Old Terminal, which the LPTRP lists on the way: it stays 196 m away (the limit is 50 m)",
    ]);
  });

  it("still takes a place with no position as a street", () => {
    expect(problemsWith(throughTerminal(125.0016, false))[0]).toMatch(
      /^T8: the line runs .* → Real Street → Old Terminal → Real Street → /,
    );
  });
});

// ADR 0036: route 18's plan lists a road that has no name, on the map or in the
// plan, and its line uses a short piece of a street out of its turn.
describe("lineProblems with an unnamed road of the plan and short links", () => {
  const NAME = "(unnamed road towards Bliss Sagkahan)";
  const withPiece =
    (name: string, lng: number, kmLong: number, osm = "") =>
    (raw: ReturnType<typeof completeDataset>) => {
      const sequence = [...route7.street_sequence];
      sequence.splice(3, 0, name, "Real Street");
      raw.routes = [
        {
          ...route7,
          street_sequence: sequence,
          passed_places: [{ name, lat: 11.2303, lng }],
        },
      ];
      const line = structuredClone(route7Line);
      const streets = line.properties.streets;
      const at = streets.findIndex((s) => s.lptrp_name === "Real Street");
      const real = streets[at]!;
      // The middle of the piece is the point of the line nearest to the place.
      const middle = kmAlongLine(
        parse().line,
        { lat: 11.2303, lng: 125.0016 },
        real.from_km,
        real.to_km,
      )!;
      streets.splice(
        at,
        1,
        { ...real, to_km: middle - kmLong / 2 },
        {
          lptrp_name: osm === "" ? null : osm,
          osm_name: osm,
          from_km: middle - kmLong / 2,
          to_km: middle + kmLong / 2,
        },
        { ...real, from_km: middle + kmLong / 2 },
      );
      raw.lines["7.geojson"] = line;
    };

  it("allows an unnamed road over the limit at the position of the listing", () => {
    expect(problemsWith(withPiece(NAME, 125.0016, 0.3))).toEqual([]);
  });

  it("still rejects an unnamed road by a place that has a name", () => {
    expect(problemsWith(withPiece("Old Terminal", 125.0016, 0.3))).toEqual([
      expect.stringMatching(/^T8: 300 m on an unnamed road/),
    ]);
  });

  it("still rejects an unnamed road away from the position", () => {
    expect(problemsWith(withPiece(NAME, 125.0036, 0.3))).toContainEqual(
      expect.stringMatching(/^T8: 300 m on an unnamed road/),
    );
  });

  it("leaves out a short link on a listed street, and rejects a longer one", () => {
    const highway = "Tabuan National Highway";
    expect(problemsWith(withPiece(NAME, 125.0016, 0.1, highway))).toEqual([]);
    expect(
      problemsWith(withPiece(NAME, 125.0016, 0.3, highway)),
    ).toContainEqual(expect.stringMatching(/^T8: the line runs/));
  });
});

describe("roadSequence", () => {
  it("keeps the terminals, maps each same road, drops a crossed listing and counts a road in a row once", () => {
    expect(
      roadSequence({
        street_sequence: [
          "Kassel City Mindanao Drive",
          "Tawi-Tawi Street",
          "Luzon Avenue Extension",
          "Montilla Street",
          "Entrance Road",
          "Maharlika Highway",
          "Kassel City Entrance Road",
          "Montilla Street",
          "Mindanao Drive",
        ],
        same_roads: [
          [
            "Luzon Avenue Extension",
            "Entrance Road",
            "Kassel City Entrance Road",
          ],
        ],
        crossed_streets: [{ street: "Montilla Street", nth: 1 }],
      }),
    ).toEqual([
      "Kassel City Mindanao Drive",
      "Tawi-Tawi Street",
      "Luzon Avenue Extension",
      "Maharlika Highway",
      "Luzon Avenue Extension",
      "Montilla Street",
      "Mindanao Drive",
    ]);
  });
});

describe("isTerminalStreet", () => {
  const route = {
    street_sequence: ["Kassel City Mindanao Drive", "Mindanao Drive"],
  };

  it("finds a street the terminal is named by", () => {
    expect(isTerminalStreet(route, "Mindanao Drive")).toBe(true);
    expect(isTerminalStreet(route, "mindanao drive")).toBe(true);
  });

  it("matches whole words only, and never an unnamed road", () => {
    expect(isTerminalStreet(route, "Mindanao Dr")).toBe(false);
    expect(isTerminalStreet(route, "Anao Drive")).toBe(false);
    expect(isTerminalStreet(route, "")).toBe(false);
  });
});

// ADR 0026: a stretch the route names as short is compared with the km of the
// LPTRP's streets, and passes with a flag. The fixture's landmarks sit on its
// way north at these line km; the circuit makes the last stretch, back to
// Landmark 1, fit the guide.
describe("lineProblems with a short stretch", () => {
  const pinnedNorth = (
    raw: ReturnType<typeof completeDataset>,
    kms: number[],
  ) => {
    raw.places = kms.map((atKm, i) => ({
      id: `landmark-${i + 1}`,
      name: `Landmark ${i + 1}`,
      coords: {
        lat: 11.203314 + (atKm * (11.266266 - 11.203314)) / 7,
        lng: 125.0016,
        source: "manual",
      },
    }));
    raw.routeStops = kms.map((_, i) => ({
      ...route7Stops[0]!,
      place_id: `landmark-${i + 1}`,
      chainage_km: i,
    }));
  };
  // Landmark 3 (km 2) to Landmark 4 (km 3) is 0.4 km on the line.
  const shortAtTheEnd = (
    raw: ReturnType<typeof completeDataset>,
    shortStretches: { from_km: number; to_km: number; road_km: number }[],
    kms = [0, 1, 2, 2.4],
  ) => {
    pinnedNorth(raw, kms);
    raw.routes = [
      {
        ...route7,
        circuit_km: 3 + 14.022 - kms[3]!,
        short_stretches: shortStretches,
      },
    ];
  };
  const resultsWith = (
    change: (raw: ReturnType<typeof completeDataset>) => void,
  ) => {
    const raw = completeDataset();
    change(raw);
    const { dataset, route, line } = parse(raw);
    return {
      problems: lineProblems(route, line, dataset.routeStops, dataset.places),
      flags: shortStretchFlags(route, line, dataset.routeStops, dataset.places),
    };
  };

  it("fails the stretch when the route names none, as before", () => {
    expect(resultsWith((raw) => shortAtTheEnd(raw, [])).problems).toEqual([
      "T11: Landmark 3 (km 2) to Landmark 4 (km 3) is 0.4 km along the line and 1 km in the fare guide, 0.6 km apart (0.4 km over the 0.2 km limit)",
    ]);
  });

  it("passes a named short stretch, with a flag", () => {
    const { problems, flags } = resultsWith((raw) =>
      shortAtTheEnd(raw, [{ from_km: 2, to_km: 3, road_km: 0.4 }]),
    );
    expect(problems).toEqual([]);
    expect(flags).toEqual([
      "T11: Landmark 3 (km 2) to Landmark 4 (km 3) is a short stretch: 0.4 km along the line, 1 km in the fare guide and 0.4 km on the LPTRP's streets (ADR 0026)",
    ]);
  });

  it("still fails a stretch outside it", () => {
    // Landmark 1 to Landmark 2 is 1.5 km on the line and 1 km in the guide.
    const { problems } = resultsWith((raw) =>
      shortAtTheEnd(
        raw,
        [{ from_km: 2, to_km: 3, road_km: 0.4 }],
        [0, 1.5, 2.5, 2.9],
      ),
    );
    expect(problems).toEqual([
      "T11: Landmark 1 (km 0) to Landmark 2 (km 1) is 1.5 km along the line and 1 km in the fare guide, 0.5 km apart (0.3 km over the 0.2 km limit)",
    ]);
  });

  it("fails a short stretch more than 0.2 km off its km on the road", () => {
    const { problems, flags } = resultsWith((raw) =>
      shortAtTheEnd(raw, [{ from_km: 2, to_km: 3, road_km: 0.7 }]),
    );
    expect(problems).toEqual([
      "T11: Landmark 3 (km 2) to Landmark 4 (km 3) is a short stretch: 0.4 km along the line and 0.7 km on the LPTRP's streets, 0.3 km apart (0.1 km over the 0.2 km limit)",
    ]);
    expect(flags).toEqual([]);
  });

  it("covers every stretch between the landmarks inside it", () => {
    // Landmarks 2 to 4 are crowded into 0.6 km of line, and the guide gives 2.
    const { problems, flags } = resultsWith((raw) =>
      shortAtTheEnd(
        raw,
        [{ from_km: 1, to_km: 3, road_km: 0.6 }],
        [0, 1, 1.3, 1.6],
      ),
    );
    expect(problems).toEqual([]);
    expect(flags).toHaveLength(1);
  });

  it("can end where the loop closes, at the km 0 landmark", () => {
    // Landmark 3 (km 2) back to Landmark 1 is 12.022 km on the line, 13 in the guide.
    const { problems, flags } = resultsWith((raw) => {
      pinnedNorth(raw, [0, 1, 2]);
      raw.routes = [
        {
          ...route7,
          circuit_km: 15,
          short_stretches: [{ from_km: 2, to_km: 15, road_km: 12.022 }],
        },
      ];
    });
    expect(problems).toEqual([]);
    expect(flags).toEqual([
      "T11: Landmark 3 (km 2) to Landmark 1 (km 15) is a short stretch: 12.022 km along the line, 13 km in the fare guide and 12.022 km on the LPTRP's streets (ADR 0026)",
    ]);
  });

  it("fails a short stretch with no pin at one end", () => {
    const { problems } = resultsWith((raw) => {
      shortAtTheEnd(raw, [{ from_km: 2, to_km: 3, road_km: 0.4 }]);
      delete (raw.places as { coords?: unknown }[])[3]!.coords;
    });
    expect(problems).toContain(
      "T11: the short stretch from km 2 to km 3 needs a pinned landmark at each end",
    );
  });
});

describe("standInPins", () => {
  it("places each landmark with no pin between the pinned ones either side", () => {
    // Only Robinsons is pinned: km 2 (2 km up the line) and km 12 (12.02 km).
    // Savemore (km 7) is halfway between them; NIA (km 0) is halfway from
    // Robinsons at km 12 round past the end of the loop to Robinsons at km 2.
    const { dataset, line } = parse();
    const pins = standInPins(
      line,
      dataset.routeStops,
      dataset.places,
      dataset.routes[0]!.circuit_km!,
    );
    expect(
      pins.map((pin) => [
        pin.id,
        pin.stop.chainage_km,
        Number(pin.lineKm.toFixed(2)),
      ]),
    ).toEqual([
      ["nia", 0, 0],
      ["savemore", 7, 7.01],
    ]);
    expect(pins[0]!.coords.lat).toBeCloseTo(11.203314, 5);
    expect(pins[0]!.coords.lng).toBeCloseTo(125.0016, 5);
  });

  it("gives none when no landmark of the route is pinned", () => {
    const raw = completeDataset();
    raw.places = fixturePlaces.map(({ id, name }) => ({ id, name }));
    const { dataset, route, line } = parse(raw);
    expect(
      standInPins(line, dataset.routeStops, dataset.places, route.circuit_km!),
    ).toEqual([]);
  });
});

describe("lineProblems for a landmark with no pin", () => {
  it("T11: rejects it when no landmark is pinned to place it between", () => {
    const problems = problemsWith((raw) => {
      raw.places = fixturePlaces.map(({ id, name }) => ({ id, name }));
    });
    expect(problems).toContain(
      "T11: NIA has no pin, and no pinned landmark to place a stand-in pin between",
    );
  });

  it("T11: allows a landmark passed both ways when its stand-in pins meet", () => {
    // Savemore at km 1 north and km 13 back: 1 km from the start both ways,
    // across the street from each other.
    const problems = problemsWith((raw) => {
      raw.routeStops = [
        ...route7Stops.filter((stop) => stop.place_id !== "savemore"),
        { ...route7Stops[0]!, place_id: "savemore", chainage_km: 1 },
        { ...route7Stops[0]!, place_id: "savemore", chainage_km: 13 },
      ];
    });
    expect(problems).toEqual([]);
  });

  it("T11: rejects a landmark whose stand-in pins land far apart", () => {
    // Savemore at km 7, the top of the line, and km 13, near its start.
    const problems = problemsWith((raw) => {
      raw.routeStops = [
        ...route7Stops,
        { ...route7Stops[0]!, place_id: "savemore", chainage_km: 13 },
      ];
    });
    expect(problems).toEqual([
      "T11: Savemore has no pin, and its stand-in pins at km 7 and km 13 are 6 km apart (5.8 km over the 0.2 km limit)",
    ]);
  });
});

describe("stopsAlongLine", () => {
  it("places each pinned stop on its pass, in chainage order", () => {
    const { dataset, line } = parse();
    expect(
      stopsAlongLine(line, dataset.routeStops, dataset.places).map(
        ({ stop, lineKm }) => [stop.chainage_km, Number(lineKm?.toFixed(2))],
      ),
    ).toEqual([
      [2, 2],
      [12, 12.02],
    ]);
  });
});

describe("lengthOffOfficial", () => {
  it("compares a line with twice a one-way plan length (ADR 0030)", () => {
    const route19 = { official_length_km: km(5.03), circuit_km: km(11) };
    expect(lengthOffOfficial(10.11, route19).source).toBe("fare guide");
    expect(
      lengthOffOfficial(10.11, { ...route19, plan_length_one_way: true }),
    ).toEqual({ source: "route plan", officialKm: 10.06, offKm: 0.05 });
  });

  it("counts the named stretches where the route plan decides (route 17, ADR 0033)", () => {
    const route17 = {
      official_length_km: km(9.65),
      plan_length_one_way: true as const,
      circuit_km: km(20),
      short_stretches: [{ from_km: km(10), to_km: km(11), road_km: km(2) }],
    };
    expect(lengthOffOfficial(20.69, route17).overKm).toBe(0.19);
    expect(
      lengthOffOfficial(20.69, { ...route17, plan_decides: true }),
    ).toEqual({
      source: "fare guide with its named stretches",
      officialKm: 21,
      offKm: 0.31,
    });
  });

  const route10 = { official_length_km: km(17.45), circuit_km: km(17.6) };

  it("compares a length with the closer of the two official lengths", () => {
    expect(lengthOffOfficial(17.2, route10)).toEqual({
      source: "route plan",
      officialKm: 17.45,
      offKm: 0.25,
    });
    expect(lengthOffOfficial(18.77, route10)).toEqual({
      source: "fare guide",
      officialKm: 17.6,
      offKm: 1.17,
      overKm: 0.67,
    });
  });

  it("uses the route plan alone when the route has no fare guide", () => {
    expect(lengthOffOfficial(17.6, { official_length_km: km(17.45) })).toEqual({
      source: "route plan",
      officialKm: 17.45,
      offKm: 0.15,
    });
  });
});
