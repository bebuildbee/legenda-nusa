// Job outfits: batik and embroidered textures (drawn on canvas) plus extra 3D pieces
// such as vests, sarongs, mantles, quivers, bracers, belts, pouches and necklaces.
import * as THREE from "./lib/three.min.js";
import { RO_JOBS, dressRO } from "./ro_outfits.js";

// ---------------------------------------------------------------------
// canvas textures. For lathe pieces the canvas top is the far end of the profile
// (neck for shirts, hem for skirts / robes), and x = 0 / x = W is the front.
// ---------------------------------------------------------------------
const texCache = new Map();
function tex(key, w, h, draw) {
  if (!texCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    texCache.set(key, t);
  }
  return texCache.get(key);
}
// draw something at the front (both canvas edges, since the seam is at the front)
const atFront = (g, w, fn) => { fn(0); fn(w); };

function parang(g, x0, y0, w, h, bg, ink, dot) {     // diagonal "parang" batik bands
  g.fillStyle = bg; g.fillRect(x0, y0, w, h);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.strokeStyle = ink; g.lineWidth = 3;
  for (let d = -h; d < w + h; d += 18) {
    g.beginPath();
    for (let t = 0; t <= h; t += 3) {
      const x = x0 + d + t + Math.sin(t * 0.45) * 3, y = y0 + h - t;
      t ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    g.fillStyle = dot;
    for (let t = 6; t < h; t += 12) { g.beginPath(); g.arc(x0 + d + t + 8, y0 + h - t, 2, 0, 7); g.fill(); }
  }
  g.restore();
}
function kawung(g, x0, y0, w, h, bg, ink, fill) {    // four-petal "kawung" batik
  g.fillStyle = bg; g.fillRect(x0, y0, w, h);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  const s = 16;
  for (let y = y0; y < y0 + h + s; y += s) for (let x = x0; x < x0 + w + s; x += s) {
    for (const [dx, dy, r] of [[s / 2, 0, 0], [0, s / 2, Math.PI / 2], [s / 2, s, 0], [s, s / 2, Math.PI / 2]]) {
      g.save(); g.translate(x + dx, y + dy); g.rotate(r);
      g.beginPath(); g.ellipse(0, 0, s * 0.45, s * 0.2, 0, 0, 7);
      g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = 1.5; g.stroke();
      g.restore();
    }
    g.fillStyle = ink; g.beginPath(); g.arc(x + s / 2, y + s / 2, 1.6, 0, 7); g.fill();
  }
  g.restore();
}
function trim(g, y, h, w, base, gold, motif = "diamond") {  // embroidered border band
  g.fillStyle = base; g.fillRect(0, y, w, h);
  g.fillStyle = gold; g.fillRect(0, y, w, 2); g.fillRect(0, y + h - 2, w, 2);
  g.strokeStyle = gold; g.fillStyle = gold; g.lineWidth = 1.5;
  const m = y + h / 2, step = h * 0.9;
  for (let x = step / 2; x < w; x += step) {
    if (motif === "diamond") {
      g.beginPath(); g.moveTo(x, m - h * 0.3); g.lineTo(x + h * 0.25, m); g.lineTo(x, m + h * 0.3); g.lineTo(x - h * 0.25, m); g.closePath(); g.stroke();
      g.beginPath(); g.arc(x, m, 1.5, 0, 7); g.fill();
      g.beginPath(); g.arc(x + step / 2, m, 1.2, 0, 7); g.fill();
    } else if (motif === "rune") {
      g.beginPath();
      const k = Math.floor(x / step) % 4;
      if (k === 0) { g.moveTo(x - 4, m + 5); g.lineTo(x, m - 5); g.lineTo(x + 4, m + 5); g.moveTo(x - 3, m + 1); g.lineTo(x + 3, m + 1); }
      if (k === 1) { g.arc(x, m, 4, 0.5, 5.8); g.moveTo(x, m - 6); g.lineTo(x, m + 6); }
      if (k === 2) { g.moveTo(x - 4, m - 5); g.lineTo(x + 4, m + 5); g.moveTo(x + 4, m - 5); g.lineTo(x - 4, m + 5); g.moveTo(x, m - 6); g.lineTo(x, m + 6); }
      if (k === 3) { g.moveTo(x - 4, m); g.lineTo(x, m - 5); g.lineTo(x + 4, m); g.lineTo(x, m + 5); g.closePath(); }
      g.stroke();
    } else if (motif === "vine") {
      g.beginPath();
      for (let t = 0; t <= step; t += 2) g.lineTo(x - step / 2 + t, m + Math.sin(t / step * Math.PI * 2) * h * 0.22);
      g.stroke();
      g.beginPath(); g.ellipse(x - step / 4, m - h * 0.22, 3, 1.6, -0.6, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + step / 4, m + h * 0.22, 3, 1.6, 0.6, 0, 7); g.fill();
    } else if (motif === "stitch") {
      g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, m); g.lineTo(w, m); g.stroke(); g.setLineDash([]);
      break;
    }
  }
}
function noiseShade(g, w, h, a = 0.06) {              // faint fabric / leather grain
  for (let i = 0; i < w * h / 30; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  }
}

