// The streets and places of the route plan (LPTRP) on the map, shared by the
// scripts that draw a route: scripts/draw-road.mts, scripts/trace-route.mts
// and scripts/draft-pins.mts.

/** For each street of the route plan, the other names that the map gives it. */
export type StreetNames = Readonly<Record<string, readonly string[]>>;

// OpenStreetMap's names for each LPTRP street, as compared by normalize().
// The LPTRP's own name always matches; other names only once checked by eye.
export const STREETS: Readonly<Record<number, StreetNames>> = {
  // "Mindanao Drive", the terminal's street, is left out: the first and last
  // names of route 1's sequence are places (PLACES), not streets.
  1: {
    "Tawi-Tawi Street": [],
    // OpenStreetMap names the whole road from Tawi-Tawi Street to the highway
    // "Luzon Avenue". The LPTRP calls it "Luzon Avenue Extension", "Entrance
    // Road" and "Kassel City Entrance Road": a same road in GUIDE_ROUTES
    // (ADR 0027), so only its first name is here. To check by eye.
    "Luzon Avenue Extension": ["Luzon Avenue"],
    "Montilla Street": [],
    "Maharlika Highway": [],
    // No road is named Naga-naga Highway on OpenStreetMap. The Naga-Naga
    // Rotonda joins Maharlika Highway and Anibong Road where the LPTRP puts
    // it, in barangay 72 Naga-Naga. To check by eye.
    "Naga-naga Highway": ["Naga-Naga Rotonda"],
    "Anibong Road": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Quezon Boulevard": [],
  },
  2: {
    "Maharlika Highway": [],
    "Naga-naga Highway": ["Naga-Naga Rotonda"],
    "Anibong Road": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Quezon Boulevard": [],
  },
  3: {
    // OpenStreetMap names the LPTRP's one road by its stretches: San Jose
    // Road from the Coca-Cola Rotonda, then Manlurip Road to the terminal by
    // Rainbow Village. The LPTRP names no other street there. To check by eye.
    "Picas-San Jose-DZR Airport Road": ["San Jose Road", "Manlurip Road"],
    // The map's Governor Benjamin Romualdez Avenue ends at Maharlika Highway
    // by the Picas Triangle; Ninoy Aquino Avenue starts 530 m north on the
    // highway, at Crossing Apitong. The LPTRP names nothing in between, and
    // OpenStreetMap's route 3 relations take the highway. To check by eye.
    "Gov. Benjamin Romualdez Avenue": [
      "Governor Benjamin Romualdez Avenue",
      "Maharlika Highway",
    ],
    "Ninoy Aquino Avenue": [],
    "Paterno Street": [],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    // No street on the map is named Salazar Extension; Salazar Street runs
    // from Avenida Veteranos to Athletic Road. To check by eye.
    "Salazar Extension": ["Salazar Street"],
    // Executive Order 2025-10-56 puts Msgr. Lino Gonzaga Avenue from Salazar
    // Street to Paterno Street, which the map calls Athletic Road.
    "Msgr. Gonzaga Avenue": ["Athletic Road"],
  },
  4: {
    // OpenStreetMap leaves "City" out of the name of the road north of the
    // Cabalawan Rotonda. To check by eye, as the other names here.
    "Tacloban City-Babatngon Road": ["Tacloban-Babatngon Road"],
    "Maharlika Highway": [],
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    "Cong. Mate Avenue": ["Congressman Artemio Mate Avenue"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
    "Sabang Road": ["Mendiola Boulevard"],
    "Anibong Road": [],
  },
  5: {
    "Caibaan Road": [],
    // From Crossing Caibaan to Maharlika Highway by the Picas Triangle, the
    // map names this road Governor Benjamin Romualdez Avenue. The map's Picas
    // Road only meets it on the way. To check by eye.
    "Picas-San Jose-DZR Airport Road": ["Governor Benjamin Romualdez Avenue"],
    "Maharlika Highway": [],
    "Ninoy Aquino Avenue": [],
    "Paterno Street": [],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
  },
  6: {
    // The map's name for the road from the Cabalawan Rotonda. To check by eye.
    "Tacloban City-Babatngon Road": ["Tacloban-Babatngon Road"],
    "Maharlika Highway": [],
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    "Cong. Mate Avenue": ["Congressman Artemio Mate Avenue"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Anibong Road": [],
  },
  7: {
    // OpenStreetMap names the whole road from Marasbaras to Real Street
    // "Tacloban-Baybay South Road"; the LPTRP calls this stretch Tabuan
    // National Highway. Same road, checked by eye.
    "Tabuan National Highway": ["Tacloban-Baybay South Road"],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  8: {
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    // No road is named Sabang Road on OpenStreetMap; Mendiola Boulevard joins
    // Osmeña Avenue, Veteranos and Quezon Boulevard where the LPTRP puts it.
    // To check by eye.
    "Sabang Road": ["Mendiola Boulevard"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Quezon Boulevard": [],
  },
  9: {
    // As on route 7: OpenStreetMap's Tacloban-Baybay South Road is the
    // LPTRP's Tabuan National Highway by Robinsons.
    "Tabuan National Highway": ["Tacloban-Baybay South Road"],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  10: {
    // OpenStreetMap names the LPTRP's one road by its stretches. To check by eye.
    "Picas-San Jose-DZR Airport Road": [
      "Airport Road",
      "San Jose Road",
      "Picas Road",
      "Purok 4 Burayan Road",
    ],
    // As on route 7: the stretch of Tacloban-Baybay South Road by Robinsons.
    "Real Street": ["Tacloban-Baybay South Road"],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  // Pearl Street, the terminal's street, is left out: the first and last
  // names of route 12's sequence are the terminal (PLACES), not streets.
  12: {
    "Melon Street": [],
    "Avocado Street": [],
    "Caimito Street": [],
    // No road on OpenStreetMap is named Doña Gorgonia Avenue Extension: one
    // Doña Gorgonia Avenue runs from Palmera Street past Caimito Street to
    // Calanipawan Road. A same road in GUIDE_ROUTES (ADR 0027). To check by
    // eye.
    "Doña Gorgonia Avenue Extension": ["Doña Gorgonia Avenue"],
    // Also the LPTRP's "V&G Don Julio Street", a same road in GUIDE_ROUTES.
    "Don Julio Street": [],
    "Calanipawan Road": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  // Jupiter Alley, the terminal, is left out: the first and last names of
  // route 13's sequence are the terminal (PLACES), not streets.
  13: {
    "Japan Street": [],
    "New York Street": [],
    // No road on OpenStreetMap is named Guran Street. Gutan Street
    // (way/889174065) runs to Don Julio Street, where the LPTRP puts it; one
    // letter off. New York Street ends on Our Lady of Lourdes Avenue 156 m
    // east of Gutan Street, and the avenue is the map's only link between
    // them, so it counts as part of Guran Street. To check by eye.
    "Guran Street": ["Gutan Street", "Our Lady of Lourdes Avenue"],
    // Also the LPTRP's "V&G Don Julio Street", a same road in GUIDE_ROUTES.
    "Don Julio Street": [],
    "Calanipawan Road": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  11: {
    // The map's name for the road from the Cabalawan Rotonda. To check by eye.
    "Tacloban City-Babatngon Road": ["Tacloban-Babatngon Road"],
    "Maharlika Highway": [],
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    "Cong. Mate Avenue": ["Congressman Artemio Mate Avenue"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Anibong Road": [],
  },
  15: {
    // The map's name for the road from the Cabalawan Rotonda. To check by eye.
    "Tacloban City-Babatngon Road": ["Tacloban-Babatngon Road"],
    "Maharlika Highway": [],
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    "Cong. Mate Avenue": ["Congressman Artemio Mate Avenue"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Anibong Road": [],
  },
  16: {
    // The map's name for the road from Maharlika Highway to Palanog. To check
    // by eye.
    "Sta. Fe-Tacloban Road": ["Tigbao-Santa Fe-San Miguel Road"],
    "Maharlika Highway": [],
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
    "Cong. Mate Avenue": ["Congressman Artemio Mate Avenue"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Anibong Road": [],
  },
  17: {
    "Maharlika Highway": [],
    // As on route 1.
    "Naga-naga Highway": ["Naga-Naga Rotonda"],
    "Anibong Road": [],
    // As on route 8.
    "Sabang Road": ["Mendiola Boulevard"],
    "Avenida Veteranos": [],
    "Real Street": [],
    "Magsaysay Boulevard": [],
    "Trece Martirez Street": [],
    "Quezon Boulevard": [],
  },
  18: {
    "Calanipawan Road": [],
    // As on route 5: the map names this road Governor Benjamin Romualdez Avenue.
    "Picas-San Jose-DZR Airport Road": ["Governor Benjamin Romualdez Avenue"],
    "Esperas Avenue": [],
    "Real Street": [],
    "Justice Romualdez Street": [],
    "Rizal Avenue": [],
    "Avenida Veteranos": [],
  },
  19: {
    // As on route 7.
    "Tabuan National Highway": ["Tacloban-Baybay South Road"],
    // From the Coca-Cola Rotonda to the avenue. To check by eye.
    "Picas-San Jose-DZR Airport Road": ["San Jose Road"],
    // The avenue ends at Maharlika Highway by the Picas Triangle, and the
    // LPTRP names nothing from there to Sergio Osmeña Avenue. The highway is
    // the road between them, as on route 3. To check by eye.
    "Gov. Benjamin Romualdez Avenue": [
      "Governor Benjamin Romualdez Avenue",
      "Maharlika Highway",
    ],
    // As on route 8.
    "Sergio Osmeña Avenue": ["President Sergio Osmeña Avenue"],
  },
};

// "Real St." and "Real Street" compare equal.
const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\bst\b/g, "street")
    .replace(/\bave\b/g, "avenue")
    .replace(/\bblvd\b/g, "boulevard")
    .replace(/\s+/g, " ")
    .trim();

/** The route plan's name for a street on the map, or null when it lists none. */
export function lptrpNameOf(
  streetNames: StreetNames,
  osm: string,
): string | null {
  const wanted = normalize(osm);
  if (!wanted) return null;
  for (const [lptrp, others] of Object.entries(streetNames)) {
    if ([lptrp, ...others].some((name) => normalize(name) === wanted)) {
      return lptrp;
    }
  }
  return null;
}

/** A place that the route plan lists between its terminals (ADR 0029). */
type PassedPlace = { name: string; lat: number; lng: number };

/**
 * The places that a street sequence names between its two terminals, such as
 * the New Bus Terminal on route 4, each once. One with no position in
 * `places` is left out, so T8 still reports it.
 */
export function passedPlaces(
  sequence: readonly string[],
  places: Readonly<Record<string, readonly [lng: number, lat: number]>>,
): PassedPlace[] {
  return [...new Set(sequence.slice(1, -1))].flatMap((name) => {
    const position = places[name];
    return position ? [{ name, lat: position[1], lng: position[0] }] : [];
  });
}

/**
 * Where the places of the route plan are, [longitude, latitude]. Each one
 * comes from the map, never from the km of a landmark.
 */
export const PLACES: Readonly<Record<string, [lng: number, lat: number]>> = {
  // Where the city boundary with Palo crosses the highway in OpenStreetMap.
  "Marasbaras-Palo Border": [125.003327, 11.19008],
  // OpenStreetMap's Santa Elena Barangay Hall.
  "Sta. Elena": [124.93657, 11.34117],
  // OpenStreetMap's bus stop "San Roque Turning Point".
  "San Roque": [124.94294, 11.27497],
  // OpenStreetMap's bus stop "Mercyville-Pope Francis Village", by the road from
  // Maharlika Highway to San Roque.
  Mercyville: [124.96303, 11.26196],
  // Calanipawan Road at OpenStreetMap's Puregold (124.99902, 11.20815).
  "Puregold Calanipawan": [124.999237, 11.208073],
  // The LPTRP turns right to the avenue, then left to this road (ADR 0036). It is
  // the road on the left that leads to Bliss, by Sagkahan National High School. It
  // has no name on the map. A question for acceptance testing.
  "(unnamed road towards Bliss Sagkahan)": [125.00324, 11.21627],
  // OpenStreetMap's Cabalawan Barangay Hall.
  Cabalawan: [124.957828, 11.298307],
  // OpenStreetMap's label for Palanog village. The exact terminal is a question
  // for acceptance testing.
  Palanog: [124.94931, 11.25429],
  // OpenStreetMap's Peerless Village (way/261051848), a housing site by
  // Maharlika Highway in Bagacay.
  "Peerless Village": [124.961908, 11.290527],
  // OpenStreetMap's bus stop "Imelda Village", on Caibaan Road.
  "Imelda Village": [124.99533, 11.19592],
  // The point of the highway nearest to OpenStreetMap's Robinsons Place
  // Tacloban (relation/16820706), as its accepted pin (ADR 0024).
  "Robinsons South": [125.008764, 11.207698],
  // OpenStreetMap's Tacloban New Bus Terminal.
  "New Bus Terminal": [124.98785, 11.23905],
  // The airport road at the terminal (OpenStreetMap Airport Lounge).
  "DZR Airport": [125.0253, 11.22695],
  // OpenStreetMap's label for Villa Sofia, by the road from Tagpuro.
  "Tagpuro Villa Sofia": [124.96581, 11.3442],
  // OpenStreetMap's New Kawayan Barangay Hall. The exact terminal is a question
  // for acceptance testing.
  "New Kawayan": [124.94645, 11.33203],
  // OpenStreetMap's "Kassel City Turning Point" (node/13309824179), the end
  // stop of OpenStreetMap's route 1 relations, on Mindanao Drive. The LPTRP
  // starts route 1 at "Kassel City Mindanao Drive" and ends it at "Mindanao
  // Drive": both are this point.
  "Kassel City Mindanao Drive": [124.983185, 11.236354],
  "Mindanao Drive": [124.983185, 11.236354],
  // OpenStreetMap node/1146585086, where Diamond Street (way/440700521)
  // meets Pearl Street (way/245616740).
  "Cor. Diamond Street and Pearl Street": [124.994702, 11.198253],
  // Where Manlurip Road meets the road into OpenStreetMap's Rainbow Village
  // (node/2908532855), a shared point of the two roads on the map: the
  // guide's Rainbow Village Junction. OpenStreetMap's route 3 relations
  // start and end at the stops "Manlurip Road/Rainbow Village", 35 m away.
  Manlurip: [125.013178, 11.19139],
  // The first point of Jupiter Alley Street on our map
  // (public/map/tacloban.pmtiles), where it meets Sun Alley Street: the end
  // of Jupiter Alley nearest Japan Street, 87 m along Sun Alley Street from
  // it.
  "Jupiter Alley": [124.998673, 11.196521],
};
