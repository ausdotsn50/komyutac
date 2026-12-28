// The five trips of each route, which pnpm data:trips-check compares with the
// screen (docs/route-data-sop.md, step 6). They stay the same for the life of the
// route, so the same trips are checked again after every rate change. That is
// why the km are written down and the fares are not. The IDs are from
// data/places.json. A new route needs its five trips here.
import { tripBetween } from "../lib/distance";
import { fare } from "../lib/fare";
import { standInPins, type StandInPin } from "../lib/route-line";
import type { Route, RouteLine, VehicleClass } from "../lib/schema";
import { optionKey } from "../lib/trip-options";
import { km, type Km } from "../lib/types";
import {
  nameIn,
  type AppData,
  type RideFare,
  type RouteData,
} from "./guide-fares.mts";

type Trip<Kind extends string> = {
  kind: Kind;
  from: string;
  to: string;
  /** By the fare guide, never by the app. */
  km: Km;
};
type FiveTrips = [
  Trip<"under 4 km" | "another pair">,
  Trip<"over 4 km" | "another pair">,
  Trip<"full trip to downtown">,
  Trip<"full trip back">,
  Trip<"through downtown">,
];

export const FIVE_TRIPS: Record<number, FiveTrips> = {
  1: [
    {
      kind: "under 4 km",
      from: "kassel-city",
      to: "mv-eva-jocelyn-shrine",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "tacloban-fish-port-bagsakan",
      to: "kassel-city",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "kassel-city",
      to: "cor-justice-romualdez-st-and-sto-nino-st",
      km: km(6),
    },
    {
      kind: "full trip back",
      from: "cor-justice-romualdez-st-and-sto-nino-st",
      to: "kassel-city",
      km: km(6),
    },
    {
      kind: "through downtown",
      from: "gv-hotel",
      to: "mv-eva-jocelyn-shrine",
      km: km(3),
    },
  ],
  2: [
    {
      kind: "under 4 km",
      from: "diit-2",
      to: "lmwd",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "diit-police-station",
      to: "cor-paterno-st-and-avenida-veteranos",
      km: km(6),
    },
    {
      kind: "full trip to downtown",
      from: "diit-2",
      to: "savemore",
      km: km(8.6),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "diit-2",
      km: km(7),
    },
    {
      kind: "through downtown",
      from: "cor-paterno-st-and-avenida-veteranos",
      to: "tacloban-buddhist-temple",
      km: km(2.6),
    },
  ],
  3: [
    {
      kind: "under 4 km",
      from: "police-station",
      to: "picas-road-junction",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "savemore",
      to: "calanipawan-road-junction",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "rainbow-village-junction",
      to: "savemore",
      km: km(10.7),
    },
    {
      kind: "full trip back",
      from: "gomez-st-junction",
      to: "rainbow-village-junction",
      km: km(10.2),
    },
    {
      kind: "through downtown",
      from: "picas-road-junction",
      to: "evsu",
      km: km(6.7),
    },
  ],
  4: [
    {
      kind: "under 4 km",
      from: "cabalawan",
      to: "moderna-hardware-warehouse",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "villa-cesar-townhomes",
      to: "bos-coffee-avenida-veteranos-ave",
      km: km(6),
    },
    {
      kind: "full trip to downtown",
      from: "cabalawan",
      to: "savemore",
      km: km(12),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "cabalawan",
      km: km(10),
    },
    {
      kind: "through downtown",
      from: "ritz-tower-de-leyte",
      to: "tacloban-buddhist-temple",
      km: km(2),
    },
  ],
  5: [
    {
      kind: "under 4 km",
      from: "nitrofuel-gasoline-station",
      to: "lee-warehouse",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "petron-gas-station",
      to: "savemore",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "imelda-village",
      to: "savemore",
      km: km(8),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "imelda-village",
      km: km(7),
    },
    {
      kind: "through downtown",
      from: "mcdo-real",
      to: "mother-of-mercy-hospital",
      km: km(3),
    },
  ],
  7: [
    {
      kind: "under 4 km",
      from: "aep-signshop",
      to: "sto-nino-church",
      km: km(3),
    },
    { kind: "over 4 km", from: "savemore", to: "robinsons-south", km: km(5) },
    { kind: "full trip to downtown", from: "nia", to: "savemore", km: km(7) },
    { kind: "full trip back", from: "savemore", to: "nia", km: km(7) },
    {
      kind: "through downtown",
      from: "robinsons-south",
      to: "corner-sto-nino-st",
      km: km(6),
    },
  ],
  8: [
    {
      kind: "under 4 km",
      from: "new-bus-terminal",
      to: "plaza-rizal",
      km: km(3),
    },
    // No ride on this route is over 4 km.
    { kind: "another pair", from: "quezon-blvd", to: "plaza-rizal", km: km(2) },
    {
      kind: "full trip to downtown",
      from: "new-bus-terminal",
      to: "savemore",
      km: km(3.9),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "new-bus-terminal",
      km: km(2),
    },
    {
      kind: "through downtown",
      from: "plaza-rizal",
      to: "new-bus-terminal",
      km: km(2.9),
    },
  ],
  9: [
    {
      kind: "under 4 km",
      from: "kalipayan-road",
      to: "sto-nino-church",
      km: km(2),
    },
    {
      kind: "over 4 km",
      from: "sto-nino-church",
      to: "robinsons-south",
      km: km(6),
    },
    {
      kind: "full trip to downtown",
      from: "robinsons-south",
      to: "savemore",
      km: km(5),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "robinsons-south",
      km: km(5),
    },
    {
      kind: "through downtown",
      from: "aep-signshop",
      to: "corner-sto-nino-st",
      km: km(5),
    },
  ],
  10: [
    { kind: "under 4 km", from: "savemore", to: "kalipayan-road", km: km(3) },
    { kind: "over 4 km", from: "savemore", to: "police-station", km: km(6) },
    {
      kind: "full trip to downtown",
      from: "dzr-airport",
      to: "savemore",
      km: km(8.8),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "dzr-airport",
      km: km(8.8),
    },
    {
      kind: "through downtown",
      from: "lukban-st-junction-petron-gas-station",
      to: "aep-signshop",
      km: km(5.8),
    },
  ],
  11: [
    {
      kind: "under 4 km",
      from: "tagpuro",
      to: "gma",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "evrmc",
      to: "benloi",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "tagpuro",
      to: "savemore",
      km: km(17.4),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "tagpuro",
      km: km(15.5),
    },
    {
      kind: "through downtown",
      from: "mcdo-real",
      to: "tacloban-buddhist-temple",
      km: km(2.4),
    },
  ],
  12: [
    {
      kind: "under 4 km",
      from: "remedios-trinidad-romualdez-hospital",
      to: "hotel-estrella-real-st",
      km: km(3),
    },
    { kind: "over 4 km", from: "savemore", to: "puregold-talipapa", km: km(5) },
    {
      kind: "full trip to downtown",
      from: "melon-st",
      to: "savemore",
      km: km(7),
    },
    { kind: "full trip back", from: "savemore", to: "melon-st", km: km(7) },
    {
      kind: "through downtown",
      from: "chooks-to-go-real-st",
      to: "kalipayan-road",
      km: km(6),
    },
  ],
  13: [
    {
      kind: "under 4 km",
      from: "corner-hwy-301-and-japan-st",
      to: "tacloban-city-convention-center",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "joel-electrical-shop-calanipawan",
      to: "savemore",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "corner-hwy-301-and-japan-st",
      to: "savemore",
      km: km(7),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "corner-hwy-301-and-japan-st",
      km: km(8),
    },
    {
      kind: "through downtown",
      from: "tacloban-city-convention-center",
      to: "corner-sto-nino-st",
      km: km(5),
    },
  ],
  6: [
    {
      kind: "under 4 km",
      from: "north-kawayan-junction",
      to: "villa-de-tacloban",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "san-juanico-bridge-junction",
      to: "flying-v-gas-station",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "north-kawayan-junction",
      to: "savemore",
      km: km(15.6),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "north-kawayan-junction",
      km: km(14),
    },
    {
      kind: "through downtown",
      from: "cor-paterno-st-and-avenida-veteranos",
      to: "tacloban-buddhist-temple",
      km: km(2.6),
    },
  ],
  15: [
    {
      kind: "under 4 km",
      from: "sta-elena",
      to: "north-hill-junction",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "san-juanico-bridge-junction",
      to: "flying-v-gas-station",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "sta-elena",
      to: "savemore",
      km: km(18),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "sta-elena",
      km: km(16),
    },
    {
      kind: "through downtown",
      from: "st-pauls-hospital",
      to: "tacloban-buddhist-temple",
      km: km(3),
    },
  ],
  16: [
    {
      kind: "under 4 km",
      from: "palanog",
      to: "holy-cross-memorial-gardens",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "holy-cross-memorial-gardens",
      to: "bos-coffee-avenida-veteranos-ave",
      km: km(6),
    },
    {
      kind: "full trip to downtown",
      from: "palanog",
      to: "savemore",
      km: km(11),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "palanog",
      km: km(9),
    },
    {
      kind: "through downtown",
      from: "bos-coffee-avenida-veteranos-ave",
      to: "tacloban-buddhist-temple",
      km: km(3),
    },
  ],
  17: [
    {
      kind: "under 4 km",
      from: "peerless-village",
      to: "villa-cesar-townhomes",
      km: km(3),
    },
    {
      kind: "over 4 km",
      from: "sos-childrens-village",
      to: "st-pauls-hospital",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "peerless-village",
      to: "savemore",
      km: km(11),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "peerless-village",
      km: km(9),
    },
    {
      kind: "through downtown",
      from: "plaza-rizal",
      to: "tacloban-buddhist-temple",
      km: km(2),
    },
  ],
  // Route 19 never goes downtown: its far end is the New Bus Terminal, by
  // Robinsons North.
  18: [
    {
      kind: "under 4 km",
      from: "savemore",
      to: "redemptorist-church",
      km: km(2),
    },
    {
      kind: "over 4 km",
      from: "sagkahan-national-high-school",
      to: "corner-sto-nino-st",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "puregold-talipapa",
      to: "savemore",
      km: km(5),
    },
    {
      kind: "full trip back",
      from: "savemore",
      to: "puregold-talipapa",
      km: km(5),
    },
    {
      kind: "through downtown",
      from: "gomez-st-junction",
      to: "redemptorist-church",
      km: km(3),
    },
  ],
  19: [
    {
      kind: "under 4 km",
      from: "calanipawan-road-junction",
      to: "south-pacific-hardware",
      km: km(2),
    },
    {
      kind: "over 4 km",
      from: "new-bus-terminal",
      to: "league-one",
      km: km(5),
    },
    {
      kind: "full trip to downtown",
      from: "robinsons-south",
      to: "new-bus-terminal",
      km: km(5.5),
    },
    {
      kind: "full trip back",
      from: "new-bus-terminal",
      to: "robinsons-south",
      km: km(5.5),
    },
    {
      kind: "through downtown",
      from: "south-pacific-hardware",
      to: "ultrasteel",
      km: km(2.5),
    },
  ],
};

