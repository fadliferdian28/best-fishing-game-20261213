// Synthesised WebAudio: plops, splashes, reel clicks, a soft dawn pad. No audio files.

let ctx = null;
let master = null;
let padNodes = null;

export function ensureAudio(muted) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g); g.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
}

function noiseBurst(dur, gain, lowpass) {
  if (!ctx || !master) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start();
}

export const sfx = {
  cast() { noiseBurst(0.28, 0.10, 2400); tone(620, 0.22, 'sine', 0.05, 240); },
  plop() { tone(340, 0.16, 'sine', 0.16, 90); noiseBurst(0.12, 0.08, 900); },
  nibble() { tone(880, 0.07, 'triangle', 0.08, 660); },
  bite() { tone(1175, 0.14, 'triangle', 0.16, 1568); setTimeout(() => tone(1568, 0.16, 'triangle', 0.14), 90); },
  splash() { noiseBurst(0.4, 0.20, 1400); },
  click() { tone(1900, 0.03, 'square', 0.03); },
  snap() { noiseBurst(0.08, 0.22, 5000); tone(220, 0.3, 'sawtooth', 0.06, 70); },
  coin() { tone(1319, 0.12, 'triangle', 0.12); setTimeout(() => tone(1760, 0.2, 'triangle', 0.12), 80); },
  buy() { tone(784, 0.1, 'triangle', 0.1); setTimeout(() => tone(1047, 0.16, 'triangle', 0.1), 70); },
  deny() { tone(196, 0.18, 'triangle', 0.1, 147); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.13), i * 130)); },
  dusk() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.11), i * 190)); },
};

export function startPad() {
  if (!ctx || padNodes) return;
  const g = ctx.createGain(); g.gain.value = 0.035; g.connect(master);
  const oscs = [196, 246.9, 293.7].map((f) => {
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = f;
    o.connect(g); o.start();
    return o;
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07; lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain); lfoGain.connect(g.gain); lfo.start();
  padNodes = { oscs, lfo, g };
}
