// LUMEN TIDE world logic: one vertical sea, an active dive, and a tension duel.
// Pure simulation (no DOM), so headless tests and ?shot= scenes drive the same
// rules the player does. Input arrives as { steer, hold, press, tuck } each
// step: steer -1..1 moves the hook, hold reels, press is the tap edge that
// parries, tuck is the held tuck-and-dive (dim lure, fast sink, no bites).
import { makeRng, rngRange, rngPick } from './rng.js';
import { SPECIES, speciesById, zoneAt, rollCatch } from './fish.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SURFACE_Y = 158; // px; the top 22% is dusk sky, the rest is sea
export const PX_PER_M = 11;
export const BOAT_X = 308;
export const ROD_TIP = { x: 452, y: 96 };

export const UPGRADES = [
  { id: 'line', name: 'Line', icon: '〰', blurb: 'dive deeper', costs: [10, 60, 220, 600], values: [45, 80, 120, 165, 220], unit: 'm' },
  { id: 'lure', name: 'Lure', icon: '✦', blurb: 'wider lantern light', costs: [10, 50, 190, 520], values: [120, 170, 225, 285, 340], unit: 'px' },
  { id: 'reel', name: 'Reel', icon: '◎', blurb: 'faster, longer stun', costs: [10, 55, 200, 540], values: [7.5, 9.5, 12, 15, 19], unit: 'm/s' },
];
export const MAX_LEVEL = 4;

export function createGame(seed = 1) {
  const rng = makeRng(seed * 2654435761);
  const game = {
    seed, rng, time: 0,
    state: 'idle', stateTime: 0, idleTime: 0, autopilot: false,
    gold: 0, caught: 0, earned: 0, bestKg: 0, streak: 0,
    levels: { line: 0, lure: 0, reel: 0 },
    codex: {}, // speciesId -> { count, bestKg }
    bounty: null,
    hook: { x: ROD_TIP.x + 130, depth: 0, vx: 0, lureDim: 0, boost: 0, tucking: false },
    fight: null, // { sp, depth, x, tension, phase, phaseTime, stun, warnTime, dir, releaseBuffer }
    parriesTotal: 0, prevHold: false,
    rings: [], // expanding shockwave rings (parry impact)
    lastCatch: null, toast: null, message: null,
    fish: [], hazards: [], bubbles: [], particles: [], plankton: [],
    camDepth: 0, shake: 0, hitStop: 0, flash: 0,
    events: [], // sound / fx cues drained by the shell each frame
    panel: null, // 'codex' | null
  };
  for (let i = 0; i < 90; i++) {
    game.plankton.push({ x: rng() * VIEW_W, depth: rng() * 240, r: rngRange(rng, 1, 2.6), phase: rng() * 6.28 });
  }
  seedAmbient(game);
  pickBounty(game);
  return game;
}

export function lineLength(game) { return UPGRADES[0].values[game.levels.line]; }
// The lure upgrade widens the lantern's sight radius: how far its light
// reaches and how far a fish at its home depth will come to investigate.
// Fish far from their home layer only notice the lure up close, so a maxed
// lure never turns the shallows into an interception wall on the way down.
export function lureRadius(game) { return UPGRADES[1].values[game.levels.lure]; }
export function attractRadiusFor(game, fish) {
  const sight = lureRadius(game) * (game.hook.lureDim > 0 ? 0.45 : 1);
  const home = game.hook.depth >= fish.sp.depth[0] - 8 && game.hook.depth <= fish.sp.depth[1] + 8;
  return home ? sight : Math.min(sight, 130);
}
export function reelSpeed(game) { return UPGRADES[2].values[game.levels.reel]; }
export function codexCount(game) { return Object.keys(game.codex).length; }

function emit(game, kind, data = {}) { game.events.push({ kind, ...data }); }

export function pickBounty(game) {
  const reach = lineLength(game) + 25;
  const pool = SPECIES.filter((s) => s.depth[0] <= reach && s.id !== 'leviathan');
  const fresh = pool.filter((s) => !game.codex[s.id]);
  const sp = rngPick(game.rng, fresh.length && game.rng() < 0.75 ? fresh : pool);
  game.bounty = { id: sp.id, reward: Math.round(sp.value * 1.5) };
  return game.bounty;
}