// shirt textures (lathe torso: canvas top = neck, bottom = waist)
const SHIRT = {
  novice: (g, w, h) => {
    g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    g.fillStyle = "#cfc6b3"; g.fillRect(0, 0, w, 10);                       // collar band
    atFront(g, w, x => { g.fillStyle = "#d8d0bd"; g.fillRect(x - 6, 0, 12, h);
      g.fillStyle = "#7a6a52"; for (let y = 18; y < h - 6; y += 20) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } });
    g.fillStyle = "#b9ae98"; g.fillRect(0, h - 8, w, 8);                     // hem
  },
  swordsman: (g, w, h) => {
    g.fillStyle = "#1c1c1e"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    trim(g, 0, 12, w, "#1c1c1e", "#d9b25a", "diamond");                     // gold collar
    atFront(g, w, x => {                                                     // deep wrap-over V with gold edge
      g.fillStyle = "#2c2c30"; g.beginPath(); g.moveTo(x - 26, 0); g.lineTo(x, h * 0.6); g.lineTo(x + 26, 0); g.fill();
      g.strokeStyle = "#d9b25a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 26, 0); g.lineTo(x, h * 0.6); g.lineTo(x + 26, 0); g.stroke();
    });
    trim(g, h - 12, 12, w, "#1c1c1e", "#b8322a", "diamond");
  },
  mage: (g, w, h) => {
    g.fillStyle = "#4b2a6b"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    g.fillStyle = "rgba(216,176,74,.35)";
    for (let y = 22; y < h - 16; y += 22) for (let x = 11; x < w; x += 22) {    // small embroidered stars
      g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 2 : 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill();
    }
    trim(g, 0, 16, w, "#2e1745", "#d8b04a", "rune");
    atFront(g, w, x => { g.fillStyle = "#2e1745"; g.fillRect(x - 8, 0, 16, h); g.fillStyle = "#d8b04a"; g.fillRect(x - 8, 0, 2, h); g.fillRect(x + 6, 0, 2, h); });
  },
  archer: (g, w, h) => {
    g.fillStyle = "#3f6b35"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.06);
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1;
    for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }   // woven texture
    g.fillStyle = "#2f5228"; g.fillRect(0, 0, w, 9);
    atFront(g, w, x => { g.strokeStyle = "#c9a35a"; g.lineWidth = 2; for (let y = 14; y < 50; y += 10) { g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y + 5); g.stroke(); } });
  },
  thief: (g, w, h) => {
    g.fillStyle = "#263247"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.07);
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2;
    for (let y = 8; y < h; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }    // quilted
    g.fillStyle = "#1a2232"; g.fillRect(0, h - 10, w, 10);
  },
  acolyte: (g, w, h) => {
    g.fillStyle = "#f2efe6"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.04);
    trim(g, 0, 14, w, "#2f8f5a", "#e8d48a", "vine");
    atFront(g, w, x => {
      g.fillStyle = "#2f8f5a"; g.beginPath(); g.moveTo(x, 24); g.lineTo(x + 9, 36); g.lineTo(x, 48); g.lineTo(x - 9, 36); g.closePath(); g.fill();   // embroidered diamond
      g.strokeStyle = "#e8d48a"; g.lineWidth = 1; g.stroke();
    });
  },
  merchant: (g, w, h) => {
    kawung(g, 0, 0, w, h, "#9a5a2a", "#4a2a12", "#c88a4a");
    g.fillStyle = "#5a3418"; g.fillRect(0, 0, w, 9);
  },
};

// second jobs
Object.assign(SHIRT, {
  assassin: (g, w, h) => {
    g.fillStyle = "#2a1f33"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.07);
    g.strokeStyle = "rgba(176,107,255,.25)"; g.lineWidth = 2;
    for (let x = -h; x < w; x += 14) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
    trim(g, 0, 12, w, "#1a1420", "#7a1f2a", "diamond");
    atFront(g, w, x => { g.fillStyle = "#1a1420"; g.beginPath(); g.moveTo(x - 20, 0); g.lineTo(x, h * 0.7); g.lineTo(x + 20, 0); g.fill(); });
  },
  rogue: (g, w, h) => {
    g.fillStyle = "#5a4026"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.1);
    g.fillStyle = "#3a2a1a"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
    trim(g, h - 10, 10, w, "#2a1d12", "#b8322a", "stitch");
    atFront(g, w, x => { g.fillStyle = "#e9e4d8"; g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x, h * 0.45); g.lineTo(x + 14, 0); g.fill(); });
  },
  hero: (g, w, h) => {
    g.fillStyle = "#1d1d1d"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    trim(g, 0, 14, w, "#1d1d1d", "#e0b04a", "diamond"); trim(g, h - 14, 14, w, "#1d1d1d", "#e0b04a", "diamond");
    atFront(g, w, x => { g.strokeStyle = "#e0b04a"; g.lineWidth = 2; for (let y = 18; y < h - 16; y += 12) { g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.stroke(); } });
  },
  knight: (g, w, h) => {
    g.fillStyle = "#d8dee4"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.5;
    for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? 0 : 5; x < w; x += 10) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI); g.stroke(); }   // chain mail
    trim(g, 0, 12, w, "#2f5aa0", "#e0b04a", "diamond");
    atFront(g, w, x => { g.fillStyle = "#2f5aa0"; g.fillRect(x - 16, 14, 32, h - 20); g.fillStyle = "#e0b04a"; g.fillRect(x - 3, 24, 6, 40); g.fillRect(x - 12, 34, 24, 6); });
  },
  hunter: (g, w, h) => {
    g.fillStyle = "#4a5a2a"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.08);
    g.fillStyle = "rgba(40,50,20,.35)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10, 5, Math.random() * 3, 0, 7); g.fill(); }   // camo blots
    trim(g, 0, 9, w, "#3a2a1a", "#c9a35a", "stitch");
  },
  bard: (g, w, h) => {
    g.fillStyle = "#7a2a5a"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    g.fillStyle = "rgba(224,176,74,.4)";
    for (let y = 16; y < h; y += 20) for (let x = 10; x < w; x += 20) { g.beginPath(); g.arc(x + (y / 20 % 2) * 10, y, 3, 0, 7); g.fill(); }
    trim(g, 0, 14, w, "#4a1a3a", "#e0b04a", "vine");
  },
  blacksmith: (g, w, h) => {
    g.fillStyle = "#5a3a22"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.1);
    atFront(g, w, x => { g.fillStyle = "#3a2414"; g.fillRect(x - 30, 10, 60, h - 10);                   // leather apron
      g.fillStyle = "#c9a35a"; g.fillRect(x - 30, 10, 60, 3); for (let y = 30; y < h; y += 18) { g.beginPath(); g.arc(x - 22, y, 2, 0, 7); g.arc(x + 22, y, 2, 0, 7); g.fill(); } });
  },
  alchemist: (g, w, h) => {
    g.fillStyle = "#e8efe8"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.04);
    trim(g, 0, 10, w, "#2a5a4a", "#9aff4a", "stitch");
    atFront(g, w, x => { g.fillStyle = "#2a5a4a"; g.fillRect(x - 4, 10, 8, h); for (let y = 20; y < h; y += 16) { g.fillStyle = "#e0b04a"; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } });
  },
  wizard: (g, w, h) => {
    g.fillStyle = "#2a2a6b"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    g.fillStyle = "rgba(255,242,122,.5)";
    for (let y = 18; y < h - 12; y += 20) for (let x = 8; x < w; x += 26) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 2 : 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    trim(g, 0, 16, w, "#1e1e52", "#d8b04a", "rune");
  },
  seer: (g, w, h) => {
    g.fillStyle = "#5a2a4a"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    g.strokeStyle = "rgba(224,176,74,.5)"; g.lineWidth = 1.5;
    for (let y = 18; y < h; y += 22) for (let x = 12; x < w; x += 24) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.closePath(); g.stroke(); }
    trim(g, 0, 14, w, "#3a1a30", "#e0b04a", "diamond");
  },
  priest: (g, w, h) => {
    g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.03);
    trim(g, 0, 14, w, "#d9b25a", "#ffffff", "vine");
    atFront(g, w, x => { g.fillStyle = "#d9b25a"; g.fillRect(x - 3, 22, 6, 34); g.fillRect(x - 13, 30, 26, 6); });
  },
  monk: (g, w, h) => {
    g.fillStyle = "#e8e0cc"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    atFront(g, w, x => { g.fillStyle = "#b8322a"; g.beginPath(); g.moveTo(x - 24, 0); g.lineTo(x + 6, h * 0.8); g.lineTo(x + 14, h * 0.8); g.lineTo(x - 14, 0); g.fill(); });
    trim(g, h - 10, 10, w, "#1d1d1d", "#b8322a", "diamond");
  },
});

