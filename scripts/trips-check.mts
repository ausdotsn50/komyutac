// Opens the five trips of each route in a browser at a phone size and
// compares what the trip page shows with the expected km and both fares
// (docs/route-data-sop.md, step 6). It prints one line for each trip, saves
// a screenshot of each page for the final check, and exits with 1 on any
// difference.
//
//   pnpm data:trips-check [<n>] [--url <address of a running preview>]
//
// Without --url it builds the app with the routes in preview
// (NEXT_PUBLIC_SHOW_INCOMPLETE=1) into its own folder, .next-trips-check,
// and starts it on a free port. At the end it stops it and removes the
// folder, so the build in .next stays as it was. Before it builds, it stops
// when the disk has too little free space. The expected values come from
// scripts/five-trips.mts, as in pnpm data:fares-check. Screenshots go to
// exclude/drafts/route-<n>-trips/.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statfsSync,
  writeFileSync,
} from "node:fs";
import { register } from "node:module";
import { createServer } from "node:net";
import path from "node:path";
import { parseArgs } from "node:util";

import { chromium, type Browser } from "playwright";

register("./lib-imports.mts", import.meta.url);

const { routeRepository } = await import("../lib/data");
const { manilaDate } = await import("../lib/dates");
const { formatKm } = await import("../lib/distance");
const { formatPeso } = await import("../lib/money");
const { VEHICLE_WORDS } = await import("../lib/route-words");
const { routeFiveTrips } = await import("./five-trips.mts");
const { checkTripPage, tripsSummary } = await import("./trip-page.mts");
const { diskSpaceCheck } = await import("./disk-space.mts");

const USAGE =
  "Usage: pnpm data:trips-check [<n>] [--url <address of a running preview>]";

const { values, positionals } = parseArgs({
  options: { url: { type: "string" } },
  allowPositionals: true,
});
const only = positionals[0] === undefined ? undefined : Number(positionals[0]);
if (positionals.length > 1 || (only !== undefined && !Number.isInteger(only))) {
  console.error(USAGE);
  process.exit(1);
}

/** The folder the preview is built into, in .gitignore. */
const PREVIEW_DIR = ".next-trips-check";
/**
 * The free disk space the preview build needs. The preview of route 7 took
 * 161 MiB at most in its folder, and .next with its dev state and cache
 * takes about 294 MB. The route 1 build (#69) failed half written with
 * 151 MiB left. 1 GiB leaves room for the build, its cache and what the
 * system writes while it builds.
 */
const PREVIEW_BUILD_BYTES = 1024 ** 3;

if (!values.url) {
  const disk = statfsSync(".");
  const space = diskSpaceCheck({
    freeBytes: disk.bavail * disk.bsize,
    neededBytes: PREVIEW_BUILD_BYTES,
  });
  if (!space.ok) {
    console.error(space.message);
    process.exit(1);
  }
}

const DRAFTS = "exclude/drafts";
/** A phone, as the app is built for. */
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
/** How long a page may take to show its fares, or the map to draw. */
const WAIT_MS = 20_000;

const routes = routeRepository
  .listRoutes({ includeIncomplete: true })
  .filter((route) => only === undefined || route.lptrp_no === only)
  .map((route) => ({ route, stops: routeRepository.routeStops(route) }))
  .filter(({ stops }) => stops.length > 0);
if (routes.length === 0) {
  console.error(
    only === undefined
      ? "No route has stops with km yet."
      : `Route ${only} has no stops with km, so it has no five trips yet.`,
  );
  process.exit(1);
}

/** A port that nothing listens on, so a running server (often on 3000) is left alone. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() =>
        typeof address === "object" && address
          ? resolve(address.port)
          : reject(new Error("No free port")),
      );
    });
  });
}

const NEXT = path.resolve("node_modules/next/dist/bin/next");
const PREVIEW_ENV = {
  ...process.env,
  NEXT_PUBLIC_SHOW_INCOMPLETE: "1",
  TRIPS_CHECK_DIST_DIR: PREVIEW_DIR,
};

/**
 * Files that `next build` points at its build folder. They are put back as
 * they were, so the check leaves no change behind.
 */
const NEXT_REWRITES = ["tsconfig.json", "next-env.d.ts"];
let savedFiles: { file: string; text: string | undefined }[] | undefined;

function putBackFiles() {
  for (const { file, text } of savedFiles ?? []) {
    if (text === undefined) rmSync(file, { force: true });
    else if (!existsSync(file) || readFileSync(file, "utf8") !== text) {
      writeFileSync(file, text);
    }
  }
}

/** Removes the preview build and puts back what the build changed. */
function removePreview() {
  if (!savedFiles) return;
  putBackFiles();
  rmSync(PREVIEW_DIR, { recursive: true, force: true });
}

/**
 * Builds the app with the routes in preview and starts it. A production
 * build runs beside a `next dev` that is already running here, which a
 * second `next dev` would not.
 */
