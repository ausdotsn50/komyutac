import { describe, expect, it } from "vitest";

import { guidePlaceId } from "./guide-places.mts";

// A route whose guide prints "Sto Niño St Junction" at another corner than
// route 7's: its entry in the route table gives the spelling its own place.
const OWN_PLACE = {
  "Sto Niño St Junction": "cor-justice-romualdez-st-sto-nino-st",
};

describe("guidePlaceId", () => {
  it("gives a route's own spelling its own place", () => {
    expect(guidePlaceId("Sto Niño St Junction", OWN_PLACE)).toBe(
      "cor-justice-romualdez-st-sto-nino-st",
    );
  });

  it("keeps the shared place for a route without its own", () => {
    expect(guidePlaceId("Sto Niño St Junction")).toBe("corner-sto-nino-st");
    expect(guidePlaceId("Sto Niño St Junction", {})).toBe("corner-sto-nino-st");
  });

  it("finds the route's other landmarks as before", () => {
    expect(guidePlaceId("Kalipayan Rd Junction", OWN_PLACE)).toBe(
      "kalipayan-road",
    );
    expect(guidePlaceId("Savemore", OWN_PLACE)).toBe("savemore");
    expect(guidePlaceId("Tea Cup Café", OWN_PLACE)).toBe("tea-cup-cafe");
  });

  // "ñ" as "n" and a combining tilde, as a guide can store it.
  const DECOMPOSED = "Sto Nin\u0303o St Junction";

  it("gives a decomposed spelling the same place as the composed one", () => {
    expect(guidePlaceId(DECOMPOSED, OWN_PLACE)).toBe(
      "cor-justice-romualdez-st-sto-nino-st",
    );
    expect(guidePlaceId(DECOMPOSED)).toBe("corner-sto-nino-st");
  });

  it("finds a route's own spelling written decomposed", () => {
    expect(
      guidePlaceId("Sto Niño St Junction", { [DECOMPOSED]: "own-corner" }),
    ).toBe("own-corner");
  });
});
