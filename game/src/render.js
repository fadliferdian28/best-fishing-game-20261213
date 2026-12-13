// Mosslight Pier rendering: dawn-to-dusk lake, pier, fisher, line, and the day ledger panel.
import { SPOTS, BAITS, GEAR, QUOTA_COINS, clockLabel, sunFrac, safeTension } from './logic.js';
import { drawFish, tierStars } from './fishart.js';

export const W = 1280, H = 720;
export const SCENE_W = 872;
export const WATER_Y = 438;
export const PIER_X = 118, PIER_Y = 402;

export function rodTip(day, view) {
  const bend = day.phase === 'reeling' ? day.tension * 46 : day.phase === 'charging' ? day.power * 26 : 8;
  const lift = day.phase === 'charging' ? day.power * 30 : 0;
  return { x: PIER_X + 128 - bend * 0.35, y: PIER_Y - 138 - lift + bend };
}

export function bobberTarget(day) {
  const dist = day.bobber ? day.bobber.dist : 0.5;
  return { x: 330 + dist * 480, y: WATER_Y + 14 + dist * 66 };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return 'rgb(' + c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',') + ')';
}

function skyColors(frac) {
  // dawn gold -> midday blue -> dusk ember
  if (frac < 0.5) {
    const t = frac * 2;
    return { top: mix([64, 92, 140], [74, 148, 205], t), mid: mix([238, 164, 104], [168, 216, 238], t),
      low: mix([255, 205, 140], [222, 242, 246], t), water: mix([38, 96, 120], [30, 116, 150], t),
      deep: mix([16, 52, 78], [12, 70, 104], t) };
  }
  const t = (frac - 0.5) * 2;
  return { top: mix([74, 148, 205], [52, 48, 96], t), mid: mix([168, 216, 238], [232, 122, 84], t),
    low: mix([222, 242, 246], [255, 176, 102], t), water: mix([30, 116, 150], [34, 74, 104], t),
    deep: mix([12, 70, 104], [10, 34, 58], t) };
}

export function drawScene(ctx, day, view, t) {
  const frac = sunFrac(day);
  const sky = skyColors(frac);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.62, sky.mid); grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);

  // sun travelling its arc, moon lantern rising at dusk
  const sunX = 120 + frac * 640;
  const sunY = 330 - Math.sin(frac * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,110,0.45)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();

  drawClouds(ctx, t, frac);
  drawHills(ctx, frac);
  drawReeds(ctx, t);
  drawWater(ctx, day, sky, t, sunX);
  drawSpotMarkers(ctx, day, t);
  drawPier(ctx, t);
  drawFisher(ctx, day, view, t);
  drawLineAndBobber(ctx, day, view, t);
  drawParticles(ctx, view);
  drawSceneHud(ctx, day, view);
  if (day.phase === 'reeling') drawTensionMeter(ctx, day);
  if (day.phase === 'charging') drawPowerMeter(ctx, day);
  if (day.phase === 'bite') drawBiteMark(ctx, day, t);
  if (day.phase === 'caught' && view.caughtFish) drawCaughtCard(ctx, day, view, t);
  if (day.messageT > 0 && day.message) drawMessage(ctx, day.message);
}

