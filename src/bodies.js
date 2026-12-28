// Body plans for the database monsters: birds, insects, beasts, fish, ghosts, statues and more.
// Each builder returns a Group with userData.parts (body, legL/legR, armL/armR, headG) so the
// shared walk/attack animation works, plus extras (wings, segments, hop, flames) for animateExtras.
import * as THREE from "./lib/three.min.js";
import { character, toon } from "./rig.js";
import * as M from "./models.js";
import * as B from "./buildings.js";

const OUT = new THREE.MeshBasicMaterial({ color: "#2a1d17", side: THREE.BackSide });
function part(geo, mat, x = 0, y = 0, z = 0, outline = 1.06) {
  const m = new THREE.Mesh(geo, typeof mat === "string" ? toon(mat) : mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, OUT); o.scale.setScalar(outline); o.userData.noFlash = true; m.add(o); }
  return m;
}
const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const glow = (color, i = 1.4) => toon(color, { emissive: color, emissiveIntensity: i });
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const eyes = (head, r, z, y = 0, color = null, size = 0.16) => {
  const m = color ? glow(color, 1.6) : toon("#111111");
  [-1, 1].forEach(s => head.add(part(sph(r * size, 8, 6), m, s * r * 0.45, y + r * 0.2, z, 0)));
};
function finish(g, s) { g.scale.setScalar(s || 1); return g; }

// ---------------------------------------------------------------- bird / bat
function bird(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const legH = o.legs === "long" ? 0.75 : 0.25;
  const torso = part(sph(0.34), o.c, 0, legH + 0.3, 0); torso.scale.set(0.9, 0.85, 1.2); body.add(torso);
  if (!o.bat) body.add(part(sph(0.24), o.c2, 0, legH + 0.25, 0.14, 0));
  const headG = grp(0, legH + 0.62, 0.28);
  const head = part(sph(o.owl ? 0.26 : 0.18), o.head || o.c); headG.add(head);
  if (o.owl) { [-1, 1].forEach(s => { headG.add(part(sph(0.09, 10, 8), "#ffe14d", s * 0.1, 0.03, 0.2, 0)); headG.add(part(sph(0.045, 8, 6), "#111", s * 0.1, 0.03, 0.27, 0)); headG.add(part(cone(0.05, 0.14, 4), o.c, s * 0.14, 0.24, 0, 0)); }); }
  else eyes(headG, 0.18, 0.15, 0, o.eye || null, 0.2);
  if (o.bat) [-1, 1].forEach(s => headG.add(part(cone(0.06, 0.2, 4), o.c, s * 0.1, 0.2, -0.02)));
  else {
    const beak = part(cone(o.casque ? 0.07 : 0.05, o.casque ? 0.32 : 0.18, 6), o.beak || "#f0b429", 0, -0.02, 0.24);
    beak.rotation.x = Math.PI / 2; headG.add(beak);
    if (o.casque) headG.add(part(sph(0.08, 8, 6), o.beak || "#f2a23a", 0, 0.14, 0.12));
    if (o.crest) for (let i = 0; i < 3; i++) headG.add(part(cone(0.03, 0.18, 4), o.crest, 0, 0.18, -0.05 - i * 0.05).rotateX(-0.6));
  }
  body.add(headG);
  // wings
  const flaps = [];
  [-1, 1].forEach(s => {
    const w = grp(s * 0.26, legH + 0.42, 0);
    const span = o.bat ? 0.7 : 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(s * span, 0.08); shape.lineTo(s * span * 0.9, -0.12); shape.lineTo(s * span * 0.5, -0.06); shape.lineTo(s * span * 0.3, -0.18); shape.lineTo(0, -0.12);
    const wing = part(new THREE.ShapeGeometry(shape), toon(o.bat ? o.c2 : o.c, { side: THREE.DoubleSide }), 0, 0, 0, 0);
    wing.rotation.x = -Math.PI / 2.4;
    w.add(wing); body.add(w); flaps.push(w);
  });
  // tail
  if (o.fan) for (let i = 0; i < 5; i++) body.add(part(cap(0.03, 0.6), o.fan, (i - 2) * 0.08, legH + 0.2, -0.45, 0).rotateX(-1.1 - Math.abs(i - 2) * 0.1));
  else if (!o.bat) body.add(part(cone(0.12, 0.3, 4), o.c, 0, legH + 0.36, -0.38).rotateX(-1.2));
  const leg = x => { const p = grp(x, legH, 0); p.add(part(cyl(0.025, 0.025, legH + 0.05, 5), o.bat ? o.c : "#e0a23a", 0, -legH / 2, 0, 0)); body.add(p); return p; };
  const legL = leg(-0.1), legR = leg(0.1);
  g.userData.parts = { body, legL, legR, headG };
  g.userData.flaps = flaps; g.userData.flapFast = o.bat || o.fly;
  g.userData.kind = "bird";
  return finish(g, o.s);
}

