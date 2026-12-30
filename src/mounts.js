// The two riding animals, built as proper painted creatures (used both as mounts and as the field monsters):
// Macan Siliwangi, the white tiger of West Java, and Kuda Sembrani, the winged horse.
// Bodies are lofted surfaces (no balls and sticks), legs have a shoulder / knee / paw, the tiger has painted stripes.
// userData.parts = { body, headG, legL, legR (hind), armL, armR (front) } so the monster walk animation drives them.
import * as THREE from "./lib/three.min.js";
import { paint, SOFT, outlineMat, inflate, band, limb } from "./paint.js";

const TAU = Math.PI * 2;
export function part(geo, mat, x = 0, y = 0, z = 0, ol = 0.009) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true;
  if (ol) { if (!geo.attributes.normal) geo.computeVertexNormals(); const o = new THREE.Mesh(inflate(geo, ol), outlineMat(mat)); o.userData.noFlash = true; o.raycast = () => {}; m.add(o); }
  return m;
}
export const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const sm = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
// a smooth profile through [t, value] keys
export const curve = keys => t => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, sm((t - t0) / (t1 - t0))); } return keys[keys.length - 1][1]; };
// a body lofted along z: half-width w(t), half-height h(t), centre height y(t), t = 0 at the tail end, 1 at the chest
function loft(len, w, h, y, us = 40, vs = 30, flat = 0.15) {
  const g = band((u, v) => {
    const t = v, a = u * TAU, z = -len / 2 + t * len, end = Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ) ** 0.35;
    const ww = w(t) * end, hh = h(t) * end, s = Math.sin(a), c = Math.cos(a);
    return [s * ww, y(t) + c * hh * (c < 0 ? 1 - flat : 1), z];
  }, us, vs);
  g.computeVertexNormals();
  return g;
}
// a tube along a list of points with radii (neck, tail)
export function tube(pts, radii, seg = 16) {
  const curveP = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const n = 24, frames = curveP.computeFrenetFrames(n, false), pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, P = curveP.getPointAt(t), N = frames.normals[i], B = frames.binormals[i];
    const r = curve(radii.map((r, k) => [k / (radii.length - 1), r]))(t) * (i === 0 || i === n ? 0.6 : 1);
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; pos.push(P.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, P.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, P.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r); uv.push(j / seg, t); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const ell = (rx, ry, rz, w = 24, h = 16) => { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); return g; };

