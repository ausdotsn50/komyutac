// Which unfinished routes this build shows, from NEXT_PUBLIC_SHOW_INCOMPLETE.
// The live site leaves it unset.
import type { ListRoutesOptions } from "./repository";

/**
 * "1" (pnpm dev:preview) shows every route, so screens can be built before
 * every part of a route is in. "uat" shows the complete routes and those that
 * wait only for their final check, for the commuters who test them. Anything
 * else shows complete routes only.
 */
export function incompleteShown(
  setting: string | undefined,
): ListRoutesOptions["includeIncomplete"] {
  if (setting === "1") return true;
  return setting === "uat" ? "awaiting final check" : false;
}

/** What this build shows, for every listRoutes call behind a trip. */
export const SHOWN_ROUTES: ListRoutesOptions = {
  includeIncomplete: incompleteShown(process.env.NEXT_PUBLIC_SHOW_INCOMPLETE),
};

/** Whether this build is the test version that commuters check. */
export const IS_TEST_VERSION =
  SHOWN_ROUTES.includeIncomplete === "awaiting final check";
