import { describe, expect, it } from "vitest";

import { namePieces, type RouterStep } from "./line-pieces.mts";
import type { Position, Road } from "./route-road.mts";

/** A point so many metres east and north of a corner in the city. */
const at = (east: number, north: number): Position => [
  125 + east / 109_190,
  11.24 + north / 110_574,
];
type Points = [east: number, north: number][];
const road = (name: string, points: Points): Road => ({
  name,
  oneway: false,
  line: points.map(([x, y]) => at(x, y)),
});
const step = (
  name: string,
  points: Points,
  more: { type?: string; crossings?: Points; rotary_name?: string } = {},
): RouterStep => ({
  name,
  rotary_name: more.rotary_name,
  distance: points.length > 1 ? 100 : 0,
  maneuver: { type: more.type ?? "turn" },
  intersections: [points[0]!, ...(more.crossings ?? [])].map(([x, y]) => ({
    location: at(x, y),
  })),
  geometry: { coordinates: points.map(([x, y]) => at(x, y)) },
});
const named = (pieces: ReturnType<typeof namePieces>) =>
  pieces.map(({ osm, lptrp, coordinates }) => [osm, lptrp, coordinates.length]);

// Gutan Street runs south to the avenue, which runs east. The router joins
// the avenue's first 80 m to the step on Gutan Street, as on route 13.
describe("namePieces where a street changes its name inside a step", () => {
  const roads = [
    road("Gutan Street", [
      [0, 200],
      [0, 0],
    ]),
    road("Lourdes Avenue", [
      [-100, 0],
      [300, 0],
    ]),
  ];
  const steps = [
    step(
      "Gutan Street",
      [
        [0, 200],
        [0, 100],
        [0, 0],
        [40, 0],
        [80, 0],
      ],
      {
        type: "depart",
        crossings: [
          [0, 100],
          [0, 0],
        ],
      },
    ),
    step("Lourdes Avenue", [
      [80, 0],
      [300, 0],
    ]),
  ];
  const streetNames = { "Guran Street": ["Gutan Street"] };

  it("gives the part after the junction the name of the road it runs on", () => {
    expect(named(namePieces([{ steps }], streetNames, roads))).toEqual([
      ["Gutan Street", "Guran Street", 3],
      ["Lourdes Avenue", null, 4],
    ]);
  });

  it("does the same when the next street starts in the next leg", () => {
    const legs = steps.map((each) => ({ steps: [each] }));
    expect(named(namePieces(legs, streetNames, roads))).toEqual([
      ["Gutan Street", "Guran Street", 3],
      ["Lourdes Avenue", null, 4],
    ]);
  });

  it("keeps the router's name where the map doesn't put the part on a neighbour", () => {
    const onlyGutan = [
      roads[0]!,
      road("Other Street", [
        [-100, 0],
        [300, 0],
      ]),
    ];
    expect(named(namePieces([{ steps }], streetNames, onlyGutan))).toEqual([
      ["Gutan Street", "Guran Street", 5],
      ["Lourdes Avenue", null, 2],
    ]);
  });
});

// The highway comes in from the west and Anibong Road leaves to the east, at
// one point of the ring, as on route 1's way in.
describe("namePieces at a rotonda that the path only touches", () => {
  const roads = [
    road("Highway", [
      [-200, 0],
      [0, 0],
    ]),
    road("Anibong Road", [
      [0, 0],
      [200, 0],
    ]),
    road("Naga-Naga Rotonda", [
      [0, 0],
      [20, 20],
      [0, 40],
      [-20, 20],
      [0, 0],
    ]),
  ];
  const onto = step(
    "Highway",
    [
      [-200, 0],
      [0, 0],
    ],
    { type: "depart" },
  );
  const off = step(
    "Anibong Road",
    [
      [0, 0],
      [200, 0],
    ],
    { type: "exit rotary" },
  );
  const streets = { Highway: [], "Anibong Road": [] };
  const withRotonda = {
    ...streets,
    "Naga-naga Highway": ["Naga-Naga Rotonda"],
  };

  it("adds the rotonda as a piece of one point when the route plan lists it", () => {
    expect(
      named(namePieces([{ steps: [onto, off] }], withRotonda, roads)),
    ).toEqual([
      ["Highway", "Highway", 2],
      ["Naga-Naga Rotonda", "Naga-naga Highway", 1],
      ["Anibong Road", "Anibong Road", 2],
    ]);
  });

  it("adds nothing when the route plan doesn't list the rotonda", () => {
    expect(named(namePieces([{ steps: [onto, off] }], streets, roads))).toEqual(
      [
        ["Highway", "Highway", 2],
        ["Anibong Road", "Anibong Road", 2],
      ],
    );
  });

  it("adds nothing when the router already sends the rotonda's own step", () => {
    const ring = step(
      "Anibong Road",
      [
        [0, 0],
        [20, 20],
        [0, 40],
      ],
      { type: "rotary", rotary_name: "Naga-Naga Rotonda" },
    );
    const leave = {
      ...off,
      geometry: { coordinates: [at(0, 40), at(200, 0)] },
    };
    expect(
      named(namePieces([{ steps: [onto, ring, leave] }], withRotonda, roads)),
    ).toEqual([
      ["Highway", "Highway", 2],
      ["Naga-Naga Rotonda", "Naga-naga Highway", 3],
      ["Anibong Road", "Anibong Road", 2],
    ]);
  });
});