/** One of the five trips, as it should show on the trip page at `path`. */
export type ExpectedTrip = RideFare & {
  kind: string;
  path: string;
  /** The fare's source: the LTFRB guide of this vehicle type and rate. */
  vehicleClass: VehicleClass;
  effectiveFrom: string;
  /** The rate shows a Provisional tag. */
  provisional: boolean;
};

/**
 * The five trips of a route with the km written down and both fares at the
 * current rate. A trip that isn't a ride in the app, or that rides another
 * number of km there, is a problem.
 */
export function checkTrips({
  route,
  stops,
  places,
  standIns = [],
  periods,
  tripDate,
  vehicleClass,
}: RouteData & AppData): { problems: string[]; rides: ExpectedTrip[] } {
  const trips = FIVE_TRIPS[route.lptrp_no];
  if (!trips) {
    return {
      problems: ["No five trips are written down in scripts/five-trips.mts"],
      rides: [],
    };
  }

  const problems: string[] = [];
  const rides: ExpectedTrip[] = [];
  for (const expected of trips) {
    const from = nameIn(places, expected.from);
    const to = nameIn(places, expected.to);
    const trip = tripBetween(
      stops,
      route.circuit_km ?? 0,
      [...places, ...standIns],
      expected.from,
      expected.to,
    );
    if (trip?.kind !== "ride") {
      problems.push(`${from} to ${to} is not a ride in the app`);
      continue;
    }
    if (trip.pass.rideKm !== expected.km) {
      problems.push(
        `${from} to ${to} is ${trip.pass.rideKm} km in the app, not ${expected.km} km`,
      );
    }
    const price = fare(periods, expected.km, vehicleClass, tripDate);
    if (!price) {
      problems.push(`${from} to ${to}: no rate on ${tripDate}`);
      continue;
    }
    rides.push({
      kind: expected.kind,
      from,
      to,
      path: `/trip/${expected.from}/${expected.to}/${optionKey(route.lptrp_no, vehicleClass)}`,
      km: expected.km,
      regular: price.regular,
      discounted: price.discounted,
      vehicleClass,
      effectiveFrom: price.period.effective_from,
      provisional: price.period.provisional,
    });
  }
  return { problems, rides };
}

