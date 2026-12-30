// Indonesian buildings and props, each merged into one vertex-coloured mesh.
// Rumah gadang, joglo, limasan, pendopo, lumbung, toko, pos ronda, sumur, gapura,
// plus beach, volcano, cave and temple pieces for the other maps.
import * as THREE from "./lib/three.min.js";
import { Builder, M4, lumpy, jitter, rr, rnd } from "./env.js";

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
const one = b => { const g = new THREE.Group(); g.add(b.mesh()); return g; };
const wood = "#7a5634", woodDark = "#5a3c22", plaster = "#efe2c4", stone = "#8d877a";

// hip roof: four-sided pyramid stretched to w x d
function hipRoof(b, w, d, h, y, color, overhang = 0.8) {
  const g = new THREE.ConeGeometry(1, 1, 4, 1);
  b.add(g, color, M4(0, y + h / 2, 0, 0, Math.PI / 4, 0, (w + overhang * 2) * 0.72, h, (d + overhang * 2) * 0.72), jitter(0.08));
}
// gable (pelana) roof as a triangular prism along x
function gableRoof(b, w, d, h, y, color, overhang = 0.5) {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2 - overhang, 0); shape.lineTo(0, h); shape.lineTo(d / 2 + overhang, 0); shape.lineTo(-d / 2 - overhang, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w + overhang * 2, bevelEnabled: false });
  geo.translate(0, 0, -(w + overhang * 2) / 2);
  b.add(geo, color, M4(0, y, 0, 0, Math.PI / 2, 0), jitter(0.06));
}
function windows(b, w, d, y, color = "#3b5f7a", frame = "#e8dcc0", n = 2, side = 1) {
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 1) * (w / (n + 1));
    b.add(box(0.95, 0.85, 0.08), frame, M4(x, y, side * (d / 2 + 0.03)));
    b.add(box(0.75, 0.68, 0.1), color, M4(x, y, side * (d / 2 + 0.04)));
    b.add(box(0.06, 0.68, 0.12), frame, M4(x, y, side * (d / 2 + 0.05)));
  }
}
function door(b, d, color = "#6a4226", x = 0) {
  b.add(box(1.2, 2.0, 0.08), "#e8dcc0", M4(x, 1.35, d / 2 + 0.03));
  b.add(box(1.0, 1.85, 0.1), color, M4(x, 1.28, d / 2 + 0.04));
  b.add(box(0.08, 0.08, 0.06), "#d9b25a", M4(x + 0.32, 1.3, d / 2 + 0.1));
}

// ---------- joglo house (tiered roof) ----------
export function joglo(w = 6, d = 5, wall = plaster, roof = "#9c4a2a") {
  const b = new Builder();
  b.add(box(w + 0.6, 0.4, d + 0.6), stone, M4(0, 0.2, 0), jitter(0.1));
  b.add(box(w, 2.6, d), wall, M4(0, 1.7, 0), jitter(0.05));
  b.add(box(w + 0.05, 0.18, d + 0.05), woodDark, M4(0, 0.5, 0));                 // skirting
  [-w / 2, w / 2].forEach(x => [-d / 2, d / 2].forEach(z => b.add(box(0.22, 2.7, 0.22), wood, M4(x, 1.7, z))));
  door(b, d); windows(b, w, d, 1.9);
  hipRoof(b, w, d, 1.3, 2.95, roof);
  b.add(new THREE.ConeGeometry(1, 1, 4), roof, M4(0, 4.75, 0, 0, Math.PI / 4, 0, w * 0.33, 1.8, d * 0.3), jitter(0.08));
  b.add(box(w * 0.42, 0.12, 0.12), "#5a2a18", M4(0, 5.6, 0));                    // ridge
  for (let i = 0; i < 2; i++) b.add(box(0.5, 0.4, 0.4), "#e0d4b8", M4(-w / 2 - 0.9, 0.2, -d / 4 + i * 0.6), jitter(0.2));  // water jars
  return one(b);
}

// ---------- limasan (single steep hip roof, veranda) ----------
export function limasan(w = 6, d = 4.6, wall = "#e8d8b8", roof = "#7a3c22") {
  const b = new Builder();
  b.add(box(w + 2, 0.35, d + 2.4), stone, M4(0, 0.17, 0.4), jitter(0.1));
  b.add(box(w, 2.5, d), wall, M4(0, 1.6, 0), jitter(0.05));
  door(b, d, "#4a6a3a"); windows(b, w, d, 1.8, "#2f4f6a", "#f4ead2", 2);
  for (let i = 0; i < 4; i++) b.add(cyl(0.11, 0.13, 2.8), wood, M4(-w / 2 + 0.2 + i * (w - 0.4) / 3, 1.75, d / 2 + 1.2));  // veranda posts
  b.add(box(w + 0.4, 0.12, 1.5), wood, M4(0, 0.4, d / 2 + 0.85));                 // veranda floor
  hipRoof(b, w, d + 1.2, 2.2, 3.0, roof, 1.0);
  b.add(box(w * 0.5, 0.12, 0.14), "#4a2010", M4(0, 5.2, 0.6));
  return one(b);
}

// ---------- rumah gadang (Minang house with horn-shaped roof) ----------
export function rumahGadang(w = 8, d = 4.6, roof = "#3a2c26") {
  const b = new Builder();
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.3; x += (w - 0.6) / 4)                // stilts
    for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) b.add(cyl(0.12, 0.14, 1.4), woodDark, M4(x, 0.7, z));
  b.add(box(w, 0.25, d), wood, M4(0, 1.45, 0));
  b.add(box(w, 2.2, d), "#8a4a2a", M4(0, 2.65, 0), jitter(0.06));
  // carved wall panels: red, gold and black bands
  for (const y of [1.75, 3.55]) b.add(box(w + 0.04, 0.22, d + 0.04), "#b8322a", M4(0, y, 0));
  for (let i = 0; i < 8; i++) b.add(box(0.5, 0.5, 0.05), i % 2 ? "#d9b25a" : "#1c1c1e", M4(-w / 2 + 0.6 + i * (w - 1.2) / 7, 2.7, d / 2 + 0.03, 0, 0, Math.PI / 4));
  windows(b, w, d, 3.0, "#2a1d17", "#d9b25a", 3);
  b.add(box(1.4, 0.15, 1.2), wood, M4(0, 1.0, d / 2 + 0.7));                       // stairs
  b.add(box(1.4, 0.15, 0.8), wood, M4(0, 0.55, d / 2 + 1.1));
  door(b, d, "#5a2a18");
  // the roof: a saddle that sweeps up into horn tips (gonjong)
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1), x = -w / 2 - 0.6 + t * (w + 1.2), lift = Math.pow(Math.abs(t - 0.5) * 2, 2.2) * 1.8;
    const sh = new THREE.Shape();
    sh.moveTo(-d / 2 - 0.6, 0); sh.lineTo(0, 1.6 + lift * 0.4); sh.lineTo(d / 2 + 0.6, 0); sh.lineTo(-d / 2 - 0.6, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: (w + 1.2) / segs + 0.05, bevelEnabled: false });
    g.translate(0, 0, -((w + 1.2) / segs) / 2);
    b.add(g, roof, M4(x, 3.7 + lift, 0, 0, Math.PI / 2, 0), jitter(0.08));
  }
  for (const s of [-1, 1]) {
    b.add(new THREE.ConeGeometry(0.22, 2.2, 6), roof, M4(s * (w / 2 + 1.0), 6.6, 0, 0, 0, s * -0.55));
    b.add(new THREE.SphereGeometry(0.12, 8, 6), "#d9b25a", M4(s * (w / 2 + 1.55), 7.5, 0));
  }
  const g = one(b);
  return g;
}

