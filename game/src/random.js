// Starforge Drift — deterministic seeded random numbers.
// One clear job: every die roll in the game comes from here, so the same
// seed always builds the same star map. Seeded only; no wall-clock calls.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rangeRandom(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickRandom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
