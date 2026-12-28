import { describe, expect, it } from "vitest";

import { routeRepository } from "./data";
import { incompleteShown } from "./shown-routes";

const shown = (setting: string | undefined) =>
  routeRepository.listRoutes({ includeIncomplete: incompleteShown(setting) });

describe("the routes a build shows", () => {
  it("shows complete routes only when nothing is set, as on the live site", () => {
    for (const setting of [undefined, "", "0", "true"]) {
      expect(incompleteShown(setting)).toBe(false);
    }
    expect(
      shown(undefined).every(
        (route) => routeRepository.missingParts(route).length === 0,
      ),
    ).toBe(true);
  });

  it("adds only the routes that wait for their final check in the test version", () => {
    const allowed = ["checked_line", "accepted_pins"];
    const uat = shown("uat");
    expect(
      uat.flatMap((route) =>
        routeRepository
          .missingParts(route)
          .filter((part) => !allowed.includes(part)),
      ),
    ).toEqual([]);
    // Routes 14 and 20 have no fare guide, so they have no fares.
    expect(uat.map((route) => route.lptrp_no)).not.toContain(14);
    expect(uat.map((route) => route.lptrp_no)).not.toContain(20);
    expect(uat.length).toBeGreaterThan(shown(undefined).length);
  });

  it("shows all 20 routes in the development preview", () => {
    expect(shown("1")).toHaveLength(20);
  });
});
