// Runs the command as a person does, on a copy of data/ and guides with the
// printed rows, so it also passes where the real guides aren't there.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { routeRepository } from "../lib/data";
import { GUIDES } from "./fare-guides.fixture";
import { SCRIPT_TEST_TIMEOUT } from "./script-tests";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "fare-check-"));
  cpSync("data", path.join(folder, "data"), { recursive: true });
  mkdirSync(path.join(folder, "sources", "fare-matrices"), { recursive: true });
  writeFileSync(
    path.join(folder, "sources", "fare-matrices", "guides.json"),
    JSON.stringify({ guides: GUIDES }),
  );
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

// Every route with landmarks, as the fare check counts them: a new route
// changes the count, and no test needs an edit.
const withStops = routeRepository
  .listRoutes({ includeIncomplete: true })
  .filter((route) => routeRepository.routeStops(route).length > 0).length;

/** Runs in the copy: lib/data.ts reads the data/ of the working folder. */
const run = (...args: string[]) =>
  spawnSync(
    process.execPath,
    [
      "--experimental-transform-types",
      "--disable-warning=ExperimentalWarning",
      path.resolve("scripts/fare-check.mts"),
      ...args,
    ],
    { cwd: folder, encoding: "utf8" },
  );

describe("pnpm data:fares-check", { timeout: SCRIPT_TEST_TIMEOUT }, () => {
  it("passes when every route agrees with its guide, and lists the trips", () => {
    const { status, stdout, stderr } = run("sources");
    expect(stderr).toBe("");
    expect(stdout).toContain("₱");
    expect(stdout).toMatch(/DZR Airport to SaveMore +8\.8 km/);
    expect(stdout).toContain(`${withStops} of ${withStops} routes pass.`);
    expect(status).toBe(0);
  });

  it("fails on a wrong km, and names the landmark", () => {
    const file = path.join(folder, "data", "route-stops.json");
    const stops = JSON.parse(readFileSync(file, "utf8")) as {
      lptrp_no: number;
      chainage_km: number;
    }[];
    stops.find(
      (stop) => stop.lptrp_no === 10 && stop.chainage_km === 2,
    )!.chainage_km = 2.5;
    writeFileSync(file, JSON.stringify(stops));

    const { status, stdout } = run("sources");
    expect(stdout).toContain(
      "Pacific Point Resort (inbound) is at km 2.5 of the route, and at km 2 by the guide",
    );
    expect(stdout).toContain(`${withStops - 1} of ${withStops} routes pass.`);
    expect(status).toBe(1);
  });

  it("says how to run it when the sources folder is missing", () => {
    const { status, stderr } = run();
    expect(stderr).toContain("Usage: pnpm data:fares-check");
    expect(status).toBe(1);
  });
});