export function upgradeCost(game, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lv = game.levels[id];
  return lv >= MAX_LEVEL ? null : up.costs[lv];
}
export function buyUpgrade(game, id) {
  const cost = upgradeCost(game, id);
  if (cost === null || game.gold < cost) return false;
  game.gold -= cost;
  game.levels[id] += 1;
  emit(game, 'upgrade', { id });
  game.toast = { text: `${UPGRADES.find((u) => u.id === id).name} upgraded to Lv ${game.levels[id]}!`, time: 2.4 };
  return true;
}

// Ambient life: fish cruise their layer whether or not a hook is down, so the
// idle scene is already alive (attract mode) and the dive has traffic to dodge.
function spawnFish(game, nearDepth = null) {
  const center = nearDepth ?? (game.camDepth + 30);
  const pool = SPECIES.filter((s) => s.depth[1] >= center - 45 && s.depth[0] <= center + 55);
  const sp = rngPick(game.rng, pool.length ? pool : SPECIES.slice(0, 5));
  const dir = game.rng() < 0.5 ? -1 : 1;
  return {
    sp, x: dir > 0 ? rngRange(game.rng, -160, 200) : rngRange(game.rng, 1080, 1440),
    depth: rngRange(game.rng, sp.depth[0], sp.depth[1]),
    dir, phase: game.rng() * 6.28, attracted: 0, dartTime: rngRange(game.rng, 1, 4),
    scale: rngRange(game.rng, 0.8, 1.25),
  };
}
function seedAmbient(game) {
  game.fish = [];
  for (let i = 0; i < 16; i++) {
    const f = spawnFish(game, rngRange(game.rng, 5, 130));
    f.x = rngRange(game.rng, 40, VIEW_W - 40);
    game.fish.push(f);
  }
  game.hazards = [];
  for (let i = 0; i < 7; i++) {
    game.hazards.push({
      kind: i % 2 ? 'jelly' : 'barrel',
      x: rngRange(game.rng, 90, VIEW_W - 90),
      depth: rngRange(game.rng, 14, 190),
      phase: game.rng() * 6.28, hitCd: 0,
    });
  }
  game.bubbles = [];
  for (let i = 0; i < 5; i++) {
    game.bubbles.push({ x: rngRange(game.rng, 120, VIEW_W - 120), depth: rngRange(game.rng, 16, 180), phase: game.rng() * 6.28 });
  }
}

export function castLine(game) {
  if (game.state !== 'idle') return false;
  game.state = 'cast'; game.stateTime = 0;
  game.hook.x = ROD_TIP.x + 130; game.hook.depth = 0; game.hook.vx = 0;
  emit(game, 'cast');
  return true;
}

function startFight(game, fish) {
  game.state = 'fight'; game.stateTime = 0;
  game.fight = {
    sp: fish.sp, x: game.hook.x, depth: Math.max(3, game.hook.depth),
    tension: 18, phase: 'calm', phaseTime: rngRange(game.rng, 1.6, 3.2),
    stun: 0, warnTime: 0, dir: fish.dir, scale: fish.scale, parries: 0, releaseBuffer: 0,
  };
  game.fish = game.fish.filter((f) => f !== fish);
  game.shake = Math.max(game.shake, 3);
  emit(game, 'bite', { id: fish.sp.id });
  game.toast = { text: `${fish.sp.name} on the line!`, time: 1.8 };
}

// The telegraph lasts 0.75 s; a shrinking ring converges on the sweet spot
// and the parry window opens for its last 0.55 s, staying open through the
// first half of the dash. Letting go of the reel during the telegraph arms
// a short release buffer, so release-then-tap always lands the parry.
export const TELEGRAPH_TIME = 0.75;
export const PARRY_WINDOW = 0.55;
export function tryParry(game) {
  const f = game.fight;
  if (!f || f.stun > 0) return false;
  const inWindow = (f.phase === 'telegraph' && f.phaseTime <= PARRY_WINDOW)
    || (f.phase === 'dash' && f.phaseTime >= 0.35)
    || (f.phase === 'telegraph' && f.releaseBuffer > 0);
  if (!inWindow) return false;
  f.stun = 2.2 + game.levels.reel * 0.5;
  f.depth = Math.max(2, f.depth * 0.68);
  f.tension = 0; f.phase = 'calm'; f.phaseTime = rngRange(game.rng, 2.4, 3.6);
  f.parries += 1; f.releaseBuffer = 0;
  game.parriesTotal += 1;
  game.hitStop = 0.04; game.shake = Math.max(game.shake, 5); game.flash = 0.5;
  game.rings.push({ x: f.x, depth: f.depth, r: 18, life: 0.45, maxLife: 0.45 });
  burst(game, f.x, f.depth, '#ffd76a', 26, 190);
  emit(game, 'parry');
  game.toast = { text: 'SNAP PARRY!', time: 1.2 };
  return true;
}

