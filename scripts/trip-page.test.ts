// What pnpm data:trips-check reads on a trip page, and how it compares that
// with the five trips. The texts are what a phone-sized browser read on the
// page of route 8's full trip to downtown, with the Fare tab and then the
// Info tab open.
import { describe, expect, it } from "vitest";

import type { ExpectedTrip } from "./five-trips.mts";
import { checkTripPage, tripsSummary } from "./trip-page.mts";
import { centavos, km } from "../lib/types";

const SOURCE =
  "Fares: LTFRB traditional PUJ fare guide (PDF)\n, opens in a new tab\n, effective 28 Sep 2026\n\nMap: Protomaps © OpenStreetMap";

const page = {
  fareTab: `Loading the map\n\nNew Bus Terminal\n\nTacloban City – New Bus Terminal\n\nFare\nInfo\nRegular\nEveryone else\n₱14.00\nDiscounted, 20% off\nStudent, senior, PWD\n₱11.25\n\nCalculated for 3.9 km. The LTFRB fare table lists whole km only.\n\nHave ₱14 ready for regular, ₱11 for discounted\n\n${SOURCE}`,
  infoTab: `Loading the map\n\nNew Bus Terminal\n\nTacloban City – New Bus Terminal\n\nFare\nInfo\nDistance\n3.9 km, Tacloban City fare-landmark matrix\nFare guide\nLTFRB, effective 28 Sep 2026\nLandmarks on this ride\nTacloban New Bus Terminal\n, where you board\nkm 0\nSaveMore\n, where you get off\nkm 3.9\n20% discount\n\nStudents, senior citizens and PWDs pay 20% less, every day, including weekends and holidays.\n\n${SOURCE}`,
};

const expected: ExpectedTrip = {
  kind: "full trip to downtown",
  from: "Tacloban New Bus Terminal",
  to: "SaveMore",
  path: "/trip/new-bus-terminal/savemore/8-traditional",
  km: km(3.9),
  regular: centavos(1400),
  discounted: centavos(1125),
  vehicleClass: "traditional_puj",
  effectiveFrom: "2026-09-28",
  provisional: false,
};

/** The page with one piece of the Fare tab's text replaced. */
const fareTabWith = (from: string, to: string) => ({
  ...page,
  fareTab: page.fareTab.replace(from, to),
});

describe("checkTripPage", () => {
  it("finds nothing wrong when the page shows the expected trip", () => {
    expect(checkTripPage(expected, page)).toEqual([]);
  });

  it("fails on a changed expected fare", () => {
    expect(
      checkTripPage({ ...expected, regular: centavos(1450) }, page),
    ).toEqual(["the screen shows ₱14.00 regular, not ₱14.50"]);
    expect(
      checkTripPage({ ...expected, discounted: centavos(1100) }, page),
    ).toEqual(["the screen shows ₱11.25 discounted, not ₱11.00"]);
  });

  it("fails on a changed expected km", () => {
    expect(checkTripPage({ ...expected, km: km(4) }, page)).toEqual([
      "the screen shows 3.9 km, not 4 km",
    ]);
  });

  it("fails when the two fares don't show together", () => {
    expect(
      checkTripPage(
        expected,
        fareTabWith("Discounted, 20% off\nStudent, senior, PWD\n₱11.25\n", ""),
      ),
    ).toEqual(["the screen shows the regular fare without the discounted one"]);
    expect(
      checkTripPage(
        expected,
        fareTabWith("Regular\nEveryone else\n₱14.00\n", ""),
      ),
    ).toEqual(["the screen shows the discounted fare without the regular one"]);
  });

  it("fails on an official fare without 2 decimals", () => {
    expect(
      checkTripPage(
        expected,
        fareTabWith("Everyone else\n₱14.00", "Everyone else\n₱14"),
      ),
    ).toEqual([
      "the screen shows the regular fare as ₱14, not with 2 decimals",
    ]);
  });

  it("fails when the fare's source is missing or another guide", () => {
    expect(
      checkTripPage(expected, {
        ...page,
        fareTab: page.fareTab.replace(SOURCE, ""),
      }),
    ).toEqual(["the screen names no fare guide"]);
    expect(
      checkTripPage({ ...expected, vehicleClass: "aircon_modern_puj" }, page),
    ).toEqual([
      "the screen names the LTFRB traditional PUJ fare guide, effective 28 Sep 2026, not the LTFRB aircon modern PUJ fare guide, effective 28 Sep 2026",
    ]);
  });

  it("wants the Provisional tag only while the rate is provisional", () => {
    expect(checkTripPage({ ...expected, provisional: true }, page)).toEqual([
      "the screen shows no Provisional tag, and the rate is provisional",
    ]);
    const tagged = fareTabWith(
      "effective 28 Sep 2026\n",
      "effective 28 Sep 2026 Provisional\n",
    );
    expect(checkTripPage({ ...expected, provisional: true }, tagged)).toEqual(
      [],
    );
    expect(checkTripPage(expected, tagged)).toEqual([
      "the screen shows a Provisional tag, and the rate is not provisional",
    ]);
  });
});

describe("tripsSummary", () => {
  it("counts trip pages apart from problems with the five trips", () => {
    expect(
      tripsSummary({ pagesChecked: 5, pagesSame: 5, fiveTripProblems: 2 }),
    ).toEqual({
      lines: [
        "5 of 5 trip pages show as expected.",
        "2 problems with the five trips.",
      ],
      failed: true,
    });
  });

  it("passes only when every page shows its trip and the trips have no problem", () => {
    expect(
      tripsSummary({ pagesChecked: 5, pagesSame: 5, fiveTripProblems: 0 }),
    ).toEqual({
      lines: ["5 of 5 trip pages show as expected."],
      failed: false,
    });
    expect(
      tripsSummary({ pagesChecked: 5, pagesSame: 4, fiveTripProblems: 0 })
        .failed,
    ).toBe(true);
    expect(
      tripsSummary({ pagesChecked: 0, pagesSame: 0, fiveTripProblems: 0 })
        .failed,
    ).toBe(true);
  });
});
