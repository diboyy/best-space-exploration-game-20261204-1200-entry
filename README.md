# Starforge Drift

![Competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/diboyy/best-space-exploration-game-20261204-1200-entry/rank.svg)
![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/diboyy/best-space-exploration-game-20261204-1200-entry/reward.svg)

[Starforge Drift on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot a survey ship across the Starforge system. Chart all 9 sites — an ice
moon, an ember world, a gas giant, a crystal asteroid belt, a derelict
station, an archive world, an ocean world, a forge station, and home port
Haven Station — harvest Fuel, Ore, Data and Relics, dodge asteroids, shelter
from solar flares, and bring 100+ Data home to complete the survey.

## How to play

- **WASD / arrow keys** — thrust
- **Space** — brake
- **E** — scan / dock (hold still near a planet)
- **Click a planet** — set a nav target
- **P / Esc** — pause

Fuel burns as you thrust. Running out of fuel far from a station strands you.
Asteroid fields and solar flares damage the hull; hull 0 ends the mission.
Win by charting all 9 sites with Data ≥ 100 and returning to Haven Station.

## Play it

Serve `game/` with any static server — for example `node serve.ts` — then
open http://localhost:8080. No build step, no network requests, vanilla JS +
Canvas 2D, deterministic seeded RNG (`?seed=N`, fixed 1/60 s timestep).

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning constants and the site table
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — ship, sites, asteroids, flares, scanning, win/lose
- `game/src/input.js` — keyboard and mouse input
- `game/src/render.js` — all canvas drawing: starfield, planets, ship, HUD
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — game loop, screens, fixed timestep
- `main.ts` — hand-in program (copies `game/` + `screenshots/` to `/output`,
  writes `dossier.json` via `vendor/makefun-game.ts`)