function burst(game, x, depth, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = game.rng() * 6.283, v = rngRange(game.rng, speed * 0.25, speed);
    game.particles.push({
      x, depth, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55,
      life: rngRange(game.rng, 0.35, 0.9), maxLife: 0.9, color, r: rngRange(game.rng, 1.6, 3.6),
    });
  }
}
export function splashAt(game, x, count = 22) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x: x + rngRange(game.rng, -16, 16), depth: 0,
      vx: rngRange(game.rng, -70, 70), vy: rngRange(game.rng, -190, -60),
      life: rngRange(game.rng, 0.4, 0.85), maxLife: 0.85, color: '#dff4ff', r: rngRange(game.rng, 1.5, 3.4), gravity: 420,
    });
  }
}

function landCatch(game) {
  const f = game.fight;
  const roll = rollCatch(game.rng, f.sp);
  const isNew = !game.codex[f.sp.id];
  const entry = game.codex[f.sp.id] || { count: 0, bestKg: 0 };
  entry.count += 1; entry.bestKg = Math.max(entry.bestKg, roll.kg);
  game.codex[f.sp.id] = entry;
  let bountyBonus = 0;
  if (game.bounty && game.bounty.id === f.sp.id) {
    bountyBonus = game.bounty.reward;
    pickBounty(game);
  }
  const streakBonus = Math.round(roll.gold * Math.min(0.5, game.streak * 0.1));
  const total = roll.gold + bountyBonus + streakBonus;
  const earnedBefore = game.earned;
  game.streak += 1;
  game.gold += total; game.earned += total; game.caught += 1;
  game.bestKg = Math.max(game.bestKg, roll.kg);
  game.lastCatch = { sp: f.sp, ...roll, isNew, bountyBonus, streakBonus, streak: game.streak, total, earnedBefore, parries: f.parries };
  game.fight = null;
  game.state = 'caught'; game.stateTime = 0;
  splashAt(game, BOAT_X + 150, 34);
  burst(game, BOAT_X + 150, 1, '#ffd76a', 20, 150);
  emit(game, 'catch', { id: f.sp.id, shiny: roll.shiny });
}

function loseFish(game, reason) {
  game.streak = 0;
  const name = game.fight ? game.fight.sp.name : 'The fish';
  game.fight = null;
  game.state = 'lost'; game.stateTime = 0;
  game.message = reason === 'snap'
    ? `The line snapped — ${name} got away!`
    : `${name} slipped the hook…`;
  emit(game, 'snap');
}

export function dismissCard(game) {
  if (game.state === 'caught' || game.state === 'lost') {
    game.state = 'idle'; game.stateTime = 0; game.idleTime = 0;
    game.hook.depth = 0;
    return true;
  }
  return false;
}

