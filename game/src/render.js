// Starforge Drift — all canvas drawing: starfield, planets, ship, HUD.
// One clear job: paint the world and every screen from state. No game logic.
import { FLARE_ACTIVE_SECONDS, SCAN_RANGE, SCAN_SECONDS, STAR, VIEW_HEIGHT, VIEW_WIDTH, WIN_DATA_NEEDED, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { chartedCount, currentObjective, formatClock } from './world.js';

function drawNebula(ctx, world) {
  for (const neb of world.nebulas) {
    const sx = neb.x - world.camera.x;
    const sy = neb.y - world.camera.y;
    if (sx < -neb.radius || sx > VIEW_WIDTH + neb.radius || sy < -neb.radius || sy > VIEW_HEIGHT + neb.radius) continue;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.radius);
    grad.addColorStop(0, `${neb.color}55`);
    grad.addColorStop(1, '#00000000');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - neb.radius, sy - neb.radius, neb.radius * 2, neb.radius * 2);
  }
}

function drawStars(ctx, world) {
  for (const star of world.stars) {
    const sx = star.x - world.camera.x;
    const sy = star.y - world.camera.y;
    if (sx < 0 || sx > VIEW_WIDTH || sy < 0 || sy > VIEW_HEIGHT) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(world.timeSeconds * 1.7 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world) {
  const sx = STAR.x - world.camera.x;
  const sy = STAR.y - world.camera.y;
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, STAR.radius * 2.4);
  const flare = world.flareState === 'active';
  grad.addColorStop(0, flare ? '#fff6c8' : '#ffe9a8');
  grad.addColorStop(0.35, flare ? '#ffb347' : '#ff9a3c');
  grad.addColorStop(1, '#00000000');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STARFORGE SUN', sx, sy + STAR.radius + 22);
}

function drawPlanet(ctx, world, site) {
  const sx = site.x - world.camera.x;
  const sy = site.y - world.camera.y;
  if (sx < -160 || sx > VIEW_WIDTH + 160 || sy < -160 || sy > VIEW_HEIGHT + 160) return;
  if (site.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = '#e8b45a88';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const grad = ctx.createRadialGradient(sx - site.radius * 0.35, sy - site.radius * 0.35, site.radius * 0.1, sx, sy, site.radius);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, site.color);
  grad.addColorStop(1, '#0a0a18');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius, 0, Math.PI * 2);
  ctx.fill();
  if (site.kind === 'belt') {
    ctx.fillStyle = '#e8d8ff';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + world.timeSeconds * 0.1;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * site.radius * 0.7, sy + Math.sin(a) * site.radius * 0.7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.kind === 'derelict' || site.kind === 'station') {
    ctx.strokeStyle = '#ffffffcc';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx - site.radius * 0.55, sy - 6, site.radius * 1.1, 12);
    ctx.beginPath();
    ctx.moveTo(sx, sy - site.radius * 0.55);
    ctx.lineTo(sx, sy + site.radius * 0.55);
    ctx.stroke();
  }
  if (site.kind === 'ice' || site.kind === 'ocean') {
    ctx.strokeStyle = '#ffffff66';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius * 0.62, 0.4, 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius * 0.8, 3.4, 5.2);
    ctx.stroke();
  }
  ctx.strokeStyle = site.charted ? '#7dffb0' : '#ffffff88';
  ctx.lineWidth = site.charted ? 3 : 2;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(site.name, sx, sy - site.radius - 14);
  ctx.font = '13px monospace';
  ctx.fillStyle = site.charted ? '#7dffb0' : '#ffd76a';
  if (world.scanTarget !== site) {
    const label = site.id === 'haven'
      ? 'HOME — dock to refuel'
      : site.charted ? `✓ CHARTED — ${site.resource}` : `? ${site.resource} — press E to scan`;
    ctx.fillText(label, sx, sy + site.radius + 22);
  }
}

