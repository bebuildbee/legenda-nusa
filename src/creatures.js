// Sculpted creatures: smooth single-piece bodies (deformed spheres, tapered tubes and lathes) with
// painted vertex colours (light bellies, stripes, spots), anime eyes with highlights, rim light,
// clean outlines and parts named for the shared animation (body, headG, legs, wings, tail).
import * as THREE from "./lib/three.min.js";

// ---------------------------------------------------------------------- materials
const grad = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
grad.magFilter = grad.minFilter = THREE.NearestFilter; grad.needsUpdate = true;
const RIM = `#include <opaque_fragment>
  { float rimK = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
    gl_FragColor.rgb += vec3(1.0, 0.96, 0.88) * smoothstep(0.62, 0.95, rimK) * 0.22; }`;
const cache = new Map();
export function cmat(color = "#ffffff", extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!cache.has(key)) {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", RIM); };
    m.customProgramCacheKey = () => "rim";
    cache.set(key, m);
  }
  return cache.get(key);
}
const VCOL = () => cmat("#ffffff", { vertexColors: true });
const OUT = new THREE.MeshBasicMaterial({ color: "#2a1d17", side: THREE.BackSide });
const glowM = (c, i = 1.5) => cmat(c, { emissive: c, emissiveIntensity: i });

// ---------------------------------------------------------------------- geometry helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// inflate along the normals for an even outline around any shape
function outlineGeo(geo, t) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
  g.deleteAttribute("color");
  return g;
}
// a mesh with an outline. mat: colour string, material, or null for vertex colours
export function piece(geo, mat = null, t = 0.016) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat == null ? VCOL() : typeof mat === "string" ? cmat(mat) : mat);
  m.castShadow = true;
  if (t) { const o = new THREE.Mesh(outlineGeo(geo, t), OUT); o.userData.noFlash = true; o.raycast = () => {}; m.add(o); }
  return m;
}
// deform a unit sphere: fn(p, d) gets the scaled point and the unit direction and may move p
export function sculpt(rx, ry, rz, fn, ws = 26, hs = 18) {
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position, v = V(0, 0, 0), d = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i));
    v.set(d.x * rx, d.y * ry, d.z * rz);
    if (fn) fn(v, d);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// paint vertex colours: fn(pos, normal, out THREE.Color)
export function paint(geo, fn) {
  const p = geo.attributes.position, n = geo.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color(), a = V(0, 0, 0), b = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    a.set(p.getX(i), p.getY(i), p.getZ(i)); b.set(n.getX(i), n.getY(i), n.getZ(i));
    fn(a, b, c); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return geo;
}
// a tube along points with a radius that tapers from r0 to r1 (and an optional bulge)
export function taper(points, r0, r1, rs = 10, ts = 24, bulge = 0) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, ts, 1, rs, false), p = g.attributes.position;
  const fr = curve.computeFrenetFrames(ts, false), c = V(0, 0, 0), q = V(0, 0, 0);
  for (let i = 0; i <= ts; i++) {
    const t = i / ts, r = lerp(r0, r1, Math.pow(t, 0.9)) * (1 + bulge * Math.sin(Math.PI * t));
    curve.getPointAt(t, c);
    for (let j = 0; j <= rs; j++) {
      const k = i * (rs + 1) + j;
      q.set(p.getX(k), p.getY(k), p.getZ(k)).sub(c).normalize().multiplyScalar(Math.max(0.002, r)).add(c);
      p.setXYZ(k, q.x, q.y, q.z);
    }
  }
  // cap both ends with small spheres so the tube looks closed
  g.computeVertexNormals();
  g.userData.ends = [curve.getPointAt(0), curve.getPointAt(1)];
  return g;
}
const tint = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
const C = new THREE.Color(), C2 = new THREE.Color();
// back colour with a lighter belly, optional pattern on top
function countershade(back, belly, pat, k = 0.45) {
  const cb = new THREE.Color(back), cl = new THREE.Color(belly || back), cp = pat && new THREE.Color(pat.color);
  return (p, n, out) => {
    out.copy(cb);
    if (cp && pat.test(p, n)) out.copy(cp);
    const t = sstep(-0.05, -k - 0.1, n.y);
    out.lerp(cl, t);
  };
}
// patterns sampled in object space
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function stripeTest(freq = 14, axis = "z") {
  return (p, n) => n.y > -0.35 && Math.sin((axis === "z" ? p.z : p.y) * freq + Math.sin(p.y * 9 + p.x * 5) * 1.3) > 0.45;
}
export function spotTest(cell = 0.12, size = 0.34) {
  return (p, n) => {
    if (n.y < -0.3) return false;
    const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const X = cx + i, Y = cy + j, Z = cz + k;
      const px = (X + hash(X, Y, Z)) * cell, py = (Y + hash(Y, Z, X)) * cell, pz = (Z + hash(Z, X, Y)) * cell;
      if (Math.hypot(p.x - px, p.y - py, p.z - pz) < cell * size) return true;
    }
    return false;
  };
}
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
function orient(obj, dir) { obj.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()); return obj; }