// ---------- pendopo (open pavilion with carved pillars) ----------
export function pendopo(s = 7) {
  const b = new Builder();
  b.add(box(s + 1, 0.5, s + 1), stone, M4(0, 0.25, 0), jitter(0.1));
  b.add(box(s + 0.6, 0.06, s + 0.6), "#a07a4a", M4(0, 0.53, 0));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if ((i === 1 || i === 2) && (j === 1 || j === 2)) continue;
    const x = -s / 2 + 0.4 + i * (s - 0.8) / 3, z = -s / 2 + 0.4 + j * (s - 0.8) / 3;
    b.add(cyl(0.13, 0.15, 3.0, 8), "#8a3a22", M4(x, 2.0, z));
    b.add(box(0.36, 0.25, 0.36), "#d9b25a", M4(x, 0.68, z));
    b.add(box(0.34, 0.2, 0.34), "#d9b25a", M4(x, 3.45, z));
  }
  for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) b.add(cyl(0.16, 0.18, 4.0, 8), "#8a3a22", M4(x, 2.5, z));  // soko guru
  hipRoof(b, s, s, 1.5, 3.55, "#6e3a22", 0.9);
  b.add(new THREE.ConeGeometry(1, 1, 4), "#6e3a22", M4(0, 5.8, 0, 0, Math.PI / 4, 0, s * 0.33, 2.2, s * 0.33), jitter(0.08));
  b.add(new THREE.SphereGeometry(0.18, 8, 6), "#d9b25a", M4(0, 6.95, 0));
  // gamelan: a row of gongs on a frame
  b.add(box(2.2, 0.12, 0.5), woodDark, M4(0, 0.95, 0));
  for (let i = 0; i < 4; i++) b.add(cyl(0.22, 0.22, 0.1, 12), "#c9a35a", M4(-0.8 + i * 0.53, 1.07, 0));
  return one(b);
}

// ---------- lumbung (rice barn on stilts, thatched) ----------
export function lumbung() {
  const b = new Builder();
  for (const x of [-1, 1]) for (const z of [-0.9, 0.9]) {
    b.add(cyl(0.1, 0.12, 1.3), woodDark, M4(x, 0.65, z));
    b.add(cyl(0.28, 0.28, 0.08, 10), "#8d877a", M4(x, 1.3, z));                  // rat guards
  }
  b.add(box(2.6, 1.5, 2.2), "#a8824e", M4(0, 2.1, 0), jitter(0.12));
  for (let y = 1.5; y < 2.9; y += 0.25) b.add(box(2.62, 0.04, 2.22), "#8a6a3e", M4(0, y, 0));
  const sh = new THREE.Shape(); sh.moveTo(-1.8, 0); sh.quadraticCurveTo(-0.4, 0.4, 0, 2.4); sh.quadraticCurveTo(0.4, 0.4, 1.8, 0); sh.lineTo(-1.8, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: false }); g.translate(0, 0, -1.6);
  b.add(g, "#c9a868", M4(0, 2.8, 0, 0, Math.PI / 2, 0), jitter(0.15));
  return one(b);
}

// ---------- toko (shop house with awning and sign) ----------
export function toko(color = "#2f7fbf", wall = "#f0e6d2") {
  const b = new Builder();
  b.add(box(5.4, 0.3, 4.4), stone, M4(0, 0.15, 0));
  b.add(box(5, 3.2, 4), wall, M4(0, 1.9, 0), jitter(0.05));
  b.add(box(5.05, 0.15, 4.05), color, M4(0, 3.45, 0));
  b.add(box(3.2, 1.6, 0.08), "#3a4a5a", M4(-0.6, 1.5, 2.04));                      // shop window
  b.add(box(3.3, 0.1, 0.12), "#e8dcc0", M4(-0.6, 0.7, 2.06));
  b.add(box(1.0, 2.0, 0.1), "#6a4226", M4(1.8, 1.3, 2.04));
  for (let i = 0; i < 4; i++) b.add(box(0.3, 0.3 + rnd() * 0.3, 0.3), ["#e8443a", "#f2c230", "#3fbf6a", "#4aa3ff"][i], M4(-1.8 + i * 0.75, 1.0, 1.85));  // goods
  for (let i = 0; i < 7; i++) b.add(box(0.72, 0.06, 1.3), i % 2 ? "#ffffff" : color, M4(-2.15 + i * 0.72, 2.85, 2.6, -0.35, 0, 0));  // striped awning
  b.add(box(3.4, 0.7, 0.1), "#1c1c1e", M4(0, 3.95, 2.0));                          // signboard
  b.add(box(3.2, 0.5, 0.12), color, M4(0, 3.95, 2.02));
  gableRoof(b, 5, 4, 1.3, 3.52, "#8a3f26");
  return one(b);
}

// ---------- pos ronda (night-watch hut with kentongan drum) ----------
export function posRonda() {
  const b = new Builder();
  for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) b.add(cyl(0.08, 0.09, 2.3), wood, M4(x, 1.15, z));
  b.add(box(2.2, 0.12, 1.8), "#a0744a", M4(0, 0.55, 0));
  gableRoof(b, 2.2, 1.8, 0.9, 2.3, "#b89a5a", 0.3);
  b.add(cyl(0.12, 0.12, 0.7, 8), "#8a6a3a", M4(0.9, 1.6, 0.95));                    // kentongan
  b.add(box(0.03, 0.4, 0.05), "#2a1d17", M4(0.9, 1.6, 1.07));
  return one(b);
}

// ---------- sumur (well) ----------
export function sumur() {
  const b = new Builder();
  b.add(cyl(0.8, 0.85, 0.9, 14), stone, M4(0, 0.45, 0), jitter(0.15));
  b.add(cyl(0.62, 0.62, 0.05, 14), "#2a4a5a", M4(0, 0.86, 0));
  for (const x of [-0.75, 0.75]) b.add(box(0.12, 2.0, 0.12), wood, M4(x, 1.4, 0));
  b.add(cyl(0.08, 0.08, 1.6, 6), woodDark, M4(0, 2.0, 0, 0, 0, Math.PI / 2));
  b.add(cyl(0.12, 0.1, 0.22, 8), "#8a6a3a", M4(0.2, 1.5, 0));
  gableRoof(b, 1.8, 1.2, 0.6, 2.35, "#9c4a2a", 0.2);
  { const _o = one(b); _o.userData.pass = true; return _o; }
}

