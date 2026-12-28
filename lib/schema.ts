// Zod schemas for every record in data/. A record is checked on its own here;
// checks across files (does this stop's place exist?) are in dataset.ts.
// Records stay valid while a route is incomplete: completeness.ts decides
// whether a route has everything it needs to show.
import * as z from "zod";

import { centavos, km } from "./types";

// Lowercase words joined by hyphens, for example "robinsons-south".
const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase words joined by hyphens");

const text = z.string().min(1);

const lptrpNo = z.int().min(1).max(20);

const distance = z.number().nonnegative().transform(km);
const length = z.number().positive().transform(km);
const money = z.int().nonnegative().transform(centavos);

// A record on OpenStreetMap, the map data behind the street map.
const osmId = z
  .string()
  .regex(/^(node|way|relation)\/\d+$/, "use node/123, way/123 or relation/123");

// The vehicle types that LTFRB sets a rate for, named as the fare guides
// name them (see "Vehicle type" in GLOSSARY.md).
export const VehicleClassSchema = z.enum([
  "traditional_puj",
  "aircon_modern_puj",
  "non_aircon_modern_puj",
]);
export type VehicleClass = z.infer<typeof VehicleClassSchema>;

// One LTFRB fare guide of a route: it proves that a fare is set for its
// vehicle type on the route (ADR 0017). All guides of a route list the same
// landmarks at the same km, so the route keeps one list of stops.
const RouteFareGuideSchema = z.strictObject({
  vehicle_class: VehicleClassSchema,
  // Missing on a blank copy of a guide, which prints neither (ADR 0031).
  plate: z
    .string()
    .regex(/^[A-Z0-9]+$/, "use the plate as printed, for example HVU429")
    .optional(),
  case_no: text.optional(),
});
export type RouteFareGuide = z.infer<typeof RouteFareGuideSchema>;

// A short stretch (ADR 0026) or a long stretch (ADR 0032): from one landmark to
// a later one, by chainage, the fare guide gives more or fewer km than the
// LPTRP's streets hold, and no pin can fix it. The guide's km and fares stay as printed, and T11 compares the
// stretch with road_km, the km of the LPTRP's streets, instead of the guide.
// to_km can be the circuit, where the loop closes at km 0.
const ShortStretchSchema = z
  .strictObject({
    from_km: distance,
    to_km: length,
    road_km: length,
  })
  .refine((stretch) => stretch.from_km < stretch.to_km, {
    message: "from_km must come before to_km",
    path: ["to_km"],
  })
  .refine(
    (stretch) =>
      Math.abs(stretch.road_km - (stretch.to_km - stretch.from_km)) > 1e-6,
    {
      message:
        "road_km must differ from the guide's km from from_km to to_km: only a short or a long stretch is named",
      path: ["road_km"],
    },
  );
export type ShortStretch = z.infer<typeof ShortStretchSchema>;

// A listing of the LPTRP's street sequence that the line only crosses (ADR
// 0027): the `nth` time that `street` is listed, counted from 1. Route 1 lists
// Montilla Street on the way out, where the line crosses it at a junction.
const CrossedStreetSchema = z.strictObject({
  street: text,
  nth: z.int().positive(),
});
export type CrossedStreet = z.infer<typeof CrossedStreetSchema>;

