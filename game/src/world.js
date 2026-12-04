// Starforge Drift — the world: ship, sites, asteroids, flares, resources.
// One clear job: hold the whole game state and advance it one fixed tick at
// a time. Nothing here touches the canvas or the keyboard.
import {
  ASTEROID_BELTS, ASTEROID_DAMAGE, BRAKE, DOCK_RANGE, DRAG, FLARE_ACTIVE_SECONDS,
  FLARE_DAMAGE_PER_SECOND, FLARE_PERIOD_SECONDS, FLARE_WARN_SECONDS, FUEL_BURN_PER_SECOND,
  FUEL_MAX, HULL_MAX, MAX_SPEED, SCAN_RANGE, SCAN_SECONDS, SHIP_RADIUS, SITES,
  THRUST, TICK, WIN_DATA_NEEDED, WORLD_HEIGHT, WORLD_WIDTH,
} from './config.js';
import { mulberry32, rangeRandom } from './random.js';

export function formatClock(totalSeconds) {
  const total = Math.floor(totalSeconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const sites = SITES.map((site) => ({
    ...site,
    charted: false,
    harvested: false,
    scanProgress: 0,
  }));
  const asteroids = [];
  for (const belt of ASTEROID_BELTS) {
    for (let i = 0; i < belt.count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = rangeRandom(rng, belt.radius * 0.25, belt.radius);
      asteroids.push({
        x: belt.x + Math.cos(angle) * dist,
        y: belt.y + Math.sin(angle) * dist,
        radius: rangeRandom(rng, 10, 26),
        vx: rangeRandom(rng, -14, 14),
        vy: rangeRandom(rng, -14, 14),
        spin: rangeRandom(rng, -0.6, 0.6),
        angle: rng() * Math.PI * 2,
        shade: Math.floor(rangeRandom(rng, 90, 160)),
      });
    }
  }
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      size: rangeRandom(rng, 0.6, 2.4),
      twinkle: rangeRandom(rng, 0, Math.PI * 2),
    });
  }
  const nebulas = [];
  const nebulaColors = ['#3b1d6e', '#0d3b5e', '#5e1d3b', '#1d4d3b'];
  for (let i = 0; i < 9; i += 1) {
    nebulas.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      radius: rangeRandom(rng, 320, 640),
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  const haven = sites.find((s) => s.id === 'haven');
  haven.charted = true;
  const world = {
    seed,
    tick: 0,
    timeSeconds: 0,
    ship: { x: haven.x + 140, y: haven.y + 60, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    credits: 120,
    ore: 0,
    data: 0,
    relics: 0,
    sites,
    asteroids,
    stars,
    nebulas,
    navTarget: null,
    scanTarget: null,
    scanSecondsLeft: 0,
    flareState: 'calm',
    flareSecondsLeft: FLARE_PERIOD_SECONDS,
    flareCycle: 0,
    strandedSeconds: 0,
    log: [{ time: '00:00', text: 'Departed Haven Station — survey all 9 sites of the Starforge system.' }],
    outcome: null,
    outcomeReason: '',
    camera: { x: 0, y: 0 },
  };
  return world;
}

export function chartedCount(world) {
  return world.sites.filter((s) => s.charted).length;
}

export function sitesRemaining(world) {
  return world.sites.filter((s) => s.id !== 'haven' && !s.charted).length;
}

export function currentObjective(world) {
  if (world.outcome) return world.outcome === 'win' ? 'MISSION COMPLETE' : 'MISSION FAILED';
  const remaining = sitesRemaining(world);
  if (remaining > 0) return `CHART ${remaining} MORE SITE${remaining === 1 ? '' : 'S'}  •  DATA ${Math.floor(world.data)}/${WIN_DATA_NEEDED}`;
  if (world.data < WIN_DATA_NEEDED) return `GATHER DATA ${Math.floor(world.data)}/${WIN_DATA_NEEDED} — SCAN CHARTED SITES`;
  return 'RETURN TO HAVEN STATION';
}

export function addLog(world, text) {
  world.log.push({ time: formatClock(world.timeSeconds), text });
  if (world.log.length > 40) world.log.shift();
}

export function nearestSiteInRange(world, range) {
  let best = null;
  let bestDist = range;
  for (const site of world.sites) {
    const dx = site.x - world.ship.x;
    const dy = site.y - world.ship.y;
    const dist = Math.hypot(dx, dy) - site.radius;
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best;
}

function applyHarvest(world, site) {
  site.harvested = true;
  site.charted = true;
  const gained = site.yield;
  if (site.resource === 'Fuel') {
    world.fuel = Math.min(FUEL_MAX, world.fuel + gained);
    addLog(world, `Charted ${site.name}: ${site.kind} world, +${gained} Fuel`);
  } else if (site.resource === 'Ore') {
    world.ore += gained;
    world.credits += gained * 4;
    addLog(world, `Charted ${site.name}: mined +${gained} Ore (+${gained * 4} Credits)`);
  } else if (site.resource === 'Data') {
    world.data += gained;
    addLog(world, `Charted ${site.name}: archive recovered, +${gained} Data`);
  } else if (site.resource === 'Relics') {
    world.relics += gained;
    world.data += 25;
    world.credits += 150;
    addLog(world, `Salvaged ${site.name}: +${gained} Relics, +25 Data, +150 Credits`);
  }
  if (site.id !== 'haven') world.data += site.chartData;
  if (site.id !== 'haven') addLog(world, `Survey logged: ${site.name} +${site.chartData} Data`);
}

function startScan(world, site) {
  world.scanTarget = site;
  world.scanSecondsLeft = SCAN_SECONDS;
  addLog(world, `Scanning ${site.name}… hold position`);
}

function updateFlare(world) {
  world.flareSecondsLeft -= TICK;
  if (world.flareState === 'calm' && world.flareSecondsLeft <= 0) {
    world.flareState = 'warning';
    world.flareSecondsLeft = FLARE_WARN_SECONDS;
    addLog(world, 'SOLAR FLARE WARNING — shelter near a planet!');
  } else if (world.flareState === 'warning' && world.flareSecondsLeft <= 0) {
    world.flareState = 'active';
    world.flareSecondsLeft = FLARE_ACTIVE_SECONDS;
    world.flareCycle += 1;
    addLog(world, 'SOLAR FLARE ERUPTS — hull taking damage in open space!');
  } else if (world.flareState === 'active' && world.flareSecondsLeft <= 0) {
    world.flareState = 'calm';
    world.flareSecondsLeft = FLARE_PERIOD_SECONDS;
    addLog(world, 'Flare passed. Star is calm again.');
  }
  if (world.flareState === 'active') {
    const nearShelter = nearestSiteInRange(world, 260) !== null;
    if (!nearShelter) {
      world.hull -= FLARE_DAMAGE_PER_SECOND * TICK;
    }
  }
}

function updateAsteroids(world) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * TICK;
    rock.y += rock.vy * TICK;
    rock.angle += rock.spin * TICK;
    if (rock.x < 0 || rock.x > WORLD_WIDTH) rock.vx *= -1;
    if (rock.y < 0 || rock.y > WORLD_HEIGHT) rock.vy *= -1;
    const dx = world.ship.x - rock.x;
    const dy = world.ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    if (dist < rock.radius + SHIP_RADIUS && dist > 0.01) {
      world.hull -= ASTEROID_DAMAGE;
      const push = (rock.radius + SHIP_RADIUS - dist) / dist;
      world.ship.x += dx * push;
      world.ship.y += dy * push;
      world.ship.vx = dx * 3.2;
      world.ship.vy = dy * 3.2;
      rock.vx = -dx * 0.4;
      rock.vy = -dy * 0.4;
      addLog(world, `Hull hit! Asteroid strike −${ASTEROID_DAMAGE} Hull`);
    }
  }
}