// ---------------------------------------------------------------------- anime eyes
// size s; opt: { iris, glow, angry, slit, side(-1|1), lash }
export function animeEye(s, opt = {}) {
  const e = new THREE.Group();
  const white = piece(sculpt(s, s * 1.18, s * 0.5, null, 16, 12), "#fbfaf6", s * 0.16);
  e.add(white);
  const irisM = opt.glow ? glowM(opt.glow, 1.3) : cmat(opt.iris || "#4a2c1a");
  const iris = piece(sculpt(s * (opt.glow ? 0.6 : 0.74), s * (opt.glow ? 0.74 : 0.88), s * 0.32, null, 14, 10), irisM, 0); iris.position.z = s * 0.24; e.add(iris);
  const pup = piece(sculpt(opt.slit ? s * 0.16 : s * 0.38, s * (opt.slit ? 0.72 : 0.46), s * 0.2, null, 10, 8), opt.glow ? "#2a0a06" : "#140c08", 0);
  pup.position.z = s * 0.4; e.add(pup);
  const hi = piece(sculpt(s * 0.24, s * 0.26, s * 0.12, null, 8, 6), glowM("#ffffff", 0.9), 0); hi.position.set(s * 0.28, s * 0.36, s * 0.48); e.add(hi);
  const hi2 = piece(sculpt(s * 0.11, s * 0.11, s * 0.08, null, 6, 4), glowM("#ffffff", 0.9), 0); hi2.position.set(-s * 0.26, -s * 0.34, s * 0.46); e.add(hi2);
  if (opt.angry) {           // heavy lid slanting down toward the nose
    const lid = piece(new THREE.BoxGeometry(s * 2.2, s * 0.22, s * 0.4), "#1c120c", 0);
    lid.position.set((opt.side || 1) * s * 0.1, s * 1.12, s * 0.3); lid.rotation.z = (opt.side || 1) * 0.32; e.add(lid);
  } else if (opt.lash !== false) {
    const lash = piece(new THREE.TorusGeometry(s * 0.98, s * 0.11, 5, 14, Math.PI * 0.8), "#1c120c", 0);
    lash.position.z = s * 0.18; lash.rotation.z = Math.PI * 0.1; lash.scale.y = 1.15; e.add(lash);
  }
  return e;
}
// put a pair of eyes on a head of radius r (ellipsoid scale sc), yaw = how far round the side, pitch = how high
const _ray = new THREE.Raycaster();
export function eyePair(headG, r, s, yaw, pitch, opt = {}, sc = [1, 1, 1], back = 0.9) {
  back += 0.12;
  const probe = opt.geo && new THREE.Mesh(opt.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  [-1, 1].forEach(side => {
    const d = V(Math.sin(yaw) * side * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const e = animeEye(s, { ...opt, side });
    let pos = V(d.x * r * sc[0] * back, d.y * r * sc[1] * back + (opt.dy || 0), d.z * r * sc[2] * back + (opt.dz || 0));
    if (probe) {                 // sit the eye right on the surface, whatever shape the head has
      _ray.set(V(0, opt.dy || 0, 0), d); _ray.far = r * 4;
      const hits = _ray.intersectObject(probe);
      if (hits.length) pos = hits[hits.length - 1].point.clone().addScaledVector(d, -s * 0.12);
    }
    e.position.copy(pos);
    orient(e, d); headG.add(e);
  });
}
// a little gold crown for kings
export function crown(headG, hr, color = "#e0b43a") {
  const c = grp(0, hr * 0.78, -hr * 0.05);
  c.add(piece(new THREE.CylinderGeometry(hr * 0.42, hr * 0.46, hr * 0.18, 16, 1, true), cmat(color, { side: THREE.DoubleSide }), 0.008));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, sp = piece(new THREE.ConeGeometry(hr * 0.08, hr * 0.26, 6), color, 0.006); sp.position.set(Math.cos(a) * hr * 0.44, hr * 0.2, Math.sin(a) * hr * 0.44); c.add(sp);
    const gem = piece(sculpt(hr * 0.045, hr * 0.045, hr * 0.03), glowM(i % 2 ? "#e8443a" : "#3a8ae8", 0.6), 0); gem.position.set(Math.cos(a) * hr * 0.455, 0, Math.sin(a) * hr * 0.455); gem.lookAt(Math.cos(a) * 9, 0, Math.sin(a) * 9); c.add(gem); }
  headG.add(c); return c;
}

// ====================================================================== BEAST (four legs)
// o: body, belly, len, legH, wid, head, snout, snoutC, legR, headUp, tall, eye, leg, foot, ears, tail, tailC,
//    hooves, pattern {stripes|spots, color}, mane, mask, upright, sprawl, chest, scale-free sizes like the old quadruped
export function beast(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const L = o.len, H = o.legH, W = o.wid, hr = o.head, tall = o.tall || 1;
  const cy = H + W * 0.62;
  const pat = o.stripes ? { color: o.stripes, test: stripeTest(o.stripeF || 16 / Math.max(0.6, W * 3)) }
            : o.spots ? { color: o.spots, test: spotTest(Math.max(0.06, W * 0.32)) } : null;
  const shade = countershade(o.body, o.belly, pat);
  // torso: one smooth pear-shaped body, chest a little bigger than the hips
  const rz = L / 2 + W * 0.6;
  const tor = sculpt(W, W * 0.95 * tall, rz, (p, d) => {
    const k = 1 + (o.chest ?? 0.1) * d.z;
    p.x *= k; p.y *= k;
    if (d.y < 0) p.y *= 1.06;
    if (d.y > 0.4) p.y -= W * 0.06 * (1 - d.z * d.z);           // a soft dip in the back
    const waist = 1 - 0.07 * Math.exp(-d.z * d.z * 6); p.x *= waist; if (d.y < 0) p.y *= waist;
  });
  tor.translate(0, cy, 0);
  if (o.upright) { tor.translate(0, -cy, 0); tor.rotateX(-0.5); tor.translate(0, cy, 0); }
  paint(tor, shade);
  body.add(piece(tor));
  const paintables = [tor];
  // head group sits in front, joined to the body by a tapered neck
  const hy = H + W * (o.headUp ?? 1.1), hz = rz + hr * (o.sprawl ? 0.75 : 0.55) + (o.headUp > 1.5 ? -W * 0.3 : 0);
  const headG = grp(0, hy, hz); body.add(headG);
  const A = V(0, cy + W * 0.25, rz * 0.62), B = V(0, hy - hr * 0.15, hz - hr * 0.35);
  if (B.distanceTo(A) > 0.05) {
    const neck = taper([A, A.clone().lerp(B, 0.5).add(V(0, W * 0.05, 0)), B], W * 0.68, hr * 0.62, 14, 8);
    paint(neck, shade); body.add(piece(neck)); paintables.push(neck);
  }
  // head: cranium with a muzzle pulled out of the same mesh
  const sn = (o.snout || 0) * 1.5, snC = new THREE.Color(o.snoutC || o.body);
  let noseZ = hr, noseY = -hr * 0.1;
  const head = sculpt(hr, hr * 0.92, hr, (p, d) => {
    const f = sstep(0.05, 0.85, d.z) * (1 - sstep(-0.15, 0.3, d.y));
    p.z += sn * f; p.x *= 1 - 0.3 * f * Math.min(1, sn / hr); p.y -= hr * 0.12 * f;
    if (d.y < -0.5) p.y *= 0.92;                                    // flatter jaw
    if (Math.abs(d.x) > 0.6 && d.y < 0.2 && d.y > -0.6) p.x *= 1.06; // cheeks
  });
  head.computeBoundingBox();
  noseZ = head.boundingBox.max.z;
  const hc = new THREE.Color(o.body), hb = new THREE.Color(o.belly || o.body), mk = o.mask && new THREE.Color(o.mask);
  paint(head, (p, n, out) => {
    out.copy(hc);
    if (mk && p.z > hr * 0.2 && Math.abs(p.y - hr * 0.2) < hr * 0.28) out.copy(mk);
    const f = sstep(hr * 0.75, hr * 0.95 + sn * 0.4, p.z) * (sn > 0 ? 1 : 0);
    if (f > 0) out.lerp(snC, f);
    out.lerp(hb, sstep(-0.2, -0.75, n.y) * 0.85);
  });
  headG.add(piece(head));
  if (sn > 0.02 || o.nose) {
    const nose = piece(sculpt(hr * 0.13, hr * 0.08, hr * 0.07), o.noseC || (o.predator || o.nose ? "#2a1d17" : tint(o.snoutC || o.body, 0.55)), 0.006);
    nose.position.set(0, noseY + hr * 0.05, noseZ - hr * 0.03); headG.add(nose);
  }
  // eyes: hunters look forward, prey animals look to the sides
  const prey = o.prey ?? (!o.eye && !o.predator);
  eyePair(headG, hr, hr * (o.eyeS || (o.eye ? 0.3 : 0.38)), prey ? 0.66 : 0.48, 0.24, { glow: o.eye, angry: !!o.eye || o.angry, iris: o.iris, geo: head }, [1, 0.92, 1], 0.86);
  g.userData.parts = { body, headG };
  g.userData.kind = "beast";
  g.userData.extra = { body, headG, L, H, W, hr, cy, rz, shade, o, paintables };
  // legs: thick at the top, slim at the ankle, paws or hooves
  const legs = [];
  const mkLeg = (x, z, hind) => {
    const p = grp(x, H + W * 0.1, z);
    const top = W * (hind ? 0.46 : 0.38), mid = Math.max(o.legR * 1.15, top * 0.55), ank = o.legR * 0.85, len = H + W * 0.1;
    const prof = [[0.001, W * 0.1], [top * 0.9, W * 0.06], [top, -len * 0.12], [mid, -len * 0.5], [ank, -len * 0.86], [ank * 1.05, -len + o.legR * 0.4], [0.001, -len + o.legR * 0.3]];
    const lg = new THREE.LatheGeometry(prof.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 14);
    if (hind) { lg.rotateX(0.08); }
    lg.computeVertexNormals();
    const foot = new THREE.Color(o.foot || o.leg || o.body), up = new THREE.Color(o.leg || o.body), bel = new THREE.Color(o.belly || o.body);
    paint(lg, (q, n, out) => { out.copy(up).lerp(bel, sstep(-len * 0.1, -len * 0.4, q.y) * 0.25 * (o.belly ? 1 : 0)); if (o.foot) out.lerp(foot, sstep(-len * 0.55, -len * 0.72, q.y)); });
    p.add(piece(lg));
    if (o.hooves) {
      const h = piece(new THREE.CylinderGeometry(ank * 1.0, ank * 1.25, o.legR * 1.1, 10), o.hoofC || "#2e2620", 0.01);
      h.position.y = -len + o.legR * 0.5; p.add(h);
    } else {
      const paw = piece(sculpt(o.legR * 1.12, o.legR * 0.68, o.legR * 1.4), o.foot || o.leg || o.body, 0.01);
      paw.position.set(0, -len + o.legR * 0.7, o.legR * 0.5); p.add(paw);
    }
    if (o.sprawl) p.rotation.z = (x < 0 ? -1 : 1) * 0.45;
    body.add(p); legs.push(p); return p;
  };
  const sx = W * 0.62;
  g.userData.parts.legL = mkLeg(-sx, L / 2 - 0.02, false);
  g.userData.parts.legR = mkLeg(sx, L / 2 - 0.02, false);
  g.userData.parts.armL = mkLeg(sx, -L / 2 + 0.02, true);
  g.userData.parts.armR = mkLeg(-sx, -L / 2 + 0.02, true);
  if (o.ears !== false) addEars(g, o.ears || "round");
  if (o.tail !== false) addTail(g, o.tail || "thin", o.tailC);
  if (o.mane) addMane(g, o.mane);
  return g;
}
// ---------------------------------------------------------------------- beast add-ons
export function addEars(q, kind, color) {
  const X = q.userData.extra, h = X.headG, hr = X.hr, c = color || X.o.body, inner = X.o.earIn || "#e8a8a0";
  const ear = (side) => {
    const e = grp(side * hr * (kind === "big" ? 0.8 : 0.52), hr * (kind === "big" ? 0.1 : 0.72), -hr * (kind === "big" ? 0.4 : 0.15));
    if (kind === "round") {
      e.add(piece(sculpt(hr * 0.3, hr * 0.3, hr * 0.1), c, 0.012));
      const i = piece(sculpt(hr * 0.19, hr * 0.19, hr * 0.06), inner, 0); i.position.z = hr * 0.05; e.add(i);
      e.rotation.z = -side * 0.3;
    } else if (kind === "big") {          // elephant fans
      const ge = sculpt(hr * 0.07, hr * 0.8, hr * 0.7, (p, d) => { if (d.y < 0) p.y *= 1.15; }); ge.translate(0, 0, -hr * 0.55);
      e.add(piece(ge, c, 0.014));
      e.rotation.y = -side * 0.35;
    } else {                              // point / cat / dog / long
      const len = hr * (kind === "long" ? 1.05 : kind === "dog" ? 0.62 : kind === "side" ? 0.6 : 0.66), w = hr * (kind === "long" ? 0.22 : kind === "side" ? 0.24 : 0.3);
      const geo = new THREE.ConeGeometry(w, len, 10); geo.translate(0, len / 2, 0); geo.scale(1, 1, 0.42);
      e.add(piece(geo, c, 0.012));
      const gi = new THREE.ConeGeometry(w * 0.6, len * 0.7, 8); gi.translate(0, len * 0.35, w * 0.12); gi.scale(1, 1, 0.3);
      e.add(piece(gi, inner, 0));
      e.rotation.z = -side * (kind === "long" ? 0.9 : kind === "side" ? 1.45 : 0.32);
      if (kind === "dog") e.rotation.x = 0.55;
      if (kind === "side") e.rotation.x = 0.25;
      if (kind === "long") e.rotation.x = -0.4;
    }
    h.add(e); return e;
  };
  q.userData.ears = [ear(-1), ear(1)];
  return q;
}
export function addTail(q, kind, color) {
  const X = q.userData.extra, W = X.W, L = X.L, c = color || X.o.body;
  const piv = grp(0, X.cy + W * 0.35, -X.rz * 0.92); X.body.add(piv);
  let pts, r0, r1, col = c;
  switch (kind) {
    case "long": pts = [V(0, 0, 0), V(0, W * 0.5, -L * 0.25), V(0, W * 1.3, -L * 0.35), V(0, W * 1.8, -L * 0.2)]; r0 = W * 0.16; r1 = W * 0.11; break;
    case "curl": pts = [V(0, 0, 0), V(0, W * 0.55, -W * 0.3), V(0, W * 0.75, W * 0.05), V(0, W * 0.5, W * 0.2)]; r0 = W * 0.2; r1 = W * 0.12; break;
    case "bushy": pts = [V(0, 0, 0), V(0, W * 0.6, -L * 0.3), V(0, W * 1.3, -L * 0.3), V(0, W * 1.6, -L * 0.1)]; r0 = W * 0.22; r1 = W * 0.18; break;
    case "stub": pts = [V(0, 0, 0), V(0, W * 0.12, -W * 0.25)]; r0 = W * 0.2; r1 = W * 0.12; break;
    case "tuft": pts = [V(0, 0, 0), V(0, -W * 0.4, -W * 0.25), V(0, -W * 1.1, -W * 0.3)]; r0 = W * 0.08; r1 = W * 0.05; break;
    case "cone": pts = [V(0, -W * 0.2, 0), V(0, -W * 0.45, -L * 0.6), V(W * 0.2, -W * 0.6, -L * 1.25)]; r0 = W * 0.62; r1 = W * 0.04; break;
    default: pts = [V(0, 0, 0), V(0, W * 0.25, -L * 0.3), V(0, W * 0.05, -L * 0.65), V(0, W * 0.25, -L * 0.9)]; r0 = W * 0.08; r1 = W * 0.025; col = X.o.tailC || "#d8a0a0";
  }
  const bulge = kind === "bushy" ? 0.5 : 0;
  const geo = taper(pts, r0, r1, 10, 22, bulge);
  if (kind === "cone" || kind === "long" || kind === "bushy") paint(geo, X.o.stripes && kind !== "cone" ? (p, n, out) => out.set(Math.sin(p.y * 22 + p.z * 22) > 0.3 ? X.o.stripes : c) : X.shade);
  piv.add(piece(geo, kind === "cone" || kind === "long" || kind === "bushy" ? null : col, 0.012));
  if (kind === "tuft") { const t = piece(sculpt(W * 0.14, W * 0.24, W * 0.14), X.o.tuftC || tint(c, 0.6), 0.01); t.position.copy(pts[2]); piv.add(t); }
  if (kind === "bushy") { const t = piece(sculpt(W * 0.18, W * 0.18, W * 0.18), X.o.tipC || "#f2efe6", 0.01); t.position.copy(pts[3]); piv.add(t); }
  q.userData.tail = piv;
  return q;
}
export function addMane(q, color) {
  const X = q.userData.extra, W = X.W;
  for (let i = 0; i < 8; i++) {
    const t = i / 7, z = lerp(X.rz * 0.75, X.L / 2 + W * 0.5, t), y = lerp(X.cy + W * 0.9, X.headG.position.y + X.hr * 0.75, t);
    const s = piece(new THREE.ConeGeometry(W * 0.13, W * 0.42, 6), color, 0.01);
    s.position.set(0, y, z); s.rotation.x = -0.5; s.scale.z = 0.5; X.body.add(s);
  }
  return q;
}
export function addHorns(q, kind, color, len) {
  const X = q.userData.extra, h = X.headG, hr = X.hr;
  const mk = (pts, r0, side) => { const m = piece(taper(pts, r0, r0 * 0.12, 8, 18), color, 0.01); m.position.set(side * hr * 0.42, hr * 0.62, -hr * 0.1); h.add(m); };
  if (kind === "rhino") { const c = piece(new THREE.ConeGeometry(hr * 0.22, len, 10), color, 0.012); c.position.set(0, hr * 0.15, X.headG.children[0].geometry.boundingBox.max.z - hr * 0.2); c.rotation.x = 0.35; h.add(c); return q; }
  [-1, 1].forEach(s => {
    if (kind === "goat") mk([V(0, 0, 0), V(s * len * 0.15, len * 0.6, -len * 0.3), V(s * len * 0.3, len * 0.55, -len * 0.85), V(s * len * 0.38, len * 0.1, -len * 0.75)], hr * 0.13, s);
    else if (kind === "buffalo") { const l = len * 0.62; mk([V(0, 0, 0), V(s * l * 0.6, l * 0.05, -l * 0.1), V(s * l * 1.05, l * 0.35, -l * 0.25), V(s * l * 1.0, l * 0.7, -l * 0.05)], hr * 0.24, s); }
    else if (kind === "bull") mk([V(0, 0, 0), V(s * len * 0.45, len * 0.1, 0), V(s * len * 0.7, len * 0.45, len * 0.25)], hr * 0.15, s);
    else if (kind === "antler") {
      const base = [V(0, 0, 0), V(s * len * 0.25, len * 0.55, -len * 0.1), V(s * len * 0.4, len * 1.05, -len * 0.25)];
      mk(base, hr * 0.07, s);
      [[0.35, 0.3], [0.65, 0.4]].forEach(([t, l]) => { const c = new THREE.CatmullRomCurve3(base).getPointAt(t); mk([c, c.clone().add(V(s * len * 0.05, len * l, len * 0.18))], hr * 0.05, s); });
    } else mk([V(0, 0, 0), V(s * len * 0.1, len * 0.6, -len * 0.25), V(s * len * 0.12, len, -len * 0.55)], hr * 0.12, s);   // straight
  });
  return q;
}
export function addTusks(q, up = false, color = "#f4efe2") {
  const X = q.userData.extra, h = X.headG, hr = X.hr, z = h.children[0].geometry.boundingBox.max.z;
  [-1, 1].forEach(s => {
    const pts = up ? [V(0, 0, 0), V(s * hr * 0.1, hr * 0.35, hr * 0.12), V(s * hr * 0.05, hr * 0.62, -hr * 0.1)] : [V(0, 0, 0), V(s * hr * 0.06, -hr * 0.08, hr * 0.3), V(s * hr * 0.12, hr * 0.12, hr * 0.48)];
    const m = piece(taper(pts, hr * 0.07, hr * 0.01, 8, 12), color, 0.008); m.position.set(s * hr * 0.2, -hr * 0.3, z - hr * 0.35); h.add(m);
  });
  return q;
}
export function addTrunk(q, color) {
  const X = q.userData.extra, h = X.headG, hr = X.hr;
  const g = taper([V(0, 0, 0), V(0, -hr * 0.6, hr * 0.5), V(0, -hr * 1.5, hr * 0.55), V(0, -hr * 2.0, hr * 0.85)], hr * 0.32, hr * 0.13, 12, 22);
  const m = piece(g, color, 0.014); m.position.set(0, -hr * 0.1, hr * 0.7); h.add(m);
  q.userData.trunk = m;
  return q;
}

// ====================================================================== BIRD
// o: body, belly, head, beakC, beakW, beak, r, legH, tail, tailUp, tailC, tailW, wing, crest, owl, eye, neck, casque, fly, legC, hook
export function avian(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const r = o.r || 0.35, legH = o.legH || 0.25, cy = legH + r * 0.85;
  const bc = new THREE.Color(o.body), bl = new THREE.Color(o.belly || o.body);
  const bodyGeo = sculpt(r * 0.86, r * 0.88, r * 1.12, (p, d) => {
    if (d.z < 0) { const k = 1 + 0.28 * d.z; p.x *= k; p.y *= k; p.y += r * 0.18 * d.z * d.z; }
    if (d.z > 0 && d.y < 0.2) p.z += r * 0.08 * d.z;
  });
  bodyGeo.translate(0, cy, 0);
  paint(bodyGeo, (p, n, out) => { out.copy(bc).lerp(bl, sstep(0.05, 0.45, n.z * 0.7 - n.y * 0.6 - 0.05) * (o.belly ? 1 : 0)); });
  body.add(piece(bodyGeo));
  // neck + head
  const neckK = o.neck || 1.9, hr = r * (o.owl ? 0.62 : 0.5);
  const hy = legH + r * neckK, hz = r * (neckK > 2.4 ? 0.95 : 0.72);
  const headG = grp(0, hy, hz); body.add(headG);
  const A = V(0, cy + r * 0.5, r * 0.55), B = V(0, hy - hr * 0.3, hz - hr * 0.2);
  const hc = o.head || o.body;
  const neck = taper([A, A.clone().lerp(B, 0.5).add(V(0, 0, neckK > 2.4 ? -r * 0.25 : 0)), B], r * 0.5, hr * 0.7, 12, 12);
  paint(neck, (p, n, out) => { out.set(hc).lerp(bl, (o.belly && neckK < 2.4 ? 1 : 0) * sstep(0.1, 0.6, n.z)); });
  body.add(piece(neck));
  const hcC = new THREE.Color(hc), face = o.owl ? new THREE.Color(o.belly || "#e8d8b8") : null;
  const hg = sculpt(hr, hr * 0.95, hr, (p, d) => { if (o.owl && d.z > 0.3) p.z -= hr * 0.15 * d.z; });
  paint(hg, (p, n, out) => { out.copy(hcC); if (face && n.z > 0.45) out.copy(face); });
  headG.add(piece(hg));
  // beak: upper with an optional hook, lower jaw
  const bl2 = r * (o.beak || 0.45), bw = r * (o.beakW || 0.14) * (o.owl ? 0.8 : 1), flat = (o.beakW || 0.14) > 0.18;
  const upper = new THREE.ConeGeometry(bw, bl2, 12, 4); upper.translate(0, bl2 / 2, 0); upper.rotateX(Math.PI / 2);
  { const p = upper.attributes.position; const hook = o.hook || o.owl ? 1 : 0;
    for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / bl2; if (flat) { p.setY(i, p.getY(i) * 0.45); p.setX(i, p.getX(i) * (1 + 0.3 * t)); } p.setY(i, p.getY(i) - hook * bl2 * 0.35 * t * t); } upper.computeVertexNormals(); }
  const up = piece(upper, o.beakC || "#f0b429", 0.01); up.position.set(0, -hr * 0.05, hr * 0.82); headG.add(up);
  const lower = new THREE.ConeGeometry(bw * 0.8, bl2 * 0.7, 10); lower.translate(0, bl2 * 0.35, 0); lower.rotateX(Math.PI / 2); lower.scale(1, flat ? 0.4 : 0.7, 1);
  const lo = piece(lower, tint(o.beakC || "#f0b429", 0.85), 0.008); lo.position.set(0, -hr * 0.22, hr * 0.8); headG.add(lo);
  if (o.casque) { const c = piece(sculpt(r * 0.09, r * 0.14, bl2 * 0.45), o.casque, 0.01); c.position.set(0, hr * 0.25, hr * 0.85 + bl2 * 0.3); headG.add(c); }
  eyePair(headG, hr, hr * (o.owl ? 0.36 : 0.3), o.owl ? 0.38 : 0.62, 0.2, { glow: o.eye, angry: !!o.eye && !o.owl, iris: o.owl ? "#f2b81a" : undefined, geo: hg }, [1, 0.95, 1], 0.88);
  if (o.crest) for (let i = 0; i < 3; i++) {
    const f = piece(taper([V(0, 0, 0), V(0, hr * 0.5, -hr * 0.2 - i * hr * 0.15), V(0, hr * 0.8 - i * 0.1 * hr, -hr * 0.6 - i * hr * 0.25)], hr * 0.12, hr * 0.02, 6, 10), o.crest, 0.008);
    f.position.set(0, hr * 0.7, hr * 0.15); headG.add(f);
  }
  if (o.owl) [-1, 1].forEach(s => { const t = piece(new THREE.ConeGeometry(hr * 0.16, hr * 0.5, 6), o.body, 0.01); t.position.set(s * hr * 0.55, hr * 0.85, 0); t.rotation.z = -s * 0.35; headG.add(t); });
  // wings: folded feathers along the sides (or spread for fliers)
  const wc = o.wing || o.body, tip = tint(wc, 0.72);
  const wing = side => {
    const piv = grp(side * r * 0.72, cy + r * 0.3, r * 0.25); body.add(piv);
    if (o.fly) {
      const sh = new THREE.Shape(), s = r * 2.0;
      sh.moveTo(0, r * 0.2); sh.quadraticCurveTo(s * 0.5, r * 0.55, s, r * 0.2);
      for (let i = 0; i < 6; i++) { const x = s * (1 - i * 0.16); sh.quadraticCurveTo(x - s * 0.02, -r * (1.05 - i * 0.06), x - s * 0.16, -r * (0.7 - i * 0.05)); }
      sh.lineTo(0, -r * 0.55); sh.lineTo(0, r * 0.2);
      const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(-Math.PI / 2); if (side < 0) geo.scale(-1, 1, 1);
      const c1 = new THREE.Color(wc), c2 = new THREE.Color(tip);
      paint(geo, (p, n, out) => out.copy(c1).lerp(c2, sstep(s * 0.55, s * 0.9, Math.abs(p.x))));
      const m = new THREE.Mesh(geo, cmat("#ffffff", { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; piv.add(m);
      piv.rotation.x = 0.1;
    } else {
      const geo = sculpt(r * 0.2, r * 0.55, r * 0.95, (p, d) => { if (d.z < 0) p.y += r * 0.25 * d.z; });
      paint(geo, (p, n, out) => out.set(wc).lerp(C2.set(tip), sstep(-r * 0.2, -r * 0.85, p.z)));
      const m = piece(geo, null, 0.012); m.position.z = -r * 0.3; m.rotation.x = 0.25; piv.add(m);
    }
    return piv;
  };
  const armL = wing(-1), armR = wing(1);
  // tail: a fan of feathers
  const tl = r * (o.tail || 1.1), tw = r * (o.tailW || 0.4), tc = o.tailC || o.body, n = tl > r * 1.6 ? 5 : 3;
  const tailG = grp(0, cy + r * 0.25, -r * 0.95); body.add(tailG);
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.22;
    const f = piece(sculpt(tw * 0.42, r * 0.05, tl * 0.5, (p, d) => { if (d.z < 0) { p.x *= 0.5 + 0.5 * (1 + d.z); } }), tc, 0.01);
    f.position.set(Math.sin(a) * tl * 0.45, 0, -Math.cos(a) * tl * 0.45); f.rotation.y = a; tailG.add(f);
  }
  tailG.rotation.x = -(o.tailUp ?? 0.5) * 0.6;
  // legs with toes
  const leg = x => {
    const p = grp(x, legH, 0), lc = o.legC || "#e0a23a";
    p.add(piece(new THREE.CylinderGeometry(r * 0.06, r * 0.05, legH, 6).translate(0, -legH / 2, 0), lc, 0.008));
    [-0.5, 0, 0.5].forEach(a => { const t = piece(new THREE.CylinderGeometry(r * 0.035, r * 0.025, r * 0.32, 5).rotateX(Math.PI / 2).translate(0, -legH + 0.02, r * 0.14), lc, 0.006); t.rotation.y = a; p.add(t); });
    body.add(p); return p;
  };
  g.userData.parts = { body, legL: leg(-r * 0.32), legR: leg(r * 0.32), armL, armR, headG };
  g.userData.kind = o.fly ? "float" : "bird";
  g.userData.tail = tailG;
  if (o.fly) g.userData.flapWings = [armL, armR];
  return g;
}

// ====================================================================== INSECT
// o: color, stripe, long, segs, wings, fly, r, eye, antenna, needle, hind, claws, sting, fuzz, crawl, legC, head, wingC
const veinTex = (() => { let t; return () => {
  if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "rgba(60,70,90,0.55)"; x.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 32); x.quadraticCurveTo(30, 32 + (i - 2.5) * 6, 64, 32 + (i - 2.5) * 11); x.stroke(); }
  for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(i * 11, 4); x.lineTo(i * 11 + 3, 60); x.stroke(); }
  t = new THREE.CanvasTexture(c); return t; }; })();
