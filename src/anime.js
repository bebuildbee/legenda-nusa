// Anime heads for players and NPCs: a head with a narrow chin, a painted anime face (eyes, brows, mouth)
// that sits exactly on the head, and hair built from tapered strands with a streaked, shiny texture.
import * as THREE from "./lib/three.min.js";
import { piece, taper } from "./creatures.js";

const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1);
grad.magFilter = grad.minFilter = THREE.NearestFilter; grad.needsUpdate = true;

// ---------------------------------------------------------------- head shape
// anime proportions: round skull, flatter face, the lower half narrowing to a soft pointed chin
export function headShape(p, R) {
  const l = p.length() || 1, dx = p.x / l, dy = p.y / l, dz = p.z / l;
  let x = p.x, y = p.y, z = p.z;
  if (dy < 0) {
    const t = Math.pow(-dy, 1.3);
    x *= 1 - 0.3 * t;
    z *= 1 - 0.18 * t;
    z += R * 0.1 * t * Math.max(0, dz);              // chin comes forward a little
    y *= 1 + 0.12 * t;                               // and a bit lower: a longer face
  }
  if (dz < -0.2) z *= 1.05;                          // fuller back of the head
  if (dz > 0.55 && dy > -0.3) z -= R * 0.05 * (dz - 0.55);   // flatter face
  if (Math.abs(dx) > 0.75 && dy > -0.2) x *= 0.97;
  p.set(x, y * 1.02, z * 0.97);
  return p;
}
function shapeGeo(g, R) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); headShape(v, R); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export function headGeo(R) { return shapeGeo(new THREE.SphereGeometry(R, 32, 24), R); }