function drawClouds(ctx, t, frac) {
  ctx.fillStyle = 'rgba(255,252,244,0.82)';
  const clouds = [[150, 92, 1], [430, 64, 0.75], [680, 118, 1.15], [300, 150, 0.6]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + t * 6 * s) % (SCENE_W + 220)) - 110;
    ctx.beginPath();
    ctx.ellipse(x, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * s, cy + 6 * s, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 44 * s, cy + 8 * s, 40 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(40,60,80,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = 520 + i * 56 + Math.sin(t * 0.7 + i) * 8;
    const by = 120 + (i % 2) * 26 + Math.cos(t * 1.3 + i * 2) * 4;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, frac) {
  const layers = [
    { y: 348, amp: 52, color: mix([92, 130, 128], [64, 70, 104], frac), seed: 1.7 },
    { y: 392, amp: 38, color: mix([62, 108, 92], [40, 56, 76], frac), seed: 4.2 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= SCENE_W; x += 24) {
      const y = layer.y - Math.abs(Math.sin(x * 0.006 + layer.seed)) * layer.amp - Math.sin(x * 0.017 + layer.seed * 2) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE_W, WATER_Y);
    ctx.closePath();
    ctx.fill();
  }
  // pine silhouettes on the near hill
  ctx.fillStyle = mix([36, 78, 62], [24, 40, 56], frac);
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 34 + ((i * 53) % 17);
    const base = 414 - Math.abs(Math.sin(x * 0.006 + 4.2)) * 34;
    const hgt = 30 + ((i * 29) % 22);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x + 9, base);
    ctx.lineTo(x - 9, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.5, base - 4, 3, 7);
  }
}

