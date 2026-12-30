// Sound effects and music, all synthesized with Web Audio (no sound files to download).
// Music is generative gamelan: saron and bonang bells over a slendro or pelog scale, kenong and gong on the beat,
// kendang drums and a suling flute line. Each kind of map has its own mood.

let ctx = null, master = null, sfxBus = null, musicBus = null, verb = null, noiseBuf = null;
const vol = { music: 0.55, sfx: 0.8 };
try { const v = JSON.parse(localStorage.getItem("ln-audio") || "{}"); if (typeof v.music === "number") vol.music = v.music; if (typeof v.sfx === "number") vol.sfx = v.sfx; } catch {}
export const getVolume = () => ({ ...vol });
export function setVolume(kind, v) {
  vol[kind] = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("ln-audio", JSON.stringify(vol)); } catch {}
  if (!ctx) return;
  (kind === "music" ? musicBus : sfxBus).gain.setTargetAtTime(kind === "music" ? vol.music * 0.5 : vol.sfx, ctx.currentTime, 0.05);
}

// browsers (iPhone above all) only allow sound after a tap or key press
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = vol.music * 0.5; musicBus.connect(master);
    // a small reverb from a decaying noise impulse
    verb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.35; verb.connect(wet).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    if (wantMood) startMusic(wantMood);
  }
  if (ctx.state === "suspended") ctx.resume();
}
["pointerdown", "keydown", "touchend"].forEach(e => addEventListener(e, unlockAudio, { passive: true }));

// ---------------------------------------------------------------------
// building blocks
// ---------------------------------------------------------------------
function env(g, t, a, peak, d, sustain = 0) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain || 0.0001), t + a + d);
}
function tone(bus, t, freq, { type = "sine", a = 0.005, d = 0.3, peak = 0.3, slide = 0, wet = 0.2, pan = 0, detune = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + a + d);
  env(g, t, a, peak, d);
  let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  o.connect(g); out.connect(bus);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; out.connect(w).connect(verb); }
  o.start(t); o.stop(t + a + d + 0.05);
}
// metallophone: FM bell with an inharmonic partial
function bell(bus, t, freq, peak = 0.25, d = 1.2, pan = 0) {
  const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
  car.frequency.value = freq; mod.frequency.value = freq * 3.5; mg.gain.setValueAtTime(freq * 2.2, t); mg.gain.exponentialRampToValueAtTime(1, t + d * 0.6);
  mod.connect(mg).connect(car.frequency);
  env(g, t, 0.002, peak, d);
  let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  car.connect(g); out.connect(bus); const w = ctx.createGain(); w.gain.value = 0.3; out.connect(w).connect(verb);
  car.start(t); mod.start(t); car.stop(t + d + 0.1); mod.stop(t + d + 0.1);
  tone(bus, t, freq * 2.76, { d: d * 0.35, peak: peak * 0.18, wet: 0.2, pan });
}
function noise(bus, t, { d = 0.2, peak = 0.3, type = "bandpass", f = 1200, q = 1, f2 = 0, wet = 0.1, a = 0.003 } = {}) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  env(g, t, a, peak, d);
  s.connect(fl).connect(g).connect(bus);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
}
const gong = (bus, t, f = 55, peak = 0.5, d = 4.5) => { tone(bus, t, f, { d, peak, wet: 0.5 }); tone(bus, t, f * 1.48, { d: d * 0.6, peak: peak * 0.25, wet: 0.5 }); tone(bus, t, f * 2.03, { d: d * 0.5, peak: peak * 0.15, wet: 0.5, detune: 8 }); };
const kendang = (bus, t, hi, peak = 0.35) => { tone(bus, t, hi ? 240 : 110, { d: hi ? 0.12 : 0.28, peak, slide: hi ? 0.6 : 0.5, wet: 0.08 }); noise(bus, t, { d: 0.05, peak: peak * 0.4, f: hi ? 2500 : 700, wet: 0 }); };

