// Starforge Drift — tuning constants and the star map's site table.
// One clear job: every number the game balances on lives here, so a tweak
// never means hunting through the physics or the renderer.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const WORLD_WIDTH = 4200;
export const WORLD_HEIGHT = 3000;

export const TICK = 1 / 60;
export const SHIP_RADIUS = 14;
export const THRUST = 340;
export const BRAKE = 260;
export const MAX_SPEED = 300;
export const DRAG = 0.35;
export const FUEL_BURN_PER_SECOND = 2.2;
export const FUEL_MAX = 100;
export const HULL_MAX = 100;
export const SCAN_RANGE = 150;
export const SCAN_SECONDS = 2.5;
export const DOCK_RANGE = 90;

export const ASTEROID_DAMAGE = 9;
export const FLARE_DAMAGE_PER_SECOND = 6;
export const FLARE_PERIOD_SECONDS = 50;
export const FLARE_WARN_SECONDS = 6;
export const FLARE_ACTIVE_SECONDS = 8;

export const WIN_DATA_NEEDED = 100;

// A site is worth reaching because of what it yields when charted.
// yield: what the first scan/dock harvests. chartData: Data the survey adds.
export const SITES = [
  { id: 'haven', name: 'HAVEN STATION', kind: 'home', x: 2100, y: 1500, radius: 64, color: '#7fd4ff', ring: false, resource: 'Fuel', yield: 0, chartData: 0, blurb: 'Home port. Return here with Data 100+.' },
  { id: 'velkara', name: 'VELKARA-3', kind: 'ice', x: 900, y: 700, radius: 52, color: '#bfe9ff', ring: false, resource: 'Fuel', yield: 40, chartData: 15, blurb: 'Ice moon. Meltwater refines to +40 Fuel.' },
  { id: 'ember', name: 'EMBER PRIME', kind: 'ember', x: 3300, y: 800, radius: 58, color: '#ff7a3c', ring: false, resource: 'Fuel', yield: 30, chartData: 15, blurb: 'Ember world. Thermal vents yield +30 Fuel.' },
  { id: 'jovar', name: 'JOVAR-9', kind: 'gas', x: 3600, y: 2300, radius: 92, color: '#e8b45a', ring: true, resource: 'Fuel', yield: 50, chartData: 15, blurb: 'Gas giant. Scoop hydrogen for +50 Fuel.' },
  { id: 'crystal', name: 'CRYSTAL BELT', kind: 'belt', x: 1300, y: 2300, radius: 70, color: '#c98cff', ring: false, resource: 'Ore', yield: 35, chartData: 15, blurb: 'Crystal asteroid belt. Crack it for +35 Ore.' },
  { id: 'forge', name: 'FORGE ANVIL', kind: 'station', x: 700, y: 1600, radius: 46, color: '#ffb347', ring: false, resource: 'Ore', yield: 30, chartData: 15, blurb: 'Forge station. Salvage plates for +30 Ore.' },
  { id: 'thessal', name: 'THESSAL-2', kind: 'archive', x: 2700, y: 400, radius: 56, color: '#7dffb0', ring: false, resource: 'Data', yield: 30, chartData: 15, blurb: 'Archive world. Ancient beacons hold +30 Data.' },
  { id: 'mirrow', name: 'MIRROW', kind: 'ocean', x: 2900, y: 2600, radius: 60, color: '#4aa8ff', ring: false, resource: 'Data', yield: 25, chartData: 15, blurb: 'Ocean world. Sonar maps add +25 Data.' },
  { id: 'kharon', name: 'KHARON RELIC', kind: 'derelict', x: 600, y: 2600, radius: 48, color: '#d8d8e8', ring: false, resource: 'Relics', yield: 3, chartData: 15, blurb: 'Derelict station. Salvage +3 Relics, +25 Data.' },
];

export const ASTEROID_BELTS = [
  { x: 1300, y: 2300, radius: 260, count: 14 },
  { x: 2100, y: 900, radius: 200, count: 10 },
  { x: 3200, y: 1700, radius: 220, count: 12 },
];

export const STAR = { x: 1500, y: 900, radius: 130 };