export function insect(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const r = o.r || 0.2, y = o.fly ? 0.9 : r + 0.1, n = o.segs || 3;
  const cA = new THREE.Color(o.color), cB = new THREE.Color(o.stripe || o.color), dark = new THREE.Color(o.color).multiplyScalar(0.7);
  const segs = [];
  if (o.crawl) {          // caterpillar / leech: a chain of soft round segments that ripple
    for (let i = 0; i < n + 2; i++) {
      const rr = r * (1.05 - i / (n + 2) * 0.35);
      const geo = sculpt(rr, rr * 0.9, rr * 0.95, null, 18, 14); geo.translate(0, rr * 0.9, 0);
      const band = o.stripe && i % 2 === 1;
      paint(geo, (p, nn, out) => { out.copy(band ? cB : cA).lerp(dark, sstep(-0.2, -0.8, nn.y) * 0.5); });
      const m = piece(geo, null, 0.01); m.position.z = -i * r * 1.15; body.add(m); segs.push(m);
    }
    if (o.fuzz) segs.forEach((s, i) => { for (let k = 0; k < 4; k++) { const f = piece(new THREE.ConeGeometry(r * 0.07, r * 0.8, 4), o.fuzz, 0); f.position.set((k - 1.5) * r * 0.35, r * 1.75, 0); f.rotation.z = (k - 1.5) * 0.35; s.add(f); } });
  } else {
    // thorax + a tapering abdomen in one smooth piece, banded if striped
    const len = r * (o.long ? 1.8 : 1.15) * Math.max(1, (n - 1) * 0.8);
    const abd = sculpt(r * 0.95, r * 0.85, len, (p, d) => { if (d.z < 0) { const k = 1 + (o.long ? 0.6 : 0.35) * d.z; p.x *= k; p.y *= k; } });
    abd.translate(0, y + r * 0.05, -len * 0.85);
    paint(abd, (p, nn, out) => {
      const band = o.stripe && Math.sin((p.z + len) * (o.long ? 9 : 5) / r) > 0.2;
      out.copy(band ? cB : cA).lerp(dark, sstep(-0.1, -0.8, nn.y) * 0.4);
    });
    body.add(piece(abd));
    const th = piece(sculpt(r * 0.75, r * 0.7, r * 0.7), o.color); th.position.set(0, y + r * 0.05, 0); body.add(th);
    // a glossy shine on the shell
    const sh = piece(sculpt(r * 0.18, r * 0.06, len * 0.35), cmat("#ffffff", { transparent: true, opacity: 0.55, emissive: "#ffffff", emissiveIntensity: 0.4 }), 0);
    sh.position.set(r * 0.25, y + r * 0.82, -len * 0.7); sh.rotation.z = -0.4; body.add(sh);
    if (o.fuzz) for (let i = 0; i < 12; i++) { const f = piece(new THREE.ConeGeometry(r * 0.06, r * 0.5, 4), o.fuzz, 0); f.position.set((Math.random() - 0.5) * r, y + r * 0.8, -Math.random() * len * 1.5); body.add(f); }
    if (o.sting) {            // scorpion tail arching over the back
      const tz = -len * 1.75;
      const tail = taper([V(0, y, tz + r * 0.3), V(0, y + r * 1.4, tz - r * 0.8), V(0, y + r * 3.0, tz + r * 0.2), V(0, y + r * 2.9, tz + r * 1.5)], r * 0.45, r * 0.22, 10, 24, 0.15);
      paint(tail, (p, nn, out) => out.copy(cA).lerp(dark, (Math.sin(p.y * 20 / r * 0.3) > 0.6) ? 0.4 : 0));
      body.add(piece(tail));
      const st = piece(new THREE.ConeGeometry(r * 0.22, r * 0.7, 8), "#c8322a", 0.01); st.position.set(0, y + r * 2.6, tz + r * 1.85); st.rotation.x = 2.4; body.add(st);
    }
  }
  // head with big shiny compound eyes
  const headG = grp(0, y + r * 0.12, r * (o.crawl ? 0.9 : 0.95)); body.add(headG);
  headG.add(piece(sculpt(r * 0.62, r * 0.58, r * 0.6), o.head || o.color));
  [-1, 1].forEach(s => {
    const e = piece(sculpt(r * 0.36, r * 0.42, r * 0.36), o.eye ? glowM(o.eye, 0.8) : cmat("#1c1820"), 0.008);
    e.position.set(s * r * 0.42, r * 0.18, r * 0.28); headG.add(e);
    const hi = piece(sculpt(r * 0.1, r * 0.12, r * 0.06), glowM("#ffffff", 1), 0); hi.position.set(s * r * 0.5, r * 0.36, r * 0.55); headG.add(hi);
  });
  if (o.crawl) { [-1, 1].forEach(s => { const m = piece(sculpt(r * 0.06, r * 0.06, r * 0.06), "#1c1820", 0); m.position.set(s * r * 0.2, -r * 0.2, r * 0.55); headG.add(m); }); }
  if (o.antenna || o.fly) [-1, 1].forEach(s => {
    const a = piece(taper([V(0, 0, 0), V(s * r * 0.3, r * 0.9, r * 0.35), V(s * r * 0.7, r * 1.5, r * 0.15)], r * 0.05, r * 0.025, 5, 10), "#2a2420", 0);
    a.position.set(s * r * 0.15, r * 0.45, r * 0.3); headG.add(a);
  });
  if (o.needle) { const nd = piece(new THREE.CylinderGeometry(r * 0.03, r * 0.06, r * 2.4, 5), "#2a2420", 0); nd.rotation.x = Math.PI / 2 + 0.25; nd.position.set(0, -r * 0.35, r * 1.4); headG.add(nd); }
  else if (!o.crawl) [-1, 1].forEach(s => { const m = piece(new THREE.ConeGeometry(r * 0.08, r * 0.35, 5), tint(o.color, 0.6), 0); m.position.set(s * r * 0.18, -r * 0.35, r * 0.48); m.rotation.set(1.9, 0, -s * 0.4); headG.add(m); });
  // legs: a thigh up and out, a shin down
  const legs = [];
  if (!o.crawl) for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
    const p = grp(s * r * 0.45, y, r * 0.35 - i * r * 0.42), lc = o.legC || "#2a2420";
    const big = o.hind && i === 2 ? 1.7 : 1, up = o.fly ? 0.15 : r * 0.55 * big, out = r * 0.65 * big, down = o.fly ? r * 0.6 : y + r * 0.15;
    const pts = [V(0, 0, 0), V(s * out, up, -(i - 1) * r * 0.2 * big), V(s * out * 1.35, -down + (o.fly ? up : 0), -(i - 1) * r * 0.45 * big)];
    p.add(piece(taper(pts, r * 0.08 * Math.sqrt(big), r * 0.035, 6, 14), lc, 0.006));
    body.add(p); legs.push(p);
  });
  if (o.claws) [-1, 1].forEach(s => {
    const arm = piece(taper([V(s * r * 0.5, y, r * 0.5), V(s * r * 1.1, y + r * 0.2, r * 1.2), V(s * r * 0.9, y + r * 0.1, r * 1.8)], r * 0.16, r * 0.12, 8, 12), o.color); body.add(arm);
    const hand = piece(sculpt(r * 0.3, r * 0.24, r * 0.42), o.color); hand.position.set(s * r * 0.9, y + r * 0.12, r * 2.15); body.add(hand);
    [-1, 1].forEach(k => { const f = piece(new THREE.ConeGeometry(r * 0.1, r * 0.55, 6), tint(o.color, 0.75), 0.008); f.position.set(s * r * 0.9 + k * r * 0.1, y + r * 0.12, r * 2.6); f.rotation.set(Math.PI / 2, 0, k * 0.35); body.add(f); });
  });
  let armL = null, armR = null;
  if (o.wings) {
    const mk = s => {
      const piv = grp(s * r * 0.4, y + r * 0.55, -r * 0.1); body.add(piv);
      const wl = r * (o.long ? 3.6 : 2.4), sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.bezierCurveTo(wl * 0.3, r * 0.55, wl * 0.9, r * 0.6, wl, 0); sh.bezierCurveTo(wl * 0.9, -r * 0.45, wl * 0.3, -r * 0.35, 0, 0);
      const geo = new THREE.ShapeGeometry(sh, 10); geo.rotateX(-Math.PI / 2); if (s < 0) geo.scale(-1, 1, 1); geo.rotateY(s * 0.35);
      const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: o.wingC || "#e2f0fa", map: veinTex(), transparent: true, opacity: 0.72, side: THREE.DoubleSide, gradientMap: grad }));
      piv.add(m);
      if (o.long) { const m2 = m.clone(); m2.position.z = -r * 0.45; m2.rotation.y = s * -0.2; piv.add(m2); }
      return piv;
    };
    armL = mk(-1); armR = mk(1);
    g.userData.flapWings = [armL, armR];
  }
  g.userData.parts = { body, legL: legs[0], legR: legs[1], armL: armL || legs[4], armR: armR || legs[5], headG };
  g.userData.kind = o.fly ? "float" : "bug";
  if (o.crawl) g.userData.segments = segs;
  return g;
}

