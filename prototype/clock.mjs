import { STEP } from './sprint.mjs';

const MAX_GAP_MS = 500;

// Count complete ticks since the first frame, keeping sub-tick time even
// across uneven renders. A long stall requires an explicit pause instead.
export function createFrameClock() {
  let start, last, processed;
  function reset() {
    start = last = null;
    processed = 0;
  }
  function ticks(now) {
    if (last !== null && now - last > MAX_GAP_MS) {
      reset();
      return null;
    }
    if (start === null) start = now;
    last = now;
    // Allow for rounding at exact step boundaries in the frame timestamp.
    const total = Math.floor((now - start) / (1000 * STEP) + 1e-8);
    const count = total - processed;
    processed = total;
    return count;
  }
  reset();
  return { ticks, reset };
}
