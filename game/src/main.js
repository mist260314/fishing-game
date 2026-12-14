// LUMEN TIDE shell: canvas sizing, mouse + keyboard input, the frame loop,
// save persistence, and ?shot= screenshot scenes. One click casts, steering
// is the mouse (or A/D), holding reels, and a tap parries a telegraphed dash.
import { createGame, update, buyUpgrade, VIEW_W, VIEW_H } from './world.js';
import { render, dockButtons } from './render.js';
import { createAudio } from './audio.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;
const audio = createAudio();

let game;
if (shot) {
  game = shotScene(shot, seed);
} else {
  game = createGame((Math.random() * 1e9) | 0);
  loadSave(game);
}

function loadSave(g) {
  try {
    const raw = localStorage.getItem('lumen-tide-save');
    if (!raw) return;
    const save = JSON.parse(raw);
    g.gold = save.gold | 0; g.caught = save.caught | 0; g.earned = save.earned | 0;
    g.bestKg = Number(save.bestKg) || 0;
    Object.assign(g.levels, save.levels || {});
    g.codex = save.codex || {};
  } catch { /* a fresh boat is fine */ }
}
function storeSave() {
  if (shot) return;
  try {
    localStorage.setItem('lumen-tide-save', JSON.stringify({
      gold: game.gold, caught: game.caught, earned: game.earned,
      bestKg: game.bestKg, levels: game.levels, codex: game.codex,
    }));
  } catch { /* private mode: play on without saving */ }
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * dpr);
  canvas.height = Math.round(VIEW_H * scale * dpr);
  canvas.style.width = `${Math.round(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

const input = { steer: 0, hold: false, press: false };
const keys = new Set();
let mouseX = VIEW_W / 2;
let mouseDown = false;

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}
function takeControl() {
  if (game.autopilot) { game.autopilot = false; game.idleTime = 0; }
  audio.unlock();
}
canvas.addEventListener('pointermove', (event) => {
  mouseX = toGameCoords(event).x;
});
canvas.addEventListener('pointerdown', (event) => {
  takeControl();
  const p = toGameCoords(event);
  mouseX = p.x;
  for (const btn of dockButtons()) {
    if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
      if (btn.id === 'codex') game.panel = game.panel === 'codex' ? null : 'codex';
      else if (buyUpgrade(game, btn.id)) storeSave();
      return;
    }
  }
  if (game.panel === 'codex') { game.panel = null; return; }
  mouseDown = true;
  input.press = true;
});
window.addEventListener('pointerup', () => { mouseDown = false; });
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  takeControl();
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === ' ' || key === 'enter') { input.press = true; event.preventDefault(); }
  if (key === '1' && buyUpgrade(game, 'line')) storeSave();
  if (key === '2' && buyUpgrade(game, 'lure')) storeSave();
  if (key === '3' && buyUpgrade(game, 'reel')) storeSave();
  if (key === 'c') game.panel = game.panel === 'codex' ? null : 'codex';
  if (key === 'm') game.toast = { text: audio.toggleMute() ? 'Sound off' : 'Sound on', time: 1.4 };
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

let last = performance.now();
let saveTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    const keySteer = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
      - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const mouseSteer = Math.max(-1, Math.min(1, (mouseX - game.hook.x) / 110));
    input.steer = keySteer !== 0 ? keySteer : mouseSteer;
    input.hold = mouseDown || keys.has(' ') || keys.has('w') || keys.has('arrowup');
    input.tuck = keys.has('shift') || keys.has('s') || keys.has('arrowdown');
    update(game, dt, input);
    input.press = false;
    audio.play(game.events.splice(0));
    saveTimer += dt;
    if (saveTimer > 4) { saveTimer = 0; storeSave(); }
    status.textContent = `${game.state}, ${game.caught} caught, ${game.gold} gold`;
  }
  const scaleX = canvas.width / VIEW_W;
  ctx.setTransform(scaleX, 0, 0, canvas.height / VIEW_H, 0, 0);
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