function drawReeds(ctx, t) {
  ctx.strokeStyle = '#3f7a4e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    const x = 648 + i * 10 + ((i * 37) % 7);
    const sway = Math.sin(t * 1.6 + i * 0.8) * 5;
    const hgt = 58 + ((i * 41) % 44);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y + 20 - hgt, 4, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, day, sky, t, sunX) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.water);
  grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);
  // sun glitter path
  ctx.fillStyle = 'rgba(255,224,150,0.35)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6;
    const spread = 16 + i * 2.6;
    const x = sunX + Math.sin(i * 12.9898 + Math.floor(t * 3) * 0.7) * spread;
    const w = 12 + ((i * 29) % 26);
    ctx.globalAlpha = 0.10 + 0.22 * Math.abs(Math.sin(t * 2.4 + i * 1.3));
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.globalAlpha = 1;
  // drifting wave strokes
  ctx.strokeStyle = 'rgba(220,245,250,0.30)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 18) {
      const yy = y + Math.sin(x * 0.03 + t * 1.8 + row * 1.7) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // shadow fish cruising under the surface
  ctx.fillStyle = 'rgba(10,40,60,0.34)';
  for (let i = 0; i < 5; i++) {
    const speed = 14 + i * 5;
    const x = ((i * 211 + t * speed) % (SCENE_W + 160)) - 80;
    const y = WATER_Y + 92 + i * 34 + Math.sin(t * 1.4 + i * 2.2) * 7;
    const s = 0.8 + (i % 3) * 0.35;
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 8.5, 0, 0, Math.PI * 2);
    ctx.moveTo(-28, 0); ctx.lineTo(-44, -10); ctx.lineTo(-44, 10); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // lily pads
  for (let i = 0; i < 6; i++) {
    const x = 560 + ((i * 97) % 260);
    const y = WATER_Y + 120 + ((i * 61) % 110);
    ctx.fillStyle = 'rgba(58,128,74,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(t * 1.5 + i) * 2, 24, 7.5, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = '#f6b8cd';
      ctx.beginPath(); ctx.arc(x + 8, y - 4, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSpotMarkers(ctx, day, t) {
  // three cast zones: shallows, reedbed, lantern deep
  const zones = [
    { x: 430, label: '1 Shallows' },
    { x: 600, label: '2 Reedbed' },
    { x: 768, label: '3 Lantern Deep' },
  ];
  zones.forEach((zone, i) => {
    const active = day.spot === i;
    const y = WATER_Y + 40 + i * 30;
    ctx.strokeStyle = active ? 'rgba(255,226,140,0.95)' : 'rgba(255,255,255,0.34)';
    ctx.lineWidth = active ? 3 : 1.6;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.ellipse(zone.x, y, 74, 15 + Math.sin(t * 2 + i) * 1.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = (active ? 'bold ' : '') + '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#ffe28c' : 'rgba(255,255,255,0.78)';
    ctx.fillText(zone.label, zone.x, y + 36);
    if (i === 2) drawLanternBuoy(ctx, zone.x + 58, y - 6, t);
  });
}

function drawLanternBuoy(ctx, x, y, t) {
  const bob = Math.sin(t * 2.1) * 3;
  ctx.fillStyle = '#8c4a2d';
  ctx.beginPath(); ctx.ellipse(x, y + bob + 12, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d3a22'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y + bob + 10); ctx.lineTo(x, y + bob - 22); ctx.stroke();
  const glow = ctx.createRadialGradient(x, y + bob - 30, 2, x, y + bob - 30, 44);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46, y + bob - 76, 92, 92);
  ctx.fillStyle = '#ffdf8e';
  ctx.fillRect(x - 7, y + bob - 40, 14, 18);
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2;
  ctx.strokeRect(x - 7, y + bob - 40, 14, 18);
}

function drawPier(ctx, t) {
  // posts into the water
  ctx.fillStyle = '#5d4028';
  for (const px of [26, 96, 166, 232]) {
    ctx.fillRect(px, PIER_Y + 8, 13, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(px + 6, WATER_Y + 92, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d4028';
  }
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a5f38' : '#96693f';
    ctx.fillRect(4 + i * 31, PIER_Y, 29, 13);
  }
  ctx.fillStyle = '#6e4a2a';
  ctx.fillRect(0, PIER_Y + 13, 284, 7);
  // bucket, crate, coiled rope
  ctx.fillStyle = '#b0483a';
  ctx.beginPath();
  ctx.moveTo(38, PIER_Y - 26); ctx.lineTo(66, PIER_Y - 26); ctx.lineTo(62, PIER_Y); ctx.lineTo(42, PIER_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c2f26'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(52, PIER_Y - 26, 14, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(196, PIER_Y - 30, 38, 30);
  ctx.strokeStyle = '#7c5527'; ctx.lineWidth = 2;
  ctx.strokeRect(196, PIER_Y - 30, 38, 30);
  ctx.beginPath(); ctx.moveTo(196, PIER_Y - 30); ctx.lineTo(234, PIER_Y); ctx.moveTo(234, PIER_Y - 30); ctx.lineTo(196, PIER_Y); ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(160, PIER_Y - 3, 19, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(160, PIER_Y - 7, 13, 4, 0, 0, Math.PI * 2); ctx.stroke();
  // pier lantern post
  const lx = 258, ly = PIER_Y - 96;
  ctx.fillStyle = '#4c3420';
  ctx.fillRect(lx - 3, ly, 6, 96);
  const glow = ctx.createRadialGradient(lx, ly - 12, 2, lx, ly - 12, 52);
  glow.addColorStop(0, 'rgba(255,216,130,0.9)');
  glow.addColorStop(1, 'rgba(255,216,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 54, ly - 66, 108, 108);
  ctx.fillStyle = '#ffe2a0';
  ctx.fillRect(lx - 8, ly - 24, 16, 21);
  ctx.strokeStyle = '#4c3420'; ctx.lineWidth = 2.2;
  ctx.strokeRect(lx - 8, ly - 24, 16, 21);
  ctx.fillStyle = '#4c3420';
  ctx.beginPath(); ctx.moveTo(lx - 12, ly - 24); ctx.lineTo(lx, ly - 36); ctx.lineTo(lx + 12, ly - 24); ctx.closePath(); ctx.fill();
}

function drawFisher(ctx, day, view, t) {
  const x = PIER_X, feet = PIER_Y;
  const bob = Math.sin(t * 2) * 1.6;
  const lean = day.phase === 'reeling' ? day.tension * 10 : day.phase === 'charging' ? -day.power * 8 : 0;
  // legs and boots
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, feet - 52 + bob); ctx.lineTo(x - 13, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, feet - 52 + bob); ctx.lineTo(x + 19, feet - 4); ctx.stroke();
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x - 24, feet - 7, 22, 8);
  ctx.fillRect(x + 10, feet - 7, 22, 8);
  // coat body
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.moveTo(x - 19 + lean * 0.4, feet - 50 + bob);
  ctx.quadraticCurveTo(x - 22 + lean, feet - 104 + bob, x - 4 + lean, feet - 116 + bob);
  ctx.quadraticCurveTo(x + 20 + lean, feet - 112 + bob, x + 20 + lean * 0.5, feet - 50 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a84a2d';
  ctx.fillRect(x - 19 + lean * 0.4, feet - 58 + bob, 40, 9);
  // scarf
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.ellipse(x + 3 + lean, feet - 114 + bob, 15, 7, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 8 + lean, feet - 110 + bob);
  ctx.quadraticCurveTo(x - 26 + lean, feet - 92 + bob + Math.sin(t * 3.2) * 4, x - 20 + lean, feet - 76 + bob);
  ctx.lineTo(x - 6 + lean, feet - 84 + bob);
  ctx.closePath(); ctx.fill();
  // head, hat, hair
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(x + 5 + lean, feet - 132 + bob, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a22';
  ctx.beginPath(); ctx.arc(x - 2 + lean, feet - 126 + bob, 13, Math.PI * 0.55, Math.PI * 1.5); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(x + 5 + lean, feet - 144 + bob, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 5 + lean, feet - 150 + bob, 15, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8c5a2b';
  ctx.fillRect(x - 10 + lean, feet - 148 + bob, 30, 5);
  // eye and smile
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(x + 13 + lean, feet - 132 + bob, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x + 12 + lean, feet - 124 + bob, 5, 0.2, 1.5); ctx.stroke();
  // arms to the rod grip
  const grip = { x: x + 34 + lean, y: feet - 96 + bob };
  ctx.strokeStyle = '#c95f3d'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 12 + lean, feet - 106 + bob); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6 + lean, feet - 100 + bob); ctx.lineTo(grip.x - 14, grip.y + 16); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 14, grip.y + 16, 5.6, 0, Math.PI * 2); ctx.fill();
  // rod, bending under load
  const tip = rodTip(day, view);
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 24);
  ctx.quadraticCurveTo(grip.x + 52, grip.y - 58, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,180,0.9)'; ctx.lineWidth = 1.6;
  for (const f of [0.42, 0.66, 0.88]) {
    const px = lerp(grip.x, tip.x, f), py = lerp(grip.y, tip.y, f) - Math.sin(f * Math.PI) * 14;
    ctx.beginPath(); ctx.arc(px, py + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#37506b';
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 14, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9e6ee'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 14, 5, t * (view.reeling ? 9 : 0), t * (view.reeling ? 9 : 0) + 4); ctx.stroke();
}

function drawLineAndBobber(ctx, day, view, t) {
  const tip = rodTip(day, view);
  if (day.phase === 'title' || day.phase === 'over') return;
  if (day.phase === 'idle' || day.phase === 'charging' || day.phase === 'shop') {
    // lure dangling from the tip, aim arc preview while charging
    const sway = Math.sin(t * 2.6) * 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + sway, tip.y + 44); ctx.stroke();
    drawBobber(ctx, tip.x + sway, tip.y + 50);
    if (day.phase === 'charging') {
      const target = { x: 330 + (0.12 + day.power * 0.88) * 480, y: WATER_Y + 20 + day.power * 60 };
      ctx.strokeStyle = 'rgba(255,226,140,0.75)';
      ctx.setLineDash([4, 9]); ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) - 130 - day.power * 90, target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffe28c'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(target.x, target.y, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    return;
  }
  const b = view.bobberPos || bobberTarget(day);
  const taut = day.phase === 'reeling';
  ctx.strokeStyle = taut ? 'rgba(255,240,200,0.98)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = taut ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(b.x, b.y);
  else ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + 26, b.x, b.y);
  ctx.stroke();
  if (day.phase === 'reeling' && day.fish) {
    // the fish on the end of the line, thrashing at the surface
    const len = 92 + day.fish.kg * 9;
    const splashR = 44 + Math.sin(t * 14) * 9;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, splashR, splashR * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, splashR * 0.62, splashR * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
    drawFish(ctx, day.fish.species, b.x, b.y + 8, len, -0.5 + Math.sin(t * 9) * 0.22, true, t * 16);
    ctx.strokeStyle = 'rgba(255,240,200,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - len * 0.36, b.y - len * 0.16); ctx.stroke();
  } else if (day.phase !== 'caught') {
    const dip = day.phase === 'bite' ? 9 + Math.sin(t * 22) * 3 : Math.sin(t * 2.8) * 2.6;
    drawBobber(ctx, b.x, b.y + dip);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    const rr = 16 + ((t * 26) % 30);
    ctx.globalAlpha = Math.max(0, 0.65 - rr / 70);
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, rr, rr * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawBobber(ctx, x, y) {
  ctx.fillStyle = '#e34a3a';
  ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e34a3a';
  ctx.fillRect(x - 1.6, y - 17, 3.2, 10);
}

function drawParticles(ctx, view) {
  for (const p of view.particles || []) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panelBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawSceneHud(ctx, day, view) {
  // spot + bait chips, top-left of the scene
  const spot = SPOTS[day.spot];
  ctx.textAlign = 'left';
  panelBox(ctx, 16, 16, 330, 64, 12);
  ctx.fillStyle = 'rgba(10,34,52,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,140,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('🎣 ' + spot.name, 30, 44);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.92)';
  ctx.fillText('Bait: ' + BAITS[day.bait].name + '   ·   keys 1/2/3 move spot', 30, 68);
  // clock chip top-right of scene
  panelBox(ctx, SCENE_W - 176, 16, 160, 64, 12);
  ctx.fillStyle = 'rgba(10,34,52,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,140,0.5)'; ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('☀ ' + clockLabel(day), SCENE_W - 96, 48);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.fillText(day.timeLeft > 60 ? Math.ceil(day.timeLeft / 60) + ' min of light left' : Math.ceil(day.timeLeft) + 's — dusk!', SCENE_W - 96, 70);
  ctx.textAlign = 'left';
}

function drawPowerMeter(ctx, day) {
  const x = 300, y = 640, w = 420, h = 26;
  panelBox(ctx, x - 14, y - 40, w + 28, h + 56, 12);
  ctx.fillStyle = 'rgba(10,34,52,0.8)'; ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — release in the golden zone for ' + SPOTS[day.spot].name, x + w / 2, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);
  const sweet = SPOTS[day.spot].depth;
  ctx.fillStyle = 'rgba(255,210,90,0.85)';
  ctx.fillRect(x + (sweet - 0.13) * w, y, 0.26 * w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.7, '#f2c94c'); grad.addColorStop(1, '#e34a3a');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, day.power * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'left';
}

function drawTensionMeter(ctx, day) {
  const x = 262, y = 618, w = 500, h = 30;
  const safe = safeTension(day);
  panelBox(ctx, x - 16, y - 52, w + 32, h + 72, 14);
  ctx.fillStyle = 'rgba(10,34,52,0.84)'; ctx.fill();
  ctx.strokeStyle = day.surge > 0.4 ? 'rgba(255,120,90,0.95)' : 'rgba(255,226,140,0.55)';
  ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  const label = day.surge > 0.4 ? '⚠ IT RUNS! Ease off — do not hold!' : 'LINE TENSION — hold SPACE to reel, stay in the green';
  ctx.fillText(label, x + w / 2, y - 22);
  ctx.fillStyle = 'rgba(90,160,220,0.55)';
  ctx.fillRect(x, y, safe.low * w, h);
  ctx.fillStyle = 'rgba(110,205,120,0.9)';
  ctx.fillRect(x + safe.low * w, y, (safe.high - safe.low) * w, h);
  ctx.fillStyle = 'rgba(227,74,58,0.9)';
  ctx.fillRect(x + safe.high * w, y, (1 - safe.high) * w, h);
  ctx.fillStyle = '#fff7e8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('SLACK', x + safe.low * w / 2, y + 20);
  ctx.fillText('SAFE', x + (safe.low + safe.high) / 2 * w, y + 20);
  ctx.fillText('SNAP!', x + (safe.high + 1) / 2 * w, y + 20);
  const nx = x + Math.min(1, day.tension) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 20); ctx.lineTo(nx + 9, y - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.4, y - 4, 4.8, h + 8);
  // landing progress
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, y + h + 8, w, 10);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x, y + h + 8, day.progress * w, 10);
  ctx.fillStyle = 'rgba(255,244,214,0.95)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('to the net: ' + Math.round(day.progress * 100) + '%', x + w / 2, y + h + 34);
  ctx.textAlign = 'left';
}

function drawBiteMark(ctx, day, t) {
  const b = bobberTarget(day);
  const pulse = 1 + Math.sin(t * 16) * 0.16;
  ctx.save();
  ctx.translate(b.x, b.y - 74);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e34a3a';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 14);
  ctx.restore();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BITE! Press SPACE!', b.x, b.y - 116);
  ctx.textAlign = 'left';
}

function drawCaughtCard(ctx, day, view, t) {
  const fish = view.caughtFish;
  const x = 236, y = 150, w = 440, h = 252;
  panelBox(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(255,248,226,0.97)'; ctx.fill();
  ctx.strokeStyle = '#c98f2d'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#7a4d14';
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✦ LANDED! Catch #' + day.catches.length + ' ✦', x + w / 2, y + 36);
  drawFish(ctx, fish.species, x + w / 2, y + 108, 250, Math.sin(t * 5) * 0.05, false, t * 7);
  ctx.fillStyle = '#3d2c14';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(fish.species.name, x + w / 2, y + 186);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#7a4d14';
  ctx.fillText(tierStars(fish.species.tier) + '   ' + fish.kg.toFixed(2) + ' kg   ·   worth ' + fish.value + ' coins', x + w / 2, y + 216);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(90,64,30,0.85)';
  ctx.fillText('SPACE to cast again · B for the tackle shop', x + w / 2, y + 240);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, text) {
  ctx.font = 'bold 24px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  panelBox(ctx, (SCENE_W - w) / 2, 96, w, 46, 12);
  ctx.fillStyle = 'rgba(10,34,52,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,140,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.textAlign = 'center';
  ctx.fillText(text, SCENE_W / 2, 127);
  ctx.textAlign = 'left';
}

// ---------- the day ledger panel: catch log + tackle shop ----------
export function drawPanel(ctx, day, view) {
  const x = SCENE_W;
  const grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#173d57');
  grad.addColorStop(1, '#0e2c42');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = '#c98f2d';
  ctx.fillRect(x, 0, 4, H);
  const px = x + 22, pw = W - x - 44;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('🌿 Mosslight Pier', px, 42);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  ctx.fillText('One golden day · earn ' + QUOTA_COINS + ' coins by dusk', px, 66);

  // quota bar
  const qy = 82;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  panelBox(ctx, px, qy, pw, 26, 8); ctx.fill();
  const frac = Math.min(1, day.earned / QUOTA_COINS);
  const qgrad = ctx.createLinearGradient(px, 0, px + pw, 0);
  qgrad.addColorStop(0, '#e8a04c'); qgrad.addColorStop(1, '#ffd94d');
  ctx.fillStyle = qgrad;
  if (frac > 0) { panelBox(ctx, px, qy, Math.max(26, pw * frac), 26, 8); ctx.fill(); }
  ctx.fillStyle = '#10283c';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('🪙 ' + day.earned + ' / ' + QUOTA_COINS + ' coins earned', px + 12, qy + 19);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Purse: ' + day.coins + 'c', px, qy + 52);
  ctx.textAlign = 'right';
  ctx.fillText('🐟 Caught: ' + day.catches.length, px + pw, qy + 52);
  ctx.textAlign = 'left';

  if (day.phase === 'shop') drawShop(ctx, day, view, px, 168, pw);
  else drawLog(ctx, day, px, 168, pw);
  drawShopStrip(ctx, day, px, 566, pw);
}

function drawLog(ctx, day, px, y, pw) {
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('📜 Catch Log — what the day is worth', px, y);
  ctx.strokeStyle = 'rgba(255,226,140,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px, y + 10); ctx.lineTo(px + pw, y + 10); ctx.stroke();
  const rows = day.catches.slice(-8);
  if (rows.length === 0) {
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = 'rgba(255,244,214,0.75)';
    ctx.fillText('No catches yet. The lake is waiting…', px, y + 42);
    ctx.fillText('Hold SPACE to charge your first cast.', px, y + 68);
  }
  rows.forEach((c, i) => {
    const ry = y + 38 + i * 34;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      panelBox(ctx, px - 6, ry - 21, pw + 12, 30, 7); ctx.fill();
    }
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#fff7e8';
    const num = day.catches.length - rows.length + i + 1;
    ctx.fillText('#' + num + ' ' + c.name, px, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(c.kg.toFixed(2) + 'kg · ' + c.value + 'c', px + pw, ry);
    ctx.textAlign = 'left';
  });
  const totalKg = day.catches.reduce((a, c) => a + c.kg, 0);
  const fy = y + 38 + Math.max(rows.length, 2) * 34 + 8;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Day total: ' + day.earned + 'c · ' + totalKg.toFixed(1) + ' kg · ' + day.lost + ' lost', px, fy);
  if (day.earned >= QUOTA_COINS) {
    ctx.fillStyle = '#9fe8a8';
    ctx.fillText('★ Quota met! ENTER ends the day in glory.', px, fy + 26);
  }
}

function drawShop(ctx, day, view, px, y, pw) {
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('🛒 Tackle Shop — click or press a number', px, y);
  ctx.strokeStyle = 'rgba(255,226,140,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px, y + 10); ctx.lineTo(px + pw, y + 10); ctx.stroke();
  let ry = y + 44;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,233,176,0.8)';
  ctx.fillText('BAIT (keys 4–7)', px, ry); ry += 8;
  BAITS.forEach((bait, i) => {
    ry += 30;
    const owned = day.baitOwned[i];
    const active = day.bait === i;
    if (active) { ctx.fillStyle = 'rgba(255,217,77,0.16)'; panelBox(ctx, px - 6, ry - 21, pw + 12, 29, 7); ctx.fill(); }
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = active ? '#ffd94d' : '#fff7e8';
    ctx.fillText((i + 4) + '. ' + bait.name + (active ? '  ● in use' : ''), px, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#9fe8a8' : (day.coins >= bait.price ? '#ffd94d' : '#e88a7a');
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(owned ? 'owned' : bait.price + 'c', px + pw, ry);
    ctx.textAlign = 'left';
  });
  ry += 22;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,233,176,0.8)';
  ctx.fillText('GEAR (keys 8 / 9 / 0)', px, ry); ry += 8;
  GEAR.forEach((item, i) => {
    ry += 30;
    const level = day.gear[item.id];
    const maxed = level >= item.prices.length;
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#fff7e8';
    ctx.fillText([8, 9, 0][i] + '. ' + item.name + '  ' + '●'.repeat(level) + '○'.repeat(2 - level), px, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = maxed ? '#9fe8a8' : (day.coins >= item.prices[level] ? '#ffd94d' : '#e88a7a');
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(maxed ? 'MAX' : item.prices[level] + 'c', px + pw, ry);
    ctx.textAlign = 'left';
  });
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  ctx.fillText('B or ESC — back to the pier. The clock keeps ticking!', px, ry + 36);
}

function drawShopStrip(ctx, day, px, y, pw) {
  ctx.strokeStyle = 'rgba(255,226,140,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px, y - 14); ctx.lineTo(px + pw, y - 14); ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('🛒 Tackle Shop  (press B)', px, y + 12);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.92)';
  const lines = [
    'Glow Midge bait 45c · Moon Pearl Lure 110c',
    'Braided Line ' + (day.gear.line >= 2 ? 'MAX' : [60, 140][day.gear.line] + 'c') +
      ' · Willow Rod ' + (day.gear.rod >= 2 ? 'MAX' : [70, 160][day.gear.rod] + 'c') +
      ' · Net ' + (day.gear.net >= 2 ? 'MAX' : [55, 130][day.gear.net] + 'c'),
    'Deeper spot + better bait = rarer, richer fish.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, px, y + 40 + i * 25));
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(255,244,214,0.66)';
  ctx.fillText('SPACE cast/hook/reel · 1/2/3 spot · P pause · M mute · R restart', px, y + 122);
}

export function drawTitle(ctx, day, t) {
  ctx.fillStyle = 'rgba(8,28,44,0.45)';
  ctx.fillRect(0, 0, SCENE_W, H);
  const x = 116, y = 118, w = 640, h = 430;
  panelBox(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(255,248,226,0.97)'; ctx.fill();
  ctx.strokeStyle = '#c98f2d'; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a4d14';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('✦ ONE GOLDEN DAY ✦', x + w / 2, y + 48);
  ctx.fillStyle = '#23405c';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('Mosslight Pier', x + w / 2, y + 112);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#7a4d14';
  ctx.fillText('The pier rent is due at dusk. The lake owes you ' + QUOTA_COINS + ' coins.', x + w / 2, y + 146);
  const how = [
    '🎣  Hold SPACE to charge a cast — land in the golden zone',
    '❗  Press SPACE the instant the bite mark flashes',
    '🎚  Hold & release to reel: keep tension in the green,',
    '      ease off when the fish runs or the line snaps',
    '🛒  Spend coins on bait & gear (B) — deeper water, richer fish',
    '👑  Somewhere in Lantern Deep swims the Gilded King…',
  ];
  ctx.textAlign = 'left';
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#3d2c14';
  how.forEach((line, i) => ctx.fillText(line, x + 74, y + 196 + i * 31));
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(168,74,45,' + pulse + ')';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('▶  Press SPACE or click to start fishing', x + w / 2, y + h - 34);
  ctx.textAlign = 'left';
}

export function drawDayOver(ctx, day, verdict, t) {
  ctx.fillStyle = 'rgba(8,24,40,0.55)';
  ctx.fillRect(0, 0, SCENE_W, H);
  const x = 136, y = 108, w = 600, h = 470;
  panelBox(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(255,248,226,0.98)'; ctx.fill();
  ctx.strokeStyle = verdict.won ? '#c98f2d' : '#7a6a55'; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = verdict.won ? '#a84a2d' : '#4a5a6b';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(verdict.won ? '🌅 Quota Met!' : '🌙 Dusk Falls…', x + w / 2, y + 70);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#7a4d14';
  ctx.fillText(verdict.won
    ? 'The rent is paid, the lanterns are lit, the pier is yours.'
    : 'Short of the rent — but the lake remembers you. Tomorrow, again.', x + w / 2, y + 104);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#3d2c14';
  const rows = [
    'Coins earned:  ' + verdict.earned + ' / ' + verdict.quota,
    'Fish caught:  ' + verdict.count + '   (' + verdict.totalKg + ' kg in all)',
    'Casts:  ' + verdict.casts + '      Lost:  ' + verdict.lost,
    verdict.best ? 'Best catch:  ' + verdict.best.name + ' — ' + verdict.best.value + 'c' : 'Best catch:  —',
  ];
  rows.forEach((row, i) => ctx.fillText(row, x + w / 2, y + 162 + i * 40));
  // stars for the day
  const stars = verdict.won ? (verdict.earned >= QUOTA_COINS * 1.5 ? 3 : 2) : (verdict.earned >= QUOTA_COINS * 0.6 ? 1 : 0);
  ctx.font = '44px Georgia, serif';
  ctx.fillStyle = '#e8a04c';
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w / 2, y + 356);
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.fillStyle = 'rgba(168,74,45,' + pulse + ')';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Press R or SPACE for a new day', x + w / 2, y + h - 40);
  ctx.textAlign = 'left';
}
