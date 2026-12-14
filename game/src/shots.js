// The ?shot= scenes: each one builds a real game state (seeded, stepped
// through the same update loop) and freezes it mid-action, so screenshots are
// honest renders of play — hero fight at the surface, parry in the abyss, the
// catch card, and the codex over the shop dock.
import { createGame, update, castLine } from './world.js';
import { speciesById } from './fish.js';

function step(game, seconds, input = {}) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) update(game, dt, input);
  game.events.length = 0;
}
function giveProgress(game, { gold, caught, earned, levels, codexIds }) {
  game.gold = gold; game.caught = caught; game.earned = earned;
  Object.assign(game.levels, levels);
  for (const id of codexIds) {
    const sp = speciesById(id);
    game.codex[id] = { count: 1 + (id.length % 3), bestKg: sp.kg[0] + (sp.kg[1] - sp.kg[0]) * 0.62 };
  }
  game.bestKg = 42.5;
}
function forceFight(game, speciesId, depth, x, tension, phase, phaseTime) {
  const sp = speciesById(speciesId);
  game.state = 'fight'; game.stateTime = 0;
  game.hook.x = x; game.hook.depth = depth;
  game.fight = {
    sp, x, depth, tension, phase, phaseTime,
    stun: 0, warnTime: 0, dir: 1, scale: 1.15, parries: 1, releaseBuffer: 0,
  };
  game.camDepth = Math.max(0, depth - 26);
}

export function shotScene(name, seed = 1) {
  const game = createGame(seed);
  game.autopilot = false;
  if (name === 'hero') {
    giveProgress(game, {
      gold: 86, caught: 7, earned: 214,
      levels: { line: 1, lure: 1, reel: 1 },
      codexIds: ['clown', 'damsel', 'seahorse', 'puffer', 'parrot', 'mackerel'],
    });
    game.bounty = { id: 'sword', reward: 128 };
    game.streak = 4;
    step(game, 2.2);
    forceFight(game, 'sword', 27, 820, 64, 'telegraph', 0.46);
    game.toast = { text: 'Lance Swordfish on the line!', time: 2 };
    step(game, 0.12, { hold: true });
    game.fight.phase = 'telegraph'; game.fight.phaseTime = 0.46;
    game.fight.tension = 66;
    game.camDepth = 0;
    // Reef traffic in frame: a clownfish school and a seahorse by the coral.
    const spots = [['clown', 180, 16], ['clown', 250, 20], ['damsel', 560, 12], ['seahorse', 1060, 30], ['parrot', 1120, 18]];
    spots.forEach(([id, x, depth], i) => {
      if (game.fish[i]) Object.assign(game.fish[i], { sp: speciesById(id), x, depth, dir: i % 2 ? -1 : 1, scale: 1 });
    });
  } else if (name === 'deep') {
    giveProgress(game, {
      gold: 342, caught: 19, earned: 1180,
      levels: { line: 3, lure: 2, reel: 2 },
      codexIds: ['clown', 'damsel', 'seahorse', 'puffer', 'parrot', 'mackerel', 'eel', 'sword', 'hammer', 'manta', 'squid'],
    });
    game.bounty = { id: 'angler', reward: 240 };
    step(game, 2.2);
    forceFight(game, 'angler', 142, 760, 8, 'calm', 3);
    game.fight.stun = 2.4; game.fight.parries = 2;
    game.toast = { text: 'SNAP PARRY!', time: 2 };
    game.flash = 0.25;
    step(game, 0.1, { hold: true });
    game.fight.stun = 2.3;
    game.camDepth = 116;
    const spots = [['oarfish', 300, 126], ['squid', 1050, 122], ['angler', 1130, 152]];
    spots.forEach(([id, x, depth], i) => {
      if (game.fish[i]) Object.assign(game.fish[i], { sp: speciesById(id), x, depth, dir: i === 1 ? -1 : 1, scale: 0.85 });
    });
  } else if (name === 'catch') {
    giveProgress(game, {
      gold: 517, caught: 23, earned: 2549,
      levels: { line: 3, lure: 3, reel: 2 },
      codexIds: ['clown', 'damsel', 'seahorse', 'puffer', 'parrot', 'mackerel', 'eel', 'sword', 'hammer', 'manta', 'angler'],
    });
    game.bounty = { id: 'oarfish', reward: 390 };
    step(game, 2.2);
    const sp = speciesById('coelacanth');
    game.codex.coelacanth = { count: 1, bestKg: 96.4 };
    // earned already includes this fish: 1642G before + 907G = 2549G, the
    // same total the codex shot shows.
    game.lastCatch = { sp, kg: 96.4, crown: true, shiny: false, gold: 756, isNew: true, bountyBonus: 0, streakBonus: 151, streak: 6, total: 907, earnedBefore: 1642, parries: 3 };
    game.state = 'caught'; game.stateTime = 0.6;
    game.camDepth = 0;
    step(game, 0.05);
    game.stateTime = 0.65;
  } else if (name === 'codex') {
    giveProgress(game, {
      gold: 264, caught: 23, earned: 2549,
      levels: { line: 3, lure: 2, reel: 3 },
      codexIds: ['clown', 'damsel', 'seahorse', 'puffer', 'parrot', 'mackerel', 'eel', 'sword', 'hammer', 'manta', 'angler', 'coelacanth'],
    });
    game.bounty = { id: 'leviathan', reward: 2250 };
    step(game, 2.2);
    game.panel = 'codex';
    game.camDepth = 0;
  } else {
    step(game, 2.2);
  }
  game.events.length = 0;
  return game;
}
export { castLine };
