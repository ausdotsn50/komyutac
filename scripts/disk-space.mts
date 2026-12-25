// Whether the disk has room for pnpm data:trips-check to build the preview,
// for scripts/trips-check.mts. It only compares numbers, so Vitest covers it.

export type DiskSpaceCheck = { ok: true } | { ok: false; message: string };

const MIB = 1024 ** 2;
const GIB = 1024 ** 3;

/** "151 MiB" under 1 GiB, else "1.5 GiB" or "1 GiB". */
function formatSize(bytes: number) {
  if (bytes < GIB) return `${Math.floor(bytes / MIB)} MiB`;
  return `${Number((Math.floor((bytes / GIB) * 10) / 10).toFixed(1))} GiB`;
}

/** Compares the free space on the disk with the space the build needs. */
export function diskSpaceCheck({
  freeBytes,
  neededBytes,
}: {
  freeBytes: number;
  neededBytes: number;
}): DiskSpaceCheck {
  if (freeBytes >= neededBytes) return { ok: true };
  return {
    ok: false,
    message: `The trips check needs ${formatSize(neededBytes)} of free disk space to build the preview, and the disk has ${formatSize(freeBytes)} left. Free some space and run it again, or give the address of a running preview with --url.`,
  };
}