// ---------------------------------------------------------------- insects
function insect(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const y = o.fly ? 0.3 : 0.28;
  const thorax = part(sph(0.17), o.c, 0, y, 0); body.add(thorax);
  const abdLen = o.long ? 0.9 : 0.45;
  const abd = part(cap(0.15, abdLen), o.striped ? o.c2 : o.c2 || o.c, 0, y + (o.tailUp ? 0.05 : 0), -0.2 - abdLen / 2);
  abd.rotation.x = Math.PI / 2 + (o.long ? 0 : 0.15); abd.scale.set(o.long ? 0.6 : 1, 1, 1); body.add(abd);
  if (o.striped) for (let i = 0; i < 3; i++) { const b = part(new THREE.TorusGeometry(o.long ? 0.09 : 0.15, 0.03, 5, 12), o.c, 0, y, -0.3 - i * abdLen * 0.25, 0); body.add(b); }
  const headG = grp(0, y + 0.06, 0.2);
  headG.add(part(sph(0.13), o.c));
  eyes(headG, 0.13, 0.1, 0, null, 0.3);
  if (o.antenna || o.needle == null) [-1, 1].forEach(s => headG.add(part(cyl(0.008, 0.008, 0.35, 4), "#1c1c1e", s * 0.05, 0.16, 0.08, 0).rotateX(0.6)));
  if (o.needle) headG.add(part(cyl(0.01, 0.005, 0.35, 4), "#1c1c1e", 0, -0.05, 0.25, 0).rotateX(Math.PI / 2));
  body.add(headG);
  const flaps = [];
  for (let i = 0; i < (o.wings || 0); i++) [-1, 1].forEach(s => {
    const w = grp(s * 0.1, y + 0.12, -0.05 - (i ? 0.14 : 0));
    const wing = part(new THREE.CircleGeometry(o.long ? 0.42 : 0.28, 10), toon("#e8f4ff", { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), s * (o.long ? 0.4 : 0.25), 0, 0, 0);
    wing.rotation.x = -Math.PI / 2; wing.scale.set(1, 0.35, 1);
    w.add(wing); body.add(w); flaps.push(w);
  });
  const legs = [];
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
    const p = grp(s * 0.12, y - 0.02, 0.08 - i * 0.1);
    const len = o.hopper && i === 2 ? 0.55 : 0.32;
    p.add(part(cyl(0.015, 0.012, len, 4), o.c, s * len * 0.35, -0.12, 0, 0).rotateZ(s * 0.9));
    body.add(p); legs.push(p);
  });
  if (o.claws) [-1, 1].forEach(s => { const c = part(sph(0.1, 8, 6), o.c, s * 0.25, y, 0.35); c.scale.set(1, 0.6, 1.6); body.add(c); });
  if (o.stinger) {
    if (o.tailUp) { for (let i = 0; i < 4; i++) body.add(part(sph(0.07 - i * 0.008, 8, 6), o.c, 0, y + 0.12 + i * 0.12, -0.5 - i * 0.04 + (i > 2 ? 0.12 : 0))); body.add(part(cone(0.04, 0.15, 5), "#e8443a", 0, y + 0.6, -0.36).rotateX(2.2)); }
    else body.add(part(cone(0.04, 0.16, 5), "#1c1c1e", 0, y, -0.25 - abdLen).rotateX(-Math.PI / 2));
  }
  g.userData.parts = { body, legL: legs[0], legR: legs[1], armL: legs[4], armR: legs[5], headG };
  g.userData.flaps = flaps; g.userData.flapFast = true;
  g.userData.kind = "insect";
  if (o.hopper) g.userData.hop = true;
  return finish(g, o.s);
}

// ---------------------------------------------------------------- snail, frog, urchin
function snail(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const foot = part(cap(0.14, 0.5), o.c2, 0, 0.12, 0.05); foot.rotation.x = Math.PI / 2; foot.scale.set(1, 1, 0.5); body.add(foot);
  const shell = part(new THREE.TorusKnotGeometry(0.16, 0.1, 40, 8, 2, 3), o.c, 0, 0.42, -0.08); shell.scale.set(1, 1, 0.8); body.add(shell);
  const headG = grp(0, 0.2, 0.32);
  [-1, 1].forEach(s => { const st = part(cyl(0.015, 0.015, 0.22, 4), o.c2, s * 0.05, 0.1, 0, 0); headG.add(st); headG.add(part(sph(0.03, 6, 4), "#111", s * 0.05, 0.21, 0, 0)); });
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "snail";
  return finish(g, o.s);
}
function frog(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const t = part(sph(0.32), o.c, 0, 0.3, 0); t.scale.set(1.1, 0.7, 1); body.add(t);
  body.add(part(sph(0.24), o.c2, 0, 0.24, 0.1, 0));
  const headG = grp(0, 0.45, 0.18);
  [-1, 1].forEach(s => { headG.add(part(sph(0.09, 10, 8), o.c, s * 0.15, 0.05, 0)); headG.add(part(sph(0.05, 8, 6), "#111", s * 0.15, 0.08, 0.06, 0)); });
  body.add(headG);
  const leg = (x, z, big) => { const p = grp(x, 0.2, z); const l = part(sph(big ? 0.13 : 0.07, 8, 6), o.c, x > 0 ? 0.05 : -0.05, -0.1, 0); l.scale.set(1, 0.6, 1.4); p.add(l); body.add(p); return p; };
  const legL = leg(-0.2, 0.2), legR = leg(0.2, 0.2), armL = leg(-0.25, -0.15, true), armR = leg(0.25, -0.15, true);
  g.userData.parts = { body, legL, legR, armL, armR, headG }; g.userData.hop = true; g.userData.kind = "frog";
  return finish(g, o.s);
}
function urchin(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const core = part(sph(0.35, 12, 10), o.c, 0, 0.35, 0); body.add(core);
  for (let i = 0; i < 40; i++) {
    const v = new THREE.Vector3().randomDirection(); if (v.y < -0.3) continue;
    const sp = part(cone(0.025, 0.4, 4), o.c2, v.x * 0.35, 0.35 + v.y * 0.35, v.z * 0.35, 0);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); body.add(sp);
  }
  g.userData.parts = { body, headG: core }; g.userData.kind = "urchin";
  return finish(g, o.s);
}

