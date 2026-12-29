// Monster bodies. Humanoid monsters reuse the character rig (toon shading + outlines);
// animals, spirits and bosses are built here with the same cel look.
import * as THREE from "./lib/three.min.js";
import { character, toon } from "./rig.js";
import * as M from "./models.js";
import { LOOKS } from "./monster_looks.js";
import { buildBody } from "./bodies.js";
import * as K from "./creatures.js";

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
const glow = (color, i = 1.4) => toon(color, { emissive: color, emissiveIntensity: i });
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

// generic four-legged animal. o: colours and proportions
function quadruped_old(o) {
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const L = o.len, H = o.legH, W = o.wid;
  const torso = part(cap(W, L), o.body, 0, H + W * 0.6, 0);
  torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, o.tall || 1);
  body.add(torso);
  if (o.belly) { const b = part(cap(W * 0.8, L * 0.8), o.belly, 0, H + W * 0.35, 0.02, 0); b.rotation.x = Math.PI / 2; body.add(b); }
  const headG = grp(0, H + W * (o.headUp || 1.1), L / 2 + W * 0.7);
  const head = part(sph(o.head, 16, 12), o.body);
  head.scale.set(1, 0.9, o.snout ? 1.3 : 1);
  headG.add(head);
  if (o.snout) headG.add(part(cap(o.head * 0.45, o.snout), o.snoutC || o.body, 0, -o.head * 0.25, o.head * 0.9).rotateX(Math.PI / 2));
  const eye = toon("#111111");
  headG.add(part(sph(o.head * 0.14, 8, 6), o.eye ? glow(o.eye) : eye, -o.head * 0.45, o.head * 0.25, o.head * 0.75, 0),
            part(sph(o.head * 0.14, 8, 6), o.eye ? glow(o.eye) : eye, o.head * 0.45, o.head * 0.25, o.head * 0.75, 0));
  body.add(headG);
  const leg = (x, z) => {
    const p = grp(x, H, z);
    p.add(part(cap(o.legR, H * 0.7), o.leg || o.body, 0, -H / 2, 0));
    p.add(part(sph(o.legR * 1.15, 8, 6), o.foot || o.leg || o.body, 0, -H + o.legR * 0.6, o.legR * 0.4, 0));
    body.add(p); return p;
  };
  const legL = leg(-W * 0.7, L / 2 - 0.05), legR = leg(W * 0.7, L / 2 - 0.05);
  const armL = leg(W * 0.7, -L / 2 + 0.05), armR = leg(-W * 0.7, -L / 2 + 0.05);   // hind legs swing like arms
  g.userData.parts = { body, legL, legR, armL, armR, headG };
  g.userData.kind = "beast";
  g.userData.extra = { body, headG, L, H, W };
  return g;
}

function snake_old(o) {
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const segs = [];
  for (let i = 0; i < o.n; i++) {
    const r = o.r * (1 - i / o.n * 0.6);
    const s = part(sph(r, 12, 10), i % 3 === 1 ? o.band : o.color, 0, r, -i * o.r * 1.4);
    s.scale.set(1, 0.85, 1.25);
    body.add(s); segs.push(s);
  }
  const headG = grp(0, o.r * 1.6, o.r * 1.4);
  const head = part(sph(o.r * 1.25, 14, 10), o.color);
  head.scale.set(1, 0.75, 1.35);
  headG.add(head);
  headG.add(part(sph(o.r * 0.25, 8, 6), glow(o.eye || "#ffdd33"), -o.r * 0.55, o.r * 0.35, o.r * 0.9, 0),
            part(sph(o.r * 0.25, 8, 6), glow(o.eye || "#ffdd33"), o.r * 0.55, o.r * 0.35, o.r * 0.9, 0));
  const tongue = part(new THREE.BoxGeometry(o.r * 0.12, o.r * 0.04, o.r * 0.9), "#d6332a", 0, -o.r * 0.2, o.r * 1.8, 0);
  headG.add(tongue);
  if (o.crest) for (let i = 0; i < 4; i++) headG.add(part(new THREE.ConeGeometry(o.r * 0.25, o.r * 0.9, 5), o.crest, 0, o.r * 0.7, -o.r * 0.3 - i * o.r * 0.35, 0).rotateX(-0.6));
  if (o.whisker) [-1, 1].forEach(s => headG.add(part(cap(o.r * 0.06, o.r * 2), o.crest, s * o.r * 0.9, 0, o.r * 1.2, 0).rotateZ(s * 1.2)));
  body.add(headG);
  g.userData.parts = { body, headG };
  g.userData.segments = segs;
  g.userData.kind = "snake";
  return g;
}

function crab_old() {
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const shell = part(sph(0.45, 16, 10), "#d8502a", 0, 0.55, 0);
  shell.scale.set(1.35, 0.55, 1);
  body.add(shell);
  shell.add(part(sph(0.2, 10, 8), "#f08a5a", 0, 0.25, 0.25, 0));
  [-1, 1].forEach(s => {
    const stalk = part(cap(0.03, 0.15), "#d8502a", s * 0.15, 0.82, 0.3, 0);
    stalk.add(part(sph(0.06, 8, 6), "#111", 0, 0.12, 0, 0));
    body.add(stalk);
  });
  const claw = s => {
    const p = grp(s * 0.55, 0.55, 0.3);
    p.add(part(cap(0.07, 0.3), "#d8502a", s * 0.12, 0, 0.12).rotateZ(s * 1.0));
    const pincer = part(sph(0.2, 12, 8), "#e8643a", s * 0.32, 0.12, 0.3);
    pincer.scale.set(1, 0.7, 1.3);
    p.add(pincer);
    body.add(p); return p;
  };
  const armL = claw(-1), armR = claw(1);
  const legs = [];
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
    const p = grp(s * 0.45, 0.45, 0.1 - i * 0.22);
    p.add(part(cap(0.04, 0.35), "#b8401a", s * 0.2, -0.15, 0).rotateZ(s * 0.9));
    body.add(p); legs.push(p);
  });
  g.userData.parts = { body, armL, armR, legL: legs[0], legR: legs[1], headG: shell };
  g.userData.kind = "crab";
  return g;
}

function jellyfish_old() {
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const bell = part(new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon("#c9a0ff", { transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 1.2, 0);
  body.add(bell);
  bell.add(part(sph(0.25, 12, 8), glow("#ff7ae0", 1.2), 0, 0.15, 0, 0));
  const tent = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const t = part(cap(0.035, 0.75), toon("#e0c8ff", { transparent: true, opacity: 0.8 }), Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35, 0);
    body.add(t); tent.push(t);
  }
  g.userData.parts = { body, headG: bell };
  g.userData.tentacles = tent;
  g.userData.kind = "float";
  return g;
}

function banaspati() {
  // a living fireball with a scowling face and licking flames
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const core = part(sph(0.5, 18, 14), glow("#ff7a1a", 1.6), 0, 1.1, 0, 1.05);
  body.add(core);
  core.add(part(sph(0.36, 14, 10), glow("#ffd23a", 2), 0, 0, 0.18, 0));
  [-1, 1].forEach(s => {
    core.add(part(sph(0.07, 8, 6), toon("#2a1000"), s * 0.16, 0.08, 0.47, 0));
    const brow = part(new THREE.BoxGeometry(0.16, 0.03, 0.03), toon("#2a1000"), s * 0.16, 0.18, 0.46, 0);
    brow.rotation.z = s * 0.4; core.add(brow);
  });
  core.add(part(new THREE.BoxGeometry(0.2, 0.05, 0.03), toon("#2a1000"), 0, -0.12, 0.48, 0));
  const flames = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const f = part(new THREE.ConeGeometry(0.16, 0.7, 6), glow(i % 2 ? "#ff9a2a" : "#ffcc33", 1.8), Math.cos(a) * 0.32, 1.5, Math.sin(a) * 0.32, 0);
    f.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    body.add(f); flames.push(f);
  }
  const light = new THREE.PointLight("#ff8a2a", 2.5, 7);
  light.position.y = 1.1; body.add(light);
  g.userData.parts = { body, headG: core };
  g.userData.flames = flames;
  g.userData.kind = "float";
  return g;
}

function pocong() {
  // a figure wrapped in a white shroud, tied at the head, hopping
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const shroud = toon("#f2efe6");
  const wrap = part(cap(0.3, 1.0), shroud, 0, 0.95, 0);
  wrap.scale.set(1, 1, 0.85);
  body.add(wrap);
  for (const y of [0.45, 0.85, 1.25]) {
    const band = part(new THREE.TorusGeometry(0.31, 0.025, 6, 18), toon("#d8d2c0"), 0, y, 0, 0);
    band.rotation.x = Math.PI / 2; band.scale.set(1, 0.85, 1); body.add(band);
  }
  const headG = grp(0, 1.7, 0);
  headG.add(part(sph(0.3, 16, 12), shroud));
  headG.add(part(sph(0.17, 12, 10), toon("#8a9a88"), 0, -0.02, 0.17, 0));           // face in the opening
  [-1, 1].forEach(s => headG.add(part(sph(0.035, 8, 6), glow("#ff3a2a"), s * 0.06, 0.02, 0.31, 0)));
  headG.add(part(new THREE.ConeGeometry(0.1, 0.3, 6), shroud, 0, 0.36, 0));        // the tie on top
  headG.add(part(new THREE.TorusGeometry(0.05, 0.02, 5, 10), toon("#d8d2c0"), 0, 0.27, 0, 0).rotateX(Math.PI / 2));
  body.add(headG);
  g.userData.parts = { body, headG };
  g.userData.hop = true;
  g.userData.kind = "pocong";
  return g;
}

