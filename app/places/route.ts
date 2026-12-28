// Every named place, for the search: fetched when the commuter starts typing,
// so the first load stays small. Rows, not objects, to keep it small. Picking
// one opens /trip/<id>/..., which works out its ride.
import { routeRepository } from "@/lib/data";
import { searchPlaceRows } from "@/lib/search";
import { SHOWN_ROUTES } from "@/lib/shown-routes";

export function GET() {
  const routes = routeRepository.listRoutes(SHOWN_ROUTES);
  return Response.json(searchPlaceRows(routeRepository, routes));
}
