// Anime heads for players and NPCs: a head with a narrow chin, a painted anime face (eyes, brows, mouth)
// that sits exactly on the head, and hair built from tapered strands with a streaked, shiny texture.
import { tune } from "./char_tune.js";
import * as THREE from "./lib/three.min.js";
import { taper } from "./creatures.js";
import { paint, outlineMat, inflate } from "./paint.js";
const piece = (geo, mat, t = 0.01) => { if (!geo.attributes.normal) geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; if (t) { const o = new THREE.Mesh(inflate(geo, t * 0.8), outlineMat(mat)); o.userData.noFlash = true; o.raycast = () => {}; m.add(o); } return m; };

const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1);
grad.magFilter = grad.minFilter = THREE.NearestFilter; grad.needsUpdate = true;

// ---------------------------------------------------------------- head shape
// anime proportions: round skull, flatter face, the lower half narrowing to a soft pointed chin
// Character Studio head sculpting: soft areas on the head (paired ones on both sides) that can be pushed out or in,
// moved up, forward or sideways. [name, yaw (deg, 0 = front), pitch (deg), spread (deg), paired]
export const SCULPT = [["forehead", 0, 30, 26, 0], ["brow", 22, 10, 16, 1], ["eye", 26, -2, 13, 1], ["cheekbone", 48, -6, 16, 1], ["cheek", 34, -22, 17, 1],
  ["nose", 0, -14, 9, 0], ["mouth", 0, -32, 12, 0], ["chin", 0, -55, 15, 0], ["jaw", 58, -42, 20, 1], ["temple", 72, 14, 18, 1], ["crown", 0, 80, 30, 0], ["back", 180, 5, 40, 0]];
export const SCULPT_DO = [["out", "Push out / in"], ["up", "Move up / down"], ["fwd", "Move forward / back"], ["wide", "Move outwards / inwards"]];
let SG = "m";
export const setSculptGender = female => { SG = female ? "f" : "m"; };
const SC_DIRS = SCULPT.map(([n, yw, pt, sp, pr]) => ({ n, sp: sp * Math.PI / 180, pr, d: [[Math.sin(yw * Math.PI / 180) * Math.cos(pt * Math.PI / 180), Math.sin(pt * Math.PI / 180), Math.cos(yw * Math.PI / 180) * Math.cos(pt * Math.PI / 180)]] }));
SC_DIRS.forEach(r => { if (r.pr) r.d.push([-r.d[0][0], r.d[0][1], r.d[0][2]]); });
function sculpt(p, dx, dy, dz, R) {
  for (const r of SC_DIRS) {
    const o = tune(SG, r.n + ".out", 0), u = tune(SG, r.n + ".up", 0), f = tune(SG, r.n + ".fwd", 0), w = tune(SG, r.n + ".wide", 0);
    if (!o && !u && !f && !w) continue;
    for (const d of r.d) {
      const c = Math.min(1, Math.max(-1, dx * d[0] + dy * d[1] + dz * d[2])), a = Math.acos(c), k = Math.exp(-((a / r.sp) ** 2));
      if (k < 0.002) continue;
      p.x += (dx * o + Math.sign(d[0] || dx) * w) * R * k; p.y += (dy * o + u) * R * k; p.z += (dz * o + f) * R * k;
    }
  }
}
export function headShape(p, R) {
  const l = p.length() || 1, dx = p.x / l, dy = p.y / l, dz = p.z / l;
  let x = p.x, y = p.y, z = p.z;
  if (dy < 0) {
    const t = Math.pow(-dy, 1.3);
    x *= 1 - 0.22 * t;
    z *= 1 - 0.13 * t;
    z += R * 0.06 * t * Math.max(0, dz);             // chin comes forward a little
    y *= 1 - 0.1 * t;                                // short, soft lower face
  }
  if (dz < -0.2) z *= 1.05;                          // fuller back of the head
  if (dz > 0.55 && dy > -0.3) z -= R * 0.05 * (dz - 0.55);   // flatter face
  if (Math.abs(dx) > 0.75 && dy > -0.2) x *= 0.97;
  p.set(x * 1.05, y * 0.98, z * 0.97);
  sculpt(p, dx, dy, dz, R);
  return p;
}
function shapeGeo(g, R) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); headShape(v, R); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export function headGeo(R) { return shapeGeo(new THREE.SphereGeometry(R, 64, 44), R); }   // fine enough for a sculpted nose or chin

