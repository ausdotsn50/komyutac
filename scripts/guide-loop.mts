// Where a fare guide's outbound direction starts on the loop, shared by the
// route builder, the pin drafts and the fare check so all three give each
// landmark the same chainage (ADR 0017, ADR 0028). The guide as one loop of
// stops, shared by the route builder and the preflight.
import { guidePlaceId, type RoutePlaceIds } from "./guide-places.mts";

type Row = { km: number; landmark: string };

/**
 * The km of the loop where `outbound` starts, counted from the start of
 * `inbound`. Usually outbound starts where inbound ends, at inbound's last
 * km. Route 3's outbound starts 1 km before Savemore, where its inbound ends:
 * it then starts 1 km earlier, so both directions put Savemore at the same
 * km. Undefined when outbound never passes the place where inbound ends, or
 * passes it further from its start than inbound is long. `routePlaceIds` are
 * the route's own spellings (`placeIds` in `GUIDE_ROUTES`).
 */
export function outboundStartKm(
  inbound: readonly Row[],
  outbound: readonly Row[],
  routePlaceIds?: RoutePlaceIds,
): number | undefined {
  const placeOf = (row: Row) => guidePlaceId(row.landmark, routePlaceIds);
  const end = inbound.at(-1);
  if (!end) return undefined;
  const shared = outbound.find((row) => placeOf(row) === placeOf(end));
  if (!shared || shared.km > end.km) return undefined;
  return Number((end.km - shared.km).toFixed(3));
}

/** A fare guide as the loop needs it: its plate and its two directions. */
export type LoopGuide = {
  plate?: string | null;
  directions: readonly { rows: readonly Row[] }[];
};

/** A landmark of the guide as a stop of the route, km along the loop. */
export type GuideStop = {
  lptrp_no: number;
  place_id: string;
  chainage_km: number;
  printed_direction: "inbound" | "outbound";
  printed_km: number;
  /** Missing when the guide prints no plate (ADR 0031). */
  matrix_plate?: string;
};

/**
 * A guide's two directions as one loop from km 0, the start of `inbound`
 * (the index of the direction that leaves the terminal), as the route
 * builder writes its stops. Undefined when the guide has no such direction,
 * or when outbound doesn't pass where inbound ends. `routePlaceIds` are the
 * route's own spellings (`placeIds` in `GUIDE_ROUTES`). `leftOut` is the km
 * along the loop of the stops that the route plan's road doesn't pass (ADR
 * 0034): the loop keeps its km, and those stops are not in it.
 */
export function guideLoop(
  guide: LoopGuide,
  inbound: number,
  lptrpNo: number,
  routePlaceIds?: RoutePlaceIds,
  leftOut: readonly number[] = [],
): { circuitKm: number; stops: GuideStop[] } | undefined {
  const inRows = guide.directions[inbound]?.rows ?? [];
  const outRows = guide.directions[1 - inbound]?.rows ?? [];
  if (inRows.length === 0 || outRows.length === 0) return undefined;
  // Inbound starts at the LPTRP terminal end, which is km 0 of the loop.
  // Outbound starts where inbound ends, or before it where the two overlap
  // downtown (ADR 0028).
  const outStart = outboundStartKm(inRows, outRows, routePlaceIds);
  if (outStart === undefined) return undefined;
  const circuitKm = Number((outStart + outRows.at(-1)!.km).toFixed(3));
  const stops: GuideStop[] = [];
  for (const [direction, rows] of [
    ["inbound", inRows],
    ["outbound", outRows],
  ] as const) {
    const start = direction === "inbound" ? 0 : outStart;
    // A direction's last row is a row of the other direction: a terminal is
    // printed twice, and the stop keeps the other direction's row. Where the
    // two overlap downtown, that row is not km 0 (route 3's Savemore).
    for (const row of rows.slice(0, -1)) {
      stops.push({
        lptrp_no: lptrpNo,
        place_id: guidePlaceId(row.landmark, routePlaceIds),
        chainage_km: Number(((start + row.km) % circuitKm).toFixed(3)),
        printed_direction: direction,
        printed_km: row.km,
        matrix_plate: guide.plate ?? undefined,
      });
    }
  }
  stops.sort((a, b) => a.chainage_km - b.chainage_km);
  return {
    circuitKm,
    stops: stops.filter((stop) => !leftOut.includes(stop.chainage_km)),
  };
}