// ====================================================================== SNAKE
// o: n, r, color, band, crest, whisker, eye
export function serpent(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const N = Math.round(o.n * 1.3), r = o.r, segs = [];
  const cA = new THREE.Color(o.color), cB = new THREE.Color(o.band || o.color), belly = new THREE.Color(o.belly || "#e8dcb0");
  for (let i = 0; i < N; i++) {
    const t = i / N, rr = r * (i < 2 ? 0.86 + i * 0.07 : 1 - Math.pow(t, 1.6) * 0.82);
    const geo = sculpt(rr, rr * 0.82, rr * 1.05, null, 16, 12); geo.translate(0, rr * 0.82, 0);
    const banded = o.band && i % 3 === 1;
    paint(geo, (p, n, out) => { out.copy(banded ? cB : cA).lerp(belly, sstep(-0.15, -0.6, n.y)); if (!banded && n.y > 0.7) out.multiplyScalar(0.88); });
    const m = piece(geo, null, 0.012); m.position.z = -i * r * 0.8; body.add(m); segs.push(m);
  }
  const headG = grp(0, r * 0.95, r * 0.9); body.add(headG);
  const head = sculpt(r * 1.05, r * 0.72, r * 1.35, (p, d) => { if (d.z > 0) { p.x *= 1 - 0.35 * d.z; p.y *= 1 - 0.2 * d.z; } if (d.y < 0) p.y *= 0.8; });
  paint(head, (p, n, out) => out.copy(cA).lerp(belly, sstep(-0.2, -0.6, n.y)));
  headG.add(piece(head));
  eyePair(headG, r, r * 0.34, 0.62, 0.42, { glow: o.eye, iris: o.eye ? undefined : "#e8c23a", slit: true, angry: true, geo: head }, [1.05, 0.72, 1.35], 0.86);
  const tg = piece(taper([V(0, 0, 0), V(0, -r * 0.05, r * 0.4), V(0, -r * 0.05, r * 0.6)], r * 0.06, r * 0.03, 5, 8), "#d8322a", 0);
  tg.position.set(0, -r * 0.25, r * 1.2); headG.add(tg);
  if (o.crest) for (let i = 0; i < 4; i++) { const c = piece(new THREE.ConeGeometry(r * 0.16, r * 0.7, 6), o.crest, 0.01); c.position.set(0, r * 0.75, -i * r * 0.35); c.rotation.x = -0.5; headG.add(c); }
  if (o.whisker) [-1, 1].forEach(s => headG.add(piece(taper([V(s * r * 0.35, -r * 0.1, r * 1.0), V(s * r * 1.0, 0, r * 1.3), V(s * r * 1.6, -r * 0.4, r * 1.1)], r * 0.06, r * 0.02, 5, 10), o.crest || "#d9b25a", 0)));
  g.userData.parts = { body, headG }; g.userData.kind = "snake"; g.userData.segments = segs;
  return g;
}