// ---------------------------------------------------------------- four-legged animals
function quad(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const low = o.lizard || o.turtle;
  const L = o.lizard ? 0.9 : o.turtle ? 0.45 : 0.6, H = low ? 0.22 : o.legLong ? 0.55 : 0.4, W = o.turtle ? 0.36 : 0.3;
  const mat = o.ghostly ? toon(o.c, { transparent: true, opacity: 0.7 }) : o.glow ? toon(o.c, { emissive: o.glow, emissiveIntensity: 0.5 }) : toon(o.c);
  const torso = part(cap(W, L), mat, 0, H + W * 0.55, 0); torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, o.lizard ? 0.6 : 0.95); body.add(torso);
  if (o.saddle) { const s = part(cap(W * 1.03, L * 0.35), o.c2, 0, H + W * 0.55, -0.1, 0); s.rotation.x = Math.PI / 2; body.add(s); }
  if (o.turtle) { const sh = part(new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), o.c2, 0, H + 0.12, 0); sh.scale.set(1, 0.7, 1.15); body.add(sh); }
  if (o.stripes || o.spots) for (let i = 0; i < 8; i++) {
    const a = (i % 4) * 0.8 - 1.2, z = -L / 2 + (Math.floor(i / 4) + 0.5) * L / 2 + (i % 2) * 0.1;
    const m = part(o.stripes ? new THREE.BoxGeometry(0.05, 0.25, 0.06) : sph(0.05, 6, 4), o.stripes || o.spots, Math.sin(a) * W * 0.98, H + W * 0.55 + Math.cos(a) * W * 0.98, z, 0);
    m.rotation.z = -a; body.add(m);
  }
  if (o.mane) for (let i = 0; i < 7; i++) body.add(part(cone(0.06, 0.22, 4), o.c2 === o.c ? "#2a1d17" : "#2a1d17", 0, H + W * 1.45, L / 2 - i * 0.12, 0).rotateX(-0.3));
  if (o.sash) { const s = part(new THREE.TorusGeometry(W * 1.02, 0.04, 6, 16), o.sash, 0, H + W * 0.55, 0.1, 0); body.add(s); }
  // head
  const hr = o.turtle ? 0.16 : o.lizard ? 0.2 : 0.24;
  const headG = grp(0, H + W * (o.monkey ? 1.6 : o.lizard || o.turtle ? 0.5 : 1.05), L / 2 + W * (o.lizard ? 0.9 : 0.75));
  const head = part(sph(hr, 16, 12), mat); head.scale.set(1, 0.9, o.lizard ? 1.3 : 1); headG.add(head);
  const sn = o.croc ? 0.4 : o.snout || (o.lizard ? 0.15 : 0);
  if (sn) headG.add(part(cap(hr * (o.croc ? 0.4 : 0.5), sn), o.croc ? o.c : o.c2 || o.c, 0, -hr * 0.25, hr * 0.9 + sn * 0.3).rotateX(Math.PI / 2));
  if (o.mask) headG.add(part(sph(hr * 0.6, 10, 8), o.mask, 0, hr * 0.15, hr * 0.55, 0));
  if (o.bignose) headG.add(part(sph(hr * 0.35, 10, 8), "#d8a47a", 0, -hr * 0.2, hr * 1.05));
  eyes(headG, hr, hr * 0.78, 0, o.eye || null);
  if (o.ears === "round") [-1, 1].forEach(s => headG.add(part(sph(hr * 0.3, 8, 6), o.c, s * hr * 0.7, hr * 0.7, 0)));
  if (o.ears === "point") [-1, 1].forEach(s => headG.add(part(cone(hr * 0.25, hr * 0.6, 4), o.c, s * hr * 0.55, hr * 0.85, 0)));
  if (o.ears === "big") [-1, 1].forEach(s => { const e = part(sph(hr * 0.9, 10, 8), o.c, s * hr * 1.0, hr * 0.1, -hr * 0.2); e.scale.set(0.25, 1.1, 1); headG.add(e); });
  if (o.horns) [-1, 1].forEach(s => {
    const h = part(cone(hr * 0.15, hr * (o.horns === "wide" ? 1.6 : 1.0), 6), "#e8dcc0", s * hr * 0.6, hr * 0.7, 0);
    h.rotation.z = s * (o.horns === "wide" ? -1.3 : o.horns === "up" ? -0.3 : o.horns === "curl" ? -0.8 : -0.1);
    if (o.horns === "curl") h.rotation.x = -0.8;
    headG.add(h);
  });
  if (o.antlers) [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) headG.add(part(cyl(0.015, 0.02, 0.3, 4), "#c9b892", s * (hr * 0.5 + i * 0.05), hr + 0.1 + i * 0.08, -i * 0.03, 0).rotateZ(s * (-0.4 - i * 0.3))); });
  if (o.horn) headG.add(part(cone(hr * 0.2, hr * 0.8, 6), "#e8dcc0", 0, hr * 0.1, hr * 1.3).rotateX(-0.6));
  if (o.tusks) [-1, 1].forEach(s => headG.add(part(cone(0.03, o.tusksUp ? 0.35 : 0.22, 6), "#f2efe6", s * hr * 0.4, -hr * 0.3, hr * 1.1, 0).rotateX(o.tusksUp ? -2.4 : -0.9)));
  if (o.trunk) headG.add(part(cap(hr * 0.25, 0.7), o.c, 0, -hr * 0.9, hr * 0.8).rotateX(0.25));
  if (o.beard) headG.add(part(cone(0.05, 0.18, 5), "#c9c0b0", 0, -hr * 0.8, hr * 0.6).rotateX(Math.PI));
  body.add(headG);
  // legs
  const legR_ = o.turtle ? 0.08 : 0.07 * (o.legLong ? 0.8 : 1);
  const leg = (x, z) => { const p = grp(x, H, z); p.add(part(cap(legR_, H * 0.7), o.socks ? "#f2efe6" : mat, 0, -H / 2, 0)); body.add(p); return p; };
  const legL = leg(-W * 0.7, L / 2 - 0.05), legR = leg(W * 0.7, L / 2 - 0.05);
  const armL = leg(W * 0.7, -L / 2 + 0.05), armR = leg(-W * 0.7, -L / 2 + 0.05);
  if (low) { [legL, legR, armL, armR].forEach((l, i) => (l.rotation.z = (i % 2 ? -1 : 1) * (i < 2 ? 0.35 : -0.35))); }
  // tail
  if (o.lizard) { const t = part(cone(W * 0.7, 1.4, 8), mat, 0, H + 0.12, -L - 0.4); t.rotation.x = -Math.PI / 2; body.add(t); }
  else if (o.tail === "long") body.add(part(cap(0.04, 0.6), o.stripes ? o.c : o.c, 0, H + W * 0.9, -L / 2 - 0.35).rotateX(-0.6));
  else if (o.tail === "thin") body.add(part(cyl(0.015, 0.01, 0.6, 4), "#d8a0a0", 0, H + 0.2, -L / 2 - 0.35, 0).rotateX(-1.3));
  else if (o.tail === "curl") body.add(part(new THREE.TorusGeometry(0.12, 0.035, 5, 12, Math.PI * 1.5), o.c, 0, H + W * 1.2, -L / 2 - 0.1).rotateY(Math.PI / 2));
  g.userData.parts = { body, legL, legR, armL, armR, headG }; g.userData.kind = "beast";
  return finish(g, o.s);
}

