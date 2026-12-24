// Reads what a trip page shows and compares it with one of the five trips,
// for scripts/trips-check.mts (docs/route-data-sop.md, step 6). It reads the
// text a browser shows, as a commuter reads it, so it needs no browser
// itself and Vitest covers it.
import { formatDate } from "../lib/dates";
import { formatKm } from "../lib/distance";
import { formatPeso } from "../lib/money";
import { VEHICLE_WORDS } from "../lib/route-words";
import type { Centavos } from "../lib/types";
import type { ExpectedTrip } from "./five-trips.mts";
import { toCentavos } from "./guide-fares.mts";

/** The text a browser shows on a trip page, with each tab open. */
export type TripPageText = { fareTab: string; infoTab: string };

/** An official fare as shown: "₱14.00", or "₱14" when it lacks its decimals. */
const PESO = String.raw`₱\d+(?:\.\d+)?`;

const fareAfter = (text: string, label: string) =>
  new RegExp(String.raw`${label}\s+(${PESO})`).exec(text)?.[1];

/** "₱14.00" in centavos, or undefined when it doesn't have 2 decimals. */
const twoDecimals = (shown: string): Centavos | undefined =>
  /^₱\d+\.\d{2}$/.test(shown) ? toCentavos(shown.slice(1)) : undefined;

/**
 * Where the page says its fares come from, in its small print: "LTFRB
 * traditional PUJ fare guide, effective 28 Sep 2026". The link's words for
 * screen readers are left out.
 */
function sourceOf(text: string) {
  const line = /Fares:([\s\S]*?)(?:\n\n|$)/.exec(text)?.[1];
  if (!line) return undefined;
  const guide = /(LTFRB .+? fare guide)/.exec(line)?.[1];
  const effective = /effective (\d+ \w+ \d{4})/.exec(line)?.[1];
  return guide && effective ? `${guide}, effective ${effective}` : undefined;
}

/**
 * What differs between a trip page and the trip it should show: the km,
 * both fares showing together with 2 decimals, the fare guide the fares
 * come from, and the Provisional tag while the rate is provisional. Empty
 * when the page shows the trip.
 */
export function checkTripPage(
  expected: ExpectedTrip,
  { fareTab, infoTab }: TripPageText,
): string[] {
  const problems: string[] = [];

  const shownKm = /Distance\s+([\d.]+) km/.exec(infoTab)?.[1];
  const wantedKm = formatKm(expected.km);
  if (shownKm === undefined) problems.push("the screen shows no km");
  else if (shownKm !== wantedKm) {
    problems.push(`the screen shows ${shownKm} km, not ${wantedKm} km`);
  }

  const fares = [
    {
      name: "regular",
      shown: fareAfter(fareTab, "Regular\\s+Everyone else"),
      wanted: expected.regular,
    },
    {
      name: "discounted",
      shown: fareAfter(fareTab, "Discounted, 20% off\\s+Student, senior, PWD"),
      wanted: expected.discounted,
    },
  ];
  const [regular, discounted] = fares;
  if (!regular!.shown && !discounted!.shown) {
    problems.push("the screen shows no fare");
  } else if (!discounted!.shown) {
    problems.push(
      "the screen shows the regular fare without the discounted one",
    );
  } else if (!regular!.shown) {
    problems.push(
      "the screen shows the discounted fare without the regular one",
    );
  }
  for (const { name, shown, wanted } of fares) {
    if (!shown) continue;
    const amount = twoDecimals(shown);
    if (amount === undefined) {
      problems.push(
        `the screen shows the ${name} fare as ${shown}, not with 2 decimals`,
      );
    } else if (amount !== wanted) {
      problems.push(
        `the screen shows ${shown} ${name}, not ${formatPeso(wanted)}`,
      );
    }
  }

  const source = sourceOf(fareTab);
  const wantedSource = `LTFRB ${VEHICLE_WORDS[expected.vehicleClass]} fare guide, effective ${formatDate(expected.effectiveFrom, { short: true })}`;
  if (source === undefined) problems.push("the screen names no fare guide");
  else if (source !== wantedSource) {
    problems.push(`the screen names the ${source}, not the ${wantedSource}`);
  }

  const tagged = /\bProvisional\b/.test(fareTab);
  if (expected.provisional && !tagged) {
    problems.push(
      "the screen shows no Provisional tag, and the rate is provisional",
    );
  } else if (!expected.provisional && tagged) {
    problems.push(
      "the screen shows a Provisional tag, and the rate is not provisional",
    );
  }

  return problems;
}

/** What pnpm data:trips-check counted over all its routes. */
export type TripsCount = {
  /** Trip pages opened in the browser. */
  pagesChecked: number;
  /** Trip pages that showed their trip as expected. */
  pagesSame: number;
  /** Problems with the five trips themselves, before any page opens. */
  fiveTripProblems: number;
};

/**
 * The last lines of pnpm data:trips-check, and whether it fails: on any page
 * that differs, any problem with the five trips, or no page checked at all.
 */
export function tripsSummary({
  pagesChecked,
  pagesSame,
  fiveTripProblems,
}: TripsCount): { lines: string[]; failed: boolean } {
  const lines = [
    `${pagesSame} of ${pagesChecked} trip pages show as expected.`,
  ];
  if (fiveTripProblems > 0) {
    lines.push(
      `${fiveTripProblems} ${fiveTripProblems === 1 ? "problem" : "problems"} with the five trips.`,
    );
  }
  return {
    lines,
    failed:
      pagesChecked === 0 || pagesSame < pagesChecked || fiveTripProblems > 0,
  };
}
