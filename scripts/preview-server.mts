// Stops the preview server that pnpm data:trips-check started, for
// scripts/trips-check.mts. It takes the parts of a Node child process that
// stopping reads, so Vitest covers it with a stand-in server.

/** The parts of a `ChildProcess` that stopping it reads. */
export type RunningServer = {
  pid?: number;
  exitCode: number | null;
  signalCode: NodeJS.Signals | null;
  once(event: "exit", listener: () => void): unknown;
};

/** How long to wait for the server to exit after SIGTERM. */
const STOP_WAIT_MS = 10_000;

/**
 * Stops the server and its process group, and waits until it has stopped,
 * so it writes nothing more. It waits 10 s at most.
 */
export async function stopServer(
  server: RunningServer | undefined,
  {
    kill = (pid, signal) => process.kill(pid, signal),
  }: { kill?: (pid: number, signal: NodeJS.Signals) => void } = {},
) {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null)
    return;
  const stopped = new Promise<void>((resolve) =>
    server.once("exit", () => resolve()),
  );
  try {
    kill(-server.pid, "SIGTERM");
  } catch {
    return; // Already stopped.
  }
  // The timer is cleared once the server exits, or it would keep Node
  // running for the rest of the 10 s.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      stopped,
      new Promise((resolve) => {
        timer = setTimeout(resolve, STOP_WAIT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
