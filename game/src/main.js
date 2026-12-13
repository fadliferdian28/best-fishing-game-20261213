// Mosslight Pier — game loop, input, and the day's state machine.
import {
  createDay, chooseFish, castDistance, biteDelay, reelStep, landFish,
  buyBait, buyGear, dayVerdict, SPOTS, BAITS, GEAR,
} from './logic.js';
import { drawScene, drawPanel, drawTitle, drawDayOver, bobberTarget, rodTip, SCENE_W, WATER_Y } from './render.js';
import { ensureAudio, setMuted, sfx, startPad } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let day = createDay(seed);
const view = { particles: [], bobberPos: null, caughtFish: null, reeling: false };
let holding = false;
let chargeDir = 1;
let flyT = 0, flyFrom = null, flyTo = null;
let waitT = 0, nibbleAt = 0, caughtT = 0, clickT = 0;
let lastTs = 0, elapsed = 0;

function say(text, seconds = 2.4) {
  day.message = text;
  day.messageT = seconds;
}

function splash(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    view.particles.push({
      x, y, vx: (Math.random() - 0.5) * 190, vy: -60 - Math.random() * 170,
      r: 1.6 + Math.random() * 3.2, life: 0.9, color: color || 'rgba(235,250,255,0.95)',
    });
  }
}

function startDay() {
  day = createDay(seed + Math.floor(elapsed));
  day.phase = 'idle';
  view.caughtFish = null;
  view.bobberPos = null;
  say('Dawn on Mosslight Pier — earn ' + 780 + ' coins by dusk!', 3.4);
}

function beginCharge() {
  if (day.phase !== 'idle' && day.phase !== 'caught') return;
  day.phase = 'charging';
  day.power = 0;
  chargeDir = 1;
  view.caughtFish = null;
}

function releaseCast() {
  if (day.phase !== 'charging') return;
  const dist = castDistance(day, 0.12 + day.power * 0.88);
  day.bobber = { dist };
  day.casts++;
  day.phase = 'flying';
  flyT = 0;
  flyFrom = rodTip(day, view);
  flyTo = bobberTarget(day);
  sfx.cast();
}

function hookFish() {
  day.fish = chooseFish(day);
  day.phase = 'reeling';
  day.tension = 0.42;
  day.progress = 0.06;
  day.surge = 0;
  day.surgeIn = 1.6;
  const b = bobberTarget(day);
  splash(b.x, b.y, 26);
  sfx.splash();
  say('Hooked! Something ' + (day.fish.species.tier >= 2 ? 'BIG' : 'lively') + ' is on!', 1.8);
}

function escape(reason) {
  day.lost++;
  day.phase = 'idle';
  day.fish = null;
  view.bobberPos = null;
  if (reason === 'snapped') { sfx.snap(); say('💥 The line snapped! Ease off during runs.', 2.8); }
  else if (reason === 'slack') say('It slipped the hook — keep some tension on.', 2.8);
  else say('Too slow — it took the bait and left.', 2.8);
}

function update(dt) {
  elapsed += dt;
  for (const p of view.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt * 1.15;
  }
  view.particles = view.particles.filter((p) => p.life > 0 && p.y < 730);
  if (day.messageT > 0) day.messageT -= dt;
  if (day.paused || shot) return;
  if (day.phase !== 'title' && day.phase !== 'over') {
    day.clock += dt;
    day.timeLeft = Math.max(0, day.timeLeft - dt);
    if (day.timeLeft <= 0 && day.phase !== 'reeling') return endDay();
    if (day.timeLeft <= 0 && day.phase === 'reeling') day.timeLeft = 0;
  }
  switch (day.phase) {
    case 'charging': {
      day.power += chargeDir * dt * 0.85;
      if (day.power >= 1) { day.power = 1; chargeDir = -1; }
      if (day.power <= 0) { day.power = 0; chargeDir = 1; }
      break;
    }
    case 'flying': {
      flyT += dt * 1.7;
      const t = Math.min(1, flyT);
      view.bobberPos = {
        x: flyFrom.x + (flyTo.x - flyFrom.x) * t,
        y: flyFrom.y + (flyTo.y - flyFrom.y) * t - Math.sin(t * Math.PI) * (120 + day.power * 80),
      };
      if (t >= 1) {
        day.phase = 'waiting';
        waitT = biteDelay(day, day.bobber.dist);
        nibbleAt = waitT * (0.35 + day.rng() * 0.3);
        view.bobberPos = null;
        splash(flyTo.x, flyTo.y + 4, 14);
        sfx.plop();
      }
      break;
    }
    case 'waiting': {
      waitT -= dt;
      if (nibbleAt > 0 && waitT <= nibbleAt) {
        nibbleAt = 0;
        sfx.nibble();
        const b = bobberTarget(day);
        splash(b.x, b.y + 4, 5);
      }
      if (waitT <= 0) {
        day.phase = 'bite';
        day.biteWindow = 0.85;
        sfx.bite();
        const b = bobberTarget(day);
        splash(b.x, b.y + 2, 18);
      }
      break;
    }
    case 'bite': {
      day.biteWindow -= dt;
      if (day.biteWindow <= 0) escape('missed');
      break;
    }
    case 'reeling': {
      view.reeling = holding;
      const result = reelStep(day, dt, holding);
      clickT -= dt;
      if (holding && clickT <= 0) { sfx.click(); clickT = 0.09; }
      const b = bobberTarget(day);
      if (Math.random() < dt * 22) splash(b.x + (Math.random() - 0.5) * 70, b.y + 10, 2);
      // fish drawn closer as progress grows
      const dist = day.bobber.dist * (1 - day.progress * 0.72);
      view.bobberPos = { x: 330 + dist * 480, y: WATER_Y + 14 + dist * 66 };
      if (result === 'landed') {
        const fish = landFish(day);
        view.caughtFish = fish;
        day.phase = 'caught';
        caughtT = 0;
        view.bobberPos = null;
        splash(300, WATER_Y + 30, 34, 'rgba(255,226,140,0.95)');
        sfx.coin();
        if (day.earned >= 780) setTimeout(() => sfx.fanfare(), 250);
      } else if (result) {
        escape(result);
      } else if (day.timeLeft <= 0) {
        endDay();
      }
      break;
    }
    case 'caught': {
      caughtT += dt;
      break;
    }
    default: break;
  }
}

