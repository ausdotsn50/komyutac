import type { Metadata } from "next";

import { BackButton } from "@/components/BackButton";
import { Icon } from "@/components/Icon";
import { PickOnMap } from "@/components/PickOnMap";
import { routeRepository } from "@/lib/data";
import { searchLandmarks } from "@/lib/search";
import { SHOWN_ROUTES } from "@/lib/shown-routes";

export const metadata: Metadata = { title: "Pick on map – KomyuTac" };

/** Pick on map (UC01): a still pin over the map, and the landmark under it. */
export default function PickOnMapPage() {
  const routes = routeRepository.listRoutes(SHOWN_ROUTES);
  return (
    <PickOnMap
      landmarks={searchLandmarks(routeRepository, routes)}
      pin={<Icon name="location" size={44} tone="ink" />}
      back={
        <BackButton href="/search" label="Back to search" variant="plain" />
      }
    />
  );
}
