// Garments worn as capes. Every garment has its own look: shape (length, width, hem), material and a painted
// pattern, so a Batik Shawl, a Warrior's Cloak and a fur mantle read differently at a glance.
import * as THREE from "./lib/three.min.js";
import { band, limb } from "./paint.js";
import { batikTex } from "./ro_outfits.js";

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- painted cloth (made once each)
const TEX = new Map();
function canvasTex(key, draw, rx = 1, ry = 1) {
  if (!TEX.has(key)) {
    const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
    draw(c.getContext("2d"), S);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    TEX.set(key, t);
  }
  const t = TEX.get(key).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t;
}
const noise = (x, S, a) => { for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${a * Math.random()})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); } };
const folds = (x, S, n = 9, a = 0.18) => {           // soft vertical folds
  for (let i = 0; i < n; i++) { const p = (i + 0.5) / n * S + (hash(i) - 0.5) * 10, w = S / n * 0.5, g = x.createLinearGradient(p - w, 0, p + w, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(p - w, 0, w * 2, S); }
};
const T = {
  sarong: (C = {}) => canvasTex("sarong" + (C.main || ""), (x, S) => {             // faded checks, worn and patched
    x.fillStyle = C.main || "#6e5c3c"; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "rgba(40,30,20,.35)" : "rgba(200,180,130,.22)"; x.fillRect(i * 32, 0, 14, S); x.fillRect(0, i * 32, S, 14); }
    x.fillStyle = C.accent ? C.accent + "70" : "rgba(120,40,30,.28)"; for (let i = 0; i < 8; i++) { x.fillRect(i * 32 + 20, 0, 4, S); x.fillRect(0, i * 32 + 20, S, 4); }
    noise(x, S, 0.18); folds(x, S, 7, 0.16);
  }, 2, 2),
  cotton: (C = {}) => canvasTex("cotton" + (C.main || ""), (x, S) => {             // plain cotton, two woven stripes and a fringe band at the hem
    x.fillStyle = C.light || "#e9dfc8"; x.fillRect(0, 0, S, S); noise(x, S, 0.07); folds(x, S, 8, 0.14);
    x.fillStyle = C.main || "#b5583a"; x.fillRect(0, S - 30, S, 7); x.fillRect(0, S - 18, S, 3);
    x.fillStyle = C.accent || "#7a8a5a"; x.fillRect(0, S - 12, S, 4);
  }, 1, 1),
  batik: (C = {}) => { const t = batikTex("parang", C.main || "#5a3820", C.light || "#c8954e", C.trim || "#e8c88a").clone(); t.needsUpdate = true; t.repeat.set(1.4, 1.6); return t; },
  pendekar: (C = {}) => canvasTex("pendekar" + (C.main || ""), (x, S) => {         // dark wool with a faint diamond weave
    x.fillStyle = C.main ? C.dark : "#2c2a2e"; x.fillRect(0, 0, S, S);
    x.strokeStyle = "rgba(255,255,255,.05)"; x.lineWidth = 2;
    for (let i = -S; i < S * 2; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + S, S); x.stroke(); x.beginPath(); x.moveTo(i, S); x.lineTo(i + S, 0); x.stroke(); }
    noise(x, S, 0.08); folds(x, S, 7, 0.28);
  }, 2, 2),
  gajah: (C = {}) => canvasTex("gajah" + (C.main || ""), (x, S) => {               // slate mantle, a gold band of tumpal triangles above the hem
    x.fillStyle = C.main || "#4e5258"; x.fillRect(0, 0, S, S); noise(x, S, 0.1); folds(x, S, 7, 0.22);
    const y0 = S - 62; x.fillStyle = "#2e3034"; x.fillRect(0, y0, S, 46);
    x.fillStyle = C.trim || "#c9a24a"; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, y0 + 44); x.lineTo(i * 32 + 16, y0 + 6); x.lineTo(i * 32 + 32, y0 + 44); x.closePath(); x.fill(); }
    x.fillStyle = "#2e3034"; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32 + 8, y0 + 44); x.lineTo(i * 32 + 16, y0 + 24); x.lineTo(i * 32 + 24, y0 + 44); x.closePath(); x.fill(); }
    x.fillStyle = C.trim || "#c9a24a"; x.fillRect(0, y0 - 4, S, 4); x.fillRect(0, y0 + 46, S, 4);
  }, 2, 1),
  strands: (base, dark, key) => canvasTex("strands" + key, (x, S) => {   // hair / fur: long streaks
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 140; i++) { const px = Math.random() * S, w = 1 + Math.random() * 3; x.strokeStyle = Math.random() < 0.55 ? dark : "rgba(255,255,255,.35)"; x.globalAlpha = 0.25 + Math.random() * 0.4; x.lineWidth = w;
      x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 6, S * 0.3, px - 6, S * 0.6, px + (Math.random() - 0.5) * 12, S); x.stroke(); }
    x.globalAlpha = 1;
  }, 3, 1),
  silk: (C = {}) => canvasTex("silk" + (C.main || ""), (x, S) => {                 // pale silk, lighter towards the hem, small gold flowers
    const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, C.main ? C.light2 : "#f0b8cc"); g.addColorStop(1, C.main ? C.light : "#fbe6ee"); x.fillStyle = g; x.fillRect(0, 0, S, S);
    folds(x, S, 10, 0.1);
    x.fillStyle = "rgba(220,170,80,.7)"; for (let i = 0; i < 18; i++) { const px = hash(i) * S, py = hash(i + 40) * S * 0.8 + S * 0.15; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + Math.cos(k * 1.26) * 4, py + Math.sin(k * 1.26) * 4, 2.2, 0, TAU); x.fill(); } }
  }, 1.5, 1),
};

