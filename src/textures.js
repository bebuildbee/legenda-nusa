// Tiling ground textures drawn on canvas: grass, dirt road, cobblestones, sand, forest floor,
// volcanic ash, cave rock, temple tiles, paddy water. Each tile is 256px and repeats seamlessly.
import * as THREE from "./lib/three.min.js";

let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const cache = new Map();

function make(key, draw, size = 256) {
  if (cache.has(key)) return cache.get(key);
  s = 7 + key.length * 131;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
// draw fn at (x,y) and at its wrapped copies so the tile has no seams
function wrap(n, fn) {
  for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) fn(dx, dy);
}
function speckle(g, n, count, colors, rMin, rMax, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = rnd() * n, y = rnd() * n, r = rMin + rnd() * (rMax - rMin);
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    wrap(n, (dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (0.6 + rnd() * 0.4), rnd() * 3, 0, 7); g.fill(); });
  }
  g.globalAlpha = 1;
}
function blotches(g, n, count, colors, rMin, rMax, alpha) {
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = rnd() * n, y = rnd() * n, r = rMin + rnd() * (rMax - rMin);
    const col = colors[Math.floor(rnd() * colors.length)];
    wrap(n, (dx, dy) => {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    });
  }
  g.globalAlpha = 1;
}
function blades(g, n, count, colors, len) {
  g.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const x = rnd() * n, y = rnd() * n, a = -Math.PI / 2 + (rnd() - 0.5) * 1.2, l = len * (0.5 + rnd());
    g.strokeStyle = colors[Math.floor(rnd() * colors.length)];
    g.lineWidth = 1 + rnd() * 1.2;
    wrap(n, (dx, dy) => { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); });
  }
}