// ====================================================================== FISH
// o: color, belly, fin, len, y, flat, shark, dolphin, wingFins, eye
export function fishy(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const L = o.len || 0.8, y = o.y ?? 0.9, w = L * (o.flat ? 0.16 : 0.22), h = L * 0.25;
  const geo = sculpt(w, h, L * 0.55, (p, d) => {
    if (d.z < 0) { const k = 1 + 0.75 * d.z; p.x *= Math.max(0.18, k); p.y *= Math.max(0.2, k); }
    if (o.dolphin && d.z > 0.6) { p.z += L * 0.18 * sstep(0.6, 1, d.z) * (d.y < 0.1 ? 1 : 0.3); }
  });
  geo.translate(0, y, 0);
  const cA = new THREE.Color(o.color), cB = new THREE.Color(o.belly || o.color);
  paint(geo, (p, n, out) => { out.copy(cA).lerp(cB, sstep(-0.05, -0.5, n.y)); if (n.y > 0.75) out.multiplyScalar(0.85); });
  body.add(piece(geo));
  const finM = cmat(o.fin || o.color, { side: THREE.DoubleSide });
  const fin = (shape, mat = finM) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 6), mat); m.castShadow = true; return m; };
  // tail: forked, standing up (shark/fish) or flat (dolphin)
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(-L * 0.2, L * 0.15, -L * 0.36, L * 0.28); ts.quadraticCurveTo(-L * 0.25, 0, -L * 0.36, -L * (o.shark ? 0.14 : 0.28)); ts.quadraticCurveTo(-L * 0.2, -L * 0.1, 0, 0);
  const tail = fin(ts); tail.rotation.y = Math.PI / 2; tail.position.set(0, y, -L * 0.5);
  if (o.dolphin) { tail.rotation.set(Math.PI / 2, 0, Math.PI / 2); }
  body.add(tail);
  const ds = new THREE.Shape(); ds.moveTo(L * 0.18, 0); ds.quadraticCurveTo(0, L * (o.shark ? 0.36 : 0.18), -L * 0.12, L * (o.shark ? 0.38 : 0.2)); ds.quadraticCurveTo(-L * 0.08, L * 0.05, -L * 0.2, 0);
  const dor = fin(ds); dor.rotation.y = -Math.PI / 2; dor.position.set(0, y + h * 0.85, 0); body.add(dor);
  [-1, 1].forEach(s => {
    const ps = new THREE.Shape(), pl = o.wingFins ? L * 0.8 : L * 0.22; ps.moveTo(0, 0); ps.quadraticCurveTo(pl * 0.6, pl * 0.25, pl, -pl * 0.1); ps.quadraticCurveTo(pl * 0.5, -pl * 0.2, 0, 0);
    const p = fin(ps); p.rotation.x = -Math.PI / 2 + (o.wingFins ? 0 : 0.5); p.position.set(s * w * 0.8, y - h * 0.3, L * 0.18); if (s < 0) p.scale.x = -1; body.add(p);
  });
  const headG = grp(0, y, L * 0.38); body.add(headG);
  eyePair(headG, w, L * 0.06, 1.25, 0.25, { glow: o.eye, angry: o.shark }, [1, 1.1, 1], 0.95);
  if (o.shark) { const m = piece(new THREE.TorusGeometry(L * 0.06, L * 0.012, 5, 12, Math.PI), "#2a1d17", 0); m.position.set(0, -h * 0.35, L * 0.12); m.rotation.set(-0.3, 0, Math.PI); headG.add(m);
    for (let i = 0; i < 5; i++) { const t = piece(new THREE.ConeGeometry(L * 0.012, L * 0.03, 4), "#ffffff", 0); t.position.set((i - 2) * L * 0.022, -h * 0.4, L * 0.15); t.rotation.x = Math.PI; headG.add(t); } }
  g.userData.parts = { body, headG }; g.userData.kind = "float"; g.userData.swim = true; g.userData.tail = tail;
  return g;
}

