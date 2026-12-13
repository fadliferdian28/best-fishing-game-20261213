// Fish portraits drawn from species data: each fish looks like itself, no images needed.

export function drawFish(ctx, species, x, y, length, angle, flip, wiggle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  const L = length;
  const depthRatio = { slim: 0.30, deep: 0.46, trout: 0.36, pike: 0.26, koi: 0.40, eel: 0.18, sturgeon: 0.34 }[species.shape] || 0.34;
  const H = L * depthRatio;
  const bend = Math.sin(wiggle) * L * 0.06;

  // tail fin, sweeping with the wiggle
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, bend * 0.4);
  ctx.quadraticCurveTo(-L * 0.66, -H * 0.85 + bend, -L * 0.72, -H * 0.95 + bend);
  ctx.quadraticCurveTo(-L * 0.60, bend * 0.6, -L * 0.72, H * 0.95 + bend);
  ctx.quadraticCurveTo(-L * 0.62, H * 0.7 + bend, -L * 0.42, bend * 0.4);
  ctx.fill();

  // body: a tapered lens from nose to tail peduncle
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.bezierCurveTo(L * 0.30, -H * 0.62, -L * 0.18, -H * 0.52, -L * 0.46, bend * 0.4);
  ctx.bezierCurveTo(-L * 0.18, H * 0.52, L * 0.30, H * 0.62, L * 0.52, 0);
  ctx.fill();

  if (species.stripes) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(38,66,34,0.55)';
    for (let i = 0; i < 5; i++) {
      const sx = L * (0.28 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(sx, 0, L * 0.045, H * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (species.speckles) {
    ctx.fillStyle = 'rgba(90,40,24,0.65)';
    for (let i = 0; i < 14; i++) {
      const px = L * (0.36 - (i % 7) * 0.12);
      const py = ((i * 37) % 10 - 5) / 5 * H * 0.34;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, L * 0.016), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (species.patches) {
    ctx.fillStyle = 'rgba(224,110,58,0.85)';
    ctx.beginPath(); ctx.ellipse(L * 0.18, -H * 0.16, L * 0.17, H * 0.30, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-L * 0.22, H * 0.10, L * 0.13, H * 0.26, 0.5, 0, Math.PI * 2); ctx.fill();
  }

  // dorsal and pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.10, -H * 0.44);
  ctx.quadraticCurveTo(-L * 0.08, -H * 0.95, -L * 0.30, -H * 0.40);
  ctx.quadraticCurveTo(-L * 0.08, -H * 0.34, L * 0.10, -H * 0.44);
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.22, H * 0.20);
  ctx.quadraticCurveTo(L * 0.02, H * 0.78, -L * 0.12, H * 0.72);
  ctx.quadraticCurveTo(L * 0.02, H * 0.34, L * 0.22, H * 0.20);
  ctx.fill();
  ctx.globalAlpha = 1;

  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(30,40,40,0.45)';
  ctx.lineWidth = Math.max(1.2, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.30, 0, H * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#17242b';
  ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(2, L * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(L * 0.39, -H * 0.18, Math.max(0.8, L * 0.012), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,40,0.6)';
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.46, H * 0.10, L * 0.40, H * 0.10);
  ctx.stroke();

  if (species.crown) drawCrown(ctx, L * 0.34, -H * 0.52, L * 0.20);
  ctx.restore();
}

function drawCrown(ctx, x, y, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = '#a86f0a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(-w / 2, -w * 0.42);
  ctx.lineTo(-w * 0.22, -w * 0.12);
  ctx.lineTo(0, -w * 0.58);
  ctx.lineTo(w * 0.22, -w * 0.12);
  ctx.lineTo(w / 2, -w * 0.42);
  ctx.lineTo(w / 2, 0);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d94f6a';
  ctx.beginPath(); ctx.arc(0, -w * 0.16, w * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function tierStars(tier) {
  return '★'.repeat(tier + 1) + '☆'.repeat(Math.max(0, 4 - tier));
}
