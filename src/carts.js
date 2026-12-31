// The Makelar's pushcarts: five designs, chosen with the Pushcart skill (Change Cart).
// Each design is plain numbers and colours so the Item Studio (itemstudio.html) can change it.
// minLv: the lowest base level that may use it (every cart goes up to level 99).
import * as THREE from "./lib/three.min.js";
import { mat } from "./models.js";
import { CART_PARTS } from "./cart_parts.js";

export const CARTS = [
  { name: "Gerobak Taman", en: "Garden Wagon", minLv: 1,
    body: { w: 0.9, h: 0.45, d: 1.1, y: 0.6, color: "#a0744a" }, rim: { h: 0.06, color: "#6b4a2b" },
    wheels: { n: 2, r: 0.28, t: 0.05, spokes: 0, color: "#3b2a1f" }, handle: { len: 1.0, color: "#6b4a2b", tilt: 75 },
    roof: { kind: "none", h: 0.6, color: "#c94a3a" }, goods: { kind: "boxes", n: 3, colors: ["#d6453a", "#e0a23a", "#3b9a4f"] } },
  { name: "Troli Belanja", en: "Shopping Trolley", minLv: 21,
    body: { w: 0.95, h: 0.4, d: 1.2, y: 0.62, color: "#8a5a32" }, rim: { h: 0.07, color: "#5a3a22" },
    wheels: { n: 2, r: 0.32, t: 0.05, spokes: 6, color: "#3b2a1f" }, handle: { len: 1.05, color: "#5a3a22", tilt: 75 },
    roof: { kind: "canopy", h: 0.7, color: "#d8b04a" }, goods: { kind: "sacks", n: 4, colors: ["#d9c79a", "#c9b07a", "#e0d0a8", "#bfa070"] } },
  { name: "Troli Lipat", en: "Folding Trolley", minLv: 41,
    body: { w: 1.0, h: 0.5, d: 1.3, y: 0.62, color: "#6b3e26" }, rim: { h: 0.08, color: "#c9a24a" },
    wheels: { n: 4, r: 0.26, t: 0.06, spokes: 6, color: "#2a1d14" }, handle: { len: 1.1, color: "#4a2e1c", tilt: 72 },
    roof: { kind: "canopy", h: 0.75, color: "#2f7a5a" }, goods: { kind: "barrels", n: 3, colors: ["#8a5a32", "#7a4a2a", "#9a6a3a"] } },
  { name: "Troli Pasar Swalayan", en: "Supermarket Cart", minLv: 61,
    body: { w: 1.05, h: 0.55, d: 1.4, y: 0.66, color: "#7a2a2a" }, rim: { h: 0.08, color: "#e0b84a" },
    wheels: { n: 4, r: 0.3, t: 0.06, spokes: 8, color: "#3a2416" }, handle: { len: 1.15, color: "#3a2416", tilt: 72 },
    roof: { kind: "arch", h: 0.8, color: "#e8dcc0" }, goods: { kind: "boxes", n: 4, colors: ["#e0b84a", "#7a2a2a", "#2f5aa0", "#3b9a4f"] } },
  { name: "Gerobak Es Krim", en: "Ice Cream Cart", minLv: 81,
    body: { w: 1.1, h: 0.6, d: 1.5, y: 0.7, color: "#1f3a5a" }, rim: { h: 0.09, color: "#f0c850" },
    wheels: { n: 4, r: 0.34, t: 0.07, spokes: 10, color: "#f0c850" }, handle: { len: 1.2, color: "#1a1a1a", tilt: 70 },
    roof: { kind: "arch", h: 0.9, color: "#8a1f2a" }, goods: { kind: "barrels", n: 4, colors: ["#f0c850", "#c9a24a", "#e0b84a", "#d8c070"] } },
];
CARTS.forEach((c, i) => { if (CART_PARTS[i]) c.parts = CART_PARTS[i]; });
export const cartOk = (i, lv) => !!CARTS[i] && lv >= (CARTS[i].minLv || 1);
export const cartFor = (n, lv) => {                 // the chosen cart, or the best one this level may use
  const i = Math.max(0, Math.min(CARTS.length - 1, (n || 1) - 1));
  if (cartOk(i, lv)) return i;
  for (let j = i; j >= 0; j--) if (cartOk(j, lv)) return j;
  return 0;
};
const M = (geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; return m; };
export function buildCart(d, studio) {
  if (d.parts?.length) return buildPartsCart(d, studio);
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

// ---------------------------------------------------------------------------------------------
// Part-built carts (made in the Item Studio): a cart with "parts" is built from them instead of the numbers above.
// part: { id, name, type, p: {shape numbers}, pos, rot (degrees), scale, mat: {color, rough, metal, opacity, emissive, glow, toon, pattern, prep},
//         mirror (copy on the other side), array: {n, pos: step, rot: step}, parent (id), spin (turns while walking), hidden }
import { PATTERN_URLS } from "./gear.js";
import { SOFT } from "./paint.js";
const PBASE = /github\.io$|^localhost$|^127\./.test(location.hostname) ? "" : "https://bebuildbee.github.io/legenda-nusa/";
const D2R = Math.PI / 180, texCache = new Map(), matCache2 = new Map();
const pts2 = s => String(s || "").split(";").map(q => q.trim().split(/[ ,]+/).map(Number)).filter(q => q.length >= 2 && q.every(Number.isFinite));
export const PART_TYPES = {
  box:      { label: "Box", p: [["w", "Width", 0.6], ["h", "Height", 0.4], ["d", "Length", 0.6], ["bevel", "Round edges", 0]] },
  cylinder: { label: "Cylinder / tube", p: [["rt", "Top radius", 0.1], ["rb", "Bottom radius", 0.1], ["h", "Height", 0.5], ["seg", "Sides", 16], ["arc", "Arc (degrees)", 360], ["start", "Arc start (degrees)", 0], ["open", "Open ends (0/1)", 0]] },
  sphere:   { label: "Sphere / dome", p: [["r", "Radius", 0.2], ["seg", "Smoothness", 16], ["arc", "Around (degrees)", 360], ["top", "Height part (degrees, 180 = whole)", 180]] },
  cone:     { label: "Cone / pyramid", p: [["r", "Radius", 0.2], ["h", "Height", 0.4], ["seg", "Sides (4 = pyramid)", 16]] },
  torus:    { label: "Ring / wheel", p: [["r", "Radius", 0.3], ["t", "Thickness", 0.05], ["seg", "Smoothness", 20], ["arc", "Arc (degrees)", 360]] },
  extrude:  { label: "Shape pushed out (extrude)", p: [["pts", "Outline points x,y; x,y; ...", "-0.2,0; 0.2,0; 0.2,0.2; 0,0.35; -0.2,0.2"], ["depth", "Depth", 0.1], ["bevel", "Bevel", 0.01], ["bseg", "Bevel steps", 2]] },
  lathe:    { label: "Turned shape (lathe)", p: [["pts", "Profile points radius,height; ...", "0,0; 0.15,0; 0.18,0.1; 0.12,0.3; 0,0.32"], ["seg", "Sides", 20]] },
  plane:    { label: "Flat sheet (cloth, sign)", p: [["w", "Width", 0.5], ["h", "Height", 0.5]] },
};
function partGeo(t, p) {
  const n = (k, d) => (Number.isFinite(+p[k]) ? +p[k] : d);
  switch (t) {
    case "box": {
      const w = n("w", 0.6), h = n("h", 0.4), d = n("d", 0.6), b = Math.min(n("bevel", 0), w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
      if (b <= 0.001) return new THREE.BoxGeometry(w, h, d);
      const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
      s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
      s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: 0.0001, bevelSegments: 3, curveSegments: 4 });
      g.translate(0, 0, -(d - 2 * b) / 2); return g;
    }
    case "cylinder": return new THREE.CylinderGeometry(n("rt", 0.1), n("rb", 0.1), n("h", 0.5), Math.max(3, n("seg", 16) | 0), 1, !!n("open", 0), n("start", 0) * D2R, n("arc", 360) * D2R);
    case "sphere": return new THREE.SphereGeometry(n("r", 0.2), Math.max(4, n("seg", 16) | 0), Math.max(3, (n("seg", 16) * 0.75) | 0), 0, n("arc", 360) * D2R, 0, n("top", 180) * D2R);
    case "cone": return new THREE.ConeGeometry(n("r", 0.2), n("h", 0.4), Math.max(3, n("seg", 16) | 0));
    case "torus": return new THREE.TorusGeometry(n("r", 0.3), n("t", 0.05), 8, Math.max(6, n("seg", 20) | 0), n("arc", 360) * D2R);
    case "extrude": {
      const P = pts2(p.pts); if (P.length < 3) return new THREE.BoxGeometry(0.1, 0.1, 0.1);
      const s = new THREE.Shape(); s.moveTo(P[0][0], P[0][1]); for (const q of P.slice(1)) s.lineTo(q[0], q[1]);
      const b = n("bevel", 0.01), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, n("depth", 0.1)), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: Math.max(1, n("bseg", 2) | 0) });
      g.translate(0, 0, -n("depth", 0.1) / 2); return g;
    }
    case "lathe": { const P = pts2(p.pts).map(q => new THREE.Vector2(Math.max(0, q[0]), q[1])); return P.length >= 2 ? new THREE.LatheGeometry(P, Math.max(3, n("seg", 20) | 0)) : new THREE.BoxGeometry(0.1, 0.1, 0.1); }
    case "plane": return new THREE.PlaneGeometry(n("w", 0.5), n("h", 0.5));
  }
  return new THREE.BoxGeometry(0.2, 0.2, 0.2);
}
function patternTex(name, rep) {
  const url = PATTERN_URLS[name] || PBASE + `art/patterns/${name}.webp`, k = url + "|" + rep;
  if (!texCache.has(k)) { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); texCache.set(k, t); }
  return texCache.get(k);
}
function partMat(m = {}) {
  const k = JSON.stringify(m) + (m.pattern ? PATTERN_URLS[m.pattern] || "" : "");
  if (!matCache2.has(k)) {
    const o = { color: m.pattern ? "#ffffff" : m.color || "#a0744a", side: THREE.DoubleSide, transparent: (m.opacity ?? 1) < 1, opacity: m.opacity ?? 1,
                emissive: m.emissive || "#000000", emissiveIntensity: m.glow ?? 0, map: m.pattern ? patternTex(m.pattern, m.prep || 1) : null };
    if (m.pattern && m.color && m.color !== "#ffffff") o.color = m.color;
    matCache2.set(k, m.toon ? new THREE.MeshToonMaterial({ ...o, gradientMap: SOFT }) : new THREE.MeshStandardMaterial({ ...o, roughness: m.rough ?? 0.75, metalness: m.metal ?? 0 }));
  }
  return matCache2.get(k);
}
function buildPart(P, all, parent, studio) {
  if (P.hidden && !studio?.showHidden) return;
  const geo = partGeo(P.type, P.p || {}), material = partMat(P.mat), A = P.array || {}, n = Math.max(1, Math.min(64, A.n | 0 || 1));
  for (const side of P.mirror ? [1, -1] : [1]) for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), pos = P.pos || [0, 0, 0], rot = P.rot || [0, 0, 0], sc = P.scale || [1, 1, 1], ap = A.pos || [0, 0, 0], ar = A.rot || [0, 0, 0];
    g.position.set(side * (pos[0] + ap[0] * i), pos[1] + ap[1] * i, pos[2] + ap[2] * i);
    g.rotation.set((rot[0] + ar[0] * i) * D2R, side * (rot[1] + ar[1] * i) * D2R, side * (rot[2] + ar[2] * i) * D2R);
    const m = new THREE.Mesh(geo, material); m.scale.set(sc[0], sc[1], sc[2]); m.castShadow = true; m.receiveShadow = true;
    m.userData.partId = P.id; if (P.hidden) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.25; }
    g.add(m); if (P.spin) g.userData.spin = true; g.userData.partId = P.id;
    parent.add(g);
    for (const C of all) if (C.parent === P.id) buildPart(C, all, g, studio);
  }
}
export function buildPartsCart(d, studio) {
  const g = new THREE.Group(), ids = new Set(d.parts.map(p => p.id));
  for (const P of d.parts) if (!P.parent || !ids.has(P.parent)) buildPart(P, d.parts, g, studio);
  return g;
}
// turn a cart made from the numbers into parts, so every piece can be edited
export function cartToParts(d) {
  const B = d.body, P = [], id = n => n + "_" + P.length, top = B.y + B.h / 2 + d.rim.h, W = d.wheels;
  const add = o => { const p = { id: id(o.type), hidden: false, mirror: false, spin: false, parent: null, pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], array: { n: 1, pos: [0, 0, 0], rot: [0, 0, 0] }, ...o }; P.push(p); return p; };
  add({ name: "Body", type: "box", p: { w: B.w, h: B.h, d: B.d, bevel: 0 }, pos: [0, B.y, 0], mat: { color: B.color } });
  add({ name: "Rim", type: "box", p: { w: B.w + 0.05, h: d.rim.h, d: B.d + 0.05, bevel: 0 }, pos: [0, B.y + B.h / 2 + d.rim.h / 2 - 0.01, 0], mat: { color: d.rim.color } });
  const zs = W.n >= 4 ? [-B.d * 0.32, B.d * 0.32] : [0];
  zs.forEach((z, k) => {
    const wh = add({ name: `Wheel ${k + 1}`, type: "torus", p: { r: W.r, t: W.t, seg: 18, arc: 360 }, pos: [B.w / 2 + 0.05, W.r + 0.02, z], rot: [0, 90, 0], mirror: true, spin: true, mat: { color: W.color } });
    if (W.spokes) {
      add({ name: `Spokes ${k + 1}`, type: "box", p: { w: 0.025, h: W.r * 2, d: 0.025, bevel: 0 }, parent: wh.id, array: { n: W.spokes, pos: [0, 0, 0], rot: [0, 0, 180 / W.spokes] }, mat: { color: W.color } });
      add({ name: `Hub ${k + 1}`, type: "cylinder", p: { rt: W.r * 0.18, rb: W.r * 0.18, h: 0.06, seg: 10, arc: 360, start: 0, open: 0 }, parent: wh.id, rot: [90, 0, 0], mat: { color: W.color } });
    }
  });
  const H = d.handle, tilt = H.tilt || 75;
  add({ name: "Handle", type: "cylinder", p: { rt: 0.03, rb: 0.03, h: H.len, seg: 6, arc: 360, start: 0, open: 0 }, mirror: true,
        pos: [B.w * 0.35, B.y + 0.15 + Math.cos(tilt * D2R) * H.len / 2, B.d / 2 + Math.sin(tilt * D2R) * H.len / 2], rot: [tilt, 0, 0], mat: { color: H.color } });
  const R = d.roof;
  if (R.kind !== "none") {
    const ph = R.kind === "arch" ? R.h * 0.55 : R.h;
    add({ name: "Roof poles", type: "cylinder", p: { rt: 0.025, rb: 0.025, h: ph, seg: 6, arc: 360, start: 0, open: 0 }, mirror: true, pos: [B.w * 0.45, top + ph / 2, -B.d * 0.45], array: { n: 2, pos: [0, 0, B.d * 0.9], rot: [0, 0, 0] }, mat: { color: d.rim.color } });
    if (R.kind === "canopy") add({ name: "Canopy", type: "box", p: { w: B.w + 0.2, h: 0.05, d: B.d + 0.2, bevel: 0 }, pos: [0, top + R.h, 0], mat: { color: R.color } });
    else { const r = B.w * 0.47; add({ name: "Arched cover", type: "cylinder", p: { rt: r, rb: r, h: B.d + 0.1, seg: 18, arc: 180, start: 90, open: 1 }, pos: [0, top + ph, 0], rot: [90, 0, 0], scale: [1, 1, Math.max(0.3, R.h * 0.45 / r)], mat: { color: R.color } }); }
  }
  const G = d.goods, n = Math.max(0, Math.min(8, G.n | 0));
  for (let i = 0; i < n; i++) {
    const c = G.colors[i % G.colors.length] || "#a08060", x = ((i % 2) - 0.5) * B.w * 0.4, z = (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 0.32, y = top + 0.12;
    if (G.kind === "sacks") add({ name: `Sack ${i + 1}`, type: "sphere", p: { r: 0.17, seg: 10, arc: 360, top: 180 }, pos: [x, y, z], scale: [1, 0.8, 1], mat: { color: c } });
    else if (G.kind === "barrels") add({ name: `Barrel ${i + 1}`, type: "cylinder", p: { rt: 0.13, rb: 0.13, h: 0.3, seg: 12, arc: 360, start: 0, open: 0 }, pos: [x, y + 0.03, z], mat: { color: c } });
    else add({ name: `Box ${i + 1}`, type: "box", p: { w: 0.28, h: 0.24, d: 0.28, bevel: 0 }, pos: [x, y, z], mat: { color: c } });
  }
  return P;
}
