import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameClock } from '../prototype/clock.mjs';
import { newRun, step } from '../prototype/sprint.mjs';

function run(times) {
  const clock = createFrameClock();
  const car = newRun();
  let count = 0;
  for (const now of times) {
    const ticks = clock.ticks(now);
    assert.ok(Number.isInteger(ticks) && ticks >= 0 && ticks <= 60);
    for (let i = 0; i < ticks; ++i) step(car, { gas: true });
    count += ticks;
  }
  assert.equal(count, 120);
  return car;
}

test('dropped and irregular frames advance the same one second of driving', () => {
  const expected = run([0, 500, 1000]);
  for (const fps of [5, 30, 60, 90, 120, 144]) {
    const times = Array.from({length: fps + 1}, (_, i) => i * 1000 / fps);
    assert.deepEqual(run(times), expected);
  }
  assert.deepEqual(run([0, 0, 17, 23, 275, 460, 950, 1000]), expected);
});

test('a stall requests a pause without replaying the missing time on resume', () => {
  const clock = createFrameClock();
  assert.equal(clock.ticks(0), 0);
  assert.equal(clock.ticks(208), 24);
  assert.equal(clock.ticks(709), null);
  assert.equal(clock.ticks(20000), 0);
  assert.equal(clock.ticks(20001), 0);
  assert.equal(clock.ticks(20050), 6);
});

test('restart discards sub-tick time and accepts a new frame origin', () => {
  const clock = createFrameClock();
  clock.ticks(0);
  assert.equal(clock.ticks(8), 0);
  clock.reset();
  assert.equal(clock.ticks(10000), 0);
  assert.equal(clock.ticks(10001), 0);
  assert.equal(clock.ticks(10009), 1);
});

test('catching up across 400 m and 800 m preserves both interpolated times', () => {
  function finish(frameMs) {
    const clock = createFrameClock();
    const car = newRun();
    let caughtSplit = false, caughtFinish = false;
    // Offset the render grid so neither crossing is the final tick of a batch.
    clock.ticks(0);
    for (let now = 100; now <= 60000; now += frameMs) {
      const ticks = clock.ticks(now);
      assert.notEqual(ticks, null);
      for (let i = 0; i < ticks; i++) {
        const previous = car.splitTime;
        step(car, { gas: true });
        if (previous === null && car.splitTime !== null) caughtSplit = i < ticks - 1;
        if (car.phase === 'finished') {
          caughtFinish = i < ticks - 1;
          return { car, caughtSplit, caughtFinish };
        }
      }
    }
    assert.fail('course did not finish');
  }
  const smooth = finish(10);
  const delayed = finish(500);
  assert.ok(delayed.caughtSplit && delayed.caughtFinish);
  assert.equal(delayed.car.distance, 800);
  assert.ok(delayed.car.splitTime > 0 && delayed.car.splitTime < delayed.car.time);
  assert.deepEqual(delayed.car, smooth.car);
});
