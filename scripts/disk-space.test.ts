// The disk space pnpm data:trips-check needs before it builds the preview.
// The route 1 build (#69) failed half written with 151 MiB left, and it
// needs 1.5 GiB (#80).
import { describe, expect, it } from "vitest";

import { diskSpaceCheck } from "./disk-space.mts";

const MIB = 1024 ** 2;
const GIB = 1024 ** 3;

describe("diskSpaceCheck", () => {
  it("lets the build go ahead when the disk has more free space than it needs", () => {
    expect(
      diskSpaceCheck({ freeBytes: 2.4 * GIB, neededBytes: 1.5 * GIB }),
    ).toEqual({ ok: true });
  });

  it("stops with how much it needs and how much is left, as on the route 1 build", () => {
    expect(
      diskSpaceCheck({ freeBytes: 151 * MIB, neededBytes: 1.5 * GIB }),
    ).toEqual({
      ok: false,
      message:
        "The trips check needs 1.5 GiB of free disk space to build the preview, and the disk has 151 MiB left. Free some space and run it again, or give the address of a running preview with --url.",
    });
  });

  it("gives space over 1 GiB to one decimal, never more than the disk has", () => {
    const check = diskSpaceCheck({
      freeBytes: 1.46 * GIB,
      neededBytes: 2 * GIB,
    });
    expect(check.ok === false && check.message).toMatch(
      /^The trips check needs 2 GiB of free disk space to build the preview, and the disk has 1\.4 GiB left\./,
    );
  });
});