/** The five trips of a route for one vehicle type, or none without a rate. */
export type VehicleTrips = {
  vehicleClass: VehicleClass;
  hasRate: boolean;
  problems: string[];
  rides: ExpectedTrip[];
};

/**
 * The five trips of a route for each of its vehicle types, at the rate of
 * that type on the trip date. pnpm data:fares-check prints them, and
 * pnpm data:trips-check compares them with the trip pages, so both use the
 * same numbers. Also the stand-in pins, which the app uses to find a
 * wrong-way trip.
 */
export function routeFiveTrips({
  route,
  stops,
  places,
  line,
  periods,
  tripDate,
}: {
  route: Pick<Route, "lptrp_no" | "circuit_km" | "fare_guides">;
  line: RouteLine | undefined;
} & RouteData &
  Omit<AppData, "vehicleClass" | "standIns">): {
  standIns: StandInPin[];
  vehicles: VehicleTrips[];
} {
  const standIns =
    line && route.circuit_km !== undefined
      ? standInPins(line, stops, places, route.circuit_km)
      : [];
  const vehicles = route.fare_guides.map(
    ({ vehicle_class: vehicleClass }): VehicleTrips => {
      if (!periods.some((period) => period.vehicle_class === vehicleClass)) {
        return { vehicleClass, hasRate: false, problems: [], rides: [] };
      }
      return {
        vehicleClass,
        hasRate: true,
        ...checkTrips({
          route,
          stops,
          places,
          standIns,
          periods,
          tripDate,
          vehicleClass,
        }),
      };
    },
  );
  return { standIns, vehicles };
}
