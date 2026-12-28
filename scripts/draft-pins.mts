// Drafts a pin for each fare-guide landmark of a route that has no pin yet,
// for checking by eye (ADR 0018).
//
//   pnpm data:draft-pins <lptrp_no> <sources> <drafts>
//   pnpm data:draft-pins 10 exclude/docs/data-sources exclude/drafts
//
// <sources> holds the transcribed fare guides (fare-matrices/guides.json)
// and the accepted pins files; <drafts> holds the working files: the road of
// the route along its LPTRP streets, and the review files. The road comes from
// scripts/draw-road.mts, and a person checks it in the final check (ADR 0025).
// Without it, this stops.
//
// 1. The landmarks and km come from the route's fare guide (guides.json).
// 2. Anchors are the landmarks that already have a pin (the accepted pins in
//    data/places.json, and the hand pins of the routes in GUIDE_ROUTES of
//    scripts/guide-routes.mts) and the terminal, each at its nearest point of
//    the road, in chainage order.
// 3. Each landmark without a pin is put at its km between the anchors before
//    and after it, along the road.
// 4. If an OpenStreetMap place with the same name is within 500 m, the pin
//    moves to the point of the road nearest to that place (ADR 0024). So does
//    the pin of an OpenStreetMap hint.
// 5. A landmark that is "not found" in a landmark list gets no draft. Each
//    drafted landmark without an entry is added to <sources>/route-<n>-
//    landmarks.json as a draft. Entries that are there never change.
//
// Writes <sources>/route-<n>-pins.draft.geojson (read by
// scripts/build-routes.mts as draft pins), and <drafts>/route-<n>-review
// .geojson with a geojson.io link to it. Nothing in data/ is touched.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { outboundStartKm } from "./guide-loop.mts";
import { guidePlaceId } from "./guide-places.mts";
import { GUIDE_ROUTES } from "./guide-routes.mts";
import {
  landmarkListFile,
  landmarkResults,
  listProblems,
  readLandmarkLists,
  withDrafts,
} from "./landmark-list.mts";
import { pointOnRoad } from "./road-point.mts";
import { PLACES } from "./route-streets.mts";

type Position = [number, number];
type Row = { km: number; landmark: string };
type Guide = {
  file: string;
  page: number;
  plate: string;
  lptrp_no: number | null;
  directions: { printed_name: string; rows: Row[] }[];
};

const [lptrpArg, sourcesArg, draftsArg] = process.argv.slice(2);
if (!lptrpArg || !sourcesArg || !draftsArg) {
  throw new Error("Usage: pnpm data:draft-pins <lptrp_no> <sources> <drafts>");
}
// Named once checked, so the functions below see them as strings.
const SOURCES: string = sourcesArg;
const DRAFTS: string = draftsArg;
const lptrpNo = Number(lptrpArg);

// The landmarks that the routes by the Cabalawan Rotonda share (routes 6, 11
// and 15), under the spelling of their guides. Drafts like the rest.
const NORTH_HINTS: Record<string, { position: Position; note: string }> = {
  "New Hope Village": {
    position: [124.949012, 11.339272],
    note: "The maintainer's hand pin for route 11, on Tacloban-Babatngon Road",
  },
  "New Kawayan Junction": {
    position: [124.951864, 11.322377],
    note: "The maintainer's hand pin for route 11, on Tacloban-Babatngon Road",
  },
  "San Juanico Bridge Junction": {
    position: [124.958046, 11.292455],
    note: "The maintainer's hand pin for route 11, at the Cabalawan Rotonda",
  },
  "Moderna Hardware Warehouse": {
    position: [124.961845, 11.273611],
    note: "The maintainer's hand pin for route 11, on Maharlika Highway",
  },
  "Villa Cesar Townhomes": {
    position: [124.96577, 11.26566],
    note: "The maintainer's hand pin for route 11, on Maharlika Highway",
  },
  "SOS Children's Village": {
    position: [124.967813, 11.258697],
    note: "OpenStreetMap SOS Children's Villages Tacloban, by Maharlika Highway",
  },
  "Flying V Gas Station": {
    position: [124.974882, 11.252706],
    note: "OpenStreetMap Flying V (way/821389584) on Maharlika Highway",
  },
  Rotunda: {
    position: [124.983641, 11.245724],
    note: "The Naga-Naga Rotonda on public/map/tacloban.pmtiles",
  },
  "Tacloban City Mosque": {
    position: [124.988085, 11.250488],
    note: "The maintainer's hand pin for route 11, on Anibong Road",
  },
};

// The corner itself is a block north of Real Street, which the LPTRP takes on
// routes 6 and 15. For the final check.
const JUAN_LUNA_CORNER: { position: Position; note: string } = {
  position: [125.005854, 11.241023],
  note: "The point of Real Street nearest to Juan Luna Street on public/map/tacloban.pmtiles",
};