// ---------- gapura candi bentar (split gate) ----------
export function gapura(w = 6) {
  const b = new Builder();
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.9);
    for (let i = 0; i < 6; i++) {
      const sz = 1.8 - i * 0.22;
      b.add(box(sz, 0.75, sz * 0.8), i % 2 ? "#a8553a" : "#8a3f2a", M4(x, 0.4 + i * 0.75, 0), jitter(0.1));
      b.add(box(sz + 0.1, 0.1, sz * 0.8 + 0.1), "#c9b892", M4(x, 0.78 + i * 0.75, 0));
    }
    b.add(new THREE.ConeGeometry(0.3, 0.6, 4), "#c9b892", M4(x, 4.95, 0, 0, Math.PI / 4, 0));
  }
  { const _o = one(b); _o.userData.block = true; return _o; }
}

// ---------- small props ----------
export function gerobak() {           // food cart
  const b = new Builder();
  b.add(box(1.6, 0.9, 0.9), "#d6453a", M4(0, 0.95, 0));
  b.add(box(1.7, 0.08, 1.0), "#f0e6d2", M4(0, 1.42, 0));
  for (const x of [-0.7, 0.7]) b.add(box(0.06, 1.0, 0.06), "#cfcfcf", M4(x, 1.9, 0.4));
  b.add(box(1.7, 0.06, 1.1), "#f2c230", M4(0, 2.42, 0.1));
  b.add(new THREE.TorusGeometry(0.35, 0.06, 6, 14), "#2a2a2a", M4(0, 0.4, 0.5));
  b.add(new THREE.TorusGeometry(0.35, 0.06, 6, 14), "#2a2a2a", M4(0, 0.4, -0.5));
  b.add(cyl(0.18, 0.16, 0.3, 10), "#cfd6dd", M4(-0.4, 1.6, 0));
  { const _o = one(b); _o.userData.pass = true; return _o; }
}
export function benchTree() {         // banyan tree with a stone bench ring (town square)
  const b = new Builder();
  b.add(cyl(0.8, 1.1, 3.4, 10), "#6a4b2f", M4(0, 1.7, 0), jitter(0.2));
  for (let i = 0; i < 10; i++) {      // hanging aerial roots
    const a = i * 0.63;
    b.add(cyl(0.04, 0.05, 3.2, 4), "#7a5a3a", M4(Math.cos(a) * rr(1.4, 2.6), 2.4, Math.sin(a) * rr(1.4, 2.6)));
  }
  const greens = ["#3f7f34", "#4c8f3c", "#356d2e", "#5a9e45"];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, r = i ? rr(1.6, 2.6) : 0;
    b.add(lumpy(rr(1.4, 1.9), 2, 0.15), greens[i % 4], M4(Math.cos(a) * r, rr(4.2, 5.4), Math.sin(a) * r, 0, 0, 0, 1, 0.75, 1), jitter(0.22, 0.25));
  }
  b.add(new THREE.TorusGeometry(1.9, 0.28, 6, 20), stone, M4(0, 0.3, 0, Math.PI / 2), jitter(0.1));
  { const _o = one(b); _o.userData.block = true; return _o; }
}
export function lamp() {
  const b = new Builder();
  b.add(cyl(0.06, 0.09, 2.6, 6), "#2a2a2a", M4(0, 1.3, 0));
  b.add(box(0.36, 0.42, 0.36), "#ffe7a0", M4(0, 2.75, 0));
  b.add(new THREE.ConeGeometry(0.32, 0.3, 4), "#2a2a2a", M4(0, 3.1, 0, 0, Math.PI / 4, 0));
  return one(b);
}
export function boat() {
  const b = new Builder();
  const sh = new THREE.Shape(); sh.moveTo(-2.4, 0.4); sh.quadraticCurveTo(0, -0.6, 2.4, 0.4); sh.lineTo(-2.4, 0.4);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false }); g.translate(0, 0, -0.45);
  b.add(g, "#2f7fbf", M4(0, 0.4, 0));
  b.add(box(4.6, 0.08, 0.96), "#f2c230", M4(0, 0.82, 0));
  for (const s of [-1, 1]) b.add(cyl(0.04, 0.04, 2.6, 5), "#e8e0c8", M4(0, 0.9, s * 1.2, Math.PI / 2));   // outriggers
  for (const s of [-1, 1]) b.add(cyl(0.07, 0.07, 3.2, 6), "#9b7a50", M4(0, 0.6, s * 2.4, 0, 0, Math.PI / 2));
  b.add(new THREE.ConeGeometry(0.12, 0.5, 5), "#e8443a", M4(2.5, 0.9, 0, 0, 0, -1.3));
  { const _o = one(b); _o.userData.pass = true; return _o; }
}
export function bambooClump(n = 7, h = 7) {
  const b = new Builder();
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, d = rr(0, 0.6), hh = h * rr(0.7, 1.15), lean = rr(-0.18, 0.18);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const segs = 6;
    for (let k = 0; k < segs; k++) {
      const y0 = k * hh / segs;
      b.add(cyl(0.07, 0.08, hh / segs - 0.03, 7), k % 2 ? "#8fae4a" : "#7f9e3e", M4(x + lean * y0 * 0.3, y0 + hh / segs / 2, z + lean * y0 * 0.2, lean * 0.2, 0, -lean * 0.3), jitter(0.12));
      b.add(cyl(0.085, 0.085, 0.05, 7), "#5a7030", M4(x + lean * (y0 + hh / segs) * 0.3, y0 + hh / segs, z + lean * (y0 + hh / segs) * 0.2));
    }
    for (let l = 0; l < 6; l++) {        // leaf sprays near the top
      const ly = hh * rr(0.55, 1), la = rnd() * 6.28;
      b.add(new THREE.ConeGeometry(0.12, 0.9, 3), "#6a9a3a", M4(x + lean * ly * 0.3 + Math.cos(la) * 0.4, ly, z + Math.sin(la) * 0.4, rr(1, 1.6), la, 0, 1, 1, 0.3), jitter(0.2));
    }
  }
  { const _o = one(b); _o.userData.block = true; return _o; }
}
export function lavaRock(s = 1) {
  const b = new Builder();
  const glow = new THREE.Color("#ff6a1a");
  b.add(lumpy(0.8 * s, 1, 0.3), "#3a3330", M4(0, 0.35 * s, 0, 0, rr(0, 6), 0, 1.2, 0.8, 1), (c, x, y, z, ny) => { if (rnd() < 0.08) c.copy(glow); else c.multiplyScalar(0.8 + rnd() * 0.4); });
  return one(b);
}
export function volcano() {           // big backdrop mountain with a smoking crater
  const b = new Builder();
  b.add(new THREE.ConeGeometry(38, 34, 14, 4, true), "#5a4e48", M4(0, 17, 0), (c, x, y) => c.lerp(new THREE.Color("#8a7a70"), Math.max(0, (y - 8) / 30)).multiplyScalar(0.85 + rnd() * 0.3));
  b.add(new THREE.CylinderGeometry(5.5, 6.5, 1.2, 14, 1, true), "#ff6a1a", M4(0, 33.4, 0));
  return one(b);
}
export function stalagmite(s = 1) {
  const b = new Builder();
  for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(rr(0.3, 0.5) * s, rr(1.4, 2.8) * s, 6), "#6a6258", M4(rr(-0.4, 0.4) * s, rr(0.6, 1.1) * s, rr(-0.4, 0.4) * s, rr(-0.1, 0.1), 0, rr(-0.1, 0.1)), jitter(0.2, 0.2));
  return one(b);
}
export function caveWall(len, h = 5) {   // rough rock wall segment along x
  const b = new Builder();
  for (let x = -len / 2; x < len / 2; x += 1.6) {
    b.add(lumpy(rr(1.2, 1.8), 1, 0.3), "#4e4840", M4(x, rr(0.6, 1.4), rr(-0.3, 0.3), 0, 0, 0, 1, h / 2.6, 1), jitter(0.25, 0.15));
  }
  return one(b);
}
export function torch() {
  const b = new Builder();
  b.add(cyl(0.05, 0.07, 1.6, 6), woodDark, M4(0, 0.8, 0));
  b.add(cyl(0.12, 0.08, 0.25, 8), "#3a3330", M4(0, 1.65, 0));
  const g = one(b);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 7), new THREE.MeshBasicMaterial({ color: "#ffb03a" }));
  flame.position.y = 1.95; flame.userData.noFlash = true; flame.userData.flame = true;
  g.add(flame);
  return g;
}
export function templePillar(h = 4.5) {
  const b = new Builder();
  b.add(box(1.2, 0.5, 1.2), "#7d776a", M4(0, 0.25, 0), jitter(0.15));
  for (let y = 0.5; y < h - 0.6; y += 0.55) b.add(box(0.85, 0.5, 0.85), (y * 10) % 2 > 1 ? "#8d877a" : "#857f72", M4(0, y + 0.25, 0, 0, rr(-0.05, 0.05), 0), (c, x, yy, z, ny) => { c.multiplyScalar(0.85 + rnd() * 0.3); if (ny > 0.6 && rnd() < 0.5) c.lerp(new THREE.Color("#5a7a40"), 0.6); });
  b.add(box(1.2, 0.4, 1.2), "#7d776a", M4(0, h - 0.4, 0));
  b.add(new THREE.ConeGeometry(0.45, 0.8, 8), "#7d776a", M4(0, h + 0.2, 0));
  return one(b);
}
export function stupa(s = 1) {
  const b = new Builder();
  b.add(box(2 * s, 0.5 * s, 2 * s), "#7d776a", M4(0, 0.25 * s, 0), jitter(0.15));
  b.add(new THREE.SphereGeometry(0.85 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#8d877a", M4(0, 0.5 * s, 0), jitter(0.12));
  b.add(box(0.4 * s, 0.3 * s, 0.4 * s), "#7d776a", M4(0, 1.45 * s, 0));
  b.add(new THREE.ConeGeometry(0.16 * s, 0.9 * s, 8), "#7d776a", M4(0, 2.0 * s, 0));
  { const _o = one(b); _o.userData.block = true; return _o; }
}
export function brokenStatue() {
  const b = new Builder();
  b.add(box(1.3, 0.6, 1.3), "#7d776a", M4(0, 0.3, 0), jitter(0.15));
  b.add(lumpy(0.5, 1, 0.12), "#8d877a", M4(0, 1.0, 0, 0, 0, 0, 1, 1.4, 0.8), jitter(0.15));
  b.add(lumpy(0.3, 1, 0.1), "#8d877a", M4(0.6, 0.15, 0.7), jitter(0.15));
  return one(b);
}
export function chest(open = false) {
  const b = new Builder();
  b.add(box(1.2, 0.7, 0.8), "#8a5a2a", M4(0, 0.35, 0), jitter(0.1));
  b.add(box(1.24, 0.12, 0.84), "#d9b25a", M4(0, 0.15, 0));
  b.add(box(1.24, 0.12, 0.84), "#d9b25a", M4(0, 0.6, 0));
  b.add(new THREE.CylinderGeometry(0.4, 0.4, 1.22, 10, 1, false, 0, Math.PI), "#8a5a2a", M4(0, 0.7, open ? -0.3 : 0, open ? -1.2 : 0, 0, Math.PI / 2));
  b.add(box(0.18, 0.22, 0.06), "#d9b25a", M4(0, 0.6, 0.43));
  return one(b);
}

// ---------- swamp, jungle, haunted house, graveyard and Bali temple pieces ----------
export function reeds() {
  const b = new Builder();
  const n = 6 + Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) {
    const h = rr(0.9, 1.8), x = rr(-0.4, 0.4), z = rr(-0.4, 0.4);
    b.add(cyl(0.015, 0.03, h, 4), rnd() < 0.5 ? "#6a8a3a" : "#7a9a44", M4(x, h / 2, z, rr(-0.15, 0.15), 0, rr(-0.15, 0.15)));
    if (rnd() < 0.5) b.add(cyl(0.05, 0.05, 0.28, 6), "#6a4a2a", M4(x, h + 0.1, z));
  }
  return one(b);
}
export function fern(s = 1) {
  const b = new Builder();
  const n = 7 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rr(-0.2, 0.2), l = rr(0.7, 1.1) * s;
    const g = new THREE.ConeGeometry(0.16 * s, l, 3, 1); g.rotateX(Math.PI / 2); g.scale(1, 0.25, 1);
    b.add(g, rnd() < 0.5 ? "#2f6a2a" : "#3a7a30", M4(Math.sin(a) * l * 0.45, 0.32 * s, Math.cos(a) * l * 0.45, -0.45, a, 0), jitter(0.12));
  }
  return one(b);
}
export function innerWall(len = 10, h = 3.2) {           // old plank wall inside the empty house
  const b = new Builder();
  for (let x = -len / 2; x < len / 2; x += 0.5) b.add(box(0.48, h - rr(0, 0.5), 0.25), rnd() < 0.5 ? "#5a4632" : "#4a3a2a", M4(x + 0.25, h / 2 - 0.2, 0, 0, 0, rr(-0.03, 0.03)), jitter(0.15));
  b.add(box(len, 0.15, 0.32), "#3a2c20", M4(0, h - 0.3, 0));
  return one(b);
}
export function furniture(kind = 0) {
  const b = new Builder();
  const w = "#5a4430", d = "#3e2e20";
  if (kind === 0) {                       // dusty table with a broken chair
    b.add(box(1.6, 0.1, 0.9), w, M4(0, 0.8, 0), jitter(0.12));
    for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) b.add(box(0.1, 0.8, 0.1), d, M4(x, 0.4, z));
    b.add(box(0.5, 0.06, 0.5), w, M4(1.2, 0.2, 0.6, 0.6, 0.4, 0));
  } else if (kind === 1) {                // tall wardrobe
    b.add(box(1.2, 2.2, 0.6), w, M4(0, 1.1, 0), jitter(0.1));
    b.add(box(0.04, 2.0, 0.62), d, M4(0, 1.1, 0.01));
    b.add(box(0.08, 0.08, 0.05), "#b89a4a", M4(0.1, 1.2, 0.32));
  } else if (kind === 2) {                // old bed with a white sheet
    b.add(box(1.1, 0.4, 2.0), w, M4(0, 0.3, 0));
    b.add(box(1.0, 0.15, 1.9), "#d8d2c4", M4(0, 0.55, 0), jitter(0.08));
    b.add(box(1.1, 0.9, 0.1), d, M4(0, 0.65, -1.0));
  } else {                                // stacked crates and a cracked mirror
    b.add(box(0.8, 0.8, 0.8), "#6a5236", M4(0, 0.4, 0), jitter(0.12));
    b.add(box(0.6, 0.6, 0.6), "#7a5e3e", M4(0.1, 1.1, 0.05, 0, 0.4, 0), jitter(0.12));
    b.add(box(0.6, 1.2, 0.06), "#9ab0b8", M4(0.9, 0.9, 0, 0, 0, 0.15));
  }
  { const _o = one(b); _o.userData.pass = true; return _o; }
}
export function nisan(kind = 0) {         // grave: mound + headstone
  const b = new Builder();
  b.add(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#4a3e30", M4(0, 0, 0.2, 0, 0, 0, 0.9, 0.35, 1.5), jitter(0.15));
  if (kind === 0) b.add(box(0.42, 0.7, 0.12), "#b8b2a4", M4(0, 0.35, -0.75, rr(-0.1, 0.1), 0, rr(-0.12, 0.12)), jitter(0.12));
  else if (kind === 1) { b.add(cyl(0.12, 0.14, 0.7, 8), "#c8c0b0", M4(0, 0.35, -0.75)); b.add(new THREE.SphereGeometry(0.13, 8, 6), "#c8c0b0", M4(0, 0.76, -0.75)); }
  else { b.add(box(0.12, 0.9, 0.08), "#6a5236", M4(0, 0.45, -0.75, 0, 0, rr(-0.2, 0.2))); b.add(box(0.5, 0.1, 0.08), "#6a5236", M4(0, 0.65, -0.75)); }
  return one(b);
}
export function meru(tiers = 3) {           // Balinese pagoda shrine with stacked thatch roofs
  const b = new Builder();
  b.add(box(1.8, 0.8, 1.8), "#8a6a52", M4(0, 0.4, 0), jitter(0.12));
  b.add(box(1.0, 1.4, 1.0), "#a2826a", M4(0, 1.5, 0));
  for (let i = 0; i < tiers; i++) {
    const s = 2.2 - i * (1.4 / tiers), y = 2.3 + i * 0.7;
    b.add(new THREE.ConeGeometry(s * 0.8, 0.5, 4), "#2e2620", M4(0, y, 0, 0, Math.PI / 4, 0), jitter(0.1));
    b.add(cyl(0.25, 0.25, 0.3, 6), "#7a5634", M4(0, y + 0.35, 0));
  }
  b.add(new THREE.ConeGeometry(0.2, 0.6, 6), "#d9b25a", M4(0, 2.3 + tiers * 0.7 + 0.1, 0));
  { const _o = one(b); _o.userData.block = true; return _o; }
}

// ================================================================ city buildings (one region each)
// ---------- keraton: royal pavilion on a high plinth, two-tier roof, gold trim (Kotaraja) ----------
export function keraton(w = 12, d = 9) {
  const b = new Builder();
  b.add(box(w + 2, 0.5, d + 2), "#c9c0ae", M4(0, 0.25, 0), jitter(0.06));
  b.add(box(w + 1, 0.5, d + 1), "#e8e0cc", M4(0, 0.75, 0), jitter(0.05));
  b.add(box(3, 0.25, 1.4), "#c9c0ae", M4(0, 0.12, d / 2 + 1.6)); b.add(box(3, 0.25, 1.0), "#d8d0bc", M4(0, 0.37, d / 2 + 1.2));
  b.add(box(w - 2, 2.8, d - 3), "#f4efe2", M4(0, 2.4, -0.8), jitter(0.03));
  for (let i = 0; i < 6; i++) for (const z of [-d / 2 + 0.5, d / 2 - 0.5]) {
    const x = -w / 2 + 0.6 + i * (w - 1.2) / 5;
    b.add(cyl(0.18, 0.2, 3.4, 10), "#2e5a3a", M4(x, 2.7, z));
    b.add(box(0.46, 0.3, 0.46), "#d9b25a", M4(x, 1.15, z)); b.add(box(0.44, 0.25, 0.44), "#d9b25a", M4(x, 4.3, z));
  }
  for (let i = 0; i < 3; i++) b.add(box(1.1, 2.0, 0.1), "#5a3a22", M4(-2.6 + i * 2.6, 2.0, d / 2 - 2.24));
  b.add(box(w - 1.6, 0.18, 0.12), "#d9b25a", M4(0, 3.8, d / 2 - 2.25));
  hipRoof(b, w, d, 1.4, 4.4, "#5a3a2e", 1.0);
  b.add(box(w + 0.8, 0.14, 0.14), "#d9b25a", M4(0, 4.45, d / 2 + 0.9));
  b.add(new THREE.ConeGeometry(1, 1, 4), "#4a2e24", M4(0, 6.9, 0, 0, Math.PI / 4, 0, w * 0.42, 2.6, d * 0.4), jitter(0.06));
  b.add(box(w * 0.5, 0.14, 0.14), "#d9b25a", M4(0, 8.2, 0));
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.22, 8, 6), "#d9b25a", M4(s * w * 0.25, 8.3, 0));
  return one(b);
}
// a low red-brick wall segment along x (keraton compound, temple courts)
export function brickWall(len = 8, h = 1.6, color = "#a8553a") {
  const b = new Builder();
  b.add(box(len, h, 0.6), color, M4(0, h / 2, 0), jitter(0.06));
  b.add(box(len + 0.1, 0.2, 0.8), "#c9b892", M4(0, h + 0.1, 0));
  for (let x = -len / 2; x <= len / 2 + 0.01; x += 2) b.add(box(0.8, h + 0.5, 0.8), "#8a3f2a", M4(x, (h + 0.5) / 2, 0), jitter(0.08));
  return one(b);
}
// ---------- rumah panggung: harbour house on tall stilts, blue-green planks (Bandar Segara) ----------
export function rumahPanggung(w = 6, d = 4.4, wall = "#7aa6a2", roof = "#8a3f26") {
  const b = new Builder();
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.29; x += (w - 0.6) / 3) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) b.add(cyl(0.12, 0.14, 2.2), woodDark, M4(x, 1.1, z));
  b.add(box(w + 1.2, 0.2, d + 1.2), wood, M4(0, 2.2, 0.3));
  b.add(box(w, 2.3, d), wall, M4(0, 3.45, 0), jitter(0.06));
  for (let y = 2.5; y < 4.6; y += 0.3) b.add(box(w + 0.03, 0.04, d + 0.03), "#5a7a76", M4(0, y, 0));
  door(b, d, "#3a2a1e"); windows(b, w, d, 3.7, "#2a3a4a", "#f0e6d2", 2);
  for (let i = 0; i < 6; i++) b.add(box(0.4, 0.12, 0.12), wood, M4(0, 0.3 + i * 0.36, d / 2 + 1.0 + i * 0.05), jitter(0.1));    // ladder
  for (const x of [-0.25, 0.25]) b.add(cyl(0.04, 0.04, 2.2, 5), wood, M4(x, 1.1, d / 2 + 1.1, -0.15));
  gableRoof(b, w, d, 1.6, 4.6, roof, 0.6);
  return one(b);
}
// ---------- dermaga: wooden pier running into the sea ----------
export function pier(len = 12) {
  const b = new Builder();
  b.add(box(2.6, 0.18, len), "#9a7a52", M4(0, 0.6, 0), jitter(0.1));
  for (let z = -len / 2 + 0.6; z <= len / 2; z += 2) for (const x of [-1.2, 1.2]) b.add(cyl(0.13, 0.15, 1.6), woodDark, M4(x, 0.2, z));
  for (let z = -len / 2; z <= len / 2; z += 0.5) b.add(box(2.62, 0.02, 0.06), "#6a4e30", M4(0, 0.7, z));
  for (const x of [-1.2, 1.2]) b.add(cyl(0.1, 0.1, 1.0, 6), "#5a3c22", M4(x, 1.1, len / 2 - 0.3));
  { const _o = one(b); _o.userData.pass = true; return _o; }
}
// ---------- fish drying rack ----------
export function fishRack() {
  const b = new Builder();
  for (const x of [-1.4, 1.4]) b.add(cyl(0.06, 0.07, 1.6, 6), wood, M4(x, 0.8, 0));
  b.add(cyl(0.04, 0.04, 3, 5), wood, M4(0, 1.5, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(0.1, 0.5, 5), i % 2 ? "#c9b48a" : "#a8946a", M4(-1.2 + i * 0.34, 1.2, 0, Math.PI));
  return one(b);
}
// ---------- rumah betang: long Dayak longhouse on stilts (Kampung Betang) ----------
export function betang(w = 20, d = 5) {
  const b = new Builder();
  for (let x = -w / 2 + 0.4; x <= w / 2 - 0.39; x += 2) for (const z of [-d / 2 + 0.3, d / 2 - 0.3, d / 2 + 1.5]) b.add(cyl(0.13, 0.16, 2.0), woodDark, M4(x, 1.0, z));
  b.add(box(w + 0.6, 0.22, d + 2.2), "#8a6a44", M4(0, 2.05, 0.9));                       // long veranda (ruai)
  b.add(box(w, 2.2, d), "#a07a4e", M4(0, 3.25, 0), jitter(0.06));
  for (let i = 0; i < Math.floor(w / 3); i++) door(b, d, "#4a2e1a", -w / 2 + 1.5 + i * 3);
  for (let y = 2.3; y < 4.3; y += 0.35) b.add(box(w + 0.03, 0.05, d + 0.03), "#7a5a36", M4(0, y, 0));
  // painted Dayak bands: black, white, red, yellow
  b.add(box(w + 0.05, 0.25, d + 0.05), "#1c1c1e", M4(0, 4.2, 0));
  for (let i = 0; i < Math.floor(w / 1.2); i++) b.add(box(0.5, 0.18, 0.04), ["#f4efe2", "#b8322a", "#f2c230"][i % 3], M4(-w / 2 + 0.6 + i * 1.2, 4.2, d / 2 + 0.05, 0, 0, Math.PI / 4));
  for (const x of [-w / 2 - 0.2, w / 2 + 0.2]) b.add(cyl(0.05, 0.05, 1.0, 5), "#5a3c22", M4(x, 2.6, d / 2 + 1.9));
  gableRoof(b, w, d + 2, 2.0, 4.3, "#6a5236", 0.7);
  for (const s of [-1, 1]) {                                                              // carved hornbill tips on the gables
    b.add(new THREE.ConeGeometry(0.15, 1.4, 5), "#f2c230", M4(s * (w / 2 + 0.6), 6.8, 0.9, 0, 0, s * -0.6));
    b.add(new THREE.SphereGeometry(0.18, 8, 6), "#b8322a", M4(s * (w / 2 + 0.9), 7.2, 0.9));
  }
  return one(b);
}
// ---------- totem: carved Dayak post (sapundu) ----------
export function totem(h = 4) {
  const b = new Builder();
  b.add(cyl(0.3, 0.36, h, 8), "#6a4a2e", M4(0, h / 2, 0), jitter(0.1));
  for (let i = 0; i < 3; i++) {
    const y = 0.9 + i * (h - 1.2) / 2.5;
    b.add(new THREE.SphereGeometry(0.4, 8, 6), "#7a5634", M4(0, y, 0.12, 0, 0, 0, 1, 0.8, 0.9));
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.08, 6, 4), "#f4efe2", M4(s * 0.15, y + 0.08, 0.45));
    b.add(box(0.4, 0.06, 0.06), "#b8322a", M4(0, y - 0.18, 0.46));
  }
  b.add(new THREE.ConeGeometry(0.5, 0.7, 6), "#f2c230", M4(0, h + 0.3, 0));
  { const _o = one(b); _o.userData.block = true; return _o; }
}
// ---------- bale: Balinese open pavilion with high thatch roof (Puri Dewata) ----------
export function bale(s = 4.5) {
  const b = new Builder();
  b.add(box(s + 0.8, 0.9, s + 0.8), "#a2826a", M4(0, 0.45, 0), jitter(0.08));
  b.add(box(s + 1.0, 0.15, s + 1.0), "#c9b48e", M4(0, 0.92, 0));
  for (const x of [-s / 2, 0, s / 2]) for (const z of [-s / 2, s / 2]) b.add(box(0.24, 2.4, 0.24), "#7a5634", M4(x, 2.1, z));
  b.add(box(s - 0.4, 0.2, s - 1.2), "#8a6a44", M4(0, 1.4, 0));
  b.add(new THREE.ConeGeometry(1, 1, 4), "#2e2620", M4(0, 4.1, 0, 0, Math.PI / 4, 0, s * 0.95, 2.2, s * 0.95), jitter(0.1));
  b.add(new THREE.ConeGeometry(0.2, 0.5, 6), "#d9b25a", M4(0, 5.4, 0));
  return one(b);
}
// ---------- penjor: tall bamboo pole arching over with woven offerings ----------
export function penjor(h = 6) {
  const b = new Builder();
  for (let i = 0; i < 10; i++) {
    const t = i / 9, y = t * h, x = Math.pow(t, 2.4) * 1.8;
    b.add(cyl(0.07 - t * 0.04, 0.08 - t * 0.04, h / 9 + 0.1, 5), "#c9a868", M4(x, y + h / 18, 0, 0, 0, -Math.pow(t, 1.4) * 1.1));
  }
  b.add(new THREE.ConeGeometry(0.25, 0.6, 6), "#f2e2a0", M4(1.9, h - 0.6, 0, Math.PI));
  for (let i = 0; i < 5; i++) b.add(box(0.06, 0.4, 0.2), i % 2 ? "#f2c230" : "#e8e0c0", M4(0.1 + i * 0.12, 2 + i * 0.6, 0.1));
  return one(b);
}
// ---------- uma mbatangu: Sumba house with a towering thatched peak (Kampung Savana) ----------
export function umaSumba(s = 5) {
  const b = new Builder();
  for (const x of [-s / 2 + 0.3, 0, s / 2 - 0.3]) for (const z of [-s / 2 + 0.3, s / 2 - 0.3]) b.add(cyl(0.12, 0.14, 1.6), woodDark, M4(x, 0.8, z));
  b.add(box(s + 1, 0.2, s + 1), "#8a6a44", M4(0, 1.6, 0));
  b.add(box(s, 1.6, s), "#a8824e", M4(0, 2.5, 0), jitter(0.1));
  door(b, s, "#4a2e1a");
  b.add(new THREE.ConeGeometry(1, 1, 4), "#c9a868", M4(0, 3.8, 0, 0, Math.PI / 4, 0, s * 1.25, 1.4, s * 1.25), jitter(0.12));
  b.add(new THREE.ConeGeometry(1, 1, 4), "#b8985a", M4(0, 6.3, 0, 0, Math.PI / 4, 0, s * 0.35, 4.0, s * 0.35), jitter(0.1));
  for (const s2 of [-1, 1]) b.add(cyl(0.04, 0.04, 1.0, 4), "#5a3c22", M4(s2 * 0.3, 8.6, 0, 0, 0, s2 * 0.4));
  return one(b);
}
// ---------- megalith tomb (Sumba stone grave) ----------
export function megalith() {
  const b = new Builder();
  for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) b.add(box(0.5, 1.0, 0.5), "#8d877a", M4(x, 0.5, z), jitter(0.1));
  b.add(box(3.0, 0.4, 2.0), "#a29c8e", M4(0, 1.2, 0), jitter(0.12));
  b.add(box(0.6, 1.1, 0.25), "#9a9486", M4(0, 1.95, -0.8), jitter(0.12));
  { const _o = one(b); _o.userData.block = true; return _o; }
}
// ---------- gerbang ghoib: the spirit gate, a dark stone gapura around a glowing veil ----------
export function ghoibGate() {
  const b = new Builder();
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const sz = 1.4 - i * 0.18;
    b.add(box(sz, 0.8, sz), i % 2 ? "#3a3440" : "#2a2430", M4(s * 2.4, 0.4 + i * 0.8, 0), jitter(0.08));
  }
  b.add(box(5.6, 0.5, 1.0), "#2a2430", M4(0, 4.2, 0));
  b.add(new THREE.ConeGeometry(0.6, 1.2, 4), "#3a3440", M4(0, 5.0, 0, 0, Math.PI / 4, 0));
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.2, 8, 6), "#c88aff", M4(s * 2.4, 4.3, 0));
  b.add(box(5.4, 0.15, 2.0), "#4a4250", M4(0, 0.07, 0));
  const g = one(b);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.6), new THREE.MeshBasicMaterial({ color: "#a86aff", transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  veil.position.set(0, 2.0, 0); veil.userData.noFlash = true; veil.userData.ghoib = true; g.add(veil);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: "#e0c4ff" }));
  ring.position.set(0, 2.0, 0); ring.userData.noFlash = true; ring.userData.ghoib = true; g.add(ring);
  const l = new THREE.PointLight("#b87aff", 4, 10, 1.6); l.position.set(0, 2.2, 0.6); g.add(l);
  return g;
}
// ---------- jembatan: a small arched footbridge, length along z ----------
export function bridge(len = 7, w = 3.4, wood2 = "#8a6440", rail = "#5a3c22") {
  const b = new Builder();
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, z = -len / 2 + t * len, y = 0.12 + Math.sin(t * Math.PI) * 0.45;
    b.add(box(w, 0.16, len / n + 0.06), wood2, M4(0, y, z, -Math.cos(t * Math.PI) * 0.22, 0, 0), jitter(0.08));
    for (const s of [-1, 1]) b.add(cyl(0.06, 0.07, 0.8, 6), rail, M4(s * (w / 2 - 0.1), y + 0.45, z));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const t0 = i / 2, t1 = (i + 1) / 2, z0 = -len / 2 + t0 * len, z1 = -len / 2 + t1 * len;
    const y0 = 0.9 + Math.sin(t0 * Math.PI) * 0.45, y1 = 0.9 + Math.sin(t1 * Math.PI) * 0.45;
    const l = Math.hypot(z1 - z0, y1 - y0);
    b.add(box(0.1, 0.1, l), rail, M4(s * (w / 2 - 0.1), (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(y1 - y0, z1 - z0), 0, 0));
  }
  return one(b);
}