// The attract-mode pilot: casts, tuck-dives past the shallows to the deepest
// layer its line can fish, then lights the lure and steers for fish; in a
// duel it reels with tension sense and parries the converging ring. It also
// proves the game plays itself — upgrades carry it from reef to abyss.
export function autopilotInput(game) {
  const input = { steer: 0, hold: false, press: false, tuck: false };
  if (game.state === 'idle') { input.press = true; return input; }
  if (game.state === 'caught' || game.state === 'lost') {
    if (game.stateTime > 1.6) input.press = true;
    return input;
  }
  if (game.state === 'dive') {
    const line = lineLength(game);
    // Fish the deepest layer the line reaches: reef, then wreck, then abyss.
    const desired = line < 80 ? 30 : line < 120 ? 72 : Math.min(line - 8, 168);
    let target = null, best = 1e9;
    for (const f of game.fish) {
      if (f.depth < desired - 34) continue; // ignore the shallows we plunged past
      const d = Math.abs(f.x - game.hook.x) + Math.abs(f.depth - game.hook.depth) * PX_PER_M;
      if (d < best) { best = d; target = f; }
    }
    if (target) input.steer = Math.max(-1, Math.min(1, (target.x - game.hook.x) / 90));
    for (const h of game.hazards) {
      if (Math.abs(h.x - game.hook.x) < 52 && Math.abs(h.depth - game.hook.depth) < 4.5) {
        input.steer = game.hook.x < h.x ? -1 : 1;
      }
    }
    // Tuck and dive until near the target layer (or a deep fish is already
    // close enough to bite the moment the lure blooms open).
    if (game.hook.depth < desired - 5 && best > 150) input.tuck = true;
    if (game.hook.depth >= line - 1 && best > 320) input.hold = true;
    return input;
  }
  if (game.state === 'fight' && game.fight) {
    const f = game.fight;
    if ((f.phase === 'telegraph' && f.phaseTime <= 0.45) || (f.phase === 'dash' && f.phaseTime >= 0.6)) {
      input.press = true;
    } else if (f.stun > 0 || (f.phase === 'calm' && f.tension < 78)) {
      input.hold = true;
    }
    return input;
  }
  return input;
}