const PATERNO_CORNER: { position: Position; note: string } = {
  position: [125.002691, 11.24005],
  note: "Where Paterno Street meets Avenida Veteranos on public/map/tacloban.pmtiles",
};

// Routes 4 and 16 print these landmarks at the same km from Savemore.
// OpenStreetMap places that are probably the guide's landmark, but whose names
// don't match by the script's rule. Drafts like the rest.
const MODERN_HINTS: Record<string, { position: Position; note: string }> = {
  "Tacloban Budhist Temple": {
    position: [124.993823, 11.248387],
    note: "OpenStreetMap Tacloban Buddhist Temple (way/900289137) on Anibong Road",
  },
  "Quick Trip Gas Station": {
    position: [124.976099, 11.251533],
    note: "OpenStreetMap QuickTrip (way/821389587) on Maharlika Highway",
  },
  "Star Oil": {
    position: [124.979168, 11.248421],
    note: "OpenStreetMap Star Oil (node/3925480354) on Maharlika Highway, not at its km in the guide",
  },
  "Bo's Coffee (Avenida - Veteranos Ave.)": {
    position: [125.000127, 11.241957],
    note: "OpenStreetMap Bo's Coffee (node/10904530114) on Avenida Veteranos",
  },
  "Ritz Tower de Leyte": {
    position: [125.006481, 11.241347],
    note: "OpenStreetMap Ritz Tower (way/217730671) by Real Street",
  },
};

// Which guide each route takes (ADR 0017), and which of its two printed
// directions runs from the terminal to downtown (inbound).
export const ROUTE_GUIDES: Record<
  number,
  {
    file: string;
    page: number;
    inbound: 0 | 1;
    terminal: Position;
    /**
     * Where the guide's km 0 is, when the LPTRP's terminal is beyond it (ADR
     * 0035). Without it, km 0 is the terminal.
     */
    kmZero?: { position: Position; note: string };
    hints?: Record<string, { position: Position; note: string }>;
  }
