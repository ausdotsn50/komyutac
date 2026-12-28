// Route 6 (Tacloban City – Kawayan): its line starts at New Kawayan, 1.4 km
// before the fare guide's km 0 at New Kawayan Junction (ADR 0035).
import { expect, it } from "vitest";

import { routeRepository } from "./data";
import { shortestForwardPass } from "./distance";
import { distanceKm } from "./geo";
import { lineStretch, stopsAlongLine } from "./route-line";

it("ends a trip back to km 0 at the junction, not after New Kawayan", () => {
  const route = routeRepository
    .listRoutes({ includeIncomplete: true })
    .find((candidate) => candidate.lptrp_no === 6)!;
  const stops = routeRepository.routeStops(route);
  const line = routeRepository.routeLine(route)!;
  const onLine = stopsAlongLine(line, stops, routeRepository.places());
  const junction = onLine.find(({ stop }) => stop.chainage_km === 0)!;
  const pass = shortestForwardPass(
    stops,
    route.circuit_km!,
    "savemore",
    "north-kawayan-junction",
  )!;

  const points = lineStretch(line, onLine, [], pass, route.circuit_km!);
  const kmOf = (list: typeof points) =>
    list
      .slice(1)
      .reduce(
        (sum, [lng, lat], i) =>
          sum +
          distanceKm({ lng: list[i]![0], lat: list[i]![1] }, { lng, lat }),
        0,
      );
  const [lng, lat] = points.at(-1)!;
  expect(distanceKm({ lng, lat }, junction.place.coords)).toBeLessThan(0.05);
  // 12.5 km on the road. By New Kawayan and back, it is 15.3 km.
  expect(kmOf(points)).toBeGreaterThan(12);
  expect(kmOf(points)).toBeLessThan(13);
});