// painted fur with stripes (u around the body, v along it); the belly side stays light
const stripeCache = new Map();
export function stripeFur(base, belly, stripe, count = 11) {
  const key = base + belly + stripe + count;
  if (stripeCache.has(key)) return stripeCache.get(key);
  const W = 256, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const gr = g.createLinearGradient(0, 0, W, 0);                       // u: 0 = top of the back ... 0.5 = belly ... 1 = back again
  gr.addColorStop(0, base); gr.addColorStop(0.32, base); gr.addColorStop(0.5, belly); gr.addColorStop(0.68, base); gr.addColorStop(1, base);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = stripe;
  for (let i = 0; i < count; i++) {                                     // tapered wavy stripes from the spine down each side
    const y0 = (i + 0.5) / count * H, wob = 5 + (i % 3) * 3, th = 4 + (i % 2) * 2;
    for (const side of [-1, 1]) {
      g.beginPath();
      const x0 = side < 0 ? 0 : W, len = 58 + (i * 37 % 34);
      g.moveTo(x0, y0 - 9);
      for (let k = 0; k <= 10; k++) { const t = k / 10, x = x0 - side * t * len, y = y0 - th * (1 - t) + Math.sin(t * 5 + i) * wob; g.lineTo(x, y); }
      for (let k = 10; k >= 0; k--) { const t = k / 10, x = x0 - side * t * len, y = y0 + th * (1 - t) + Math.sin(t * 5 + i) * wob + 1; g.lineTo(x, y); }
      g.closePath(); g.fill();
    }
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(0.5, 1);
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", map: tx, gradientMap: SOFT });
  m.userData.kind = "fur";
  stripeCache.set(key, m);
  return m;
}

// ================================================================ Macan Siliwangi
// a lofted body with separate back and belly lines (straight back, tucked waist, deep chest)
export function loft2(len, w, top, bot, y, us = 40, vs = 32) {
  const g = band((u, v) => {
    const t = v, a = u * TAU, z = -len / 2 + t * len, end = Math.sin(Math.PI * t) ** 0.3;
    const s = Math.sin(a), c = Math.cos(a);
    return [s * w(t) * end, y(t) + (c > 0 ? c * top(t) : c * bot(t)) * end, z];
  }, us, vs);
  g.computeVertexNormals();
  return g;
}
// a jointed leg: [length, base angle] per segment, radii per joint; returns the pivot (animated) group
export function jointLeg(x, y, z, segs, mat, footMat, foot) {
  const pivot = grp(x, y, z);
  let parent = pivot;
  segs.forEach(([len, ang, r0, r1, m], i) => {
    const j = grp(0, i ? -segs[i - 1][0] : 0, 0); j.rotation.x = ang; parent.add(j);
    j.add(part(limb(r0, r1, len, 0.12, 0.35), m || mat));
    parent = j;
  });
  const f = grp(0, -segs[segs.length - 1][0], 0); parent.add(f); foot(f);
  return pivot;
}
export function macanSiliwangi(o = {}) {
  const FUR = "#f3eee4", BELLY = "#ffffff", STRIPE = "#232128";
  const fur = stripeFur(FUR, BELLY, STRIPE, 13), furLeg = stripeFur(FUR, FUR, STRIPE, 6), plain = paint(FUR), white = paint(BELLY);
  const dark = paint(STRIPE), nose = paint("#c87a7a"), eyeM = paint("#8ad8ff"), pupil = paint("#0e0e14"), pinkIn = paint("#e8b0b0");
  const root = new THREE.Group(), body = grp(0, 0, 0); root.add(body);
  // torso: shoulders a little higher than the hips, belly tucked in at the waist
  const L = 1.32;
  const w = curve([[0, 0.15], [0.16, 0.21], [0.45, 0.19], [0.74, 0.23], [1, 0.2]]);
  const top = curve([[0, 0.12], [0.2, 0.16], [0.5, 0.14], [0.8, 0.17], [1, 0.15]]);
  const bot = curve([[0, 0.14], [0.2, 0.2], [0.48, 0.14], [0.78, 0.26], [1, 0.22]]);
  const yc = curve([[0, 0.83], [0.2, 0.84], [0.5, 0.86], [0.8, 0.86], [1, 0.9]]);
  body.add(part(loft2(L, w, top, bot, yc), fur));
  // a thick neck into the head
  const neck = part(ell(0.17, 0.19, 0.24), fur, 0, 0.94, 0.66); neck.rotation.x = -0.5; body.add(neck);          // thick neck blending into the chest
  body.add(part(ell(0.15, 0.13, 0.12), white, 0, 0.82, 0.74));                                            // white throat
  const headG = grp(0, 0.99, 0.86); headG.scale.setScalar(1.25); body.add(headG);
  const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); headG.add(p); return p; };
  H(ell(0.18, 0.145, 0.17), plain, 0, 0.03, 0);                                  // cranium
  for (const s of [-1, 1]) {
    H(ell(0.12, 0.1, 0.12), white, s * 0.1, -0.045, 0.05);                       // cheeks
    for (let k = 0; k < 2; k++) {                                                // cheek ruff tufts, swept back
      const t = H(new THREE.ConeGeometry(0.04, 0.1, 8), white, s * (0.17 + k * 0.015), -0.06 - k * 0.045, -0.03 - k * 0.02);
      t.rotation.set(-0.6, 0, s * (2.2 + k * 0.2));
    }
    const ear = grp(s * 0.115, 0.155, -0.04); ear.rotation.set(-0.2, s * 0.3, -s * 0.25); headG.add(ear);
    const eg = new THREE.ConeGeometry(0.06, 0.1, 12); eg.scale(1, 1, 0.45);
    ear.add(part(eg, plain, 0, 0.03, 0)); ear.add(part(new THREE.ConeGeometry(0.035, 0.06, 10).scale(1, 1, 0.3), pinkIn, 0, 0.02, 0.016, 0));
    ear.add(part(ell(0.03, 0.02, 0.01), dark, 0, 0.065, -0.018, 0));               // dark ear tip
    const eye = H(ell(0.034, 0.02, 0.014), eyeM, s * 0.072, 0.045, 0.158, 0);    // almond eyes, a little slanted
    eye.rotation.set(0, s * 0.5, s * 0.3);
    eye.add(part(ell(0.007, 0.017, 0.006), pupil, 0, 0, 0.011, 0));
    H(ell(0.05, 0.009, 0.012), dark, s * 0.078, 0.066, 0.152, 0).rotation.z = s * 0.4;     // fierce brow line
    for (let k = 0; k < 2; k++) H(ell(0.05, 0.007, 0.012), dark, s * 0.15, 0.0 - k * 0.04, 0.09 - k * 0.01, 0).rotation.set(0, s * 0.9, s * 0.3);   // cheek stripes
  }
  H(ell(0.075, 0.055, 0.12), plain, 0, 0.0, 0.1).rotation.x = -0.25;           // nose bridge
  H(ell(0.105, 0.07, 0.095), white, 0, -0.065, 0.15);                          // muzzle
  H(new THREE.ConeGeometry(0.034, 0.03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.8, 0.9), nose, 0, -0.025, 0.24);   // nose
  H(ell(0.06, 0.03, 0.05), white, 0, -0.12, 0.12);                             // chin
  for (const [x, y, r] of [[0, 0.15, 0], [-0.045, 0.14, 0.4], [0.045, 0.14, -0.4], [0, 0.11, 0]]) H(ell(0.008, 0.04, 0.008), dark, x, y, 0.12 + (y < 0.13 ? 0.02 : 0), 0).rotation.set(-0.6, 0, r);   // forehead marks
  // legs: front straight and strong, hind bent like a cat's (thigh forward, hock back)
  const paw = big => f => { f.add(part(ell(big ? 0.1 : 0.095, 0.06, 0.12), white, 0, 0.0, 0.04)); for (let k = -1; k <= 1; k++) f.add(part(ell(0.03, 0.025, 0.035), white, k * 0.05, -0.01, 0.14, 0)); };
  const legs = {
    armL: jointLeg(0.14, 0.86, 0.46, [[0.4, 0.08, 0.12, 0.085, furLeg], [0.36, -0.08, 0.085, 0.07, plain]], plain, white, paw(true)),
    armR: jointLeg(-0.14, 0.86, 0.46, [[0.4, 0.08, 0.12, 0.085, furLeg], [0.36, -0.08, 0.085, 0.07, plain]], plain, white, paw(true)),
    legL: jointLeg(0.15, 0.84, -0.46, [[0.34, -0.45, 0.16, 0.1, furLeg], [0.3, 0.95, 0.09, 0.07, plain], [0.22, -0.5, 0.07, 0.065, plain]], plain, white, paw(false)),
    legR: jointLeg(-0.15, 0.84, -0.46, [[0.34, -0.45, 0.16, 0.1, furLeg], [0.3, 0.95, 0.09, 0.07, plain], [0.22, -0.5, 0.07, 0.065, plain]], plain, white, paw(false)),
  };
  Object.values(legs).forEach(g => body.add(g));
  // tail: hangs low and hooks up at the tip, ringed with stripes
  const tail = grp(0, 0.9, -0.64); body.add(tail);
  tail.add(part(tube([[0, 0, 0], [0, -0.12, -0.18], [0, -0.32, -0.3], [0, -0.5, -0.34], [0, -0.58, -0.26], [0, -0.55, -0.16]], [0.065, 0.055, 0.05, 0.048, 0.045, 0.04]), stripeFur(FUR, FUR, STRIPE, 6)));
  tail.add(part(ell(0.05, 0.06, 0.05), dark, 0, -0.55, -0.15));
  if (o.saddle) addSaddle(body, 1.0, 0.08, 0.24, "#6a2a22", "#d9b25a");
  root.userData.parts = { body, headG, ...legs };
  root.userData.kind = "beast"; root.userData.tail = tail; root.userData.height = 1.25;
  return root;
}