> = {
  1: {
    file: "traditional",
    page: 24,
    inbound: 1,
    terminal: PLACES["Kassel City Mindanao Drive"]!,
    // OpenStreetMap places that are probably the guide's landmark, but whose
    // names don't match by the script's rule. Drafts like the rest.
    hints: {
      "Re Phil Gas Station (Abucay)": {
        position: [124.985211, 11.240287],
        note: "OpenStreetMap RePhil (node/3402071764) on Maharlika Highway, Abucay",
      },
      "JE Mondejar College": {
        position: [124.986062, 11.24699],
        note: "OpenStreetMap JE Computer Mondejar College (node/2541972727) on Anibong Road",
      },
      "MV Eva Jocelyn Shrine": {
        position: [124.991149, 11.252422],
        note: "OpenStreetMap M/V Eva Jocelyn (way/245986620), the wreck by the Yolanda Memorial on Anibong Road",
      },
      "Tacloban Fish Port / Bagsakan": {
        position: [124.997174, 11.247079],
        note: "OpenStreetMap Tacloban City Fish Port (way/821745120) on Mendiola Boulevard",
      },
      "Cor Justice Romualdez St & Sto Niño St": {
        position: [125.004612, 11.244018],
        note: "Where Santo Niño Street crosses Justice Romualdez Street on public/map/tacloban.pmtiles",
      },
      "Kassel Homes": {
        position: [124.981472, 11.24511],
        note: "OpenStreetMap Kassel Homes (node/2541926860, a neighbourhood label) west of the Naga-Naga Rotonda",
      },
    },
  },
  2: {
    file: "traditional",
    page: 4,
    inbound: 1,
    terminal: PLACES["San Roque"]!,
    kmZero: {
      position: [124.956381, 11.26455],
      note: "Km 7 of the way out, on the road to San Roque, by km only",
    },
    hints: {
      ...NORTH_HINTS,
      "Mercyville Junction": {
        position: [124.96303, 11.26196],
        note: "OpenStreetMap bus stop Mercyville-Pope Francis Village, by the road to San Roque",
      },
      "Cor Avenida Veteranos & Paterno St": PATERNO_CORNER,
    },
  },
  3: {
    file: "traditional",
    page: 23,
    inbound: 1,
    terminal: PLACES["Manlurip"]!,
    // OpenStreetMap places and street corners that are probably the guide's
    // landmark, but whose names don't match by the script's rule. Drafts like
    // the rest.
    hints: {
      "Shell Gasoline Station Burayan": {
        position: [125.013294, 11.210747],
        note: "OpenStreetMap Shell (way/1070834679) in Burayan, as route 10's Shell Gas Station (Burayan)",
      },
      "Ford Tacloban": {
        position: [125.00467, 11.21332],
        note: "OpenStreetMap Ford (node/4617473776), the only Ford near the road",
      },
      "Picas Road Junction": {
        position: [124.995224, 11.216577],
        note: "Where Picas Road meets Governor Benjamin Romualdez Avenue on public/map/tacloban.pmtiles",
      },
      // The nearest point of the road to OpenStreetMap's place is on Athletic
      // Road, on the way out (84 m). The landmark is on the way in, km 8, so
      // the hint is the point of that pass nearest to the place (ADR 0024).
      "Leyte Sports Development Center/Grandstand": {
        position: [125.001161, 11.237882],
        note: "OpenStreetMap Leyte Sports Development Center (way/1083969104), the nearest point of Ninoy Aquino Avenue on the way in, 201 m from it",
      },
      "Gomez St Junction": {
        position: [125.005606, 11.240755],
        note: "Where P. Gomez Street ends at Real Street on public/map/tacloban.pmtiles",
      },
      "Paterno St Junction": {
        position: [125.005536, 11.243258],
        note: "Where Paterno Street meets Justice Romualdez Street on public/map/tacloban.pmtiles",
      },
      EVSU: {
        position: [124.9972, 11.239147],
        note: "OpenStreetMap Eastern Visayas State University (relation/16270076) on Athletic Road",
      },
      // OpenStreetMap's hospital (way/245326036) meets the road 0.28 km past
      // its km. The bus stop named for it on the way out is 0.1 km before
      // that, where commuters get off for the hospital. For the final check.
      "Mother of Mercy Hospital": {
        position: [124.999561, 11.231147],
        note: "OpenStreetMap bus stop Ninoy Aquino Avenue/Mother of Mercy Hospital on the way out, 0.1 km before the point of the road nearest to the hospital (way/245326036)",
      },
      "Nitrofuel Gasoline Station": {
        position: [124.994794, 11.225128],
        note: "OpenStreetMap Nitrofuel Apitong Station (node/12278369463) on Ninoy Aquino Avenue",
      },
      "Calanipawan Road Junction": {
        position: [125.001521, 11.214554],
        note: "Where Calanipawan Road crosses Governor Benjamin Romualdez Avenue on public/map/tacloban.pmtiles",
      },
      "Cogon Road Junction": {
        position: [125.01949, 11.206377],
        note: "Where Cogon Road meets San Jose Road on public/map/tacloban.pmtiles",
      },
      "St Roch Parish Church": {
        position: [125.014611, 11.192579],
        note: "OpenStreetMap St. Roch the Healer Parish (way/993731349) on Manlurip Road",
      },
    },
  },
  4: {
    file: "modern",
    page: 2,
    inbound: 1,
    terminal: PLACES["Cabalawan"]!,
    hints: { ...NORTH_HINTS, ...MODERN_HINTS },
  },
  5: {
    file: "traditional",
    page: 5,
    inbound: 1,
    terminal: PLACES["Imelda Village"]!,
    // OpenStreetMap places and street corners that are probably the guide's
    // landmark, but whose names don't match by the script's rule. Drafts like
    // the rest.
    hints: {
      "Petron Gas Station": {
        position: [124.993595, 11.219487],
        note: "OpenStreetMap Petron (node/5124117835) on Maharlika Highway",
      },
      Youngfield: {
        position: [125.00087, 11.23593],
        note: "OpenStreetMap bus stop Ninoy Aquino Avenue/LNU Youngfield Campus",
      },
      "MacDonald's Real": {
        position: [125.004299, 11.238806],
        note: "The maintainer's hand pin for route 11, on Real Street",
      },
      // Route 3's drafts: the same places on the same roads.
      "Mother of Mercy Hospital": {
        position: [124.999561, 11.231147],
        note: "OpenStreetMap bus stop Ninoy Aquino Avenue/Mother of Mercy Hospital, as route 3's draft",
      },
      "Nitrofuel Gasoline Station": {
        position: [124.994794, 11.225128],
        note: "OpenStreetMap Nitrofuel Apitong Station (node/12278369463) on Ninoy Aquino Avenue, as route 3's draft",
      },
      "Calanipawan Road Junction": {
        position: [124.993392, 11.208892],
        note: "Where Calanipawan Road meets Caibaan Road on public/map/tacloban.pmtiles",
      },
    },
  },
  6: {
    file: "traditional",
    page: 19,
    inbound: 1,
    terminal: PLACES["New Kawayan"]!,
    kmZero: {
      position: [124.951864, 11.322377],
      note: "The maintainer's hand pin for route 11, on Tacloban-Babatngon Road",
    },
    hints: {
      ...NORTH_HINTS,
      "Cor Paterno St & Avenida Veteranos": PATERNO_CORNER,
      "Cor Juan Luna St & Justice Romualdez St": JUAN_LUNA_CORNER,
    },
  },
  8: {
    file: "traditional",
    page: 3,
    inbound: 1,
    terminal: PLACES["New Bus Terminal"]!,
  },
  10: {
    file: "traditional",
    page: 22,
    inbound: 1,
    terminal: PLACES["DZR Airport"]!,
    // OpenStreetMap places that are probably the guide's landmark. Anchors
    // for the landmarks around them, and drafts like the rest.
    hints: {
      "Shell Gas Station (Burayan)": {
        position: [125.01329, 11.21075],
        note: "OpenStreetMap Shell on Purok 4 Burayan Road",
      },
    },
  },
  11: {
    file: "traditional",
    page: 15,
    inbound: 1,
    terminal: PLACES["Tagpuro Villa Sofia"]!,
    kmZero: {
      position: [124.954919, 11.344751],
      note: "The maintainer's hand pin for route 11, on Tacloban-Babatngon Road",
    },
    hints: {
      ...NORTH_HINTS,
      // Names that don't match by the script's rule. Drafts like the rest.
      EVRMC: {
        position: [124.957667, 11.288838],
        note: "OpenStreetMap Eastern Visayas Medical Center (way/245231992) by Maharlika Highway",
      },
      "Seaoil Gas Station": {
        position: [124.960484, 11.277407],
        note: "OpenStreetMap Seaoil (way/1451323089) on Maharlika Highway",
      },
      "McDonald's Real": {
        position: [125.004299, 11.238806],
        note: "The maintainer's hand pin for route 11, on Real Street",
      },
      Diit: {
        position: [124.96635, 11.26303],
        note: "OpenStreetMap bus stop Crossing Diit on Maharlika Highway",
      },
    },
  },
  12: {
    file: "traditional",
    page: 14,
    inbound: 1,
    terminal: PLACES["Cor. Diamond Street and Pearl Street"]!,
    // OpenStreetMap places that are probably the guide's landmark, but whose
    // names don't match by the script's rule. Drafts like the rest.
    hints: {
      "V&G Dela Cruz Memorial School": {
        position: [124.996412, 11.204995],
        note: "OpenStreetMap V & G Memorial Elementary School (node/12947014905) on Doña Gorgonia Avenue",
      },
      "Remedios Trinidad Romualdez Hospital": {
        position: [124.999467, 11.211891],
        note: "OpenStreetMap RTR Medical Foundation Hospital (relation/3318262) on Calanipawan Road",
      },
      "Kingdom Hall of Jejova's Witness (Sagkahan)": {
        position: [125.003461, 11.2202],
        note: "OpenStreetMap Kingdom Hall of Jehovah's Witnesses (node/4182790989) on Calanipawan Road",
      },
      "Dona Gorgonia Ave. corner Caimito St.": {
        position: [124.99524, 11.20275],
        note: "Where Caimito Street meets Doña Gorgonia Avenue on public/map/tacloban.pmtiles",
      },
    },
  },
  13: {
    file: "traditional",
    page: 12,
    inbound: 1,
    terminal: PLACES["Jupiter Alley"]!,
    // OpenStreetMap places and map corners that are probably the guide's
    // landmark, but whose names don't match by the script's rule. Drafts like
    // the rest.
    hints: {
      "Leyeco Main 2 Office Sagkahan": {
        position: [125.001287, 11.229352],
        note: "OpenStreetMap LEYECO II (way/220187973), a building on Real Street",
      },
      "Eastwest Bank (Justice Rom. St.)": {
        position: [125.003284, 11.244875],
        note: "OpenStreetMap EastWest Unibank (node/3167934438) on Justice Romualdez Street",
      },
      // Route 12's draft: the same place on the same road.
      "Puregold/Talipapa": {
        position: [124.999016, 11.208147],
        note: "OpenStreetMap Puregold (node/4384822302) on Calanipawan Road, as route 12's draft",
      },
      "Los Angeles St.": {
        position: [124.999174, 11.202772],
        note: "Where Los Angeles Street meets Our Lady of Lourdes Avenue on public/map/tacloban.pmtiles",
      },
      // The route runs 87 m of Sun Alley Street, from Japan Street to the
      // terminal at Jupiter Alley Street. A pin at the Japan Street corner
      // snaps onto Diamond Street, and the router loops round to reach it.
      "Sun Alley St.": {
        position: [124.998766, 11.1969],
        note: "Sun Alley Street between Japan Street and Jupiter Alley Street on public/map/tacloban.pmtiles, 44 m from each",
      },
    },
  },
  15: {
    file: "traditional",
    page: 17,
    inbound: 1,
    terminal: PLACES["Sta. Elena"]!,
    hints: {
      ...NORTH_HINTS,
      "Cor Juan Luna St & Justice Romualdez St": JUAN_LUNA_CORNER,
    },
  },
  16: {
    file: "modern",
    page: 1,
    inbound: 1,
    terminal: PLACES["Palanog"]!,
    hints: {
      ...MODERN_HINTS,
      "Holy Cross Memorial Gardens": {
        position: [124.961058, 11.253672],
        note: "OpenStreetMap Holy Cross (node/12963631399), by the road from Maharlika Highway to Palanog",
      },
    },
  },
  17: {
    file: "traditional",
    page: 27,
    inbound: 1,
    terminal: PLACES["Peerless Village"]!,
    // OpenStreetMap places that are probably the guide's landmark, but whose
    // names don't match by the script's rule. Drafts like the rest.
    hints: {
      Rotunda: {
        position: [124.983641, 11.245724],
        note: "The Naga-Naga Rotonda on public/map/tacloban.pmtiles",
      },
      "Flying V Gas Station": {
        position: [124.974882, 11.252706],
        note: "OpenStreetMap Flying V (way/821389584) on Maharlika Highway",
      },
      "SOS Children's Village": {
        position: [124.967813, 11.258697],
        note: "OpenStreetMap SOS Children's Villages Tacloban, by Maharlika Highway",
      },
      "Tacloban City Mosque": {
        position: [124.988085, 11.250488],
        note: "The maintainer's hand pin for route 11, on Anibong Road",
      },
      "Villa Cesar Townhomes": {
        position: [124.96577, 11.26566],
        note: "The maintainer's hand pin for route 11, on Maharlika Highway",
      },
      "Moderna Hardware": {
        position: [124.961845, 11.273611],
        note: "The maintainer's hand pin for route 11, on Maharlika Highway",
      },
    },
  },
  18: {
    file: "traditional",
    page: 8,
    inbound: 1,
    terminal: PLACES["Puregold Calanipawan"]!,
  },
  19: {
    file: "traditional",
    page: 2,
    inbound: 0,
    terminal: PLACES["Robinsons South"]!,
    // OpenStreetMap places and street corners that are probably the guide's
    // landmark, but whose names don't match by the script's rule. Drafts like
    // the rest.
    hints: {
      "Coca Cola Rotunda": {
        position: [125.00994, 11.21182],
        note: "The east side of the Coca-Cola Rotonda on public/map/tacloban.pmtiles, which the route goes round on the way out",
      },
      // Route 3's draft: the same crossing on the same avenue.
      "Calanipawan Road Junction": {
        position: [125.001521, 11.214554],
        note: "Where Calanipawan Road crosses Governor Benjamin Romualdez Avenue on public/map/tacloban.pmtiles, as route 3's draft",
      },
      // OpenStreetMap's "Nicolas Tire Supply" (way/245557231) is on Sergio
      // Osmeña Avenue, 2.6 km farther along the road.
      "Nicolas Tire Supply": {
        position: [124.994293, 11.218106],
        note: "OpenStreetMap Nicolas (node/1147671505), a car repair shop on Maharlika Highway",
      },
      "South Pacific Hardware": {
        position: [124.990034, 11.227254],
        note: "OpenStreetMap Tacloban South Pacific (node/6625286187), a hardware store on Maharlika Highway",
      },
      "CIE School": {
        position: [124.986166, 11.23577],
        note: "OpenStreetMap CIE British School Tacloban (node/2541972747) on Maharlika Highway",
      },
      "Ninoy Aquino Ave Junction": {
        position: [124.992394, 11.222565],
        note: "Where Ninoy Aquino Avenue meets Maharlika Highway (Crossing Apitong) on public/map/tacloban.pmtiles",
      },
      "Caltex Gasoline Station": {
        position: [125.005421, 11.213157],
        note: "OpenStreetMap Caltex (way/245318817) on Governor Benjamin Romualdez Avenue",
      },
    },
  },
};