function leak() {
  // floating Balinese Leak head: wild hair, fangs, glowing eyes, long tongue
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const headG = grp(0, 1.5, 0);
  const head = part(sph(0.45, 18, 14), "#c97a4a");
  headG.add(head);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const h = part(cap(0.06, 0.6), "#1d1714", Math.cos(a) * 0.38, 0.2 + Math.sin(i) * 0.05, Math.sin(a) * 0.38 - 0.08, 0);
    h.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
    headG.add(h);
  }
  [-1, 1].forEach(s => {
    headG.add(part(sph(0.12, 12, 10), toon("#ffffff"), s * 0.16, 0.08, 0.36, 0));
    headG.add(part(sph(0.06, 8, 6), glow("#ff2a1a", 2), s * 0.16, 0.08, 0.46, 0));
    headG.add(part(new THREE.ConeGeometry(0.04, 0.16, 5), toon("#ffffff"), s * 0.12, -0.22, 0.36, 0).rotateX(Math.PI));
  });
  const tongue = part(cap(0.07, 0.5), "#d6332a", 0, -0.45, 0.36, 0);
  headG.add(tongue);
  body.add(headG);
  const light = new THREE.PointLight("#ff4a2a", 1.2, 5); light.position.y = 1.5; body.add(light);
  g.userData.parts = { body, headG };
  g.userData.kind = "float";
  return g;
}

function wings(rig, color, span) {
  const ws = [];
  [-1, 1].forEach(s => {
    const w = grp(s * 0.12, 0.4, -0.15);
    for (let i = 0; i < 6; i++) {
      const f = part(new THREE.BoxGeometry(span * (0.45 - i * 0.04), 0.05, 0.22), toon(i % 2 ? color : "#d9b25a"), s * span * (0.25 + i * 0.03), -i * 0.12, -i * 0.02, 1.04);
      f.rotation.z = s * (0.25 + i * 0.12);
      w.add(f);
    }
    rig.spine.add(w); ws.push(w);
  });
  return ws;
}

export function monsterBody(model) {
  if (LOOKS[model]) return buildBody(LOOKS[model][1], oldBody);
  return oldBody(model);
}
function oldBody(model) {
  switch (model) {
    case "preman": return character({ shirt: "#2a2a2e", pants: "#4a5a78", skinColor: "#a8724a", hat: "bandana", hatColor: "#b8322a",
      weapon: "stick", angry: true, look: { gender: "m", hair: 1, hairColor: 0, face: 1 }, scale: 1.05 });
    case "preman2": return character({ shirt: "#6e2626", pants: "#2c2c2c", skinColor: "#8f5d3a", hat: "bandana", hatColor: "#1d1d1d",
      weapon: "chain", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 1 }, scale: 1.2 });
    case "tuyul": return character({ tuyul: true, skinColor: "#a9b8a0", scale: 0.8 });
    case "tuyul_hitam": return character({ tuyul: true, skinColor: "#3e4640", scale: 0.85 });
    case "bajak_laut": return character({ shirt: "#f2efe6", pants: "#3a2a1f", skinColor: "#9a6440", hat: "bandana", hatColor: "#1c1c1e", sash: "#b8322a",
      weapon: "golok", angry: true, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, scale: 1.1 });
    case "genderuwo": {
      const c = character({ shirt: "#2b231c", pants: "#2b231c", skinColor: "#3a2c22", angry: true, weapon: null,
        look: { gender: "m", hair: 7, hairColor: 0, face: 4 }, scale: 1.55 });
      const J = c.userData.rig;                      // shaggy fur tufts on shoulders and back
      for (let i = 0; i < 10; i++) J.spine.add(part(new THREE.ConeGeometry(0.06, 0.25, 5), "#1d1714", Math.cos(i) * 0.18, 0.25 + (i % 4) * 0.08, Math.sin(i) * 0.14 - 0.05, 0).rotateX(Math.sin(i) * 0.7));
      return c;
    }
    case "kuntilanak": {
      const c = character({ shirt: "#f4f1ea", pants: "#f4f1ea", robe: "#f4f1ea", skinColor: "#d8d6cc",
        look: { gender: "f", hair: 3, hairColor: 0, face: 4 }, angry: true });
      const J = c.userData.rig;                      // extra long hair down the back
      J.head.add(part(cap(0.22, 0.9), "#141010", 0, -0.55, -0.12, 0));
      return c;
    }
    case "buto_ijo": {
      const c = character({ shirt: "#3f7f34", pants: "#6e3a22", skinColor: "#4f9a3c", sash: "#d9b25a", angry: true, weapon: "chain",
        look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, scale: 2.4 });
      const J = c.userData.rig;
      [-1, 1].forEach(s => J.head.add(part(new THREE.ConeGeometry(0.03, 0.12, 5), "#ffffff", s * 0.08, -0.12, 0.24, 0).rotateX(0.2)));   // tusks
      J.head.add(part(new THREE.TorusGeometry(0.28, 0.03, 6, 20), "#d9b25a", 0, 0.12, 0, 0).rotateX(Math.PI / 2));                     // crown band
      return c;
    }
    case "arca": {
      const c = character({ shirt: "#8d877a", pants: "#7d776a", skinColor: "#9a9488", shoes: "#6a6458", weapon: "stick", angry: true,
        look: { gender: "m", hair: 5, hairColor: 5, face: 1 }, scale: 1.45 });
      c.userData.stone = true;
      return c;
    }
    case "garuda": {
      const c = character({ shirt: "#b8322a", pants: "#d9b25a", skinColor: "#d9a04a", sash: "#3f6390", angry: true,
        look: { gender: "m", hair: 1, hairColor: 4, face: 5 }, scale: 2.3 });
      const J = c.userData.rig;
      J.head.add(part(new THREE.ConeGeometry(0.1, 0.3, 8), "#f2c230", 0, -0.04, 0.33, 1.04).rotateX(Math.PI / 2 + 0.4));     // beak
      for (let i = 0; i < 5; i++) J.head.add(part(new THREE.ConeGeometry(0.05, 0.4, 5), i % 2 ? "#e8443a" : "#d9b25a", -0.2 + i * 0.1, 0.32, -0.08, 0).rotateX(-0.4));  // crest
      c.userData.wings = wings(J, "#b8322a", 1.6);
      return c;
    }
    case "monyet": {
      const q = quadruped({ body: "#8a6a45", belly: "#c9a878", len: 0.35, legH: 0.38, wid: 0.2, head: 0.24, snout: 0.08, snoutC: "#d8b892", headUp: 1.6, legR: 0.05, tall: 1.1 });
      const tail = part(new THREE.TorusGeometry(0.25, 0.035, 6, 16, Math.PI * 1.5), "#8a6a45", 0, 0.75, -0.42, 0);
      tail.rotation.y = Math.PI / 2; q.userData.parts.body.add(tail);
      [-1, 1].forEach(s => q.userData.parts.headG.add(part(sph(0.07, 8, 6), "#d8b892", s * 0.24, 0.02, 0)));
      return q;
    }
    case "babi_hutan": {
      const q = quadruped({ ears: "point", tail: "curl", hooves: true, body: "#4a3a2e", belly: "#5a4a3a", len: 0.7, legH: 0.38, wid: 0.36, head: 0.3, snout: 0.15, snoutC: "#7a5a4a", legR: 0.07, headUp: 0.9, eye: "#ff6a3a" });
      K.addTusks(q, false); K.addMane(q, "#2a1d17");
      return q;
    }
    case "komodo": {
      const q = quadruped({ tail: "cone", sprawl: true, predator: true, body: "#6a6a4a", belly: "#8a8a6a", len: 1.4, legH: 0.3, wid: 0.32, head: 0.28, snout: 0.25, legR: 0.08, headUp: 0.6, tall: 0.8, eye: "#ffcc33" });
      return q;
    }
    case "ular": return snake({ n: 10, r: 0.16, color: "#5a7a2a", band: "#d8c24a" });
    case "naga": return snake({ n: 14, r: 0.24, color: "#2f7f6a", band: "#d9b25a", crest: "#e8443a", whisker: true, eye: "#ff3a2a" });
    case "kepiting": return crab();
    case "ubur_ubur": return jellyfish();
    case "banaspati": return banaspati();
    case "pocong": return pocong();
    case "leak": return leak();
    default: return M.monsterModel(model);
  }
}

// per-frame extras for special bodies (wiggle, hop, flames, wings, tentacles)
export function animateExtras(o, t, moving) {
  const u = o.userData;
  if (u.flaps) { const sp = u.flapFast ? 16 : moving ? 10 : 3, amp = u.flapFast ? 0.6 : moving ? 0.5 : 0.15; u.flaps.forEach((w, i) => (w.rotation.z = (i % 2 ? -1 : 1) * Math.sin(t * sp) * amp)); }
  if (u.swim && u.parts) u.parts.body.rotation.y = Math.sin(t * (moving ? 8 : 3)) * 0.15;
  if (u.jerky && u.parts) { u.parts.body.rotation.z = Math.sin(t * 13) * 0.12 * (Math.sin(t * 2) > 0 ? 1 : 0.2); }
  if (u.hopRig && u.rig) u.rig.hips.position.y = u.anim.hipsY + Math.abs(Math.sin(t * 5)) * (moving ? 0.3 : 0.05);
  if (u.crawl && u.rig) { u.rig.hips.rotation.x = 1.25; u.rig.hips.position.y = 0.3; }
  if (u.segments) u.segments.forEach((s, i) => { s.position.x = Math.sin(t * (moving ? 9 : 3) - i * 0.7) * (moving ? 0.18 : 0.06) * Math.min(1, i / 2); });
  if (u.hop && u.parts?.body) { const p = u.parts; p.body.position.y = moving ? Math.abs(Math.sin(t * 6)) * 0.45 : Math.abs(Math.sin(t * 2)) * 0.05; p.body.rotation.x = 0; }
  if (u.flames) u.flames.forEach((f, i) => { const k = 1 + Math.sin(t * 14 + i * 1.7) * 0.25; f.scale.set(1, k, 1); });
  if (u.tentacles) u.tentacles.forEach((f, i) => { f.rotation.x = Math.sin(t * 3 + i) * 0.25; f.rotation.z = Math.cos(t * 2.6 + i) * 0.25; });
  if (u.flapWings) u.flapWings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(t * 18) * 0.6; });
  if (u.swim && u.parts?.body) { const b = u.parts.body; b.rotation.y = Math.sin(t * 3) * 0.12; }
  if (u.wings) u.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.35 + Math.sin(t * (moving ? 8 : 3)) * 0.35); w.rotation.z = (i ? 1 : -1) * Math.sin(t * (moving ? 8 : 3)) * 0.25; });
}

