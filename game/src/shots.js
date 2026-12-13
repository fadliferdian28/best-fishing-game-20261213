// Deterministic screenshot scenes (?shot=cover|cast|shop|dusk): real game states, frozen.
import { SPECIES, DAY_SECONDS } from './logic.js';

function seedLog(day) {
  day.catches = [
    { name: 'Copper Minnow', kg: 0.31, value: 16, tier: 0 },
    { name: 'Reed Perch', kg: 0.84, value: 34, tier: 0 },
    { name: 'Silver Dace', kg: 1.12, value: 57, tier: 1 },
    { name: 'Ember Trout', kg: 2.05, value: 104, tier: 1 },
    { name: 'Paper Koi', kg: 2.9, value: 246, tier: 2 },
  ];
  day.earned = day.catches.reduce((a, c) => a + c.value, 0);
  day.coins = 40 + day.earned - 63;
  day.casts = 9;
  day.lost = 1;
}

export function applyShot(day, view, shot) {
  if (shot === 'cover') {
    // mid-fight in Lantern Deep: line taut, sturgeon on the end, log + shop in the panel
    seedLog(day);
    day.phase = 'reeling';
    day.spot = 2;
    day.bait = 2;
    day.baitOwned = [true, true, true, false];
    day.gear = { line: 1, rod: 1, net: 0 };
    day.timeLeft = DAY_SECONDS * 0.42;
    day.clock = DAY_SECONDS * 0.58;
    day.bobber = { dist: 0.86 };
    day.fish = { species: SPECIES[7], kg: 8.4, value: 512, fight: 1.6, stamina: 0.62 };
    day.tension = 0.64;
    day.progress = 0.47;
    day.surge = 0;
    view.bobberPos = { x: 330 + 0.86 * (1 - 0.47 * 0.72) * 480, y: 438 + 14 + 0.86 * (1 - 0.47 * 0.72) * 66 };
    day.message = 'Hooked! Something BIG is on!';
    day.messageT = 99;
  } else if (shot === 'cast') {
    seedLog(day);
    day.catches = day.catches.slice(0, 3);
    day.earned = 107;
    day.coins = 129;
    day.phase = 'charging';
    day.spot = 1;
    day.bait = 1;
    day.baitOwned = [true, true, false, false];
    day.power = 0.58;
    day.timeLeft = DAY_SECONDS * 0.78;
    day.clock = DAY_SECONDS * 0.22;
  } else if (shot === 'shop') {
    seedLog(day);
    day.phase = 'shop';
    day.spot = 1;
    day.bait = 2;
    day.baitOwned = [true, true, true, false];
    day.gear = { line: 1, rod: 0, net: 1 };
    day.coins = 394;
    day.timeLeft = DAY_SECONDS * 0.55;
    day.clock = DAY_SECONDS * 0.45;
  } else if (shot === 'dusk') {
    seedLog(day);
    day.catches.push({ name: 'Lantern Sturgeon', kg: 8.4, value: 512, tier: 3 });
    day.earned += 512;
    day.coins = 40 + day.earned - 63;
    day.phase = 'over';
    day.won = true;
    day.timeLeft = 0;
    day.clock = DAY_SECONDS;
    day.casts = 14;
  } else if (shot === 'title') {
    day.phase = 'title';
    day.timeLeft = DAY_SECONDS * 0.97;
  }
}