const config = ROUTE_GUIDES[lptrpNo];
if (!config)
  throw new Error(`Route ${lptrpNo} has no guide set up in ROUTE_GUIDES`);

const roadFile = join(DRAFTS, `route-${lptrpNo}-lptrp.geojson`);
if (!existsSync(roadFile))
  throw new Error(
    `Route ${lptrpNo} has no road yet: ${roadFile} does not exist. Draw it first with pnpm data:draw-road ${lptrpNo} ${DRAFTS}. A person checks it in the final check`,
  );

const guides = JSON.parse(
  readFileSync(`${SOURCES}/fare-matrices/guides.json`, "utf8"),
).guides as Guide[];
const guide = guides.find(
  (g) => g.file === config.file && g.page === config.page,
);
if (!guide) throw new Error(`No guide ${config.file} p. ${config.page}`);
const inbound = guide.directions[config.inbound]!;
const outbound = guide.directions[1 - config.inbound]!;
const outboundKm = outboundStartKm(
  inbound.rows,
  outbound.rows,
  GUIDE_ROUTES[lptrpNo]?.placeIds,
);
if (outboundKm === undefined)
  throw new Error(
    `Guide ${config.file} p. ${config.page}: its outbound doesn't pass where its inbound ends`,
  );
const circuitKm = Number((outboundKm + outbound.rows.at(-1)!.km).toFixed(3));