// ---------------------------------------------------------------- the garments
// len: length, w: half-width round the back (radians), flare: spread at the hem, hem(u): extra length along the hem
// (u 0..1 across), fold: depth of the folds, collar: [colour, thickness] fur or cloth ring at the neck, trim: hem trim
// colour, clasp: clasp colour, strands: extra hanging locks (fur/hair), tails: ribbon tails, op: opacity
export const GARMENTS = {
  sarung_lusuh:     { tex: "sarong", len: 0.72, w: 0.95, flare: 0.1, fold: 0.012, hem: u => -0.06 * Math.abs(Math.sin(u * 23)) * hash(Math.floor(u * 23)), kind: "cloth" },
  selendang_katun:  { tex: "cotton", len: 0.86, w: 0.85, flare: 0.08, fold: 0.01, hem: u => 0.02 * Math.sin(u * 40), kind: "cloth", clasp: "#9a7a52" },
  selendang_batik:  { tex: "batik", len: 0.92, w: 1.0, flare: 0.12, fold: 0.012, trim: "#c8954e", kind: "cloth", clasp: "#c9a24a" },
  jubah_pendekar:   { tex: "pendekar", len: 1.08, w: 1.12, flare: 0.16, fold: 0.016, trim: "#8a2a24", kind: "cloth", clasp: "#c8ccd2", collar: ["#2c2a2e", 0.032] },
  selendang_gajah:  { tex: "gajah", len: 1.0, w: 1.15, flare: 0.14, fold: 0.014, trim: "#c9a24a", kind: "cloth", clasp: "#c9a24a", collar: ["#c9a24a", 0.02], thick: true },
  rambut_rangda:    { tex: "rangda", len: 1.05, w: 1.1, flare: 0.2, fold: 0.02, hem: u => -0.18 * Math.pow(Math.abs(Math.sin(u * 31)), 3) - 0.08 * hash(Math.floor(u * 31)), kind: "hair", strands: ["#f2efe6", 14], collar: ["#f2efe6", 0.05] },
  bulu_raja_mawas:  { tex: "mawas", len: 0.95, w: 1.12, flare: 0.18, fold: 0.018, hem: u => -0.1 * Math.pow(Math.abs(Math.sin(u * 27)), 2) * (0.5 + hash(Math.floor(u * 27))), kind: "hair", strands: ["#9a4e22", 9], collar: ["#7a3a18", 0.06] },
  selendang_bidadari: { tex: "silk", len: 1.15, w: 0.92, flare: 0.22, fold: 0.01, hem: u => 0.05 * Math.sin(u * TAU * 2), kind: "cloth", trim: "#e0b04a", op: 0.88, tails: "#f6cddc" },
};
// C: the player's dye colours (main, dark, accent, light, trim) or {} for the garment's own colours
const texOf = (G, C) => G.tex === "rangda" ? T.strands(C.light || "#ece8de", "rgba(120,110,100,.5)", "r" + (C.light || "")) : G.tex === "mawas" ? T.strands(C.main || "#9a4e22", "rgba(60,25,10,.6)", "m" + (C.main || "")) : T[G.tex](C);

