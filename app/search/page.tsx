import type { Metadata } from "next";

import { BackButton } from "@/components/BackButton";
import { FromToMarker } from "@/components/FromToMarker";
import { Icon } from "@/components/Icon";
import { TripSearch } from "@/components/TripSearch";
import { routeRepository } from "@/lib/data";
import { searchLandmarks } from "@/lib/search";
import { SHOWN_ROUTES } from "@/lib/shown-routes";

export const metadata: Metadata = { title: "Search – KomyuTac" };

/**
 * Trip search (UC01): pick where you board, then where you're going. Opened
 * from the search bar on the map; Back returns to the map.
 */
export default function SearchPage() {
  const routes = routeRepository.listRoutes(SHOWN_ROUTES);

  return (
    <div className="mx-auto flex h-dvh w-full max-w-screen flex-col bg-surface wide:outline wide:outline-line">
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">Trip search</h1>
        <TripSearch
          landmarks={searchLandmarks(routeRepository, routes)}
          marker={<FromToMarker length={35} />}
          locateIcon={<Icon name="locate-outline" tone="action" />}
          mapIcon={<Icon name="map-outline" tone="action" />}
          pinIcon={<Icon name="location-outline" tone="muted" />}
          clearIcon={<Icon name="close-circle" tone="muted" />}
          recentIcon={<Icon name="time-outline" tone="muted" />}
          savedIcon={<Icon name="bookmark-outline" tone="action" />}
          removeIcon={<Icon name="close" size={18} tone="muted" />}
          addIcon={<Icon name="add" tone="action" />}
          homeIcon={<Icon name="home-outline" tone="action" />}
          workIcon={<Icon name="briefcase-outline" tone="action" />}
          searchIcon={<Icon name="search-outline" tone="muted" />}
          backIcon={<Icon name="chevron-back" size={20} />}
          back={<BackButton href="/" label="Back to the map" variant="plain" />}
        />
      </main>
    </div>
  );
}