// A landmark's place ID, with the route's own spellings in GUIDE_ROUTES.
const placeIdOf = (landmark: string) =>
  guidePlaceId(landmark, GUIDE_ROUTES[lptrpNo]?.placeIds);

// Each landmark at its chainage: inbound rows from km 0 at the terminal,
// outbound rows from where outbound starts (ADR 0017, ADR 0028). A
// direction's last row is a row of the other, so it's left out.
const stops = [
  ...inbound.rows
    .slice(0, -1)
    .map((row) => ({ ...row, chainage: row.km, direction: "inbound" })),
  ...outbound.rows.slice(0, -1).map((row) => ({
    ...row,
    chainage: Number((outboundKm + row.km).toFixed(3)),
    direction: "outbound",
  })),
]
  // The road doesn't pass these on that way (ADR 0034).
  .filter((stop) => !GUIDE_ROUTES[lptrpNo]?.leftOut?.includes(stop.chainage))
  .map((stop) => ({
    ...stop,
    id: placeIdOf(stop.landmark),
  }));

// What happened to each landmark (ADR 0018).
const { lists, problems } = readLandmarkLists(SOURCES);
const { results, problems: disagreements } = landmarkResults(lists);
problems.push(
  ...disagreements,
  ...listProblems(
    {
      lptrp_no: lptrpNo,
      terminal: stops[0]!.id,
      downtownEnd: placeIdOf(outbound.rows[0]!.landmark),
      landmarks: stops.map((stop) => stop.id),
    },
    lists,
    results,
  ),
);
if (problems.length > 0) {
  throw new Error(`Nothing written:\n- ${problems.join("\n- ")}`);
}
const isNotFound = (id: string) => results.get(id)?.state === "not found";

