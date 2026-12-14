// Rendering LUMEN TIDE: a dusk cross-section of the sea. The top 22% is sky
// and a lantern boat; below, the water darkens through reef, wreck and abyss
// as the camera follows the hook down. All HUD lives at the edges so the
// middle of the frame belongs to the water, the line and the fish.
import { VIEW_W, VIEW_H, SURFACE_Y, PX_PER_M, BOAT_X, ROD_TIP, UPGRADES, MAX_LEVEL, TELEGRAPH_TIME, PARRY_WINDOW, lineLength, lureRadius, codexCount, upgradeCost, depthLabel } from './world.js';
import { SPECIES, ZONES, zoneAt } from './fish.js';
import { drawFish, drawSilhouette } from './fishart.js';

export const DOCK_H = 76;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function depthToY(game, depth) {
  return SURFACE_Y + (depth - game.camDepth) * PX_PER_M;
}
export function dockButtons() {
  const buttons = [];
  const w = 252, gap = 14, total = w * 3 + gap * 2 + 150 + gap;
  let x = (VIEW_W - total) / 2;
  for (const up of UPGRADES) {
    buttons.push({ id: up.id, x, y: VIEW_H - DOCK_H + 10, w, h: DOCK_H - 20 });
    x += w + gap;
  }
  buttons.push({ id: 'codex', x, y: VIEW_H - DOCK_H + 10, w: 150, h: DOCK_H - 20 });
  return buttons;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return [0, 1, 2].map((i) => Math.round(lerp(c1[i], c2[i], t)));
}
function rgb(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
// Water colour by absolute depth: reef teal -> wreck indigo -> abyss black.
function waterColor(depth) {
  const stops = [
    [0, [38, 150, 168]], [40, [18, 92, 140]], [100, [10, 38, 84]], [170, [4, 10, 34]], [240, [2, 4, 18]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (depth <= stops[i][0]) {
      const t = (depth - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return mixColor(stops[i - 1][1], stops[i][1], t);
    }
  }
  return stops[stops.length - 1][1];
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(8,14,34,0.78)') {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eaf6ff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(2,6,18,0.55)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawSky(ctx, game) {
  const surfaceY = depthToY(game, 0);
  if (surfaceY < -40) return;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, surfaceY));
  sky.addColorStop(0, '#131a3e');
  sky.addColorStop(0.45, '#3a2a63');
  sky.addColorStop(0.78, '#a34a6b');
  sky.addColorStop(1, '#f2995c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, Math.max(0, surfaceY));
  // Stars fading toward the horizon, a low moon, far island silhouettes.
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173.3) % VIEW_W, sy = (i * 61.7) % Math.max(10, surfaceY * 0.72);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 0.7 + i * 1.7));
    ctx.fillStyle = `rgba(255,250,230,${0.75 * tw * (1 - sy / (surfaceY + 1))})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  const moonX = 1085, moonY = Math.min(74, surfaceY - 60);
  const mg = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 66);
  mg.addColorStop(0, 'rgba(255,246,214,0.9)'); mg.addColorStop(0.35, 'rgba(255,238,196,0.28)'); mg.addColorStop(1, 'rgba(255,238,196,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(moonX, moonY, 66, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(moonX, moonY, 21, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(214,196,150,0.7)';
  ctx.beginPath(); ctx.arc(moonX - 7, moonY - 4, 4.5, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(moonX + 6, moonY + 8, 3.4, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(24,20,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, surfaceY);
  ctx.quadraticCurveTo(150, surfaceY - 44, 330, surfaceY - 6);
  ctx.quadraticCurveTo(520, surfaceY - 26, 700, surfaceY);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(880, surfaceY);
  ctx.quadraticCurveTo(1060, surfaceY - 34, VIEW_W, surfaceY - 4);
  ctx.lineTo(VIEW_W, surfaceY);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, game) {
  const surfaceY = depthToY(game, 0);
  const top = Math.max(0, surfaceY);
  const grad = ctx.createLinearGradient(0, top, 0, VIEW_H);
  const topDepth = game.camDepth + Math.max(0, (top - SURFACE_Y) / PX_PER_M);
  const botDepth = game.camDepth + (VIEW_H - SURFACE_Y) / PX_PER_M;
  grad.addColorStop(0, rgb(waterColor(Math.max(0, topDepth))));
  grad.addColorStop(0.5, rgb(waterColor((topDepth + botDepth) / 2)));
  grad.addColorStop(1, rgb(waterColor(botDepth)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, VIEW_W, VIEW_H - top);

  // God rays slanting from the surface while the light still reaches.
  const light = Math.max(0, 1 - game.camDepth / 95);
  if (light > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const rx = 120 + i * 205 + Math.sin(game.time * 0.22 + i * 2.1) * 26;
      const wTop = 34 + (i % 3) * 22, len = 430 * light + 90;
      const rg = ctx.createLinearGradient(rx, top, rx + 120, top + len);
      rg.addColorStop(0, `rgba(255,214,150,${0.10 * light})`);
      rg.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - wTop, top); ctx.lineTo(rx + wTop, top);
      ctx.lineTo(rx + 120 + wTop * 1.9, top + len); ctx.lineTo(rx + 120 - wTop * 1.9, top + len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Caustics: a procedural web of light dancing through the shallows.
  const caustic = Math.max(0, 1 - game.camDepth / 70);
  if (caustic > 0.03) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    for (let i = 0; i < 84; i++) {
      const depth = 2 + (i * 7.31) % 52;
      const y = depthToY(game, depth) + Math.sin(game.time * 1.4 + i * 1.7) * 5;
      if (y < top + 4 || y > VIEW_H - DOCK_H) continue;
      const x = ((i * 137.5 + Math.sin(game.time * 0.9 + i * 2.3) * 22) % (VIEW_W + 80)) - 40;
      const r = 16 + (i % 5) * 7 + Math.sin(game.time * 2 + i) * 3;
      const fade = caustic * Math.max(0, 1 - depth / 58);
      ctx.strokeStyle = `rgba(185,242,255,${0.13 * fade})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.34, Math.sin(i * 1.3) * 0.35, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,226,170,${0.08 * fade})`;
      ctx.beginPath();
      ctx.ellipse(x + r * 0.4, y + 5, r * 0.62, r * 0.22, -0.2, Math.PI + 0.3, 6.0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Drifting plankton motes; in the abyss they become the stars of the deep.
  for (const p of game.plankton) {
    const y = depthToY(game, p.depth);
    if (y < top || y > VIEW_H) continue;
    const deep = Math.min(1, Math.max(0, (p.depth - 70) / 60));
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 1.3 + p.phase));
    ctx.fillStyle = deep > 0.5
      ? `rgba(140,240,255,${0.75 * tw})`
      : `rgba(220,245,255,${0.32 * tw})`;
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(game.time * 0.4 + p.phase) * 9, y, p.r * (0.7 + deep * 0.7), 0, 6.283);
    ctx.fill();
  }

  drawParallax(ctx, game, top);
  drawScenery(ctx, game, top);
  for (let i = 0; i < 8; i++) {
    const sp = SPECIES[(i * 2 + 1) % SPECIES.length];
    const sx = ((i * 263 + game.time * (9 + i * 2.4)) % 1520) - 120;
    const sy = SURFACE_Y + (16 + i * 24 - game.camDepth * 0.55) * PX_PER_M;
    if (sy < top + 16 || sy > VIEW_H - DOCK_H) continue;
    drawSilhouette(ctx, sp, sx, sy, 1.5, 'rgba(8,20,48,0.35)');
  }

  // Surface waves: two sine layers with foam crests and the lantern's glitter.
  if (surfaceY > -30) {
    for (const [amp, speed, color, dy] of [[5, 1.6, 'rgba(120,220,235,0.5)', 0], [3.4, 2.3, 'rgba(230,250,255,0.75)', 3]]) {
      ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let x = 0; x <= VIEW_W; x += 14) {
        const y = surfaceY + dy + Math.sin(x * 0.021 + game.time * speed) * amp + Math.sin(x * 0.047 - game.time * speed * 1.4) * amp * 0.45;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Bright meniscus line where sky meets sea.
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 14) {
      const y = surfaceY - 1.5 + Math.sin(x * 0.021 + game.time * 1.6) * 4.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // The stern lantern's broken reflection, shimmering down from the hull.
    for (let i = 0; i < 17; i++) {
      const gy = surfaceY + 7 + i * 8.5;
      const spread = 13 + i * 2.6;
      const gx = BOAT_X - 96 + Math.sin(game.time * 2.6 + i * 1.9) * (4 + i * 0.9);
      ctx.fillStyle = `rgba(255,196,110,${Math.max(0, 0.32 - i * 0.017)})`;
      ctx.fillRect(gx - spread / 2, gy, spread, 3);
    }
    for (let i = 0; i < 26; i++) {
      const gy = surfaceY + 8 + i * 7;
      const spread = 12 + i * 4.5;
      const gx = BOAT_X + 118 + Math.sin(game.time * 2.2 + i * 2.7) * spread * 0.55;
      ctx.fillStyle = `rgba(255,196,110,${0.34 - i * 0.011})`;
      ctx.fillRect(gx - spread / 2, gy, spread, 2.6);
    }
    ctx.restore();
  }
}

// Two low-contrast parallax layers per zone behind the near scenery, so the
// cross-section has depth: coral arches and rock spires on the reef, a far
// wreck and kelp wall in the middle layer, trench walls in the abyss.
function parallaxY(game, depth, factor) {
  return SURFACE_Y + (depth - game.camDepth * factor) * PX_PER_M;
}
function drawParallax(ctx, game, top) {
  const cam = game.camDepth;
  const t = game.time;
  // Reef: far coral arches (0.45) + mid rock spires (0.7).
  const reefA = Math.max(0, 1 - Math.max(0, cam - 34) / 30);
  if (reefA > 0.02) {
    const archY = parallaxY(game, 40, 0.45);
    ctx.strokeStyle = `rgba(9,58,82,${0.42 * reefA})`;
    ctx.lineCap = 'round';
    for (const [ax, r, w] of [[210, 210, 34], [640, 260, 42], [1080, 190, 30]]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(ax, archY + 90, r, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    const spireY = parallaxY(game, 41, 0.7);
    ctx.fillStyle = `rgba(11,68,94,${0.45 * reefA})`;
    for (let i = 0; i < 7; i++) {
      const sx = 60 + i * 190 + (i % 3) * 36;
      const h = 90 + (i % 4) * 44;
      ctx.beginPath();
      ctx.moveTo(sx - 44, spireY + 70);
      ctx.quadraticCurveTo(sx - 12, spireY + 70 - h, sx + 4, spireY + 58 - h);
      ctx.quadraticCurveTo(sx + 20, spireY + 70 - h * 0.7, sx + 46, spireY + 70);
      ctx.closePath(); ctx.fill();
    }
  }
  // Wreck layer: a far sister-ship silhouette (0.5) + kelp wall (0.72).
  const wreckA = Math.min(1, Math.max(0, (cam - 8) / 30)) * Math.max(0, 1 - Math.max(0, cam - 105) / 35);
  if (wreckA > 0.02) {
    const shipY = parallaxY(game, 86, 0.5);
    ctx.save();
    ctx.translate(300, shipY);
    ctx.rotate(-0.045);
    ctx.fillStyle = `rgba(7,16,40,${0.55 * wreckA})`;
    ctx.beginPath();
    ctx.moveTo(-260, 26); ctx.lineTo(240, 26); ctx.lineTo(185, 88); ctx.lineTo(-195, 88);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-120, -190, 10, 218);
    ctx.fillRect(90, -150, 9, 178);
    ctx.fillRect(-185, -140, 140, 7);
    ctx.beginPath();
    ctx.moveTo(-114, -186); ctx.lineTo(-30, -60); ctx.lineTo(-114, -52);
    ctx.closePath();
    ctx.fillStyle = `rgba(40,54,88,${0.5 * wreckA})`; ctx.fill();
    ctx.restore();
    const kelpY = parallaxY(game, 90, 0.72);
    ctx.strokeStyle = `rgba(16,86,64,${0.42 * wreckA})`;
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const kx = 30 + i * 152 + (i % 2) * 44;
      const sway = Math.sin(t * 0.7 + i * 1.6) * 26;
      ctx.beginPath();
      ctx.moveTo(kx, kelpY + 120);
      ctx.quadraticCurveTo(kx + sway, kelpY - 60, kx + sway * 1.8, kelpY - 210 - (i % 3) * 40);
      ctx.stroke();
    }
  }
  // Abyss: trench walls closing in from both edges (0.55) + rock teeth (0.75).
  const abyssA = Math.min(1, Math.max(0, (cam - 62) / 36));
  if (abyssA > 0.02) {
    const wallY = parallaxY(game, 150, 0.55);
    ctx.fillStyle = `rgba(3,5,18,${0.72 * abyssA})`;
    for (const side of [0, 1]) {
      ctx.beginPath();
      const edge = side ? VIEW_W : 0;
      const dir = side ? -1 : 1;
      ctx.moveTo(edge, top - 40);
      for (let i = 0; i <= 6; i++) {
        const yy = top - 40 + i * ((VIEW_H - top + 80) / 6);
        const inset = 60 + ((i * 53 + side * 31) % 90) + Math.sin(wallY * 0.01 + i) * 14;
        ctx.lineTo(edge + dir * inset, yy);
      }
      ctx.lineTo(edge, VIEW_H + 40);
      ctx.closePath(); ctx.fill();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {
      const side = i % 2;
      const gx = side ? VIEW_W - 24 - (i * 37) % 110 : 24 + (i * 41) % 110;
      const gy = top + ((i * 97.3 + wallY * 0.4) % Math.max(60, VIEW_H - top));
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + i * 2.1));
      ctx.fillStyle = `rgba(110,240,220,${0.5 * tw * abyssA})`;
      ctx.beginPath(); ctx.arc(gx, gy, 2.8, 0, 6.283); ctx.fill();
    }
    ctx.restore();
    const teethY = parallaxY(game, 196, 0.75);
    ctx.fillStyle = `rgba(5,8,24,${0.8 * abyssA})`;
    for (let i = 0; i < 8; i++) {
      const tx = 90 + i * 160 + (i % 3) * 30;
      const h = 70 + (i % 4) * 38;
      ctx.beginPath();
      ctx.moveTo(tx - 34, teethY + 90);
      ctx.lineTo(tx, teethY + 90 - h);
      ctx.lineTo(tx + 34, teethY + 90);
      ctx.closePath(); ctx.fill();
    }
  }
}

// Layer scenery: coral gardens, a wreck in the kelp, abyssal rock teeth.
function drawScenery(ctx, game, top) {
  const t = game.time;
  // Coral silhouettes anchored near 38 m.
  const coralY = depthToY(game, 40);
  if (coralY > top - 60 && coralY < VIEW_H + 160) {
    for (let i = 0; i < 9; i++) {
      const cx = 40 + i * 150 + (i % 3) * 34;
      const h = 52 + (i % 4) * 26;
      ctx.fillStyle = i % 2 ? 'rgba(214,84,120,0.55)' : 'rgba(240,122,80,0.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 34, coralY + 66);
      ctx.quadraticCurveTo(cx - 20, coralY + 66 - h, cx - 6, coralY + 40 - h * 0.4);
      ctx.quadraticCurveTo(cx + 2, coralY + 66 - h * 1.15, cx + 12, coralY + 44 - h * 0.5);
      ctx.quadraticCurveTo(cx + 26, coralY + 66 - h * 0.8, cx + 36, coralY + 66);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,120,0.65)';
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.arc(cx - 16 + j * 11, coralY + 52 - h * (0.35 + j * 0.14), 4.4, 0, 6.283);
        ctx.fill();
      }
    }
  }
  // The wreck: hull, mast and kelp strands around 78 m.
  const wreckY = depthToY(game, 82);
  if (wreckY > top - 220 && wreckY < VIEW_H + 120) {
    ctx.save();
    ctx.translate(950, wreckY);
    ctx.rotate(0.06);
    ctx.fillStyle = 'rgba(10,16,34,0.82)';
    ctx.beginPath();
    ctx.moveTo(-230, 30); ctx.lineTo(210, 30); ctx.lineTo(160, 92); ctx.lineTo(-170, 92);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-14, -168, 11, 200);
    ctx.fillRect(-86, -128, 150, 8);
    ctx.beginPath();
    ctx.moveTo(-8, -164); ctx.lineTo(66, -40); ctx.lineTo(-8, -34);
    ctx.closePath();
    ctx.fillStyle = 'rgba(52,64,96,0.55)'; ctx.fill();
    ctx.fillStyle = 'rgba(255,205,120,0.75)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(-150 + i * 72, 58, 9, 0, 6.283); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(30,130,92,0.6)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const kx = 60 + i * 158 + (i % 2) * 40;
      const sway = Math.sin(t * 0.9 + i * 1.8) * 20;
      ctx.beginPath();
      ctx.moveTo(kx, wreckY + 110);
      ctx.quadraticCurveTo(kx + sway, wreckY - 30, kx + sway * 1.7, wreckY - 150 - (i % 3) * 36);
      ctx.stroke();
    }
  }
  // Abyssal floor teeth below 225 m.
  const floorY = depthToY(game, 228);
  if (floorY < VIEW_H + 80) {
    ctx.fillStyle = 'rgba(6,8,22,0.95)';
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 80) {
      ctx.lineTo(x + 40, floorY - 26 - ((x * 37) % 53));
      ctx.lineTo(x + 80, floorY + 8);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const gx = (i * 197.3) % VIEW_W;
      const gy = floorY + 16 + (i % 4) * 15;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i * 2.3));
      ctx.fillStyle = `rgba(110,240,220,${0.5 * tw})`;
      ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
}

function drawBoat(ctx, game) {
  const surfaceY = depthToY(game, 0);
  if (surfaceY < -120) return;
  const bob = Math.sin(game.time * 1.35) * 4;
  const tilt = Math.sin(game.time * 1.1) * 0.022;
  const y = surfaceY + bob;
  ctx.save();
  ctx.translate(BOAT_X, y);
  ctx.rotate(tilt);
  // Hull with a warm rim from the lantern.
  ctx.fillStyle = '#1b1633';
  ctx.beginPath();
  ctx.moveTo(-118, -16); ctx.lineTo(126, -16); ctx.lineTo(88, 26); ctx.lineTo(-78, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a52';
  ctx.fillRect(-118, -22, 244, 9);
  ctx.fillStyle = '#f2995c';
  ctx.fillRect(-118, -14, 244, 3);
  // Mast, furled sail, pennant.
  ctx.fillStyle = '#241c40';
  ctx.fillRect(-46, -128, 7, 112);
  ctx.beginPath();
  ctx.moveTo(-42, -124); ctx.lineTo(28, -30); ctx.lineTo(-42, -30);
  ctx.closePath();
  ctx.fillStyle = 'rgba(240,225,200,0.9)'; ctx.fill();
  ctx.fillStyle = '#ff5e8a';
  ctx.beginPath();
  const flap = Math.sin(game.time * 5) * 5;
  ctx.moveTo(-42, -128); ctx.lineTo(-8, -120 + flap * 0.4); ctx.lineTo(-42, -112);
  ctx.closePath(); ctx.fill();
  // The angler: silhouette, hat, rod bent toward the water.
  const fight = game.state === 'fight';
  const bend = fight ? Math.min(46, 12 + game.fight.tension * 0.36) : game.state === 'dive' ? 14 : 4;
  ctx.strokeStyle = '#c65b2e'; ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(38, -18); ctx.lineTo(44, -58); ctx.stroke();
  ctx.fillStyle = '#120e26';
  ctx.beginPath(); ctx.arc(46, -72, 13, 0, 6.283); ctx.fill();
  ctx.fillRect(26, -82, 42, 6);
  ctx.fillRect(36, -94, 22, 13);
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(44, -52); ctx.lineTo(78, -44); ctx.stroke();
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(66, -48);
  ctx.quadraticCurveTo(112, -88 - bend * 0.4, ROD_TIP.x - BOAT_X, ROD_TIP.y - surfaceY + bend * 0.55);
  ctx.stroke();
  // Lantern at the stern: the warm heart of the scene.
  const lx = -96, ly = -58 + Math.sin(game.time * 1.8) * 3;
  ctx.strokeStyle = '#120e26'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-96, -16); ctx.lineTo(-96, ly - 14); ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 92);
  lg.addColorStop(0, 'rgba(255,220,150,0.95)');
  lg.addColorStop(0.22, 'rgba(255,180,90,0.42)');
  lg.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lx, ly, 92, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2a1e10';
  roundRect(ctx, lx - 10, ly - 14, 20, 27, 5); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, lx - 6.5, ly - 10, 13, 19, 4); ctx.fill();
  ctx.restore();
  // The caught fish flopping in the boat during the catch card.
  if (game.state === 'caught' && game.lastCatch) {
    const flop = Math.abs(Math.sin(game.stateTime * 7)) * 16;
    drawFish(ctx, game.lastCatch.sp, BOAT_X + 150, surfaceY - 26 - flop, 1, 0.85, game.time * 3, {
      tilt: Math.sin(game.stateTime * 7) * 0.35, shiny: game.lastCatch.shiny,
    });
  }
}

function drawHazards(ctx, game) {
  for (const h of game.hazards) {
    const y = depthToY(game, h.depth + Math.sin(h.phase * 0.8) * 0.7);
    if (y < -70 || y > VIEW_H + 70) continue;
    if (h.kind === 'jelly') {
      const pulse = 1 + Math.sin(h.phase * 2.6) * 0.1;
      ctx.save(); ctx.translate(h.x, y); ctx.scale(pulse, 1 / pulse);
      const g = ctx.createRadialGradient(0, -8, 3, 0, 0, 44);
      g.addColorStop(0, 'rgba(255,205,240,0.95)');
      g.addColorStop(0.6, 'rgba(255,130,210,0.55)');
      g.addColorStop(1, 'rgba(255,130,210,0.08)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 30, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,160,225,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const tx = -22 + i * 9;
        ctx.beginPath();
        ctx.moveTo(tx, 2);
        ctx.quadraticCurveTo(tx + Math.sin(h.phase * 3 + i) * 7, 24, tx + Math.sin(h.phase * 3.4 + i * 1.4) * 10, 46);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(h.x, y); ctx.rotate(Math.sin(h.phase * 0.6) * 0.24);
      ctx.fillStyle = '#6e5136';
      roundRect(ctx, -21, -27, 42, 54, 9); ctx.fill();
      ctx.fillStyle = '#8a6a48';
      ctx.fillRect(-21, -10, 42, 6); ctx.fillRect(-21, 10, 42, 6);
      ctx.strokeStyle = 'rgba(30,20,10,0.8)'; ctx.lineWidth = 3;
      roundRect(ctx, -21, -27, 42, 54, 9); ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,170,0.85)';
      ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✕', 0, 0);
      ctx.restore();
    }
  }
  // Bubble-stream vents.
  for (const b of game.bubbles) {
    const y = depthToY(game, b.depth + 7);
    if (y < -40 || y > VIEW_H + 40) continue;
    ctx.fillStyle = 'rgba(20,30,54,0.8)';
    ctx.beginPath(); ctx.ellipse(b.x, y, 34, 13, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(150,230,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(b.x, y, 34, 13, 0, 0, 6.283); ctx.stroke();
  }
}

function drawLineAndHook(ctx, game) {
  if (game.state === 'idle' || game.state === 'caught' || game.state === 'lost') return;
  const hook = game.hook;
  const hx = hook.x, hy = depthToY(game, hook.depth);
  const tension = game.state === 'fight' && game.fight ? game.fight.tension : 12;
  const danger = tension > 85;
  const flash = danger && Math.sin(game.time * 18) > 0;
  const color = flash ? '#ff2e2e' : tension > 62 ? '#ffb03a' : tension > 38 ? '#ffe9b0' : 'rgba(240,250,255,0.92)';
  const sag = Math.max(4, 46 - tension * 0.42);
  const jx = danger ? (Math.sin(game.time * 47) * 2.4) : 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = danger ? 3.4 : 2.4;
  ctx.beginPath();
  const rodY = depthToY(game, 0) + (ROD_TIP.y - SURFACE_Y) + (game.state === 'fight' ? Math.min(26, tension * 0.24) : 6);
  ctx.moveTo(ROD_TIP.x, rodY);
  ctx.quadraticCurveTo((ROD_TIP.x + hx) / 2 + jx, (rodY + hy) / 2 + sag, hx, hy);
  ctx.stroke();
  // Lure glow: the lantern sight radius. Tucked, it folds into a tail-flame.
  const radius = lureRadius(game) * (hook.lureDim > 0 ? 0.45 : 1) * (hook.tucking ? 0.34 : 1);
  const depthDim = Math.min(1, 0.35 + hook.depth / 60);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createRadialGradient(hx, hy, 2, hx, hy, radius);
  lg.addColorStop(0, `rgba(255,224,150,${0.5 * depthDim})`);
  lg.addColorStop(0.4, `rgba(255,196,110,${0.18 * depthDim})`);
  lg.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(hx, hy, radius, 0, 6.283); ctx.fill();
  if (hook.tucking) {
    // Streamlined flame trailing above the plunging lure, with speed streaks.
    const flame = ctx.createLinearGradient(hx, hy - 58, hx, hy + 6);
    flame.addColorStop(0, 'rgba(255,180,90,0)');
    flame.addColorStop(0.7, 'rgba(255,205,120,0.4)');
    flame.addColorStop(1, 'rgba(255,240,200,0.85)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 58);
    ctx.quadraticCurveTo(hx + 11, hy - 22, hx + 6, hy + 4);
    ctx.quadraticCurveTo(hx, hy + 9, hx - 6, hy + 4);
    ctx.quadraticCurveTo(hx - 11, hy - 22, hx, hy - 58);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,235,255,0.4)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const sx = hx + (i - 2) * 17 + Math.sin(game.time * 9 + i * 2.4) * 4;
      const sy = hy - 26 - ((game.time * 260 + i * 31) % 64);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 17); ctx.stroke();
    }
  }
  ctx.restore();
  // The glowing lure itself, with a little hook curve.
  ctx.fillStyle = hook.lureDim > 0 ? '#9a8a6a' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath(); ctx.arc(hx - 2, hy - 2, 3, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy + 5);
  ctx.quadraticCurveTo(hx + 9, hy + 15, hx + 2, hy + 22);
  ctx.stroke();
}

function drawFightFish(ctx, game) {
  const f = game.fight;
  if (!f) return;
  const y = depthToY(game, f.depth);
  const telegraph = f.phase === 'telegraph';
  const dashing = f.phase === 'dash';
  drawFish(ctx, f.sp, f.x, y, f.dir, f.scale * 1.12, game.time * (dashing ? 2.2 : 1), {
    telegraph, stunned: f.stun > 0, tilt: dashing ? -0.12 : telegraph ? 0.1 : 0,
  });
  // Diegetic tension arc hugging the fish, plus the telegraph "!" overhead.
  const arcR = Math.max(52, f.sp.len * f.scale * 0.62);
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,16,36,0.55)';
  ctx.beginPath(); ctx.arc(f.x, y, arcR, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  const frac = Math.min(1, f.tension / 100);
  ctx.strokeStyle = f.tension > 85 ? (Math.sin(game.time * 18) > 0 ? '#ff2e2e' : '#ffb03a')
    : f.tension > 58 ? '#ffb03a' : '#5ee08a';
  ctx.beginPath();
  ctx.arc(f.x, y, arcR, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * frac));
  ctx.stroke();
  if (telegraph) {
    // Converging parry ring: it shrinks onto the glowing sweet-spot band as
    // the dash winds up; tap while the ring sits in the band to parry. No
    // words needed — the rhythm reads at thumbnail size.
    const sweetR = arcR * 1.16;
    const converge = Math.max(0, (f.phaseTime - PARRY_WINDOW) / (TELEGRAPH_TIME - PARRY_WINDOW));
    const ringR = sweetR * (0.97 + 0.03 * Math.min(1, f.phaseTime / PARRY_WINDOW))
      + arcR * 0.95 * converge;
    const inWindow = f.phaseTime <= PARRY_WINDOW;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = inWindow ? 'rgba(94,224,138,0.34)' : 'rgba(255,150,90,0.20)';
    ctx.lineWidth = arcR * 0.17;
    ctx.beginPath(); ctx.arc(f.x, y, sweetR, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = inWindow ? 'rgba(160,255,190,0.95)' : 'rgba(255,190,120,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(f.x, y, sweetR + arcR * 0.085, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.arc(f.x, y, sweetR - arcR * 0.085, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = inWindow ? '#5ee08a' : '#ff7a3c';
    ctx.lineWidth = inWindow ? 7 : 5.5;
    ctx.shadowColor = inWindow ? '#5ee08a' : '#ff5a2e';
    ctx.shadowBlur = inWindow ? 22 : 12;
    ctx.beginPath(); ctx.arc(f.x, y, ringR, 0, 6.283); ctx.stroke();
    ctx.restore();
    const bounce = Math.abs(Math.sin(game.time * 10)) * 9;
    ctx.fillStyle = '#ff3b3b';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText('!', f.x, y - arcR - 34 - bounce);
    ctx.fillText('!', f.x, y - arcR - 34 - bounce);
    if (game.parriesTotal < 2) {
      text(ctx, 'Release & TAP on the ring!', f.x, y - arcR - 78 - bounce, 22, '#ffd76a', 'center');
    }
  }
  if (f.stun > 0) text(ctx, 'STUNNED — REEL!', f.x, y - arcR - 30, 21, '#8ef2ff', 'center');
}

function drawParticles(ctx, game) {
  // Parry shockwave rings expanding from the impact.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const ring of game.rings || []) {
    const alpha = Math.max(0, ring.life / ring.maxLife);
    ctx.strokeStyle = `rgba(255,246,220,${0.85 * alpha})`;
    ctx.lineWidth = 1.5 + 5 * alpha;
    ctx.beginPath();
    ctx.arc(ring.x, depthToY(game, ring.depth), ring.r, 0, 6.283);
    ctx.stroke();
  }
  ctx.restore();
  for (const p of game.particles) {
    const y = depthToY(game, p.depth);
    if (y < -20 || y > VIEW_H + 20) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.7)));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  // Top-left: title + the day's tally (catch counted, gold earned).
  panel(ctx, 16, 14, 392, 64);
  text(ctx, 'LUMEN TIDE', 34, 36, 27, '#ffe9a8');
  text(ctx, `🐟 ${game.caught} caught   ● ${game.gold}G   📖 ${codexCount(game)}/15${game.streak >= 2 ? `   🔥×${game.streak}` : ''}`, 34, 62, 19, '#cfeaff');
  // Bounty card, top-right.
  if (game.bounty) {
    const sp = SPECIES.find((s) => s.id === game.bounty.id);
    panel(ctx, VIEW_W - 356, 14, 340, 64, 'rgba(44,26,8,0.8)');
    text(ctx, `🎯 BOUNTY  +${game.bounty.reward}G`, VIEW_W - 338, 36, 20, '#ffd76a');
    text(ctx, sp.name, VIEW_W - 338, 62, 19, '#fff3d8');
    drawFish(ctx, sp, VIEW_W - 62, 46, -1, 0.42, game.time, { glow: false });
  }
  // Depth gauge down the right edge with the three layers marked.
  const gx = VIEW_W - 58, gy = 110, gh = VIEW_H - DOCK_H - 150;
  panel(ctx, gx - 12, gy - 12, 40, gh + 24, 'rgba(8,14,34,0.55)');
  const zoneColors = ['#2fd8c8', '#5e8cff', '#b07dff'];
  ZONES.forEach((zone, i) => {
    const y1 = gy + (zone.from / 240) * gh;
    const y2 = gy + (Math.min(240, zone.to) / 240) * gh;
    ctx.fillStyle = zoneColors[i] + '44';
    ctx.fillRect(gx, y1, 16, y2 - y1);
    ctx.fillStyle = zoneColors[i];
    ctx.fillRect(gx, y1, 16, 2);
  });
  const maxY = gy + (lineLength(game) / 240) * gh;
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(gx - 5, maxY - 2, 26, 4);
  const focus = game.state === 'fight' && game.fight ? game.fight.depth : game.hook.depth;
  const fy = gy + (Math.min(240, focus) / 240) * gh;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(gx - 8, fy); ctx.lineTo(gx + 2, fy - 7); ctx.lineTo(gx + 2, fy + 7);
  ctx.closePath(); ctx.fill();
  text(ctx, `${Math.round(focus)}m`, gx + 8, fy - 16, 17, '#fff', 'center');
  // Current layer name, top-center.
  const zone = zoneAt(focus);
  text(ctx, zone.name.toUpperCase(), VIEW_W / 2, 34, 20, 'rgba(220,240,255,0.92)', 'center');

  if (game.toast) {
    ctx.globalAlpha = Math.min(1, game.toast.time / 0.4);
    text(ctx, game.toast.text, VIEW_W / 2, 78, 30, '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
  }
  // Context prompt above the dock — one line, always the next action.
  let prompt = null;
  if (game.state === 'idle') prompt = game.autopilot ? 'Attract mode — click or press SPACE to take the rod' : 'Click or press SPACE to cast  ·  steer with mouse / A D';
  else if (game.state === 'dive') prompt = 'Steer the lure · hold S / ↓ to tuck & dive past fish · ride bubbles · HOLD to reel up';
  else if (game.state === 'fight') prompt = 'HOLD to reel · release as it flashes red, TAP when the ring lands';
  if (prompt) {
    ctx.font = `bold 18.5px ${FONT}`;
    const w = ctx.measureText(prompt).width;
    panel(ctx, VIEW_W / 2 - w / 2 - 26, VIEW_H - DOCK_H - 46, w + 52, 36, 'rgba(8,14,34,0.62)');
    text(ctx, prompt, VIEW_W / 2, VIEW_H - DOCK_H - 28, 18.5, '#eaf6ff', 'center');
  }
}

function drawDock(ctx, game) {
  ctx.fillStyle = 'rgba(6,10,26,0.88)';
  ctx.fillRect(0, VIEW_H - DOCK_H, VIEW_W, DOCK_H);
  ctx.fillStyle = 'rgba(160,210,255,0.3)';
  ctx.fillRect(0, VIEW_H - DOCK_H, VIEW_W, 2);
  for (const btn of dockButtons()) {
    if (btn.id === 'codex') {
      panel(ctx, btn.x, btn.y, btn.w, btn.h, 'rgba(24,36,72,0.95)');
      text(ctx, '📖 CODEX', btn.x + btn.w / 2, btn.y + 20, 20, '#cfeaff', 'center');
      text(ctx, `${codexCount(game)} / 15 species`, btn.x + btn.w / 2, btn.y + 42, 16, '#8fb8d8', 'center');
      continue;
    }
    const up = UPGRADES.find((u) => u.id === btn.id);
    const lv = game.levels[btn.id];
    const cost = upgradeCost(game, btn.id);
    const afford = cost !== null && game.gold >= cost;
    panel(ctx, btn.x, btn.y, btn.w, btn.h, afford ? 'rgba(58,42,10,0.95)' : 'rgba(16,24,50,0.95)');
    if (afford) {
      ctx.strokeStyle = `rgba(255,215,106,${0.55 + 0.4 * Math.sin(game.time * 4)})`;
      ctx.lineWidth = 2.5;
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.stroke();
    }
    text(ctx, `${up.icon} ${up.name}  Lv ${lv}`, btn.x + 16, btn.y + 20, 20, afford ? '#ffe9a8' : '#cfeaff');
    const now = up.values[lv];
    const next = lv < MAX_LEVEL ? up.values[lv + 1] : null;
    text(ctx, next ? `${now}${up.unit} → ${next}${up.unit}` : `${now}${up.unit} MAX`,
      btn.x + 16, btn.y + 43, 16, '#8fb8d8');
    // Level pips.
    for (let i = 0; i < MAX_LEVEL; i++) {
      ctx.fillStyle = i < lv ? '#ffd76a' : 'rgba(140,170,210,0.35)';
      ctx.beginPath(); ctx.arc(btn.x + btn.w - 74 + i * 17, btn.y + 20, 5.5, 0, 6.283); ctx.fill();
    }
    if (cost !== null) {
      text(ctx, `${cost}G`, btn.x + btn.w - 16, btn.y + 43, 20, afford ? '#ffd76a' : '#7d94b5', 'right');
    } else {
      text(ctx, 'MAX', btn.x + btn.w - 16, btn.y + 43, 18, '#5ee08a', 'right');
    }
  }
}

function drawCatchCard(ctx, game) {
  const c = game.lastCatch;
  if (!c) return;
  const w = 560, h = 300, x = (VIEW_W - w) / 2, y = 186;
  const pop = Math.min(1, game.stateTime * 4);
  ctx.save();
  ctx.translate(VIEW_W / 2, y + h / 2);
  ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-VIEW_W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 'rgba(10,18,42,0.92)');
  ctx.strokeStyle = c.shiny ? '#ffe9a8' : 'rgba(160,210,255,0.5)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  if (c.isNew) text(ctx, `★ NEW SPECIES!  Codex ${codexCount(game)}/15`, VIEW_W / 2, y + 36, 24, '#ffd76a', 'center');
  else text(ctx, 'CAUGHT!', VIEW_W / 2, y + 36, 24, '#8ef2ff', 'center');
  drawFish(ctx, c.sp, VIEW_W / 2, y + 118, 1, Math.min(1.5, 330 / c.sp.len), game.time * 1.4, { shiny: c.shiny });
  const badges = `${c.crown ? '👑 ' : ''}${c.shiny ? '✨ PRISMATIC ' : ''}${c.sp.name}`;
  text(ctx, badges, VIEW_W / 2, y + 196, 30, '#fff', 'center');
  text(ctx, `${c.kg.toFixed(1)} kg${c.parries ? `  ·  ${c.parries} parr${c.parries > 1 ? 'ies' : 'y'}` : ''}`, VIEW_W / 2, y + 230, 20, '#cfeaff', 'center');
  const extras = [c.bountyBonus ? `bounty +${c.bountyBonus}G` : '', c.streakBonus ? `🔥 streak +${c.streakBonus}G` : ''].filter(Boolean).join(' · ');
  const goldLine = extras ? `+${c.total}G  (${extras})` : `+${c.total}G`;
  text(ctx, goldLine, VIEW_W / 2, y + 264, 26, '#ffd76a', 'center');
  ctx.restore();
  const haul = c.earnedBefore !== undefined && c.earnedBefore !== game.earned
    ? `${c.earnedBefore}G → ${game.earned}G earned`
    : `${game.earned}G earned`;
  text(ctx, `Day's haul: ${game.caught} fish · ${haul} — click to cast again`,
    VIEW_W / 2, y + h + 34, 19, '#eaf6ff', 'center');
}