// =====================================================================
// the full roster from the Monster Database: body builders + one spec per monster
// =====================================================================
function bird_old(o) {
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const legH = o.legH || 0.25, r = o.r || 0.35;
  const torso = part(sph(r, 16, 12), o.body, 0, legH + r * 0.9, 0);
  torso.scale.set(0.9, 0.85, 1.2);
  body.add(torso);
  if (o.belly) body.add(part(sph(r * 0.7, 12, 10), o.belly, 0, legH + r * 0.8, r * 0.45, 0));
  const headG = grp(0, legH + r * (o.neck || 1.9), r * 0.75);
  headG.add(part(sph(r * 0.5, 14, 10), o.head || o.body));
  const beak = part(new THREE.ConeGeometry(r * (o.beakW || 0.14), r * (o.beak || 0.45), 6), o.beakC || "#f0b429", 0, -r * 0.05, r * 0.55, 1.04);
  beak.rotation.x = Math.PI / 2; headG.add(beak);
  if (o.casque) headG.add(part(new THREE.BoxGeometry(r * 0.12, r * 0.2, r * 0.5), o.casque, 0, r * 0.2, r * 0.45, 0));
  [-1, 1].forEach(s => headG.add(part(sph(r * 0.08, 8, 6), o.eye ? glow(o.eye) : "#111", s * r * 0.24, r * 0.12, r * 0.38, 0)));
  if (o.crest) headG.add(part(new THREE.ConeGeometry(r * 0.12, r * 0.4, 5), o.crest, 0, r * 0.5, 0, 0));
  if (o.owl) [-1, 1].forEach(s => headG.add(part(new THREE.ConeGeometry(r * 0.1, r * 0.3, 4), o.body, s * r * 0.3, r * 0.45, 0, 0)));
  body.add(headG);
  const tail = part(new THREE.ConeGeometry(r * (o.tailW || 0.4), r * (o.tail || 1.1), 6), o.tailC || o.body, 0, legH + r * 1.1, -r * 1.2);
  tail.rotation.x = -(o.tailUp ?? 1.0); body.add(tail);
  const wing = s => { const w = part(sph(r * 0.55, 12, 8), o.wing || o.body, s * r * 0.8, legH + r, 0); w.scale.set(0.25, 0.7, 1.3); body.add(w); return w; };
  const armL = wing(-1), armR = wing(1);
  const leg = x => { const p = grp(x, legH, 0); p.add(part(new THREE.CylinderGeometry(0.03, 0.03, legH, 6), o.legC || "#e0a23a", 0, -legH / 2, 0, 0)); body.add(p); return p; };
  const legL = leg(-r * 0.35), legR = leg(r * 0.35);
  g.userData.parts = { body, legL, legR, armL, armR, headG };
  g.userData.kind = o.fly ? "float" : "bird";
  if (o.fly) g.userData.flapWings = [armL, armR];
  return g;
}
function bug_old(o) {
  // insects: segmented body, legs, optional wings, stinger, claws
  const g = new THREE.Group(), body = grp();
  g.add(body);
  const r = o.r || 0.2, y = o.fly ? 0.9 : r + 0.08, n = o.segs || 3;
  for (let i = 0; i < n; i++) {
    const s = part(sph(r * (i === 0 ? 0.9 : 1.1 - i * 0.08), 12, 10), i % 2 && o.stripe ? o.stripe : o.color, 0, y, -i * r * 1.5);
    s.scale.set(1, 0.85, o.long ? 1.4 : 1.1); body.add(s);
  }
  const headG = grp(0, y + r * 0.1, r * 1.2);
  headG.add(part(sph(r * 0.75, 12, 10), o.head || o.color));
  [-1, 1].forEach(s => headG.add(part(sph(r * 0.28, 8, 6), o.eye ? glow(o.eye) : "#1a1a1a", s * r * 0.45, r * 0.2, r * 0.45, 0)));
  if (o.antenna) [-1, 1].forEach(s => headG.add(part(new THREE.CylinderGeometry(0.01, 0.01, r * 2, 4), "#222", s * r * 0.3, r * 1.0, r * 0.4, 0).rotateZ(s * 0.4)));
  if (o.needle) headG.add(part(new THREE.CylinderGeometry(0.008, 0.012, r * 2.2, 4), "#222", 0, -r * 0.2, r * 1.4, 0).rotateX(Math.PI / 2));
  body.add(headG);
  const legs = [];
  for (let i = 0; i < 3; i++) [-1, 1].forEach(s => {
    const p = grp(s * r * 0.8, y, -i * r * 1.0 + r * 0.3);
    p.add(part(new THREE.CylinderGeometry(0.018, 0.014, (o.fly ? 0.3 : y + 0.1) * (o.hind && i === 2 ? 1.8 : 1), 4), o.legC || "#2a2a2a", s * 0.06, -(o.fly ? 0.15 : y / 2), 0, 0).rotateZ(s * 0.5));
    body.add(p); legs.push(p);
  });
  let armL = null, armR = null;
  if (o.wings) {
    const mk = s => { const w = part(new THREE.BoxGeometry(r * (o.long ? 4 : 2.6), 0.01, r * 1.1), toon(o.wingC || "#dfeaf2", { transparent: true, opacity: 0.7, side: THREE.DoubleSide }), s * r * 1.5, y + r * 0.7, -r * 0.3, 0); body.add(w); return w; };
    armL = mk(-1); armR = mk(1);
    g.userData.flapWings = [armL, armR];
  }
  if (o.claws) [-1, 1].forEach(s => body.add(part(sph(r * 0.55, 10, 8), o.color, s * r * 1.3, y, r * 1.9, 1.05)));
  if (o.sting) {
    const t = part(new THREE.TorusGeometry(r * 1.5, r * 0.25, 6, 12, Math.PI), o.color, 0, y + r * 1.4, -r * (n * 1.5), 1.05);
    t.rotation.y = Math.PI / 2; body.add(t);
    body.add(part(new THREE.ConeGeometry(r * 0.3, r * 0.6, 6), "#1a1a1a", 0, y + r * 2.6, -r * (n * 1.5) + r * 1.5, 0));
  }
  if (o.fuzz) for (let i = 0; i < 14; i++) body.add(part(new THREE.ConeGeometry(0.02, r * 0.7, 4), o.fuzz, (Math.random() - 0.5) * r * 1.4, y + r * 0.9, -Math.random() * r * n * 1.5, 0));
  g.userData.parts = { body, legL: legs[0], legR: legs[1], armL: armL || legs[4], armR: armR || legs[5], headG };
  g.userData.kind = o.fly ? "float" : "bug";
  if (o.crawl) g.userData.segments = body.children.slice(0, n);
  return g;
}
function snail_old(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const foot = part(cap(0.18, 0.6), o.skin || "#c9b28a", 0, 0.16, 0.05); foot.rotation.x = Math.PI / 2; foot.scale.set(1.2, 0.6, 1); body.add(foot);
  const shell = part(new THREE.TorusGeometry(0.28, 0.17, 10, 20), o.shell || "#e0b030", 0, 0.48, -0.1); shell.rotation.y = Math.PI / 2; body.add(shell);
  body.add(part(sph(0.16, 10, 8), o.shell2 || "#c08a20", 0, 0.48, -0.1));
  const headG = grp(0, 0.25, 0.45); headG.add(part(sph(0.14, 10, 8), o.skin || "#c9b28a"));
  [-1, 1].forEach(s => headG.add(part(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 4), o.skin || "#c9b28a", s * 0.07, 0.2, 0.05, 0).rotateZ(s * 0.3)));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "snail";
  return g;
}
function frog_old(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const b = part(sph(0.36, 16, 12), o.color, 0, 0.32, 0); b.scale.set(1.1, 0.7, 1.15); body.add(b);
  body.add(part(sph(0.26, 12, 8), o.belly || "#e8e0a0", 0, 0.25, 0.14, 0));
  const headG = grp(0, 0.45, 0.25);
  [-1, 1].forEach(s => { headG.add(part(sph(0.1, 10, 8), o.color, s * 0.15, 0.1, 0)); headG.add(part(sph(0.06, 8, 6), "#111", s * 0.15, 0.12, 0.07, 0)); });
  body.add(headG);
  const leg = (x, z, big) => { const p = grp(x, 0.2, z); const l = part(sph(big ? 0.14 : 0.08, 8, 6), o.color, 0, -0.08, 0); l.scale.set(1, 0.6, big ? 1.8 : 1.2); p.add(l); body.add(p); return p; };
  g.userData.parts = { body, legL: leg(-0.2, 0.2), legR: leg(0.2, 0.2), armL: leg(0.28, -0.2, true), armR: leg(-0.28, -0.2, true), headG };
  g.userData.hop = true; g.userData.kind = "frog";
  return g;
}
function fish_old(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const L = o.len || 0.8, y = o.y ?? 0.9;
  const b = part(sph(L * 0.35, 16, 12), o.color, 0, y, 0); b.scale.set(o.flat ? 0.55 : 0.75, 0.75, 1.6); body.add(b);
  if (o.belly) { const bb = part(sph(L * 0.3, 12, 10), o.belly, 0, y - L * 0.08, 0, 0); bb.scale.set(0.6, 0.5, 1.5); body.add(bb); }
  const tail = part(new THREE.ConeGeometry(L * 0.22, L * 0.4, 4), o.fin || o.color, 0, y, -L * 0.7); tail.rotation.x = -Math.PI / 2; tail.scale.set(o.dolphin ? 1.6 : 0.3, 1, 1); body.add(tail);
  const dorsal = part(new THREE.ConeGeometry(L * 0.1, L * (o.shark ? 0.5 : 0.25), 4), o.fin || o.color, 0, y + L * 0.3, -L * 0.05); dorsal.scale.z = 2; body.add(dorsal);
  const headG = grp(0, y, L * 0.5);
  [-1, 1].forEach(s => headG.add(part(sph(L * 0.05, 8, 6), o.eye ? glow(o.eye) : "#111", s * L * 0.18, L * 0.06, 0, 0)));
  if (o.shark) headG.add(part(new THREE.BoxGeometry(L * 0.3, 0.02, 0.05), "#ffffff", 0, -L * 0.1, L * 0.02, 0));
  if (o.wingFins) [-1, 1].forEach(s => body.add(part(new THREE.BoxGeometry(L * 0.9, 0.01, L * 0.3), toon(o.fin, { side: THREE.DoubleSide }), s * L * 0.45, y + 0.05, L * 0.1, 0)));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "float"; g.userData.swim = true;
  return g;
}
function urchin() {
  const g = new THREE.Group(), body = grp(); g.add(body);
  body.add(part(sph(0.35, 14, 10), "#3a2a4a", 0, 0.38, 0));
  for (let i = 0; i < 40; i++) {
    const v = new THREE.Vector3().randomDirection(); if (v.y < -0.3) continue;
    const sp = part(new THREE.ConeGeometry(0.03, 0.4, 4), "#5a3a6a", v.x * 0.45, 0.38 + v.y * 0.45, v.z * 0.45, 0);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); body.add(sp);
  }
  g.userData.parts = { body, headG: body.children[0] }; g.userData.kind = "urchin";
  return g;
}
function turtle_old(o) {
  const q = quadruped({ body: o.skin, len: 0.55 * (o.k || 1), legH: 0.18 * (o.k || 1), wid: 0.4 * (o.k || 1), head: 0.18 * (o.k || 1), legR: 0.08 * (o.k || 1), headUp: 0.4, tall: 0.6 });
  const shell = part(new THREE.SphereGeometry(0.6 * (o.k || 1), 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), o.shell, 0, 0.3 * (o.k || 1), 0);
  shell.scale.set(1, 0.6, 1.3); q.userData.parts.body.add(shell);
  return q;
}
function scooter(rider) {
  // the rider sits on a little motor scooter that comes along
  const b = new THREE.Group();
  b.add(part(cap(0.18, 0.7), "#d8322a", 0, 0.45, 0.05).rotateX(Math.PI / 2));
  b.add(part(new THREE.TorusGeometry(0.22, 0.07, 8, 14), "#1a1a1a", 0, 0.24, 0.55).rotateY(Math.PI / 2));
  b.add(part(new THREE.TorusGeometry(0.22, 0.07, 8, 14), "#1a1a1a", 0, 0.24, -0.5).rotateY(Math.PI / 2));
  b.add(part(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), "#888", 0, 0.75, 0.55, 0).rotateX(-0.3));
  b.add(part(new THREE.BoxGeometry(0.6, 0.04, 0.04), "#222", 0, 1.12, 0.66, 0));
  b.add(part(sph(0.08, 8, 6), glow("#fff4b0", 1), 0, 0.85, 0.72, 0));
  rider.add(b);
  const J = rider.userData.rig;
  J.hips.position.y += 0.15; J.lHip.rotation.x = J.rHip.rotation.x = -1.4; J.lKn.rotation.x = J.rKn.rotation.x = 1.4;
  rider.userData.anim.rest = {}; for (const k of Object.keys(J)) if (J[k]?.rotation) rider.userData.anim.rest[k] = J[k].rotation.clone();
  rider.userData.seated = true;
  return rider;
}
function fireSpirit(color = "#ff7a1a", core = "#ffd23a") {
  const s = banaspati();
  s.traverse(o => { if (o.material?.emissive && o.material.color.getHexString() === "ff7a1a") { o.material = glow(color, 1.6); } });
  return s;
}
function floatHead(o) {
  const g = new THREE.Group(), body = grp(); g.add(body);
  const headG = grp(0, 1.4, 0);
  headG.add(part(sph(o.r || 0.4, 18, 14), o.skin));
  if (o.hair) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const h = part(cap(0.05, o.long ? 0.9 : 0.5), o.hair, Math.cos(a) * 0.34, -0.05, Math.sin(a) * 0.34 - 0.08, 0); h.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); headG.add(h); }
  [-1, 1].forEach(s => { headG.add(part(sph(0.1, 10, 8), "#ffffff", s * 0.15, 0.08, 0.32, 0)); headG.add(part(sph(0.05, 8, 6), glow(o.eye || "#ff2a1a", 2), s * 0.15, 0.08, 0.41, 0)); });
  if (o.fangs) [-1, 1].forEach(s => headG.add(part(new THREE.ConeGeometry(0.04, 0.18, 5), "#ffffff", s * 0.1, -0.24, 0.3, 0).rotateX(Math.PI)));
  if (o.crown) for (let i = 0; i < 5; i++) headG.add(part(new THREE.ConeGeometry(0.06, 0.3, 4), o.crown, -0.24 + i * 0.12, 0.42, 0.05, 0));
  if (o.wisps) for (let i = 0; i < 6; i++) headG.add(part(new THREE.ConeGeometry(0.06, 0.6, 5), toon(o.wisps, { transparent: true, opacity: 0.55, emissive: o.wisps, emissiveIntensity: 0.8 }), Math.cos(i) * 0.15, -0.6, Math.sin(i) * 0.15, 0).rotateX(Math.PI));
  body.add(headG);
  const l = new THREE.PointLight(o.eye || "#ff4a2a", 1.2, 5); l.position.y = 1.4; body.add(l);
  g.userData.parts = { body, headG }; g.userData.kind = "float";
  return g;
}
const big = (o, k) => { o.scale.multiplyScalar(k); return o; };
const rigM = (o, extra) => { const c = character(o); extra?.(c.userData.rig, c); return c; };
const furry = (fur, face, k = 1, more = {}) => ({ shirt: fur, pants: fur, skinColor: face, shoes: fur, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, angry: true, scale: k, ...more });
const stone = (k, more = {}) => ({ shirt: "#8d877a", pants: "#7d776a", skinColor: "#9a9488", shoes: "#6a6458", angry: true, look: { gender: "m", hair: 5, hairColor: 5, face: 1 }, scale: k, ...more });
const ghostF = (dress, k = 1, more = {}) => ({ shirt: dress, pants: dress, robe: dress, skinColor: "#d8d6cc", look: { gender: "f", hair: 3, hairColor: 0, face: 4 }, angry: true, scale: k, ...more });
const longHair = (J, len = 0.9) => J.head.add(part(cap(0.22, len), "#141010", 0, -0.55, -0.12, 0));

