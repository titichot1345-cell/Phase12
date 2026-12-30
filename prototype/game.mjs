import { newRun, step, FINISH, HALFWAY, HALF_WIDTH, centre } from './sprint.mjs';
import { createFrameClock } from './clock.mjs';

const find = selector => document.querySelector(selector);
const canvas = find('canvas'), ctx = canvas.getContext('2d');
const pause = find('#pause'), message = find('#message'), progress = find('progress');
const speed = find('#speed'), clock = find('#clock');
const buttons = [...document.querySelectorAll('[data-hold]')];
const keys = new Map([['ArrowLeft', 'left'], ['KeyA', 'left'], ['ArrowRight', 'right'],
  ['KeyD', 'right'], ['ArrowUp', 'gas'], ['KeyW', 'gas'], ['ArrowDown', 'brake'], ['KeyS', 'brake']]);
const held = new Map();
const input = {};
const frameClock = createFrameClock();
let car = newRun(), best = null;
let width, height, scale, origin;
let scheduled = false;

// Keep the renderer asleep between interactions on a stationary screen.
function scheduleFrame() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(frame);
}

function updateInput() {
  scheduleFrame();
  const actions = new Set(held.values());
  for (const button of buttons) {
    const key = button.dataset.hold;
    input[key] = actions.has(key);
    button.classList.toggle('held', input[key]);
  }
}

function clear() {
  held.clear();
  updateInput();
  frameClock.reset();
}
function restart() { clear(); car = newRun(); }
function togglePause() {
  if (car.phase === 'running') car.phase = 'paused';
  else if (car.phase === 'paused') car.phase = 'running';
  clear();
}
function suspend() {
  if (car.phase === 'running') car.phase = 'paused';
  clear();
}
function press(id, action) {
  if (car.phase === 'running' || car.phase === 'ready') {
    held.set(id, action);
    updateInput();
  }
}
function release(id) { if (held.delete(id)) updateInput(); }

pause.onclick = togglePause;
find('#restart').onclick = restart;
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
window.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.code === 'KeyR') restart();
  if (e.code === 'Escape') togglePause();
  if (keys.has(e.code)) { e.preventDefault(); press(e.code, keys.get(e.code)); }
});
window.addEventListener('keyup', e => release(e.code));
for (const button of buttons) {
  button.onpointerdown = e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(e.pointerId, button.dataset.hold);
  };
  button.onpointercancel = button.onpointerup = button.onlostpointercapture = e => release(e.pointerId);
  button.oncontextmenu = e => e.preventDefault();
}

function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  scheduleFrame();
  scale = Math.min(width / 48, height / 56);
  origin = height * .68;
}
window.addEventListener('resize', resize);
resize();

function draw() {
  ctx.fillStyle = '#245346';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width/2, origin);
  ctx.scale(scale, scale);
  // Align the first dash with the six-metre repeat, not the moving viewport.
  const start = 6 * Math.floor((car.distance - (height-origin)/scale - 2) / 6);
  const end = Math.ceil(car.distance + origin/scale) + 8;
  ctx.beginPath();
  for (let d = start; d <= end; d += 1) {
    const x = centre(d), y = car.distance - d;
    ctx.lineTo(x, y);
    if (d % 14 === 0) {
      ctx.fillStyle = '#295a49';
      ctx.fillRect(-width/scale, y, 2 * width/scale, 7);
    }
    if (d % 7 === 0) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#183d32';
        ctx.fillRect(x + side * 11 - 1, y, 2.4, 2.4);
        ctx.fillStyle = '#39825a';
        ctx.fillRect(x + side * 11 - 1.4, y - .5, 2.2, 2.2);
      }
    }
  }
  function stroke(color, size, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.setLineDash(dash);
    ctx.stroke();
  }
  stroke('#f5eed5', HALF_WIDTH * 2 + 1.2);
  stroke('#d95541', HALF_WIDTH * 2 + 1.2, [3, 3]);
  stroke('#36404c', HALF_WIDTH * 2);
  stroke('#90979d', .13, [3, 4]);
  for (const d of [0, FINISH]) {
    for (let col = 0; col < 16; col++) for (let row = 0; row < 2; row++) {
      ctx.fillStyle = (col + row) % 2 ? '#fff' : '#14202a';
      ctx.fillRect(centre(d) - HALF_WIDTH + col * .75, car.distance - d + row * .75, .75, .75);
    }
  }
  ctx.translate(car.x, 0);
  ctx.rotate(Math.atan2(car.lateral, Math.max(5, car.speed)));
  ctx.fillStyle = '#10181e';
  for (const y of [-1.6, .8]) ctx.fillRect(-1.23, y, 2.46, .85);
  ctx.fillStyle = '#dbfc58';
  ctx.fillRect(-.92, -2, 1.84, 4.1);
  ctx.fillStyle = '#15242c';
  ctx.fillRect(-.73, -1.05, 1.46, 1.75);
  ctx.fillRect(-1.14, 1.55, 2.28, .36);
  ctx.fillStyle = input.brake ? '#ff342e' : '#91312b';
  for (const x of [-.9, .48]) ctx.fillRect(x, 1.93, .42, .22);
  ctx.restore();
}

function splitNotice() {
  const label = HALFWAY + ' m  /  ' + car.splitTime.toFixed(2) + ' s';
  if (!best) return label;
  const difference = Math.round(car.splitTime * 100) - Math.round(best.splitTime * 100);
  if (difference === 0) return label + ' · even';
  return label + ' · ' + (Math.abs(difference) / 100).toFixed(2) + ' s ' +
    (difference < 0 ? 'ahead' : 'behind');
}

function hud() {
  clock.textContent = car.time.toFixed(2) + ' s';
  speed.textContent = Math.round(car.speed * 3.6) + ' km/h';
  progress.value = car.distance;
  pause.disabled = car.phase === 'ready' || car.phase === 'finished';
  pause.textContent = car.phase === 'paused' ? 'Resume' : 'Pause';
  let notice = '';
  if (car.phase === 'ready') notice = 'PINE RIDGE  /  800 M\nHold GAS or ↑ to start · Steer with ◀︎ ▶︎';
  else if (car.phase === 'paused') notice = 'PAUSED\nTap Resume or press Esc';
  else if (car.phase === 'finished') {
    const secondHalf = car.time - car.splitTime;
    notice = 'FINISH  /  ' + car.time.toFixed(2) + ' s' +
      '\nHalves  ' + car.splitTime.toFixed(2) + ' s  /  ' + secondHalf.toFixed(2) + ' s' +
      '\nBest ' + best.time.toFixed(2) + ' s · Tap ↻ to retry';
  } else {
    if (car.splitTime !== null && car.time - car.splitTime < 3) notice = splitNotice();
    if (car.offRoad) notice = notice ? 'OFF ROAD\n' + notice : 'OFF ROAD';
  }
  if (message.textContent !== notice) message.textContent = notice;
}

function frame(now) {
  scheduled = false;
  const ticks = frameClock.ticks(now);
  if (ticks === null) suspend();
  for (let i = 0; i < (ticks ?? 0); i++) {
    step(car, input);
    if (car.phase === 'finished') {
      if (!best || car.time < best.time) best = { time: car.time, splitTime: car.splitTime };
      clear();
      break;
    }
  }
  draw();
  hud();
  if (car.phase === 'running' || (car.phase === 'ready' && input.gas && !input.brake)) {
    scheduleFrame();
  } else {
    frameClock.reset();
  }
}
clear();