// ---------------------------------------------------------------- eye shapes and colours (character creation)
// Shapes after the player's eye sheets. Each is drawn in the eye's own space, outer corner towards +x.
//   h: height, w: width, tilt: outer corner lift (+ up, - droop), top: roundness of the upper lid (0 flat .. 1 round),
//   sharp: how straight/angular the upper lid is, lid: how much of the iris the upper lid covers, iris: iris size,
//   wing: length of the lash flick at the outer corner, lash: line weight, lashes: little lashes at the outer corner (girls),
//   crease: lines above the eye, lower: strength of the lower lid, hl: size of the shines
const E = o => ({ h: 1, w: 1, tilt: 0.1, top: 0.6, sharp: 0, lid: 0.12, iris: 1, wing: 0.35, lash: 1, lashes: 0, crease: 1, lower: 0.5, hl: 1, ...o });
export const EYE_SHAPES = {
  m: [
    E({}),                                                                          // 01 Balanced Heroic
    E({ h: 0.66, tilt: 0.3, top: 0.3, sharp: 0.6, lid: 0.3, iris: 0.95, wing: 0.5, lash: 1.15 }),   // 02 Sharp & Fierce
    E({ h: 1.16, tilt: 0.0, top: 0.95, lid: 0.04, iris: 1.08, wing: 0.18, hl: 1.3, crease: 0 }),   // 03 Friendly Round
    E({ h: 0.8, tilt: 0.08, top: 0.35, lid: 0.22, iris: 0.86, wing: 0.28, lower: 1, crease: 1 }),  // 04 Serious Realistic
    E({ h: 0.55, w: 1.1, tilt: 0.1, top: 0.25, lid: 0.36, iris: 0.9, wing: 0.45, crease: 2 }),      // 05 Slim Mature
    E({ h: 1.2, w: 1.08, tilt: 0.12, top: 0.75, lid: 0.06, iris: 1.12, wing: 0.42, hl: 1.45 }),    // 06 Bold Adventurer
    E({ h: 0.78, tilt: -0.2, top: 0.5, lid: 0.3, iris: 0.95, wing: 0.22, lash: 0.9 }),             // 07 Calm Scholar
    E({ h: 0.72, tilt: 0.22, top: 0.2, sharp: 0.95, lid: 0.28, wing: 0.48, lash: 1.2 }),           // 08 Determined
    E({ h: 0.9, tilt: 0.3, top: 0.6, lid: 0.15, wing: 0.58, lash: 1.05 }),                         // 09 Charming
    E({ h: 0.9, tilt: 0.05, top: 0.55, lid: 0.12, wing: 0.25, lash: 0.75, crease: 0 }),            // 10 Calm Neutral
  ],
  f: [
    E({ h: 1.05, lashes: 2, wing: 0.42, top: 0.7, hl: 1.15 }),                                      // 01 Balanced Classic
    E({ h: 0.78, tilt: 0.3, top: 0.4, sharp: 0.45, lid: 0.22, wing: 0.6, lashes: 2 }),            // 02 Sharp Elegant
    E({ h: 1.22, tilt: 0.02, top: 1, lid: 0.03, iris: 1.12, wing: 0.25, lashes: 2, hl: 1.45, crease: 0 }),   // 03 Round Cute
    E({ h: 1.0, tilt: -0.14, top: 0.8, lid: 0.12, wing: 0.3, lashes: 2, hl: 1.2 }),               // 04 Soft Gentle
    E({ h: 0.8, w: 1.08, tilt: 0.22, top: 0.45, lid: 0.26, wing: 0.62, lashes: 3, lash: 1.2 }),  // 05 Mature Alluring
    E({ h: 1.18, w: 1.05, tilt: 0.12, top: 0.8, lid: 0.05, iris: 1.1, wing: 0.45, lashes: 2, hl: 1.45 }),   // 06 Lively Adventurer
    E({ h: 0.86, tilt: -0.06, top: 0.55, lid: 0.3, wing: 0.32, lashes: 2, lash: 0.95 }),         // 07 Calm Scholar
    E({ h: 0.86, tilt: 0.2, top: 0.3, sharp: 0.75, lid: 0.24, wing: 0.5, lashes: 2, lash: 1.1 }), // 08 Determined
    E({ h: 1.1, tilt: 0.18, top: 0.85, lid: 0.06, iris: 1.05, wing: 0.45, lashes: 2, hl: 1.35 }), // 09 Cheerful
    E({ h: 0.95, tilt: 0.08, top: 0.6, lid: 0.14, wing: 0.36, lashes: 1, lash: 0.85, crease: 0 }), // 10 Graceful
  ],
};
export const EYE_NAMES = {
  m: ["Balanced Heroic", "Sharp & Fierce", "Friendly Round", "Serious Realistic", "Slim Mature", "Bold Adventurer", "Calm Scholar", "Determined", "Charming", "Calm Neutral"],
  f: ["Balanced Classic", "Sharp Elegant", "Round Cute", "Soft Gentle", "Mature Alluring", "Lively Adventurer", "Calm Scholar", "Determined", "Cheerful", "Graceful"],
};
export const COLORS18 = ["#1d1714", "#3b2a1f", "#6b4226", "#a8743f", "#d8b46a", "#c9c9c9", "#9b2f2f", "#2f4f9b", "#2f7a52", "#7a3f9b", "#f28ab8",
  "#c8701e", "#1f8f8f", "#ece6da", "#6fb6e8", "#6a1f3a", "#8fcf6a", "#b49ae0"];
export const COLOR_NAMES = [["Hitam", "Black"], ["Cokelat tua", "Dark brown"], ["Cokelat", "Brown"], ["Cokelat muda", "Light brown"], ["Pirang", "Blonde"], ["Perak", "Silver"],
  ["Merah", "Red"], ["Biru", "Blue"], ["Hijau", "Green"], ["Ungu", "Purple"], ["Merah muda", "Pink"], ["Tembaga", "Copper"], ["Toska", "Teal"], ["Putih", "Platinum"],
  ["Biru langit", "Sky blue"], ["Merah anggur", "Wine"], ["Hijau muda", "Lime"], ["Lavender", "Lavender"]];
export const EYE_COLORS = COLORS18;
// eye colours picked before the shared palette (10 colours) -> their place in the 18
const OLD_EYE = [2, 7, 8, 5, 6, 9, 11, 12, 10, 5];
export function migrateEye(look) { if (look && look.eyeColor != null && look.eyePal !== 2) { look.eyeColor = OLD_EYE[look.eyeColor] ?? 2; look.eyePal = 2; } return look; }