function drawCodex(ctx, game) {
  ctx.fillStyle = 'rgba(3,6,18,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 1060, h = 540, x = (VIEW_W - w) / 2, y = 56;
  panel(ctx, x, y, w, h, 'rgba(10,18,42,0.96)');
  text(ctx, `📖 FISH CODEX — ${codexCount(game)} / 15`, x + 34, y + 40, 30, '#ffe9a8');
  text(ctx, `Day's haul: ${game.caught} fish · ${game.earned}G earned · best ${game.bestKg.toFixed(1)} kg`,
    x + w - 34, y + 40, 19, '#cfeaff', 'right');
  const cols = 5, cellW = (w - 48) / cols, cellH = 138;
  SPECIES.forEach((sp, i) => {
    const cx = x + 24 + (i % cols) * cellW;
    const cy = y + 74 + Math.floor(i / cols) * cellH;
    const entry = game.codex[sp.id];
    panel(ctx, cx + 5, cy + 5, cellW - 10, cellH - 10,
      entry ? 'rgba(22,38,76,0.9)' : 'rgba(10,14,30,0.9)');
    const scale = Math.min(0.92, (cellW - 44) / sp.len, 74 / (sp.len * 0.6));
    if (entry) {
      drawFish(ctx, sp, cx + cellW / 2, cy + 52, 1, scale, game.time + i, { glow: false });
      text(ctx, sp.name, cx + cellW / 2, cy + 98, 16.5, '#fff', 'center');
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(1)} kg · ${sp.value}G`,
        cx + cellW / 2, cy + 120, 14.5, '#8fb8d8', 'center');
    } else {
      drawSilhouette(ctx, sp, cx + cellW / 2, cy + 52, scale);
      text(ctx, '???', cx + cellW / 2, cy + 98, 17, '#5d7194', 'center');
      text(ctx, `${ZONES[sp.zone].name} · ${sp.depth[0]}–${sp.depth[1]}m`,
        cx + cellW / 2, cy + 120, 14.5, '#5d7194', 'center');
    }
  });
  text(ctx, 'Click CODEX or press C to close · keys 1/2/3 buy upgrades · M mute',
    VIEW_W / 2, y + h - 24, 16.5, '#8fb8d8', 'center');
}

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0.1) {
    ctx.translate(Math.sin(game.time * 61) * game.shake, Math.cos(game.time * 53) * game.shake * 0.7);
  }
  drawSky(ctx, game);
  drawWater(ctx, game);
  drawHazards(ctx, game);
  for (const f of game.fish) {
    const y = depthToY(game, f.depth);
    if (y < -90 || y > VIEW_H + 90) continue;
    drawFish(ctx, f.sp, f.x, y, f.dir, f.scale, f.phase, {});
  }
  drawLineAndHook(ctx, game);
  drawFightFish(ctx, game);
  drawBoat(ctx, game);
  drawParticles(ctx, game);
  ctx.restore();
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${game.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Vignette for the deep.
  const deep = Math.min(1, game.camDepth / 130);
  if (deep > 0.03) {
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,10,0)');
    vg.addColorStop(1, `rgba(0,0,10,${0.55 * deep})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(ctx, game);
  drawDock(ctx, game);
  if (game.state === 'caught') drawCatchCard(ctx, game);
  if (game.state === 'lost' && game.message) {
    panel(ctx, VIEW_W / 2 - 330, 250, 660, 96, 'rgba(42,12,20,0.9)');
    text(ctx, game.message, VIEW_W / 2, 284, 25, '#ffb3b3', 'center');
    text(ctx, 'Click to cast again', VIEW_W / 2, 318, 18, '#eaf6ff', 'center');
  }
  if (game.panel === 'codex') drawCodex(ctx, game);
}
