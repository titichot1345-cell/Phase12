import test from 'node:test';
import assert from 'node:assert/strict';
import { finishNotice, formatTime, splitNotice } from '../prototype/timing.mjs';

test('the first split and the clock round half-centisecond boundaries consistently', () => {
  assert.equal(formatTime(14.99499), '14.99 s');
  assert.equal(formatTime(14.995), '15.00 s');
  assert.equal(formatTime(15.005), '15.01 s');
  assert.equal(splitNotice(14.995), '400 m  /  15.00 s');
  assert.equal(splitNotice(14.995, 15), '400 m  /  15.00 s · even');
});

test('the sign of the gap follows the visible times even below one hundredth', () => {
  assert.equal(splitNotice(15.004, 14.996), '400 m  /  15.00 s · even');
  assert.equal(splitNotice(14.994, 14.996), '400 m  /  14.99 s · 0.01 s ahead');
  assert.equal(splitNotice(14.996, 14.994), '400 m  /  15.00 s · 0.01 s behind');
  assert.equal(splitNotice(15.99, 16.1), '400 m  /  15.99 s · 0.11 s ahead');
});

test('the two displayed halves add up when rounding crosses a second boundary', () => {
  assert.equal(finishNotice(28.168, 15.004, 27.995),
    'FINISH  /  28.17 s\nHalves  15.00 s  /  13.17 s\nBest 28.00 s · Tap ↻ to retry');
  assert.match(finishNotice(28.172, 15.006, 28.172), /Halves  15.01 s  \/  13.16 s/);
});