// ---------------------------------------------------------------- fish (hovering, flapping fins)
function fish(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const t = part(sph(0.35, 16, 12), o.c, 0, 0.4, 0); t.scale.set(o.dolphin ? 0.8 : 0.55, 0.75, 1.5); body.add(t);
  const belly = part(sph(0.28, 12, 10), o.c2, 0, 0.32, 0.05, 0); belly.scale.set(0.45, 0.5, 1.3); body.add(belly);
  const tail = part(cone(0.22, 0.3, 4), o.c, 0, 0.4, -0.6); tail.rotation.x = -Math.PI / 2; tail.scale.set(o.dolphin ? 1.6 : 0.2, 1, 1.4); body.add(tail);
  if (o.shark) { const f = part(cone(0.18, 0.5, 4), o.c, 0, 0.8, -0.05); f.scale.set(0.25, 1, 1); body.add(f); }
  else { const dorsal = part(cone(0.1, 0.25, 4), o.c, 0, 0.7, 0); dorsal.rotation.x = -0.4; dorsal.scale.set(0.3, 1, 1); body.add(dorsal); }
  const headG = grp(0, 0.45, 0.45);
  eyes(headG, 0.22, 0.04, 0.02, o.eye || null, 0.22);
  if (o.shark) for (let i = 0; i < 5; i++) headG.add(part(cone(0.02, 0.06, 3), "#ffffff", -0.1 + i * 0.05, -0.12, 0.08, 0).rotateX(Math.PI));
  body.add(headG);
  const flaps = [];
  [-1, 1].forEach(s => { const w = grp(s * 0.18, 0.35, 0.15); const f = part(cone(0.1, o.wingfins ? 0.6 : 0.25, 3), o.c2, s * (o.wingfins ? 0.3 : 0.1), 0, 0, 0); f.rotation.z = s * Math.PI / 2; f.scale.set(1, 1, 0.2); w.add(f); body.add(w); flaps.push(w); });
  g.userData.parts = { body, headG }; g.userData.flaps = flaps; g.userData.flapFast = o.wingfins;
  g.userData.swim = true; if (o.hop) g.userData.hop = true;
  g.userData.kind = "fish";
  return finish(g, o.s);
}