// ---------------------------------------------------------------------
// sound effects
// ---------------------------------------------------------------------
let lastAt = {};
export function sfx(name, opt = {}) {
  if (!ctx || ctx.state !== "running" || vol.sfx <= 0) return;
  const now = ctx.currentTime;
  if (lastAt[name] && now - lastAt[name] < (opt.gap ?? 0.04)) return;        // the same sound stacked on itself is just noise
  lastAt[name] = now;
  const t = now + 0.005, B = sfxBus, r = (a, b) => a + Math.random() * (b - a);
  switch (name) {
    case "swing": noise(B, t, { d: 0.16, peak: 0.25, f: 900, f2: 3200, q: 0.8 }); break;
    case "heavy": noise(B, t, { d: 0.28, peak: 0.3, f: 400, f2: 1600, q: 0.7 }); break;
    case "hit": noise(B, t, { d: 0.09, peak: 0.45, f: r(1600, 2400), q: 1.2 }); tone(B, t, r(150, 190), { d: 0.12, peak: 0.35, slide: 0.5, wet: 0 }); break;
    case "crit": noise(B, t, { d: 0.14, peak: 0.55, f: 2800, q: 1 }); tone(B, t, 120, { d: 0.25, peak: 0.45, slide: 0.4, wet: 0.1 }); tone(B, t, 1400, { type: "triangle", d: 0.25, peak: 0.12, wet: 0.3 }); break;
    case "magichit": tone(B, t, 520, { type: "triangle", d: 0.35, peak: 0.25, slide: 0.5, wet: 0.4 }); noise(B, t, { d: 0.25, peak: 0.2, f: 3000, f2: 800, q: 2, wet: 0.3 }); break;
    case "miss": noise(B, t, { d: 0.12, peak: 0.12, f: 2500, f2: 5000, q: 2 }); break;
    case "hurt": tone(B, t, 220, { type: "square", d: 0.12, peak: 0.12, slide: 0.6, wet: 0 }); noise(B, t, { d: 0.08, peak: 0.25, f: 900, q: 1 }); break;
    case "block": bell(B, t, 900, 0.2, 0.4); noise(B, t, { d: 0.05, peak: 0.3, f: 3000, q: 2 }); break;
    case "die": tone(B, t, 300, { type: "triangle", d: 0.5, peak: 0.25, slide: 0.3, wet: 0.3 }); noise(B, t + 0.05, { d: 0.35, peak: 0.18, f: 500, f2: 150, q: 0.7 }); break;
    case "bossdie": gong(B, t, 49, 0.55, 3); tone(B, t, 220, { type: "sawtooth", d: 1.2, peak: 0.12, slide: 0.25, wet: 0.5 }); break;
    case "arrow": noise(B, t, { d: 0.18, peak: 0.2, f: 4000, f2: 1500, q: 3 }); tone(B, t, 900, { d: 0.05, peak: 0.08, wet: 0 }); break;
    case "throw": noise(B, t, { d: 0.2, peak: 0.18, f: 1500, f2: 600, q: 1 }); break;
    case "cast": [0, 0.07, 0.14, 0.21].forEach((d, i) => tone(B, t + d, 440 * [1, 1.25, 1.5, 2][i], { type: "triangle", d: 0.4, peak: 0.1, wet: 0.6 })); break;
    case "fire": noise(B, t, { d: 0.5, peak: 0.35, type: "lowpass", f: 1200, f2: 300, q: 0.5, wet: 0.2 }); tone(B, t, 90, { d: 0.4, peak: 0.3, slide: 0.5, wet: 0.2 }); break;
    case "ice": [0, 0.04, 0.09].forEach((d, i) => bell(B, t + d, 1800 + i * 400, 0.12, 0.6)); noise(B, t, { d: 0.3, peak: 0.15, f: 6000, q: 3 }); break;
    case "thunder": noise(B, t, { d: 0.6, peak: 0.5, type: "lowpass", f: 3000, f2: 200, q: 0.5, wet: 0.4 }); tone(B, t, 60, { d: 0.5, peak: 0.4, slide: 0.6, wet: 0.3 }); break;
    case "boom": noise(B, t, { d: 0.7, peak: 0.5, type: "lowpass", f: 900, f2: 120, q: 0.6, wet: 0.3 }); tone(B, t, 70, { d: 0.6, peak: 0.5, slide: 0.4, wet: 0.2 }); break;
    case "heal": [0, 0.08, 0.16].forEach((d, i) => bell(B, t + d, [660, 880, 1320][i], 0.13, 1)); break;
    case "buff": [0, 0.1, 0.2, 0.3].forEach((d, i) => bell(B, t + d, [523, 659, 784, 1046][i], 0.12, 0.9)); break;
    case "note": bell(B, t, [392, 440, 523, 587, 659][Math.floor(r(0, 5))], 0.2, 0.7); break;
    case "pickup": bell(B, t, 1046, 0.14, 0.25); bell(B, t + 0.06, 1568, 0.12, 0.3); break;
    case "coin": bell(B, t, 1318, 0.14, 0.3); bell(B, t + 0.05, 1760, 0.12, 0.35); break;
    case "levelup": [0, 0.12, 0.24, 0.36, 0.52].forEach((d, i) => bell(B, t + d, [523, 659, 784, 1046, 1318][i], 0.18, 1.4)); gong(B, t + 0.52, 98, 0.25, 2); break;
    case "jobup": [0, 0.1, 0.2].forEach((d, i) => bell(B, t + d, [587, 740, 880][i], 0.16, 1.1)); break;
    case "click": tone(B, t, 1400, { d: 0.04, peak: 0.06, wet: 0 }); break;
    case "open": tone(B, t, 700, { type: "triangle", d: 0.08, peak: 0.07, slide: 1.5, wet: 0 }); break;
    case "talk": bell(B, t, 784, 0.08, 0.3); break;
    case "portal": tone(B, t, 300, { type: "sine", d: 0.7, peak: 0.2, slide: 3, wet: 0.6 }); noise(B, t, { d: 0.6, peak: 0.1, f: 800, f2: 4000, q: 4, wet: 0.5 }); break;
    case "step": noise(B, t, { d: 0.05, peak: 0.05 * (opt.k || 1), type: "lowpass", f: r(400, 700), q: 0.7, wet: 0 }); break;
    case "equip": noise(B, t, { d: 0.08, peak: 0.2, f: 2200, q: 3 }); bell(B, t + 0.03, 1200, 0.08, 0.3); break;
    case "fail": tone(B, t, 330, { type: "square", d: 0.18, peak: 0.08, wet: 0 }); tone(B, t + 0.18, 247, { type: "square", d: 0.3, peak: 0.08, wet: 0 }); break;
    case "break": noise(B, t, { d: 0.4, peak: 0.45, f: 3000, f2: 600, q: 0.6, wet: 0.2 }); [0, 0.05, 0.11].forEach(d => bell(B, t + d, r(1500, 2600), 0.1, 0.25)); break;
    case "success": [0, 0.09, 0.18].forEach((d, i) => bell(B, t + d, [784, 988, 1318][i], 0.16, 0.9)); break;
    case "boss": gong(B, t, 41, 0.7, 5); kendang(B, t + 0.3, false, 0.4); kendang(B, t + 0.5, false, 0.4); break;
    case "slam": noise(B, t, { d: 0.5, peak: 0.55, type: "lowpass", f: 500, f2: 80, q: 0.7, wet: 0.3 }); tone(B, t, 50, { d: 0.5, peak: 0.6, slide: 0.5, wet: 0.2 }); break;
    case "chest": [0, 0.1, 0.2, 0.3, 0.45].forEach((d, i) => bell(B, t + d, [523, 784, 659, 1046, 1568][i], 0.15, 1)); break;
    case "pet": tone(B, t, 900, { type: "triangle", d: 0.12, peak: 0.1, slide: 1.4, wet: 0.2 }); tone(B, t + 0.12, 1200, { type: "triangle", d: 0.15, peak: 0.08, slide: 1.2, wet: 0.2 }); break;
    case "whisper": bell(B, t, 1046, 0.07, 0.4); break;
  }
}

