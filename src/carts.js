// The Makelar's pushcarts: five designs, chosen with the Pushcart skill (Change Cart).
// Each design is plain numbers and colours so the Item Studio (itemstudio.html) can change it.
// maxLv: the highest base level that may use it (every cart starts at level 1).
import * as THREE from "./lib/three.min.js";
import { mat } from "./models.js";

export const CARTS = [
  { name: "Gerobak Kayu", en: "Wooden Cart", maxLv: 20,
    body: { w: 0.9, h: 0.45, d: 1.1, y: 0.6, color: "#a0744a" }, rim: { h: 0.06, color: "#6b4a2b" },
    wheels: { n: 2, r: 0.28, t: 0.05, spokes: 0, color: "#3b2a1f" }, handle: { len: 1.0, color: "#6b4a2b", tilt: 75 },
    roof: { kind: "none", h: 0.6, color: "#c94a3a" }, goods: { kind: "boxes", n: 3, colors: ["#d6453a", "#e0a23a", "#3b9a4f"] } },
  { name: "Gerobak Pasar", en: "Market Cart", maxLv: 40,
    body: { w: 0.95, h: 0.4, d: 1.2, y: 0.62, color: "#8a5a32" }, rim: { h: 0.07, color: "#5a3a22" },
    wheels: { n: 2, r: 0.32, t: 0.05, spokes: 6, color: "#3b2a1f" }, handle: { len: 1.05, color: "#5a3a22", tilt: 75 },
    roof: { kind: "canopy", h: 0.7, color: "#d8b04a" }, goods: { kind: "sacks", n: 4, colors: ["#d9c79a", "#c9b07a", "#e0d0a8", "#bfa070"] } },
  { name: "Gerobak Dagang", en: "Trader's Cart", maxLv: 60,
    body: { w: 1.0, h: 0.5, d: 1.3, y: 0.62, color: "#6b3e26" }, rim: { h: 0.08, color: "#c9a24a" },
    wheels: { n: 4, r: 0.26, t: 0.06, spokes: 6, color: "#2a1d14" }, handle: { len: 1.1, color: "#4a2e1c", tilt: 72 },
    roof: { kind: "canopy", h: 0.75, color: "#2f7a5a" }, goods: { kind: "barrels", n: 3, colors: ["#8a5a32", "#7a4a2a", "#9a6a3a"] } },
  { name: "Gerobak Saudagar", en: "Merchant Wagon", maxLv: 80,
    body: { w: 1.05, h: 0.55, d: 1.4, y: 0.66, color: "#7a2a2a" }, rim: { h: 0.08, color: "#e0b84a" },
    wheels: { n: 4, r: 0.3, t: 0.06, spokes: 8, color: "#3a2416" }, handle: { len: 1.15, color: "#3a2416", tilt: 72 },
    roof: { kind: "arch", h: 0.8, color: "#e8dcc0" }, goods: { kind: "boxes", n: 4, colors: ["#e0b84a", "#7a2a2a", "#2f5aa0", "#3b9a4f"] } },
  { name: "Kereta Mewah", en: "Grand Carriage", maxLv: 99,
    body: { w: 1.1, h: 0.6, d: 1.5, y: 0.7, color: "#1f3a5a" }, rim: { h: 0.09, color: "#f0c850" },
    wheels: { n: 4, r: 0.34, t: 0.07, spokes: 10, color: "#f0c850" }, handle: { len: 1.2, color: "#1a1a1a", tilt: 70 },
    roof: { kind: "arch", h: 0.9, color: "#8a1f2a" }, goods: { kind: "barrels", n: 4, colors: ["#f0c850", "#c9a24a", "#e0b84a", "#d8c070"] } },
];
export const cartFor = (n, lv) => {                 // the chosen cart, or the first one this level may use
  const ok = i => CARTS[i] && lv <= CARTS[i].maxLv;
  const i = Math.max(0, Math.min(CARTS.length - 1, (n || 1) - 1));
  if (ok(i)) return i;
  for (let j = 0; j < CARTS.length; j++) if (ok(j)) return j;
  return CARTS.length - 1;
};
const M = (geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; return m; };
export function buildCart(d) {
  const g = new THREE.Group(), B = d.body, by = B.y;
  g.add(M(new THREE.BoxGeometry(B.w, B.h, B.d), B.color, 0, by, 0));
  g.add(M(new THREE.BoxGeometry(B.w + 0.05, d.rim.h, B.d + 0.05), d.rim.color, 0, by + B.h / 2 + d.rim.h / 2 - 0.01, 0));
  // wheels: 2 in the middle, or 4 at the corners
  const W = d.wheels, zs = W.n >= 4 ? [-B.d * 0.32, B.d * 0.32] : [0];
  for (const z of zs) for (const s of [-1, 1]) {
    const wh = new THREE.Group(); wh.position.set(s * (B.w / 2 + 0.05), W.r + 0.02, z); wh.rotation.y = Math.PI / 2;
    wh.add(M(new THREE.TorusGeometry(W.r, W.t, 6, 18), W.color));
    for (let i = 0; i < W.spokes; i++) { const sp = M(new THREE.BoxGeometry(0.025, W.r * 2, 0.025), W.color); sp.rotation.z = i / W.spokes * Math.PI; wh.add(sp); }
    if (W.spokes) wh.add(M(new THREE.CylinderGeometry(W.r * 0.18, W.r * 0.18, 0.06, 10), W.color).rotateX(Math.PI / 2));
    g.add(wh);
  }
  // the handle reaches forward to the puller
  const H = d.handle, tilt = (H.tilt || 75) * Math.PI / 180;
  for (const s of [-1, 1]) {
    const h = M(new THREE.CylinderGeometry(0.03, 0.03, H.len, 6), H.color, s * B.w * 0.35, by + 0.15 + Math.cos(tilt) * H.len / 2, B.d / 2 + Math.sin(tilt) * H.len / 2);
    h.rotation.x = tilt; g.add(h);
  }
  // a roof: a flat canopy on poles, or an arched cover
  const R = d.roof, top = by + B.h / 2 + d.rim.h;
  if (R.kind !== "none") {
    const ph = R.kind === "arch" ? R.h * 0.55 : R.h;      // an arch sits on shorter poles and curves up from their tops
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(M(new THREE.CylinderGeometry(0.025, 0.025, ph, 6), d.rim.color, sx * B.w * 0.45, top + ph / 2, sz * B.d * 0.45));
    if (R.kind === "canopy") { const c = M(new THREE.BoxGeometry(B.w + 0.2, 0.05, B.d + 0.2), R.color, 0, top + R.h, 0); g.add(c); }
    else { const c = new THREE.Mesh(new THREE.CylinderGeometry(B.w * 0.47, B.w * 0.47, B.d + 0.1, 18, 1, true, Math.PI / 2, Math.PI), mat(R.color, { side: THREE.DoubleSide }));
      c.rotation.x = Math.PI / 2; c.position.set(0, top + ph, 0); c.scale.set(1, 1, Math.max(0.3, R.h * 0.45 / (B.w * 0.47))); c.castShadow = true; g.add(c); }
  }
  // goods piled in the cart
  const G = d.goods, n = Math.max(0, Math.min(8, G.n | 0));
  for (let i = 0; i < n; i++) {
    const c = G.colors[i % G.colors.length] || "#a08060", x = ((i % 2) - 0.5) * B.w * 0.4, z = (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 0.32, y = top + 0.12;
    if (G.kind === "sacks") { const s = M(new THREE.SphereGeometry(0.17, 10, 8), c, x, y, z); s.scale.set(1, 0.8, 1); g.add(s); }
    else if (G.kind === "barrels") g.add(M(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), c, x, y + 0.03, z));
    else g.add(M(new THREE.BoxGeometry(0.28, 0.24, 0.28), c, x, y, z));
  }
  return g;
}