// ---------- shop interiors: furniture for the refiner, the consumable sellers, the stylist and the tailor ----------
export function shopProp(kind, tint = "#b8322a") {
  const b = new Builder();
  if (kind === "counter") {                        // long wooden shop counter
    b.add(box(3.4, 1.0, 0.8), woodDark, M4(0, 0.5, 0), jitter(0.06));
    b.add(box(3.6, 0.1, 1.0), wood, M4(0, 1.05, 0), jitter(0.05));
    b.add(box(3.2, 0.12, 0.05), "#c9a24a", M4(0, 0.75, 0.42));
  } else if (kind === "forge") {                    // stone forge with glowing coals, a hood and a chimney
    b.add(box(2.0, 1.1, 1.4), stone, M4(0, 0.55, 0), jitter(0.12));
    b.add(box(1.5, 0.12, 0.9), "#ff6a1a", M4(0, 1.12, 0.05));
    b.add(box(1.2, 0.1, 0.6), "#ffd06a", M4(0, 1.16, 0.05));
    b.add(new THREE.ConeGeometry(1.2, 1.0, 4), "#5a5650", M4(0, 2.1, 0, 0, Math.PI / 4, 0, 1.1, 1, 0.8), jitter(0.06));
    b.add(box(0.5, 2.2, 0.5), "#6a645c", M4(0, 3.4, -0.1), jitter(0.08));
  } else if (kind === "anvil") {                    // anvil on a tree stump, hammer resting on it
    b.add(cyl(0.38, 0.45, 0.7, 10), "#6a4a2e", M4(0, 0.35, 0), jitter(0.1));
    b.add(box(0.8, 0.22, 0.34), "#3a3c40", M4(0, 0.84, 0));
    b.add(box(0.4, 0.2, 0.26), "#3a3c40", M4(0, 0.66, 0));
    b.add(new THREE.ConeGeometry(0.17, 0.4, 8), "#3a3c40", M4(0.55, 0.84, 0, 0, 0, -Math.PI / 2));
    b.add(box(0.5, 0.06, 0.06), woodDark, M4(-0.1, 1.0, 0.1, 0, 0.6, 0));
    b.add(box(0.14, 0.12, 0.12), "#5a5c60", M4(-0.32, 1.0, -0.05, 0, 0.6, 0));
  } else if (kind === "rack") {                     // wall rack for weapons
    b.add(box(2.4, 0.12, 0.2), woodDark, M4(0, 1.9, 0)); b.add(box(2.4, 0.12, 0.2), woodDark, M4(0, 0.9, 0));
    for (const x of [-1.1, 1.1]) b.add(box(0.12, 2.2, 0.2), wood, M4(x, 1.1, 0));
  } else if (kind === "jarShelf") {                 // shelves of jamu bottles and clay jars
    for (const y of [0.05, 0.75, 1.45, 2.15]) b.add(box(2.4, 0.08, 0.6), wood, M4(0, y, 0));
    for (const x of [-1.15, 1.15]) b.add(box(0.1, 2.2, 0.6), woodDark, M4(x, 1.1, 0));
    const cols = ["#c0392b", "#e0a030", "#f2e6c0", "#3a7a3a", "#2a5a9a", "#8a5a2a"];
    for (let t = 0; t < 3; t++) for (let i = 0; i < 6; i++) {
      const x = -0.95 + i * 0.38, y = 0.09 + t * 0.7, c = cols[(i + t * 2) % cols.length];
      if ((i + t) % 3 === 0) { b.add(new THREE.SphereGeometry(0.15, 10, 8), "#9a5a32", M4(x, y + 0.15, 0, 0, 0, 0, 1, 1.15, 1)); b.add(cyl(0.06, 0.08, 0.08, 8), "#7a4426", M4(x, y + 0.33, 0)); }
      else { b.add(cyl(0.08, 0.09, 0.3, 8), c, M4(x, y + 0.15, 0)); b.add(cyl(0.035, 0.035, 0.1, 6), c, M4(x, y + 0.34, 0)); b.add(cyl(0.04, 0.04, 0.04, 6), "#6a4a2a", M4(x, y + 0.41, 0)); }
    }
  } else if (kind === "sacks") {                    // rice sacks and a woven basket of herbs
    for (const [x, z, s] of [[-0.4, 0, 1], [0.35, 0.1, 0.9], [0, -0.5, 0.85]]) b.add(new THREE.SphereGeometry(0.42 * s, 10, 8), "#d8c89a", M4(x, 0.38 * s, z, 0, 0, 0, 1, 1.2, 0.9), jitter(0.1));
    b.add(cyl(0.45, 0.35, 0.4, 12), "#a8824e", M4(0.9, 0.2, 0.2), jitter(0.08));
    b.add(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#5a8a3a", M4(0.9, 0.38, 0.2, 0, 0, 0, 1, 0.5, 1), jitter(0.15));
  } else if (kind === "cakes") {                    // a table of layered cakes (kue lapis) and drinks
    b.add(box(2.0, 0.1, 1.0), wood, M4(0, 0.85, 0)); for (const [x, z] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) b.add(box(0.1, 0.85, 0.1), woodDark, M4(x, 0.42, z));
    const L = ["#e84a6a", "#f2e6c0", "#3a9a5a", "#f2c230"];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) b.add(cyl(0.22, 0.22, 0.06, 14), L[(i + k) % 4], M4(-0.7 + i * 0.46, 0.93 + k * 0.06, 0.05));
    for (let i = 0; i < 3; i++) b.add(cyl(0.07, 0.06, 0.22, 8), ["#6ad0e0", "#f0e0a0", "#9a5a3a"][i], M4(-0.5 + i * 0.5, 1.01, -0.32));
  } else if (kind === "mirror") {                   // a stylist's station: framed mirror, a small table, a chair
    b.add(box(1.1, 1.6, 0.08), "#c9a24a", M4(0, 1.6, 0)); b.add(box(0.95, 1.42, 0.1), "#bcd8e8", M4(0, 1.6, 0.01));
    b.add(box(1.2, 0.08, 0.5), wood, M4(0, 0.85, 0.25)); b.add(box(1.1, 0.8, 0.08), woodDark, M4(0, 0.42, 0.05));
    for (let i = 0; i < 3; i++) b.add(cyl(0.05, 0.06, 0.18, 8), ["#d6679a", "#7a46b4", "#f2e6c0"][i], M4(-0.35 + i * 0.35, 0.98, 0.3));
    b.add(cyl(0.3, 0.3, 0.12, 14), tint, M4(0, 0.55, 1.1)); b.add(cyl(0.05, 0.05, 0.5, 8), "#8a8c90", M4(0, 0.28, 1.1));
    b.add(box(0.6, 0.6, 0.1), tint, M4(0, 0.9, 1.38));
  } else if (kind === "fabric") {                   // shelves of rolled fabric in many colours
    for (const y of [0.05, 0.8, 1.55, 2.3]) b.add(box(2.4, 0.08, 0.6), wood, M4(0, y, 0));
    for (const x of [-1.15, 1.15]) b.add(box(0.1, 2.35, 0.6), woodDark, M4(x, 1.15, 0));
    const cols = ["#b8322a", "#2f62b8", "#3c9a3c", "#e0b04a", "#7a46b4", "#f2e6c0", "#c4407e", "#24a0a0", "#5a3a22"];
    for (let t = 0; t < 3; t++) for (let i = 0; i < 5; i++) b.add(cyl(0.17, 0.17, 0.55, 12), cols[(i * 2 + t) % cols.length], M4(-0.88 + i * 0.44, 0.27 + t * 0.75, 0, Math.PI / 2, 0, 0), jitter(0.05));
  } else if (kind === "mannequin") {                // a dressmaker's form wearing a half-made garment
    b.add(cyl(0.3, 0.35, 0.06, 12), woodDark, M4(0, 0.03, 0)); b.add(cyl(0.04, 0.04, 1.0, 8), woodDark, M4(0, 0.55, 0));
    b.add(new THREE.SphereGeometry(0.3, 14, 10), tint, M4(0, 1.35, 0, 0, 0, 0, 1, 1.4, 0.75));
    b.add(new THREE.ConeGeometry(0.42, 0.7, 14, 1, true), tint, M4(0, 0.85, 0));
    b.add(cyl(0.07, 0.09, 0.12, 8), "#e8dcc0", M4(0, 1.82, 0));
  }
  return one(b);
}
