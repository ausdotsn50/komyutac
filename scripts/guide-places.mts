// A landmark's place ID, shared by the route builder and the pin drafts so
// both give a landmark the same ID.

/**
 * Our stable ID for each landmark as route 7's guide (HVU429) prints it. Its
 * name stays in the guide's wording; a landmark linked to the map shows under
 * the map's name instead.
 */
export const PLACE_IDS: Record<string, string> = {
  NIA: "nia",
  "Mikyu Mart": "mikyu-mart",
  Robinsons: "robinsons-south",
  "AEP Signshop": "aep-signshop",
  "Kalipayan Road": "kalipayan-road",
  "Redemptorist Church": "redemptorist-church",
  "Sto Niño Church": "sto-nino-church",
  Savemore: "savemore",
  "Corner Sto Niño St": "corner-sto-nino-st",
};

/** Guide spellings of places that already have an ID. */
export const GUIDE_PLACE_IDS: Record<string, string> = {
  "Sto Niño St Junction": "corner-sto-nino-st",
  "Kalipayan Rd Junction": "kalipayan-road",
  "Robinsons Marasbaras": "robinsons-south",
  "AEP Signshop/Show & Go Autoshop": "aep-signshop",
  "McDonald's Real": "mcdo-real",
  "New Kawayan Junction": "north-kawayan-junction",
  // Route 1's guide; route 11's prints "JE Mondejar Computer College", one km
  // before MV Eva Jocelyn Shrine on both.
  "JE Mondejar College": "je-mondejar-computer-college",
  // Routes 12, 13 and 18: route 7's Kalipayan Road, 3 km after Savemore on
  // Real Street on every one of these guides.
  "Kalipayan Road Junction": "kalipayan-road",
  // Route 19's guides. The route plan lists the New Bus Terminal there, and
  // calls it "New Bus Terminal (Robinsons North)" on route 20.
  "Robinsons Abucay Terminal": "new-bus-terminal",
  // Route 17's guide; routes 6, 11 and 15 print "Moderna Hardware Warehouse",
  // also 7 km from Savemore.
  "Moderna Hardware": "moderna-hardware-warehouse",
  // Route 16's guide prints one d.
  "Tacloban Budhist Temple": "tacloban-buddhist-temple",
  // Route 2's guides; routes 6 and 1 print the same corners in other words.
  "Cor Avenida Veteranos & Paterno St": "cor-paterno-st-and-avenida-veteranos",
  "Cor Justice Romualdez & Sto Niño St":
    "cor-justice-romualdez-st-and-sto-nino-st",
  // Route 5's guide: the two spellings of its terminal, and route 10's
  // McDonald's.
  "Imelda Village Terminal": "imelda-village",
  "MacDonald's Real": "mcdo-real",
};

/** A landmark's name as an ID: "Tea Cup Café" is "tea-cup-cafe". */
export const slugOf = (landmark: string) =>
  landmark
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A route's own guide spellings and their place IDs: `placeIds` in `GUIDE_ROUTES`. */
export type RoutePlaceIds = Readonly<Record<string, string>>;

/**
 * A fare guide landmark's place ID (ADR 0017): the route's own spelling, then
 * a known guide spelling, then route 7's spelling, else its slug.
 * `routePlaceIds` is the `placeIds` of the route's entry in `GUIDE_ROUTES`,
 * for a spelling that names another place on that route than on the others.
 * The landmark and the route's spellings are compared in NFC, so a guide
 * that stores "ñ" as "n" and a combining tilde finds the same place.
 */
export const guidePlaceId = (
  landmark: string,
  routePlaceIds: RoutePlaceIds = {},
) => {
  const name = landmark.normalize("NFC");
  const own = Object.entries(routePlaceIds).find(
    ([spelling]) => spelling.normalize("NFC") === name,
  )?.[1];
  return own ?? GUIDE_PLACE_IDS[name] ?? PLACE_IDS[name] ?? slugOf(name);
};