export function update(game, dt, input = {}) {
  if (game.hitStop > 0) { game.hitStop -= dt; dt *= 0.06; }
  game.time += dt; game.stateTime += dt;
  if (game.toast) { game.toast.time -= dt; if (game.toast.time <= 0) game.toast = null; }
  game.shake = Math.max(0, game.shake - dt * 14);
  game.flash = Math.max(0, game.flash - dt * 2.2);
  const hook = game.hook;
  hook.lureDim = Math.max(0, hook.lureDim - dt);
  hook.boost = Math.max(0, hook.boost - dt);

  // Attract mode: after 9 idle seconds the boat fishes itself until touched.
  if (game.state === 'idle' && !game.autopilot) {
    game.idleTime += dt;
    if (game.idleTime > 9) game.autopilot = true;
  }
  if (game.autopilot) input = autopilotInput(game);

  // Release buffer: letting go of the reel as the fish telegraphs arms a
  // short window where the follow-up tap parries even a hair early.
  if (game.fight) {
    game.fight.releaseBuffer = Math.max(0, (game.fight.releaseBuffer || 0) - dt);
    if (game.prevHold && !input.hold && game.fight.phase === 'telegraph') {
      game.fight.releaseBuffer = 0.35;
    }
  }
  game.prevHold = !!input.hold;

  if (input.press) {
    if (game.state === 'idle') castLine(game);
    else if (game.state === 'fight') tryParry(game);
    else if (game.state === 'caught' || game.state === 'lost') dismissCard(game);
  }

  if (game.state === 'cast') {
    hook.depth += dt * 9;
    if (hook.depth >= 1.2) {
      game.state = 'dive'; game.stateTime = 0;
      splashAt(game, hook.x, 26);
      emit(game, 'splash');
    }
  } else if (game.state === 'dive') {
    const steer = Math.max(-1, Math.min(1, input.steer || 0));
    hook.vx += (steer * 340 - hook.vx) * Math.min(1, dt * 7);
    hook.x = Math.max(60, Math.min(VIEW_W - 60, hook.x + hook.vx * dt));
    if (input.hold) {
      hook.tucking = false;
      hook.depth -= reelSpeed(game) * 1.7 * dt;
      if (hook.depth <= 0) {
        hook.depth = 0; game.state = 'idle'; game.stateTime = 0; game.idleTime = 0;
        splashAt(game, hook.x, 14); emit(game, 'splash');
      }
    } else {
      // Tuck & dive: hold S / ↓ / Shift and the lure folds its light into a
      // tail-flame — 60% faster sink, nothing bites, but jellyfish and
      // barrels still hurt. Release and the light blooms open again.
      hook.tucking = !!input.tuck;
      const sink = (5.6 + hook.boost * 5) * (hook.tucking ? 1.6 : 1)
        * (hook.depth >= lineLength(game) ? 0 : 1);
      hook.depth = Math.min(lineLength(game), hook.depth + sink * dt);
      if (hook.tucking && game.rng() < dt * 22) {
        burst(game, hook.x, hook.depth - 0.8, '#ffd98a', 1, 40);
      }
    }
    // Bubble streams: ride one for a sinking boost and a sparkle trail.
    for (const b of game.bubbles) {
      if (Math.abs(b.x - hook.x) < 34 && Math.abs(b.depth - hook.depth) < 3.2 && !input.hold) {
        if (hook.boost <= 0) emit(game, 'boost');
        hook.boost = 0.9;
        if (game.rng() < 0.5) burst(game, hook.x, hook.depth, '#bdf3ff', 2, 60);
      }
    }
    // Hazards: jellyfish dim the lure, barrels knock the hook sideways.
    for (const h of game.hazards) {
      h.hitCd = Math.max(0, h.hitCd - dt);
      if (h.hitCd === 0 && Math.abs(h.x - hook.x) < 34 && Math.abs(h.depth - hook.depth) < 2.6) {
        h.hitCd = 1.6;
        if (h.kind === 'jelly') {
          hook.lureDim = 3; game.shake = Math.max(game.shake, 4);
          burst(game, hook.x, hook.depth, '#ff9de2', 16, 130);
          game.toast = { text: 'Stung! The lure dims…', time: 1.6 };
          emit(game, 'sting');
        } else {
          hook.vx = (hook.x < h.x ? -1 : 1) * 260;
          hook.depth = Math.max(0, hook.depth - 1.5);
          burst(game, hook.x, hook.depth, '#c8b28a', 12, 110);
          emit(game, 'bump');
        }
      }
    }
    // The lure's light pulls in fish at their home depth from the full
    // sight radius; fish far from home only notice it up close, and a
    // tucked lure draws nothing at all.
    let biter = null, biteDist = 1e9;
    for (const f of game.fish) {
      const dx = hook.x - f.x, dy = (hook.depth - f.depth) * PX_PER_M;
      const dist = Math.hypot(dx, dy);
      const radius = attractRadiusFor(game, f) * (hook.tucking ? 0.25 : 1);
      if (dist < radius) {
        f.attracted = Math.min(1, f.attracted + dt * 1.6);
        const pull = 62 * f.attracted;
        f.x += (dx / (dist || 1)) * pull * dt;
        f.depth += (dy / PX_PER_M / (dist || 1)) * pull * dt * 0.6;
        f.dir = dx >= 0 ? 1 : -1;
        if (dist < 44 && dist < biteDist) { biteDist = dist; biter = f; }
      } else {
        f.attracted = Math.max(0, f.attracted - dt * 0.8);
      }
    }
    if (biter && !hook.tucking && game.rng() < dt * 2.6) startFight(game, biter);
  } else if (game.state === 'fight' && game.fight) {
    const f = game.fight;
    const strength = f.sp.strength;
    if (f.stun > 0) {
      f.stun -= dt;
      f.x += Math.sin(game.time * 2.2) * 14 * dt;
    } else {
      f.phaseTime -= dt;
      if (f.phase === 'calm' && f.phaseTime <= 0) {
        f.phase = 'telegraph'; f.phaseTime = TELEGRAPH_TIME;
        emit(game, 'telegraph');
      } else if (f.phase === 'telegraph' && f.phaseTime <= 0) {
        f.phase = 'dash'; f.phaseTime = 0.85;
        f.dir = game.rng() < 0.5 ? -1 : 1;
        burst(game, f.x, f.depth, '#ffffff', 14, 150);
        emit(game, 'dash');
      } else if (f.phase === 'dash' && f.phaseTime <= 0) {
        f.phase = 'calm'; f.phaseTime = rngRange(game.rng, 1.8, 3.4) / (0.6 + strength);
      }
      const dashing = f.phase === 'dash';
      f.x += f.dir * (dashing ? 210 : 42) * dt * (0.5 + strength * 0.6);
      if (f.x < 90) { f.x = 90; f.dir = 1; }
      if (f.x > VIEW_W - 90) { f.x = VIEW_W - 90; f.dir = -1; }
    }
    hook.x += (f.x - hook.x) * Math.min(1, dt * 5);
    if (input.hold) {
      const gain = reelSpeed(game) * (f.stun > 0 ? 1.25 : 1 - strength * 0.52);
      f.depth -= Math.max(1.1, gain) * dt;
      const load = (14 + strength * 30) * (f.phase === 'dash' ? 2.1 : 1) * (f.stun > 0 ? 0.25 : 1);
      f.tension += load * dt;
      if (game.rng() < dt * 9) emit(game, 'reel');
    } else {
      f.tension -= 46 * dt;
      if (f.stun <= 0) f.depth += (1.6 + strength * 3.4) * (f.phase === 'dash' ? 2.6 : 1) * dt;
    }
    f.tension = Math.max(0, Math.min(115, f.tension));
    hook.depth = f.depth;
    if (f.tension > 85) {
      f.warnTime += dt;
      game.shake = Math.max(game.shake, 2.2);
      if (game.rng() < dt * 7) emit(game, 'creak');
      if (f.tension >= 100 && f.warnTime > 0.55) loseFish(game, 'snap');
    } else {
      f.warnTime = Math.max(0, f.warnTime - dt * 2);
    }
    if (game.fight && f.depth <= 1.6) landCatch(game);
    if (game.fight && f.depth > lineLength(game) + 26) loseFish(game, 'slip');
  } else if (game.state === 'caught' || game.state === 'lost') {
    if (game.stateTime > 4.5) dismissCard(game);
  }

  updateAmbient(game, dt);
  updateParticles(game, dt);

  // Camera glides after the hook; the surface stays framed while shallow.
  const focus = game.state === 'fight' && game.fight ? game.fight.depth : hook.depth;
  const target = Math.max(0, Math.min(185, focus - 26));
  game.camDepth += (target - game.camDepth) * Math.min(1, dt * 2.6);
  if (game.state === 'idle') game.camDepth += (0 - game.camDepth) * Math.min(1, dt * 2);
}

