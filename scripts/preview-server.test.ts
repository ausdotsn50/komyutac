// How pnpm data:trips-check stops the preview server it started. The server
// here is a stand-in with the parts of a Node child process that stopping
// reads: its pid, how it ended, and its "exit" event.
import { EventEmitter } from "node:events";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stopServer } from "./preview-server.mts";

/** A server that runs until it gets a signal, and exits after `exitsAfterMs`. */
function runningServer(exitsAfterMs: number | undefined) {
  const events = new EventEmitter();
  const server = {
    pid: 48213,
    exitCode: null as number | null,
    signalCode: null as NodeJS.Signals | null,
    once: (event: "exit", listener: () => void) => events.once(event, listener),
  };
  const signals: { pid: number; signal: string }[] = [];
  const kill = (pid: number, signal: NodeJS.Signals) => {
    signals.push({ pid, signal });
    if (exitsAfterMs === undefined) return;
    setTimeout(() => {
      server.signalCode = signal;
      events.emit("exit", null, signal);
    }, exitsAfterMs);
  };
  return { server, kill, signals };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("stopServer", () => {
  it("sends SIGTERM to the server's whole process group", async () => {
    const { server, kill, signals } = runningServer(30);
    const stopped = stopServer(server, { kill });
    await vi.advanceTimersByTimeAsync(30);
    await stopped;
    expect(signals).toEqual([{ pid: -48213, signal: "SIGTERM" }]);
  });

  it("leaves no timer behind when the server exits quickly, so the script can end", async () => {
    const { server, kill } = runningServer(30);
    const stopped = stopServer(server, { kill });
    await vi.advanceTimersByTimeAsync(30);
    await stopped;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops waiting after 10 s when the server does not exit", async () => {
    const { server, kill } = runningServer(undefined);
    let done = false;
    const stopped = stopServer(server, { kill }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await stopped;
    expect(done).toBe(true);
  });

  it("does nothing when there is no server, or it has already exited", async () => {
    const { server, kill, signals } = runningServer(30);
    server.exitCode = 0;
    await stopServer(server, { kill });
    await stopServer(undefined, { kill });
    expect(signals).toEqual([]);
  });
});