// skirts / robes / sarongs (canvas top = hem)
const LOWER = {
  swordsman: (g, w, h) => { parang(g, 0, 0, w, h, "#7a2a20", "#1c1c1e", "#d9b25a"); trim(g, 0, 12, w, "#1c1c1e", "#d9b25a", "diamond"); },
  mage: (g, w, h) => {
    g.fillStyle = "#3a2052"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    trim(g, 0, 26, w, "#24123a", "#d8b04a", "rune");
    trim(g, 30, 10, w, "#3a2052", "#b06bff", "diamond");
    atFront(g, w, x => { g.fillStyle = "#24123a"; g.fillRect(x - 10, 0, 20, h); g.fillStyle = "#d8b04a"; g.fillRect(x - 10, 0, 2, h); g.fillRect(x + 8, 0, 2, h);
      for (let y = 40; y < h; y += 18) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
  },
  acolyte: (g, w, h) => {
    g.fillStyle = "#e9e3d2"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.04);
    trim(g, 0, 22, w, "#2f8f5a", "#e8d48a", "vine");
    trim(g, 26, 6, w, "#e9e3d2", "#2f8f5a", "stitch");
  },
  merchant: (g, w, h) => { kawung(g, 0, 0, w, h, "#5a3418", "#2a160a", "#b8864a"); trim(g, 0, 10, w, "#2a160a", "#e0b04a", "diamond"); },
};

Object.assign(LOWER, {
  hero: (g, w, h) => { parang(g, 0, 0, w, h, "#3a2a1a", "#e0b04a", "#1d1d1d"); trim(g, 0, 12, w, "#1d1d1d", "#e0b04a", "diamond"); },
  wizard: (g, w, h) => { g.fillStyle = "#1e1e52"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05); trim(g, 0, 26, w, "#14143a", "#d8b04a", "rune"); trim(g, 30, 10, w, "#1e1e52", "#7a84ff", "diamond"); },
  seer: (g, w, h) => { kawung(g, 0, 0, w, h, "#3a1a30", "#1a0a14", "#b86aa0"); trim(g, 0, 14, w, "#1a0a14", "#e0b04a", "diamond"); },
  priest: (g, w, h) => { g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.03); trim(g, 0, 22, w, "#d9b25a", "#ffffff", "vine"); },
  blacksmith: (g, w, h) => { kawung(g, 0, 0, w, h, "#3a2414", "#1a0e06", "#8a5a2a"); },
  knight: (g, w, h) => { g.fillStyle = "#2f5aa0"; g.fillRect(0, 0, w, h); trim(g, 0, 14, w, "#1f3a70", "#e0b04a", "diamond"); },
});