// ================================================================ Kuda Sembrani
export function kudaSembrani(o = {}) {
  const COAT = "#f6f3ec", MANE = "#eadfb8";
  const coat = paint(COAT), mane = paint(MANE, { kind: "hair" }), dark = paint("#2a2226"), muzzle = paint("#e6d6ce"), GOLD = paint("#d9b25a", { kind: "metal" });
  const feather = paint("#ffffff", { kind: "hair" }), featherTip = paint("#efe2b8", { kind: "hair" });
  const root = new THREE.Group(), body = grp(0, 0, 0); root.add(body);
  // barrel body: deep girth behind the front legs, a rounded croup
  const L = 1.4;
  const w = curve([[0, 0.17], [0.18, 0.23], [0.5, 0.22], [0.78, 0.24], [1, 0.2]]);
  const top = curve([[0, 0.17], [0.2, 0.2], [0.5, 0.17], [0.8, 0.19], [1, 0.18]]);
  const bot = curve([[0, 0.16], [0.2, 0.22], [0.5, 0.24], [0.78, 0.27], [1, 0.22]]);
  const yc = curve([[0, 1.02], [0.2, 1.03], [0.5, 1.0], [0.8, 1.04], [1, 1.07]]);
  body.add(part(loft2(L, w, top, bot, yc), coat));
  // a muscular arched neck made of two overlapping ovals, then the long head pointing down and forward
  const n1 = part(ell(0.17, 0.26, 0.2), coat, 0, 1.24, 0.62); n1.rotation.x = -0.65; body.add(n1);
  const n2 = part(ell(0.12, 0.2, 0.14), coat, 0, 1.47, 0.78); n2.rotation.x = -0.45; body.add(n2);
  const headG = grp(0, 1.62, 0.86); body.add(headG);
  const Hd = (g, m, x, y, z, ol) => { const p2 = part(g, m, x, y, z, ol); headG.add(p2); return p2; };
  Hd(ell(0.11, 0.12, 0.13), coat, 0, 0.0, 0.0);                                  // jowl and skull
  const face = Hd(tube([[0, 0.03, 0.02], [0, -0.06, 0.16], [0, -0.16, 0.3]], [0.1, 0.085, 0.075]), coat, 0, 0, 0);
  Hd(ell(0.08, 0.07, 0.075), muzzle, 0, -0.17, 0.31);
  for (const s2 of [-1, 1]) {
    Hd(ell(0.016, 0.012, 0.01), dark, s2 * 0.035, -0.17, 0.38, 0);             // nostrils
    const eye = Hd(ell(0.026, 0.024, 0.018), dark, s2 * 0.088, 0.03, 0.06, 0);
    eye.add(part(ell(0.008, 0.008, 0.005), paint("#ffffff"), s2 * -0.005, 0.01, 0.015, 0));
    const ear = grp(s2 * 0.055, 0.12, -0.03); ear.rotation.set(-0.25, 0, -s2 * 0.18); headG.add(ear);
    ear.add(part(new THREE.ConeGeometry(0.035, 0.12, 10).scale(1, 1, 0.6), coat, 0, 0.05, 0));
  }
  Hd(ell(0.05, 0.075, 0.035), mane, 0, 0.1, 0.07).rotation.x = 0.5;              // forelock
  // mane falling along the crest of the neck
  for (let i = 0; i < 10; i++) {
    const t = i / 9, y = lerp(1.66, 1.18, t), z = lerp(0.8, 0.46, t) - 0.07;
    const lock = part(ell(0.04, 0.11, 0.05), mane, 0.035 * (i % 2 ? 1 : -1), y, z); lock.rotation.set(-0.5 + t * 0.3, 0, (i % 2 ? 1 : -1) * 0.3); body.add(lock);
  }
  // legs: strong forearms and gaskins, slim cannons, golden hooves with feathering
  const hoof = f => { f.add(part(limb(0.055, 0.075, 0.09, 0.1, 0.6), GOLD, 0, 0.02, 0)); f.add(part(ell(0.07, 0.05, 0.07), mane, 0, 0.02, 0)); };
  const legs = {
    armL: jointLeg(0.13, 1.0, 0.48, [[0.46, 0.05, 0.11, 0.07, coat], [0.42, -0.05, 0.06, 0.05, coat]], coat, GOLD, hoof),
    armR: jointLeg(-0.13, 1.0, 0.48, [[0.46, 0.05, 0.11, 0.07, coat], [0.42, -0.05, 0.06, 0.05, coat]], coat, GOLD, hoof),
    legL: jointLeg(0.14, 1.02, -0.46, [[0.36, -0.25, 0.14, 0.09, coat], [0.34, 0.55, 0.08, 0.06, coat], [0.3, -0.3, 0.055, 0.05, coat]], coat, GOLD, hoof),
    legR: jointLeg(-0.14, 1.02, -0.46, [[0.36, -0.25, 0.14, 0.09, coat], [0.34, 0.55, 0.08, 0.06, coat], [0.3, -0.3, 0.055, 0.05, coat]], coat, GOLD, hoof),
  };
  Object.values(legs).forEach(g => body.add(g));
  // flowing tail
  const tail = grp(0, 1.12, -0.68); body.add(tail);
  for (let i = 0; i < 6; i++) { const t = part(ell(0.055, 0.22, 0.06), mane, (i - 2.5) * 0.018, -0.2 - i * 0.05, -0.08 - i * 0.025); t.rotation.x = 0.35 + i * 0.07; tail.add(t); }
  // big feathered wings, half raised and swept back
  const wings = [];
  for (const s2 of [-1, 1]) {
    const wg = grp(s2 * 0.18, 1.2, 0.36); wg.rotation.set(0.55, s2 * 0.15, s2 * 0.45); body.add(wg); wings.push(wg);
    wg.add(part(ell(0.09, 0.05, 0.25), feather, s2 * 0.02, 0.02, -0.12));          // the arm of the wing
    for (let i = 0; i < 9; i++) {
      const len = 0.95 - i * 0.07, f = part(ell(0.075, 0.018, len / 2, 14, 8), i % 3 === 2 ? featherTip : feather, s2 * (0.03 + i * 0.022), -i * 0.02, -len / 2 + 0.02 - i * 0.035, 0.006);
      f.rotation.y = -s2 * (0.02 + i * 0.06); f.rotation.x = -i * 0.03; wg.add(f);
    }
  }
  if (o.saddle) addSaddle(body, 1.2, 0.04, 0.24, "#2f4a7a", "#d9b25a");
  root.userData.parts = { body, headG, ...legs };
  root.userData.kind = "beast"; root.userData.tail = tail; root.userData.wings = wings; root.userData.height = 1.8;
  return root;
}