// spec per monster id. Each returns a fresh model.
const SPEC = {
  // ---- field bosses: the species body, bigger, with glowing eyes and a few extras
  kerbau_bule_raksasa: () => big(horned(quadruped({ ears: "side", tail: "tuft", hooves: true, body: "#ece6da", belly: "#f6f0e6", len: 1.1, legH: 0.6, wid: 0.45, head: 0.32, snout: 0.15, snoutC: "#e8b8b0", legR: 0.1, headUp: 0.8, eye: "#ff4a2a" }), "#5a4a3a", 0.75, "buffalo"), 1.3),
  raja_lutung: () => { const m = big(monkey("#1e1e22", "#9a9a9a", 1.3), 1.2); K.crown(m.userData.parts.headG, m.userData.extra.hr); return m; },
  penyu_raksasa: () => big(turtle({ skin: "#6a9a7a", shell: "#4a7a5a", k: 1.5 }), 1.3),
  buaya_buntung: () => big(lizard("#2e3a22", 1.6, true, "#ff3a2a"), 1.25),
  gajah_raja: () => { const e = big(elephant("#ffd23a"), 1.3); K.crown(e.userData.parts.headG, e.userData.extra.hr); return e; },
  komodo_raja: () => big(lizard("#5a5a3a", 1.9, false, "#ff5a2a"), 1.25),
  badak_lava: () => { const q = horned(quadruped({ ears: "side", tail: "tuft", hooves: true, prey: false, body: "#4a2a22", belly: "#6a3a2a", len: 1.3, legH: 0.5, wid: 0.55, head: 0.38, snout: 0.2, legR: 0.13, headUp: 0.6, eye: "#ffb03a", stripes: "#ff5a1a" }), "#ffb03a", 0.6, "rhino"); const l = new THREE.PointLight("#ff6a1a", 1.4, 6); l.position.y = 1; q.add(l); return big(q, 1.25); },
  anak_ayam: () => bird({ body: "#f2d14a", belly: "#ffe680", r: 0.26, legH: 0.16, tail: 0.5 }),
  capung: () => bug({ color: "#2f8fbf", stripe: "#1f5f8f", long: true, segs: 4, wings: true, fly: true, r: 0.1, eye: "#5fd0ff" }),
  keong_mas: () => snail({ shell: "#f2b42a", shell2: "#d48a10" }),
  katak_sawah: () => frog({ color: "#5a9a3a" }),
  belalang: () => bug({ color: "#7ab83a", stripe: "#5a9a2a", segs: 3, long: true, hind: true, antenna: true, r: 0.14 }),
  ulat_bulu: () => bug({ color: "#4a3a2a", stripe: "#d8a030", segs: 6, r: 0.13, fuzz: "#e8c060", crawl: true }),
  bebek_sawah: () => bird({ body: "#f4f1e6", belly: "#ffffff", head: "#3f7f4a", beakC: "#f2a23a", beakW: 0.2, beak: 0.4, r: 0.33, legH: 0.18, tail: 0.5, legC: "#f2a23a" }),
  tikus_sawah: () => quadruped({ ears: "round", tail: "thin", earIn: "#e8a8a8",  body: "#8a7a62", belly: "#c9b89a", len: 0.35, legH: 0.12, wid: 0.15, head: 0.14, snout: 0.08, legR: 0.03 }),
  ayam_jago: () => bird({ body: "#b8322a", belly: "#e8a030", tailC: "#1f3a2a", crest: "#e8202a", r: 0.36, legH: 0.3, tail: 1.4, tailUp: 1.3 }),
  kambing_ngamuk: () => horned(quadruped({ ears: "point", tail: "stub", hooves: true,  body: "#e8e2d0", belly: "#d8d0c0", len: 0.6, legH: 0.42, wid: 0.25, head: 0.2, snout: 0.1, legR: 0.05, eye: "#ff5a3a" }), "#8a7a62", 0.25, "goat"),
  orang_orangan_sawah: () => rigM({ shirt: "#8a5a2a", pants: "#3f6390", hat: "caping", skinColor: "#d8c48a", look: { gender: "m", hair: 1, hairColor: 4, face: 1 }, angry: true }, J => { J.lSh.rotation.z = -1.4; J.rSh.rotation.z = 1.4; }),
  kerbau: () => horned(quadruped({ ears: "side", tail: "tuft", hooves: true,  body: "#4a4a52", belly: "#5a5a62", len: 1.1, legH: 0.6, wid: 0.45, head: 0.32, snout: 0.15, legR: 0.1, headUp: 0.8 }), "#d8d0c0", 0.6, "buffalo"),
  merpati_kota: () => bird({ body: "#8a929e", belly: "#a8b0bc", head: "#5a6a7a", r: 0.26, legH: 0.14, beakC: "#3a3a3a", legC: "#c05a5a" }),
  kecoak_terbang: () => bug({ color: "#6a3a1a", stripe: "#5a2a10", segs: 3, r: 0.13, wings: true, wingC: "#8a5a3a", antenna: true }),
  tikus_got: () => quadruped({ ears: "round", tail: "thin",  body: "#5a5248", belly: "#7a7268", len: 0.45, legH: 0.14, wid: 0.18, head: 0.16, snout: 0.1, legR: 0.035, eye: "#ff4a2a" }),
  nyamuk_dbd: () => bug({ color: "#2a2a2a", stripe: "#f2f2f2", segs: 3, r: 0.09, wings: true, fly: true, needle: true, eye: "#ff3a2a" }),
  kucing_garong: () => cat(quadruped({  body: "#d8902a", belly: "#f2d0a0", len: 0.5, legH: 0.25, wid: 0.18, head: 0.18, legR: 0.045, eye: "#c0ff3a" })),
  copet: () => rigM({ shirt: "#3a3a3a", pants: "#2a3a5a", hat: "bandana", hatColor: "#1c1c1e", skinColor: "#a8724a", angry: true, look: { gender: "m", hair: 1, hairColor: 0, face: 4 }, weapon: "pisau_dapur" }),
  anjing_liar: () => dog(quadruped({  body: "#b89a6a", belly: "#d8c4a0", len: 0.6, legH: 0.35, wid: 0.2, head: 0.2, snout: 0.12, legR: 0.05 })),
  pengamen_ngamuk: () => rigM({ shirt: "#e8443a", pants: "#2a2a2a", skinColor: "#a8724a", angry: true, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, weapon: "stick" }),
  jambret: () => rigM({ shirt: "#2f6a4a", pants: "#3a3a3a", hat: "peci", skinColor: "#9a6440", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 4 }, weapon: "stick" }),
  calo_tiket: () => rigM({ shirt: "#f2c230", pants: "#2a2a2a", hat: "caping", skinColor: "#b07a52", look: { gender: "m", hair: 8, hairColor: 0, face: 3 }, angry: true }),
  jukir_liar: () => rigM({ shirt: "#f28a1a", pants: "#2a3a5a", hat: "bandana", hatColor: "#f28a1a", skinColor: "#9a6440", sash: "#f2e23a", look: { gender: "m", hair: 1, hairColor: 0, face: 1 }, angry: true }),
  preman_pasar: () => monsterBody("preman"),
  begal_motor: () => scooter(rigM({ shirt: "#1c1c1e", pants: "#2a2a2a", hat: "bandana", hatColor: "#1c1c1e", mask: true, skinColor: "#a8724a", angry: true, look: { gender: "m", hair: 1, hairColor: 0, face: 1 }, weapon: "golok" })),
  mata_elang: () => scooter(rigM({ shirt: "#2a2014", pants: "#1c1c1e", skinColor: "#8f5d3a", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 4 }, weapon: "stick", scale: 1.15 })),
  lebah_hutan: () => bug({ color: "#f2c230", stripe: "#1a1a1a", segs: 3, r: 0.13, wings: true, fly: true, sting: false }),
  musang: () => quadruped({ ears: "round", tail: "long", mask: "#1c1c1e", predator: true,  body: "#5a5248", belly: "#e8e0d0", len: 0.6, legH: 0.18, wid: 0.16, head: 0.16, snout: 0.1, legR: 0.04 }),
  kancil: () => quadruped({ ears: "long", tail: "stub", hooves: true, spots: "#f2e2c2",  body: "#a8743a", belly: "#e8d0a0", len: 0.45, legH: 0.42, wid: 0.16, head: 0.15, snout: 0.08, legR: 0.03 }),
  lutung: () => monkey("#2a2a2e", "#5a5a5e"),
  monyet_pencuri: () => monkey("#8a6a45", "#d8b892"),
  burung_hantu: () => bird({ body: "#8a6a45", belly: "#d8c4a0", r: 0.38, legH: 0.12, neck: 1.6, beak: 0.25, owl: true, eye: "#ffd23a", tail: 0.5, fly: true }),
  kalajengking: () => bug({ color: "#2a1a1a", segs: 4, r: 0.15, claws: true, sting: true, eye: "#ff3a2a" }),
  ular_sanca: () => snake({ n: 14, r: 0.2, color: "#7a6a3a", band: "#3a2a1a" }),
  babi_hutan: () => SPEC_OLD("babi_hutan"),
  banteng: () => horned(quadruped({ ears: "side", tail: "tuft", hooves: true, foot: "#f2efe6",  body: "#3a2a1e", belly: "#f2efe6", len: 1.1, legH: 0.6, wid: 0.42, head: 0.3, snout: 0.14, legR: 0.1, headUp: 0.9 }), "#e8e0c8", 0.45, "bull"),
  macan_tutul: () => spots(cat(quadruped({ body: "#d8a030", belly: "#f2e0b0", len: 0.95, legH: 0.42, wid: 0.28, head: 0.26, legR: 0.08, eye: "#c0ff3a" })), "#2a1a10"),
  kelomang: () => { const c = K.crabby({ color: "#c85a3a" }); c.scale.setScalar(0.7); const sh = K.snaily({}).userData.parts.body.children[1]; sh.position.set(-0.05, 0.95, -0.2); sh.scale.setScalar(1.3); c.userData.parts.body.add(sh); return c; },
  camar: () => bird({ body: "#f4f4f4", wing: "#9aa3ad", r: 0.3, legH: 0.18, beakC: "#f2c230", fly: true }),
  kepiting_pantai: () => crab(),
  bulu_babi: () => urchin(),
  ubur_ubur: () => jellyfish(),
  ikan_terbang: () => fish({ color: "#3f7fbf", belly: "#d8e8f2", fin: "#8fc0e8", wingFins: true, len: 0.7 }),
  penyu: () => turtle({ skin: "#7a9a6a", shell: "#5a6a3a", k: 1.4 }),
  bajak_laut_kecil: () => rigM({ shirt: "#f2efe6", pants: "#3a2a1f", hat: "bandana", hatColor: "#b8322a", skinColor: "#b07a52", look: { gender: "m", hair: 1, hairColor: 2, face: 3 }, weapon: "pedang", scale: 0.9, angry: true }),
  hiu_pantai: () => fish({ color: "#6a7a8a", belly: "#e8e8e8", fin: "#5a6a7a", shark: true, len: 2.0, y: 0.7 }),
  lintah: () => bug({ color: "#3a2a2a", stripe: "#4a3a2a", segs: 5, r: 0.11, crawl: true }),
  bangau: () => bird({ body: "#f4f4f4", wing: "#1a1a1a", r: 0.32, legH: 0.8, neck: 3.2, beak: 1.2, beakC: "#e8443a", legC: "#e8443a", tail: 0.5 }),
  ikan_arwana: () => fish({ color: "#d8b84a", belly: "#f2e8b0", fin: "#e8443a", len: 1.1 }),
  kura_kura_rawa: () => turtle({ skin: "#5a6a4a", shell: "#3a3a2a", k: 1.0 }),
  ular_air: () => snake({ n: 12, r: 0.15, color: "#2a4a5a", band: "#d8e0e8" }),
  biawak: () => lizard("#5a5a3a", 1.1),
  pesut: () => fish({ color: "#9aa3b0", belly: "#e8eaf0", fin: "#8a929e", dolphin: true, len: 1.4, y: 0.7 }),
  buaya_muara: () => lizard("#4a5a3a", 1.7, true),
  rangkong: () => bird({ body: "#1a1a1a", belly: "#f4f4f4", beakC: "#f2c230", casque: "#e8443a", beak: 0.9, beakW: 0.2, r: 0.36, legH: 0.25, tail: 1.2, tailC: "#f4f4f4" }),
  bekantan: () => { const m = monkey("#c9804a", "#e8b080", 1.2); m.userData.parts.headG.add(part(sph(0.08, 8, 6), "#e8906a", 0, -0.02, 0.32, 0)); return m; },
  orangutan: () => rigM(furry("#c0601a", "#7a4a2a", 1.35)),
  beruang_madu: () => { const q = quadruped({ ears: "round", tail: "stub", predator: true, nose: true,  body: "#1a1614", belly: "#f2c230", len: 0.75, legH: 0.35, wid: 0.36, head: 0.28, snout: 0.12, snoutC: "#c9a878", legR: 0.09 }); return q; },
  tapir: () => quadruped({ ears: "side", tail: "stub", hooves: true,  body: "#1a1614", belly: "#f2efe6", len: 1.0, legH: 0.45, wid: 0.4, head: 0.28, snout: 0.25, legR: 0.09 }),
  badak_bercula: () => horned(quadruped({ ears: "side", tail: "tuft", hooves: true, prey: true,  body: "#7a7268", len: 1.3, legH: 0.5, wid: 0.55, head: 0.38, snout: 0.2, legR: 0.13, headUp: 0.6 }), "#d8d0c0", 0.5, "rhino"),
  gajah_sumatra: () => elephant(),
  harimau_sumatra: () => stripes(cat(quadruped({ body: "#e07a1a", belly: "#f2efe6", len: 1.2, legH: 0.5, wid: 0.35, head: 0.32, legR: 0.1, eye: "#ffd23a" })), "#1a1410"),
  kuskus: () => quadruped({ ears: "round", tail: "long",  body: "#e8e0d0", belly: "#f4f0e6", len: 0.4, legH: 0.18, wid: 0.2, head: 0.18, legR: 0.05, eye: "#ff8a3a" }),
  rusa_timor: () => horned(quadruped({ ears: "long", tail: "stub", hooves: true,  body: "#a0703a", belly: "#e8d0a0", len: 0.8, legH: 0.6, wid: 0.25, head: 0.2, snout: 0.1, legR: 0.05, headUp: 1.4 }), "#d8c4a0", 0.45, "antler"),
  cendrawasih: () => bird({ body: "#6a3a1a", belly: "#f2c230", head: "#f2e23a", tailC: "#f2a23a", r: 0.26, tail: 2.2, tailW: 0.25, tailUp: 0.4, fly: true }),
  kuda_sumba: () => horse(),
  kuda_sembrani: () => sembrani(),
  macan_siliwangi: () => stripes(cat(quadruped({ body: "#f4f0e6", belly: "#ffffff", len: 1.2, legH: 0.5, wid: 0.35, head: 0.32, legR: 0.1, eye: "#7ad0ff" })), "#2a2a30"),
  babirusa: () => { const q = quadruped({ ears: "point", tail: "thin", hooves: true,  body: "#7a6a62", len: 0.75, legH: 0.38, wid: 0.3, head: 0.25, snout: 0.15, legR: 0.07 }); K.addTusks(q, true); K.addTusks(q, false); return q; },
  anoa: () => horned(quadruped({ ears: "side", tail: "tuft", hooves: true,  body: "#2a2420", len: 0.7, legH: 0.38, wid: 0.3, head: 0.24, snout: 0.12, legR: 0.07, eye: "#ff5a3a" }), "#3a3020", 0.35, "straight"),
  kasuari: () => bird({ body: "#1a1a1a", head: "#3f6fbf", crest: "#8a6a45", beakC: "#2a2a2a", r: 0.5, legH: 0.9, neck: 2.6, tail: 0.6, legC: "#5a5a5a" }),
  komodo: () => lizard("#6a6a4a", 1.8, false, "#ffcc33"),
  kelelawar_kawah: () => bat(),
  kambing_gunung: () => horned(quadruped({ ears: "point", tail: "stub", hooves: true,  body: "#c9b89a", belly: "#e8e0d0", len: 0.65, legH: 0.45, wid: 0.28, head: 0.2, snout: 0.1, legR: 0.06 }), "#5a4a3a", 0.3, "goat"),
  kadal_api: () => lizard("#c0401a", 0.8, false, "#ffd23a", true),
  elang_jawa: () => bird({ body: "#6a4a2a", belly: "#e8d8b0", head: "#a8743a", crest: "#3a2a1a", beakC: "#2a2a2a", r: 0.4, legH: 0.25, tail: 1.0, fly: true, eye: "#ffd23a" }),
  penambang_belerang_kesurupan: () => rigM({ shirt: "#8a7a5a", pants: "#4a4a3a", hat: "caping", skinColor: "#8f5d3a", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 1 }, weapon: "stick" }, J => J.head.add(part(sph(0.05, 6, 4), glow("#ffd23a"), 0, 0.02, 0.28, 0))),
  golem_batu_belerang: () => rigM(stone(1.7, { shirt: "#c9b84a", pants: "#a89a3a", skinColor: "#d8c860" })),
  macan_kumbang: () => cat(quadruped({ body: "#141218", belly: "#2a2830", len: 1.0, legH: 0.45, wid: 0.3, head: 0.28, legR: 0.09, eye: "#c0ff3a" })),
  tuyul: () => monsterBody("tuyul"),
  jelangkung: () => rigM({ shirt: "#e8e0c8", pants: "#e8e0c8", skinColor: "#d8c4a0", look: { gender: "m", hair: 0, hairColor: 5, face: 4 }, scale: 0.75, angry: true }, J => { J.lSh.rotation.z = -1.5; J.rSh.rotation.z = 1.5; }),
  pocong: () => pocong(),
  suster_ngesot: () => rigM(ghostF("#f4f4f4", 1, { hat: "kerudung", hatColor: "#f4f4f4" }), J => longHair(J, 0.7)),
  kolor_ijo: () => rigM({ shirt: "#3a8a3a", pants: "#2f9f3a", skinColor: "#5a9a5a", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 4 } }),
  wewe_gombel: () => rigM(ghostF("#3a2a2a", 1.5), J => { longHair(J, 1.2); J.lEl.scale.y = J.rEl.scale.y = 1.6; }),
  kuntilanak: () => monsterBody("kuntilanak"),
  sundel_bolong: () => rigM(ghostF("#e8e8e8", 1.05), J => longHair(J, 1.1)),
  genderuwo: () => monsterBody("genderuwo"),
  kepala_kala: () => floatHead({ skin: "#3a6a3a", r: 0.5, fangs: true, eye: "#ff3a2a", crown: "#d9b25a" }),
  penjaga_stupa: () => stupaGuard(),
  relief_warrior: () => rigM(stone(1.2), (J, c) => { c.scale.z = 0.35; }),
  arca_hidup: () => monsterBody("arca"),
  naga_candi: () => monsterBody("naga"),
  dwarapala_guardian: () => rigM(stone(2.0, { weapon: "stick", look: { gender: "m", hair: 7, hairColor: 5, face: 1 } })),
  bade_terbang: () => badeTower(),
  celuluk: () => rigM({ shirt: "#1c1c1e", pants: "#f2efe6", skinColor: "#8a3a2a", angry: true, look: { gender: "m", hair: 7, hairColor: 5, face: 4 } }, J => J.head.add(part(new THREE.ConeGeometry(0.03, 0.12, 5), "#ffffff", 0, -0.14, 0.24, 0).rotateX(Math.PI))),
  babi_ngepet: () => { const q = quadruped({ ears: "point", tail: "curl", hooves: true, body: "#1a1614", belly: "#2a2420", len: 0.7, legH: 0.38, wid: 0.36, head: 0.3, snout: 0.15, snoutC: "#3a2a2a", legR: 0.07, headUp: 0.9, eye: "#ff3a2a" }); K.addTusks(q, false); K.addMane(q, "#0e0c0a"); return q; },
  barong_liar: () => barong(),
  leak: () => leak(),
  ubur_ubur_racun: () => K.jelly({ color: "#7aff6a", core: "#d8ff3a", eye: "#ff3a2a" }),
  kepiting_raksasa: () => { const c = crab(); c.scale.setScalar(2.0); return c; },
  ikan_duyung: () => rigM({ shirt: "#3faf9a", pants: "#2f8f7a", robe: "#2f8f7a", skinColor: "#d8a47a", look: { gender: "f", hair: 3, hairColor: 8, face: 2 }, weapon: "tongkat_sihir" }),
  bajak_laut: () => monsterBody("bajak_laut"),
  siluman_ular: () => { const s = snake({ n: 14, r: 0.26, color: "#2f6a5a", band: "#d9b25a", crest: "#d9b25a", eye: "#ff3a2a" }); return s; },
  orang_bunian: () => rigM({ shirt: "#6abf8a", pants: "#4a9a6a", skinColor: "#c8e8d0", look: { gender: "f", hair: 3, hairColor: 8, face: 2 } }, (J, c) => c.traverse(o => { if (o.material?.isMeshToonMaterial) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.7; } })),
  kuyang: () => floatHead({ skin: "#d8b89a", hair: "#141010", long: true, eye: "#ff3a2a", wisps: "#ff6a8a" }),
  mawas: () => rigM(furry("#8a4a1a", "#5a3a2a", 1.6)),
  hantu_pemburu: () => rigM({ shirt: "#3a4a3a", pants: "#2a3a2a", skinColor: "#b8c0b0", hat: "caping", look: { gender: "m", hair: 7, hairColor: 0, face: 4 }, weapon: "stick", angry: true }, (J, c) => c.traverse(o => { if (o.material?.isMeshToonMaterial) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.65; } })),
  buaya_putih: () => lizard("#e8e8e0", 1.8, true, "#ff3a2a"),
  orang_pendek: () => rigM(furry("#6a4a2a", "#8a6a4a", 0.75)),
  palasik: () => floatHead({ skin: "#c9a07a", hair: "#2a2010", eye: "#d23aff", wisps: "#a06aff" }),
  cindaku: () => rigM({ shirt: "#e07a1a", pants: "#e07a1a", skinColor: "#e8a050", angry: true, look: { gender: "m", hair: 1, hairColor: 3, face: 5 }, scale: 1.3 }, J => [-1, 1].forEach(s => J.head.add(part(sph(0.07, 8, 6), "#e07a1a", s * 0.2, 0.25, 0)))),
  harimau_jadi_jadian: () => stripes(cat(quadruped({ body: "#6a4a3a", belly: "#c9b89a", len: 1.2, legH: 0.5, wid: 0.35, head: 0.32, legR: 0.1, eye: "#ff3aff" })), "#1a1018"),
  begu_ganjang: () => rigM(ghostF("#1a1a20", 1.8), J => { longHair(J, 1.0); J.lEl.scale.y = J.rEl.scale.y = 1.8; J.spine.scale.y = 1.3; }),
  jin_api: () => fireSpirit(),
  buto_cakil: () => rigM({ shirt: "#8a2a2a", pants: "#1c1c1e", skinColor: "#d86a3a", sash: "#d9b25a", angry: true, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, weapon: "keris", scale: 1.15 }),
  buto_ijo: () => monsterBody("buto_ijo"),
  garuda_muda: () => bird({ body: "#d9a04a", belly: "#f2c230", head: "#e8443a", crest: "#d9b25a", beakC: "#f2c230", r: 0.55, legH: 0.35, tail: 1.3, fly: true, eye: "#ffd23a" }),
  bos_preman_terminal: () => rigM({ shirt: "#1c1c1e", pants: "#3a2a1f", skinColor: "#8f5d3a", hat: "bandana", hatColor: "#b8322a", sash: "#d9b25a", angry: true, look: { gender: "m", hair: 0, hairColor: 0, face: 1 }, weapon: "chain", scale: 1.6 }),
  ratu_kuntilanak: () => rigM(ghostF("#f4f1ea", 1.6, { robe: "#e8e0ff" }), J => { longHair(J, 1.4); J.head.add(part(new THREE.TorusGeometry(0.26, 0.03, 6, 18), glow("#c8a0ff", 1), 0, 0.2, 0, 0).rotateX(Math.PI / 2)); }),
  batara_kala: () => rigM({ shirt: "#3a6a3a", pants: "#1c1c1e", skinColor: "#3a7a3a", sash: "#d9b25a", angry: true, look: { gender: "m", hair: 7, hairColor: 0, face: 1 }, scale: 2.6 }, J => { [-1, 1].forEach(s => J.head.add(part(new THREE.ConeGeometry(0.035, 0.16, 5), "#ffffff", s * 0.09, -0.13, 0.24, 0).rotateX(Math.PI))); J.head.add(part(new THREE.TorusGeometry(0.28, 0.04, 6, 20), "#d9b25a", 0, 0.14, 0, 0).rotateX(Math.PI / 2)); }),
  nyi_roro_kidul: () => rigM({ shirt: "#1f7f4a", pants: "#1f7f4a", robe: "#16603a", skinColor: "#e8b88a", look: { gender: "f", hair: 5, hairColor: 0, face: 2 }, scale: 1.6, sash: "#d9b25a", weapon: "tongkat_sihir" }, J => J.head.add(part(new THREE.TorusGeometry(0.25, 0.035, 6, 18), "#d9b25a", 0, 0.2, 0, 0).rotateX(Math.PI / 2))),
  rangda: () => rigM({ shirt: "#f2efe6", pants: "#1c1c1e", robe: "#3a1a2a", skinColor: "#d8d0c0", angry: true, look: { gender: "f", hair: 7, hairColor: 5, face: 4 }, scale: 1.7 }, J => { longHair(J, 1.4); [-1, 1].forEach(s => J.head.add(part(new THREE.ConeGeometry(0.04, 0.2, 5), "#ffffff", s * 0.1, -0.15, 0.24, 0).rotateX(Math.PI))); J.head.add(part(cap(0.05, 0.3), "#d6332a", 0, -0.28, 0.24, 0)); }),
  raja_mawas: () => rigM(furry("#6a3a10", "#4a2a1a", 2.2), J => J.head.add(part(new THREE.TorusGeometry(0.26, 0.03, 6, 18), "#d9b25a", 0, 0.2, 0, 0).rotateX(Math.PI / 2))),
  begu_ganjang_raksasa: () => rigM(ghostF("#0e0e14", 2.6), J => { longHair(J, 1.2); J.lEl.scale.y = J.rEl.scale.y = 2.0; J.spine.scale.y = 1.4; }),
  garuda: () => monsterBody("garuda"),
  naga_antaboga: () => { const s = snake({ n: 20, r: 0.45, color: "#2f6a4a", band: "#d9b25a", crest: "#e8443a", whisker: true, eye: "#ffcc33" }); K.crown(s.userData.parts.headG, 0.5); return s; },
};
// small decorators
function horned_old(q, color, len, kind) {
  const h = q.userData.parts.headG;
  if (kind === "rhino") { h.add(part(new THREE.ConeGeometry(0.1, len, 6), color, 0, 0.12, 0.45, 0).rotateX(0.5)); return q; }
  if (kind === "antler") { [-1, 1].forEach(s => { const a = part(new THREE.CylinderGeometry(0.02, 0.025, len, 5), color, s * 0.12, 0.3, -0.02, 0); a.rotation.z = s * -0.4; h.add(a); a.add(part(new THREE.CylinderGeometry(0.015, 0.02, len * 0.5, 5), color, s * 0.08, 0.1, 0, 0).rotateZ(s * -0.6)); }); return q; }
  [-1, 1].forEach(s => {
    const c = part(new THREE.ConeGeometry(0.05, len, 6), color, s * 0.16, 0.18, -0.05, 0);
    c.rotation.z = s * (kind === "buffalo" ? -1.3 : kind === "straight" ? -0.15 : -0.6); c.rotation.x = kind === "goat" ? -0.6 : 0;
    h.add(c);
  });
  return q;
}
function cat_old(q) {
  const h = q.userData.parts.headG;
  [-1, 1].forEach(s => h.add(part(new THREE.ConeGeometry(0.06, 0.14, 4), q.userData.extra ? h.children[0].material : "#000", s * 0.12, 0.2, 0)));
  const L = q.userData.extra.L;
  const tail = part(cap(0.035, L * 0.8), h.children[0].material, 0, q.userData.extra.H + 0.2, -L / 2 - L * 0.35, 0); tail.rotation.x = -0.9;
  q.userData.parts.body.add(tail);
  return q;
}
function dog_old(q) { const h = q.userData.parts.headG; [-1, 1].forEach(s => h.add(part(new THREE.ConeGeometry(0.05, 0.12, 4), h.children[0].material, s * 0.12, 0.2, -0.02))); return cat(q); }
function spots_old(q, color) { const b = q.userData.parts.body; for (let i = 0; i < 16; i++) b.add(part(sph(0.04, 6, 4), color, (Math.random() - 0.5) * 0.4, q.userData.extra.H + 0.45 + Math.random() * 0.1, (Math.random() - 0.5) * 0.9, 0)); return q; }
function stripes_old(q, color) { const b = q.userData.parts.body; for (let i = 0; i < 7; i++) { const s = part(new THREE.TorusGeometry(q.userData.extra.W * 1.02, 0.03, 4, 14, Math.PI), color, 0, q.userData.extra.H + q.userData.extra.W * 0.6, -0.45 + i * 0.15, 0); s.rotation.y = Math.PI / 2; s.rotation.z = Math.PI / 2; b.add(s); } return q; }
function monkey_old(fur, face, k = 1) {
  const q = quadruped({ body: fur, belly: face, len: 0.35 * k, legH: 0.38 * k, wid: 0.2 * k, head: 0.24 * k, snout: 0.08 * k, snoutC: face, headUp: 1.6, legR: 0.05 * k, tall: 1.1 });
  const tail = part(new THREE.TorusGeometry(0.25 * k, 0.035, 6, 16, Math.PI * 1.5), fur, 0, 0.75 * k, -0.42 * k, 0); tail.rotation.y = Math.PI / 2;
  q.userData.parts.body.add(tail);
  [-1, 1].forEach(s => q.userData.parts.headG.add(part(sph(0.07 * k, 8, 6), face, s * 0.24 * k, 0.02, 0)));
  return q;
}
function lizard_old(color, k, croc = false, eye, fire = false) {
  const q = quadruped({ body: color, belly: "#c9c0a0", len: 0.8 * k, legH: 0.16 * k, wid: 0.22 * k, head: 0.17 * k, snout: (croc ? 0.45 : 0.22) * k, legR: 0.05 * k, headUp: 0.4, tall: 0.6, eye });
  const tail = part(new THREE.ConeGeometry(0.18 * k, 1.2 * k, 8), color, 0, 0.22 * k, -0.9 * k, 1.05); tail.rotation.x = -Math.PI / 2;
  q.userData.parts.body.add(tail);
  q.userData.parts.legL.rotation.z = 0.4; q.userData.parts.legR.rotation.z = -0.4;
  if (croc) for (let i = 0; i < 8; i++) q.userData.parts.body.add(part(new THREE.ConeGeometry(0.04 * k, 0.1 * k, 4), color, 0, 0.42 * k, 0.4 * k - i * 0.15 * k, 0));
  if (fire) { const l = new THREE.PointLight("#ff6a1a", 1.2, 4); l.position.y = 0.4; q.add(l); }
  return q;
}
function elephant_old() {
  const q = quadruped({ body: "#7a7a80", len: 1.4, legH: 0.8, wid: 0.65, head: 0.5, legR: 0.16, headUp: 1.1, tall: 1.1 });
  const h = q.userData.parts.headG;
  const trunk = part(cap(0.09, 0.8), "#7a7a80", 0, -0.45, 0.45); trunk.rotation.x = 0.3; h.add(trunk);
  [-1, 1].forEach(s => { const e = part(sph(0.35, 10, 8), "#6a6a70", s * 0.45, 0.05, -0.1); e.scale.set(0.2, 1, 0.8); h.add(e); h.add(part(new THREE.ConeGeometry(0.04, 0.4, 6), "#f2efe6", s * 0.18, -0.3, 0.4, 0).rotateX(1.2)); });
  return q;
}
function horse_old() {
  const q = quadruped({ body: "#6a3a1a", len: 1.1, legH: 0.8, wid: 0.32, head: 0.25, snout: 0.22, legR: 0.07, headUp: 2.0 });
  for (let i = 0; i < 6; i++) q.userData.parts.body.add(part(new THREE.BoxGeometry(0.04, 0.2, 0.12), "#1a1410", 0, 1.55 - i * 0.05, 0.55 - i * 0.08, 0));
  const tail = part(cap(0.06, 0.6), "#1a1410", 0, 1.0, -0.7); tail.rotation.x = -0.4; q.userData.parts.body.add(tail);
  return q;
}
function bat_old() {
  const g = new THREE.Group(), body = grp(); g.add(body);
  body.add(part(sph(0.18, 12, 10), "#3a1a1a", 0, 1.1, 0));
  const headG = grp(0, 1.28, 0.08); headG.add(part(sph(0.12, 10, 8), "#3a1a1a"));
  [-1, 1].forEach(s => { headG.add(part(new THREE.ConeGeometry(0.04, 0.14, 4), "#3a1a1a", s * 0.07, 0.12, 0)); headG.add(part(sph(0.025, 6, 4), glow("#ff6a1a"), s * 0.05, 0.02, 0.1, 0)); });
  body.add(headG);
  const w = s => { const m = part(new THREE.BoxGeometry(0.6, 0.02, 0.35), toon("#5a1a1a", { side: THREE.DoubleSide }), s * 0.38, 1.12, 0, 1.04); body.add(m); return m; };
  const armL = w(-1), armR = w(1);
  g.userData.parts = { body, headG, armL, armR }; g.userData.flapWings = [armL, armR]; g.userData.kind = "float";
  return g;
}
function stupaGuard() {
  const g = new THREE.Group(), body = grp(); g.add(body);
  body.add(part(new THREE.CylinderGeometry(0.5, 0.6, 0.4, 10), "#8d877a", 0, 0.2, 0));
  body.add(part(new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#9a9488", 0, 0.4, 0));
  body.add(part(new THREE.ConeGeometry(0.12, 0.6, 8), "#8d877a", 0, 1.2, 0));
  const headG = grp(0, 0.7, 0.45);
  [-1, 1].forEach(s => headG.add(part(sph(0.06, 8, 6), glow("#ffd23a", 1.4), s * 0.15, 0, 0, 0)));
  body.add(headG);
  g.userData.parts = { body, headG }; g.userData.kind = "statue";
  return g;
}
function badeTower() {
  const g = new THREE.Group(), body = grp(); g.add(body);
  for (let i = 0; i < 6; i++) body.add(part(new THREE.CylinderGeometry(0.55 - i * 0.07, 0.6 - i * 0.07, 0.3, 4), i % 2 ? "#d9b25a" : "#b8322a", 0, 0.6 + i * 0.32, 0));
  body.add(part(new THREE.ConeGeometry(0.15, 0.5, 4), "#d9b25a", 0, 2.6, 0));
  const headG = grp(0, 1.2, 0.5);
  headG.add(part(sph(0.18, 10, 8), "#d6332a"));
  [-1, 1].forEach(s => headG.add(part(sph(0.05, 6, 4), glow("#ffd23a", 1.4), s * 0.07, 0.04, 0.15, 0)));
  body.add(headG);
  const l = new THREE.PointLight("#ff8a2a", 1.5, 6); l.position.y = 1.5; body.add(l);
  g.userData.parts = { body, headG }; g.userData.kind = "float";
  return g;
}
function barong() {
  const q = quadruped({ ears: "point", tail: "bushy", tipC: "#f2efe6", predator: true, body: "#d9b25a", belly: "#b8322a", len: 1.1, legH: 0.5, wid: 0.4, head: 0.38, snout: 0.15, snoutC: "#d6332a", legR: 0.09, headUp: 1.1, eye: "#ffd23a" });
  const b = q.userData.parts.body, h = q.userData.parts.headG;
  for (let i = 0; i < 20; i++) b.add(part(new THREE.ConeGeometry(0.06, 0.35, 4), i % 3 ? "#f2efe6" : "#d9b25a", (Math.random() - 0.5) * 0.7, 0.95, (Math.random() - 0.5) * 1.1, 0).rotateX(Math.PI));
  h.add(part(new THREE.TorusGeometry(0.4, 0.06, 6, 18), "#d9b25a", 0, 0.1, -0.05, 0).rotateY(0));
  [-1, 1].forEach(s => h.add(part(new THREE.ConeGeometry(0.04, 0.16, 5), "#ffffff", s * 0.1, -0.2, 0.4, 0).rotateX(Math.PI)));
  return q;
}
const SPEC_OLD = model => monsterBody(model);
const SIZE_K = { Small: 0.85, Medium: 1, Large: 1.25 };
// sculpted creatures are built once per kind, then cloned (sharing geometry and materials)
const TEMPLATES = new Map();
function cloneCreature(src) {
  const saved = []; src.traverse(o => { saved.push([o, o.userData]); o.userData = {}; });
  const dst = src.clone(true);
  saved.forEach(([o, u]) => (o.userData = u));
  const map = new Map(), a = [], b = [];
  src.traverse(o => a.push(o)); dst.traverse(o => b.push(o));
  a.forEach((o, i) => map.set(o, b[i]));
  const remap = (v, depth = 0) => v instanceof THREE.Object3D ? (map.get(v) || v)
    : Array.isArray(v) ? v.map(x => remap(x, depth + 1))
    : v && typeof v === "object" && v.constructor === Object && depth < 2 ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, remap(x, depth + 1)])) : v;
  a.forEach((o, i) => { b[i].userData = remap(o.userData); });
  return dst;
}
export function rosterBody(id, def) {
  const f = SPEC[id];
  let obj;
  if (f && TEMPLATES.has(id)) obj = cloneCreature(TEMPLATES.get(id));
  else {
    obj = f ? f() : monsterBody(def?.model || id);
    if (f && !obj.userData.rig) { TEMPLATES.set(id, obj); obj = cloneCreature(obj); }
  }
  // the rig decides its own height; scale animals by the sheet's size
  if (!obj.userData.rig && def && !["kepiting_raksasa", "hiu_pantai"].includes(id)) obj.scale.multiplyScalar(SIZE_K[def.size] || 1);
  if (def?.boss && !obj.userData.rig) obj.scale.multiplyScalar(1.8);
  if (def?.mini && !obj.userData.rig) obj.scale.multiplyScalar(1.3);
  return obj;
}

