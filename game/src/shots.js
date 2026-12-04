// Starforge Drift — staged screenshot scenes (?shot=start|play|end&seed=1).
// One clear job: build a fixed, deterministic scene for each screenshot and
// signal window.__shotReady after painting twice. The play scene is driven
// by the real world simulation; the end scene stages a completed survey.
import { createWorld, addLog } from './world.js';

function paintTwice(render, world, screen) {
  render(world, screen);
  requestAnimationFrame(() => {
    render(world, screen);
    window.__shotReady = true;
  });
}

function stagePlayScene(world) {
  const velkara = world.sites.find((s) => s.id === 'velkara');
  const ember = world.sites.find((s) => s.id === 'ember');
  const crystal = world.sites.find((s) => s.id === 'crystal');
  world.ship.x = ember.x - 420;
  world.ship.y = ember.y - 80;
  world.ship.vx = 90;
  world.ship.vy = 20;
  world.ship.angle = Math.atan2(20, 90);
  world.ship.thrusting = true;
  world.navTarget = ember;
  world.fuel = 62;
  world.hull = 84;
  world.credits = 340;
  world.ore = 35;
  world.data = 55;
  world.relics = 0;
  velkara.charted = true;
  velkara.harvested = true;
  crystal.charted = true;
  crystal.harvested = true;
  world.log = [];
  addLog(world, 'Departed Haven Station — survey all 9 sites of the Starforge system.');
  world.timeSeconds = 95;
  addLog(world, 'Charted VELKARA-3: ice moon, +40 Fuel');
  addLog(world, 'Survey logged: VELKARA-3 +15 Data');
  world.timeSeconds = 210;
  addLog(world, 'Charted CRYSTAL BELT: mined +35 Ore (+140 Credits)');
  addLog(world, 'Survey logged: CRYSTAL BELT +15 Data');
  world.timeSeconds = 268;
  addLog(world, 'Hull hit! Asteroid strike −9 Hull');
  world.timeSeconds = 312;
  addLog(world, 'Nav target set: EMBER PRIME');
  world.camera.x = Math.max(0, Math.min(4200 - 1280, world.ship.x - 640));
  world.camera.y = Math.max(0, Math.min(3000 - 720, world.ship.y - 360));
}

function stageEndScene(world) {
  for (const site of world.sites) {
    if (site.id !== 'haven') {
      site.charted = true;
      site.harvested = true;
    }
  }
  const haven = world.sites.find((s) => s.id === 'haven');
  world.ship.x = haven.x + 140;
  world.ship.y = haven.y + 60;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.fuel = 48;
  world.hull = 71;
  world.credits = 890;
  world.ore = 65;
  world.data = 145;
  world.relics = 3;
  world.timeSeconds = 742;
  world.log = [];
  world.timeSeconds = 95;
  addLog(world, 'Charted VELKARA-3: ice moon, +40 Fuel');
  world.timeSeconds = 210;
  addLog(world, 'Charted EMBER PRIME: ember world, +30 Fuel');
  world.timeSeconds = 340;
  addLog(world, 'Charted JOVAR-9: gas giant, +50 Fuel');
  world.timeSeconds = 470;
  addLog(world, 'Salvaged KHARON RELIC: +3 Relics, +25 Data, +150 Credits');
  world.timeSeconds = 560;
  addLog(world, 'Charted THESSAL-2: archive recovered, +30 Data');
  world.timeSeconds = 690;
  addLog(world, 'Docked at Haven Station: tanks refilled to 100 Fuel');
  world.timeSeconds = 742;
  world.outcome = 'win';
  world.outcomeReason = 'ALL 9 SITES CHARTED — survey complete. Welcome home, Captain.';
  world.camera.x = Math.max(0, Math.min(4200 - 1280, world.ship.x - 640));
  world.camera.y = Math.max(0, Math.min(3000 - 720, world.ship.y - 360));
}

function stageDockScene(world) {
  const thessal = world.sites.find((s) => s.id === 'thessal');
  world.ship.x = thessal.x - thessal.radius - 30;
  world.ship.y = thessal.y + 20;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = 0;
  world.scanTarget = thessal;
  world.scanSecondsLeft = 1.1;
  world.navTarget = thessal;
  world.fuel = 55;
  world.hull = 92;
  world.credits = 480;
  world.ore = 35;
  world.data = 70;
  world.relics = 0;
  const velkara = world.sites.find((s) => s.id === 'velkara');
  velkara.charted = true;
  velkara.harvested = true;
  world.log = [];
  addLog(world, 'Departed Haven Station — survey all 9 sites of the Starforge system.');
  world.timeSeconds = 140;
  addLog(world, 'Charted VELKARA-3: ice moon, +40 Fuel');
  world.timeSeconds = 301;
  addLog(world, 'Scanning THESSAL-2… hold position');
  world.camera.x = Math.max(0, Math.min(4200 - 1280, world.ship.x - 640));
  world.camera.y = Math.max(0, Math.min(3000 - 720, world.ship.y - 360));
}

export function stageShot(shot, seed, render, createWorldFn) {
  const world = createWorldFn(seed);
  if (shot === 'start') {
    // Frame Thessal-2 and Ember Prime around the title panel.
    world.camera.x = 2250;
    world.camera.y = 280;
    paintTwice(render, world, 'title');
    return world;
  }
  if (shot === 'play') {
    stagePlayScene(world);
    paintTwice(render, world, 'play');
    return world;
  }
  if (shot === 'end') {
    stageEndScene(world);
    paintTwice(render, world, 'end');
    return world;
  }
  if (shot === 'dock') {
    stageDockScene(world);
    paintTwice(render, world, 'play');
    return world;
  }
  paintTwice(render, world, 'title');
  return world;
}

export { createWorld };
