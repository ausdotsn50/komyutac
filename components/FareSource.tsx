import { formatDate } from "@/lib/dates";
import type { FarePeriod } from "@/lib/schema";

import { fareClassWords } from "./ProvenanceLine";
import { Tag } from "./Tag";

/**
 * The PDF of each LTFRB rate, as the LTFRB shares it, by vehicle type: the
 * national list of fares for the type, not a route's fare guide. The
 * traditional PUJ file effective 2026-09-28 holds both of its periods: the
 * new rate, and the old one in its "OLD FARE RATE" columns. The aircon
 * modern file is the same as the one on the LTFRB fare rates page (#66). A
 * vehicle type without a file here is named without a link.
 */
export const RATE_URLS: Partial<Record<FarePeriod["vehicle_class"], string>> = {
  traditional_puj:
    "https://drive.google.com/file/d/15IcGdAKFdlSAqaCy8SHh759e6OP8mIZF/view",
  aircon_modern_puj:
    "https://drive.google.com/file/d/1xBNN-_KPeCwPeeYd4cAx1UtB2wMbA9NO/view",
};

/**
 * Where a trip's fare comes from, in the small print at the foot of its
 * details (RouteSheet's footnote), just above the map credit: one line per
 * LTFRB rate, linking to its PDF, with a Provisional tag while nobody has
 * found the rate on the LTFRB website. It names the vehicle type, so the
 * photo card doesn't repeat it. The km come from the route's fare guide,
 * named on the Info tab. Not on the trip options: the routes of one trip
 * can be different vehicles, with different rates. The short month keeps
 * it on one line on a phone. 20px under what comes before it.
 */
export function FareSource({ periods }: { periods: readonly FarePeriod[] }) {
  if (periods.length === 0) return null;
  return (
    <div className="mt-5 flex flex-col text-[11px] leading-[1.4] text-muted">
      {periods.map((period) => {
        const name = `LTFRB ${fareClassWords(period)} rate`;
        const url = RATE_URLS[period.vehicle_class];
        return (
          <p key={period.id}>
            Fares:{" "}
            {url ? (
              // As the route plan's link: a new tab keeps the trip open
              // behind the PDF; screen readers hear that before they tap.
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {name} (PDF)
                <span className="sr-only">, opens in a new tab</span>
              </a>
            ) : (
              name
            )}
            , effective {formatDate(period.effective_from, { short: true })}
            {period.provisional && (
              <>
                {" "}
                <Tag size="sm">Provisional</Tag>
              </>
            )}
          </p>
        );
      })}
    </div>
  );
}
