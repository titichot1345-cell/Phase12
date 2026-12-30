// Original arcade estimates. Metres, seconds, positive x to the driver's right.
export const STEP = 1 / 120;
export const FINISH = 800;
export const HALFWAY = FINISH / 2;
export const HALF_WIDTH = 6;

export function centre(distance) {
  const phase = Math.max(0, Math.min(FINISH, distance) - 40) * Math.PI / 120;
  return 8 * Math.sin(phase) - 4 * Math.sin(2 * phase);
}

export function newRun() {
  return { distance: 0, x: 0, speed: 0, lateral: 0, time: 0, splitTime: null, phase: 'ready', offRoad: false };
}

export function step(car, input) {
  if (car.phase === 'ready' && input.gas && !input.brake) car.phase = 'running';
  if (car.phase !== 'running') return;
  const acceleration = input.brake ? -21 : input.gas ? 9 : -3;
  const drag = car.offRoad ? 0.65 * car.speed : 0;
  car.speed = Math.max(0, Math.min(48, car.speed + (acceleration - drag) * STEP));
  const dt = car.speed > 0 ? Math.min(STEP, (FINISH - car.distance) / car.speed) : STEP;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const target = steer * Math.min(23, car.speed * 0.82);
  car.lateral += (target - car.lateral) * Math.min(1, dt * 12);
  car.x = Math.max(-21, Math.min(21, car.x + car.lateral * dt));
  const before = car.distance;
  car.distance += car.speed * dt;
  if (before < HALFWAY && car.distance >= HALFWAY) {
    // Use the same within-step speed as the finish-line interpolation.
    car.splitTime = car.time + (HALFWAY - before) / car.speed;
  }
  car.time += dt;
  car.offRoad = Math.abs(car.x - centre(car.distance)) > HALF_WIDTH;
  if (car.distance >= FINISH) {
    car.distance = FINISH;
    car.phase = 'finished';
  }
}
