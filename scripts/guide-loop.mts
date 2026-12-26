// Where a fare guide's outbound direction starts on the loop, shared by the
// route builder, the pin drafts and the fare check so all three give each
// landmark the same chainage (ADR 0017, ADR 0028).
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
  const placeOf = (row: Row) =>
    guidePlaceId(row.landmark.normalize("NFC"), routePlaceIds);
  const end = inbound.at(-1);
  if (!end) return undefined;
  const shared = outbound.find((row) => placeOf(row) === placeOf(end));
  if (!shared || shared.km > end.km) return undefined;
  return Number((end.km - shared.km).toFixed(3));
}