// Pins that exist: the accepted pins in data/places.json, and the accepted
// pins files of the routes in GUIDE_ROUTES of scripts/guide-routes.mts, which
// are the routes with a fare guide in data/routes.json. The pins of another
// route wait until that route is built, so a landmark they pin is drafted
// here like any other (#77).
const known = new Map<string, { position: Position; how: string }>();
const builtRoutes = (
  JSON.parse(readFileSync("data/routes.json", "utf8")) as {
    lptrp_no: number;
    fare_guides: unknown[];
  }[]
)
  .filter((route) => route.fare_guides.length > 0)
  .map((route) => route.lptrp_no);
for (const place of JSON.parse(readFileSync("data/places.json", "utf8")) as {
  id: string;
  coords?: { lat: number; lng: number; source: string };
}[]) {
  if (place.coords && place.coords.source === "manual")
    known.set(place.id, {
      position: [place.coords.lng, place.coords.lat],
      how: "existing pin",
    });
}
for (const n of builtRoutes) {
  const file = `${SOURCES}/route-${n}-pins.geojson`;
  if (!existsSync(file)) continue;
  for (const f of JSON.parse(readFileSync(file, "utf8")).features) {
    known.set(f.properties.id, {
      position: f.geometry.coordinates,
      how: `hand pin (route ${n} file)`,
    });
  }
}
if (!known.has(stops[0]!.id))
  known.set(stops[0]!.id, {
    position: config.kmZero?.position ?? config.terminal,
    how: config.kmZero?.note ?? "terminal, from OpenStreetMap",
  });
for (const stop of stops) {
  const hint = config.hints?.[stop.landmark];
  if (hint && !known.has(stop.id) && !isNotFound(stop.id)) {
    known.set(stop.id, { position: hint.position, how: hint.note });
  }
}

// ---------- the road ----------
const rad = Math.PI / 180;
const kx = Math.cos(11.24 * rad) * 111.32;
const ky = 110.574;
const kmBetween = (a: Position, b: Position) =>
  Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * ky);