// ---------------------------------------------------------------- crab, jelly, snakes (built in monsters.js style)
function crab(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const shell = part(sph(0.45, 16, 10), o.c, 0, 0.5, 0); shell.scale.set(1.35, 0.55, 1); body.add(shell);
  if (o.shell) { const sh = part(new THREE.TorusKnotGeometry(0.22, 0.12, 40, 8, 2, 3), o.shell, 0, 0.85, -0.15); body.add(sh); }
  [-1, 1].forEach(s => { const st = part(cap(0.03, 0.15), o.c, s * 0.15, 0.78, 0.3, 0); st.add(part(sph(0.06, 8, 6), "#111", 0, 0.12, 0, 0)); body.add(st); });
  const claw = s => { const p = grp(s * 0.55, 0.5, 0.3); p.add(part(cap(0.07, 0.3), o.c, s * 0.12, 0, 0.12).rotateZ(s * 1.0)); const pc = part(sph(0.2, 12, 8), o.c, s * 0.32, 0.12, 0.3); pc.scale.set(1, 0.7, 1.3); p.add(pc); body.add(p); return p; };
  const armL = claw(-1), armR = claw(1);
  const legs = [];
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => { const p = grp(s * 0.45, 0.42, 0.1 - i * 0.22); p.add(part(cap(0.04, 0.35), o.c, s * 0.2, -0.15, 0).rotateZ(s * 0.9)); body.add(p); legs.push(p); });
  g.userData.parts = { body, armL, armR, legL: legs[0], legR: legs[1], headG: shell }; g.userData.kind = "crab";
  return finish(g, o.s);
}
function jelly(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const bell = part(new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(o.c, { transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 1.2, 0);
  body.add(bell); bell.add(part(sph(0.25, 12, 8), glow(o.c2, 1.2), 0, 0.15, 0, 0));
  const tent = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const t = part(cap(0.035, 0.75), toon(o.c, { transparent: true, opacity: 0.8 }), Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35, 0); body.add(t); tent.push(t); }
  g.userData.parts = { body, headG: bell }; g.userData.tentacles = tent; g.userData.kind = "float";
  return finish(g, o.s);
}
function snake(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const segs = [];
  for (let i = 0; i < o.n; i++) {
    const r = o.r * (1 - i / o.n * 0.6);
    const up = o.upright && i < 4 ? (4 - i) * o.r * 1.1 : 0;
    const s = part(sph(r, 12, 10), i % 3 === 1 && o.c2 ? o.c2 : o.c, 0, r + up, -i * o.r * 1.4 + (o.upright && i < 4 ? i * o.r * 0.5 : 0));
    s.scale.set(1, 0.85, 1.25); body.add(s); segs.push(s);
    if (o.hairy) for (let k = 0; k < 3; k++) s.add(part(cone(0.02, 0.15, 3), o.c2, (k - 1) * 0.06, r * 0.9, 0, 0));
  }
  const headG = grp(0, o.r * 1.6 + (o.upright ? 4.4 * o.r : 0), o.r * 1.4);
  const head = part(sph(o.r * 1.25, 14, 10), o.c); head.scale.set(1, 0.75, 1.35); headG.add(head);
  [-1, 1].forEach(s => headG.add(part(sph(o.r * 0.25, 8, 6), o.eye ? glow(o.eye) : toon("#111"), s * o.r * 0.55, o.r * 0.35, o.r * 0.9, 0)));
  if (o.crest) for (let i = 0; i < 4; i++) headG.add(part(cone(o.r * 0.25, o.r * 0.9, 5), o.crest, 0, o.r * 0.7, -o.r * 0.3 - i * o.r * 0.35, 0).rotateX(-0.6));
  if (o.whisker) [-1, 1].forEach(s => headG.add(part(cap(o.r * 0.06, o.r * 2), o.crest || o.c2, s * o.r * 0.9, 0, o.r * 1.2, 0).rotateZ(s * 1.2)));
  if (o.crown) headG.add(part(new THREE.CylinderGeometry(o.r * 0.6, o.r * 0.8, o.r * 0.6, 8, 1, true), toon("#e0b04a", { side: THREE.DoubleSide }), 0, o.r * 1.0, 0, 0));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.segments = segs; g.userData.kind = "snake";
  return finish(g, o.s);
}

// ---------------------------------------------------------------- humanoids (rig based)
const LOOK = (o, gender = o.gender || "m") => ({ gender, hair: o.hair ?? 0, hairColor: o.hairColor ?? 0, face: o.angry ? 1 : 4 });
function human(o) {
  const c = character({ shirt: o.bare ? o.skin : o.shirt, pants: o.pants, skinColor: o.skin, hat: o.hat === "helmet" ? null : o.hat, hatColor: o.hatColor, sash: o.sash,
    weapon: o.weapon, angry: o.angry, look: LOOK(o), scale: o.s || 1, robe: o.robe });
  const J = c.userData.rig;
  if (o.hat === "helmet") { const h = part(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), o.hatColor || "#b8322a", 0, 0.05, 0); J.head.add(h); J.head.add(part(new THREE.BoxGeometry(0.32, 0.1, 0.05), toon("#1c2a3a", { transparent: true, opacity: 0.8 }), 0, 0.0, 0.26, 0)); }
  if (o.vest) { const v = part(new THREE.CylinderGeometry(0.2, 0.18, 0.3, 12, 1, true), toon(o.vest, { side: THREE.DoubleSide }), 0, 0.3, 0, 0); v.scale.z = 0.8; J.spine.add(v); }
  if (o.glowEyes) [-1, 1].forEach(s => J.head.add(part(sph(0.03, 6, 4), glow(o.glowEyes, 2), s * 0.09, 0.03, 0.25, 0)));
  if (o.fangs) [-1, 1].forEach(s => J.head.add(part(cone(0.025, 0.09, 4), "#ffffff", s * 0.07, -0.13, 0.23, 0).rotateX(Math.PI)));
  if (o.scooter) {
    const sc = new THREE.Group();
    sc.add(part(new THREE.BoxGeometry(0.4, 0.25, 1.2), o.scooter, 0, 0.35, 0));
    sc.add(part(new THREE.BoxGeometry(0.42, 0.5, 0.25), o.scooter, 0, 0.6, 0.55));
    sc.add(part(cyl(0.02, 0.02, 0.6, 5), "#1c1c1e", 0, 0.95, 0.62, 0).rotateZ(Math.PI / 2));
    [0.5, -0.5].forEach(z => { const w = part(new THREE.TorusGeometry(0.18, 0.07, 6, 14), "#1c1c1e", 0, 0.2, z); w.rotation.y = Math.PI / 2; sc.add(w); });
    sc.add(part(sph(0.07, 8, 6), glow("#ffe7a0", 2), 0, 0.7, 0.7, 0));
    c.add(sc);
    J.hips.position.y += 0.25;
  }
  if (o.pole) { c.add(part(cyl(0.04, 0.04, 1.2, 6), "#6a4a2a", 0, 0.4, 0)); J.lHip.visible = J.rHip.visible = false; c.userData.hop = true; }
  if (o.hop) c.userData.hopRig = true;
  if (o.translucent) c.traverse(m => { if (m.material && m.material !== OUT && m.material.isMeshToonMaterial) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.7; } });
  return c;
}
function ghost(o) {
  const c = character({ shirt: o.robe, pants: o.robe, robe: o.robe, skinColor: o.skin, look: LOOK(o, o.gender || "f"), angry: true, weapon: o.weapon || null, scale: o.s || 1 });
  const J = c.userData.rig;
  if (o.gender === "f" || !o.gender) J.head.add(part(cap(0.22, 0.9), "#141010", 0, -0.55, -0.12, 0));      // long hair down the back
  [-1, 1].forEach(s => J.head.add(part(sph(0.03, 6, 4), glow("#ff3a2a", 1.6), s * 0.09, 0.03, 0.25, 0)));
  if (o.tall) { J.spine.scale.y = o.tall; J.lSh.scale.y = J.rSh.scale.y = o.tall * 0.9; }
  if (o.hole) J.spine.add(part(new THREE.CircleGeometry(0.1, 12), "#1c0a0a", 0, 0.28, -0.17, 0).rotateY(Math.PI));
  if (o.crown) J.head.add(part(new THREE.CylinderGeometry(0.2, 0.25, 0.14, 10, 1, true), toon("#e0b04a", { side: THREE.DoubleSide }), 0, 0.26, 0, 0));
  if (o.crawl) { c.userData.crawl = true; }
  c.traverse(m => { if (m.material && m.material !== OUT && m.material.isMeshToonMaterial) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.88; } });
  c.userData.ghost = true;
  return c;
}
function hairy(o) {
  const c = character({ shirt: o.c, pants: o.c, skinColor: o.skin, angry: true, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, scale: o.s || 1, weapon: o.weapon || null });
  const J = c.userData.rig;
  for (let i = 0; i < 12; i++) J.spine.add(part(cone(0.06, 0.25, 5), o.stripes ? "#1c1c1e" : "#1d1714", Math.cos(i) * 0.18, 0.15 + (i % 4) * 0.1, Math.sin(i) * 0.14 - 0.05, 0).rotateX(Math.sin(i) * 0.7));
  if (o.fangs) [-1, 1].forEach(s => J.head.add(part(cone(0.03, 0.12, 4), "#ffffff", s * 0.08, -0.13, 0.23, 0).rotateX(Math.PI)));
  if (o.crown) J.head.add(part(new THREE.TorusGeometry(0.28, 0.035, 6, 20), "#d9b25a", 0, 0.12, 0, 0).rotateX(Math.PI / 2));
  if (o.tongue) J.head.add(part(cap(0.05, 0.4), "#d6332a", 0, -0.3, 0.22, 0));
  [-1, 1].forEach(s => J.head.add(part(sph(0.035, 6, 4), glow("#ff3a2a", 1.8), s * 0.09, 0.03, 0.25, 0)));
  return c;
}
function ape(o) {
  const c = character({ shirt: o.c, pants: o.c, skinColor: o.bear ? "#c9a07a" : "#a07050", look: { gender: "m", hair: 7, hairColor: 2, face: o.bear ? 1 : 4 }, scale: o.s || 1 });
  const J = c.userData.rig;
  J.lSh.scale.y = J.rSh.scale.y = o.bear ? 1 : 1.35;                        // long arms
  for (let i = 0; i < 10; i++) J.spine.add(part(cone(0.05, 0.2, 4), o.c2 || o.c, Math.cos(i) * 0.19, 0.1 + (i % 4) * 0.1, Math.sin(i) * 0.15, 0).rotateX(Math.sin(i) * 0.7));
  if (o.bear) { J.head.add(part(sph(0.1, 8, 6), "#c9a07a", 0, -0.06, 0.24)); const chestMark = part(sph(0.08, 8, 6), o.c2, 0, 0.38, 0.17, 0); chestMark.scale.set(1.5, 0.6, 0.4); J.spine.add(chestMark); [-1, 1].forEach(s => J.head.add(part(sph(0.07, 8, 6), o.c, s * 0.2, 0.22, 0))); }
  if (o.crown) J.head.add(part(new THREE.TorusGeometry(0.28, 0.035, 6, 20), "#d9b25a", 0, 0.12, 0, 0).rotateX(Math.PI / 2));
  c.userData.styleHint = "brawler";
  return c;
}
function statue(o, golem = false) {
  const c = character({ shirt: o.c, pants: o.c2 || o.c, skinColor: o.c, shoes: o.c2 || o.c, weapon: o.weapon || null, angry: true,
    look: { gender: "m", hair: 5, hairColor: 5, face: 1 }, scale: o.s || 1 });
  const J = c.userData.rig;
  if (o.flat) c.scale.z *= 0.35;
  if (o.fangs) [-1, 1].forEach(s => J.head.add(part(cone(0.03, 0.12, 4), "#e8e0d0", s * 0.08, -0.13, 0.23, 0).rotateX(Math.PI)));
  if (golem) for (let i = 0; i < 8; i++) J.spine.add(part(new THREE.DodecahedronGeometry(0.1 + (i % 3) * 0.03), o.c2, Math.cos(i * 1.7) * 0.2, 0.1 + (i % 4) * 0.12, Math.sin(i * 1.7) * 0.15));
  [-1, 1].forEach(s => J.head.add(part(sph(0.03, 6, 4), glow(golem ? "#ffb03a" : "#7ad0ff", 1.8), s * 0.09, 0.03, 0.25, 0)));
  c.userData.stone = true;
  return c;
}
function mermaid(o) {
  const c = character({ shirt: o.robe || o.c, pants: o.c, robe: o.c, skinColor: o.skin, look: { gender: "f", hair: o.hair ?? 3, hairColor: o.hairColor ?? 0, face: 2 }, scale: o.s || 1, weapon: o.s > 1.5 ? null : "tombak" });
  const J = c.userData.rig;
  J.lHip.visible = J.rHip.visible = false;
  const tail = part(cone(0.25, 0.4, 4), o.c, 0, -0.62, -0.1); tail.rotation.x = Math.PI; tail.scale.set(1.6, 1, 0.3); J.hips.add(tail);
  if (o.crown) J.head.add(part(new THREE.CylinderGeometry(0.2, 0.25, 0.16, 10, 1, true), toon("#e0b04a", { side: THREE.DoubleSide }), 0, 0.26, 0, 0));
  c.userData.ghost = true;
  return c;
}