// build the garment on the character's spine; h: { part, toon } from the body builder; top: torso top height
export function garmentCape(id, J, h, top, dye = null) {
  const G0 = GARMENTS[id]; if (!G0) return false;
  // with a tailor dye the garment takes the player's colours: cloth in the main colour, trims and clasps in the accent
  const C = dye ? { ...dye, light2: "#" + new THREE.Color(dye.light).lerp(new THREE.Color(dye.main), 0.35).getHexString() } : {};
  const G = dye ? { ...G0, trim: G0.trim && dye.accent, clasp: G0.clasp && dye.trim, tails: G0.tails && dye.light, collar: G0.collar && [G0.kind === "hair" ? dye.dark : dye.trim, G0.collar[1]], strands: G0.strands && [G0.tex === "rangda" ? dye.light : dye.main, G0.strands[1]] } : G0;
  const { part, toon } = h;
  const base = toon("#ffffff", { kind: G.kind === "hair" ? "hair" : "cloth", side: THREE.DoubleSide });
  const mat = base.clone(); mat.map = texOf(G, C); mat.onBeforeCompile = base.onBeforeCompile; mat.customProgramCacheKey = () => "paint"; mat.userData = { ...base.userData };
  if (G.op) { mat.transparent = true; mat.opacity = G.op; mat.depthWrite = true; }
  const hem = G.hem || (() => 0);
  // the cape: hangs from the shoulders round the back, widening and standing off the back towards the hem
  const shape = (u, v) => {
    const phi = Math.PI + (u - 0.5) * 2 * G.w * (1 + G.flare * v), lenU = G.len + hem(u) * v;
    const r = lerp(0.2, 0.34 + G.flare * 0.4, Math.sqrt(v)) + G.fold * v * Math.sin(u * 42) * (0.6 + 0.4 * Math.sin(u * 13));
    const y = top - 0.03 - lenU * v;
    return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82 - 0.02 - 0.06 * v];
  };
  J.spine.add(part(band(shape, 48, 18), mat, 0, 0, 0, 1.03));
  if (G.thick) J.spine.add(part(band((u, v) => { const p = shape(u, v); return [p[0] * 0.985, p[1], p[2] * 0.985 + 0.012]; }, 48, 18), toon("#3a3c40", { side: THREE.DoubleSide }), 0, 0, 0, 0));   // a heavy lining inside
  if (G.trim) J.spine.add(part(band((u, v) => { const p = shape(u, 1); return [p[0] * 1.004, p[1] + (v - 0.5) * 0.03, p[2] * 1.004]; }, 48, 2), toon(G.trim, { kind: "leather", side: THREE.DoubleSide }), 0, 0, 0, 0));
  if (G.clasp) [-1, 1].forEach(s => { const c = part(new THREE.SphereGeometry(0.03, 14, 10), toon(G.clasp, { kind: "metal" }), s * 0.19, top - 0.04, -0.1, 1.03); c.scale.set(1, 1, 0.5); J.spine.add(c); });
  if (G.collar) {                                          // a ring of fur or cloth over the shoulders, behind the neck
    const [col, k] = G.collar, ring = new THREE.TorusGeometry(0.17, k, 10, 40, Math.PI * 1.3), p = ring.attributes.position, v = new THREE.Vector3();
    if (G.kind === "hair") { for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x); v.multiplyScalar(1 + 0.08 * Math.sin(a * 29) * Math.cos(a * 7)); p.setXYZ(i, v.x, v.y, v.z); } ring.computeVertexNormals(); }
    const m = part(ring, toon(col, { kind: G.kind === "hair" ? "hair" : "cloth" }), 0, top + 0.01, -0.02, 1.03);
    m.rotation.set(Math.PI / 2, 0, -Math.PI * 0.15 + Math.PI); m.scale.set(1, 0.85, 1); J.spine.add(m);
  }
  if (G.strands) {                                         // long locks hanging over the cape (Rangda's mane, the mawas fur)
    const [col, n] = G.strands, sm = toon(col, { kind: "hairU" });
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, len = G.len * (0.45 + 0.4 * hash(i + 3)), p0 = shape(u, 0.05);
      const l = part(limb(0.03, 0.006, len, 0.1, 0.3, 8), sm, p0[0] * 1.06, p0[1], p0[2] * 1.06 - 0.01, 1.02);
      l.rotation.set(-0.12 - 0.1 * hash(i), 0, (u - 0.5) * 0.5); J.spine.add(l);
    }
  }
  if (G.tails) [-1, 1].forEach(s => {                       // the angel's shawl: two ribbons floating from the elbows
    const rib = part(band((u, v) => [s * (0.26 + 0.05 * Math.sin(v * 5)) + (u - 0.5) * 0.06, top - 0.25 - v * 0.75, -0.06 - 0.12 * v + 0.04 * Math.sin(v * 6 + s)], 3, 16), toon(G.tails, { side: THREE.DoubleSide }), 0, 0, 0, 1.02);
    const m0 = rib.material; rib.material = m0.clone(); rib.material.onBeforeCompile = m0.onBeforeCompile; rib.material.customProgramCacheKey = () => "paint"; rib.material.transparent = true; rib.material.opacity = 0.85; J.spine.add(rib);
  });
  return true;
}