function drawAsteroids(ctx, world) {
  for (const rock of world.asteroids) {
    const sx = rock.x - world.camera.x;
    const sy = rock.y - world.camera.y;
    if (sx < -40 || sx > VIEW_WIDTH + 40 || sy < -40 || sy > VIEW_HEIGHT + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.fillStyle = `rgb(${rock.shade},${rock.shade - 12},${rock.shade - 20})`;
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
    ctx.lineTo(rock.radius, rock.radius * 0.4);
    ctx.lineTo(rock.radius * 0.2, rock.radius);
    ctx.lineTo(-rock.radius * 0.7, rock.radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const sx = ship.x - world.camera.x;
  const sy = ship.y - world.camera.y;
  if (world.navTarget) {
    const target = world.navTarget;
    ctx.strokeStyle = '#7fd4ff88';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(target.x - world.camera.x, target.y - world.camera.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (ship.thrusting) {
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 42);
    grad.addColorStop(0, '#ffcf5a88');
    grad.addColorStop(1, '#00000000');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 42, 0, Math.PI * 2);
    ctx.fill();
    const backX = sx - Math.cos(ship.angle) * 20;
    const backY = sy - Math.sin(ship.angle) * 20;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(backX, backY);
    ctx.lineTo(backX - Math.cos(ship.angle) * 26 + Math.sin(ship.angle) * 7, backY - Math.sin(ship.angle) * 26 - Math.cos(ship.angle) * 7);
    ctx.lineTo(backX - Math.cos(ship.angle) * 26 - Math.sin(ship.angle) * 7, backY - Math.sin(ship.angle) * 26 + Math.cos(ship.angle) * 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.fillStyle = '#e8ecff';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4aa8ff';
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (world.scanTarget) {
    const progress = 1 - world.scanSecondsLeft / SCAN_SECONDS;
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`SCANNING ${world.scanTarget.name}…`, sx, sy + 48);
  }
}

function drawScanHint(ctx, world) {
  if (world.scanTarget) return;
  const near = world.sites.find((site) => {
    const dist = Math.hypot(site.x - world.ship.x, site.y - world.ship.y) - site.radius;
    return dist < SCAN_RANGE;
  });
  if (!near) return;
  const sx = near.x - world.camera.x;
  const sy = near.y - world.camera.y;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(`PRESS E TO ${near.id === 'haven' ? 'DOCK & REFUEL' : 'SCAN ' + near.name}`, sx, sy - near.radius - 34);
}

function drawFlareBanner(ctx, world) {
  if (world.flareState === 'calm') return;
  const active = world.flareState === 'active';
  ctx.fillStyle = active ? '#ff3b30dd' : '#ff9a3cdd';
  ctx.fillRect(VIEW_WIDTH / 2 - 260, 118, 520, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    active ? '⚠ SOLAR FLARE — SHELTER NEAR A PLANET!' : `⚠ SOLAR FLARE IN ${Math.ceil(world.flareSecondsLeft)}s — FIND SHELTER`,
    VIEW_WIDTH / 2, 141,
  );
}

function drawHud(ctx, world) {
  ctx.fillStyle = '#0b1026ee';
  ctx.fillRect(0, 0, VIEW_WIDTH, 76);
  ctx.fillStyle = '#2a3560';
  ctx.fillRect(0, 76, VIEW_WIDTH, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('STARFORGE DRIFT', 16, 28);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#9fb4ff';
  ctx.fillText(`T+${formatClock(world.timeSeconds)}  •  SEED ${world.seed}`, 16, 52);
  const fuelW = 170;
  const fuelX = 260;
  ctx.fillStyle = '#1c2447';
  ctx.fillRect(fuelX, 18, fuelW, 20);
  ctx.fillStyle = world.fuel < 20 ? '#ff3b30' : '#ffb347';
  ctx.fillRect(fuelX, 18, fuelW * (world.fuel / 100), 20);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(fuelX, 18, fuelW, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`FUEL ${Math.floor(world.fuel)}`, fuelX, 56);
  const hullX = 470;
  ctx.fillStyle = '#1c2447';
  ctx.fillRect(hullX, 18, fuelW, 20);
  ctx.fillStyle = world.hull < 30 ? '#ff3b30' : '#7dffb0';
  ctx.fillRect(hullX, 18, fuelW * (world.hull / 100), 20);
  ctx.strokeStyle = '#ffffff';
  ctx.strokeRect(hullX, 18, fuelW, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HULL ${Math.floor(world.hull)}%`, hullX, 56);
  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`⬡ ${world.credits} CR`, 680, 26);
  ctx.fillStyle = '#c98cff';
  ctx.fillText(`◆ ORE ${world.ore}`, 680, 52);
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(`▣ DATA ${Math.floor(world.data)}/${WIN_DATA_NEEDED}`, 850, 26);
  ctx.fillStyle = '#d8d8e8';
  ctx.fillText(`✦ RELICS ${world.relics}`, 850, 52);
  ctx.fillStyle = '#9fb4ff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`SITES ${chartedCount(world)}/9`, 1050, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px monospace';
  ctx.fillText('P = PAUSE', 1050, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`OBJECTIVE: ${currentObjective(world)}`, VIEW_WIDTH / 2, 100);
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, world) {
  const mapW = 220;
  const mapH = 158;
  const mapX = VIEW_WIDTH - mapW - 16;
  const mapY = VIEW_HEIGHT - mapH - 16;
  ctx.fillStyle = '#0b1026dd';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = '#2a3560';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('STAR MAP', mapX + 8, mapY + 16);
  const scaleX = mapW / WORLD_WIDTH;
  const scaleY = mapH / WORLD_HEIGHT;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(mapX + STAR.x * scaleX, mapY + STAR.y * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const site of world.sites) {
    ctx.fillStyle = site.charted ? '#7dffb0' : site.color;
    ctx.beginPath();
    ctx.arc(mapX + site.x * scaleX, mapY + site.y * scaleY, site.id === 'haven' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    mapX + world.camera.x * scaleX, mapY + world.camera.y * scaleY,
    (VIEW_WIDTH * scaleX), (VIEW_HEIGHT * scaleY),
  );
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + world.ship.x * scaleX, mapY + world.ship.y * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLog(ctx, world) {
  const logW = 430;
  const logH = 158;
  const logX = 16;
  const logY = VIEW_HEIGHT - logH - 16;
  ctx.fillStyle = '#0b1026dd';
  ctx.fillRect(logX, logY, logW, logH);
  ctx.strokeStyle = '#2a3560';
  ctx.lineWidth = 2;
  ctx.strokeRect(logX, logY, logW, logH);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('DISCOVERY LOG', logX + 10, logY + 18);
  ctx.font = '12px monospace';
  const entries = world.log.slice(-6);
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffffff' : '#9fb4ff';
    ctx.fillText(`[${entry.time}] ${entry.text}`, logX + 10, logY + 40 + i * 19, logW - 20);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#9fb4ff';
    ctx.fillText('No discoveries yet — fly to a planet and press E.', logX + 10, logY + 40);
  }
}

function drawControlsHint(ctx) {
  ctx.fillStyle = '#ffffffaa';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / ARROWS thrust  •  SPACE brake  •  E scan / dock  •  CLICK a planet to set a nav target', VIEW_WIDTH / 2, VIEW_HEIGHT - 4);
  ctx.textAlign = 'left';
}

export function drawWorld(ctx, world, showHud = true) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawNebula(ctx, world);
  drawStars(ctx, world);
  drawStar(ctx, world);
  for (const site of world.sites) drawPlanet(ctx, world, site);
  drawAsteroids(ctx, world);
  drawShip(ctx, world);
  drawScanHint(ctx, world);
  if (!showHud) return;
  drawHud(ctx, world);
  drawFlareBanner(ctx, world);
  drawMinimap(ctx, world);
  drawLog(ctx, world);
  drawControlsHint(ctx);
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = '#0b1026f2';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, world) {
  drawWorld(ctx, world, false);
  ctx.fillStyle = '#05070fcc';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawPanel(ctx, 290, 130, 700, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 56px monospace';
  ctx.fillText('STARFORGE', 640, 220);
  ctx.fillText('DRIFT', 640, 285);
  ctx.fillStyle = '#7fd4ff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('A SURVEY OF NINE WORLDS', 640, 325);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText('Pilot the survey ship. Chart all 9 sites, gather 100 Data,', 640, 370);
  ctx.fillText('then bring the survey home to Haven Station.', 640, 395);
  ctx.fillStyle = '#9fb4ff';
  ctx.font = '14px monospace';
  ctx.fillText('WASD thrust  •  SPACE brake  •  E scan / dock  •  CLICK planet to navigate', 640, 435);
  ctx.fillText('Watch your Fuel. Dodge asteroids. Shelter from solar flares.', 640, 458);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', 640, 515);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = '#05070fb8';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawPanel(ctx, 440, 250, 400, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('PAUSED', 640, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText('Press P or Esc to resume', 640, 375);
  ctx.fillText('Press Enter to restart the survey', 640, 405);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, world) {
  drawWorld(ctx, world);
  ctx.fillStyle = '#05070fd9';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const won = world.outcome === 'win';
  drawPanel(ctx, 290, 90, 700, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dffb0' : '#ff6b5e';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'MISSION FAILED', 640, 165);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText(world.outcomeReason, 640, 200);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('— SURVEY TOTALS —', 640, 250);
  ctx.font = '18px monospace';
  ctx.fillStyle = '#ffffff';
  const rows = [
    `Sites charted: ${chartedCount(world)} / 9`,
    `Data gathered: ${Math.floor(world.data)}`,
    `Ore mined: ${world.ore}   •   Relics salvaged: ${world.relics}`,
    `Credits earned: ${world.credits}`,
    `Fuel left: ${Math.floor(world.fuel)}   •   Hull: ${Math.floor(world.hull)}%`,
    `Mission time: ${formatClock(world.timeSeconds)}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 640, 285 + i * 28));
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('— DISCOVERY LOG —', 640, 470);
  ctx.font = '13px monospace';
  const entries = world.log.slice(-5);
  entries.forEach((entry, i) => {
    ctx.fillStyle = '#9fb4ff';
    ctx.fillText(`[${entry.time}] ${entry.text}`, 640, 495 + i * 20);
  });
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', 640, 610);
  ctx.textAlign = 'left';
}