// ---------------------------------------------------------------- painted face
const FACE_PHI = 1.0, FACE_T0 = 0.3 * Math.PI, FACE_T1 = 0.8 * Math.PI;
const faceCache = new Map();
// style: { ew, eh, tilt, brow, mouth, closed, lid } ; iris colour ; female
function faceTex(P, iris, female, skin) {
  const key = JSON.stringify([P, iris, female, skin]);
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d");
  // the patch covers yaw -1..1 rad and the band of the head from 0.3 to 0.8 of the way down
  const U = yaw => S / 2 + (yaw / FACE_PHI) * (S / 2), Vv = t => (t - FACE_T0) / (FACE_T1 - FACE_T0) * S;
  const eyeT = 0.535 * Math.PI, eyeY = Vv(eyeT), dark = "#1d120c";
  const ew = (female ? 54 : 50) * (P.ew || 1), eh = (female ? 70 : 62) * Math.min(1.2, P.eh || 1) / 1.1;
  [-1, 1].forEach(s => {
    const cx = U(s * 0.36), cy = eyeY;
    x.save(); x.translate(cx, cy); x.rotate(-s * (P.tilt || 0) * 0.6);
    if (P.closed) {                                      // ^ ^
      x.strokeStyle = dark; x.lineWidth = 9; x.lineCap = "round";
      x.beginPath(); x.arc(0, 12, ew * 0.75, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
      x.restore(); return;
    }
    // white of the eye: flat-topped, rounded at the bottom
    x.fillStyle = "#ffffff";
    x.beginPath(); x.ellipse(0, 4, ew, eh * 0.86, 0, 0, Math.PI * 2); x.fill();
    // iris: tall, dark at the top fading lighter at the bottom
    const g = x.createLinearGradient(0, -eh * 0.7, 0, eh * 0.8);
    const ic = new THREE.Color(iris);
    g.addColorStop(0, "#" + ic.clone().multiplyScalar(0.35).getHexString());
    g.addColorStop(0.55, "#" + ic.getHexString());
    g.addColorStop(1, "#" + ic.clone().lerp(new THREE.Color("#ffffff"), 0.35).getHexString());
    x.fillStyle = g;
    x.beginPath(); x.ellipse(s * 2, 8, ew * 0.72, eh * 0.8, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#" + ic.clone().multiplyScalar(0.25).getHexString();
    x.beginPath(); x.ellipse(s * 2, 4, ew * 0.34, eh * 0.42, 0, 0, Math.PI * 2); x.fill();
    // a soft ring and the two shines
    x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 3; x.beginPath(); x.ellipse(s * 2, 8, ew * 0.72, eh * 0.8, 0, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#ffffff";
    x.beginPath(); x.ellipse(-s * ew * 0.28 - 4, -eh * 0.28, ew * 0.26, eh * 0.22, -0.4, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(s * ew * 0.3, eh * 0.45, ew * 0.11, eh * 0.09, 0, 0, Math.PI * 2); x.fill();
    // heavy upper lash line that flicks out at the outer corner
    x.fillStyle = dark;
    x.beginPath();
    x.moveTo(-s * ew * 1.08, -eh * 0.2);
    x.quadraticCurveTo(0, -eh * 1.12, s * ew * 1.12, -eh * 0.42);
    x.lineTo(s * ew * 1.4, -eh * 0.58 + (female ? -10 : 0));
    x.lineTo(s * ew * 1.08, -eh * 0.12);
    x.quadraticCurveTo(0, -eh * 0.82, -s * ew * 0.95, -eh * 0.05);
    x.closePath(); x.fill();
    if (female) { x.lineWidth = 4; x.strokeStyle = dark; x.beginPath(); x.moveTo(s * ew * 0.9, -eh * 0.5); x.lineTo(s * ew * 1.15, -eh * 0.85); x.stroke(); }
    // lower lash: a short thin line at the outer corner
    x.strokeStyle = dark; x.lineWidth = 3; x.beginPath(); x.moveTo(s * ew * 0.2, eh * 0.86); x.quadraticCurveTo(s * ew * 0.8, eh * 0.75, s * ew * 1.0, eh * 0.35); x.stroke();
    if (P.lid) { x.fillStyle = skin; x.beginPath(); x.ellipse(0, -eh * 0.55, ew * 1.2, eh * 0.45, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = dark; x.fillRect(-ew * 1.05, -eh * 0.18, ew * 2.1, 7); }
    x.restore();
    // eyebrow
    x.save(); x.translate(U(s * 0.36), eyeY - eh - (female ? 30 : 24) - (P.brow > 0 ? 8 : 0)); x.rotate(s * (P.brow || 0) * -0.8 + s * (female ? -0.08 : 0.05));
    x.fillStyle = dark; x.beginPath();
    const bw = female ? 40 : 46, bh = female ? 5 : 9;
    x.moveTo(-s * bw, bh * 0.4); x.quadraticCurveTo(0, -bh * 1.6, s * bw, bh * 0.2); x.quadraticCurveTo(0, -bh * 0.2, -s * bw, bh * 0.4); x.fill();
    x.restore();
  });
  // nose: a little shadow tick; mouth
  const noseY = Vv(0.6 * Math.PI);
  x.strokeStyle = "rgba(120,60,40,.55)"; x.lineWidth = 4; x.lineCap = "round";
  x.beginPath(); x.moveTo(S / 2 + 4, noseY - 8); x.lineTo(S / 2 - 2, noseY + 4); x.stroke();
  const my = Vv(0.655 * Math.PI);
  x.strokeStyle = dark; x.lineWidth = 5;
  if (P.mouth === "smile") { x.beginPath(); x.arc(S / 2, my - 10, 16, Math.PI * 0.2, Math.PI * 0.8); x.stroke(); }
  else if (P.mouth === "open") { x.fillStyle = "#8a2e2e"; x.beginPath(); x.moveTo(S / 2 - 16, my - 4); x.quadraticCurveTo(S / 2, my + 18, S / 2 + 16, my - 4); x.closePath(); x.fill(); }
  else { x.beginPath(); x.moveTo(S / 2 - 12, my); x.lineTo(S / 2 + 12, my); x.stroke(); }
  if (female) { [-1, 1].forEach(s => { const g2 = x.createRadialGradient(U(s * 0.5), Vv(0.6 * Math.PI), 2, U(s * 0.5), Vv(0.6 * Math.PI), 34); g2.addColorStop(0, "rgba(240,120,120,.45)"); g2.addColorStop(1, "rgba(240,120,120,0)"); x.fillStyle = g2; x.fillRect(U(s * 0.5) - 40, Vv(0.6 * Math.PI) - 40, 80, 80); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(key, t);
  return t;
}
export function faceMesh(R, P, iris, female, skin) {
  const g = new THREE.SphereGeometry(R * 1.004, 40, 26, Math.PI / 2 - FACE_PHI, FACE_PHI * 2, FACE_T0, FACE_T1 - FACE_T0);
  shapeGeo(g, R);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: faceTex(P, iris, female, skin), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2;
  return m;
}

// ---------------------------------------------------------------- hair
function streakTex(alongU) {
  const W = 128, H = 128, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#d8d8d8"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {                 // strands
    const p = Math.random() * (alongU ? H : W), w = 1 + Math.random() * 3, v = 150 + Math.random() * 90;
    x.fillStyle = `rgb(${v},${v},${v})`;
    if (alongU) x.fillRect(0, p, W, w); else x.fillRect(p, 0, w, H);
  }
  // a shiny band, the classic anime hair highlight
  const g = alongU ? x.createLinearGradient(0, 0, W, 0) : x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.18, "rgba(255,255,255,0)"); g.addColorStop(0.28, "rgba(255,255,255,.75)"); g.addColorStop(0.36, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // darker towards the tips
  const g2 = alongU ? x.createLinearGradient(0, 0, W, 0) : x.createLinearGradient(0, 0, 0, H);
  g2.addColorStop(0.6, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,.35)");
  x.fillStyle = g2; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let TEX_STRAND, TEX_CAP;
const hairMats = new Map();
function hairMat(color, kind) {
  TEX_STRAND ??= streakTex(false); TEX_CAP ??= streakTex(false);
  const k = color + kind;
  if (!hairMats.has(k)) {
    const c = new THREE.Color(color).multiplyScalar(1.25);
    hairMats.set(k, new THREE.MeshToonMaterial({ color: c, map: kind === "cap" ? TEX_CAP : TEX_STRAND, gradientMap: grad }));
  }
  return hairMats.get(k);
}
const DEG = Math.PI / 180;
const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
// a strand from one point on the head to another, following the skull, with the tip pushed out by `out`
function strand(R, a, b, w, out = 0, lift = 1.07, sag = 0) {
  const pts = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4, yaw = a[0] + (b[0] - a[0]) * t, pitch = a[1] + (b[1] - a[1]) * t;
    const d = dirOf(yaw, pitch), p = headShape(d.clone().multiplyScalar(R * (lift + out * t * t / R)), R);
    p.y -= sag * t * t;
    pts.push(p);
  }
  return taper(pts, w, w * 0.08, 6, 14);
}
// one hair style = a skull cap plus strands. y/p are yaw and pitch in degrees.
const fringe = (n, from, to, spread = 70, tipPitch = 8, w = 0.06, sweep = 0) => Array.from({ length: n }, (_, i) => {
  const t = n === 1 ? 0.5 : i / (n - 1), y = -spread / 2 + spread * t;
  return { a: [y, from], b: [y * 0.9 + sweep, tipPitch + Math.abs(t - 0.5) * to], w };
});
const ring = (n, yaw0, yaw1, p0, p1, w, out = 0, sag = 0) => Array.from({ length: n }, (_, i) => {
  const y = yaw0 + (yaw1 - yaw0) * (n === 1 ? 0.5 : i / (n - 1));
  return { a: [y, p0], b: [y, p1], w, out, sag };
});
const spikes = (n, yaw0, yaw1, p, len, w) => Array.from({ length: n }, (_, i) => {
  const y = yaw0 + (yaw1 - yaw0) * (n === 1 ? 0.5 : i / (n - 1));
  return { a: [y, p], b: [y + (i % 2 ? 6 : -6), p - 12], w, out: len };
});
const SIDES = (len = 0, w = 0.065) => [...ring(2, 70, 95, 20, -25 - len, w), ...ring(2, -70, -95, 20, -25 - len, w)];
const BACK = (len = 0, w = 0.075, n = 7) => ring(n, 115, 245, 35, -20 - len, w, 0.02, len * 0.004);
export const HAIR_SPEC = [
  /* 0 Pendek  */ { strands: [...fringe(5, 62, 18, 80, 18), ...SIDES(), ...BACK(), ...spikes(4, 150, 210, 55, 0.06, 0.07)] },
  /* 1 Jabrik  */ { strands: [...fringe(4, 60, 22, 70, 22, 0.07), ...SIDES(-5), ...spikes(9, 100, 260, 50, 0.22, 0.085), ...spikes(5, -40, 40, 72, 0.18, 0.08), ...BACK(-5)] },
  /* 2 Poni    */ { strands: [...fringe(7, 60, 8, 100, 8, 0.06), ...SIDES(8), ...BACK(5)] },
  /* 3 Panjang */ { strands: [...fringe(5, 62, 14, 80, 14), ...ring(3, 70, 100, 25, -85, 0.07, 0.03, 0.18), ...ring(3, -70, -100, 25, -85, 0.07, 0.03, 0.18), ...BACK(60, 0.085, 9)] },
  /* 4 Kuncir  */ { strands: [...fringe(5, 62, 16, 80, 16), ...SIDES(), ...BACK()], tail: [{ at: [180, 40], len: 0.42, w: 0.085, dir: [0, -0.6, -1] }] },
  /* 5 Sanggul */ { strands: [...fringe(5, 62, 16, 80, 16), ...SIDES(), ...BACK()], bun: [[180, 55, 0.13]] },
  /* 6 Kepang  */ { strands: [...fringe(5, 62, 14, 80, 14), ...SIDES(), ...BACK()], braids: [[95, 0], [-95, 0]] },
  /* 7 Ikal    */ { strands: [...fringe(6, 62, 16, 90, 16, 0.07), ...SIDES(5, 0.08), ...BACK(5, 0.085, 9), ...spikes(8, 0, 360, 45, 0.05, 0.09)] },
  /* 8 Belah Tengah */ { strands: [...fringe(3, 65, 10, 50, 12, 0.06, -18).map(s => ({ ...s, b: [s.b[0] - 25, s.b[1]] })), ...fringe(3, 65, 10, 50, 12, 0.06).map(s => ({ ...s, a: [-s.a[0], s.a[1]], b: [-s.b[0] + 25, s.b[1]] })), ...SIDES(10), ...BACK(10)] },
  /* 9 Cepak   */ { strands: [], tight: true },
  /* 10 Mohawk */ { strands: Array.from({ length: 7 }, (_, i) => ({ a: [0, 75 - i * 22], b: [0, 70 - i * 22 - 10], w: 0.075, out: 0.2 - Math.abs(i - 2) * 0.025 })), tight: true },
  /* 11 Belah Samping */ { strands: [...fringe(6, 65, 12, 90, 14, 0.065, 30), ...SIDES(), ...BACK()] },
  /* 12 Bob    */ { strands: [...fringe(7, 60, 8, 100, 8, 0.06), ...ring(4, 60, 110, 25, -40, 0.075, 0.03, 0.03), ...ring(4, -60, -110, 25, -40, 0.075, 0.03, 0.03), ...BACK(20, 0.085, 8)] },
  /* 13 Kuncir Dua */ { strands: [...fringe(6, 62, 14, 90, 14), ...SIDES(), ...BACK()], tail: [{ at: [125, 35], len: 0.4, w: 0.075, dir: [0.6, -0.9, -0.4] }, { at: [-125, 35], len: 0.4, w: 0.075, dir: [-0.6, -0.9, -0.4] }] },
  /* 14 Sanggul Dua */ { strands: [...fringe(6, 62, 14, 90, 14), ...SIDES(), ...BACK()], bun: [[140, 62, 0.1], [-140, 62, 0.1]] },
  /* 15 Gondrong */ { strands: [...fringe(6, 62, 2, 90, 4, 0.07), ...SIDES(25, 0.075), ...BACK(30, 0.085, 9), ...spikes(4, 120, 240, 50, 0.08, 0.08)] },
  /* 16 Afro   */ { strands: [], afro: true },
  /* 17 Kuncir Samping */ { strands: [...fringe(5, 62, 16, 80, 16, 0.06, 10), ...SIDES(), ...BACK()], tail: [{ at: [105, 30], len: 0.42, w: 0.08, dir: [0.5, -1, -0.2] }] },
  /* 18 Pangeran */ { strands: [...fringe(5, 64, 0, 90, -2, 0.07, -28), ...SIDES(30), ...BACK(35, 0.085, 8)] },
];
export function animeHair(head, style, color, R) {
  const g = new THREE.Group(); head.add(g);
  const spec = HAIR_SPEC[style] || HAIR_SPEC[0];
  const capM = hairMat(color, "cap"), strM = hairMat(color, "strand");
  // skull cap that follows the head shape, tilted back so the forehead stays free
  const cg = new THREE.SphereGeometry(R * (spec.tight ? 1.03 : 1.06), 30, 18, 0, Math.PI * 2, 0, Math.PI * (spec.tight ? 0.52 : 0.58));
  cg.rotateX(-0.42); shapeGeo(cg, R);
  g.add(piece(cg, capM, 0.012));
  for (const s of spec.strands) g.add(piece(strand(R, [s.a[0] * DEG, s.a[1] * DEG], [s.b[0] * DEG, s.b[1] * DEG], s.w, s.out || 0, 1.06, s.sag || 0), strM, 0.01));
  for (const t of spec.tail || []) {
    const base = headShape(dirOf(t.at[0] * DEG, t.at[1] * DEG).multiplyScalar(R * 1.05), R), d = new THREE.Vector3(...t.dir).normalize();
    const pts = [base, base.clone().addScaledVector(d, t.len * 0.35), base.clone().addScaledVector(d, t.len * 0.7).add(new THREE.Vector3(0, -t.len * 0.15, 0)), base.clone().addScaledVector(d, t.len).add(new THREE.Vector3(0, -t.len * 0.35, 0))];
    g.add(piece(taper(pts, t.w, t.w * 0.15, 8, 18, 0.35), strM, 0.01));
    const tie = new THREE.Mesh(new THREE.TorusGeometry(t.w * 0.85, t.w * 0.25, 6, 12), new THREE.MeshToonMaterial({ color: "#b8322a", gradientMap: grad }));
    tie.position.copy(base.clone().addScaledVector(d, t.len * 0.12)); tie.lookAt(base.clone().addScaledVector(d, 1)); g.add(tie);
  }
  for (const [y, p, r] of spec.bun || []) { const b = piece(new THREE.SphereGeometry(r, 16, 12), capM, 0.01); b.position.copy(headShape(dirOf(y * DEG, p * DEG).multiplyScalar(R * 1.12), R)); g.add(b); }
  for (const [y] of spec.braids || []) {
    const base = headShape(dirOf(y * DEG, -5 * DEG).multiplyScalar(R * 1.02), R);
    for (let i = 0; i < 6; i++) { const b = piece(new THREE.SphereGeometry(0.05 - i * 0.004, 10, 8), strM, 0.008); b.position.copy(base).add(new THREE.Vector3(Math.sign(y) * 0.01 * i, -0.06 - i * 0.075, -0.03 + i * 0.01)); b.scale.set(1, 1.25, 1); g.add(b); }
  }
  if (spec.afro) {
    const a = piece(new THREE.SphereGeometry(R * 1.38, 24, 18), capM, 0.014); a.position.set(0, R * 0.35, -R * 0.15); a.scale.set(1, 0.95, 0.95); g.add(a);
    for (let i = 0; i < 16; i++) { const yaw = i / 16 * Math.PI * 2, b = piece(new THREE.SphereGeometry(0.1, 10, 8), capM, 0.01); b.position.set(Math.sin(yaw) * R * 1.25, R * 0.35 + Math.sin(i * 1.7) * 0.06, Math.cos(yaw) * R * 1.15 - R * 0.15); g.add(b); }
  }
  return g;
}
