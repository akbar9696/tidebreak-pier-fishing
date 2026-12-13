// audio.js — every sound is synthesized with WebAudio; no audio files, no network.

let ctx = null, master = null;
export function wakeAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startWater();
  } catch { ctx = null; }
}
function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, vol, filterFreq, delay = 0, type = "lowpass") {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
function startWater() { // gentle looping lap against the piles
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 2.4; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.14; lg.gain.value = 0.07;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
}
export const sfx = {
  cast()    { noise(0.35, 0.12, 1800, 0, "bandpass"); },
  splash(big = 1) { noise(0.3 * big, 0.22 * big, 900); tone(320, 0.18, "sine", 0.08, 90); },
  nibble()  { tone(880, 0.07, "sine", 0.06, 660); },
  bite()    { tone(1240, 0.16, "square", 0.1, 1240); tone(1240, 0.16, "square", 0.1, 1240, 0.14); noise(0.25, 0.2, 1100); },
  hook()    { tone(520, 0.12, "triangle", 0.16, 900); },
  reelTick(){ tone(1500 + Math.random() * 300, 0.03, "square", 0.025); },
  strain()  { tone(90, 0.2, "sawtooth", 0.05, 70); },
  snap()    { noise(0.12, 0.3, 3000, 0, "highpass"); tone(700, 0.3, "sine", 0.12, 140); },
  catchJingle(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.34, "triangle", 0.16, null, i * 0.11));
    noise(0.5, 0.16, 800, 0.02);
  },
  coin()    { tone(1568, 0.12, "square", 0.07); tone(2093, 0.22, "square", 0.07, null, 0.08); },
  denied()  { tone(196, 0.22, "square", 0.08, 147); },
  gull()    { tone(1150, 0.28, "sawtooth", 0.025, 760); },
};