// ---------------------------------------------------------------------
// music
// ---------------------------------------------------------------------
const SLENDRO = [0, 2.4, 4.8, 7.2, 9.6];            // semitones: five near-equal steps
const PELOG = [0, 1, 3, 7, 8];                        // pelog bem (five-note subset)
const MOODS = {
  town:    { scale: SLENDRO, root: 294, bpm: 92, gong: 16, kenong: 4, drums: 0.6, flute: 0.5, density: 0.8, bonang: true },
  field:   { scale: SLENDRO, root: 330, bpm: 104, gong: 16, kenong: 4, drums: 0.7, flute: 0.35, density: 0.7, bonang: true },
  market:  { scale: SLENDRO, root: 349, bpm: 112, gong: 16, kenong: 2, drums: 0.9, flute: 0.15, density: 0.9, bonang: true },
  forest:  { scale: PELOG, root: 262, bpm: 84, gong: 32, kenong: 8, drums: 0.3, flute: 0.8, density: 0.45, bonang: false },
  beach:   { scale: SLENDRO, root: 311, bpm: 88, gong: 32, kenong: 8, drums: 0.35, flute: 0.6, density: 0.5, bonang: false, waves: true },
  swamp:   { scale: PELOG, root: 233, bpm: 76, gong: 32, kenong: 8, drums: 0.25, flute: 0.55, density: 0.4, bonang: false },
  savanna: { scale: SLENDRO, root: 277, bpm: 96, gong: 16, kenong: 4, drums: 0.8, flute: 0.4, density: 0.6, bonang: true },
  mountain:{ scale: PELOG, root: 220, bpm: 80, gong: 16, kenong: 4, drums: 0.7, flute: 0.3, density: 0.55, bonang: false },
  dungeon: { scale: PELOG, root: 196, bpm: 66, gong: 16, kenong: 8, drums: 0.35, flute: 0.25, density: 0.3, bonang: false, drone: true },
  hall:    { scale: SLENDRO, root: 262, bpm: 72, gong: 32, kenong: 8, drums: 0.2, flute: 0.6, density: 0.5, bonang: false },
  boss:    { scale: PELOG, root: 220, bpm: 132, gong: 8, kenong: 2, drums: 1, flute: 0, density: 1, bonang: true, drone: true },
};
let wantMood = null, mood = null, timer = null, beat = 0, nextT = 0, melody = [], droneNodes = [], waveT = 0;
const freqOf = (M, step, oct = 0) => { const n = M.scale.length, k = ((step % n) + n) % n, o = Math.floor(step / n) + oct; return M.root * Math.pow(2, (M.scale[k] + 12 * o) / 12); };
function newMelody(M) {   // a 16-beat balungan line that wanders by small steps and lands on the gong tone
  const m = []; let s = 2;
  for (let i = 0; i < 16; i++) { s += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]; s = Math.max(-2, Math.min(7, s)); m.push(i % 4 === 3 && Math.random() < 0.3 ? null : s); }
  m[15] = 0; return m;
}
// recorded tracks: towns and the open fields play these; dungeons, halls and bosses keep the generated gamelan
const MUSIC_BASE = /github\.io$|^localhost$|^127\./.test(location.hostname) ? "" : "https://bebuildbee.github.io/legenda-nusa/";   // the laptop server doesn't carry the music: load it from GitHub Pages
const TRACKS = { town: MUSIC_BASE + "art/music/town.mp3", field: MUSIC_BASE + "art/music/field.mp3" };
const TRACK_OF = { town: "town", field: "field", market: "field", forest: "field", beach: "field", swamp: "field", savanna: "field", mountain: "field" };
const trackBuf = {}, trackLoad = {};
let track = null;                                   // { name, src, gain }
function loadTrack(name) {
  return trackLoad[name] ||= fetch(TRACKS[name]).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(buf => (trackBuf[name] = buf)).catch(() => null);
}
function stopTrack(fade = 1.2) {
  if (!track) return;
  const t = track; track = null;
  t.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, fade / 3);
  try { t.src.stop(ctx.currentTime + fade + 0.2); } catch {}
}
function playTrack(name) {
  if (track?.name === name) return;
  stopTrack();
  track = { name, src: null, gain: ctx.createGain() };
  const me = track;
  me.gain.gain.value = 0.0001; me.gain.connect(musicBus);
  loadTrack(name).then(buf => {
    if (track !== me || !buf) return;                // the player moved on while it loaded
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(me.gain); src.start();
    me.src = src; me.gain.gain.setTargetAtTime(1.2, ctx.currentTime, 0.8);
  });
}
export function startMusic(name) {
  wantMood = name;
  if (!ctx) return;
  if (TRACK_OF[name]) {                               // a recorded track: silence the generated music
    if (mood) { mood = null; droneNodes.forEach(n => { try { n.stop(ctx.currentTime + 1.5); } catch {} }); droneNodes = []; }
    playTrack(TRACK_OF[name]);
    return;
  }
  stopTrack();
  if (mood === MOODS[name]) return;
  mood = MOODS[name] || MOODS.field;
  melody = newMelody(mood); beat = 0; nextT = ctx.currentTime + 0.4;
  droneNodes.forEach(n => { try { n.stop(ctx.currentTime + 1.5); } catch {} }); droneNodes = [];
  if (mood.drone) {
    [mood.root / 4, mood.root / 4 * 1.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lf = ctx.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = f; lf.type = "lowpass"; lf.frequency.value = 220;
      g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(i ? 0.025 : 0.045, ctx.currentTime + 3);
      o.connect(lf).connect(g).connect(musicBus); o.start(); droneNodes.push(o);
    });
  }
  if (!timer) timer = setInterval(schedule, 100);
}
export function stopMusic() { wantMood = null; mood = null; if (ctx) stopTrack(0.5); droneNodes.forEach(n => { try { n.stop(); } catch {} }); droneNodes = []; }
function schedule() {
  if (!ctx || !mood || ctx.state !== "running") return;
  const M = mood, B = musicBus, spb = 60 / M.bpm;
  while (nextT < ctx.currentTime + 0.3) {
    const t = nextT, i = beat % 16, note = melody[i];
    // saron: the main line on every beat
    if (note !== null) bell(B, t, freqOf(M, note), 0.17, 1.1, -0.2);
    // peking / bonang: quick patterns between the beats
    if (M.bonang && note !== null && Math.random() < M.density) {
      bell(B, t + spb / 2, freqOf(M, note + 1, 1), 0.07, 0.5, 0.3);
      if (Math.random() < M.density * 0.6) bell(B, t + spb * 0.75, freqOf(M, note, 1), 0.06, 0.4, 0.35);
    } else if (!M.bonang && Math.random() < M.density * 0.5) bell(B, t + spb / 2, freqOf(M, (note ?? 0) + 2, 1), 0.05, 0.8, 0.4);
    // kenong and gong mark the phrase
    if (i % M.kenong === M.kenong - 1) tone(B, t, freqOf(M, 0, -1), { d: 1.4, peak: 0.12, wet: 0.4, type: "sine" });
    if (beat % M.gong === M.gong - 1) gong(B, t + spb * 0.05, M.root / 4, 0.32, 5);
    // kendang
    if (M.drums && Math.random() < M.drums) {
      if (i % 2 === 0) kendang(B, t, false, 0.18 * M.drums);
      if (Math.random() < M.drums * 0.6) kendang(B, t + spb / 2, true, 0.12 * M.drums);
    }
    // suling: a breathy flute phrase now and then
    if (M.flute && i % 8 === 0 && Math.random() < M.flute) {
      let s = (note ?? 2) + 5;
      for (let k = 0; k < 4; k++) {
        const nt = t + k * spb * (k === 3 ? 1 : 0.5);
        const o = ctx.createOscillator(), g = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
        const f = freqOf(M, s); o.type = "sine"; o.frequency.value = f; vib.frequency.value = 5.5; vg.gain.value = f * 0.012;
        vib.connect(vg).connect(o.frequency);
        const dur = k === 3 ? spb * 2 : spb * 0.55;
        g.gain.setValueAtTime(0.0001, nt); g.gain.linearRampToValueAtTime(0.06, nt + 0.08); g.gain.setTargetAtTime(0.0001, nt + dur * 0.7, dur * 0.25);
        o.connect(g).connect(B); const w = ctx.createGain(); w.gain.value = 0.5; g.connect(w).connect(verb);
        o.start(nt); vib.start(nt); o.stop(nt + dur + 0.3); vib.stop(nt + dur + 0.3);
        noise(B, nt, { d: 0.12, peak: 0.012, f: 3000, q: 1, wet: 0.2 });
        s += [-1, 1, -2, 1][k];
      }
    }
    if (M.waves && (waveT -= spb) <= 0) { waveT = spb * 8; noise(B, t, { d: 3.5, peak: 0.07, type: "lowpass", f: 600, f2: 300, q: 0.4, wet: 0.3, a: 1.4 }); }
    beat++; nextT += spb;
    if (beat % 64 === 0) melody = newMelody(M);       // a new line every few phrases
  }
}
