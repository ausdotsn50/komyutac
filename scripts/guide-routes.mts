// The routes built from their LTFRB fare guides, read by the route builder
// (scripts/build-routes.mts), the pin drafts (scripts/draft-pins.mts) and the
// fare check (scripts/fare-check.mts).

import type { RoutePlaceIds } from "./guide-places.mts";

// ADR 0017: the LTFRB fare guides each route takes (their file and page in
// guides.json), one for each vehicle type, and which of the first guide's two
// printed directions runs from the terminal to downtown. The first guide
// gives the stops and km. Every other guide must list the same landmarks at
// the same km, or the script stops: a person decides what the route takes.
// Route 7 has two traditional guides with the same landmarks and km
// (HVU429 and HVU766); it takes the first, and the fare check compares the
// other.
//
// A short stretch (ADR 0026) is where the guide gives more km than the LPTRP's
// streets hold, from one landmark to a later one, and no pin can fix it. It
// names the chainage of both ends (`toKm` can be the circuit, where the loop
// closes) and `roadKm`, the km of the LPTRP's streets between them. T11 then
// compares that stretch with `roadKm`, and the route gets a flag. Name one
// only when the sources disagree, never to pass a check.
//
// The same list names a long stretch (ADR 0032), where the LPTRP's streets hold
// more km than the guide: `roadKm` is then more than the guide's km.
//
// A same road (ADR 0027) is a list of LPTRP street names that are one road
// on the map, first name first: route 1's "Luzon Avenue Extension", "Entrance
// Road" and "Kassel City Entrance Road" are one Luzon Avenue. A crossed street
// is a listing that the line only crosses at a junction: `nth` counts the
// street's listings between the terminals, from 1. The line checks take both
// as written, and the route gets a flag for each. Name one only where the map
// shows it, never to pass a check.
//
// A route's own place IDs (`placeIds`) map a guide spelling to a place of
// that route alone, where the same spelling on the other routes' guides
// names another place: `{ "Sto Niño St Junction": "<the route's own ID>" }`.
// It wins over `GUIDE_PLACE_IDS` in scripts/guide-places.mts for this route
// only, in the route builder, the pin drafts and the fare check. Its pin is
// drafted like any other landmark's.
//
// A one-way plan length (ADR 0030) is a length in the route plan that a person
// decided covers one way only. The checks then take twice that length, and the
// route gets a flag. Never set it to pass a check.
//
// `planDecides` (ADR 0032) lets a route continue when its two lengths differ by
// more than 2 km, because its road fits the route plan. A person names it.
//
// `terminalRoad` (ADR 0033) allows a road with no name on the map between the
// terminal and the first and last street of the LPTRP. The route gets a flag.
//
// `leftOut` (ADR 0034) is the km along the loop of each guide stop that the
// LPTRP's road does not pass on that way. The route has no such stop, so no
// trip starts or ends there, and it gets a flag. Name one only where the road
// shows it, never to pass a check. Km 0 and the downtown end always stay.
//
// A guide with `noPlate` is a blank copy that prints no plate and no case
// number (ADR 0031). Without it, such a guide stops the route builder.
type ShortStretch = { fromKm: number; toKm: number; roadKm: number };
type CrossedStreet = { street: string; nth: number };
/** One route's entry: its guides and what the line checks take as written. */
export type GuideRoute = {
  guides: { file: string; page: number; noPlate?: true }[];
  inbound: 0 | 1;
  planLengthOneWay?: true;
  planDecides?: true;
  terminalRoad?: true;
  leftOut?: number[];
  shortStretches?: ShortStretch[];
  sameRoads?: string[][];
  crossedStreets?: CrossedStreet[];
  placeIds?: RoutePlaceIds;
};
export const GUIDE_ROUTES: Record<number, GuideRoute> = {
  // The route plan's 8.67 km is taken as one way, for acceptance testing: decided
  // on 2026-12-28 (#101). Its streets hold 19.86 km both ways. Both guides print
  // the same landmarks and km. Their km 0 is Diit, and the LPTRP's terminal is
  // San Roque, farther up the same road (ADR 0035).
  2: {
    guides: [
      { file: "traditional", page: 4 },
      { file: "modern", page: 20 },
    ],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // Route 11 has a Diit on Maharlika Highway, farther from downtown by its
    // guide. "Shell Gas Station" is another one than on the other routes.
    placeIds: { Diit: "diit-2", "Shell Gas Station": "shell-gas-station-2" },
    shortStretches: [
      { fromKm: 10.6, toKm: 12.6, roadKm: 2.04 },
      // By San Roque, 4 km there and back from Diit.
      { fromKm: 14.6, toKm: 15.6, roadKm: 4.8 },
    ],
  },
  // The LPTRP's streets hold 24.04 km, 1.51 km more than its length. The
  // maintainer named this route for acceptance testing on 2026-12-28 (#71).
  4: {
    guides: [{ file: "modern", page: 2 }],
    inbound: 1,
    planDecides: true,
    // As on route 16: the temple, the stretches by Star Oil, by Sergio Osmeña
    // Avenue and by Magsaysay Boulevard. The barangay hall is 0.68 km from the
    // Cabalawan Rotonda, and the guide says 1 km.
    leftOut: [9],
    shortStretches: [
      { fromKm: 0, toKm: 1, roadKm: 0.68 },
      { fromKm: 5, toKm: 10, roadKm: 6.32 },
      { fromKm: 11, toKm: 12, roadKm: 2.29 },
      { fromKm: 13, toKm: 17, roadKm: 4.14 },
      { fromKm: 21, toKm: 22, roadKm: 0.68 },
    ],
  },
  // Both guides print the same landmarks and km ("Abucay to Kassel").
  1: {
    guides: [
      { file: "traditional", page: 24 },
      { file: "modern", page: 8 },
    ],
    inbound: 1,
    // The way back from JE Mondejar College to Kassel City: 3 km in the
    // guide, against about 1.73 km on the LPTRP's streets. Accepted for
    // acceptance testing on 2026-12-25 (#81).
    shortStretches: [{ fromKm: 9, toKm: 12, roadKm: 1.73 }],
    // OpenStreetMap names this whole road Luzon Avenue.
    sameRoads: [
      ["Luzon Avenue Extension", "Entrance Road", "Kassel City Entrance Road"],
    ],
    // On the way out, the line only crosses Montilla Street from Luzon
    // Avenue Extension to Entrance Road, which are one road.
    crossedStreets: [{ street: "Montilla Street", nth: 1 }],
  },
  // Traditional pages 23 (AXA9498) and 29 (900807) print the same landmarks,
  // km and fares: the route takes p. 23, and the fare check compares p. 29.
  // Its way out starts at Gomez St Junction, 1 km before Savemore, where the
  // way in ends (ADR 0028), so the loop is 19.9 km.
  3: {
    guides: [{ file: "traditional", page: 23 }],
    inbound: 1,
    // The way in from the Leyte Sports Development Center (km 8) to Gomez St
    // Junction, the corner of Real Street and P. Gomez Street (km 9.7): 1.7
    // km in the guide, against about 0.78 km on the LPTRP's streets.
    // Accepted for acceptance testing on 2026-12-25.
    shortStretches: [{ fromKm: 8, toKm: 9.7, roadKm: 0.78 }],
    // Route 3 never passes route 7's corner of Avenida Veteranos and Santo
    // Niño Street. On its own streets, Santo Niño Street meets it only where
    // it crosses Justice Romualdez Street (route 1's corner), after Gomez St
    // Junction and Paterno St Junction, while the guide puts the landmark
    // before both. So it is a place of route 3 alone, drafted by its km.
    placeIds: { "Sto Niño St Junction": "sto-nino-st-junction-3" },
  },
  // The route plan's 6.96 km is one way: decided on 2026-12-28, for acceptance
  // testing (#94).
  5: {
    guides: [{ file: "traditional", page: 5 }],
    inbound: 1,
    planLengthOneWay: true,
    // Youngfield (km 5) to Savemore (km 8) on the way in: 3 km in the guide,
    // against about 2.06 km on the LPTRP's streets. The guide goes by the
    // Mangonbangon River at Salazar Street, which the LPTRP does not list.
    // The end of the way out, from Calanipawan Road (km 13) to the terminal,
    // is 2 km in the guide and about 1.54 km on Caibaan Road.
    shortStretches: [
      { fromKm: 5, toKm: 8, roadKm: 2.06 },
      { fromKm: 13, toKm: 15, roadKm: 1.54 },
    ],
    // Route 5 meets Calanipawan Road on Caibaan Road, not on route 3's
    // avenue. It never passes EVSU on Athletic Road, where route 3 does, so
    // that landmark is a place of route 5 alone, drafted by its km.
    placeIds: {
      "Calanipawan Road Junction": "calanipawan-road-junction-5",
      EVSU: "evsu-5",
    },
  },
  7: {
    guides: [
      { file: "traditional", page: 1 },
      { file: "modern", page: 18 },
    ],
    inbound: 1,
  },
  8: {
    guides: [
      { file: "traditional", page: 3 },
      { file: "modern", page: 9 },
    ],
    inbound: 1,
  },
  9: { guides: [{ file: "traditional", page: 26 }], inbound: 1 },
  // The LPTRP's streets hold 18.77 km, 1.32 km more than its length. The
  // maintainer named this route for acceptance testing on 2026-12-28 (#100). Where the
  // units start and turn at the airport is a question for it.
  10: {
    guides: [{ file: "traditional", page: 22 }],
    inbound: 1,
    planDecides: true,
    // The road by San Jose to the airport is longer than the guide's km.
    shortStretches: [
      { fromKm: 0, toKm: 3, roadKm: 3.18 },
      { fromKm: 14.8, toKm: 17.6, roadKm: 3.36 },
    ],
  },
  // LTFRB has two pairs of guides for route 12. They differ only at km 6 of
  // the way out. The "V&G (Phase 3 & 6)" pair puts it at the corner of Doña
  // Gorgonia Avenue and Caimito Street, both on the LPTRP's streets. The
  // "V&G (Phase 2 & 3)" pair (traditional p. 13, modern p. 6) puts it at the
  // corner of Santan and Palmera Streets, which are not (ADR 0021).
  12: {
    guides: [
      { file: "traditional", page: 14 },
      { file: "modern", page: 5 },
    ],
    inbound: 1,
    // Accepted for acceptance testing on 2026-12-25 (#81): Hotel Estrella
    // (km 5) to Savemore (km 7) on the way in, and the corner of Doña
    // Gorgonia Avenue and Caimito Street (km 13) back to Melon St. (km 14).
    shortStretches: [
      { fromKm: 5, toKm: 7, roadKm: 1.57 },
      { fromKm: 13, toKm: 14, roadKm: 0.69 },
    ],
    // OpenStreetMap has one Doña Gorgonia Avenue from Caimito Street to
    // Calanipawan Road, and one Don Julio Street, which the LPTRP calls
    // "V&G Don Julio Street" on the way back.
    sameRoads: [
      ["Doña Gorgonia Avenue Extension", "Doña Gorgonia Avenue"],
      ["Don Julio Street", "V&G Don Julio Street"],
    ],
  },
  // Both guides print the same landmarks and km ("V&G (Phase 4 Ext. 2B)").
  // Traditional p. 13 and modern pp. 5 and 6 are route 12's.
  13: {
    guides: [
      { file: "traditional", page: 12 },
      { file: "modern", page: 7 },
    ],
    inbound: 1,
    // Accepted for acceptance testing on 2026-12-25: Tacloban City Convention
    // Center (km 3) to Savemore (km 7) on the way in, and Sagkahan National
    // High School (km 11) back to the terminal (km 15).
    shortStretches: [
      { fromKm: 3, toKm: 7, roadKm: 3.38 },
      { fromKm: 11, toKm: 15, roadKm: 2.46 },
    ],
    // OpenStreetMap has one Don Julio Street, which the LPTRP calls "V&G Don
    // Julio Street" on the way back, as on route 12.
    sameRoads: [["Don Julio Street", "V&G Don Julio Street"]],
  },
  // The route plan's 18.85 km is one way: decided on 2026-12-28, for
  // acceptance testing (#96). Its 37.7 km and the guides' 32.9 km are 4.8 km
  // apart. All three guides print the same landmarks and km. Their km 0 is
  // Tagpuro, and the LPTRP's terminal is Villa Sofia (ADR 0035).
  11: {
    guides: [
      { file: "traditional", page: 15 },
      { file: "modern", page: 4 },
      { file: "non-aircon-modern", page: 2 },
    ],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // On the way in, the LPTRP takes Sergio Osmeña Avenue and Cong. Mate
    // Avenue. JE Mondejar and the MV Eva Jocelyn Shrine are on Anibong Road,
    // Torres Junction is on the part of Avenida Veteranos that it skips, and
    // Unicity is not on its streets downtown.
    leftOut: [13, 14, 15, 17],
    shortStretches: [
      { fromKm: 0, toKm: 7, roadKm: 6.7 },
      { fromKm: 7, toKm: 10, roadKm: 3.06 },
      { fromKm: 10, toKm: 16, roadKm: 7.38 },
      { fromKm: 16, toKm: 17.4, roadKm: 2.67 },
      { fromKm: 19.4, toKm: 21.4, roadKm: 2.04 },
      // By Villa Sofia, 2.8 km there and back from Tagpuro.
      { fromKm: 26.4, toKm: 32.9, roadKm: 9.2 },
    ],
  },
  // The route plan's 17.88 km is one way: decided on 2026-12-28, for
  // acceptance testing (#95). Both guides print the same landmarks and km.
  15: {
    guides: [
      { file: "traditional", page: 17 },
      { file: "modern", page: 10 },
    ],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // On the way in, the LPTRP takes Sergio Osmeña Avenue and Cong. Mate
    // Avenue, not Anibong Road, where the mosque and the temple are.
    leftOut: [14, 15],
    // The guide and the LPTRP's streets space the junctions north of the
    // Cabalawan Rotonda differently, both ways. By Sergio Osmeña Avenue, and
    // downtown by Magsaysay Boulevard, the streets are longer (ADR 0032).
    shortStretches: [
      { fromKm: 0, toKm: 7, roadKm: 6.73 },
      { fromKm: 12, toKm: 16, roadKm: 5.35 },
      { fromKm: 16, toKm: 18, roadKm: 3.17 },
      { fromKm: 20, toKm: 22, roadKm: 2.03 },
      { fromKm: 27, toKm: 34, roadKm: 6.86 },
    ],
  },
  // The route plan's 16.56 km is one way: decided on 2026-12-28, for
  // acceptance testing (#99). Its 33.12 km and the guides' 29.6 km are 3.52 km
  // apart. All three guides print the same landmarks and km. Their km 0 is New
  // Kawayan Junction, and the LPTRP's terminal is New Kawayan (ADR 0035).
  6: {
    guides: [
      { file: "traditional", page: 19 },
      { file: "modern", page: 11 },
      { file: "non-aircon-modern", page: 1 },
    ],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // As on route 15.
    leftOut: [12, 13],
    shortStretches: [
      { fromKm: 0, toKm: 5, roadKm: 3.44 },
      { fromKm: 10, toKm: 14, roadKm: 5.63 },
      { fromKm: 14, toKm: 15.6, roadKm: 2.89 },
      { fromKm: 17.6, toKm: 19.6, roadKm: 2.04 },
      // By New Kawayan, 2.9 km there and back from its junction.
      { fromKm: 24.6, toKm: 29.6, roadKm: 6.44 },
    ],
  },
  // The route plan's 10.64 km is one way: decided on 2026-12-28, for
  // acceptance testing (#97).
  16: {
    guides: [{ file: "modern", page: 1 }],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // On the way in, the LPTRP takes Sergio Osmeña Avenue and Cong. Mate
    // Avenue, not Anibong Road, where the temple is.
    leftOut: [8],
    // Palanog to Holy Cross is shorter on the streets, both ways. The only
    // Star Oil on the map is close to Quick Trip, not 2 km from it. By Sergio
    // Osmeña Avenue, and downtown by Magsaysay Boulevard, the streets are
    // longer (ADR 0032).
    shortStretches: [
      { fromKm: 0, toKm: 3, roadKm: 2.43 },
      { fromKm: 5, toKm: 9, roadKm: 5.09 },
      { fromKm: 10, toKm: 11, roadKm: 2.28 },
      { fromKm: 12, toKm: 15, roadKm: 2.94 },
      { fromKm: 17, toKm: 20, roadKm: 2.47 },
    ],
  },
  // The route plan's 9.65 km is one way: decided on 2026-12-28, for acceptance
  // testing (#98). Both documents name Peerless Village as the terminal.
  17: {
    guides: [{ file: "traditional", page: 27 }],
    inbound: 1,
    planLengthOneWay: true,
    planDecides: true,
    terminalRoad: true,
    // Long stretches (ADR 0032). Downtown, from Plaza Rizal (km 10) to
    // Savemore (km 11), the LPTRP goes round by Magsaysay Boulevard. The
    // other two are by the Naga-Naga Rotonda, on the way in and out.
    shortStretches: [
      { fromKm: 5, toKm: 7, roadKm: 2.1 },
      { fromKm: 10, toKm: 11, roadKm: 2.17 },
      { fromKm: 13, toKm: 15, roadKm: 2.03 },
    ],
  },
  // Its streets hold 10.12 km, close to both documents. The maintainer named
  // this route for acceptance testing on 2026-12-28 (#102).
  18: {
    guides: [{ file: "traditional", page: 8 }],
    inbound: 1,
    planDecides: true,
    // On the way in, the LPTRP takes Esperas Avenue. The guide's Kalipayan Road
    // Junction and Redemptorist Church are on Real Street, beside it.
    leftOut: [2, 3],
    // P. Burgos Street starts where Esperas Avenue meets Real Street, so the
    // line only touches it at that corner.
    crossedStreets: [{ street: "Burgos Street", nth: 1 }],
    // By the road towards Bliss.
    shortStretches: [{ fromKm: 0, toKm: 1, roadKm: 1.25 }],
  },
  // Both guides print the same landmarks and km ("Robinsons Marasbaras -
  // Robinsons Abucay Terminal"). The traditional one is a blank copy. The
  // route plan's 5.03 km is one way: decided on 2026-12-28, for acceptance
  // testing (#92).
  19: {
    guides: [
      { file: "traditional", page: 2, noPlate: true },
      { file: "non-aircon-modern", page: 3 },
    ],
    inbound: 0,
    planLengthOneWay: true,
    // Both at the Robinsons South end: the start to the Coca-Cola Rotonda
    // (km 1), and Caltex (km 9.5) back to the start (km 11). For acceptance
    // testing (#92): do the units go into the transport terminal there?
    shortStretches: [
      { fromKm: 0, toKm: 1, roadKm: 0.48 },
      { fromKm: 9.5, toKm: 11, roadKm: 0.94 },
    ],
    // The line goes round the Coca-Cola Rotonda, where San Jose Road, the
    // map's name for this road, only joins it, on the way out and back.
    crossedStreets: [
      { street: "Picas-San Jose-DZR Airport Road", nth: 1 },
      { street: "Picas-San Jose-DZR Airport Road", nth: 2 },
    ],
  },
};