export const TEX = {
  grass: () => make("grass", (g, n) => {
    g.fillStyle = "#6fa84c"; g.fillRect(0, 0, n, n);
    blotches(g, n, 26, ["#5d963f", "#82b85a", "#76a548", "#9cc46a"], 20, 60, 0.5);
    blades(g, n, 1600, ["#4f8a36", "#5e9a40", "#86bd5b", "#9fcd70", "#447a30"], 7);
    speckle(g, n, 40, ["#e8e0a0", "#ffffff", "#f2d14a"], 0.8, 1.6, 0.8);       // tiny flowers
    speckle(g, n, 30, ["#8a7a5a", "#6e6048"], 1, 2.2, 0.5);                   // bare soil
  }),
  dirt: () => make("dirt", (g, n) => {
    g.fillStyle = "#b99a6a"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#a5865a", "#c8aa7a", "#9a7c50", "#d2b88a"], 15, 50, 0.55);
    for (const x of [n * 0.3, n * 0.7]) {                                     // cart wheel ruts along the road
      g.strokeStyle = "rgba(110,84,52,.35)"; g.lineWidth = 9;
      g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= n; y += 8) g.lineTo(x + Math.sin(y / n * Math.PI * 2) * 4, y); g.stroke();
    }
    speckle(g, n, 260, ["#8a7050", "#d8c49a", "#7a6040", "#e2d2b0", "#9a9a92"], 1, 3.2, 0.9);  // pebbles
    speckle(g, n, 40, ["#6e9a46", "#7fae50"], 1.5, 3, 0.7);                    // weeds
  }),
  cobble: () => make("cobble", (g, n) => {
    g.fillStyle = "#8f8778"; g.fillRect(0, 0, n, n);
    const rows = 8, h = n / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * (h * 0.6);
      while (x < n + h) {
        const w = h * (0.9 + rnd() * 0.7), y = r * h;
        const shade = 180 + Math.floor(rnd() * 40);
        g.fillStyle = `rgb(${shade},${shade - 8},${shade - 22})`;
        wrap(n, (dx, dy) => { g.beginPath(); g.roundRect(x + dx + 2, y + dy + 2, w - 4, h - 4, 6); g.fill(); });
        g.fillStyle = "rgba(255,255,255,.12)";
        wrap(n, (dx, dy) => { g.beginPath(); g.roundRect(x + dx + 4, y + dy + 3, w - 10, 4, 3); g.fill(); });
        x += w;
      }
    }
    speckle(g, n, 120, ["#6e6a5e", "#5a5a50"], 0.6, 1.4, 0.6);
    speckle(g, n, 25, ["#6a9a46"], 1, 2.2, 0.6);                              // moss in the gaps
  }),
  sand: () => make("sand", (g, n) => {
    g.fillStyle = "#e6d3a3"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#d8c290", "#f0e0b8", "#cdb57f"], 20, 60, 0.5);
    g.strokeStyle = "rgba(170,140,90,.25)"; g.lineWidth = 2;                  // wind ripples
    for (let y = 0; y < n; y += 12) { g.beginPath(); for (let x = 0; x <= n; x += 6) g.lineTo(x, y + Math.sin(x / n * Math.PI * 4 + y) * 3); g.stroke(); }
    speckle(g, n, 300, ["#c4aa78", "#fff4d8", "#b89a68", "#d9c7a8"], 0.6, 1.6, 0.9);
    speckle(g, n, 12, ["#f4ece0", "#e9b6a0"], 2, 4, 0.9);                     // shells
  }),
  forest: () => make("forest", (g, n) => {
    g.fillStyle = "#5a6b36"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#6e5a34", "#4d6a30", "#7a6a3a", "#3f5a2a"], 20, 55, 0.55);
    for (let i = 0; i < 380; i++) {                                           // fallen bamboo leaves
      const x = rnd() * n, y = rnd() * n, a = rnd() * 6.28, l = 5 + rnd() * 7;
      g.fillStyle = ["#9a8a4a", "#b8a25a", "#7a6a3a", "#c9b46a", "#6e8a3a"][Math.floor(rnd() * 5)];
      wrap(n, (dx, dy) => { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, 1.6, 0, 0, 7); g.fill(); g.restore(); });
    }
    blades(g, n, 300, ["#4f7a30", "#6a9a40"], 5);
  }),
  ash: () => make("ash", (g, n) => {
    g.fillStyle = "#5e5752"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#4a4440", "#6e6660", "#3a3532", "#7a706a"], 15, 50, 0.6);
    g.strokeStyle = "rgba(20,15,12,.5)"; g.lineWidth = 1.5;                   // cracks
    for (let i = 0; i < 14; i++) {
      let x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.5) * 30; g.lineTo(x, y); } g.stroke();
    }
    speckle(g, n, 200, ["#2e2a28", "#8a827a", "#4a3a30"], 0.8, 2.4, 0.9);
    speckle(g, n, 14, ["#ff7a2a", "#ffb03a"], 0.8, 1.6, 0.8);                // embers
  }),
  rock: () => make("rock", (g, n) => {
    g.fillStyle = "#57534c"; g.fillRect(0, 0, n, n);
    blotches(g, n, 40, ["#4a4640", "#6a655c", "#3e3a34", "#5e6a58"], 15, 50, 0.6);
    g.strokeStyle = "rgba(25,22,18,.45)"; g.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      let x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); } g.stroke();
    }
    speckle(g, n, 160, ["#7a756a", "#34302a", "#5a7050"], 1, 3, 0.8);
  }),
  temple: () => make("temple", (g, n) => {
    g.fillStyle = "#6a6458"; g.fillRect(0, 0, n, n);
    const k = 4, t = n / k;
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
      const sh = 120 + Math.floor(rnd() * 30);
      g.fillStyle = `rgb(${sh + 18},${sh + 10},${sh - 6})`;
      g.fillRect(x * t + 2, y * t + 2, t - 4, t - 4);
      g.strokeStyle = "rgba(60,50,40,.35)"; g.lineWidth = 1.5;                // carved lotus rosette
      if ((x + y) % 2 === 0) {
        const cx = x * t + t / 2, cy = y * t + t / 2;
        for (let p = 0; p < 8; p++) { g.beginPath(); g.ellipse(cx + Math.cos(p * 0.785) * 10, cy + Math.sin(p * 0.785) * 10, 9, 4, p * 0.785, 0, 7); g.stroke(); }
        g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.stroke();
      }
    }
    speckle(g, n, 70, ["#5a7a40", "#4a6a30"], 1, 3, 0.55);                   // moss
    speckle(g, n, 140, ["#4a4438", "#9a9284"], 0.5, 1.4, 0.7);
  }),
  paddy: () => make("paddy", (g, n) => {
    g.fillStyle = "#6f9a5a"; g.fillRect(0, 0, n, n);
    blotches(g, n, 20, ["#7fb0a0", "#5a8a4a", "#8ac0b0"], 20, 50, 0.45);      // water shining between rice
    for (let y = 8; y < n; y += 16) for (let x = 8; x < n; x += 16) {        // rows of rice clumps
      for (let b = 0; b < 6; b++) {
        const a = -Math.PI / 2 + (b - 2.5) * 0.25;
        g.strokeStyle = b % 2 ? "#9fcf5f" : "#7fb84c"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + Math.cos(a) * 8, y + 4 + Math.sin(a) * 8); g.stroke();
      }
    }
  }),
  water: () => make("water", (g, n) => {
    g.fillStyle = "#3a8fb0"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#4aa8c8", "#2a7a9a", "#6ac0d8"], 20, 60, 0.5);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = rnd() * n, y = rnd() * n, l = 8 + rnd() * 16;
      wrap(n, (dx, dy) => { g.beginPath(); g.arc(x + dx, y + dy, l, 3.6, 5.8); g.stroke(); });
    }
  }),
  wood: () => make("wood", (g, n) => {
    g.fillStyle = "#6a4a2e"; g.fillRect(0, 0, n, n);
    const rows = 8, h = n / rows;
    for (let r = 0; r < rows; r++) {
      const sh = 90 + Math.floor(rnd() * 40);
      g.fillStyle = `rgb(${sh + 20},${sh - 10},${sh - 40})`; g.fillRect(0, r * h + 1, n, h - 2);
      g.strokeStyle = "rgba(40,25,10,.35)"; g.lineWidth = 1;
      for (let k = 0; k < 4; k++) { g.beginPath(); const y = r * h + rnd() * h; g.moveTo(0, y); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + r) * 2); g.stroke(); }
      const cut = rnd() * n; g.fillStyle = "rgba(30,18,8,.6)"; g.fillRect(cut, r * h, 2, h);
    }
    speckle(g, n, 40, ["#2a1a0a"], 1, 2.5, 0.6);
  }),
  mud: () => make("mud", (g, n) => {
    g.fillStyle = "#5a4a32"; g.fillRect(0, 0, n, n);
    blotches(g, n, 40, ["#4a3a26", "#6a5a3a", "#3e5a3a", "#5a6a3a"], 15, 50, 0.6);
    blotches(g, n, 12, ["#4a6a6a"], 10, 30, 0.45);                            // puddles
    speckle(g, n, 120, ["#3a2a1a", "#7a6a4a"], 1, 3, 0.8);
    blades(g, n, 300, ["#5a7a3a", "#6a8a40"], 6);
  }),
  lava: () => make("lava", (g, n) => {
    g.fillStyle = "#ff5a1a"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#ffb03a", "#ff3a1a", "#ffd23a"], 15, 45, 0.6);
    for (let i = 0; i < 22; i++) {                                           // cooling crust plates
      const x = rnd() * n, y = rnd() * n, r = 8 + rnd() * 22;
      wrap(n, (dx, dy) => { g.fillStyle = "rgba(40,20,10,.75)"; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.7, rnd() * 3, 0, 7); g.fill(); });
    }
  }),
  savanna: () => make("savanna", (g, n) => {
    g.fillStyle = "#b8a45a"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#a8944a", "#c9b46a", "#8a9a4a", "#d2be7a"], 20, 60, 0.5);
    blades(g, n, 1400, ["#c9b46a", "#a8944a", "#e0cc8a", "#8a7a3a"], 8);
    speckle(g, n, 40, ["#8a6a4a", "#6e5a3a"], 1, 2.2, 0.6);
  }),
  asphalt: () => make("asphalt", (g, n) => {
    g.fillStyle = "#4a4a4e"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#3e3e42", "#56565a", "#444448"], 15, 50, 0.5);
    speckle(g, n, 500, ["#2e2e32", "#6a6a6e", "#5a5a5e"], 0.5, 1.4, 0.8);
    g.strokeStyle = "rgba(20,20,22,.6)"; g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { let x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  }),
  darkgrass: () => make("darkgrass", (g, n) => {
    g.fillStyle = "#3a4a2e"; g.fillRect(0, 0, n, n);
    blotches(g, n, 30, ["#2e3a26", "#4a5a36", "#3a3a2e"], 20, 60, 0.5);
    blades(g, n, 1200, ["#2e4a26", "#3e5a30", "#4a5a36", "#26361e"], 7);
    speckle(g, n, 40, ["#5a4a3a"], 1, 2.2, 0.6);
  }),
};

// a ground or road material using one of the textures, repeated every `tile` world units
const matCache = new Map();
export function texMaterial(name, w, d, tile = 6, extra = {}) {
  const key = name + w + "x" + d + tile + JSON.stringify(extra);
  if (!matCache.has(key)) {
    const t = TEX[name]().clone();
    t.needsUpdate = true;
    t.repeat.set(w / tile, d / tile);
    matCache.set(key, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0, ...extra }));
  }
  return matCache.get(key);
}
