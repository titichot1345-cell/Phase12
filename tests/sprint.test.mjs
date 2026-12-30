import test from 'node:test';
import assert from 'node:assert/strict';
import { centre, FINISH, newRun, STEP, step } from '../prototype/sprint.mjs';

const idle = { gas: false, left: false, right: false, brake: false };
const gas = { ...idle, gas: true };
function drive(car, input, ticks) {
  for (let i = 0; i < ticks; ++i) step(car, input);
  return car;
}

test('no false starts or reverse, brake wins and pause freezes the run', () => {
  const car = drive(newRun(), { ...gas, brake: true }, 120);
  assert.deepEqual(car, newRun());
  drive(car, gas, 120);
  assert.ok(Math.abs(car.speed - 9) < 1e-8);
  car.phase = 'paused';
  const before = { ...car };
  drive(car, gas, 300);
  assert.deepEqual(car, before);
  car.phase = 'running';
  drive(car, { ...gas, brake: true }, 120);
  assert.equal(car.speed, 0);
  assert.ok(car.distance > before.distance);
});

test('steering is symmetric and simultaneous directions cancel', () => {
  const left = drive(newRun(), { ...gas, left: true }, 120);
  const right = drive(newRun(), { ...gas, right: true }, 120);
  assert.ok(left.x < 0 && right.x === -left.x);
  assert.equal(drive(newRun(), { ...gas, left: true, right: true }, 120).x, 0);
});

test('leaving the road reduces speed and the driver can rejoin', () => {
  const car = { ...newRun(), x: 7, speed: 30 };
  drive(car, gas, 24);
  assert.ok(car.offRoad && car.speed < 30);
  drive(car, { ...gas, left: true }, 30);
  assert.equal(car.offRoad, false);
});

test('finish is interpolated and subsequent ticks cannot change the result', () => {
  const car = { ...newRun(), speed: 48, distance: FINISH - .2 };
  step(car, gas);
  assert.equal(car.phase, 'finished');
  assert.equal(car.distance, FINISH);
  assert.ok(Math.abs(car.time - STEP/2) < 1e-10);
  const result = { ...car };
  drive(car, gas, 120);
  assert.deepEqual(car, result);
});

test('the complete course rewards following bends over holding the gas', () => {
  const car = newRun();
  for (let i = 0; i < 120 * 60 && car.phase !== 'finished'; ++i) {
    const delta = centre(car.distance + car.speed * .1) - car.x;
    step(car, { ...gas, left: delta < -.25, right: delta > .25 });
  }
  const straight = drive(newRun(), gas, 120 * 60);
  assert.equal(car.phase, 'finished');
  assert.equal(straight.phase, 'finished');
  assert.ok(car.time < straight.time);
});

test('the halfway split interpolates a crossing once and resets with a new run', () => {
  const car = { ...newRun(), phase: 'running', time: 12, speed: 48, distance: 399.9 };
  step(car, gas);
  assert.ok(Math.abs(car.splitTime - (12 + STEP / 4)) < 1e-10);
  const split = car.splitTime;
  drive(car, gas, 30);
  assert.equal(car.splitTime, split);
  assert.equal(newRun().splitTime, null);
});

test('waiting or pausing beside the halfway line cannot record a split', () => {
  const car = { ...newRun(), distance: 399.99, phase: 'running' };
  drive(car, idle, 30);
  assert.equal(car.splitTime, null);
  car.phase = 'paused';
  drive(car, gas, 60);
  assert.equal(car.splitTime, null);
  car.phase = 'running';
  drive(car, gas, 30);
  assert.ok(car.splitTime > 0.25 && car.splitTime < car.time);
});
