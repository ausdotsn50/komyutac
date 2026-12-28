import { describe, expect, it } from "vitest";

import { guideLoop, outboundStartKm } from "./guide-loop.mts";

const rows = (list: [km: number, landmark: string][]) =>
  list.map(([km, landmark]) => ({ km, landmark }));

describe("outboundStartKm", () => {
  it("starts outbound where inbound ends", () => {
    // Route 10: inbound ends at Savemore, km 8.8, where outbound starts.
    const inbound = rows([
      [0, "DZR Airport"],
      [8.8, "Savemore"],
    ]);
    const outbound = rows([
      [0, "Savemore"],
      [8.8, "DZR Airport"],
    ]);
    expect(outboundStartKm(inbound, outbound)).toBe(8.8);
  });

  it("starts outbound earlier where the two overlap downtown (ADR 0028)", () => {
    // Route 3: inbound ends at Savemore, km 10.7; outbound starts at Gomez St
    // Junction and reaches Savemore at its km 1.
    const inbound = rows([
      [0, "Rainbow Village Junction"],
      [10, "Paterno St Junction"],
      [10.7, "Savemore"],
    ]);
    const outbound = rows([
      [0, "Gomez St Junction"],
      [1, "Savemore"],
      [2, "EVSU"],
      [10.2, "Rainbow Village Junction"],
    ]);
    expect(outboundStartKm(inbound, outbound)).toBe(9.7);
  });

  it("finds the place under another spelling of the same landmark", () => {
    const inbound = rows([
      [0, "NIA"],
      [6.3, "Corner Sto Niño St"],
    ]);
    const outbound = rows([
      [0, "Savemore"],
      [0.4, "Sto Niño St Junction"],
      [7, "NIA"],
    ]);
    expect(outboundStartKm(inbound, outbound)).toBe(5.9);
  });

  it("keeps a route's own spelling apart from the shared place", () => {
    // The route's own place for "Sto Niño St Junction" is another corner, so
    // outbound never passes where inbound ends.
    const inbound = rows([
      [0, "NIA"],
      [6.3, "Corner Sto Niño St"],
    ]);
    const outbound = rows([
      [0, "Savemore"],
      [0.4, "Sto Niño St Junction"],
      [7, "NIA"],
    ]);
    const own = { "Sto Niño St Junction": "own-corner" };
    expect(outboundStartKm(inbound, outbound, own)).toBeUndefined();
  });

  it("gives nothing when outbound never passes where inbound ends", () => {
    const inbound = rows([
      [0, "NIA"],
      [7, "Savemore"],
    ]);
    const outbound = rows([
      [0, "Plaza Rizal"],
      [7, "NIA"],
    ]);
    expect(outboundStartKm(inbound, outbound)).toBeUndefined();
  });

  it("gives nothing when outbound reaches it further than inbound is long", () => {
    const inbound = rows([
      [0, "NIA"],
      [1.5, "Savemore"],
    ]);
    const outbound = rows([
      [0, "Plaza Rizal"],
      [2, "Savemore"],
      [7, "NIA"],
    ]);
    expect(outboundStartKm(inbound, outbound)).toBeUndefined();
  });
});

describe("guideLoop", () => {
  it("leaves out a stop on one way only, and keeps the km (ADR 0034)", () => {
    // Route 15: the route plan's road passes the mosque only on the way out.
    const guide = {
      directions: [
        {
          rows: rows([
            [0, "Savemore"],
            [2, "Tacloban City Mosque"],
            [16, "Sta Elena"],
          ]),
        },
        {
          rows: rows([
            [0, "Sta Elena"],
            [14, "Tacloban City Mosque"],
            [18, "Savemore"],
          ]),
        },
      ],
    };
    const loop = guideLoop(guide, 1, 15, undefined, [14]);
    expect(loop?.circuitKm).toBe(34);
    expect(
      loop?.stops.map((stop) => [stop.place_id, stop.chainage_km]),
    ).toEqual([
      ["sta-elena", 0],
      ["savemore", 18],
      ["tacloban-city-mosque", 20],
    ]);
  });
});
