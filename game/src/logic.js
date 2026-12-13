// Mosslight Pier — pure day logic: species, spots, gear, bites, tension, the quota.
// No DOM here, so the same rules can be play-tested headlessly in Node.

export const QUOTA_COINS = 780;
export const DAY_SECONDS = 210;

export const SPOTS = [
  { id: 'shallows', name: 'Sunny Shallows', key: '1', depth: 0.32, biteRate: 1.25, rarity: 0.0,
    blurb: 'Warm sand, quick bites, small fry.' },
  { id: 'reedbed', name: 'Reedbed Shade', key: '2', depth: 0.58, biteRate: 1.0, rarity: 0.55,
    blurb: 'Dragonflies, perch, patient gold.' },
  { id: 'lantern', name: 'Lantern Deep', key: '3', depth: 0.86, biteRate: 0.72, rarity: 1.35,
    blurb: 'Cold dark water. Something old swims.' },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0, luck: 0.0, note: 'Free. The ducks approve.' },
  { id: 'worm', name: 'Garden Worm', price: 18, luck: 0.35, note: 'Perch cannot resist.' },
  { id: 'glow', name: 'Glow Midge', price: 45, luck: 0.8, note: 'Shines where the sun cannot.' },
  { id: 'pearl', name: 'Moon Pearl Lure', price: 110, luck: 1.45, note: 'For the one they whisper about.' },
];

export const GEAR = [
  { id: 'line', name: 'Braided Line', prices: [60, 140], note: 'Wider safe tension, fewer snaps.' },
  { id: 'rod', name: 'Willow Rod', prices: [70, 160], note: 'Reels faster, casts farther.' },
  { id: 'net', name: 'Wide Landing Net', prices: [55, 130], note: 'Fish tire sooner near the pier.' },
];

export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', tier: 0, minKg: 0.08, maxKg: 0.4, coins: 14, fight: 0.25,
    body: '#e8a04c', belly: '#ffe3ae', fin: '#b96a2a', shape: 'slim', spots: ['shallows', 'reedbed'] },
  { id: 'perch', name: 'Reed Perch', tier: 0, minKg: 0.3, maxKg: 1.1, coins: 30, fight: 0.45,
    body: '#7fae4e', belly: '#e9f2c0', fin: '#d96f32', shape: 'deep', stripes: true, spots: ['shallows', 'reedbed'] },
  { id: 'dace', name: 'Silver Dace', tier: 1, minKg: 0.4, maxKg: 1.4, coins: 48, fight: 0.6,
    body: '#b9cdd6', belly: '#f4fbfc', fin: '#6f93a8', shape: 'slim', spots: ['shallows', 'reedbed', 'lantern'] },
  { id: 'trout', name: 'Ember Trout', tier: 1, minKg: 0.7, maxKg: 2.6, coins: 86, fight: 0.85,
    body: '#c96f4a', belly: '#ffd9b0', fin: '#8c3f2a', shape: 'trout', speckles: true, spots: ['reedbed', 'lantern'] },
  { id: 'pike', name: 'Moss Pike', tier: 2, minKg: 1.6, maxKg: 5.2, coins: 150, fight: 1.15,
    body: '#4e7d4a', belly: '#d8e6b8', fin: '#33552f', shape: 'pike', spots: ['reedbed', 'lantern'] },
  { id: 'koi', name: 'Paper Koi', tier: 2, minKg: 1.2, maxKg: 3.8, coins: 210, fight: 0.95,
    body: '#f2ead8', belly: '#ffffff', fin: '#e07a4a', shape: 'koi', patches: true, spots: ['reedbed', 'lantern'] },
  { id: 'eel', name: 'Velvet Eel', tier: 2, minKg: 0.9, maxKg: 3.0, coins: 175, fight: 1.3,
    body: '#3c4a6b', belly: '#8fa3c8', fin: '#232c44', shape: 'eel', spots: ['lantern'] },
  { id: 'sturgeon', name: 'Lantern Sturgeon', tier: 3, minKg: 4.5, maxKg: 11.0, coins: 380, fight: 1.6,
    body: '#5d6b73', belly: '#cfd8d2', fin: '#39434a', shape: 'sturgeon', spots: ['lantern'] },
  { id: 'king', name: 'The Gilded King', tier: 4, minKg: 7.0, maxKg: 14.0, coins: 720, fight: 1.95,
    body: '#e9b93c', belly: '#fff0b8', fin: '#b97e14', shape: 'koi', crown: true, spots: ['lantern'] },
];

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDay(seed = 7) {
  return {
    seed, rng: mulberry(seed),
    phase: 'title', // title | idle | charging | flying | waiting | bite | reeling | caught | escaped | shop | over
    timeLeft: DAY_SECONDS, clock: 0,
    coins: 40, earned: 0, spent: 0,
    spot: 0, bait: 0, baitOwned: [true, false, false, false],
    gear: { line: 0, rod: 0, net: 0 },
    catches: [], lost: 0, casts: 0,
    aim: 0.62, power: 0, bobber: null, biteIn: 0, biteWindow: 0,
    fish: null, tension: 0, progress: 0, surge: 0, surgeIn: 2, message: '', messageT: 0,
    won: false, paused: false, muted: false,
  };
}