// small strip textures (stoles, bracers, wraps, vests)
const STRIP = {
  stole: (g, w, h) => {   // vertical: green with gold vine, a diamond at the bottom
    g.fillStyle = "#2f8f5a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e8d48a"; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6);
    g.beginPath(); for (let y = 10; y < h - 40; y += 2) g.lineTo(w / 2 + Math.sin(y * 0.18) * 6, y); g.stroke();
    g.fillStyle = "#e8d48a"; g.beginPath(); g.moveTo(w / 2, h - 34); g.lineTo(w / 2 + 8, h - 22); g.lineTo(w / 2, h - 10); g.lineTo(w / 2 - 8, h - 22); g.closePath(); g.fill();
  },
  bracer: (g, w, h) => {
    g.fillStyle = "#7a4a26"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.1);
    g.strokeStyle = "#3a200e"; g.lineWidth = 2;
    for (let x = 6; x < w; x += 16) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 8, h / 2); g.lineTo(x, h - 4); g.stroke(); }   // tooled chevrons
    g.strokeStyle = "#e0c48a"; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.moveTo(0, h - 3); g.lineTo(w, h - 3); g.stroke();
  },
  wrap: (g, w, h) => {
    g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#b9ae98"; g.lineWidth = 3;
    for (let x = -h; x < w; x += 9) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
  },
  darkwrap: (g, w, h) => {
    g.fillStyle = "#3a4a63"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1a2232"; g.lineWidth = 3;
    for (let x = -h; x < w; x += 9) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
  },
  vestLeather: (g, w, h) => {   // lathe vest: canvas top = upper edge
    g.fillStyle = "#7a4a26"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.1);
    g.strokeStyle = "#e0c48a"; g.lineWidth = 1.5; g.setLineDash([4, 3]);
    g.strokeRect(4, 4, w - 8, h - 8);
    for (let x = w / 4; x < w; x += w / 4) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, h - 4); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = "#3a200e"; g.lineWidth = 2;
    for (let x = 20; x < w; x += 40) { g.beginPath(); g.arc(x, h * 0.55, 7, 0, 7); g.stroke(); g.beginPath(); g.arc(x, h * 0.55, 3, 0, 7); g.stroke(); }
  },
  vestMerchant: (g, w, h) => {
    g.fillStyle = "#7a1f1f"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.06);
    g.strokeStyle = "rgba(224,176,74,.6)"; g.lineWidth = 1.5;
    for (let y = 14; y < h; y += 22) for (let x = 12; x < w; x += 24) {        // paisley-ish swirls
      g.beginPath(); g.arc(x, y, 6, 0.4, 5.4); g.stroke(); g.beginPath(); g.arc(x + 2, y - 1, 2.4, 0, 7); g.stroke();
    }
    trim(g, 0, 10, w, "#4a1010", "#e0b04a", "diamond");
    trim(g, h - 10, 10, w, "#4a1010", "#e0b04a", "diamond");
  },
  mantle: (g, w, h) => {        // dukun shoulder cape: canvas top = lower edge
    g.fillStyle = "#2e1745"; g.fillRect(0, 0, w, h); noiseShade(g, w, h, 0.05);
    trim(g, 0, 18, w, "#2e1745", "#d8b04a", "rune");
    g.fillStyle = "#d8b04a";
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 8, 26); g.lineTo(x + 16, 18); g.fill(); }
  },
};
const shirtTex = job => SHIRT[job] && tex("shirt-" + job, 256, 96, SHIRT[job]);
const lowerTex = job => LOWER[job] && tex("lower-" + job, 256, 128, LOWER[job]);
const stripTex = (id, w = 64, h = 128) => tex("strip-" + id, w, h, STRIP[id]);

const tcache = new Map();
const texMat = (toon, t, extra = {}) => {
  const k = t.uuid + JSON.stringify(extra);
  if (!tcache.has(k)) tcache.set(k, toon("#ffffff", { map: t, ...extra }));
  return tcache.get(k);
};

// ---------------------------------------------------------------------
// materials for the torso and robe, then extra pieces
// ---------------------------------------------------------------------
export function outfitTorsoMat(job, toon) { if (RO_JOBS.has(job)) return null; const t = shirtTex(job); return t ? texMat(toon, t) : null; }
export function outfitRobeMat(job, toon) { if (RO_JOBS.has(job)) return null; const t = lowerTex(job); return t ? texMat(toon, t, { side: THREE.DoubleSide }) : null; }

