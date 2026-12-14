// The fifteen species of LUMEN TIDE, three living layers of one vertical sea.
// shape names the silhouette the renderer draws; every species reads differently
// at a glance. value is the base gold for an average-weight catch: the cheapest
// fish in the reef still pays for a level-1 upgrade (10G), so the first catch
// already buys progress.
export const ZONES = [
  { id: 'reef', name: 'Sunlit Reef', from: 0, to: 40 },
  { id: 'wreck', name: 'Wreck & Kelp', from: 40, to: 100 },
  { id: 'abyss', name: 'Lantern Abyss', from: 100, to: 240 },
];

export const SPECIES = [
  // 0–40 m · Sunlit Reef
  { id: 'clown', name: 'Ember Clownfish', shape: 'clown', zone: 0, depth: [4, 26], len: 52, kg: [0.2, 0.9], value: 14, strength: 0.12, speed: 46, body: '#ff7a2f', belly: '#ffd9a8', accent: '#fff6ec', glow: null, behavior: 'school' },
  { id: 'damsel', name: 'Azure Damsel', shape: 'damsel', zone: 0, depth: [6, 32], len: 48, kg: [0.15, 0.7], value: 16, strength: 0.14, speed: 58, body: '#2f7bff', belly: '#bfe0ff', accent: '#ffe45e', glow: null, behavior: 'school' },
  { id: 'seahorse', name: 'Golden Seahorse', shape: 'seahorse', zone: 0, depth: [10, 36], len: 58, kg: [0.1, 0.5], value: 26, strength: 0.1, speed: 22, body: '#f2b83b', belly: '#ffe9b0', accent: '#c47b12', glow: null, behavior: 'drift' },
  { id: 'puffer', name: 'Balloon Puffer', shape: 'puffer', zone: 0, depth: [8, 38], len: 66, kg: [0.6, 2.4], value: 22, strength: 0.2, speed: 30, body: '#8fce5a', belly: '#f4ffd8', accent: '#3d6b24', glow: null, behavior: 'drift' },
  { id: 'parrot', name: 'Jade Parrotfish', shape: 'parrot', zone: 0, depth: [12, 40], len: 84, kg: [1.2, 4.5], value: 30, strength: 0.28, speed: 52, body: '#17b39a', belly: '#c8fff2', accent: '#ff5e8a', glow: null, behavior: 'cruise' },
  // 40–100 m · Wreck & Kelp
  { id: 'mackerel', name: 'Silver Mackerel', shape: 'mackerel', zone: 1, depth: [38, 78], len: 78, kg: [0.8, 3.2], value: 38, strength: 0.34, speed: 96, body: '#9fc6d8', belly: '#eef8ff', accent: '#2c5f7c', glow: null, behavior: 'school' },
  { id: 'eel', name: 'Ribbon Eel', shape: 'eel', zone: 1, depth: [45, 95], len: 128, kg: [1.5, 6], value: 55, strength: 0.42, speed: 64, body: '#3b4fd8', belly: '#aebaff', accent: '#ffd23e', glow: '#7d8cff', behavior: 'weave' },
  { id: 'sword', name: 'Lance Swordfish', shape: 'sword', zone: 1, depth: [50, 100], len: 150, kg: [18, 65], value: 85, strength: 0.62, speed: 118, body: '#35507e', belly: '#d7e6f5', accent: '#f2a541', glow: null, behavior: 'dart' },
  { id: 'hammer', name: 'Hammerhead Shark', shape: 'hammer', zone: 1, depth: [55, 105], len: 168, kg: [30, 95], value: 110, strength: 0.74, speed: 88, body: '#7d8ea3', belly: '#e8eef4', accent: '#46586c', glow: null, behavior: 'cruise' },
  { id: 'manta', name: 'Velvet Manta', shape: 'manta', zone: 1, depth: [42, 92], len: 170, kg: [40, 140], value: 95, strength: 0.66, speed: 56, body: '#2e2a4a', belly: '#cfd4ff', accent: '#8f7bff', glow: '#6a5cff', behavior: 'glide' },
  // 100 m+ · Lantern Abyss
  { id: 'angler', name: 'Lantern Angler', shape: 'angler', zone: 2, depth: [105, 175], len: 120, kg: [6, 28], value: 160, strength: 0.8, speed: 44, body: '#241b3a', belly: '#574a7d', accent: '#ffd76a', glow: '#ffcf5e', behavior: 'lurk' },
  { id: 'squid', name: 'Glass Squid', shape: 'squid', zone: 2, depth: [100, 165], len: 110, kg: [3, 14], value: 140, strength: 0.7, speed: 82, body: '#8fd0f2', belly: '#e8f7ff', accent: '#e58ac8', glow: '#7ae2ff', behavior: 'dart' },
  { id: 'oarfish', name: 'Oarfish Serpent', shape: 'oarfish', zone: 2, depth: [115, 200], len: 230, kg: [25, 90], value: 260, strength: 0.9, speed: 60, body: '#d8dee8', belly: '#ffffff', accent: '#e23b3b', glow: '#ffb3b3', behavior: 'weave' },
  { id: 'coelacanth', name: 'Coelacanth Elder', shape: 'coelacanth', zone: 2, depth: [130, 215], len: 158, kg: [35, 110], value: 420, strength: 1.0, speed: 48, body: '#31556e', belly: '#9fc2d8', accent: '#7fb8d8', glow: '#9fe8ff', behavior: 'cruise' },
  { id: 'leviathan', name: 'The Lantern Leviathan', shape: 'leviathan', zone: 2, depth: [165, 235], len: 300, kg: [400, 1200], value: 1500, strength: 1.35, speed: 52, body: '#160f2e', belly: '#3d2f66', accent: '#ffd76a', glow: '#ffcf5e', behavior: 'lurk' },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id) || null; }
export function zoneAt(depth) {
  if (depth < ZONES[1].from) return ZONES[0];
  if (depth < ZONES[2].from) return ZONES[1];
  return ZONES[2];
}
// Weight rolls inside the species range; the top decile wears a crown and pays
// double, and 3% of catches are prismatic (shiny) at triple value.
export function rollCatch(rng, sp) {
  const t = Math.pow(rng(), 1.35);
  const kg = sp.kg[0] + t * (sp.kg[1] - sp.kg[0]);
  const crown = t > 0.9;
  const shiny = rng() < 0.03;
  const weightFactor = 0.75 + t * 0.9;
  const gold = Math.max(1, Math.round(sp.value * weightFactor * (crown ? 2 : 1) * (shiny ? 3 : 1)));
  return { kg, crown, shiny, gold };
}