function updateAmbient(game, dt) {
  for (const f of game.fish) {
    f.phase += dt * (2 + f.sp.speed / 40);
    if (f.attracted < 0.4) {
      let vx = f.dir * f.sp.speed;
      if (f.sp.behavior === 'dart') {
        f.dartTime -= dt;
        if (f.dartTime < 0) { f.dartTime = rngRange(game.rng, 1.6, 4.2); f.burst = 0.55; }
        if (f.burst > 0) { f.burst -= dt; vx *= 2.6; }
      }
      f.x += vx * dt;
      const bob = f.sp.behavior === 'drift' ? Math.sin(f.phase * 0.7) * 0.55
        : f.sp.behavior === 'weave' ? Math.sin(f.phase * 1.1) * 0.9
        : f.sp.behavior === 'glide' ? Math.sin(f.phase * 0.5) * 0.7
        : Math.sin(f.phase) * 0.35;
      f.depth += bob * dt;
      f.depth = Math.max(f.sp.depth[0] - 4, Math.min(f.sp.depth[1] + 4, f.depth));
    }
    if (f.x < -240) { f.x = VIEW_W + 180; f.dir = -1; }
    if (f.x > VIEW_W + 240) { f.x = -180; f.dir = 1; }
  }
  // Keep the water populated around the camera.
  const visible = game.fish.filter((f) => Math.abs(f.depth - (game.camDepth + 30)) < 60).length;
  if (visible < 9 && game.fish.length < 22) game.fish.push(spawnFish(game));
  if (game.fish.length > 24) game.fish.splice(0, game.fish.length - 24);
  for (const h of game.hazards) h.phase += dt;
  for (const b of game.bubbles) {
    b.phase += dt;
    if (game.rng() < dt * 6) {
      game.particles.push({
        x: b.x + rngRange(game.rng, -14, 14), depth: b.depth + rngRange(game.rng, 0, 6),
        vx: rngRange(game.rng, -8, 8), vy: rngRange(game.rng, -95, -55),
        life: rngRange(game.rng, 0.7, 1.4), maxLife: 1.4, color: '#cfeeff', r: rngRange(game.rng, 1.4, 3.2),
      });
    }
  }
}

function updateParticles(game, dt) {
  for (const ring of game.rings) {
    ring.life -= dt;
    ring.r += dt * 620;
  }
  game.rings = game.rings.filter((ring) => ring.life > 0);
  for (const p of game.particles) {
    p.life -= dt;
    if (p.gravity) p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.depth += (p.vy / PX_PER_M) * dt;
    if (p.depth < 0 && !p.gravity) p.depth = 0;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

export function depthLabel(depth) {
  return `${Math.max(0, Math.round(depth))}m · ${zoneAt(depth).name}`;
}
export { speciesById };