// a saddle with a cloth, gold trim and stirrups hanging on both sides (y = top of the back at the saddle)
function addSaddle(body, y, z, half, cloth, trim) {
  const C = paint(cloth), T = paint(trim, { kind: "metal" }), Lth = paint("#5a3a22", { kind: "leather" });
  const blanket = part(band((u, v) => { const a = (u - 0.5) * Math.PI * 1.15, r = half + 0.025; return [Math.sin(a) * r, y - 0.04 + Math.cos(a) * 0.09 - 0.09, z + (v - 0.5) * 0.42]; }, 24, 4), C, 0, 0, 0, 0.006);
  body.add(blanket);
  body.add(part(ell(0.17, 0.05, 0.2), Lth, 0, y + 0.01, z));
  body.add(part(ell(0.05, 0.06, 0.04), Lth, 0, y + 0.05, z + 0.17));                            // pommel
  for (const s of [-1, 1]) {
    body.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), Lth, s * (half + 0.03), y - 0.22, z));
    const st = part(new THREE.TorusGeometry(0.04, 0.012, 6, 14), T, s * (half + 0.03), y - 0.42, z, 0); st.rotation.y = Math.PI / 2; body.add(st);
    body.add(part(new THREE.BoxGeometry(0.03, 0.03, 0.44), T, s * (half + 0.03), y - 0.2, z, 0));   // gold hem of the blanket
  }
}
// gentle wing and tail motion (called every frame by the rig for mounts, by monster extras otherwise)
export function animateMount(obj, t, moving) {
  const W = obj.userData.wings; if (W) W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.45 + Math.sin(t * (moving ? 5 : 1.5)) * (moving ? 0.16 : 0.04)); });
  const tl = obj.userData.tail; if (tl) tl.rotation.y = Math.sin(t * (moving ? 4 : 1.2)) * 0.25;
}