// A place that the LPTRP lists between its terminals (ADR 0029), such as the
// New Bus Terminal on route 4: the units go in and come out again. The line
// must pass through its point; it is never a street.
const PassedPlaceSchema = z.strictObject({
  name: text,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type PassedPlace = z.infer<typeof PassedPlaceSchema>;

// From the LPTRP (LTFRB MC 2024-035), except circuit_km and fare_guides,
// which come from the LTFRB fare guides and are missing until one is
// entered. The LPTRP's "PUJ Class 1" or "Class 2" is a vehicle size, not a
// vehicle type, so the type is never guessed: a fare guide proves it.
export const RouteSchema = z
  .strictObject({
    lptrp_no: lptrpNo,
    name: text,
    slug,
    lptrp_mode: text,
    authorized_units: z.int().positive(),
    official_length_km: length,
    // The route plan's length covers one way only (ADR 0030). It never says
    // so itself: a person decides it, route by route.
    plan_length_one_way: z.literal(true).optional(),
    // The route plan decides when the fare guide's total is over the 2 km
    // limit (ADR 0032). A person names the route.
    plan_decides: z.literal(true).optional(),
    // A road that the map has no name for joins the terminal to the first and
    // last street of the route plan (ADR 0033). A person names the route.
    terminal_road: z.literal(true).optional(),
    street_sequence: z.array(text).min(2),
    circuit_km: length.optional(),
    // One guide for each vehicle type, in the order they were entered. The
    // order says nothing about which type is more common.
    fare_guides: z.array(RouteFareGuideSchema).default([]),
    livery_colour: text.optional(),
    flags: z.array(text).default([]),
    short_stretches: z.array(ShortStretchSchema).default([]),
    // LPTRP names that are one road on the map, each list in the order of
    // its first listing (ADR 0027). The line checks take them as one street.
    same_roads: z.array(z.array(text).min(2)).default([]),
    crossed_streets: z.array(CrossedStreetSchema).default([]),
    passed_places: z.array(PassedPlaceSchema).default([]),
    // Stops of the fare guide that the LPTRP's road doesn't pass on that way
    // (ADR 0034). They are not in route-stops.json, so no trip uses them.
    left_out_stops: z
      .array(z.strictObject({ landmark: text, km: distance }))
      .default([]),
  })
  .superRefine((route, ctx) => {
    // The streets between the two terminals: a same road or a crossed
    // listing names one of them, never a terminal or a street not listed.
    const listed = route.street_sequence.slice(1, -1);
    const grouped = new Set<string>();
    route.same_roads.forEach((road, i) => {
      road.forEach((name, j) => {
        const where = ["same_roads", i, j];
        if (!listed.includes(name)) {
          ctx.addIssue({
            code: "custom",
            path: where,
            message: `"${name}" is not a street of the LPTRP's street sequence`,
          });
        } else if (grouped.has(name)) {
          ctx.addIssue({
            code: "custom",
            path: where,
            message: `"${name}" is in two same roads: a street is one road only`,
          });
        }
        grouped.add(name);
      });
    });
    route.crossed_streets.forEach(({ street, nth }, i) => {
      const count = listed.filter((name) => name === street).length;
      if (count < nth) {
        ctx.addIssue({
          code: "custom",
          path: ["crossed_streets", i, "nth"],
          message: `the LPTRP lists "${street}" ${count === 1 ? "once" : `${count} times`} between its terminals, so it has no listing ${nth}`,
        });
      }
    });

    route.passed_places.forEach(({ name }, i) => {
      if (!listed.includes(name)) {
        ctx.addIssue({
          code: "custom",
          path: ["passed_places", i, "name"],
          message: `"${name}" is not listed between the LPTRP's terminals`,
        });
      }
    });

    const types = route.fare_guides.map((guide) => guide.vehicle_class);
    types.forEach((type, i) => {
      if (types.indexOf(type) !== i) {
        ctx.addIssue({
          code: "custom",
          path: ["fare_guides", i, "vehicle_class"],
          message: `has a second ${type} guide: keep one guide for each vehicle type`,
        });
      }
    });

    // Each LPTRP route is a closed loop, so its street sequence starts and
    // ends at the same place. Where the LPTRP itself doesn't (route 1 starts
    // at "Kassel City Mindanao Drive" and ends at "Mindanao Drive"), it's
    // kept as written, never closed silently, and a flag must quote both
    // ends. Quoted, because one end can sit inside the other's name.
    const first = route.street_sequence[0]!;
    const last = route.street_sequence.at(-1)!;
    if (first === last) return;
    const explained = route.flags.some(
      (flag) => flag.includes(`"${first}"`) && flag.includes(`"${last}"`),
    );
    if (!explained) {
      ctx.addIssue({
        code: "custom",
        path: ["street_sequence"],
        message:
          "must start and end at the same place (each LPTRP route is a closed loop), or a flag must quote both ends",
      });
    }
  });
export type Route = z.infer<typeof RouteSchema>;

export const PlaceSchema = z.strictObject({
  id: slug,
  name: text,
  names_seen: z.array(text).default([]),
  // One object, so a source can't exist without coordinates or the reverse.
  coords: z
    .strictObject({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      // "draft": placed by a script and not yet accepted by eye (ADR 0018).
      // A route with a draft pin stays out of production (completeness.ts).
      source: z.enum(["manual", "survey", "draft"]),
    })
    .optional(),
  // Its record on the map, a link only: the pin stays the reference.
  osm_id: osmId.optional(),
});
export type Place = z.infer<typeof PlaceSchema>;

// A landmark on a route's fare-landmark matrix or LTFRB fare guide (ADR
// 0017). chainage_km is km along the whole loop from km 0; printed_direction
// and printed_km are exactly as printed, kept only to check data entry
// against the plate. A guide prints a terminal at a part km (8.8).
export const RouteStopSchema = z.strictObject({
  lptrp_no: lptrpNo,
  place_id: slug,
  chainage_km: distance,
  printed_direction: z.enum(["inbound", "outbound"]),
  printed_km: z.number().nonnegative(),
  // Missing when the guide prints no plate (ADR 0031).
  matrix_plate: z
    .string()
    .regex(
      /^[A-Z0-9]+$/,
      "use the plate as printed, for example 084402 or HVP458",
    )
    .optional(),
});
export type RouteStop = z.infer<typeof RouteStopSchema>;

const RatesSchema = z.strictObject({
  base: money,
  per_km: money,
});

const FareRowSchema = z.strictObject({
  km: z.int().positive(),
  regular: money,
  discounted: money,
});

// One LTFRB fare guide for a vehicle class. A period runs until the next one
// for the same class starts, so there is no end date. Amounts are centavos.
export const FarePeriodSchema = z.strictObject({
  id: slug,
  vehicle_class: VehicleClassSchema,
  effective_from: z.iso.date(),
  source: text,
  table_origin: z.enum(["transcribed", "computed"]),
  // True until a person finds the same guide on the LTFRB website. A fare at
  // a provisional rate shows a Provisional tag.
  provisional: z.boolean(),
  base_km: z.int().positive(),
  rounding_step: z.int().positive().transform(centavos),
  regular: RatesSchema,
  discounted: RatesSchema,
  table: z
    .array(FareRowSchema)
    .length(50)
    .superRefine((rows, ctx) => {
      rows.forEach((row, i) => {
        if (row.km !== i + 1) {
          ctx.addIssue({
            code: "custom",
            message: `expected km ${i + 1}, got ${row.km}`,
            path: [i, "km"],
          });
        }
        if (row.discounted > row.regular) {
          ctx.addIssue({
            code: "custom",
            message: "discounted fare is higher than the regular fare",
            path: [i, "discounted"],
          });
        }
      });
    }),
});
export type FarePeriod = z.infer<typeof FarePeriodSchema>;

// GeoJSON positions are [longitude, latitude]. The ranges catch a swapped pair
// in Tacloban, where the latitude is about 11 and the longitude about 125.
const PositionSchema = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);

// A stretch of a route line on one street, km along the line. lptrp_name is
// the street as the LPTRP lists it, or null for a link it doesn't list;
// osm_name is OpenStreetMap's name, empty where the road has none.
const LineStreetSchema = z.strictObject({
  lptrp_name: text.nullable(),
  osm_name: z.string(),
  from_km: distance,
  to_km: distance,
});
export type LineStreet = z.infer<typeof LineStreetSchema>;

// One file per route: data/lines/<lptrp_no>.geojson.
export const RouteLineSchema = z.strictObject({
  type: z.literal("Feature"),
  properties: z.strictObject({
    lptrp_no: lptrpNo,
    path_source: z.enum(["router_guess", "ridden"]),
    path_confidence: z.enum(["router_guess", "checked_by_eye", "ridden"]),
    streets: z.array(LineStreetSchema).min(1),
  }),
  geometry: z.strictObject({
    type: z.literal("LineString"),
    coordinates: z.array(PositionSchema).min(2),
  }),
});
export type RouteLine = z.infer<typeof RouteLineSchema>;

// One photo of a route's vehicle, written by scripts/build-photos.mts from
// the original photos: the cleaned copy in public/, its size and which side
// of the vehicle it shows.
export const RoutePhotoSchema = z.strictObject({
  lptrp_no: lptrpNo,
  view: z.enum(["front", "side"]),
  /** 1 for the first photo of a view, 2 for the next. */
  n: z.int().min(1),
  /** Where the app loads it, under public/: "/photos/routes/r07-marasbaras-side.jpg". */
  src: z.string().regex(/^\/photos\/routes\/[a-z0-9-]+\.jpg$/),
  width: z.int().positive(),
  height: z.int().positive(),
});
export type RoutePhoto = z.infer<typeof RoutePhotoSchema>;

// Where a place is, as far as the map can tell: a transit app's second line,
// such as "Real Street, Barangay 66-A, Tacloban City". A part it can't tell is
// missing, never guessed.
const addressParts = {
  street: text.optional(),
  barangay: text.optional(),
  city: text.optional(),
};

// A named place on the map, from OpenStreetMap through our street map,
// written by scripts/osm-places.mts. Not a fare landmark: it has no matrix km
// of its own, so its ride comes from its point on the route.
export const OsmPlaceSchema = z.strictObject({
  /** Its record on the map, which also names it across rebuilds. */
  osm_id: osmId,
  name: text,
  /** What it is, as the map says: "pharmacy", "fast_food". */
  kind: text,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  /** The routes that pass within 400 m; none means no route serves it. */
  lptrp_nos: z.array(lptrpNo),
  ...addressParts,
});
export type OsmPlace = z.infer<typeof OsmPlaceSchema>;

export const OsmPlacesSchema = z.strictObject({
  attribution: text,
  licence: text,
  /** The date of the OpenStreetMap data in the street map. */
  osm_date: z.iso.date(),
  /**
   * OpenStreetMap's names for our own landmarks, confirmed by eye. `name` is
   * the one a linked landmark shows under, so a place reads the same on the map
   * and in the app; all of them are search names, not rows.
   */
  landmark_names: z.array(
    z.strictObject({
      place_id: slug,
      name: text.optional(),
      osm_names: z.array(text).min(1),
    }),
  ),
  /** Our own landmarks' addresses, from where their pins fall. */
  landmark_addresses: z
    .array(z.strictObject({ place_id: slug, ...addressParts }))
    .default([]),
  places: z.array(OsmPlaceSchema),
});
export type OsmPlaces = z.infer<typeof OsmPlacesSchema>;