export function spotOf(day) { return SPOTS[day.spot]; }
export function baitOf(day) { return BAITS[day.bait]; }

export function chooseFish(day) {
  const spot = spotOf(day);
  const luck = baitOf(day).luck + spot.rarity + (day.clock / DAY_SECONDS) * 0.35;
  const pool = SPECIES.filter((s) => s.spots.includes(spot.id));
  const weights = pool.map((s) => {
    const base = [46, 34, 22, 15, 8, 6, 5, 2.4, 0.32][SPECIES.indexOf(s)] || 4;
    return base * Math.exp(luck * s.tier * 0.30);
  });
  let roll = day.rng() * weights.reduce((a, b) => a + b, 0);
  let picked = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { picked = pool[i]; break; } }
  const t = Math.pow(day.rng(), 1.6);
  const kg = picked.minKg + (picked.maxKg - picked.minKg) * t;
  const sizeBonus = 0.75 + t * 0.9;
  return {
    species: picked, kg: Math.round(kg * 100) / 100,
    value: Math.round(picked.coins * sizeBonus),
    fight: picked.fight * (0.85 + t * 0.5),
    stamina: 1,
  };
}

export function castDistance(day, power) {
  const rodBonus = 1 + day.gear.rod * 0.12;
  return Math.min(1, Math.max(0.12, power * rodBonus));
}

export function biteDelay(day, distance) {
  const spot = spotOf(day);
  const sweet = 1 - Math.abs(distance - spot.depth) * 0.9;
  const base = 2.2 + day.rng() * 4.5;
  return Math.max(0.9, base / (spot.biteRate * (0.55 + sweet)));
}

export function safeTension(day) {
  return { low: 0.18, high: 0.78 + day.gear.line * 0.07 };
}

// One reeling step. holding = player reels; returns 'landed' | 'snapped' | 'slack' | null.
export function reelStep(day, dt, holding) {
  const fish = day.fish;
  if (!fish) return null;
  day.surgeIn -= dt;
  if (day.surgeIn <= 0) {
    day.surge = day.rng() < 0.72 ? 0.55 + day.rng() * 0.75 : 0;
    day.surgeIn = 0.9 + day.rng() * 1.5;
  }
  const pull = fish.fight * (0.30 + day.surge * 0.95) * fish.stamina;
  // Tension chases a target: reeling against a running fish spikes it past the
  // snap point, easing off lets it fall toward slack. Reading the surge is the game.
  const target = holding ? 0.34 + pull * 0.42 : 0.10 + pull * 0.16;
  day.tension += (target - day.tension) * Math.min(1, dt * 2.1);
  day.tension = Math.max(0, Math.min(1.15, day.tension));
  const safe = safeTension(day);
  const inSafe = day.tension >= safe.low && day.tension <= safe.high;
  if (holding && inSafe) {
    const nearPier = day.progress > 0.72 ? 1 + day.gear.net * 0.35 : 1;
    day.progress += dt * (0.115 + day.gear.rod * 0.025) * nearPier / Math.max(0.5, fish.fight);
    fish.stamina = Math.max(0.35, fish.stamina - dt * 0.05 * nearPier);
  } else if (!holding) {
    day.progress = Math.max(0, day.progress - dt * 0.022 * fish.fight);
  }
  if (day.tension >= 1) return 'snapped';
  if (day.progress <= 0 && day.tension <= 0.02 && day.clock > 0 && fish.stamina < 0.99) return 'slack';
  if (day.progress >= 1) return 'landed';
  return null;
}

export function landFish(day) {
  const fish = day.fish;
  day.catches.push({ name: fish.species.name, kg: fish.kg, value: fish.value, tier: fish.species.tier });
  day.coins += fish.value;
  day.earned += fish.value;
  return fish;
}

export function buyBait(day, index) {
  const bait = BAITS[index];
  if (!bait) return false;
  if (day.baitOwned[index]) { day.bait = index; return true; }
  if (day.coins < bait.price) return false;
  day.coins -= bait.price; day.spent += bait.price;
  day.baitOwned[index] = true; day.bait = index;
  return true;
}

export function buyGear(day, id) {
  const item = GEAR.find((g) => g.id === id);
  if (!item) return false;
  const level = day.gear[id];
  if (level >= item.prices.length) return false;
  const price = item.prices[level];
  if (day.coins < price) return false;
  day.coins -= price; day.spent += price;
  day.gear[id] = level + 1;
  return true;
}

export function dayVerdict(day) {
  const best = day.catches.reduce((a, c) => (c.value > (a ? a.value : 0) ? c : a), null);
  return {
    won: day.earned >= QUOTA_COINS,
    earned: day.earned, quota: QUOTA_COINS,
    count: day.catches.length, lost: day.lost, casts: day.casts,
    best, totalKg: Math.round(day.catches.reduce((a, c) => a + c.kg, 0) * 10) / 10,
  };
}

export function clockLabel(day) {
  const frac = 1 - day.timeLeft / DAY_SECONDS;
  const hour = 7 + frac * 12; // 07:00 dawn to 19:00 dusk
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function sunFrac(day) {
  return 1 - day.timeLeft / DAY_SECONDS;
}
