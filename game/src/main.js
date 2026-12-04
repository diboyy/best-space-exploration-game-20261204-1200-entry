// Starforge Drift — entry point: game loop, screens, clicks, fixed timestep.
// One clear job: own the screen state machine (title/play/paused/end) and
// drive the world one 1/60 s tick at a time. Gameplay lives in world.js.
import { TICK, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { attachInput, consumeFrameFlags, createInput } from './input.js';
import { drawEnd, drawPaused, drawTitle, drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { addLog, createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shot = params.get('shot');

const input = createInput();
attachInput(input, canvas);

let world = createWorld(seed);
let screen = 'title';

// Read-only handle for local play-testing (screenshots + harness checks).
window.__starforge = {
  get world() { return world; },
  get screen() { return screenForWorld(); },
};

function screenForWorld() {
  if (world.outcome === 'win' || world.outcome === 'lose') return 'end';
  return screen;
}

function renderCurrent() {
  const current = screenForWorld();
  if (current === 'title') drawTitle(ctx, world);
  else if (current === 'paused') drawPaused(ctx, world);
  else if (current === 'end') drawEnd(ctx, world);
  else drawWorld(ctx, world);
}

function handleClick() {
  if (!input.clicked) return;
  const x = input.clickX;
  const y = input.clickY;
  if (screen === 'title') {
    screen = 'play';
    return;
  }
  if (screen === 'end') {
    world = createWorld(seed);
    screen = 'play';
    return;
  }
  if (screen === 'paused') {
    screen = 'play';
    return;
  }
  const worldX = x + world.camera.x;
  const worldY = y + world.camera.y;
  let clickedSite = null;
  let bestDist = 90;
  for (const site of world.sites) {
    const dist = Math.hypot(site.x - worldX, site.y - worldY);
    if (dist < site.radius + bestDist) {
      bestDist = dist;
      clickedSite = site;
    }
  }
  if (clickedSite) {
    world.navTarget = clickedSite;
    addLog(world, `Nav target set: ${clickedSite.name}`);
  }
}

function handleKeys() {
  if (input.pausePressed) {
    if (screen === 'play') screen = 'paused';
    else if (screen === 'paused') screen = 'play';
  }
  if (input.startPressed) {
    if (screen === 'title' || screen === 'end') {
      world = createWorld(seed);
      screen = 'play';
    } else if (screen === 'paused') {
      screen = 'play';
    }
  }
}

let accumulator = 0;
let lastTime = 0;

function frame(timeMs) {
  const now = timeMs / 1000;
  if (lastTime === 0) lastTime = now;
  let delta = now - lastTime;
  lastTime = now;
  if (delta > 0.25) delta = 0.25;
  handleClick();
  handleKeys();
  if (screen === 'play' && !world.outcome) {
    accumulator += delta;
    let steps = 0;
    while (accumulator >= TICK && steps < 5) {
      const scanInput = {
        up: input.up, down: input.down, left: input.left, right: input.right,
        brake: input.brake, scan: input.scanPressed || input.scan,
      };
      updateWorld(world, scanInput);
      accumulator -= TICK;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
  }
  renderCurrent();
  consumeFrameFlags(input);
  requestAnimationFrame(frame);
}

if (shot) {
  const renderForShot = (shotWorld, shotScreen) => {
    if (shotScreen === 'title') drawTitle(ctx, shotWorld);
    else if (shotScreen === 'end') drawEnd(ctx, shotWorld);
    else drawWorld(ctx, shotWorld);
  };
  world = stageShot(shot, seed, renderForShot, createWorld);
} else {
  requestAnimationFrame(frame);
}
