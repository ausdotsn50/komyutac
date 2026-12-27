// Names the pieces of a router's path by their streets, for
// scripts/trace-route.mts. The router (OSRM) leaves two names out, and the
// roads of our own street map fill them in:
//   - it joins the first metres of a street to the step before it, under the
//     name of the street before (route 13's Our Lady of Lourdes Avenue);
//   - it sends no rotonda step where the path only touches the ring at one
//     point (route 1's Naga-Naga Rotonda on the way in).
// Everywhere else the router's name stays.
import { pointOnRoad } from "./road-point.mts";
import type { Position, Road } from "./route-road.mts";
import { lptrpNameOf, type StreetNames } from "./route-streets.mts";

export type RouterStep = {
  name: string;
  ref?: string;
  /** On the step that takes a rotonda: the rotonda's name, when it has one. */
  rotary_name?: string;
  distance: number;
  maneuver: { type: string };
  intersections: { location: Position }[];
  geometry: { coordinates: Position[] };
};

/**
 * A run of the path on one street: the map's name, empty when the road has
 * none, and the route plan's name, or null. A rotonda that the path only
 * touches is a piece of one point.
 */
export type Piece = {
  osm: string;
  lptrp: string | null;
  coordinates: Position[];
};

/** A road this near to the path is the road it runs on. */
const ON_ROAD_KM = 0.003;
/** A road farther than this from the path is not the road it runs on. */
const OFF_ROAD_KM = 0.005;

const LEAVES_ROTONDA = new Set(["exit rotary", "exit roundabout"]);
const TAKES_ROTONDA = new Set(["rotary", "roundabout"]);

const nameOf = (step: RouterStep | undefined) => step?.name || step?.ref || "";

/** The km from a point to the nearest road of each name, within about 30 m. */
function roadsNear(roads: readonly Road[], [lng, lat]: Position) {
  const reach = 0.0003;
  const nearest = new Map<string, number>();
  for (const { name, line } of roads) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      if (
        Math.max(a[0], b[0]) < lng - reach ||
        Math.min(a[0], b[0]) > lng + reach ||
        Math.max(a[1], b[1]) < lat - reach ||
        Math.min(a[1], b[1]) > lat + reach
      )
        continue;
      const { offKm } = pointOnRoad([a, b], [lng, lat]);
      if (offKm < (nearest.get(name) ?? Infinity)) nearest.set(name, offKm);
    }
  }
  return nearest;
}

/** A step cut at its intersections, where a road can change its name. */
function partsOf({ geometry, intersections }: RouterStep): Position[][] {
  const { coordinates } = geometry;
  const cuts = intersections
    .map(({ location }) =>
      coordinates.findIndex(
        ([lng, lat]) => lng === location[0] && lat === location[1],
      ),
    )
    .filter((i) => i > 0 && i < coordinates.length - 1);
  const ends = [...new Set([...cuts, coordinates.length - 1])].sort(
    (a, b) => a - b,
  );
  return ends.map((end, i) => coordinates.slice(ends[i - 1] ?? 0, end + 1));
}

/** Whether the map puts all of a part on the road `name`, and off `own`. */
function runsOn(
  roads: readonly Road[],
  part: readonly Position[],
  name: string,
  own: string,
): boolean {
  return part.slice(1).every((point, i) => {
    const before = part[i]!;
    const near = roadsNear(roads, [
      (before[0] + point[0]) / 2,
      (before[1] + point[1]) / 2,
    ]);
    const offKm = near.get(name) ?? Infinity;
    return (
      offKm <= ON_ROAD_KM &&
      offKm === Math.min(...near.values()) &&
      (near.get(own) ?? Infinity) > OFF_ROAD_KM
    );
  });
}

/**
 * The pieces of the path, one for each run on the same road, joined end to
 * end. `legs` are the router's, in order. On a rotonda the router names a
 * step by the exit road. Where `streetNames` lists the rotonda's own name
 * (route 1's Naga-Naga Rotonda), the piece takes it; elsewhere it stays the
 * exit road's.
 */
export function namePieces(
  legs: readonly { steps: readonly RouterStep[] }[],
  streetNames: StreetNames,
  roads: readonly Road[],
): Piece[] {
  const pieces: Piece[] = [];
  const add = (osm: string, coordinates: readonly Position[]) => {
    const last = pieces.at(-1);
    if (last && last.osm === osm) {
      last.coordinates.push(...coordinates.slice(1));
    } else {
      pieces.push({
        osm,
        lptrp: lptrpNameOf(streetNames, osm),
        coordinates: [...coordinates],
      });
    }
  };

  const steps = legs.flatMap((leg) =>
    leg.steps
      .map((step, i) => ({
        step,
        // The router names a rotonda only on the step that takes it.
        touchesRotonda:
          LEAVES_ROTONDA.has(step.maneuver.type) &&
          !leg.steps
            .slice(0, i)
            .some((before) => TAKES_ROTONDA.has(before.maneuver.type)),
      }))
      .filter(
        ({ step }) =>
          step.distance > 0 && step.geometry.coordinates.length >= 2,
      ),
  );
  steps.forEach(({ step, touchesRotonda }, i) => {
    const own = nameOf(step);
    const neighbours = [
      nameOf(steps[i + 1]?.step),
      nameOf(steps[i - 1]?.step),
    ].filter((name) => name !== "" && name !== own);

    if (touchesRotonda) {
      const turn = step.geometry.coordinates[0]!;
      const ring = [...roadsNear(roads, turn)].filter(
        ([name, offKm]) =>
          offKm <= ON_ROAD_KM &&
          name !== own &&
          !neighbours.includes(name) &&
          lptrpNameOf(streetNames, name) !== null,
      );
      if (ring.length === 1) add(ring[0]![0], [turn]);
    }

    if (step.rotary_name) {
      const listed = lptrpNameOf(streetNames, step.rotary_name) !== null;
      add(listed ? step.rotary_name : own, step.geometry.coordinates);
      return;
    }
    for (const part of partsOf(step)) {
      const other = neighbours.find((name) => runsOn(roads, part, name, own));
      add(other ?? own, part);
    }
  });
  return pieces;
}