// =====================================================================
// sculpted bodies (creatures.js) behind the old builder names
// =====================================================================
function quadruped(o) { return K.beast({ ears: false, tail: false, ...o }); }
function snake(o) { return K.serpent(o); }
function bird(o) { return K.avian(o); }
function bug(o) { return K.insect(o); }
function snail(o) { return K.snaily(o); }
function frog(o) { return K.froggy(o); }
function fish(o) { return K.fishy(o); }
function bat() { return K.batty(); }
function turtle(o) {
  const k = o.k || 1;
  const q = K.beast({ body: o.skin, belly: o.skin, len: 0.5 * k, legH: 0.16 * k, wid: 0.36 * k, head: 0.17 * k, snout: 0.04 * k, legR: 0.08 * k, headUp: 0.35, tall: 0.6, ears: false, tail: "stub", prey: true, chest: 0 });
  return K.addShell(q, o.shell, "#" + new THREE.Color(o.shell).multiplyScalar(0.75).getHexString(), k);
}
function cat(q) { K.addEars(q, "cat"); K.addTail(q, "long"); q.userData.extra.o.predator = true; return q; }
function dog(q) { K.addEars(q, "dog"); K.addTail(q, "curl"); return q; }
function spots(q, color) { return K.repattern(q, { spots: color }); }
function stripes(q, color) { return K.repattern(q, { stripes: color }); }
function horned(q, color, len, kind) { return K.addHorns(q, kind, color, len); }
function monkey(fur, face, k = 1) {
  const q = K.beast({ body: fur, belly: face, len: 0.35 * k, legH: 0.38 * k, wid: 0.2 * k, head: 0.24 * k, snout: 0.07 * k, snoutC: face, headUp: 1.6, legR: 0.05 * k, tall: 1.1, upright: true, ears: false, tail: "long", predator: true, nose: true });
  K.addEars(q, "round", face);
  return q;
}
function lizard(color, k, croc = false, eye, fire = false) {
  const q = K.beast({ body: color, belly: "#d8d0a8", len: 0.8 * k, legH: 0.16 * k, wid: 0.22 * k, head: 0.17 * k, snout: (croc ? 0.42 : 0.2) * k, legR: 0.05 * k, headUp: 0.42, tall: 0.6, eye, sprawl: true, ears: false, tail: "cone", predator: true, chest: 0, spots: croc ? null : "#" + new THREE.Color(color).multiplyScalar(0.7).getHexString() });
  if (croc) for (let i = 0; i < 9; i++) { const sc = K.piece(new THREE.ConeGeometry(0.045 * k, 0.11 * k, 4), "#" + new THREE.Color(color).multiplyScalar(0.75).getHexString(), 0.006); sc.position.set(0, q.userData.extra.cy + 0.13 * k, 0.4 * k - i * 0.14 * k); q.userData.parts.body.add(sc); }
  if (fire) { const l = new THREE.PointLight("#ff6a1a", 1.2, 4); l.position.y = 0.4; q.add(l); }
  return q;
}
function elephant(eye) {
  const q = K.beast({ eye, body: "#7c7c84", belly: "#8a8a92", len: 1.3, legH: 0.75, wid: 0.62, head: 0.48, legR: 0.16, headUp: 1.15, tall: 1.05, ears: false, tail: "tuft", hooves: true, hoofC: "#5a5a60", prey: true });
  K.addEars(q, "big"); K.addTrunk(q, "#7c7c84"); K.addTusks(q, false);
  return q;
}
function horse() {
  const q = K.beast({ body: "#7a4420", belly: "#8a5430", len: 1.0, legH: 0.8, wid: 0.3, head: 0.24, snout: 0.22, legR: 0.06, headUp: 2.1, hooves: true, ears: "point", tail: "tuft", tuftC: "#1a1410", mane: "#1a1410", foot: "#f2efe6", prey: true });
  return q;
}
// Kuda Sembrani: a white horse with golden hooves and big feathered wings
function sembrani() {
  const q = K.beast({ body: "#f4f2ec", belly: "#ffffff", len: 1.0, legH: 0.8, wid: 0.3, head: 0.24, snout: 0.22, legR: 0.06, headUp: 2.1, hooves: true, ears: "point", tail: "tuft", tuftC: "#e8e0c8", mane: "#e8dcb8", foot: "#d9b25a", prey: true });
  const body = q.userData.parts?.body || q;
  q.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(body), top = (bb.max.y - q.position.y) / (q.scale.y || 1);
  [-1, 1].forEach(sd => {
    const w = new THREE.Group();
    for (let i = 0; i < 9; i++) {                         // feathers fanned back along the body, longest at the top
      const L = 0.95 - i * 0.07, g = new THREE.ConeGeometry(0.07, L, 4); g.rotateX(Math.PI / 2); g.translate(0, 0, -L / 2); g.scale(1, 0.25, 1);
      const f = new THREE.Mesh(g, toon(i % 3 === 2 ? "#efe6cc" : "#ffffff"));
      f.position.set(sd * i * 0.012, -i * 0.045, 0.05 - i * 0.02); f.rotation.y = sd * (0.05 + i * 0.05); f.rotation.x = 0.2 + i * 0.05;
      w.add(f);
    }
    w.position.set(sd * 0.2, top - 0.05, 0.25); w.rotation.z = sd * 0.75; w.rotation.x = -0.35;
    body.add ? body.add(w) : q.add(w);
  });
  return q;
}
function crab() { return K.crabby(); }
function jellyfish() { return K.jelly(); }
