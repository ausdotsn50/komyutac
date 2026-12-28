import type { ReactNode } from "react";

import { InfoNote } from "@/components/InfoNote";
import { MapLoader } from "@/components/MapLoader";
import { routeRepository } from "@/lib/data";
import { routeMapData } from "@/lib/route-map";
import { SHOWN_ROUTES } from "@/lib/shown-routes";

/**
 * The map screens (the home, the routes list, the route pages): one map
 * across the whole screen, kept loaded from page to page, with each page's
 * sheet and buttons over it. The pages work before and without the map.
 */
export default function MapLayout({ children }: { children: ReactNode }) {
  const routes = routeRepository.listRoutes(SHOWN_ROUTES);
  return (
    <div className="relative mx-auto h-dvh w-full max-w-screen overflow-hidden bg-concrete wide:outline wide:outline-line">
      <MapLoader
        data={routeMapData(routeRepository, routes)}
        failed={
          <InfoNote>
            The map didn’t load. Everything below still works.
          </InfoNote>
        }
      />
      {children}
    </div>
  );
}