type Path = { line: Position[]; vertexKm: number[] };
const pathOf = (line: Position[]): Path => {
  const vertexKm = [0];
  for (let i = 1; i < line.length; i++)
    vertexKm.push(vertexKm[i - 1]! + kmBetween(line[i - 1]!, line[i]!));
  return { line, vertexKm };
};
const pointAt = ({ line, vertexKm }: Path, atKm: number): Position => {
  let i = 1;
  while (i < line.length - 1 && vertexKm[i]! < atKm) i++;
  const span = vertexKm[i]! - vertexKm[i - 1]!;
  const t =
    span > 0 ? Math.min(1, Math.max(0, (atKm - vertexKm[i - 1]!) / span)) : 0;
  const a = line[i - 1]!;
  const b = line[i]!;
  return [
    Number((a[0] + t * (b[0] - a[0])).toFixed(6)),
    Number((a[1] + t * (b[1] - a[1])).toFixed(6)),
  ];
};
// The km along the path nearest a point, at or after `fromKm`, so a place
// passed twice is found on the right pass.
const kmOnPath = ({ line, vertexKm }: Path, at: Position, fromKm: number) => {
  let best = { off: Infinity, km: fromKm };
  for (let i = 1; i < line.length; i++) {
    if (vertexKm[i]! < fromKm) continue;
    const a = line[i - 1]!;
    const b = line[i]!;
    const ax = (a[0] - at[0]) * kx,
      ay = (a[1] - at[1]) * ky;
    const dx = (b[0] - a[0]) * kx,
      dy = (b[1] - a[1]) * ky;
    const len2 = dx * dx + dy * dy;
    const t =
      len2 > 0 ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len2)) : 0;
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    const along = Math.max(
      fromKm,
      vertexKm[i - 1]! + t * (vertexKm[i]! - vertexKm[i - 1]!),
    );
    // Prefer the first pass within 120 m over a closer later one.
    if (off < best.off && (best.off > 0.12 || off < 0.03))
      best = { off, km: along };
    if (best.off <= 0.12 && vertexKm[i - 1]! > best.km + 1) break;
  }
  return best.km;
};

// ---------- OpenStreetMap names ----------
const osm = JSON.parse(readFileSync("data/osm-places.json", "utf8")).places as {
  name: string;
  lat: number;
  lng: number;
  osm_id: string;
}[];
const words = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const nameMatch = (landmark: string, at: Position) => {
  const wanted = words(landmark);
  if (wanted.length < 5) return undefined;
  return osm
    .filter((p) => {
      const have = words(p.name);
      return (
        have === wanted ||
        have.includes(wanted) ||
        (wanted.includes(have) && have.length >= 8)
      );
    })
    .map((p) => ({ p, km: kmBetween([p.lng, p.lat], at) }))
    .filter((c) => c.km <= 0.5)
    .sort((a, b) => a.km - b.km)[0];
};

// Places a landmark between the anchors around it, by chainage.
const interpolate = (
  path: Path,
  anchorAt: { chainage: number; pathKm: number }[],
  chainage: number,
) => {
  const after = anchorAt.findIndex((a) => a.chainage > chainage);
  const a = anchorAt[after - 1]!;
  const b = anchorAt[after]!;
  const pathKm =
    a.pathKm +
    ((chainage - a.chainage) / (b.chainage - a.chainage)) *
      (b.pathKm - a.pathKm);
  return { at: pointAt(path, pathKm), pathKm, a, b };
};
const anchorsOn = (path: Path, pinned: Map<string, { position: Position }>) => {
  const anchorAt: { chainage: number; pathKm: number }[] = [];
  let fromKm = 0;
  for (const stop of stops) {
    const pin = pinned.get(stop.id);
    if (!pin) continue;
    const at =
      stop.chainage === 0 && !config.kmZero
        ? 0
        : kmOnPath(path, pin.position, fromKm);
    anchorAt.push({ chainage: stop.chainage, pathKm: at });
    fromKm = at;
  }
  anchorAt.push({
    chainage: circuitKm,
    pathKm: config.kmZero
      ? kmOnPath(path, config.kmZero.position, fromKm)
      : path.vertexKm.at(-1)!,
  });
  return anchorAt;
};

const path = pathOf(
  JSON.parse(readFileSync(roadFile, "utf8")).features.find(
    (f: { geometry: { type: string } }) => f.geometry.type === "LineString",
  ).geometry.coordinates,
);
const anchorAt = anchorsOn(path, known);
const line = path.line;
const roadKm = path.vertexKm.at(-1)!;
const anchors = stops.filter((s) => known.has(s.id));

/** How far along the road from its km an OpenStreetMap place can put a pin. */
const NEAR_KM = 0.5;
const onRoadNote = (offKm: number) =>
  `, the pin on the road ${Math.round(offKm * 1000)} m from it`;

