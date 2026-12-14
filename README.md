[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mist260314/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mist260314/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# LUMEN TIDE — deep-sea lantern fishing

A complete fishing game that plays offline in a desktop browser from its own
static files. No build step, no library, no network request: canvas, ES
modules, and synthesized Web Audio sound.

![A swordfish flashing red on the line beneath the lantern boat](screenshots/1-hero.jpg)

## The game

You fish from a lantern boat at dusk, over one vertical sea with three living
layers: the **Sunlit Reef** (0–40 m), the **Wreck & Kelp** (40–100 m), and the
**Lantern Abyss** (100 m+), where the only light is bioluminescence — and your
lure.

This is not a wait-for-the-bobber game. The moment you cast, you are playing:

- **Active dive** — steer the glowing lure as it sinks (mouse or A/D), dodge
  stinging jellyfish and drifting barrels, and ride bubble streams to plunge
  faster. Fish at their home depth are drawn to the lantern light from far
  away; shallow fish only notice it up close, so a brighter lure widens your
  sight without walling off the deep. Hold **S / ↓** to **tuck & dive**: the
  light folds into a tail-flame, you sink 60% faster and nothing bites — but
  jellyfish and barrels still hurt.
- **Tension duel** — when a fish bites, hold to reel. Tension climbs as you
  haul, the line shifts white → orange → flashing red, and the screen shudders
  before it can snap. Big fish telegraph a dash with a red flash and a **!** —
  release, then **tap to SNAP PARRY** as the shrinking ring lands in its
  glowing sweet-spot band: the fish is stunned, a third of the distance
  vanishes, and you reel for free. Pure holding still lands small
  fish; parrying is how you take the giants.
- **Fifteen species**, each with its own silhouette and behaviour — schooling
  damsels, a curling golden seahorse, darting swordfish, a velvet manta,
  a lantern angler, an oarfish serpent, and at the bottom of the world, the
  Lantern Leviathan. Crown-sized and prismatic catches pay double and triple.
- **Catch streaks** — consecutive landings build a 🔥 streak worth up to
  +50% gold; a snapped line resets it.
- **Codex, bounties, upgrades** — every new species fills the codex (press C),
  a rotating bounty always names your next target, and the dock sells three
  one-click upgrades: **Line** (dive deeper), **Lure** (wider lantern light),
  **Reel** (faster hauls, longer stuns). Your very first fish already pays for
  your first upgrade.
- **Attract mode** — leave it alone and the boat fishes itself; click to take
  the rod. Progress saves in the browser.

## Controls

| Input | Action |
|---|---|
| Click / Space | Cast · dismiss a card · **tap to parry** a flashing fish |
| Mouse / A / D | Steer the diving lure |
| Hold click / Space | Reel in (or reel the empty lure back up) |
| S / ↓ / Shift (hold) | Tuck & dive: light folds to a tail-flame, +60% sink, no bites — plunge past the shallows |
| 1 / 2 / 3 | Buy Line / Lure / Reel upgrade |
| C | Codex |
| M | Mute |

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. Screenshot scenes
live at `?shot=hero|deep|catch|codex&seed=1`.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) validates the entry, copies
`game/` and `screenshots/` to the output directory, and writes
`dossier.json` with the vendored make.fun library in `vendor/`.

## Layout

- `game/src/world.js` — pure simulation: dive, duel, parry, economy, autopilot
- `game/src/fish.js` — the fifteen species and the three layers
- `game/src/fishart.js` — procedural silhouettes, one outline per species
- `game/src/render.js` — the dusk cross-section, HUD, dock, cards, codex
- `game/src/audio.js` — synthesized splash, reel, parry and catch sounds
- `game/src/shots.js` — the `?shot=` scenes
- `game/src/main.js` — input, frame loop, persistence

MIT licensed; see `LICENSE`.