// ---------------------------------------------------------------- small special plans
function jelangkung(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  body.add(part(cyl(0.04, 0.04, 1.1, 6), "#8a6a3a", 0, 0.75, 0));
  body.add(part(cyl(0.035, 0.035, 0.9, 6), "#8a6a3a", 0, 1.05, 0).rotateZ(Math.PI / 2));
  const cloth = part(new THREE.ConeGeometry(0.35, 0.8, 10, 1, true), toon(o.c2, { side: THREE.DoubleSide }), 0, 0.85, 0); body.add(cloth);
  const headG = grp(0, 1.38, 0);
  headG.add(part(sph(0.2, 12, 10), o.c));
  eyes(headG, 0.2, 0.17, 0, "#ff3a2a", 0.2);
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.jerky = true; g.userData.kind = "float";
  return finish(g, o.s);
}
function floatingHead(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const headG = grp(0, 1.5, 0);
  const stone = o.kala;
  headG.add(part(sph(0.45, 18, 14), stone ? o.c : o.c));
  for (let i = 0; i < (stone ? 0 : 16); i++) { const a = i / 16 * Math.PI * 2; const h = part(cap(0.06, 0.6), "#1d1714", Math.cos(a) * 0.38, 0.2, Math.sin(a) * 0.38 - 0.08, 0); h.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); headG.add(h); }
  [-1, 1].forEach(s => { headG.add(part(sph(0.12, 12, 10), toon("#ffffff"), s * 0.16, 0.08, 0.36, 0)); headG.add(part(sph(0.06, 8, 6), glow(o.palasik ? "#ffe14d" : "#ff2a1a", 2), s * 0.16, 0.08, 0.46, 0)); headG.add(part(cone(0.04, 0.16, 5), toon("#ffffff"), s * 0.12, -0.22, 0.36, 0).rotateX(Math.PI)); });
  if (stone) { headG.add(part(new THREE.BoxGeometry(0.6, 0.12, 0.2), o.c2, 0, 0.3, 0.32)); [-1, 1].forEach(s => headG.add(part(cone(0.1, 0.4, 6), o.c2, s * 0.45, 0.15, 0).rotateZ(s * -1.2))); }
  if (o.leak) headG.add(part(cap(0.07, 0.5), "#d6332a", 0, -0.45, 0.36, 0));
  if (o.kuyang) for (let i = 0; i < 4; i++) headG.add(part(cap(0.03, 0.5), glow("#ff6a8a", 0.8), (i - 1.5) * 0.08, -0.6, 0, 0));
  body.add(headG);
  const light = new THREE.PointLight(o.palasik ? "#ffe14d" : "#ff4a2a", 1.2, 5); light.position.y = 1.5; body.add(light);
  g.userData.parts = { body, headG }; g.userData.kind = "float";
  return finish(g, o.s);
}
function stupaGuard(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const s = B.stupa(0.8); body.add(s);
  const headG = grp(0, 1.0, 0.6);
  [-1, 1].forEach(x => headG.add(part(sph(0.07, 8, 6), glow("#7ad0ff", 2), x * 0.2, 0, 0, 0)));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "stupa";
  return finish(g, o.s);
}
function bade(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  for (let i = 0; i < 6; i++) { const w = 1.1 - i * 0.15; body.add(part(new THREE.BoxGeometry(w, 0.25, w), i % 2 ? o.c : o.c2, 0, 0.6 + i * 0.3, 0)); body.add(part(cone(w * 0.75, 0.15, 4), "#3a2a1a", 0, 0.78 + i * 0.3, 0).rotateY(Math.PI / 4)); }
  body.add(part(cone(0.2, 0.5, 6), o.c, 0, 2.6, 0));
  const headG = grp(0, 1.0, 0.56);
  [-1, 1].forEach(x => headG.add(part(sph(0.07, 8, 6), glow("#ff6a1a", 2), x * 0.2, 0, 0, 0)));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "float";
  return finish(g, o.s);
}
function barong(o) {
  const q = quad({ c: o.c, c2: o.c2, s: 1, snout: 0.18, mane: true, ears: "point", eye: "#ffffff", tail: "long" });
  const { headG, body } = q.userData.parts;
  headG.add(part(new THREE.BoxGeometry(0.5, 0.35, 0.12), o.c2, 0, 0.05, 0.25));
  [-1, 1].forEach(s => headG.add(part(sph(0.1, 10, 8), "#ffffff", s * 0.13, 0.1, 0.32, 0)));
  for (let i = 0; i < 18; i++) body.add(part(cone(0.07, 0.4, 4), i % 2 ? "#f2efe6" : "#d9b25a", Math.cos(i) * 0.32, 0.6, 0.3 - (i % 6) * 0.15, 0).rotateZ(Math.cos(i) * 1.5));
  q.scale.setScalar(o.s || 1);
  return q;
}
function fireSpirit(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const core = part(sph(0.5, 18, 14), glow(o.c, 1.6), 0, 1.1, 0, 1.05); body.add(core);
  core.add(part(sph(0.36, 14, 10), glow("#ffd23a", 2), 0, 0, 0.18, 0));
  [-1, 1].forEach(s => { core.add(part(sph(0.07, 8, 6), toon("#2a1000"), s * 0.16, 0.08, 0.47, 0)); });
  if (o.djinn) [-1, 1].forEach(s => body.add(part(cap(0.08, 0.5), glow(o.c, 1.2), s * 0.55, 1.0, 0.1).rotateZ(s * 0.8)));
  const flames = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const f = part(cone(0.16, 0.7, 6), glow(i % 2 ? "#ff9a2a" : "#ffcc33", 1.8), Math.cos(a) * 0.32, 1.5, Math.sin(a) * 0.32, 0); f.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); body.add(f); flames.push(f); }
  const light = new THREE.PointLight("#ff8a2a", 2.5, 7); light.position.y = 1.1; body.add(light);
  g.userData.parts = { body, headG: core }; g.userData.flames = flames; g.userData.kind = "float";
  return finish(g, o.s);
}