// ---------- draft each unpinned landmark ----------
type Draft = {
  id: string;
  name: string;
  chainage: number;
  position: Position;
  how: string;
  accepted: boolean;
};
const drafts: Draft[] = [];
const seen = new Set<string>();
for (const stop of stops) {
  if (seen.has(stop.id)) continue;
  seen.add(stop.id);
  if (isNotFound(stop.id)) continue;
  const pin = known.get(stop.id);
  const accepted =
    !!pin &&
    (pin.how.startsWith("existing pin") || pin.how.startsWith("hand pin"));
  // The terminal and a hint are OpenStreetMap places: on the road too.
  if (pin && !accepted) {
    const anchor = anchorAt.find((a) => a.chainage === stop.chainage)!;
    const onRoad = pointOnRoad(line, pin.position, {
      km: anchor.pathKm,
      withinKm: NEAR_KM,
    });
    drafts.push({
      id: stop.id,
      name: stop.landmark,
      chainage: stop.chainage,
      position: onRoad.position,
      how: `${pin.how}${onRoadNote(onRoad.offKm)}`,
      accepted: false,
    });
    continue;
  }
  if (pin) {
    drafts.push({
      id: stop.id,
      name: stop.landmark,
      chainage: stop.chainage,
      position: pin.position,
      how: pin.how,
      accepted: true,
    });
    continue;
  }
  const {
    at: onPath,
    pathKm,
    a,
    b,
  } = interpolate(path, anchorAt, stop.chainage);
  const match = nameMatch(stop.landmark, onPath);
  const onRoad =
    match &&
    pointOnRoad(line, [match.p.lng, match.p.lat], {
      km: pathKm,
      withinKm: NEAR_KM,
    });
  drafts.push({
    id: stop.id,
    name: stop.landmark,
    chainage: stop.chainage,
    position: onRoad ? onRoad.position : onPath,
    how:
      match && onRoad
        ? `OpenStreetMap "${match.p.name}" (${match.p.osm_id}), ${Math.round(match.km * 1000)} m from its km on the path${onRoadNote(onRoad.offKm)}`
        : `km ${stop.chainage} on the path between ${a.chainage} and ${b.chainage}`,
    accepted: false,
  });
}

const draftFile = `${SOURCES}/route-${lptrpNo}-pins.draft.geojson`;
writeFileSync(
  draftFile,
  `${JSON.stringify(
    {
      type: "FeatureCollection",
      features: drafts
        .filter((d) => !d.accepted)
        .map((d) => ({
          type: "Feature",
          properties: { id: d.id, name: d.name, how: d.how },
          geometry: { type: "Point", coordinates: d.position },
        })),
    },
    null,
    2,
  )}\n`,
);

const list = lists.find((candidate) => candidate.lptrp_no === lptrpNo) ?? {
  lptrp_no: lptrpNo,
  landmarks: [],
};
const updatedList = withDrafts(
  list,
  drafts.filter((d) => !d.accepted),
);
const added = updatedList.landmarks.length - list.landmarks.length;
if (added > 0) {
  writeFileSync(
    join(SOURCES, landmarkListFile(lptrpNo)),
    `${JSON.stringify(updatedList, null, 2)}\n`,
  );
}

const review = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        name: `Route ${lptrpNo} road along the LPTRP streets`,
        km: Number(roadKm.toFixed(2)),
        stroke: "#555555",
      },
      geometry: { type: "LineString", coordinates: line },
    },
    ...drafts.map((d) => ({
      type: "Feature",
      properties: {
        name: `${d.name} (km ${d.chainage})`,
        id: d.id,
        how: d.how,
        "marker-color": d.accepted
          ? "#1a7f5a"
          : d.how.startsWith("OpenStreetMap")
            ? "#e0a100"
            : "#d1495b",
      },
      geometry: { type: "Point", coordinates: d.position },
    })),
  ],
};
const reviewFile = join(DRAFTS, `route-${lptrpNo}-review.geojson`);
writeFileSync(reviewFile, JSON.stringify(review));
writeFileSync(
  join(DRAFTS, `route-${lptrpNo}-review-url.txt`),
  `https://geojson.io/#data=data:application/json,${encodeURIComponent(JSON.stringify(review))}\n`,
);

for (const [i, a] of anchorAt.entries())
  if (i > 0)
    console.error(
      `  anchor km ${anchorAt[i - 1]!.chainage} to ${a.chainage}: guide ${(a.chainage - anchorAt[i - 1]!.chainage).toFixed(1)} km, path ${(a.pathKm - anchorAt[i - 1]!.pathKm).toFixed(2)} km`,
    );
console.log(
  `Route ${lptrpNo}: guide ${config.file} p. ${config.page} (plate ${guide.plate}), circuit ${circuitKm} km; its road has ${anchors.length} anchors and is ${roadKm.toFixed(2)} km`,
);
for (const d of drafts)
  console.log(
    `  ${String(d.chainage).padStart(5)}  ${d.accepted ? "pinned " : "DRAFT  "} ${d.name.padEnd(42)} ${d.how}`,
  );
for (const stop of stops)
  if (isNotFound(stop.id))
    console.log(
      `  ${String(stop.chainage).padStart(5)}  no pin  ${stop.landmark.padEnd(42)} not found`,
    );
if (added > 0)
  console.log(
    `\nAdded ${added} drafts to ${join(SOURCES, landmarkListFile(lptrpNo))}`,
  );
console.log(`\nWrote ${draftFile} and ${reviewFile}`);
