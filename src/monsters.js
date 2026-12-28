// Monster bodies. Humanoid monsters reuse the character rig (toon shading + outlines);
// animals, spirits and bosses are built here with the same cel look.
import * as THREE from "./lib/three.min.js";
import { character, toon } from "./rig.js";
import * as M from "./models.js";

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
function quadruped(o) {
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

function snake(o) {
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

function crab() {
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

function jellyfish() {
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
      const q = quadruped({ body: "#4a3a2e", belly: "#5a4a3a", len: 0.7, legH: 0.38, wid: 0.36, head: 0.3, snout: 0.15, snoutC: "#7a5a4a", legR: 0.07, headUp: 0.9, eye: "#ff6a3a" });
      const h = q.userData.parts.headG;
      [-1, 1].forEach(s => h.add(part(new THREE.ConeGeometry(0.035, 0.22, 6), "#f2efe6", s * 0.12, -0.12, 0.38, 0).rotateX(-0.9)));   // tusks
      for (let i = 0; i < 6; i++) q.userData.parts.body.add(part(new THREE.ConeGeometry(0.05, 0.2, 4), "#2a1d17", 0, 1.08, 0.35 - i * 0.14, 0).rotateX(-0.3));  // mane
      return q;
    }
    case "komodo": {
      const q = quadruped({ body: "#6a6a4a", belly: "#8a8a6a", len: 1.4, legH: 0.3, wid: 0.32, head: 0.28, snout: 0.25, legR: 0.08, headUp: 0.6, tall: 0.8, eye: "#ffcc33" });
      const tail = part(new THREE.ConeGeometry(0.25, 1.6, 8), "#6a6a4a", 0, 0.45, -1.5, 1.05);
      tail.rotation.x = -Math.PI / 2; q.userData.parts.body.add(tail);
      q.userData.parts.headG.add(part(new THREE.BoxGeometry(0.03, 0.02, 0.3), "#f2c230", 0, -0.12, 0.55, 0));  // forked tongue
      q.userData.parts.legL.rotation.z = 0.3; q.userData.parts.legR.rotation.z = -0.3;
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
  if (u.segments) u.segments.forEach((s, i) => { s.position.x = Math.sin(t * (moving ? 9 : 3) - i * 0.7) * (moving ? 0.18 : 0.06) * Math.min(1, i / 2); });
  if (u.hop) { const p = u.parts; p.body.position.y = moving ? Math.abs(Math.sin(t * 6)) * 0.45 : Math.abs(Math.sin(t * 2)) * 0.05; p.body.rotation.x = 0; }
  if (u.flames) u.flames.forEach((f, i) => { const k = 1 + Math.sin(t * 14 + i * 1.7) * 0.25; f.scale.set(1, k, 1); });
  if (u.tentacles) u.tentacles.forEach((f, i) => { f.rotation.x = Math.sin(t * 3 + i) * 0.25; f.rotation.z = Math.cos(t * 2.6 + i) * 0.25; });
  if (u.wings) u.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.35 + Math.sin(t * (moving ? 8 : 3)) * 0.35); w.rotation.z = (i ? 1 : -1) * Math.sin(t * (moving ? 8 : 3)) * 0.25; });
}