// h: helpers from rig.js { part, toon, sph, cap, grp }, J: joints, c: { top, prof, female, robe }
export function dressUp(job, J, h, c) {
  if (RO_JOBS.has(job)) return dressRO(job, J, h, c);
  const { part, toon, sph, cap } = h;
  const add = (parent, mesh, rx = 0, ry = 0, rz = 0) => { mesh.rotation.set(rx, ry, rz); parent.add(mesh); return mesh; };
  const gold = toon("#d9b25a"), brass = toon("#e0b04a"), leather = toon("#7a4a26"), leatherDark = toon("#4e2e16");
  const lathe = (pts, mat, phiStart = 0, phiLen = Math.PI * 2, outline = 0) =>
    part(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28, phiStart, phiLen), mat, 0, 0, 0, outline);
  const belt = (color, y = 0.03, buckle = brass, r = 0.178) => {
    const b = add(J.spine, part(new THREE.TorusGeometry(r, 0.03, 6, 28), toon(color), 0, y, 0, 0), Math.PI / 2);
    b.scale.set(1, 0.8, 1.4);
    add(J.spine, part(new THREE.BoxGeometry(0.07, 0.06, 0.025), buckle, 0, y, r * 0.8 + 0.01, 1.1));
  };
  const cuff = (mat, y = -0.2) => [J.lSh, J.rSh].forEach(s => add(s, part(new THREE.TorusGeometry(0.085, 0.02, 6, 16), mat, 0, y, 0, 0), Math.PI / 2));
  const forearmWrap = (t, both = true) => [both ? J.lEl : null, J.rEl].filter(Boolean).forEach(e =>
    e.add(part(new THREE.CylinderGeometry(0.066, 0.061, 0.12, 12, 1, true), texMat(toon, stripTex(t, 64, 32), { side: THREE.DoubleSide }), 0, -0.13, 0, 0)));
  const necklace = (beadMat, pendant) => {
    const g = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.add(part(sph(0.016, 8, 6), beadMat, Math.sin(a) * 0.12, -Math.cos(a) * 0.03 + 0.03, Math.cos(a) * 0.1, 0));
    }
    if (pendant) g.add(pendant);
    g.position.set(0, c.top - 0.05, 0.02);
    g.rotation.x = 0.35;
    J.spine.add(g);
  };
  const pouch = (x, mat, flap) => {
    const p = part(new THREE.BoxGeometry(0.08, 0.09, 0.05), mat, x, -0.03, 0.1, 1.08);
    p.rotation.y = x > 0 ? 0.9 : -0.9;
    p.position.z = 0.06;
    p.add(part(new THREE.BoxGeometry(0.085, 0.03, 0.055), flap, 0, 0.035, 0.002, 0));
    p.add(part(sph(0.009, 6, 4), brass, 0, 0.02, 0.03, 0));
    J.hips.add(p);
  };
  // vest = torso profile pushed out a little, open at the front
  const vest = mat => {
    const pts = c.prof.slice(0, -2).map(([x, y]) => [x * 1.1 + 0.008, y]);
    const v = lathe(pts, mat, 0.5, Math.PI * 2 - 1.0, 1.03);
    v.scale.z = 0.8; J.spine.add(v); return v;
  };

  const pauldron = (mat, rim) => [J.lSh, J.rSh].forEach(sh => {
    const p = part(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0.02, 0, 1.05); p.scale.set(1.1, 0.8, 1.05); sh.add(p);
    if (rim) { const r = part(new THREE.TorusGeometry(0.1, 0.012, 5, 16), rim, 0, 0.02, 0, 0); r.rotation.x = Math.PI / 2; sh.add(r); }
  });
  const cape = (color, len = 0.75, trimC) => {
    const cp = part(new THREE.CylinderGeometry(0.19, 0.32, len, 18, 1, true, Math.PI * 0.6, Math.PI * 0.8), toon(color, { side: THREE.DoubleSide }), 0, c.top - len / 2 - 0.02, -0.03, 0);
    J.spine.add(cp);
    if (trimC) { const t = part(new THREE.TorusGeometry(0.32, 0.012, 4, 20, Math.PI * 0.8), toon(trimC), 0, c.top - len - 0.02, -0.03, 0); t.rotation.set(Math.PI / 2, 0, Math.PI * 0.6 + Math.PI); J.spine.add(t); }
  };
  const sarong = (job2, pts = [[0.18, 0.03], [0.2, -0.06], [0.24, -0.22], [0.27, -0.36]]) => {
    const m = outfitRobeMat(job2, toon); if (!m) return;
    const sg = lathe(pts, m, 0, Math.PI * 2, 0); sg.scale.z = 0.86; J.hips.add(sg);
  };
  const scarf = (col, tails = 2) => {
    add(J.neck, part(new THREE.TorusGeometry(0.085, 0.04, 8, 18), toon(col), 0, 0.0, 0, 0), Math.PI / 2 - 0.15);
    for (let i = 0; i < tails; i++) { const t = add(J.neck, part(cap(0.03, 0.28), toon(col), 0.04 - i * 0.05, -0.16, -0.12, 0), 0.6, 0, 0.2 - i * 0.3); t.scale.set(1.5, 1, 0.45); }
  };
  // ---- armour pieces (warriors) ----
  const steel = toon("#c9d1d9"), steelDark = toon("#8a949e");
  const breastplate = (mat, trim, low = 0.18, high = 0.47) => {       // a shell over the chest, open at the back
    const pts = c.prof.filter(([, y]) => y >= low && y <= high + 0.02).map(([x, y]) => [x * 1.12 + 0.012, y]);
    const bp = lathe(pts, mat, -Math.PI * 0.42, Math.PI * 0.84, 1.03); bp.scale.z = 0.86; J.spine.add(bp);
    if (trim) { const t = part(new THREE.TorusGeometry(c.prof[3][0] * 1.12 + 0.014, 0.012, 5, 20, Math.PI * 0.84), trim, 0, low + 0.005, 0, 0); t.rotation.set(Math.PI / 2, 0, -Math.PI * 0.08); t.scale.y = 0.86; J.spine.add(t); }
    return bp;
  };
  const plates = (mat, rim, n = 3) => [J.lSh, J.rSh].forEach((sh, i) => {      // layered shoulder plates stepping down the arm
    for (let k = 0; k < n; k++) {
      const p = part(new THREE.SphereGeometry(0.115 - k * 0.012, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), mat, (i ? 1 : -1) * k * 0.012, 0.035 - k * 0.055, 0, 1.05);
      p.scale.set(1.15, 0.7, 1.08); p.rotation.z = (i ? 1 : -1) * (0.15 + k * 0.12); sh.add(p);
      if (rim) { const r = part(new THREE.TorusGeometry(0.115 - k * 0.012, 0.01, 5, 16), rim, (i ? 1 : -1) * k * 0.012, 0.035 - k * 0.055, 0, 0); r.rotation.set(Math.PI / 2, 0, 0); r.scale.set(1.15, 1.08, 1); r.rotation.y = (i ? 1 : -1) * (0.15 + k * 0.12); sh.add(r); }
    }
  });
  const gauntlets = (mat, trim) => [J.lEl, J.rEl].forEach(e => {
    e.add(part(new THREE.CylinderGeometry(0.078, 0.068, 0.15, 12), mat, 0, -0.13, 0, 1.04));
    if (trim) { const t = part(new THREE.TorusGeometry(0.078, 0.012, 5, 14), trim, 0, -0.06, 0, 0); t.rotation.x = Math.PI / 2; e.add(t); }
  });
  const kneeGuards = mat => [J.lKn, J.rKn].forEach(k => { const p = part(sph(0.075, 12, 8), mat, 0, -0.02, 0.035, 1.05); p.scale.set(1, 0.95, 0.7); k.add(p); });
  switch (job) {
    case "assassin": {
      scarf("#7a1f2a", 2);
      [1, -1].forEach(sx => add(J.spine, part(new THREE.BoxGeometry(0.03, 0.52, 0.012), leatherDark, 0, 0.26, 0.15, 0), 0.12, 0, sx * 0.55).position.z = 0.15);
      belt("#1a1420", 0.02, toon("#b06bff"));
      forearmWrap("darkwrap");
      pauldron(toon("#1a1420"), toon("#7a1f2a"));
      J.hips.add(part(new THREE.BoxGeometry(0.06, 0.18, 0.03), toon("#7a1f2a"), 0, -0.12, 0.17, 0));      // loincloth flap
      break;
    }
    case "rogue": {
      add(J.spine, part(new THREE.TorusGeometry(0.21, 0.02, 5, 28), leather, 0, 0.27, 0, 0), 0.05, 0, -0.85).scale.set(1, 1, 0.75);
      cape("#4a3a26", 0.5, "#b8322a");
      belt("#2a1d12", 0.02, brass);
      pouch(0.17, leather, leatherDark); pouch(-0.17, leather, leatherDark); pouch(0.0, leatherDark, toon("#b8322a"));
      forearmWrap("wrap");
      break;
    }
    case "hero": {
      sarong("hero");
      const sash = add(J.spine, part(new THREE.TorusGeometry(0.178, 0.045, 8, 28), toon("#e0b04a"), 0, 0.03, 0, 0), Math.PI / 2); sash.scale.set(1, 0.8, 1.2);
      breastplate(steel, gold); plates(steel, gold, 3);
      gauntlets(steel, gold); kneeGuards(steel);
      [[-0.08, 0.1], [-0.15, -0.12]].forEach(([x, r]) => { const t = add(J.hips, part(cap(0.03, 0.26), toon("#e0b04a"), x + 0.2, -0.1, 0.06, 0), 0, 0, r); t.scale.set(1.4, 1, 0.5); });
      break;
    }
    case "knight": {
      sarong("knight", [[0.18, 0.03], [0.21, -0.08], [0.25, -0.22], [0.27, -0.3]]);
      breastplate(toon("#dfe5ea"), gold); plates(toon("#dfe5ea"), gold, 2);
      cape("#2f5aa0", 0.95, "#e0b04a");
      belt("#3a2a1a", 0.02, gold, 0.182);
      [J.lEl, J.rEl].forEach(e => e.add(part(new THREE.CylinderGeometry(0.073, 0.067, 0.14, 12), toon("#c0c8d0"), 0, -0.12, 0, 1.04)));   // vambraces
      [J.lKn, J.rKn].forEach(k => { const p = part(sph(0.07, 10, 8), toon("#c0c8d0"), 0, -0.02, 0.03, 1.06); p.scale.set(1, 0.9, 0.7); k.add(p); });
      break;
    }
    case "hunter": {
      vest(texMat(toon, tex("strip-vestLeather", 256, 96, STRIP.vestLeather), { side: THREE.DoubleSide }));
      pauldron(toon("#5a3a1e"));
      cape("#3a4a22", 0.55);
      belt("#4e2e16", 0.02);
      J.lEl.add(part(new THREE.CylinderGeometry(0.073, 0.067, 0.15, 12, 1, true), texMat(toon, stripTex("bracer", 64, 32), { side: THREE.DoubleSide }), 0, -0.12, 0, 0));
      const q = new THREE.Group();
      q.add(part(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 12), leather, 0, 0, 0, 1.06));
      for (let i = 0; i < 6; i++) q.add(part(new THREE.BoxGeometry(0.004, 0.07, 0.035), toon(i % 2 ? "#3a5a2a" : "#f2efe6"), Math.cos(i) * 0.03, 0.3, Math.sin(i) * 0.03, 0));
      q.position.set(0.07, 0.3, -0.22); q.rotation.set(0.15, 0, -0.5); J.spine.add(q);
      // a little hawk on the left shoulder
      const hawk = new THREE.Group();
      const hb = part(sph(0.07, 10, 8), toon("#8a5a2a"), 0, 0.06, 0, 1.06); hb.scale.set(0.8, 1, 1.1); hawk.add(hb);
      hawk.add(part(sph(0.045, 8, 6), toon("#f2efe6"), 0, 0.13, 0.03, 1.06));
      hawk.add(part(new THREE.ConeGeometry(0.015, 0.04, 4), toon("#f2c230"), 0, 0.13, 0.08, 0).rotateX(Math.PI / 2));
      [-1, 1].forEach(s => { const w = part(sph(0.05, 8, 6), toon("#6a4224"), s * 0.05, 0.06, -0.02, 0); w.scale.set(0.4, 0.9, 1.3); hawk.add(w); });
      hawk.position.set(0, 0.05, -0.02); J.lSh.add(hawk);
      break;
    }
    case "bard": {
      scarf("#e0b04a", 1);
      cape("#4a1a3a", 0.7, "#e0b04a");
      belt("#3a1a2e", 0.02, gold);
      pouch(-0.17, toon("#4a1a3a"), gold);
      cuff(gold);
      break;
    }
    case "blacksmith": {
      sarong("blacksmith");
      belt("#2a1608", 0.02, brass, 0.184);
      pauldron(toon("#5a5a5e"));
      [J.lEl, J.rEl].forEach(e => e.add(part(new THREE.CylinderGeometry(0.079, 0.071, 0.16, 12), toon("#3a2414"), 0, -0.12, 0, 1.04)));   // heavy gloves
      const tongs = part(new THREE.BoxGeometry(0.02, 0.22, 0.02), toon("#5a5a5e"), -0.18, -0.12, 0.04, 0); J.hips.add(tongs);
      break;
    }
    case "alchemist": {
      belt("#2a3a30", 0.02, brass);
      [-0.17, -0.09, 0.09, 0.17].forEach((x, i) => {
        const vial = part(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 8), toon(["#9aff4a", "#ff6a6a", "#6ac8ff", "#ffd23a"][i], { transparent: true, opacity: 0.85 }), x, -0.04, 0.16 - Math.abs(x) * 0.3, 0);
        J.hips.add(vial);
      });
      add(J.spine, part(new THREE.TorusGeometry(0.21, 0.016, 5, 28), leatherDark, 0, 0.27, 0, 0), 0.05, 0, 0.85).scale.set(1, 1, 0.75);
      pouch(0.18, toon("#2a5a4a"), brass);
      cuff(toon("#2a5a4a"));
      break;
    }
    case "wizard": {
      const m = lathe([[0.08, c.top + 0.01], [0.17, c.top - 0.04], [0.27, c.top - 0.14], [0.31, c.top - 0.24]],
        texMat(toon, tex("strip-mantle", 256, 64, STRIP.mantle), { side: THREE.DoubleSide }), 0, Math.PI * 2, 0);
      m.scale.z = 0.82; J.spine.add(m);
      cape("#14143a", 0.95, "#d8b04a");
      necklace(toon("#d8b04a"), part(new THREE.OctahedronGeometry(0.04), toon("#7a84ff", { emissive: "#3a44ff", emissiveIntensity: 1.2 }), 0, -0.05, 0.13, 0));
      belt("#14143a", 0.03, gold);
      cuff(gold, -0.19);
      break;
    }
    case "seer": {
      scarf("#3a1a30", 0);
      necklace(toon("#e0b04a"), part(sph(0.03, 10, 8), toon("#d83a6a", { emissive: "#a0204a", emissiveIntensity: 1 }), 0, -0.05, 0.13, 0));
      cape("#2a0a20", 0.8, "#e0b04a");
      belt("#2a0a20", 0.03, gold);
      pouch(-0.17, toon("#7a2a5a"), gold); pouch(0.17, toon("#7a2a5a"), gold);
      break;
    }
    case "priest": {
      [-1, 1].forEach(sx => {
        const st = part(new THREE.BoxGeometry(0.06, 0.62, 0.012), toon("#d9b25a"), sx * 0.065, 0.17, 0.165, 1.04);
        st.rotation.set(-0.12, 0, sx * -0.06); J.spine.add(st);
      });
      const m = lathe([[0.08, c.top + 0.01], [0.17, c.top - 0.04], [0.24, c.top - 0.12]], toon("#f4f0e4", { side: THREE.DoubleSide }), 0, Math.PI * 2, 0);
      m.scale.z = 0.82; J.spine.add(m);
      necklace(toon("#d9b25a"), part(new THREE.BoxGeometry(0.014, 0.06, 0.008), toon("#ffffff"), 0, -0.06, 0.13, 0));
      cuff(gold);
      break;
    }
    case "monk": {
      const sash = add(J.spine, part(new THREE.TorusGeometry(0.178, 0.045, 8, 28), toon("#b8322a"), 0, 0.03, 0, 0), Math.PI / 2); sash.scale.set(1, 0.8, 1.2);
      [[-0.07, 0.1], [-0.13, -0.15]].forEach(([x, r]) => { const t = add(J.hips, part(cap(0.03, 0.3), toon("#b8322a"), x + 0.2, -0.1, 0.06, 0), 0, 0, r); t.scale.set(1.4, 1, 0.5); });
      forearmWrap("wrap");
      [J.lKn, J.rKn].forEach(k => k.add(part(new THREE.CylinderGeometry(0.108, 0.1, 0.1, 14, 1, true), texMat(toon, stripTex("wrap", 64, 32), { side: THREE.DoubleSide }), 0, -0.16, 0, 0)));
      break;
    }
    case "novice": {
      belt("#5a3a22", 0.02);
      add(J.spine, part(new THREE.TorusGeometry(0.2, 0.012, 5, 24, Math.PI * 1.1), leatherDark, 0, 0.28, 0, 0), 0.2, 0, 0.9);  // bag strap
      pouch(0.17, leather, leatherDark);
      break;
    }
    case "swordsman": {
      // batik parang sampin (short wrap skirt) over the trousers, red sash with hanging tails, gold cuffs, wrist wraps
      const sampin = lathe([[0.175, 0.04], [0.2, -0.06], [0.235, -0.22], [0.26, -0.34]], outfitRobeMat("swordsman", toon), 0, Math.PI * 2, 0);
      sampin.scale.z = 0.86; J.hips.add(sampin);
      const sash = add(J.spine, part(new THREE.TorusGeometry(0.178, 0.04, 8, 28), toon("#b8322a"), 0, 0.03, 0, 0), Math.PI / 2);
      sash.scale.set(1, 0.8, 1.2);
      [[-0.07, 0.1], [-0.13, -0.15]].forEach(([x, r]) => {
        const tail = add(J.hips, part(cap(0.028, 0.22), toon("#b8322a"), x + 0.2, -0.08, 0.06, 0), 0, 0, r);
        tail.scale.set(1.4, 1, 0.5);
        tail.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), gold, 0, -0.14, 0, 0));
      });
      cuff(gold);
      forearmWrap("wrap");
      add(J.spine, part(new THREE.TorusGeometry(0.06, 0.012, 6, 12), gold, 0.08, 0.36, 0.17, 0), 0.3, 0.2, 0);   // gold brooch
      breastplate(leather, brass, 0.2, 0.44);                                       // leather chest guard
      [J.rSh].forEach(sh => { const p = part(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), steel, 0, 0.03, 0, 1.05); p.scale.set(1.15, 0.72, 1.08); p.rotation.z = 0.2; sh.add(p); });
      break;
    }
    case "mage": {
      // shoulder mantle with rune border, bead necklace with a glowing amulet, gold cuffs
      const m = lathe([[0.08, c.top + 0.01], [0.17, c.top - 0.04], [0.26, c.top - 0.13], [0.29, c.top - 0.22]],
        texMat(toon, tex("strip-mantle", 256, 64, STRIP.mantle), { side: THREE.DoubleSide }), 0, Math.PI * 2, 0);
      m.scale.z = 0.82; J.spine.add(m);
      necklace(toon("#c9a35a"), part(new THREE.OctahedronGeometry(0.035), toon("#b06bff", { emissive: "#7a2cff", emissiveIntensity: 1.2 }), 0, -0.05, 0.13, 0));
      cuff(gold, -0.19);
      belt("#24123a", 0.03, gold);
      pouch(-0.17, toon("#2e1745"), gold);
      break;
    }
    case "archer": {
      vest(texMat(toon, tex("strip-vestLeather", 256, 96, STRIP.vestLeather), { side: THREE.DoubleSide }));
      belt("#4e2e16", 0.02);
      // bracer on the bow arm, leather shoulder guard on the draw arm
      J.lEl.add(part(new THREE.CylinderGeometry(0.073, 0.067, 0.15, 12, 1, true), texMat(toon, stripTex("bracer", 64, 32), { side: THREE.DoubleSide }), 0, -0.12, 0, 0));
      const pad = part(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), leather, 0, 0.01, 0, 1.06);
      pad.scale.set(1, 0.8, 1); J.rSh.add(pad);
      // quiver on the back with arrows and a strap
      const q = new THREE.Group();
      q.add(part(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 12), leather, 0, 0, 0, 1.06));
      q.add(part(new THREE.TorusGeometry(0.056, 0.01, 5, 14), brass, 0, 0.2, 0, 0).rotateX(Math.PI / 2));
      q.add(part(new THREE.TorusGeometry(0.05, 0.01, 5, 14), brass, 0, -0.08, 0, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 5; i++) {
        const ax = Math.cos(i * 1.3) * 0.025, az = Math.sin(i * 1.3) * 0.025;
        q.add(part(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4), toon("#c9a35a"), ax, 0.3, az, 0));
        const f = part(new THREE.BoxGeometry(0.004, 0.06, 0.035), toon(i % 2 ? "#e8443a" : "#f2efe6"), ax, 0.38, az, 0);
        f.rotation.y = i; q.add(f);
      }
      q.position.set(0.07, 0.3, -0.2); q.rotation.set(0.15, 0, -0.5);
      J.spine.add(q);
      add(J.spine, part(new THREE.TorusGeometry(0.22, 0.013, 5, 28), leatherDark, 0, 0.27, 0, 0), 0.05, 0, -0.85).scale.set(1, 1, 0.75);
      pouch(-0.17, leather, leatherDark);
      break;
    }
    case "thief": {
      // scarf with a tail, crossed straps with buckles, belt full of pouches, forearm and knee wraps
      add(J.neck, part(new THREE.TorusGeometry(0.085, 0.04, 8, 18), toon("#6e2626"), 0, 0.0, 0, 0), Math.PI / 2 - 0.15);
      const tail = add(J.neck, part(cap(0.03, 0.2), toon("#6e2626"), 0.04, -0.12, -0.12, 0), 0.5, 0, 0.2);
      tail.scale.set(1.5, 1, 0.5);
      [1, -1].forEach(sx => {
        const s = add(J.spine, part(new THREE.BoxGeometry(0.035, 0.52, 0.012), leatherDark, 0, 0.26, 0.15, 0), 0.12, 0, sx * 0.55);
        s.position.z = 0.15;
      });
      add(J.spine, part(sph(0.03, 8, 6), brass, 0, 0.27, 0.175, 0));
      belt("#2a1d17", 0.02, toon("#c0c6ce"));
      pouch(0.17, leatherDark, toon("#1a1a1a")); pouch(-0.17, leatherDark, toon("#1a1a1a"));
      J.hips.add(part(new THREE.BoxGeometry(0.06, 0.07, 0.04), leatherDark, 0, -0.03, -0.15, 1.08));
      forearmWrap("darkwrap");
      [J.lKn, J.rKn].forEach(k => { const p = part(sph(0.07, 10, 8), toon("#3a4a63"), 0, -0.02, 0.03, 1.06); p.scale.set(1, 0.9, 0.7); k.add(p); });
      break;
    }
    case "acolyte": {
      // embroidered stole down the front, wooden bead rosary, medicine pouch
      [-1, 1].forEach(sx => {
        const st = part(new THREE.BoxGeometry(0.06, 0.62, 0.012), texMat(toon, tex("strip-stole", 32, 160, STRIP.stole)), sx * 0.065, 0.17, 0.165, 1.04);
        st.rotation.set(-0.12, 0, sx * -0.06);
        J.spine.add(st);
      });
      necklace(toon("#8a5a2a"), part(new THREE.BoxGeometry(0.012, 0.05, 0.008), toon("#e8d48a"), 0, -0.06, 0.13, 0));
      pouch(0.18, toon("#c9b892"), toon("#2f8f5a"));
      cuff(toon("#2f8f5a"));
      break;
    }
    case "merchant": {
      // embroidered vest with brass buttons, batik kawung sarong, wide belt with a big buckle, coin purse
      vest(texMat(toon, tex("strip-vestMerchant", 256, 96, STRIP.vestMerchant), { side: THREE.DoubleSide }));
      [0.12, 0.22, 0.32].forEach(y => [-1, 1].forEach(sx =>
        J.spine.add(part(sph(0.014, 8, 6), brass, sx * 0.075, y, 0.18 - y * 0.05, 0))));
      const sarong = lathe([[0.18, 0.03], [0.2, -0.06], [0.23, -0.2], [0.25, -0.3]], outfitRobeMat("merchant", toon), 0, Math.PI * 2, 0);
      sarong.scale.z = 0.86; J.hips.add(sarong);
      belt("#3a2414", 0.02, brass, 0.182);
      const purse = part(sph(0.06, 12, 10), toon("#c9a35a"), 0.17, -0.06, 0.09, 1.07);
      purse.scale.set(1, 1.1, 0.8);
      purse.add(part(new THREE.TorusGeometry(0.025, 0.008, 5, 10), toon("#7a1f1f"), 0, 0.06, 0, 0).rotateX(Math.PI / 2));
      J.hips.add(purse);
      cuff(toon("#5a3418"));
      break;
    }
  }
}