function endDay() {
  if (day.phase === 'over') return;
  day.phase = 'over';
  day.won = dayVerdict(day).won;
  if (day.won) sfx.fanfare(); else sfx.dusk();
}

function draw() {
  const t = shot ? 12.34 : elapsed;
  drawScene(ctx, day, view, t);
  drawPanel(ctx, day, view);
  if (day.phase === 'title') drawTitle(ctx, day, t);
  if (day.phase === 'over') drawDayOver(ctx, day, dayVerdict(day), t);
  if (day.paused && !shot) {
    ctx.fillStyle = 'rgba(8,28,44,0.55)';
    ctx.fillRect(0, 0, SCENE_W, 720);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏸ Paused — P to resume', SCENE_W / 2, 360);
    ctx.textAlign = 'left';
  }
}

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function press() {
  ensureAudio(day.muted);
  startPad();
  if (day.phase === 'title') { startDay(); return; }
  if (day.phase === 'over') { startDay(); return; }
  if (day.phase === 'bite') { hookFish(); holding = true; return; }
  if (day.phase === 'idle' || day.phase === 'caught') { beginCharge(); holding = true; return; }
  holding = true;
}

function release() {
  if (day.phase === 'charging') releaseCast();
  holding = false;
  view.reeling = false;
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    e.preventDefault();
    if (key === 'enter' && day.earned >= 780 && day.phase !== 'title' && day.phase !== 'over') { endDay(); return; }
    press();
    return;
  }
  ensureAudio(day.muted);
  if (key === '1' || key === '2' || key === '3') {
    if (day.phase === 'idle' || day.phase === 'caught' || day.phase === 'shop') {
      day.spot = Number(key) - 1;
      say(SPOTS[day.spot].name + ' — ' + SPOTS[day.spot].blurb, 2.2);
    }
  } else if (key === 'b') {
    if (day.phase === 'idle' || day.phase === 'caught') day.phase = 'shop';
    else if (day.phase === 'shop') day.phase = 'idle';
  } else if (key === 'escape') {
    if (day.phase === 'shop') day.phase = 'idle';
  } else if (key === 'p') {
    day.paused = !day.paused;
  } else if (key === 'm') {
    day.muted = !day.muted;
    setMuted(day.muted);
    say(day.muted ? '🔇 Sound off' : '🔊 Sound on', 1.4);
  } else if (key === 'r') {
    startDay();
  } else if (day.phase === 'shop' && '4567'.includes(key)) {
    const i = Number(key) - 4;
    if (buyBait(day, i)) { sfx.buy(); say(BAITS[i].name + ' on the hook. ' + BAITS[i].note, 2.2); }
    else { sfx.deny(); say('Not enough coins for ' + BAITS[i].name + '.', 2); }
  } else if (day.phase === 'shop' && '890'.includes(key)) {
    const item = GEAR['890'.indexOf(key)];
    if (buyGear(day, item.id)) { sfx.buy(); say(item.name + ' upgraded! ' + item.note, 2.2); }
    else { sfx.deny(); say('Cannot buy ' + item.name + ' yet.', 2); }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') { e.preventDefault(); release(); }
});

canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (1280 / rect.width);
  const my = (e.clientY - rect.top) * (720 / rect.height);
  ensureAudio(day.muted);
  startPad();
  if (mx > SCENE_W) {
    // panel clicks: shop rows when the shop is open, else open it
    if (day.phase === 'shop') {
      const row = Math.floor((my - 212) / 30);
      if (row >= 0 && row < 4) { if (buyBait(day, row)) sfx.buy(); else sfx.deny(); }
      const grow = Math.floor((my - 384) / 30);
      if (grow >= 0 && grow < 3) { if (buyGear(day, GEAR[grow].id)) sfx.buy(); else sfx.deny(); }
      if (my > 540) day.phase = 'idle';
    } else if (day.phase === 'idle' || day.phase === 'caught') {
      day.phase = 'shop';
    }
    return;
  }
  if (day.phase === 'idle' || day.phase === 'caught') {
    // click a spot zone to move there
    const zones = [430, 600, 768];
    zones.forEach((zx, i) => {
      if (Math.abs(mx - zx) < 80 && my > WATER_Y - 10 && my < WATER_Y + 130) day.spot = i;
    });
  }
  press();
});
window.addEventListener('mouseup', release);

if (shot) applyShot(day, view, shot);
window.__mosslight = { get day() { return day; }, view, startDay, press, release };
requestAnimationFrame(frame);