function styledEye(x, S, female, iris, dark) {
  const ew = (female ? 76 : 72) * S.w, eh = 80 * S.h;
  const T = -eh * 0.72, B = eh * 0.6, oy = -S.tilt * 80 * 0.55;            // top, bottom, outer corner height
  const I = [-ew, eh * 0.04], O = [ew * 1.02, oy];
  const c1 = [-ew * 0.58, T * (0.85 + 0.45 * S.top) * (1 - 0.25 * S.sharp)], c2 = [ew * (0.35 + 0.2 * S.sharp), T * (1.0 + 0.15 * S.top) + oy * 0.5];
  const c3 = [ew * 0.55, B * 0.95 + oy * 0.3], c4 = [-ew * 0.5, B * 1.0];
  const almond = () => { x.beginPath(); x.moveTo(...I); x.bezierCurveTo(...c1, ...c2, ...O); x.bezierCurveTo(...c3, ...c4, ...I); x.closePath(); };
  // a soft shadow of the socket
  const sg = x.createRadialGradient(0, T * 0.6, 4, 0, T * 0.4, ew * 1.5);
  sg.addColorStop(0, "rgba(120,60,50,.2)"); sg.addColorStop(1, "rgba(120,60,50,0)");
  x.fillStyle = sg; x.fillRect(-ew * 1.6, -eh * 1.9, ew * 3.2, eh * 2.8);
  x.save(); almond(); x.clip();
  x.fillStyle = "#f6f1ec"; x.fillRect(-ew * 1.3, -eh * 1.4, ew * 2.6, eh * 2.8);
  // the iris: a tall oval sitting on the lower lid, its top under the upper lid
  const ic = new THREE.Color(iris), rx = ew * 0.58 * S.iris, ry = rx * 1.14;
  const icx = -ew * 0.04, icy = B * 1.0 - ry * (1 - S.lid * 0.5);   // the iris rests on the lower lid; its top tucks under the upper lid
  const hex = c => "#" + c.getHexString();
  const g = x.createLinearGradient(0, icy - ry, 0, icy + ry);
  g.addColorStop(0, hex(ic.clone().multiplyScalar(0.25))); g.addColorStop(0.42, hex(ic.clone().multiplyScalar(0.62)));
  g.addColorStop(0.8, hex(ic)); g.addColorStop(1, hex(ic.clone().lerp(new THREE.Color("#fff2dc"), 0.35)));
  x.fillStyle = g; x.beginPath(); x.ellipse(icx, icy, rx, ry, 0, 0, Math.PI * 2); x.fill();
  const rg = x.createRadialGradient(icx, icy + ry * 0.45, 2, icx, icy + ry * 0.45, rx * 0.9);   // glow in the lower iris
  rg.addColorStop(0, "rgba(255,240,210,.35)"); rg.addColorStop(1, "rgba(255,240,210,0)");
  x.fillStyle = rg; x.beginPath(); x.ellipse(icx, icy, rx, ry, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = hex(ic.clone().multiplyScalar(0.3)); x.lineWidth = 3; x.beginPath(); x.ellipse(icx, icy, rx, ry, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = hex(ic.clone().multiplyScalar(0.12)); x.beginPath(); x.ellipse(icx, icy - ry * 0.05, rx * 0.4, ry * 0.46, 0, 0, Math.PI * 2); x.fill();
  // shadow of the upper lid across the eye
  const lg = x.createLinearGradient(0, T, 0, T + eh * 0.55);
  lg.addColorStop(0, "rgba(40,20,15,.55)"); lg.addColorStop(1, "rgba(40,20,15,0)");
  x.fillStyle = lg; x.fillRect(-ew * 1.3, T - 6, ew * 2.6, eh * 0.7);
  // shines
  x.fillStyle = "rgba(255,255,255,.96)";
  x.beginPath(); x.ellipse(icx - rx * 0.42, icy - ry * 0.3, rx * 0.26 * S.hl, ry * 0.24 * S.hl, -0.3, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(255,255,255,.7)";
  x.beginPath(); x.arc(icx + rx * 0.35, icy + ry * 0.42, rx * 0.1 * S.hl, 0, Math.PI * 2); x.fill();
  if (female) { x.fillStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.arc(icx + rx * 0.1, icy - ry * 0.55, rx * 0.07 * S.hl, 0, Math.PI * 2); x.fill(); }
  x.restore();
  // the upper lash line: thick, heaviest towards the outer corner, ending in a flick (wing)
  const lw = 11 * S.lash, W = [O[0] + ew * S.wing * 0.55, O[1] - eh * S.wing * 0.38];
  x.fillStyle = dark; x.beginPath();
  x.moveTo(I[0] - 2, I[1] + 2);
  x.bezierCurveTo(c1[0], c1[1] - lw * 0.6, c2[0], c2[1] - lw * 1.1, O[0], O[1] - lw * 0.9);
  x.lineTo(W[0], W[1]);
  x.lineTo(O[0] - ew * 0.04, O[1] + lw * 0.4);
  x.bezierCurveTo(c2[0], c2[1] + lw * 0.55, c1[0], c1[1] + lw * 0.45, I[0] + 4, I[1] + 3);
  x.closePath(); x.fill();
  // little lashes at the outer corner (girls)
  const bz = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
  for (let i = 0; i < S.lashes; i++) {                     // curved, tapering lashes sweeping out from the outer part of the lid
    const t = 0.66 + i * 0.13, px = bz(t, I[0], c1[0], c2[0], O[0]), py = bz(t, I[1], c1[1], c2[1], O[1]) - lw * 0.7;
    const len = 16 + i * 5, ex = px + len * 0.85, ey = py - len * 0.75;
    x.beginPath(); x.moveTo(px - 5, py + 2); x.quadraticCurveTo(px + len * 0.2, py - len * 0.55, ex, ey); x.quadraticCurveTo(px + len * 0.45, py - len * 0.25, px + 5, py + 3); x.closePath(); x.fill();
  }
  // lower lid: a faint line towards the outer corner
  x.strokeStyle = `rgba(90,45,30,${0.3 + 0.4 * S.lower})`; x.lineWidth = 3; x.lineCap = "round";
  x.beginPath(); x.moveTo(-ew * 0.25, B * 0.93); x.bezierCurveTo(ew * 0.2, B * 0.96, ew * 0.7, B * 0.62 + oy * 0.3, O[0] - 4, O[1] + 4); x.stroke();
  // crease line(s) above the eye
  for (let k = 0; k < S.crease; k++) {
    x.strokeStyle = `rgba(110,55,40,${0.38 - k * 0.12})`; x.lineWidth = 3;
    const d = 10 + k * 9;
    x.beginPath(); x.moveTo(-ew * 0.55, c1[1] * 0.85 - d); x.bezierCurveTo(-ew * 0.1, c1[1] - d - 6, ew * 0.5, c2[1] - d, O[0] - ew * 0.05, O[1] - d * 0.7 - 4); x.stroke();
  }
}

// ---------------------------------------------------------------- painted face
const FACE_PHI = 1.0, FACE_T0 = 0.3 * Math.PI, FACE_T1 = 0.8 * Math.PI;
const faceCache = new Map();
// style: { ew, eh, tilt, brow, mouth, closed, lid } ; iris colour ; female
function faceTex(P, iris, female, skin) {
  const G = female ? "f" : "m", FKEYS = ["eyeSize", "eyeY", "eyeGap", "mouthY", "eyeW", "eyeH", "eyeTilt", "browY", "browSize", "browTilt", "browThick", "noseY", "noseSize", "mouthW", "mouthSize", "blush"];
  const FT = FKEYS.map(k => tune(G, k, /Y$|Tilt$/.test(k) ? 0 : 1));
  const [fEye, fEyeY, fGap, fMouthY, fEyeW, fEyeH, fTilt, fBrowY, fBrowS, fBrowT, fBrowK, fNoseY, fNoseS, fMouthW, fMouthS, fBlush] = FT;
  const key = JSON.stringify([P, iris, female, skin, FT]);
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d");
  // the patch covers yaw -1..1 rad and the band of the head from 0.3 to 0.8 of the way down
  const U = yaw => S / 2 + (yaw / FACE_PHI) * (S / 2), Vv = t => (t - FACE_T0) / (FACE_T1 - FACE_T0) * S;
  const eyeT = 0.552 * Math.PI, eyeY = Vv(eyeT) - FT[1] * 400, dark = "#2a160e";   // Character Studio: eye height, size, gap, mouth height
  // Ragnarok eyes: big dark irises half covered by a heavy upper lid, little white showing,
  // a soft lid shadow, one shine, a faint lower lid; brows are thin and mostly hidden by the fringe
  const ew = (female ? 74 : 70) * (P.ew || 1) * fEye * fEyeW, eh = (female ? 98 : 90) * Math.min(1.15, P.eh || 1) * fEye * fEyeH;
  const skinC = new THREE.Color(skin), shade = "#" + skinC.clone().multiplyScalar(0.72).getHexString();
  [-1, 1].forEach(s => {
    const cx = U(s * 0.44 * FT[2]), cy = eyeY;
    x.save(); x.translate(cx, cy); x.scale(s, 1);        // draw the right eye, mirror for the left (outer corner = +x)
    x.rotate(-(P.tilt || 0) * 0.5 - fTilt);
    if (P.closed) {
      x.strokeStyle = dark; x.lineWidth = 9; x.lineCap = "round";
      x.beginPath(); x.moveTo(-ew * 0.9, -4); x.quadraticCurveTo(0, 14, ew * 0.95, -6); x.stroke();
      x.restore(); return;
    }
    if (P.eyeStyle != null) { x.scale(fEye * fEyeW, fEye * fEyeH); styledEye(x, (female ? EYE_SHAPES.f : EYE_SHAPES.m)[P.eyeStyle] || EYE_SHAPES.m[0], female, iris, dark); }
    else {
    // soft shadow of the eye socket under the brow
    const sg = x.createRadialGradient(0, -eh * 0.5, 4, 0, -eh * 0.4, ew * 1.5);
    sg.addColorStop(0, "rgba(120,60,50,.22)"); sg.addColorStop(1, "rgba(120,60,50,0)");
    x.fillStyle = sg; x.fillRect(-ew * 1.6, -eh * 1.8, ew * 3.2, eh * 2.6);
    // almond: flatter top lid line, rounder bottom
    const top = -eh * (0.7 - (P.lid ? 0.2 : 0)), bot = eh * 0.62;
    const almond = () => { x.beginPath(); x.moveTo(-ew, eh * 0.02); x.quadraticCurveTo(-ew * 0.35, top * 1.35, ew * 0.25, top); x.quadraticCurveTo(ew * 0.8, top * 0.85, ew * 1.02, -eh * 0.05); x.quadraticCurveTo(ew * 0.6, bot * 1.15, 0, bot); x.quadraticCurveTo(-ew * 0.75, bot * 0.95, -ew, eh * 0.02); x.closePath(); };
    x.save(); almond(); x.clip();
    x.fillStyle = "#f3ece6"; x.fillRect(-ew * 1.2, -eh * 1.2, ew * 2.4, eh * 2.4);
    const ic = new THREE.Color(iris), irx = ew * 0.56, iry = eh * 0.78, icy = eh * 0.12;
    const g = x.createLinearGradient(0, icy - iry, 0, icy + iry);
    g.addColorStop(0, "#" + ic.clone().multiplyScalar(0.22).getHexString());
    g.addColorStop(0.45, "#" + ic.clone().multiplyScalar(0.55).getHexString());
    g.addColorStop(0.85, "#" + ic.getHexString());
    g.addColorStop(1, "#" + ic.clone().lerp(new THREE.Color("#ffe6c8"), 0.3).getHexString());
    x.fillStyle = g; x.beginPath(); x.ellipse(-ew * 0.05, icy, irx, iry, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#" + ic.clone().multiplyScalar(0.15).getHexString();
    x.beginPath(); x.ellipse(-ew * 0.05, icy - eh * 0.05, irx * 0.42, iry * 0.5, 0, 0, Math.PI * 2); x.fill();
    // shadow the upper lid casts across the eye
    const lg = x.createLinearGradient(0, top, 0, top + eh * 0.55);
    lg.addColorStop(0, "rgba(40,20,15,.42)"); lg.addColorStop(1, "rgba(40,20,15,0)");
    x.fillStyle = lg; x.fillRect(-ew * 1.2, top - 4, ew * 2.4, eh * 0.6);
    // shines
    x.fillStyle = "rgba(255,255,255,.95)";
    x.beginPath(); x.ellipse(-ew * 0.26, icy - eh * 0.12, ew * 0.13, eh * 0.15, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "rgba(255,255,255,.55)";
    x.beginPath(); x.ellipse(ew * 0.12, icy + eh * 0.4, ew * 0.07, eh * 0.06, 0, 0, Math.PI * 2); x.fill();
    x.restore();
    // heavy upper lid line, thickest towards the outer corner
    x.fillStyle = dark;
    x.beginPath();
    x.moveTo(-ew * 1.04, eh * 0.06);
    x.quadraticCurveTo(-ew * 0.35, top * 1.38 - 6, ew * 0.25, top - 5);
    x.quadraticCurveTo(ew * 0.85, top * 0.9 - 7, ew * 1.16, -eh * 0.02 + (female ? -4 : 2));
    x.lineTo(ew * 1.0, eh * 0.06);
    x.quadraticCurveTo(ew * 0.8, top * 0.85 + 8, ew * 0.25, top + 7);
    x.quadraticCurveTo(-ew * 0.35, top * 1.32 + 6, -ew * 0.92, eh * 0.1);
    x.closePath(); x.fill();
    if (female) { x.beginPath(); x.moveTo(ew * 0.95, -eh * 0.1); x.quadraticCurveTo(ew * 1.25, -eh * 0.25, ew * 1.35, -eh * 0.5); x.quadraticCurveTo(ew * 1.15, -eh * 0.2, ew * 0.9, eh * 0.02); x.fill(); }
    // faint lower lid and the crease above the eye
    x.strokeStyle = "rgba(90,45,30,.55)"; x.lineWidth = 3; x.lineCap = "round";
    x.beginPath(); x.moveTo(-ew * 0.5, bot * 0.98); x.quadraticCurveTo(ew * 0.4, bot * 1.05, ew * 0.95, eh * 0.1); x.stroke();
    x.strokeStyle = "rgba(110,55,40,.35)"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(-ew * 0.6, top * 1.6 - 6); x.quadraticCurveTo(ew * 0.3, top * 1.75 - 10, ew * 0.95, top * 0.9 - 8); x.stroke();
    }
    x.restore();
    // brow: a thin soft stroke
    x.save(); x.translate(U(s * 0.44 * FT[2]), eyeY - eh * 1.25 - (female ? 16 : 10) - (P.brow > 0 ? 6 : 0) - fBrowY * 400); x.scale(s * fBrowS, fBrowS); x.rotate(-(P.brow || 0) * 0.7 + (female ? -0.06 : 0.04) - fBrowT);
    x.strokeStyle = "rgba(55,32,22,.8)"; x.lineWidth = (female ? 4 : 6) * fBrowK / fBrowS; x.lineCap = "round";
    x.beginPath(); x.moveTo(-ew * 0.8, 4); x.quadraticCurveTo(0, -8, ew * 0.95, 2); x.stroke();
    x.restore();
  });
  // nose: a little shadow tick; mouth
  const noseY = Vv(0.6 * Math.PI) - fNoseY * 400;
  { const ng = x.createRadialGradient(S / 2 + 6, noseY, 1, S / 2 + 6, noseY, 14 * fNoseS); ng.addColorStop(0, "rgba(150,70,50,.45)"); ng.addColorStop(1, "rgba(150,70,50,0)"); x.fillStyle = ng; x.fillRect(S / 2 - 12 * fNoseS, noseY - 16 * fNoseS, 36 * fNoseS, 32 * fNoseS); }
  const my = Vv(0.655 * Math.PI) - FT[3] * 400;
  x.strokeStyle = "rgba(90,35,25,.85)"; x.lineWidth = 4; x.lineCap = "round";
  x.save(); x.translate(S / 2, my); x.scale(fMouthW * fMouthS, fMouthS); x.translate(-S / 2, -my);   // Character Studio: mouth width and size
  if (P.mouth === "smile") { x.beginPath(); x.arc(S / 2, my - 8, 11, Math.PI * 0.25, Math.PI * 0.75); x.stroke(); }
  else if (P.mouth === "open") { x.fillStyle = "#8a2e2e"; x.beginPath(); x.moveTo(S / 2 - 16, my - 4); x.quadraticCurveTo(S / 2, my + 18, S / 2 + 16, my - 4); x.closePath(); x.fill(); }
  else { x.beginPath(); x.moveTo(S / 2 - 8, my); x.quadraticCurveTo(S / 2, my + 2, S / 2 + 8, my - 1); x.stroke(); }
  x.restore();
  { [-1, 1].forEach(s => { const g2 = x.createRadialGradient(U(s * 0.5), Vv(0.6 * Math.PI), 2, U(s * 0.5), Vv(0.6 * Math.PI), 34); g2.addColorStop(0, female ? `rgba(240,120,120,${0.4 * fBlush})` : `rgba(220,120,100,${0.18 * fBlush})`); g2.addColorStop(1, "rgba(240,120,120,0)"); x.fillStyle = g2; x.fillRect(U(s * 0.5) - 40, Vv(0.6 * Math.PI) - 40, 80, 80); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(key, t);
  return t;
}
export function faceMesh(R, P, iris, female, skin) {
  const g = new THREE.SphereGeometry(R * 1.006, 40, 32, Math.PI / 2 - FACE_PHI, FACE_PHI * 2, FACE_T0, FACE_T1 - FACE_T0);
  shapeGeo(g, R);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: faceTex(P, iris, female, skin), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2;
  return m;
}

// ---------------------------------------------------------------- hair
const DEG = Math.PI / 180;
const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- hair
// Every style is ONE smooth hair mass over the skull whose lower edge is cut into pointed locks
// (bangs in front, short locks over the ears, longer ones at the nape), like Ragnarok hair.
// Long styles add a smooth fall of hair down the back; tails, buns, braids and spikes attach to the mass.
//   front/side/back: how low the edge comes (pitch in degrees) in front, over the ears and at the nape
//   fw: half-width of the fringe (deg of yaw); n: number of locks around the head; lock: lock length (deg)
//   vol: how far the hair stands off the skull; part: [yaw, rise] a parting; tilt: bangs lower on one side
//   fall: { len, from, to, flare } hair hanging down the back (yaw range in degrees)
const H = (o) => ({ front: 4, side: -6, back: -42, fw: 42, n: 20, lock: 10, vol: 1.1, ...o });
export const HAIR_SPEC = [
  /* 0 Pendek  */ H({ front: 6, side: -4, back: -40, lock: 9 }),
  /* 1 Jabrik  */ H({ front: 4, side: -6, back: -36, n: 16, lock: 18, vol: 1.18, sw: 0.16, spikes: [[180, 34, 0.187], [150, 36, 0.18], [210, 36, 0.18], [120, 24, 0.158], [240, 24, 0.158], [165, 56, 0.158], [195, 56, 0.158], [135, 52, 0.144], [225, 52, 0.144], [95, 12, 0.144], [265, 12, 0.144], [80, 34, 0.13], [280, 34, 0.13], [180, 9, 0.144], [155, 6, 0.13], [205, 6, 0.13], [110, 49, 0.13], [250, 49, 0.13], [60, 56, 0.122], [300, 56, 0.122], [-25, 64, 0.115], [25, 64, 0.115], [0, 72, 0.108], [40, 44, 0.115], [-40, 44, 0.115]], bangs: [[-28, 0.13], [-8, 0.15], [12, 0.14], [32, 0.12], [-48, 0.1], [50, 0.1]] }),
  /* 2 Poni    */ H({ front: -4, side: -12, back: -46, n: 24, lock: 8, fw: 48 }),
  /* 3 Panjang */ H({ front: 2, side: -14, back: -38, fall: { len: 0.62, from: 62, to: 298, flare: 0.25, pitch: -18 } }),
  /* 4 Kuncir  */ H({ front: 6, side: -2, back: -28, lock: 6, tail: [{ at: [180, 30], len: 0.46, w: 0.09, dir: [0, -0.55, -1] }] }),
  /* 5 Sanggul */ H({ front: 2, side: -4, back: -30, lock: 9, tilt: 10, bun: [[180, 44, 0.165]], bunRoll: 1, sideLocks: [[72, 0.34], [-72, 0.34]] }),
  /* 6 Kepang  */ H({ front: 4, side: -8, back: -36, lock: 7, braids: [[100, -8], [-100, -8]] }),
  /* 7 Ikal    */ H({ front: 2, side: -16, back: -48, vol: 1.17, n: 18, lock: 13, curls: 1 }),
  /* 8 Belah Tengah */ H({ front: -2, side: -18, back: -44, part: [0, 22], fall: { len: 0.16, from: 60, to: 300, flare: 0.15, pitch: -20 } }),
  /* 9 Cepak   */ H({ front: 24, side: 6, back: -38, vol: 1.035, n: 40, lock: 2 }),
  /* 10 Mohawk */ H({ front: 24, side: 8, back: -36, vol: 1.03, n: 40, lock: 2, mohawk: 1 }),
  /* 11 Belah Samping */ H({ front: 0, side: -8, back: -42, part: [36, 18], tilt: -10 }),
  /* 12 Bob    */ H({ front: -2, side: -40, back: -50, fw: 34, n: 26, lock: 6, vol: 1.14 }),
  /* 13 Kuncir Dua */ H({ front: 4, side: -4, back: -32, lock: 7, tail: [{ at: [122, 28], len: 0.42, w: 0.08, dir: [0.65, -0.9, -0.35] }, { at: [-122, 28], len: 0.42, w: 0.08, dir: [-0.65, -0.9, -0.35] }] }),
  /* 14 Sanggul Dua */ H({ front: 4, side: -4, back: -34, lock: 7, bun: [[138, 56, 0.1], [-138, 56, 0.1]] }),
  /* 15 Gondrong */ H({ front: -8, side: -22, back: -48, n: 15, lock: 15, vol: 1.13, fall: { len: 0.22, from: 70, to: 290, flare: 0.3, pitch: -24, lock: 0.45 } }),
  /* 16 Afro   */ H({ front: 20, side: -10, back: -40, afro: 1 }),
  /* 17 Kuncir Samping */ H({ front: 4, side: -4, back: -32, tilt: 8, lock: 7, tail: [{ at: [102, 22], len: 0.46, w: 0.085, dir: [0.45, -1, -0.15] }] }),
  /* 18 Pangeran */ H({ front: -10, side: -22, back: -46, part: [-38, 20], tilt: 14, n: 16, lock: 12, fall: { len: 0.14, from: 65, to: 295, flare: 0.2, pitch: -22 } }),
];

// lower edge of the hair mass at a yaw (radians, 0 = front)
function edgeAt(sp, yaw) {
  const d = Math.atan2(Math.sin(yaw), Math.cos(yaw)) / DEG, a = Math.abs(d);
  let L = a < sp.fw ? sp.front : a < 90 ? sp.front + (sp.side - sp.front) * sm((a - sp.fw) / (90 - sp.fw)) : sp.side + (sp.back - sp.side) * sm((a - 90) / 60);
  if (sp.tilt && a < sp.fw + 20) L += sp.tilt * (d / sp.fw) * (1 - sm((a - sp.fw) / 20));
  if (sp.part) L += sp.part[1] * Math.exp(-(((d - sp.part[0]) / 13) ** 2));
  return L;
}
// the lock pattern: 0 between locks, 1 at a lock tip; each lock a little different in length
function lockAt(sp, yaw) {
  const k = (yaw - (sp.part ? sp.part[0] * DEG : 0)) * sp.n / (Math.PI * 2), i = Math.round(k);
  const w = 0.5 + 0.5 * Math.cos((k - i) * Math.PI * 2);
  return { tip: Math.pow(w, 1.6) * (0.65 + 0.7 * hash(i + sp.n)), w };
}
function shellGeo(sp, R) {
  const g = new THREE.SphereGeometry(1, 72, 44), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const yaw = Math.atan2(v.x, v.z), pitch = Math.asin(Math.max(-1, Math.min(1, v.y)));
    const lk = lockAt(sp, yaw), fr = Math.max(0, Math.cos(yaw)) ** 2, base = edgeAt(sp, yaw);
    // bang locks: long and pointed, but their tips stop just above the eyes
    const lockLen = sp.lock * (1 - fr) + Math.min(sp.lock * 1.5, Math.max(3, base + 9)) * fr / 1.35;
    const edge = (base - lockLen * lk.tip) * DEG;
    const pp = edge + (pitch + Math.PI / 2) / Math.PI * (Math.PI / 2 - edge);          // spread the sphere from the edge to the crown
    const near = sm((pp - edge) / (32 * DEG));                                         // 0 at the edge -> 1 higher up
    let r = 1.012 + (sp.vol - 1.012) * near;                                           // lock tips lie against the head
    r *= 1 + 0.06 * (lk.w - 0.5) * (1 - near * 0.5);                                  // each lock is a soft rounded ridge
    r *= 1 + 0.04 * sm(Math.sin(pp) * 1.4) * (Math.cos(yaw) < 0 ? 1.2 : 0.6);          // fuller crown and back
    if (sp.curls) r *= 1 + 0.04 * Math.sin(yaw * 7) * Math.sin(pp * 9);
    const q = headShape(dirOf(yaw, pp).multiplyScalar(R * r), R);
    p.setXYZ(i, q.x, q.y, q.z);
    uv.setXY(i, uv.getX(i) * 4, uv.getY(i));
  }
  g.computeVertexNormals();
  return g;
}
// hair hanging down the back (and sides) from the hair mass, its bottom edge cut into locks
function fallGeo(sp, R) {
  const f = sp.fall, US = 48, VS = 18, pos = [], uvs = [], idx = [];
  for (let i = 0; i <= US; i++) {
    const yaw = (f.from + (f.to - f.from) * i / US) * DEG;
    const lk = lockAt({ ...sp, n: sp.n * 0.8 }, yaw), vmax = 1 - (f.lock ?? 0.25) * (1 - lk.tip);
    const top = headShape(dirOf(yaw, f.pitch * DEG).multiplyScalar(R * sp.vol * 0.99), R);
    const hr = Math.hypot(top.x, top.z), side = Math.abs(Math.sin(yaw));
    for (let j = 0; j <= VS; j++) {
      const t = (j / VS) * vmax;
      const rr = hr * (1 + f.flare * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) - 0.12 * t * t) * (1 + 0.03 * (lk.w - 0.5));
      const y = top.y - f.len * t - side * 0.04 * t;
      pos.push(Math.sin(yaw) * rr, y, Math.cos(yaw) * rr + (Math.cos(yaw) < 0 ? -0.02 * t : 0));
      uvs.push(i / US * 4, 0.82 - t * 0.7);
    }
  }
  for (let i = 0; i < US; i++) for (let j = 0; j < VS; j++) { const a = i * (VS + 1) + j, b = a + VS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const hairMats = new Map();
function hairMat(color, kind) {
  const k = color + kind;
  if (!hairMats.has(k)) {
    const c = new THREE.Color(color).multiplyScalar(1.2), hsl = {}; c.getHSL(hsl, THREE.SRGBColorSpace); if (hsl.l < 0.13) c.setHSL(hsl.h, hsl.s, 0.13, THREE.SRGBColorSpace);
    hairMats.set(k, paint("#" + c.getHexString(), { kind: kind === "lock" ? "hairU" : "hair", side: kind === "shell" ? THREE.DoubleSide : THREE.FrontSide }));
  }
  return hairMats.get(k);
}
export function animeHair(head, style, color, R) {
  const g = new THREE.Group(); head.add(g);
  const sp = HAIR_SPEC[style] || HAIR_SPEC[0];
  const shellM = hairMat(color, "shell"), lockM = hairMat(color, "lock"), ballM = hairMat(color, "ball");
  if (sp.afro) {
    const a = new THREE.SphereGeometry(R * 1.38, 40, 30), p = a.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.clone().normalize(); v.multiplyScalar(1 + 0.05 * Math.sin(d.x * 9) * Math.sin(d.y * 9) * Math.sin(d.z * 9 + 1)); p.setXYZ(i, v.x, v.y, v.z); }
    a.computeVertexNormals();
    const m = piece(a, ballM, 0.012); m.position.set(0, R * 0.35, -R * 0.15); m.scale.set(1, 0.95, 0.95); g.add(m);
  }
  g.add(piece(shellGeo(sp, R), shellM, 0.009));
  if (sp.fall) g.add(piece(fallGeo(sp, R), shellM, 0.008));
  for (const [y, p, len] of sp.spikes || []) {                  // spikes grow out of the mass, bases buried in it
    const d = dirOf(y * DEG, p * DEG), back = dirOf(y * DEG, (p - 25) * DEG);
    const a = headShape(d.clone().multiplyScalar(R * 0.92), R), b = headShape(d.clone().multiplyScalar(R * (sp.vol + 0.02)), R);
    const c = b.clone().addScaledVector(d, len * 0.5).addScaledVector(back, len * 0.25), e = b.clone().addScaledVector(d, len * 0.75).addScaledVector(back, len * 0.6);
    g.add(piece(taper([a, b, c, e], sp.sw || 0.085, 0.006, 12, 16, 0.1), lockM, 0.008));
  }
  if (sp.mohawk) for (let i = 0; i < 6; i++) {
    const pitch = (78 - i * 24) * DEG, d = dirOf(Math.PI, pitch), up = new THREE.Vector3(0, 1, 0);
    const a = headShape(dirOf(Math.PI, pitch).multiplyScalar(R * 0.95), R);
    const e = a.clone().addScaledVector(d, R * 0.55 - Math.abs(i - 1.5) * 0.02).addScaledVector(up, 0.04);
    g.add(piece(taper([a, a.clone().lerp(e, 0.5), e], 0.08, 0.008, 12, 12, 0.15), lockM, 0.008));
  }
  for (const t of sp.tail || []) {
    const base = headShape(dirOf(t.at[0] * DEG, t.at[1] * DEG).multiplyScalar(R * sp.vol * 0.98), R), d = new THREE.Vector3(...t.dir).normalize();
    const pts = [base.clone().addScaledVector(d, -0.03), base.clone().addScaledVector(d, t.len * 0.3), base.clone().addScaledVector(d, t.len * 0.65).add(new THREE.Vector3(0, -t.len * 0.15, 0)), base.clone().addScaledVector(d, t.len).add(new THREE.Vector3(0, -t.len * 0.4, 0))];
    g.add(piece(taper(pts, t.w * 1.15, t.w * 0.12, 14, 24, 0.4), lockM, 0.008));
    const tie = piece(new THREE.TorusGeometry(t.w * 0.75, t.w * 0.28, 10, 18), paint("#b8322a"), 0.006);
    tie.position.copy(base.clone().addScaledVector(d, t.len * 0.08)); tie.lookAt(base.clone().addScaledVector(d, 1)); g.add(tie);
  }
  for (const [y, p, r] of sp.bun || []) {
    const b = piece(new THREE.SphereGeometry(r, 24, 18), ballM, 0.008);
    const at = headShape(dirOf(y * DEG, p * DEG).multiplyScalar(R * (sp.vol + 0.04)), R);
    b.position.copy(at); b.scale.set(1, 0.92, 1); g.add(b);
    if (sp.bunRoll) for (let k = 0; k < 5; k++) {                // the bun is hair rolled round: soft lobes on its surface
      const a = k / 5 * Math.PI * 2, lobe = piece(new THREE.SphereGeometry(r * 0.55, 18, 14), ballM, 0.007);
      lobe.position.copy(at).add(new THREE.Vector3(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.55, -r * 0.18)); lobe.scale.set(1.1, 0.8, 0.8); g.add(lobe);
    }
  }
  for (const [y, len] of sp.bangs || []) {                       // spiky bangs pointing down over the forehead
    const d = dirOf(y * DEG, 38 * DEG), a = headShape(d.clone().multiplyScalar(R * 0.98), R);
    const down = new THREE.Vector3(Math.sin(y * DEG) * 0.25, -1, 0.55).normalize();
    const b = a.clone().addScaledVector(d, 0.05), c = b.clone().addScaledVector(down, len * 0.55).addScaledVector(d, 0.02), e = b.clone().addScaledVector(down, len);
    g.add(piece(taper([a, b, c, e], 0.075, 0.005, 12, 14, 0.1), lockM, 0.008));
  }
  for (const [y, len] of sp.sideLocks || []) {                   // long locks framing the face, down past the jaw
    const a = headShape(dirOf(y * DEG, 10 * DEG).multiplyScalar(R * (sp.vol + 0.01)), R), sd = Math.sign(y);
    const pts = [a, a.clone().add(new THREE.Vector3(sd * 0.012, -len * 0.35, 0.02)), a.clone().add(new THREE.Vector3(sd * 0.008, -len * 0.7, 0.03)), a.clone().add(new THREE.Vector3(-sd * 0.01, -len, 0.035))];
    g.add(piece(taper(pts, 0.05, 0.006, 12, 18, 0.2), lockM, 0.008));
  }
  for (const [y, p] of sp.braids || []) {                        // a braid: a smooth rope of tapering lobes
    const base = headShape(dirOf(y * DEG, p * DEG).multiplyScalar(R * sp.vol), R), sd = Math.sign(y);
    for (let i = 0; i < 6; i++) {
      const b = piece(new THREE.SphereGeometry(0.052 - i * 0.004, 16, 12), ballM, 0.007);
      b.position.copy(base).add(new THREE.Vector3(sd * 0.012 * i, -0.04 - i * 0.07, -0.02 + i * 0.008)); b.scale.set(1, 1.3, 0.9); g.add(b);
    }
  }
  return g;
}