function updateShip(world, input) {
  const ship = world.ship;
  ship.thrusting = false;
  let ax = 0;
  let ay = 0;
  if (input.up) { ay -= 1; ship.thrusting = true; }
  if (input.down) { ay += 1; ship.thrusting = true; }
  if (input.left) { ax -= 1; ship.thrusting = true; }
  if (input.right) { ax += 1; ship.thrusting = true; }
  if (ship.thrusting && world.fuel > 0) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * THRUST * TICK;
    ship.vy += (ay / len) * THRUST * TICK;
    ship.angle = Math.atan2(ay, ax);
    world.fuel = Math.max(0, world.fuel - FUEL_BURN_PER_SECOND * TICK);
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const decel = Math.min(speed, BRAKE * TICK);
      ship.vx -= (ship.vx / speed) * decel;
      ship.vy -= (ship.vy / speed) * decel;
    }
  }
  const dragFactor = Math.max(0, 1 - DRAG * TICK);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * TICK;
  ship.y += ship.vy * TICK;
  ship.x = Math.max(SHIP_RADIUS, Math.min(WORLD_WIDTH - SHIP_RADIUS, ship.x));
  ship.y = Math.max(SHIP_RADIUS, Math.min(WORLD_HEIGHT - SHIP_RADIUS, ship.y));
}

