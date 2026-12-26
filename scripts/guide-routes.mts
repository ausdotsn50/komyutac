// The routes built from their LTFRB fare guides, read by the route builder
// (scripts/build-routes.mts), the pin drafts (scripts/draft-pins.mts) and the
// fare check (scripts/fare-check.mts).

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
type ShortStretch = { fromKm: number; toKm: number; roadKm: number };
type CrossedStreet = { street: string; nth: number };
/** One route's entry: its guides and what the line checks take as written. */
export type GuideRoute = {
  guides: { file: string; page: number }[];
  inbound: 0 | 1;
  shortStretches?: ShortStretch[];
  sameRoads?: string[][];
  crossedStreets?: CrossedStreet[];
  placeIds?: Record<string, string>;
};
export const GUIDE_ROUTES: Record<number, GuideRoute> = {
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
    // Avenue Extension to Entrance Road, which are one road. On the way in,
    // it only passes the Naga-Naga Rotonda (the LPTRP's Naga-naga Highway) at
    // one node, where Maharlika Highway meets the ring and Anibong Road
    // leaves it.
    crossedStreets: [
      { street: "Montilla Street", nth: 1 },
      { street: "Naga-naga Highway", nth: 1 },
    ],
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
  10: { guides: [{ file: "traditional", page: 22 }], inbound: 1 },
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
};
