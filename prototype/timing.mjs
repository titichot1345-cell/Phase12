import { HALFWAY } from './sprint.mjs';

// Round each crossing once for display. Keep the original race times for records.
function hundredths(seconds) {
  // Account for decimal halfway values just below a binary rounding boundary.
  return Math.round((seconds + seconds * Number.EPSILON) * 100);
}

const label = ticks => (ticks / 100).toFixed(2) + ' s';

export function formatTime(seconds) {
  return label(hundredths(seconds));
}

export function splitNotice(seconds, reference) {
  const split = hundredths(seconds);
  const text = HALFWAY + ' m  /  ' + label(split);
  if (reference == null) return text;
  const difference = split - hundredths(reference);
  if (difference === 0) return text + ' · even';
  return text + ' · ' + label(Math.abs(difference)) + (difference < 0 ? ' ahead' : ' behind');
}

export function finishNotice(time, splitTime, bestTime) {
  const finish = hundredths(time), split = hundredths(splitTime);
  // Subtract the displayed crossings so the two halves add up to the total.
  return 'FINISH  /  ' + label(finish) +
    '\nHalves  ' + label(split) + '  /  ' + label(finish - split) +
    '\nBest ' + formatTime(bestTime) + ' · Tap ↻ to retry';
}