// ====================================================================== FROG, SNAIL, BAT
export function froggy(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const c = new THREE.Color(o.color), b = new THREE.Color(o.belly || "#e8e0a0");
  const geo = sculpt(0.42, 0.26, 0.38, (p, d) => { if (d.z > 0) p.y += 0.06 * d.z * (d.y > 0 ? 1 : 0); if (d.y < 0) p.y *= 0.8; });
  geo.translate(0, 0.32, 0);
  paint(geo, (p, n, out) => { out.copy(c).lerp(b, sstep(0.0, -0.5, n.y)); if (o.spots && spotTest(0.09, 0.3)(p, n)) out.multiplyScalar(0.7); });
  body.add(piece(geo));
  const headG = grp(0, 0.5, 0.18); body.add(headG);
  [-1, 1].forEach(s => { const bump = piece(sculpt(0.13, 0.12, 0.12), o.color); bump.position.set(s * 0.17, 0.02, 0); headG.add(bump); });
  eyePair(headG, 0.17, 0.085, 0.42, 0.32, {}, [1.25, 1, 1], 0.95);
  const mouth = piece(new THREE.TorusGeometry(0.22, 0.012, 4, 18, Math.PI * 0.8), "#2a1d17", 0); mouth.position.set(0, -0.14, 0.12); mouth.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 1.1); headG.add(mouth);
  const leg = (x, z, big) => {
    const p = grp(x, 0.22, z);
    const th = piece(sculpt(big ? 0.13 : 0.07, big ? 0.1 : 0.06, big ? 0.2 : 0.1), o.color, 0.012); th.position.set(0, -0.04, big ? -0.04 : 0); p.add(th);
    const ft = piece(sculpt(big ? 0.1 : 0.06, 0.03, big ? 0.15 : 0.08), tint(o.color, 0.85), 0.008); ft.position.set(x > 0 ? 0.04 : -0.04, -0.19, big ? 0.12 : 0.06); p.add(ft);
    body.add(p); return p;
  };
  g.userData.parts = { body, legL: leg(-0.22, 0.22), legR: leg(0.22, 0.22), armL: leg(0.3, -0.18, true), armR: leg(-0.3, -0.18, true), headG };
  g.userData.hop = true; g.userData.kind = "frog";
  return g;
}
export function snaily(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const skin = o.skin || "#d8c09a";
  const foot = sculpt(0.2, 0.12, 0.5, (p, d) => { if (d.y < 0) p.y *= 0.4; if (d.z > 0) p.y += 0.12 * d.z * (d.y > -0.2 ? 1 : 0); });
  foot.translate(0, 0.12, 0.05); paint(foot, countershade(skin, tint(skin, 1.12))); body.add(piece(foot));
  // spiral shell from a tapering tube wound round an axis
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 5, rr = 0.3 * Math.pow(1 - t, 1.25) + 0.01; pts.push(V(t * 0.12, Math.sin(a) * rr, Math.cos(a) * rr)); }
  const shell = taper(pts, 0.17, 0.02, 12, 120);
  const s1 = new THREE.Color(o.shell || "#e0b030"), s2 = new THREE.Color(o.shell2 || "#b07818");
  paint(shell, (p, n, out) => out.copy(s1).lerp(s2, Math.sin(Math.atan2(p.y, p.z) * 6) > 0.3 ? 0.6 : 0));
  const sm = piece(shell); sm.position.set(-0.06, 0.48, -0.1); sm.rotation.y = 0; body.add(sm);
  const headG = grp(0, 0.28, 0.42); body.add(headG);
  headG.add(piece(sculpt(0.13, 0.12, 0.13), skin));
  [-1, 1].forEach(s => {
    const st = piece(taper([V(0, 0, 0), V(s * 0.05, 0.14, 0.03), V(s * 0.08, 0.26, 0.02)], 0.025, 0.018, 6, 8), skin, 0.006); st.position.set(s * 0.05, 0.08, 0.03); headG.add(st);
    const e = animeEye(0.05, { side: s }); e.position.set(s * 0.13, 0.36, 0.08); headG.add(e);
  });
  g.userData.parts = { body, headG }; g.userData.kind = "snail";
  return g;
}
export function batty(o = {}) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const fur = o.fur || "#3a1a1a", wingC = o.wing || "#5a1a1a";
  const b = sculpt(0.17, 0.2, 0.15); b.translate(0, 1.1, 0); paint(b, countershade(fur, tint(fur, 1.3))); body.add(piece(b));
  const headG = grp(0, 1.32, 0.06); body.add(headG);
  headG.add(piece(sculpt(0.14, 0.13, 0.13), fur));
  [-1, 1].forEach(s => { const e = grp(s * 0.08, 0.1, -0.02); const geo = new THREE.ConeGeometry(0.06, 0.2, 8); geo.translate(0, 0.1, 0); geo.scale(1, 1, 0.4); e.add(piece(geo, fur, 0.008)); e.rotation.z = -s * 0.35; headG.add(e); });
  eyePair(headG, 0.14, 0.04, 0.45, 0.1, { glow: o.eye || "#ff6a1a", angry: true }, [1, 1, 1], 0.92);
  [-1, 1].forEach(s => { const f = piece(new THREE.ConeGeometry(0.012, 0.05, 4), "#ffffff", 0); f.position.set(s * 0.03, -0.07, 0.12); f.rotation.x = Math.PI; headG.add(f); });
  const mk = s => {
    const piv = grp(s * 0.12, 1.15, 0); body.add(piv);
    const sh = new THREE.Shape(), W2 = 0.7;
    sh.moveTo(0, 0.05); sh.lineTo(W2, 0.12); sh.quadraticCurveTo(W2 * 0.85, -0.05, W2 * 0.75, -0.22); sh.quadraticCurveTo(W2 * 0.6, -0.08, W2 * 0.48, -0.24);
    sh.quadraticCurveTo(W2 * 0.35, -0.08, W2 * 0.22, -0.2); sh.quadraticCurveTo(W2 * 0.12, -0.08, 0, -0.12); sh.lineTo(0, 0.05);
    const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(-Math.PI / 2); if (s < 0) geo.scale(-1, 1, 1);
    const m = new THREE.Mesh(geo, cmat(wingC, { side: THREE.DoubleSide })); piv.add(m);
    const bone = piece(taper([V(0, 0, 0), V(s * W2 * 0.5, 0, -0.08), V(s * W2, 0, -0.12)], 0.018, 0.008, 4, 8), fur, 0); piv.add(bone);
    return piv;
  };
  const armL = mk(-1), armR = mk(1);
  g.userData.parts = { body, headG, armL, armR }; g.userData.flapWings = [armL, armR]; g.userData.kind = "float";
  return g;
}
// a turtle shell for a beast: dome with plates
export function addShell(q, c1, c2, k = 1) {
  const X = q.userData.extra, W = X.W;
  const geo = sculpt(W * 1.25, W * 0.85, X.rz * 1.05, (p, d) => { if (d.y < 0) p.y *= 0.25; });
  geo.translate(0, X.cy + W * 0.1, 0);
  const a = new THREE.Color(c1), b = new THREE.Color(c2 || c1), plate = spotTest(W * 0.5, 0.42);
  paint(geo, (p, n, out) => out.copy(plate(p, V(0, 1, 0)) ? a : b));
  X.body.add(piece(geo));
  return q;
}
// repaint a beast's body with stripes or spots after it was built
export function repattern(q, opt) {
  const X = q.userData.extra, o = Object.assign(X.o, opt);
  const pat = o.stripes ? { color: o.stripes, test: stripeTest(16 / Math.max(0.6, X.W * 3)) } : o.spots ? { color: o.spots, test: spotTest(Math.max(0.06, X.W * 0.32)) } : null;
  X.shade = countershade(o.body, o.belly, pat);
  X.paintables.forEach(geo => { paint(geo, X.shade); geo.attributes.color.needsUpdate = true; });
  return q;
}
// ====================================================================== CRAB, JELLYFISH
export function crabby(o = {}) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const c = o.color || "#d8502a", c2 = o.light || "#f2a070", dark = tint(c, 0.75);
  const sh = sculpt(0.6, 0.3, 0.46, (p, d) => { if (d.z > 0.5) p.z -= 0.08 * (d.z - 0.5); if (d.y < 0) p.y *= 0.6; });
  sh.translate(0, 0.55, 0);
  paint(sh, (p, n, out) => out.set(c).lerp(C2.set(c2), sstep(-0.1, -0.6, n.y)));
  body.add(piece(sh));
  const headG = grp(0, 0.62, 0.36); body.add(headG);
  [-1, 1].forEach(s => {
    headG.add(piece(taper([V(s * 0.12, 0, 0), V(s * 0.14, 0.14, 0.02), V(s * 0.15, 0.26, 0.0)], 0.035, 0.03, 6, 6), c, 0.008));
    const e = animeEye(0.075, { side: s, angry: o.angry }); e.position.set(s * 0.15, 0.33, 0.02); headG.add(e);
  });
  const mouth = piece(new THREE.TorusGeometry(0.06, 0.012, 4, 10, Math.PI), "#2a1d17", 0); mouth.position.set(0, -0.02, 0.08); mouth.rotation.z = Math.PI; headG.add(mouth);
  const claw = s => {
    const p = grp(s * 0.5, 0.55, 0.28); body.add(p);
    p.add(piece(taper([V(0, 0, 0), V(s * 0.2, 0.05, 0.12), V(s * 0.3, 0.1, 0.3)], 0.08, 0.07, 8, 8), c, 0.01));
    const hand = piece(sculpt(0.17, 0.13, 0.2), c, 0.012); hand.position.set(s * 0.32, 0.14, 0.42); p.add(hand);
    const f1 = piece(new THREE.ConeGeometry(0.07, 0.26, 8), dark, 0.008); f1.position.set(s * 0.3, 0.2, 0.62); f1.rotation.x = Math.PI / 2 + 0.25; p.add(f1);
    const f2 = piece(new THREE.ConeGeometry(0.06, 0.2, 8), dark, 0.008); f2.position.set(s * 0.34, 0.06, 0.58); f2.rotation.x = Math.PI / 2 - 0.3; p.add(f2);
    return p;
  };
  const armL = claw(-1), armR = claw(1);
  const legs = [];
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
    const p = grp(s * 0.48, 0.5, 0.08 - i * 0.2);
    p.add(piece(taper([V(0, 0, 0), V(s * 0.28, 0.12, 0), V(s * 0.45, -0.5, -0.02)], 0.05, 0.02, 6, 10), dark, 0.008));
    body.add(p); legs.push(p);
  });
  g.userData.parts = { body, armL, armR, legL: legs[0], legR: legs[1], headG };
  g.userData.kind = "crab";
  return g;
}
export function jelly(o = {}) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const c = o.color || "#c9a0ff", core = o.core || "#ff7ae0";
  const bell = sculpt(0.58, 0.5, 0.58, (p, d) => { if (d.y < 0) { p.y *= 0.15; const k = 1 + 0.08 * Math.sin(Math.atan2(d.x, d.z) * 8); p.x *= k; p.z *= k; } });
  const bm = new THREE.Mesh(bell, cmat(c, { transparent: true, opacity: 0.82 })); bm.position.y = 1.2;
  const ol = new THREE.Mesh(outlineGeo(bell, 0.015), OUT); ol.userData.noFlash = true; bm.add(ol);
  body.add(bm);
  const cm = piece(sculpt(0.24, 0.2, 0.24), glowM(core, 0.9), 0); cm.position.y = 1.25; body.add(cm);
  const headG = grp(0, 1.27, 0.5); body.add(headG);
  eyePair(headG, 0.1, 0.075, 0.45, 0.1, { glow: o.eye, angry: !!o.eye }, [1, 1, 1], 0.6);
  const tent = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, r0 = 0.38;
    const pts = [V(0, 0, 0), V(Math.cos(a) * 0.08, -0.35, Math.sin(a) * 0.08), V(-Math.cos(a) * 0.05, -0.7, -Math.sin(a) * 0.05), V(Math.cos(a) * 0.06, -1.0, Math.sin(a) * 0.06)];
    const t = new THREE.Mesh(taper(pts, 0.045, 0.012, 6, 14), cmat(tint(c, 1.12), { transparent: true, opacity: 0.8 }));
    t.position.set(Math.cos(a) * r0, 1.15, Math.sin(a) * r0); body.add(t); tent.push(t);
  }
  g.userData.parts = { body, headG: bm };
  g.userData.tentacles = tent;
  g.userData.kind = "float";
  return g;
}