export function buildBody(spec, monsterBodyFallback) {
  const o = spec;
  switch (o.k) {
    case "bird": return bird(o);
    case "insect": return insect(o);
    case "snail": return snail(o);
    case "frog": return frog(o);
    case "worm": return snake({ ...o, n: o.n || 6, r: 0.13 * (o.s || 1) / (o.s || 1), s: o.s });
    case "urchin": return urchin(o);
    case "quad": return quad(o);
    case "chicken": { const c = M.monsterModel("ayam"); c.scale.setScalar(o.s || 1); return c; }
    case "human": return human(o);
    case "snake": return snake(o);
    case "crab": return crab(o);
    case "jelly": return jelly(o);
    case "fish": return fish(o);
    case "ape": return ape(o);
    case "golem": return statue({ ...o, c: o.c, c2: o.c2 }, true);
    case "statue": return statue(o);
    case "tuyul": return character({ tuyul: true, skinColor: o.c, scale: o.s || 0.8 });
    case "jelangkung": return jelangkung(o);
    case "ghost": return ghost(o);
    case "hairy": return hairy(o);
    case "head": return floatingHead(o);
    case "stupa": return stupaGuard(o);
    case "bade": return bade(o);
    case "barong": return barong(o);
    case "mermaid": return mermaid(o);
    case "fire": return fireSpirit(o);
    default: return monsterBodyFallback(o.k);
  }
}