async function startPreview(): Promise<{ url: string; server: ChildProcess }> {
  console.log(`Building the app with the routes in preview, in ${PREVIEW_DIR}`);
  savedFiles = NEXT_REWRITES.map((file) => ({
    file,
    text: existsSync(file) ? readFileSync(file, "utf8") : undefined,
  }));
  const build = spawnSync(process.execPath, [NEXT, "build"], {
    env: PREVIEW_ENV,
    encoding: "utf8",
  });
  putBackFiles();
  if (build.status !== 0) {
    console.error(build.stdout, build.stderr);
    console.error("The build failed, so no trip was checked.");
    removePreview();
    process.exit(1);
  }
  const port = await freePort();
  const url = `http://localhost:${port}`;
  // Its own process group, so stopping it also stops what it starts.
  const server = spawn(process.execPath, [NEXT, "start", "-p", String(port)], {
    env: PREVIEW_ENV,
    stdio: "ignore",
    detached: true,
  });
  const until = Date.now() + 60_000;
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return { url, server };
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  await stopServer(server);
  removePreview();
  console.error(`The preview did not start on ${url}.`);
  process.exit(1);
}

/** Stops the server and waits until it has stopped, so it writes nothing more. */
async function stopServer(server: ChildProcess | undefined) {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null)
    return;
  const stopped = new Promise((resolve) => server.once("exit", resolve));
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    return; // Already stopped.
  }
  await Promise.race([
    stopped,
    new Promise((resolve) => setTimeout(resolve, 10_000)),
  ]);
}

/** The map has drawn its first view: its curtain is lifting or gone. */
const mapDrawn = () =>
  ![...document.querySelectorAll("p")].some(
    (p) => p.textContent === "Loading the map" && !p.closest("[aria-hidden]"),
  );

let server: ChildProcess | undefined;
let browser: Browser | undefined;
process.once("SIGINT", () => {
  void stopServer(server).then(() => {
    removePreview();
    process.exit(130);
  });
});

let pagesChecked = 0;
let pagesSame = 0;
let fiveTripProblems = 0;
try {
  let url = values.url?.replace(/\/$/, "");
  if (!url) ({ url, server } = await startPreview());
  console.log(`Checking the trip pages on ${url}\n`);

  browser = await chromium.launch();
  const context = await browser.newContext(PHONE);
  const tripDate = manilaDate(new Date());

  for (const { route, stops } of routes) {
    console.log(`${String(route.lptrp_no).padStart(2)} ${route.name}`);
    const folder = path.join(DRAFTS, `route-${route.lptrp_no}-trips`);
    mkdirSync(folder, { recursive: true });
    for (const file of readdirSync(folder)) {
      if (file.endsWith(".png")) rmSync(path.join(folder, file));
    }

    const { vehicles } = routeFiveTrips({
      route,
      stops,
      places: routeRepository.places(),
      line: routeRepository.routeLine(route),
      periods: routeRepository.farePeriods(),
      tripDate,
    });
    for (const trips of vehicles) {
      const words = VEHICLE_WORDS[trips.vehicleClass];
      if (!trips.hasRate) {
        console.log(`     ${words}: no rate in data/fares.json, so no fare`);
        continue;
      }
      console.log(`     ${words}, on ${tripDate}`);
      for (const problem of trips.problems) {
        fiveTripProblems += 1;
        console.log(`       differs  ${problem}`);
      }
      const names = trips.rides.map((ride) => `${ride.from} to ${ride.to}`);
      const width = Math.max(...names.map((name) => name.length));
      for (const [i, ride] of trips.rides.entries()) {
        pagesChecked += 1;
        const problems: string[] = [];
        const page = await context.newPage();
        page.on("pageerror", (error) =>
          problems.push(`the page has an error: ${error.message}`),
        );
        try {
          const response = await page.goto(url + ride.path);
          const status = response?.status();
          if (status !== 200) {
            problems.push(`the page answers ${status ?? "nothing"}, not 200`);
          } else {
            await page
              .getByRole("tab", { name: "Fare" })
              .waitFor({ timeout: WAIT_MS });
            const drawn = await page
              .waitForFunction(mapDrawn, undefined, { timeout: WAIT_MS })
              .then(() => true)
              .catch(() => false);
            if (!drawn) problems.push("the map did not draw");
            // The curtain fades for 300 ms.
            await page.waitForTimeout(400);
            const fareTab = await page.locator("body").innerText();
            await page.screenshot({
              path: path.join(
                folder,
                `${i + 1}-${ride.kind.replaceAll(" ", "-")}-${ride.path.split("/").at(-1)}.png`,
              ),
            });
            await page.getByRole("tab", { name: "Info" }).click();
            const infoTab = await page.locator("body").innerText();
            problems.push(...checkTripPage(ride, { fareTab, infoTab }));
          }
        } catch (error) {
          problems.push(
            `the page did not load: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`,
          );
        }
        await page.close();

        if (problems.length === 0) pagesSame += 1;
        console.log(
          `       ${problems.length === 0 ? "same   " : "differs"}  ${ride.kind.padEnd(21)}  ${names[i]!.padEnd(width)}  ${`${formatKm(ride.km)} km`.padStart(6)}  ${formatPeso(ride.regular)} and ${formatPeso(ride.discounted)}  ${ride.path}`,
        );
        for (const problem of problems)
          console.log(`                ${problem}`);
      }
    }
    console.log(`     screenshots in ${folder}/`);
  }
} finally {
  await browser?.close();
  await stopServer(server);
  removePreview();
}

const summary = tripsSummary({ pagesChecked, pagesSame, fiveTripProblems });
console.log(`\n${summary.lines.join("\n")}`);
if (summary.failed) process.exitCode = 1;