function updateScan(world, input) {
  const near = nearestSiteInRange(world, SCAN_RANGE);
  if (world.scanTarget) {
    const target = world.scanTarget;
    const dist = Math.hypot(target.x - world.ship.x, target.y - world.ship.y) - target.radius;
    const speed = Math.hypot(world.ship.vx, world.ship.vy);
    if (dist > SCAN_RANGE || speed > 60) {
      addLog(world, `Scan of ${target.name} broken — hold still and stay close`);
      world.scanTarget = null;
      world.scanSecondsLeft = 0;
      return;
    }
    world.scanSecondsLeft -= TICK;
    if (world.scanSecondsLeft <= 0) {
      world.scanTarget = null;
      world.scanSecondsLeft = 0;
      if (target.id === 'haven') {
        world.fuel = FUEL_MAX;
        addLog(world, 'Docked at Haven Station: tanks refilled to 100 Fuel');
      } else if (!target.harvested) {
        applyHarvest(world, target);
      } else {
        world.data += 10;
        addLog(world, `Re-scanned ${target.name}: +10 Data`);
      }
    }
    return;
  }
  if (input.scan && near) startScan(world, near);
}

function updateStranded(world) {
  const speed = Math.hypot(world.ship.vx, world.ship.vy);
  const nearFuel = world.sites.some((site) => {
    const dist = Math.hypot(site.x - world.ship.x, site.y - world.ship.y) - site.radius;
    return dist < DOCK_RANGE && (site.resource === 'Fuel' || site.id === 'haven');
  });
  if (world.fuel <= 0 && speed < 8 && !nearFuel) {
    world.strandedSeconds += TICK;
    if (world.strandedSeconds > 5) {
      world.outcome = 'lose';
      world.outcomeReason = 'STRANDED — out of fuel, adrift in the dark.';
    }
  } else {
    world.strandedSeconds = 0;
  }
}

function updateWinLose(world) {
  if (world.hull <= 0) {
    world.hull = 0;
    world.outcome = 'lose';
    world.outcomeReason = 'HULL BREACH — the survey ship broke apart.';
    return;
  }
  const haven = world.sites.find((s) => s.id === 'haven');
  const distHome = Math.hypot(haven.x - world.ship.x, haven.y - world.ship.y) - haven.radius;
  if (chartedCount(world) === 9 && world.data >= WIN_DATA_NEEDED && distHome < DOCK_RANGE) {
    world.outcome = 'win';
    world.outcomeReason = 'ALL 9 SITES CHARTED — survey complete. Welcome home, Captain.';
  }
}

export function updateWorld(world, input) {
  if (world.outcome) return;
  world.tick += 1;
  world.timeSeconds += TICK;
  updateShip(world, input);
  updateAsteroids(world);
  updateFlare(world);
  updateScan(world, input);
  updateStranded(world);
  updateWinLose(world);
  const camX = world.ship.x - 640;
  const camY = world.ship.y - 360;
  world.camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, camX));
  world.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - 720, camY));
}
