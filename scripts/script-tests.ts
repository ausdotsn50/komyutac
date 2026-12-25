// The time limit of a test that runs a data script as its own Node process.
// Such a test is slower than the others, and much slower while typecheck and
// lint run beside it or the computer is busy: one took 19.8 s against the
// 5 s default (#64). Only these tests get the longer limit.
export const SCRIPT_TEST_TIMEOUT = 60_000;
