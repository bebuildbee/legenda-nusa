// Organic, Ragnarok-style characters: chibi proportions, anime face, toon shading with outlines,
// a full joint rig (spine, neck, elbows, knees) and a blended animation system.
import { artShield, SHIELD_ART } from "./art_shields.js";
import { artMask, MASKS, patternMat } from "./art_heads.js";
import { artHat, HAT3D_OF_KIND } from "./art_hats3d.js";
import { ANIM_TWEAKS, CUSTOM_ANIMS } from "./anim_tweaks.js";
import { ITEM_TUNE, tuneObject } from "./item_tune.js";
import { applyOutfitArt, OUTFIT_ART } from "./art_outfits.js";
import { tune, tuneFor } from "./char_tune.js";
import { makeHand } from "./hands.js";
import { applyGear, applyBase, GEAR_JOINTS } from "./gear.js";
import { GEAR } from "./gear_data.js";
import { setSculptGender } from "./anime.js";
import * as THREE from "./lib/three.min.js";
import { headGeo, faceMesh, animeHair, headShape, EYE_COLORS, COLORS18, migrateEye } from "./anime.js";
export { EYE_NAMES, EYE_COLORS, COLOR_NAMES, migrateEye } from "./anime.js";
import { paint, outlineMat, inflate, limb, smoothLathe, bakeAO } from "./paint.js";
import { headgear } from "./hats.js";
import { weaponMesh } from "./models.js";
import { dressUp, outfitTorsoMat, outfitRobeMat } from "./outfits.js";
import { RO_BASE, palette, GLOVES } from "./ro_outfits.js";
import { animateMount } from "./mounts.js";
import { attachSpriteHead } from "./headsprite.js";
import { garmentCape } from "./garments.js";

// ---------------------------------------------------------------------
// materials: cel shading + dark outline (inverted hull)
// ---------------------------------------------------------------------
export function toon(color, extra = {}) { return paint(color, extra); }
// a shield: face towards +z, worn on the left forearm
export function shieldMesh(kind, color, id) {
  if (id && SHIELD_ART[id]) return artShield(id);
  const sh = new THREE.Group();
  const shF = part(new THREE.CylinderGeometry(0.2, 0.2, 0.04, kind === "round" ? 20 : 6), toon(color || "#7a828a"), 0, 0, 0);
  shF.rotation.x = Math.PI / 2; shF.scale.set(1, 1, kind === "round" ? 1 : 1.25); sh.add(shF);
  const boss = part(sph(0.05, 10, 8), toon("#e0b04a"), 0, 0, 0.03, 0); sh.add(boss);
  const rim = part(new THREE.TorusGeometry(0.2, 0.018, 6, kind === "round" ? 24 : 6), toon("#e0b04a"), 0, 0, 0, 0); rim.scale.set(1, kind === "round" ? 1 : 1.25, 1); sh.add(rim);
  return sh;
}
const BASE_ = (n, m) => { m.userData.base = n; return m; };
function part(geo, material, x = 0, y = 0, z = 0, outline = 1.07) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (outline) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const o = new THREE.Mesh(inflate(geo, 0.0075 * Math.min(1.6, (outline - 1) / 0.05 + 0.4)), outlineMat(material));
    o.userData.noFlash = true; o.raycast = () => {};
    m.add(o);
  }
  return m;
}
const sph = (r, w = 20, h = 14, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 18);
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

// ---------------------------------------------------------------------
// customisation options
// ---------------------------------------------------------------------
export const HAIR_STYLES = ["Pendek", "Jabrik", "Poni", "Panjang", "Kuncir", "Sanggul", "Kepang", "Ikal", "Belah Tengah",
  "Cepak", "Mohawk", "Belah Samping", "Bob", "Kuncir Dua", "Sanggul Dua", "Gondrong", "Afro", "Kuncir Samping", "Pangeran"];
export const HAIR_STYLES_EN = ["Short", "Spiky", "Bangs", "Long", "Ponytail", "Bun", "Twin braids", "Curly", "Middle part",
  "Buzz cut", "Mohawk", "Side part", "Bob", "Twin tails", "Space buns", "Shaggy", "Afro", "Side ponytail", "Prince"];
export const HAIR_COLORS = COLORS18;            // shared with the eyes (anime.js)
export const FACES = ["Ramah", "Tegas", "Lembut", "Ceria", "Dingin", "Semangat"];
export const FACES_EN = ["Friendly", "Sharp", "Gentle", "Cheerful", "Cool", "Spirited"];
export const SKINS = ["#f4d2ae", "#e3b38b", "#c98f62", "#a8714a", "#7a4e32"];
export const defaultLook = gender => ({ gender, hair: gender === "f" ? 3 : 0, hairColor: 1, face: gender === "f" ? 2 : 0, skin: 2 });

// ---------------------------------------------------------------------
// build a character
// o: { look:{gender,hair,hairColor,face,skin}, shirt, pants, shoes, hat, hatColor, sash, mask, robe,
//      weapon, hand, scale, tuyul, angry }
// ---------------------------------------------------------------------
export function character(o = {}) {
  const look = { ...defaultLook("m"), ...(o.look || {}) };
  const female = look.gender === "f";
  if (o.outfit && RO_BASE[o.outfit] && !o.tuyul) o = { ...o, ...RO_BASE[o.outfit](female, palette(o.outfit, o.dye || 0)) };    // Ragnarok-style 1st-job outfits set their own base colours
  const TU = (k, d = 1) => (o.tuyul ? d : tuneFor(o.outfit, female ? "f" : "m", k, d));   // Character Studio adjustments (per job, else per gender)
  // Character Studio: outfit parts removed for this job and gender show bare skin instead
  const BARE = (!o.tuyul && o.outfit && GEAR[o.outfit + ":" + (female ? "f" : "m")]?.bare) || {};
  if (BARE.sleeves) o = { ...o, bareArms: true };
  if (BARE.skirt) o = { ...o, noSkirt: true };
  const skinC = o.skinColor || SKINS[look.skin];
  const skin = toon(skinC, { kind: "skin" }), shirt = toon(o.shirt || "#e9e4d8"), pants = toon(o.pants || "#4a5a78");
  const shoes = toon(o.shoes || "#3b2a20", { kind: "leather" });
  const tuyul = !!o.tuyul;

  const root = new THREE.Group();
  const J = {};                                       // joints
  // hips (pelvis) carries everything above the legs
  // RO-like proportions: head about a quarter of the height, longer legs and arms
  const TALL = !tuyul;
  J.hips = grp(0, tuyul ? 0.5 : 1.05 + 0.65 * (TU("legLen") - 1), 0);
  root.add(J.hips);
  const pelvis = BASE_("hips", part(sph(0.17), tuyul ? toon("#ece6d4") : o.robe ? toon(o.robe) : BARE.pants ? skin : pants, 0, 0, 0));
  // the hips continue the waist (no wider than the chest, no bulge behind); under a robe they stay inside it
  pelvis.scale.set((TALL ? (o.robe ? 0.98 : female ? 1.16 : 1.18) : (female ? 1.3 : 1.2)) * TU("hipW"), TALL ? 0.9 : 0.85, TALL ? (o.robe ? 0.8 : 0.84) : 0.95);
  J.hips.add(pelvis);

  // spine + torso (lathe gives a smooth tapered body)
  J.spine = grp(0, 0.05, 0);
  J.hips.add(J.spine);
  const prof = female
    ? [[0.16, 0], [0.15, 0.1], [0.14, 0.2], [0.18, 0.32], [0.19, 0.4], [0.15, 0.5], [0.07, 0.56]]
    : [[0.17, 0], [0.175, 0.1], [0.18, 0.22], [0.22, 0.36], [0.235, 0.45], [0.16, 0.54], [0.07, 0.57]];
  const torsoScale = tuyul ? 0.7 : 1, torsoY = (TALL ? 0.98 : 1) * TU("torsoLen");
  const outfit = !tuyul && o.outfit;
  const torsoGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(22), 36);
  if (female && !tuyul) {                         // fuller chest: push the front of the torso out in two soft lobes
    const p = torsoGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (z <= 0) continue;
      const k = Math.exp(-(((y - 0.35) / 0.075) ** 2)) * Math.exp(-(((Math.abs(x) - 0.075) / 0.07) ** 2));
      p.setZ(i, z + 0.085 * k);
      p.setY(i, y - 0.01 * k);
    }
    torsoGeo.computeVertexNormals();
  }
  const torso = part(torsoGeo, tuyul || BARE.shirt ? skin : (outfit && outfitTorsoMat(outfit, toon)) || shirt, 0, 0, 0, 1.06);
  torso.scale.set(torsoScale * TU("chestW"), torsoScale * torsoY, torsoScale * 0.78 * TU("chestD"));
  torso.userData.part = "torso"; torso.userData.base = "shirt";
  J.spine.add(torso);
  const top = 0.56 * torsoScale * torsoY;
  if (o.sash && !outfit) {
    const s = part(new THREE.TorusGeometry(0.17, 0.035, 8, 24), toon(o.sash), 0, 0.03, 0, 0);
    s.rotation.x = Math.PI / 2; s.scale.set(1, 0.78, 1);
    J.spine.add(s);
  }
  if (o.robe) {         // long robe / skirt flaring from the waist
    const robe = part(new THREE.LatheGeometry([[0.17, 0.05], [0.2, -0.1], [0.27, -0.4], [0.31, -0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 24, 0, Math.PI * 2),
      (outfit && outfitRobeMat(outfit, toon)) || toon(o.robe, { side: THREE.DoubleSide }), 0, 0, 0, 0);
    robe.scale.z = 0.85;
    J.hips.add(robe);
  }

  // neck + head
  J.neck = grp(0, top, 0);
  J.spine.add(J.neck);
  { const nk = part(limb((TALL ? 0.066 : 0.05) * TU("neckThick"), (TALL ? 0.074 : 0.05) * TU("neckThick"), 0.11 * TU("neckLen"), 0, 0.5, 16), skin, 0, 0.09 * TU("neckLen"), 0, 0); J.neck.add(nk); }
  const headR = tuyul ? 0.34 : 0.27;
  const HK = (TALL ? 0.9 : 1) * (o.kid ? 1.32 : 1) * TU("headSize");    // head scale (face, hair and hats scale with it); kids have big heads for their size
  J.head = grp(0, (TALL ? 0.02 : 0.08) + 0.11 * (TU("neckLen") - 1) + headR * 0.9 * HK, 0.01); J.head.userData.isHead = true;
  if (TALL) J.head.scale.set(HK * 0.8, HK, HK * 0.92); else J.head.scale.setScalar(HK);   // RO heads: narrower than they are tall
  J.neck.add(J.head);
  setSculptGender(female);                          // Character Studio head sculpting for this gender
  const headM = part(tuyul ? sph(headR, 24, 18) : headGeo(headR), skin);
  if (tuyul) headM.scale.set(1, 1.04, 0.97);
  J.head.add(headM);
  // ears
  [-1, 1].forEach(s => { const e = part(sph(0.05, 10, 8), skin, s * headR * (0.98 + TU("earOut", 0)), -0.02 + TU("earY", 0), TU("earFwd", 0), tuyul ? 1.1 : 0); e.scale.set(TU("earSize") * TU("earThin"), TU("earSize") * TU("earLong"), TU("earSize")); e.rotation.set(0, s * TU("earTurn", 0), s * TU("earTilt", 0)); J.head.add(e); });
  face(J.head, tuyul ? -1 : look.face, headR, female, o);
  if (!tuyul && o.hat !== "kerudung") { animeHair(J.head, look.hair, o.hairColor || HAIR_COLORS[look.hairColor] || HAIR_COLORS[0], headR);
    const hg = J.head.children[J.head.children.length - 1]; hg.scale.multiplyScalar(TU("hairSize")); hg.position.y += TU("hairY", 0); hg.position.z += TU("hairZ", 0); }
  const head3D = J.head.children.slice().concat(J.neck.children.filter(c => c !== J.head));   // the modelled neck, head, face and hair (hats come after)
  hat(J.head, o, headR);

  // arms: shoulder -> elbow -> hand
  // gloves: every job has its own (colour, material, wrist cuff, fingerless or not)
  const GL = !tuyul && !BARE.gloves && o.outfit && GLOVES[o.outfit] ? GLOVES[o.outfit](female, palette(o.outfit, o.dye || 0)) : null;
  const gloveM = GL ? toon(GL.c, { kind: GL.k }) : skin, fingerM = GL && !GL.fl ? gloveM : skin;
  const arm = side => {
    const clav = grp(side * (female ? 0.195 : 0.23) * torsoScale * TU("shoulderW"), top - 0.08, 0);   // collarbone: lifts and rolls the whole arm
    J.spine.add(clav);
    const sh = grp(0, 0, 0);
    clav.add(sh);
    sh.rotation.z = side * 0.12;
    const UA = (TALL ? 0.21 : 0.17) * TU("armLen"), FA = (TALL ? 0.19 : 0.15) * TU("armLen"), aw = (TALL ? (female ? 0.058 : 0.066) : 0.052) * TU("armThick");
    const sleeveM = tuyul || o.bareArms ? skin : o.sleeve ? toon(o.sleeve) : shirt;
    if (!TALL && !o.bareArms) { const puff = part(sph(aw * 1.3, 18, 14), sleeveM, 0, -0.005, 0, 0); puff.scale.set(1, 0.92, 0.95); puff.userData.base = "sleeves"; sh.add(puff); }   // little ones keep a round shoulder
    sh.add(BASE_(o.bareArms ? "arms" : "sleeves", part(limb(aw * (TALL && !o.bareArms ? 1.28 * TU("sleevePuff") : 1.02), aw * (TALL && !o.bareArms ? 1.2 * TU("sleevePuff") : 0.9), (UA + (TALL ? 0.08 : 0.06)) * (o.bareArms ? 1 : TU("sleeveLen")), TALL ? 0.16 : 0.05, 0.6), sleeveM, 0, TALL ? -0.05 : -0.02, 0, TALL ? 1.04 : 0)));   // puffy sleeve, ends past the elbow
    const el = grp(0, -(UA + 0.08), 0);
    sh.add(el);
    el.add(part(limb(aw * 0.9, aw * 0.68, FA + 0.03, 0.14, 0.25), skin, 0, 0.03, 0, 1.03));          // forearm with a soft muscle swell
    const hand = grp(0, -(FA + 0.07), 0);
    el.add(hand);
    // two hand shapes: a closed fist (holding a weapon, punching) and an open, relaxed hand (everything else)
    let fist = new THREE.Group(), open = new THREE.Group();
    if (TALL) {                                     // detailed hands: palm, knuckles, five jointed fingers, nails on bare fingers
      const nail = fingerM === skin ? toon(new THREE.Color(skinC).lerp(new THREE.Color("#ffe6dc"), 0.45).getStyle()) : null;
      fist = makeHand(side, "fist", gloveM, fingerM, nail, female); open = makeHand(side, "open", gloveM, fingerM, nail, female);
      hand.add(open); hand.add(fist); fist.visible = false;          // open until the animation closes it (holding, punching)
    } else {
      const palm = part(sph(0.058, 16, 12), gloveM, 0, -0.012, 0.005, 1.03); palm.scale.set(0.82, 1.12, 0.72); fist.add(palm);
      const thumb = part(limb(0.021, 0.017, 0.045, 0, 0.5, 10), fingerM, side * 0.012, 0.0, 0.035, 0); thumb.rotation.set(-0.5, 0, side * 0.5); fist.add(thumb);
      if (TALL) {
        const k = female ? 0.9 : 1, inn = -side;                       // inn: towards the body
        const op = part(sph(0.05 * k, 16, 12), gloveM, inn * 0.004, -0.01, 0.002, 1.03); op.scale.set(0.58, 1.05, 1.0); open.add(op);
        // fingers held together, pointing down and curling gently towards the thigh (a relaxed hand, like RO)
        [[-0.02, 0.04], [-0.007, 0.046], [0.007, 0.045], [0.02, 0.038]].forEach(([z, len]) => {
          const f = part(limb(0.0128 * k, 0.0108 * k, len * k, 0.05, 0.4, 10), fingerM, inn * 0.002, -0.046 * k, z * k, 1.02);
          f.rotation.set(0, 0, inn * 0.3); open.add(f);
        });
        const th = part(limb(0.015 * k, 0.012 * k, 0.036 * k, 0, 0.5, 10), fingerM, inn * 0.012, -0.018, 0.03 * k, 1.02); th.rotation.set(-0.25, 0, inn * 0.35); open.add(th);
        hand.add(open);
      }
      hand.add(fist);
    }
    // hands at twice their old size (small hands read as stumps from the game camera); the hand group itself keeps its scale so held weapons don't grow
    fist.userData.base = open.userData.base = GL ? "gloves" : "hands";
    const HK2 = (TALL ? 2 : 1.4) * TU("handSize"); fist.scale.setScalar(HK2); open.scale.setScalar(HK2); fist.position.y = open.position.y = -0.012 * HK2;
    if (GL) {                                         // the glove's cuff: a short flared band over the wrist
      const cm = toon(GL.cuff[0], { kind: GL.cuff[1], side: THREE.DoubleSide });
      hand.add(BASE_("gloves", part(smoothLathe([[0.062, 0.03], [0.066, 0.0], [0.074, -0.03], [0.072, -0.045]], 20, 8), cm, 0, 0.0, 0, 1.03)));
      if (GL.fl) [0, 1].forEach(i => { const st = part(new THREE.TorusGeometry(0.06, 0.006, 6, 18), cm, 0, -0.06 - i * 0.03, 0.005, 0); st.rotation.x = Math.PI / 2; st.scale.set(0.9, 0.7, 1); hand.add(st); });   // straps across the back of a fingerless glove
    }
    hand.userData.fist = fist; hand.userData.open = TALL ? open : null;
    return { sh, el, hand, clav };
  };
  const L = arm(-1), R = arm(1);
  if (TALL && !o.bareArms) {                     // shoulders: one smooth slope from the neck over the top of each arm (no ball joints)
    const yk = part(smoothLathe([[0.075, top + 0.02], [0.16, top - 0.005], [0.235, top - 0.035], [0.29, top - 0.085], [0.305, top - 0.14]], 32, 18), o.sleeve ? toon(o.sleeve, { side: THREE.DoubleSide }) : toon(o.shirt || "#e9e4d8", { side: THREE.DoubleSide }), 0, 0, 0, 1.03);
    yk.scale.set((female ? 0.85 : 1) * torsoScale * TU("shoulderW"), 1, 0.6 * TU("chestD")); J.spine.add(yk); yk.userData.part = "yoke"; yk.userData.base = "shoulders";
    // the shoulder slope takes the torso's picture coordinates, so a pattern or picture on the shirt runs on unbroken from chest to shoulders
    {
      const tp = torsoGeo.attributes.position, tuv = torsoGeo.attributes.uv, NP = 23, back = 18 * NP, col = [];
      for (let j = 0; j < NP; j++) col.push([tp.getY(back + j), tuv.getY(back + j)]);
      col.sort((a, b) => a[0] - b[0]);
      const vAt = y => { if (y <= col[0][0]) return col[0][1]; for (let j = 1; j < col.length; j++) if (y <= col[j][0]) { const [y0, v0] = col[j - 1], [y1, v1] = col[j], f = (y - y0) / (y1 - y0 || 1); return v0 + (v1 - v0) * f; }
        const [y0, v0] = col[col.length - 2], [y1, v1] = col[col.length - 1]; return v1 + (v1 - v0) / (y1 - y0 || 1) * (y - y1); };
      const yp = yk.geometry.attributes.position, yu = yk.geometry.attributes.uv, per = yp.count / 33;
      for (let k = 0; k < yp.count; k++) {
        const xs = yp.getX(k) * yk.scale.x, zs = yp.getZ(k) * yk.scale.z, ys = yp.getY(k) * yk.scale.y;
        const i = Math.floor(k / per);
        let u = Math.atan2(xs / torso.scale.x, zs / torso.scale.z) / (Math.PI * 2); if (u < 0) u += 1;
        if (i === 0) u = 0; else if (i === 32) u = 1; else if (i < 4 && u > 0.9) u -= 1; else if (i > 28 && u < 0.1) u += 1;
        yu.setXY(k, u, vAt(ys / torso.scale.y));
      }
      yu.needsUpdate = true;
    }
  }
  J.lSh = L.sh; J.lEl = L.el; J.lHand = L.hand; J.lClav = L.clav; J.rClav = R.clav;
  J.armA = -L.el.position.y; J.armB = -L.hand.position.y;
  J.rSh = R.sh; J.rEl = R.el; J.rHand = R.hand;
  J.lEl.rotation.order = J.rEl.rotation.order = "YXZ";   // bend the elbow first, then turn the forearm about the upper arm (hands to hips / behind the back)

  // legs: hip -> knee -> foot
  // girls: short skirt for Novice (bare legs), Pemburu and Maling (with leggings)
  const skirtJob = female && !tuyul && !o.robe && !o.noSkirt && { novice: "#3f6390", archer: "#6b4a2a", thief: "#2a3346", assassin: "#2a1f33", rogue: "#4a3420", hunter: "#4a3a26", bard: "#7a2a5a", monk: "#1d1d1d" }[outfit || "novice"];
  const legMat = tuyul || BARE.pants ? skin : pants;               // RO: everyone wears puffy trousers to the knee, girls included
  if (skirtJob) {
    pelvis.scale.set(0.96, 0.9, 0.82);                // the hips sit inside the skirt's waistband
    const g = new THREE.LatheGeometry([[0.165, 0.06], [0.2, -0.04], [0.25, -0.17], [0.28, -0.26]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const pp = g.attributes.position;                 // pleats
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), z = pp.getZ(i), y = pp.getY(i), a = Math.atan2(x, z);
      const f = 1 + Math.sin(a * 14) * 0.05 * Math.min(1, (0.06 - y) / 0.3);
      pp.setX(i, x * f); pp.setZ(i, z * f);
    }
    g.computeVertexNormals();
    const sk = part(g, toon(skirtJob, { side: THREE.DoubleSide }), 0, 0, 0, 0);
    sk.scale.z = 0.88; sk.scale.y = TU("skirtLen");
    sk.userData.base = "skirt"; J.hips.add(sk);
    const hem = part(new THREE.TorusGeometry(0.28, 0.012, 5, 32), toon({ thief: "#6e2626", assassin: "#7a1f2a", rogue: "#b8322a", bard: "#e0b04a", monk: "#b8322a" }[outfit] || "#f2efe6"), 0, -0.26, 0, 0);
    hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.88, 1); hem.position.y = -0.26 * TU("skirtLen");
    hem.userData.base = "skirt hem"; J.hips.add(hem);
  }
  const leg = side => {
    const hip = grp(side * (TALL ? 0.1 : 0.095), -0.04, 0);
    J.hips.add(hip);
    const thighLen = tuyul ? 0.1 : 0.33 * TU("legLen"), shinLen = tuyul ? 0.08 : 0.32 * TU("legLen");
    const tw = (TALL ? (female ? 0.078 : 0.088) : (female ? 0.066 : 0.072)) * TU("legThick"), sw = (TALL ? (female ? 0.062 : 0.07) : (female ? 0.055 : 0.06)) * TU("legThick");
    const baggy = TALL && legMat === pants && !o.slimLegs && !o.robe && !skirtJob, bare = legMat === skin;   // slimLegs: girls in a knight's skirt wear leggings, not trousers
    // thigh and shin are smooth rounded shapes; trousers are loose and tuck into the boots, bare legs get a calf curve
    // RO legs: wide puffy trousers from the waist to the knee, tucked into big boots
    hip.add(BASE_(o.thighHigh || bare ? "legs" : "trousers", part(limb(tw * (baggy ? 1.1 : 0.98) * TU("thighTop"), tw * (baggy ? 0.92 : 0.78) * TU("thighBot"), thighLen + 0.11, 0.06, 0.4), o.thighHigh ? skin : legMat, 0, 0.02, 0, 1.035)));
    if (o.thighHigh) {                        // stocking from mid-thigh down, a little proud of the leg
      const st = part(limb(tw * 0.86 * (0.4 * TU("thighTop") + 0.6 * TU("thighBot")), tw * 0.8 * TU("thighBot"), thighLen * 0.3 + 0.08, 0.02, 0.4), legMat, 0, -thighLen * 0.72, 0, 1.03); st.scale.set(1.04, 1, 1.04); st.userData.base = "stockings"; hip.add(st);
    }
    const kn = grp(0, -(thighLen + 0.13), 0);
    hip.add(kn);
    kn.add(BASE_(bare ? "legs" : o.thighHigh ? "stockings" : "trousers", part(limb(tw * (baggy ? 0.86 : 0.78) * TU("calfTop"), sw * (baggy ? 0.72 : 0.62) * TU("calfBot"), shinLen + 0.08, 0.2, 0.28), legMat, 0, 0.03, 0, 1.035)));
    const foot = grp(0, -(shinLen + 0.12), 0);
    kn.add(foot);
    if (tuyul) { const shoe = part(sph(0.07, 14, 10), skin, 0, -0.005, 0.045); shoe.scale.set(1, 0.62, 1.6); foot.add(shoe); }
    else {                                   // chunky RO boot: a shaft with a folded flared cuff and a round toe that turns up
      const rb = female ? 0.07 : 0.078;            // neat boots, the shaft to mid-calf
      if (BARE.boots) {                            // bare feet: a rounded foot, no boot
        const ft = part(bootFoot(rb * 0.78), skin, 0, -0.004, 0.045, 1.03); ft.scale.set(0.95 * TU("footSize"), 0.75, 1.0 * TU("footSize")); ft.userData.base = "feet"; foot.add(ft);
        return { hip, kn, foot };
      }
      foot.add(part(smoothLathe([[rb * 1.22, 0.21], [rb * 1.2, 0.185], [rb * 1.02, 0.165], [rb * 0.98, 0.09], [rb * 0.97, 0.02], [rb * 1.02, -0.04]], 24), toon(o.shoes || "#3b2a20", { kind: "leather", side: THREE.DoubleSide }), 0, 0, 0, 1.03)); foot.children[foot.children.length - 1].scale.y = TU("bootHeight"); foot.children[foot.children.length - 1].userData.base = "boot shafts";
      const bf = part(bootFoot(rb), o.bootToe ? toon(o.bootToe, { kind: "leather" }) : shoes, 0, -0.004, 0.05, 1.03); bf.scale.set(1.08 * TU("footSize"), 1.12, 1.02 * TU("footSize")); bf.userData.base = "boot toes"; foot.add(bf);      // round RO toe
      const sole = part(bootFoot(rb, true), toon("#2a1c14", { kind: "leather" }), 0, -0.016, 0.05, 0); sole.scale.set(1.08 * TU("footSize"), 1.12, 1.02 * TU("footSize")); sole.userData.base = "soles"; foot.add(sole);
    }
    return { hip, kn, foot };
  };
  const LL = leg(-1), RL = leg(1);
  J.lHip = LL.hip; J.lKn = LL.kn; J.rHip = RL.hip; J.rKn = RL.kn; J.lFoot = LL.foot; J.rFoot = RL.foot;

  // the job's own pieces are recorded (joint and order) so the Character Studio can hide, move or resize them
  const before = new Map(GEAR_JOINTS.map(k => [k, J[k] ? J[k].children.length : 0]));
  if (outfit) dressUp(outfit, J, { part, toon, sph, cap, grp }, { top, prof, female, tsc: [torsoScale, torsoScale * torsoY, torsoScale * 0.78], legMat, pants, o });
  const builtins = [];
  if (outfit) for (const k of GEAR_JOINTS) if (J[k]) J[k].children.slice(before.get(k)).forEach((obj, n) => builtins.push({ id: k + "#" + n, joint: k, obj }));
  if (outfit && !tuyul) applyGear(J, outfit, female, builtins, { part, toon }, root);
  // painted outfits (art_outfits.js): the shirt body and the fabrics of sleeves, trousers, boots, gloves and skirt
  if (outfit && OUTFIT_ART[outfit] && !o.robe) applyOutfitArt(root, BARE.shirt ? null : torso, outfit, female, { shirt: o.shirt || "#e9e4d8", pants: o.pants || "#4a5a78", shoes: o.shoes || "#3b2a20", glove: GL?.c, gloveKind: GL?.k, skirt: skirtJob });
  // the basic clothes (shirt, sleeves, gloves, trousers, boots...) as groups the Character Studio can recolour, pattern, resize or hide
  if (outfit && !tuyul) applyBase(root, outfit, female, builtins, { part, toon });

  // shield on the left forearm, a cape for garments, wings for Sayap Garuda
  if (o.shield) {
    const sh = shieldMesh(o.shield, o.shieldColor, o.shieldId || (o.shield === "kite" ? "tameng_ksatria" : null));
    sh.position.set(-0.06, -0.12, 0.02); sh.rotation.y = -Math.PI / 2;
    const ST = ITEM_TUNE.shield[o.shieldId];
    if (ST) { const g = new THREE.Group(); g.position.copy(sh.position); g.rotation.copy(sh.rotation); sh.position.set(0, 0, 0); sh.rotation.set(0, 0, 0); g.add(tuneObject(sh, ST)); J.lEl.add(g); }
    else J.lEl.add(sh);
  }
  const nSp = J.spine.children.length;
  if (o.garment && garmentCape(o.garment, J, { part, toon }, top, o.outfit && (o.dye || 0) > 0 ? palette(o.outfit, o.dye) : null)) {   // each garment has its own cape (garments.js)
    const GT = ITEM_TUNE.garment[o.garment];
    if (GT) { const g = new THREE.Group(); for (const c of J.spine.children.slice(nSp)) g.add(c); J.spine.add(tuneObject(g, GT)); }
  }
  else if (o.cape) {
    const cp = part(new THREE.CylinderGeometry(0.2, 0.32, 0.75, 16, 1, true, Math.PI * 0.62, Math.PI * 0.76), toon(o.cape, { side: THREE.DoubleSide }), 0, top - 0.4, -0.02, 0);
    J.spine.add(cp);
  }
  if (o.wings) [-1, 1].forEach(s => {
    const w = part(new THREE.ConeGeometry(0.16, 0.8, 4), toon("#e0b04a"), s * 0.28, top - 0.05, -0.2, 0);
    w.rotation.set(0.3, 0, -s * 1.1); w.scale.set(1, 1, 0.2); J.spine.add(w);
    const w2 = part(new THREE.ConeGeometry(0.12, 0.6, 4), toon("#b8322a"), s * 0.22, top - 0.2, -0.22, 0);
    w2.rotation.set(0.3, 0, -s * 1.4); w2.scale.set(1, 1, 0.2); J.spine.add(w2);
  });
  // weapon in hand
  if (o.weapon) {
    // axes are built with the blade on the far side; turn them about the handle so the edge faces away from the holder
    const AXE = /kapak/.test(String(o.weaponKind || "") + " " + String(o.weapon));
    const put = h => {
      let w = weaponMesh(o.weapon);
      const WT = ITEM_TUNE.weapon[o.weaponId || String(o.weapon).replace(/^art:/, "")];
      if (WT) { const g = new THREE.Group(); g.userData = w.userData; w.userData = {}; g.add(tuneObject(w, WT)); w = g; }   // Item Studio: size, place and turn in the hand
      if (AXE) { const g = new THREE.Group(); g.userData = w.userData; w.userData = {}; w.rotation.z = Math.PI; g.add(w); w = g; }
      w.position.set(0, -0.03, 0.02); w.userData.isWeapon = true; h.add(w); return w;
    };
    const wk0 = o.weaponKind || o.weapon;
    // out of a fight, one-handed weapons are put away too: sheathed at the hip, hung on the belt or slung on the back
    const stow = (w, hand, spec) => {
      if (!spec) return;
      const a = new THREE.Group(), par = spec.at === "back" ? J.spine : J.hips;
      a.position.set(spec.pos[0], (spec.at === "back" ? top : 0) + spec.pos[1], spec.pos[2]);
      a.quaternion.copy(stowQuat(spec));
      par.add(a);
      (J.stows ||= []).push({ w, hand, anchor: a });
    };
    if (o.hand === "left") { const w = put(J.lHand); if (wk0 === "busur") J.bow = w; stow(w, J.lHand, STOW[wk0]); }
    else {
      const w = put(J.rHand);
      if (o.hand === "both") { const w2 = put(J.lHand); if (STOW_PAIR[wk0]) { stow(w, J.rHand, STOW_PAIR[wk0][0]); stow(w2, J.lHand, STOW_PAIR[wk0][1]); } }
      else if (o.hand !== "two") stow(w, J.rHand, STOW[wk0]);
      if (o.hand === "two") {                     // both hands on one weapon: the left hand is placed by IK
        const wk = o.weaponKind || o.weapon;
        J.weapon = w; J.twoGrip = TWO_GRIP[wk] ?? -0.16;
        if (BACK_CARRY[wk]) {               // out of combat it rides on the back, RO style
          const b = BACK_CARRY[wk], anchor = new THREE.Group();
          anchor.position.set(b.pos[0], top + b.pos[1], b.pos[2]);
          const z = new THREE.Vector3(...b.dir).normalize(), x = new THREE.Vector3(0, 0, 1), y = new THREE.Vector3().crossVectors(z, x);
          anchor.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
          J.spine.add(anchor); J.back = anchor;
        }
      }
    }
  }

  const sizeK = (o.scale || (o.kid ? 0.58 : 1)) * (female && !tuyul ? 0.95 : 1);   // women are 95% of the men's height; kids a bit over half
  root.scale.setScalar(sizeK);
  root.userData.rig = J;
  root.userData.kind = "rig";
  root.userData.height = (tuyul ? 1.45 : o.kid ? 2.15 : 1.95) * sizeK;
  root.userData.anim = { t: Math.random() * 10, rest: {} };
  // remember the rest rotation of each joint so poses add on top of it
  for (const k of Object.keys(J)) if (J[k]?.rotation) root.userData.anim.rest[k] = J[k].rotation.clone();
  root.userData.anim.hipsY = J.hips.position.y;
  bakeAO(root, 1.5);
  // drawn heads from the player's sheets replace the modelled head on people (not on tuyul or when asked not to)
  // drawn heads (headsprite.js) are switched off for now: the modelled head is used
  if (false && TALL && !o.modelHead && o.hat !== "kerudung") attachSpriteHead(root, J, female, head3D);                                   // creases between parts (under plates, at the belt, the armpits, the neck)
  // the body is built with its "right" limbs on the wearer's left: mirror it so the right hand (which holds the weapon) is really on the right
  const mirror = new THREE.Group(); mirror.scale.x = -1; mirror.userData.mirror = true;
  for (const c of [...root.children]) mirror.add(c);
  root.add(mirror);
  return root;
}

// a rounded boot foot: flat underneath, the toe rising a little at the front; sole = slightly bigger, thin
function bootFoot(rb, sole = false) {
  const g = new THREE.SphereGeometry(rb * 1.02, 22, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fz = z / rb;                               // -1 heel .. 1 toe
    z = z * (fz > 0 ? 2.0 : 1.25);
    x *= fz > 0 ? 1.0 - 0.12 * fz : 0.95;
    y = y < 0 ? Math.max(y * 0.55, -rb * 0.42) : y * (0.75 - 0.2 * Math.max(0, fz));
    if (fz > 0.3) y += rb * 0.22 * (fz - 0.3) ** 2;
    if (sole) { x *= 1.07; z *= 1.05; y = Math.min(y, -rb * 0.3); }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// two-handed weapons: where the left hand grips (along the weapon, from the right hand) and how it rides on the back
const TWO_GRIP = { golok_besar: -0.17, palu: 0.26, tombak: 0.5 };
const BACK_CARRY = {
  golok_besar: { pos: [0.2, 0.3, -0.24], dir: [-0.72, -0.69, 0] },   // hilt over the right shoulder, blade down to the left hip
  palu: { pos: [0.12, 0.0, -0.22], dir: [-0.55, 0.83, 0] },
  tombak: { pos: [0.1, -0.15, -0.22], dir: [-0.45, 0.89, 0] },
};
// where a weapon goes when it is put away. at: hips (belt height) or back (from the shoulders); pos in that joint's space;
// z: the direction the weapon points (from the grip toward the blade or head); y instead for bows (limb direction), with face: where the belly points
const HIP_L = { at: "hips", pos: [-0.2, 0.0, 0.07], z: [-0.16, -0.86, -0.48] };          // cross-draw sheath on the left hip, hilt forward
const HIP_R = { at: "hips", pos: [0.2, 0.0, 0.07], z: [0.16, -0.86, -0.48] };
const BELT_R = { at: "hips", pos: [0.2, 0.02, 0.0], z: [0.12, -1, -0.1] };                // hung from the belt, head down
const BACK_STAFF = { at: "back", pos: [0.14, -0.42, -0.24], z: [-0.42, 0.91, 0] };
const STOW = {
  pisau_dapur: HIP_L, pisau_lipat: { at: "hips", pos: [0.2, 0.02, 0.06], z: [0.1, -1, 0.15] }, keris: HIP_L, golok: HIP_L, pedang: HIP_L, pedang_kayu: HIP_L, pedang_besar: { ...HIP_L, pos: [-0.21, 0.06, 0.1], z: [-0.12, -0.84, -0.53] },
  gada: { ...BELT_R, pos: [0.23, 0.02, 0.0] }, kapak: BELT_R, kantong: { at: "hips", pos: [0.2, 0.0, 0.04], z: [0, -1, 0.05] }, buku: { at: "hips", pos: [0.21, 0.0, 0.0], z: [0, -1, 0] },
  tongkat_kayu: BACK_STAFF, tongkat_sihir: BACK_STAFF,
  busur: { at: "back", pos: [0.0, -0.22, -0.3], y: [0.55, 0.83, 0], face: [0, 0, -1] },
  kecapi: { at: "back", pos: [0.02, -0.25, -0.27], z: [0.35, -0.94, 0] },
};
const STOW_PAIR = { pisau_kembar: [HIP_R, HIP_L] };
const _sq = new THREE.Quaternion(), _sm = new THREE.Matrix4();
function stowQuat(spec) {
  if (spec.y) {
    const y = new THREE.Vector3(...spec.y).normalize(), f = new THREE.Vector3(...spec.face).normalize();
    const x = new THREE.Vector3().crossVectors(y, f).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    return _sq.setFromRotationMatrix(_sm.makeBasis(x, y, z)).clone();
  }
  const z = new THREE.Vector3(...spec.z).normalize(), x0 = new THREE.Vector3(Math.abs(z.x) > 0.9 ? 0 : 1, 0, Math.abs(z.x) > 0.9 ? 1 : 0);
  const x = x0.sub(z.clone().multiplyScalar(z.dot(x0))).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  return _sq.setFromRotationMatrix(_sm.makeBasis(x, y, z)).clone();
}
let DRAW_TWIST = -1.57;
export const setDrawTwist = v => (DRAW_TWIST = v);
const NO_GRIP = new Set(["cast", "pray", "bless", "throw", "cardthrow", "draw", "draw2", "punch", "punch3", "hook", "kick", "thrust", "shieldbash", "strum", "hit"]);
const _box = new THREE.Box3(), _box2 = new THREE.Box3(), _T = new THREE.Vector3(), _D = new THREE.Vector3(), _H = new THREE.Vector3(), _E = new THREE.Vector3(), _P = new THREE.Vector3(),
      _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), POLE = new THREE.Vector3(-0.55, -1, -0.25).normalize();
// two-bone IK: put the left hand on the weapon's grip point
function gripIK(J) {
  J.spine.updateMatrixWorld(true);
  J.weapon.localToWorld(_T.set(0, 0, J.twoGrip));
  J.lSh.parent.worldToLocal(_T);
  const a = J.armA || 0.25, b = J.armB || 0.22;
  _D.copy(_T).sub(J.lSh.position);
  const d = Math.min(a + b - 0.004, Math.max(0.09, _D.length()));
  const inner = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))));
  const th = -(Math.PI - inner);
  J.lEl.rotation.set(th, 0, 0);
  _H.set(0, -a - b * Math.cos(th), -b * Math.sin(th)).normalize();
  _D.normalize();
  _q.setFromUnitVectors(_H, _D);
  // twist about the arm line so the elbow points down and out instead of anywhere
  _E.set(0, -a, 0).applyQuaternion(_q);
  _E.addScaledVector(_D, -_E.dot(_D)).normalize();
  _P.copy(POLE).addScaledVector(_D, -POLE.dot(_D)).normalize();
  let ang = Math.acos(Math.min(1, Math.max(-1, _E.dot(_P))));
  if (_E.clone().cross(_P).dot(_D) < 0) ang = -ang;
  _q2.setFromAxisAngle(_D, ang);
  J.lSh.quaternion.copy(_q2.multiply(_q));
}

// ---------------------------------------------------------------------
// face styles
// ---------------------------------------------------------------------
function face(head, style, r, female, o) {
  const z = r * 0.9;
  const eyeY = -0.01;
  const white = toon("#ffffff"), dark = new THREE.MeshBasicMaterial({ color: "#2b1d16" });
  const glow = new THREE.MeshBasicMaterial({ color: "#fff27a" });
  const add = (geo, m, x, y, zz, sx = 1, sy = 1, sz = 1, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, zz); mesh.scale.set(sx, sy, sz); mesh.rotation.z = rz;
    head.add(mesh); return mesh;
  };
  if (style === -1) {                      // tuyul: glowing yellow eyes, no brows
    [-1, 1].forEach(s => add(sph(0.06, 12, 10), glow, s * 0.12, 0, z * 0.95, 1, 1.2, 0.5));
    add(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), dark, 0, -0.13, z * 0.93, 1, 1, 1, Math.PI);
    return;
  }
  const P = [
    { ew: 1, eh: 1.25, tilt: 0, brow: 0, mouth: "smile" },     // Ramah
    { ew: 1.05, eh: 0.8, tilt: 0.25, brow: -0.35, mouth: "flat" }, // Tegas
    { ew: 1.1, eh: 1.35, tilt: -0.1, brow: 0.2, mouth: "smile" },  // Lembut
    { ew: 1, eh: 1, tilt: 0, brow: 0.15, mouth: "open", closed: true }, // Ceria
    { ew: 1, eh: 0.75, tilt: 0.1, brow: -0.1, mouth: "flat", lid: true }, // Dingin
    { ew: 1.15, eh: 1.4, tilt: 0, brow: -0.15, mouth: "open" },  // Semangat
  ][o.angry ? 1 : style] || { ew: 1, eh: 1.25, tilt: 0, brow: 0, mouth: "smile" };
  const lk = migrateEye({ ...(o.look || {}) });
  const irisC = o.eyeColor || (lk.eyeColor != null ? EYE_COLORS[lk.eyeColor] : null) || ["#7a4a22", "#2f4f8a", "#8a5a2a", "#5a3a22", "#2f6a4a", "#9a3a22"][style] || "#7a4a22";
  head.add(faceMesh(r, { ...P, eyeStyle: lk.eye ?? 0 }, irisC, female, o.skinColor || SKINS[lk.skin ?? 2]));
  if (o.mask) {                                     // cloth over the nose and mouth, tied behind (assassin)
    const g = new THREE.SphereGeometry(r * 1.035, 40, 20, Math.PI / 2 - 1.45, 2.9, Math.PI * 0.6, Math.PI * 0.27), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); headShape(v, r); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    head.add(part(g, toon(o.maskColor || "#2a2426", { side: THREE.DoubleSide }), 0, 0, 0, 1.03));
    const knot = part(new THREE.SphereGeometry(0.035, 14, 10), toon(o.maskColor || "#2a2426"), 0, -r * 0.25, -r * 0.98, 1.03); head.add(knot);
  }
}

// ---------------------------------------------------------------------
// hair styles (sit on the head group)
// ---------------------------------------------------------------------
function hair(head, style, m, r) {
  const g = new THREE.Group();
  head.add(g);
  // base cap tilted back so the forehead and eyes stay visible
  const capM = part(new THREE.SphereGeometry(r * 1.07, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), m, 0, 0.02, -0.015, 1.04);
  capM.rotation.x = -0.42;
  g.add(capM);
  const blob = (x, y, z, rr, sx = 1, sy = 1, sz = 1) => { const b = part(sph(rr, 14, 10), m, x, y, z, 1.06); b.scale.set(sx, sy, sz); g.add(b); return b; };
  const lock = (x, y, z, rr, len, rx = 0, rz = 0) => { const c = part(cap(rr, len), m, x, y, z, 1.06); c.rotation.set(rx, 0, rz); g.add(c); return c; };
  // side tufts that every style shares (cover the top of the ears)
  [-1, 1].forEach(s => blob(s * r * 0.92, 0.03, -0.02, 0.09, 0.7, 1.1, 1.1));
  switch (style) {
    case 0: // Pendek
      blob(0, r * 0.62, r * 0.55, 0.11, 1.9, 0.6, 0.7);
      break;
    case 1: // Jabrik
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const c = part(new THREE.ConeGeometry(0.075, 0.24, 8), m, Math.cos(a) * r * 0.55, r * 0.8, Math.sin(a) * r * 0.5 - 0.04, 1.06);
        c.rotation.set(Math.sin(a) * 0.9 - 0.3, 0, -Math.cos(a) * 0.9);
        g.add(c);
      }
      blob(0, r * 0.6, r * 0.6, 0.1, 1.8, 0.6, 0.7);
      break;
    case 2: // Poni (bangs)
      blob(0, r * 0.5, r * 0.68, 0.13, 2.1, 0.75, 0.6);
      [-1, 1].forEach(s => lock(s * r * 0.75, -0.06, r * 0.35, 0.05, 0.14, 0, s * 0.1));
      break;
    case 3: // Panjang (long straight)
      blob(0, r * 0.58, r * 0.6, 0.11, 2, 0.6, 0.7);
      { const back = part(cap(r * 0.85, 0.42), m, 0, -0.22, -r * 0.45, 1.05); back.scale.set(1, 1, 0.55); g.add(back); }
      [-1, 1].forEach(s => lock(s * r * 0.86, -0.18, r * 0.05, 0.06, 0.38, 0, s * 0.06));
      break;
    case 4: // Kuncir (ponytail)
      blob(0, r * 0.58, r * 0.62, 0.1, 1.9, 0.6, 0.7);
      blob(0, r * 0.35, -r * 0.95, 0.07);
      lock(0, -0.05, -r * 1.25, 0.08, 0.35, 0.45, 0);
      break;
    case 5: // Sanggul (bun)
      blob(0, r * 0.55, r * 0.62, 0.1, 1.9, 0.6, 0.7);
      blob(0, r * 0.85, -r * 0.6, 0.13);
      break;
    case 6: // Kepang (twin braids)
      blob(0, r * 0.55, r * 0.66, 0.11, 2, 0.65, 0.65);
      [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) blob(s * r * 0.9, -0.12 - i * 0.085, -0.02 + i * 0.012, 0.055 - i * 0.004); });
      break;
    case 7: // Ikal (curly)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, b = 0.3 + (i % 3) * 0.28;
        blob(Math.cos(a) * r * Math.cos(b) * 1.0, r * Math.sin(b) * 1.0 + 0.02, Math.sin(a) * r * Math.cos(b) * 0.95 - 0.04, 0.09);
      }
      break;
    case 8: // Belah tengah (middle part, chin length)
      [-1, 1].forEach(s => {
        const sweep = blob(s * r * 0.35, r * 0.62, r * 0.55, 0.1, 1.3, 0.6, 0.7); sweep.rotation.z = s * 0.4;
        lock(s * r * 0.85, -0.08, r * 0.15, 0.07, 0.2, 0, s * 0.08);
      });
      { const back = part(cap(r * 0.8, 0.12), m, 0, -0.08, -r * 0.5, 1.05); back.scale.set(1.05, 1, 0.6); g.add(back); }
      break;
    case 9: // Cepak (buzz cut): just the cap, close to the head
      capM.scale.set(0.97, 0.95, 0.97);
      break;
    case 10: // Mohawk: a crest of spikes front to back
      for (let i = 0; i < 6; i++) {
        const t = i / 5, a = -0.3 + t * 2.4;
        const c = part(new THREE.ConeGeometry(0.06, 0.26 - Math.abs(t - 0.4) * 0.12, 8), m, 0, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95 + 0.02, 1.06);
        c.rotation.x = a; g.add(c);
      }
      capM.scale.set(0.96, 0.92, 0.96);
      break;
    case 11: { // Belah samping (side part sweep)
      const sw = blob(r * 0.15, r * 0.62, r * 0.5, 0.12, 2.0, 0.65, 0.8); sw.rotation.z = -0.35;
      blob(-r * 0.7, r * 0.3, r * 0.45, 0.07, 1, 1.4, 0.8);
      break;
    }
    case 12: // Bob: chin-length all around
      blob(0, r * 0.55, r * 0.62, 0.12, 2.0, 0.65, 0.65);
      { const bob = part(new THREE.SphereGeometry(r * 1.13, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), m, 0, 0.0, -0.03, 1.04); bob.scale.set(1.04, 1.0, 1.0); bob.rotation.x = -0.25; g.add(bob); }
      break;
    case 13: // Kuncir dua (twin tails)
      blob(0, r * 0.55, r * 0.64, 0.11, 2, 0.65, 0.65);
      [-1, 1].forEach(s => { blob(s * r * 0.85, r * 0.45, -r * 0.3, 0.07); const t = lock(s * r * 1.05, -0.05, -r * 0.35, 0.065, 0.3, 0, s * 0.25); t.scale.set(1, 1, 0.9); });
      break;
    case 14: // Sanggul dua (space buns)
      blob(0, r * 0.55, r * 0.64, 0.11, 2, 0.65, 0.65);
      [-1, 1].forEach(s => blob(s * r * 0.55, r * 0.92, -r * 0.2, 0.1));
      break;
    case 15: // Gondrong (shaggy, layered)
      blob(0, r * 0.52, r * 0.62, 0.12, 2.1, 0.7, 0.65);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; lock(Math.sin(a) * r * 0.95, -0.08 - Math.abs(a) * 0.02, Math.cos(a) * -r * 0.55, 0.06, 0.2, 0.15, Math.sin(a) * 0.3); }
      break;
    case 16: // Afro: a big round cloud of curls
      { const af = part(sph(r * 1.35, 18, 14), m, 0, r * 0.35, -r * 0.18, 1.04); af.scale.set(1, 0.95, 0.95); g.add(af); }
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; blob(Math.cos(a) * r * 1.2, r * 0.35 + Math.sin(a * 2) * 0.05, Math.sin(a) * r * 1.1 - r * 0.2, 0.09); }
      break;
    case 17: // Kuncir samping (side ponytail)
      blob(0, r * 0.55, r * 0.62, 0.11, 2, 0.65, 0.65);
      blob(r * 0.9, r * 0.2, -r * 0.3, 0.07);
      { const t = lock(r * 1.08, -0.15, -r * 0.3, 0.07, 0.34, 0.1, 0.2); t.scale.set(1, 1, 0.9); }
      break;
    case 18: // Pangeran (long fringe, hair to the shoulders)
      { const fr = blob(-r * 0.2, r * 0.45, r * 0.68, 0.12, 2.1, 0.75, 0.6); fr.rotation.z = 0.3; }
      [-1, 1].forEach(s => lock(s * r * 0.85, -0.12, -r * 0.05, 0.065, 0.24, 0, s * 0.05));
      { const back = part(cap(r * 0.8, 0.22), m, 0, -0.12, -r * 0.5, 1.05); back.scale.set(1.05, 1, 0.6); g.add(back); }
      break;
  }
}

// ---------------------------------------------------------------------
// headgear
// ---------------------------------------------------------------------
function hat(head, o, r) {
  const c = toon(o.hatColor || "#b23a2e");
  const h3 = k => k && HAT3D_OF_KIND[k];                                  // painted 3D headgear, when it exists
  if (h3(o.hat)) artHat(head, h3(o.hat), r);
  else if (o.hat === "bandana") {
    const b = part(new THREE.TorusGeometry(r * 1.02, 0.04, 8, 28), c, 0, 0.08, 0, 0);
    b.rotation.x = Math.PI / 2 - 0.25; head.add(b);
    const k = part(sph(0.06, 10, 8), c, 0, 0.06, -r * 1.05); head.add(k);
    [-1, 1].forEach(s => { const t = part(cap(0.03, 0.12), c, s * 0.05, -0.02, -r * 1.1); t.rotation.set(0.4, 0, s * 0.4); head.add(t); });
  } else if (o.hat === "peci") {
    head.add(part(new THREE.CylinderGeometry(r * 0.88, r * 0.95, 0.16, 24), toon("#1b1b1b"), 0, r * 0.82, -0.02));
  } else if (o.hat === "caping") {
    head.add(part(new THREE.ConeGeometry(r * 2.1, 0.3, 24), toon("#d9b26a"), 0, r * 1.05, 0));
  } else if (o.hat === "blangkon") {
    // a wrapped batik cloth (pattern from the Blangkon icon): a snug band, a rounded crown and the knot (mondolan) at the back
    const bat = patternMat("blangkon", [0.3, 0.22, 0.3, 0.28], [4, 1]), batK = patternMat("blangkon", [0.3, 0.22, 0.3, 0.28], [1.5, 1.5]);
    head.add(part(new THREE.CylinderGeometry(r * 1.02, r * 1.06, 0.17, 28), bat, 0, r * 0.68, -0.02));
    const dome = part(sph(r * 1.02, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), batK, 0, r * 0.68 + 0.08, -0.02); dome.scale.set(1, 0.42, 1); head.add(dome);
    [-1, 1].forEach(s => { const f = part(new THREE.TorusGeometry(r * 1.04, 0.012, 6, 28, Math.PI * 0.9), bat, 0, r * 0.62 + s * 0.05, -0.02, 0);
      f.rotation.set(Math.PI / 2, 0, Math.PI * 0.05 + (s > 0 ? 0 : Math.PI)); head.add(f); });      // folds in the cloth
    const k = part(sph(0.1, 14, 10), batK, 0, r * 0.42, -r * 1.02); k.scale.set(1.1, 0.85, 0.75); head.add(k);
    [-1, 1].forEach(s => { const t = part(cap(0.035, 0.1), batK, s * 0.07, r * 0.25, -r * 1.02); t.rotation.set(0.3, 0, s * 0.7); t.scale.set(1, 1, 0.45); head.add(t); });
  } else if (o.hat && o.hat !== "kerudung") {
    headgear(head, o.hat, r, { part, toon, sph, cap }, null);
  }
  for (const k of [o.mid, o.low]) if (k) { if (h3(k)) artHat(head, h3(k), r); else if (MASKS[k]) artMask(head, k, r); else headgear(head, k, r, { part, toon, sph, cap }); }
  if (o.hat === "kerudung") {
    const k = part(sph(r * 1.12, 24, 16), c, 0, 0.0, -0.03);
    k.scale.set(1.02, 1.08, 1.05);
    head.add(k);
    // open the face: a skin-coloured disc in front so the face shows through
    const faceHole = part(new THREE.CircleGeometry(r * 0.78, 24), toon(o.skinColor || SKINS[(o.look || {}).skin ?? 2]), 0, -0.02, r * 1.0, 0);
    head.add(faceHole);
    // re-add the face in front of the hole
    face(head, (o.look || {}).face ?? 2, r * 1.06, (o.look || {}).gender === "f", o);
    const drape = part(cap(r * 0.9, 0.12), c, 0, -r * 0.95, -0.05, 1.05); drape.scale.set(1.15, 0.7, 1); head.add(drape);
  }
}

// =====================================================================
// animation
// =====================================================================
export const JOINTS = ["hips", "spine", "neck", "head", "lClav", "rClav", "lSh", "lEl", "rSh", "rEl", "rHand", "lHand", "lHip", "lKn", "rHip", "rKn", "lFoot", "rFoot"];
// extra studio controls: numbers (body shift, hands closed) and the weapon's turn in the hand
export const EXTRA_CH = ["x", "y", "z", "lFist", "rFist", "weapon"];
const ease = k => 0.5 - Math.cos(Math.PI * k) / 2;
const bell = k => Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
const lerp = (a, b, k) => a + (b - a) * k;
function strike(k, w, a, b, rest = 0) {      // wind up to a, snap to b, settle back to rest
  if (k < w) return lerp(rest, a, ease(k / w));
  const t = (k - w) / (1 - w);
  if (t < 0.3) return lerp(a, b, t / 0.3);
  return lerp(b, rest, ease((t - 0.3) / 0.7));
}

// ---------- base layers ----------
function idle(t) {
  const br = Math.sin(t * 1.7);
  return {
    spine: [0.025 * br, 0, 0], neck: [-0.02 * br, 0, 0], head: [0, Math.sin(t * 0.37) * 0.18, Math.sin(t * 0.23) * 0.04],
    lSh: [0.04 * br, 0, -0.14], rSh: [0.03 * br - 0.05, 0, 0.12], lEl: [-0.22, 0, 0], rEl: [-0.3, 0, 0],
    hips: [0, 0.12, 0.045 + Math.sin(t * 0.5) * 0.015], spine: [0.025 * br, -0.1, -0.03],
    lHip: [-0.08, 0.15, -0.09], rHip: [0.05, 0, 0.0], lKn: [0.16, 0, 0], rKn: [0.02, 0, 0],
    y: 0.006 * br - 0.008,
  };
}
// each job line stands its own way when relaxed
const IDLE_KINDS = new Set(["novice", "warrior", "mage", "pray", "squat", "lean", "sprawl"]);
const P_IDLE = IDLE_KINDS;
export const IDLE_LOOP = 4;          // seconds: one loop of an idle as edited in the Animation Studio
function jobIdle(t, kind) {
  // Ragnarok idles: standing upright, legs straight, feet planted close together with the toes turned out,
  // arms hanging at the sides (held a little off the body by the puffy clothes), loose fists at hip height.
  // Jobs differ only a little: width of the arms and feet, one foot forward, bent knees, head tilt.
  const br = Math.sin(t * 1.7), look = Math.sin(t * 0.37);
  const pose = (o = {}) => {
    const aw = Math.max(0.04, (o.arms ?? 0.16) - 0.07), el = (o.elbow ?? 0.16) + 0.08, ft = o.feet ?? 0.03, toe = o.toe ?? 0.22;
    return {
      spine: [(o.lean ?? 0) + 0.015 * br, 0, 0], neck: [-0.01 * br, 0, 0], head: [o.head ?? 0.02, look * (o.look ?? 0.12), 0],
      hips: [0, 0, 0], y: (o.y ?? 0) + 0.004 * br - 0.004,
      lSh: [(o.shx ?? 0.02) + 0.02 * br, 0, -aw], rSh: [(o.shx ?? 0.02) + 0.02 * br, 0, aw], lEl: [-el, 0, 0], rEl: [-el, 0, 0],
      lHip: [o.lFwd ?? 0, -toe, -ft], rHip: [o.rFwd ?? 0, toe, ft], lKn: [o.lKn ?? 0.02, 0, 0], rKn: [o.rKn ?? 0.02, 0, 0],
    };
  };
  const P = {
    novice:  pose({ arms: 0.14, elbow: 0.12 }),                                                                       // straight, feet together, arms down
    warrior: pose({ arms: 0.3, elbow: 0.22, feet: 0.07, lean: -0.04, head: -0.02, look: 0.08 }),                      // armour holds the arms wide, firm stance
    lean:    pose({ arms: 0.26, elbow: 0.42, feet: 0.06, head: 0.0 }),                                                // archer: elbows a little bent, hands curled out
    mage:    pose({ arms: 0.15, elbow: 0.2, lFwd: -0.16, lKn: 0.14, rFwd: 0.04, head: 0.06, toe: 0.18 }),             // one foot forward
    sprawl:  pose({ arms: 0.22, elbow: 0.32, shx: -0.1, feet: 0.09, toe: 0.28, lean: -0.03 }),                        // merchant: sturdy, arms a little forward
    squat:   pose({ arms: 0.24, elbow: 0.38, feet: 0.07, lKn: 0.14, rKn: 0.12, lFwd: -0.08, rFwd: -0.08, y: -0.015, lean: 0.06, head: 0.06, look: 0.25 }),   // thief: knees soft, ready
    pray:    pose({ arms: 0.1, elbow: 0.14, feet: 0.0, toe: 0.14, head: 0.12, look: 0.05 }),                          // acolyte: feet together, calm, head bowed a little
  };
  return P[kind] || P.novice;
}
function walk(t, amt = 1) {
  const s = Math.sin(t), c = Math.cos(t);
  return {
    hips: [0, 0.1 * s * amt, 0.04 * s * amt], spine: [0.09 * amt, -0.16 * s * amt, 0], neck: [0, 0, 0], head: [-0.05, 0.1 * s * amt, 0],
    lHip: [-0.6 * s * amt, 0, 0], rHip: [0.6 * s * amt, 0, 0],
    lKn: [0.12 + 0.85 * Math.max(0, Math.sin(t + 1.4)) * amt, 0, 0], rKn: [0.12 + 0.85 * Math.max(0, Math.sin(t + Math.PI + 1.4)) * amt, 0, 0],
    lSh: [0.5 * s * amt, 0, -0.1], rSh: [-0.5 * s * amt, 0, 0.1],
    lEl: [-0.35 - 0.35 * Math.max(0, -s) * amt, 0, 0], rEl: [-0.35 - 0.35 * Math.max(0, s) * amt, 0, 0],
    y: 0.045 * Math.abs(c) * amt - 0.02 * amt,
  };
}
// combat-ready stance for each job style (when fighting)
function combatIdle(style, t) {
  const b = Math.sin(t * 4.2), slow = Math.sin(t * 1.6);
  switch (style) {
    case "melee": return {   // Pendekar: low kuda-kuda, sword back, open palm forward
      hips: [0, -0.35, 0], spine: [0.1, -0.15, 0], head: [0, 0.45, 0], neck: [0, 0, 0],
      lHip: [-0.45, 0, -0.35], lKn: [0.75, 0, 0], rHip: [0.3, 0, 0.35], rKn: [0.75, 0, 0],
      rSh: [0.55, 0, 0.35], rEl: [-0.5, 0, 0], lSh: [-1.35, 0, -0.15], lEl: [-0.25, 0, 0], y: -0.15 + 0.015 * slow };
    case "magic": return {   // Dukun: palm out, other hand at the chest, swaying
      hips: [0, -0.2, 0], spine: [0.04 * slow, -0.1, 0], head: [0, 0.15, 0], neck: [0, 0, 0],
      lSh: [-1.15, 0.1, -0.2], lEl: [-0.55 + 0.08 * slow, 0, 0], rSh: [-0.5, 0, 0.25], rEl: [-1.7, 0, 0],
      lHip: [-0.15, 0, -0.08], rHip: [0.12, 0, 0.08], lKn: [0.2, 0, 0], rKn: [0.2, 0, 0], y: 0.02 * slow };
    case "bow": return {     // Pemburu: side stance, bow held forward low
      hips: [0, -0.55, 0], spine: [0.05, -0.2, 0], head: [0, 0.7, 0], neck: [0, 0, 0],
      lSh: [-1.1, 0, -0.35], lEl: [-0.15, 0, 0], rSh: [-0.35, 0, 0.2], rEl: [-1.1, 0, 0],
      lHip: [-0.35, 0, -0.2], lKn: [0.4, 0, 0], rHip: [0.3, 0, 0.2], rKn: [0.35, 0, 0], y: -0.06 + 0.01 * slow };
    case "twin": return {    // Maling: low crouch, bouncing, knives forward
      hips: [0.0, -0.25, 0], spine: [0.35, 0, 0], head: [-0.3, 0.2, 0], neck: [0, 0, 0],
      lSh: [-0.8, 0, -0.25], lEl: [-1.3, 0, 0], rSh: [-1.0, 0, 0.25], rEl: [-1.1, 0, 0],
      lHip: [-0.65, 0, -0.25], lKn: [1.1, 0, 0], rHip: [-0.1, 0, 0.25], rKn: [0.9, 0, 0], y: -0.2 + 0.035 * Math.abs(b) };
    case "staff": return {   // Tabib: staff planted, calm
      hips: [0, 0, 0], spine: [0.02 * slow, 0, 0], head: [0.05, 0, 0], neck: [0, 0, 0],
      rSh: [-0.45, 0, 0.3], rEl: [-1.2, 0, 0], lSh: [-0.6, 0, -0.1], lEl: [-1.4, 0, 0],
      lHip: [-0.1, 0, -0.08], rHip: [0.08, 0, 0.08], lKn: [0.1, 0, 0], rKn: [0.1, 0, 0], y: 0.005 * slow };
    case "heavy": return {   // Saudagar / brawlers: weapon on the shoulder, feet apart
      hips: [0, 0.2, 0], spine: [-0.05, 0.15, 0], head: [0, -0.15, 0], neck: [0, 0, 0],
      rSh: [-2.55, 0, 0.25], rEl: [-1.9, 0, 0], lSh: [-0.35, 0, -0.25], lEl: [-0.7, 0, 0],
      lHip: [-0.2, 0, -0.22], rHip: [0.15, 0, 0.22], lKn: [0.25, 0, 0], rKn: [0.25, 0, 0], y: -0.04 + 0.01 * slow };
    case "claw": return {    // Jagal: deep crouch, claws spread wide, hunting
      hips: [0, -0.2, 0], spine: [0.45, 0, 0], head: [-0.4, 0.15 * slow, 0], neck: [0, 0, 0],
      lSh: [-0.6, 0, -0.75], lEl: [-1.0, 0, 0], rSh: [-0.6, 0, 0.75], rEl: [-1.0, 0, 0],
      lHip: [-0.8, 0, -0.35], lKn: [1.25, 0, 0], rHip: [-0.2, 0, 0.35], rKn: [1.05, 0, 0], y: -0.26 + 0.03 * Math.abs(b) };
    case "great": return {   // Hero / Swordsman with a great sword: both hands low, the huge blade angled up at the enemy
      hips: [0, -0.45, 0], spine: [0.08, -0.15, 0], head: [0, 0.55, 0], neck: [0, 0, 0],
      rSh: [-0.5 + 0.03 * slow, 0, -0.05], rEl: [-0.6, 0, 0], rHand: [0.35, 0, 0], lSh: [-0.6, 0, -0.1], lEl: [-0.8, 0, 0],
      lHip: [-0.5, 0, -0.32], lKn: [0.75, 0, 0], rHip: [0.35, 0, 0.32], rKn: [0.6, 0, 0], y: -0.14 + 0.012 * slow };
    case "spear": return {   // Jawara: spear levelled at the enemy, side stance
      hips: [0, -0.6, 0], spine: [0.08, -0.3, 0], head: [0, 0.8, 0], neck: [0, 0, 0],
      rSh: [-0.35, 0, 0.15], rEl: [-1.15, 0, 0], rHand: [1.25, 0, 0], lSh: [-1.2, 0, -0.2], lEl: [-0.6, 0, 0],
      lHip: [-0.5, 0, -0.3], lKn: [0.7, 0, 0], rHip: [0.35, 0, 0.3], rKn: [0.55, 0, 0], y: -0.12 + 0.012 * slow };
    case "knight": return {  // Ksatria: shield up in front, sword ready behind it
      hips: [0, -0.25, 0], spine: [0.06, -0.15, 0], head: [0, 0.3, 0], neck: [0, 0, 0],
      lSh: [-1.25, 0.2, -0.1], lEl: [-1.35, 0, 0], rSh: [-0.25, 0, 0.35], rEl: [-1.25, 0, 0],
      lHip: [-0.35, 0, -0.25], lKn: [0.45, 0, 0], rHip: [0.25, 0, 0.25], rKn: [0.4, 0, 0], y: -0.08 + 0.01 * slow };
    case "lute": return {    // Pengelana: lute across the body, strumming
      hips: [0, 0.1 * slow, 0], spine: [0.04, 0.1, 0.05 * slow], head: [0.1, -0.2, 0.08 * slow], neck: [0, 0, 0],
      lSh: [-0.9, 0.5, -0.2], lEl: [-1.3, 0, 0], rSh: [-0.6, -0.2, 0.15], rEl: [-1.6 + 0.2 * Math.sin(t * 9), 0, 0],
      lHip: [-0.15, 0, -0.1], rHip: [0.12, 0, 0.1], lKn: [0.18 + 0.1 * Math.max(0, slow), 0, 0], rKn: [0.15, 0, 0], y: 0.01 * slow };
    case "hammer": return {  // Juragan: hammer resting on the shoulder, wide stance
      hips: [0, 0.15, 0], spine: [-0.05, 0.1, 0], head: [0, -0.1, 0], neck: [0, 0, 0],
      rSh: [-0.9, 0, -0.1], rEl: [-1.9, 0, 0], rHand: [-0.3, 0, 0], lSh: [-2.2, 0, -0.1], lEl: [-1.4, 0, 0],
      lHip: [-0.25, 0, -0.28], rHip: [0.2, 0, 0.28], lKn: [0.3, 0, 0], rKn: [0.3, 0, 0], y: -0.06 + 0.01 * slow };
    case "cards": return {   // Peramal: fan of cards at the face, other palm open
      hips: [0, -0.3, 0], spine: [0.02, -0.15, 0], head: [0.05, 0.3, 0], neck: [0, 0, 0],
      rSh: [-1.6, 0.3, 0.2], rEl: [-1.5, 0, 0], lSh: [-0.9, 0, -0.45], lEl: [-0.4, 0, 0],
      lHip: [-0.2, 0, -0.12], rHip: [0.15, 0, 0.12], lKn: [0.25, 0, 0], rKn: [0.2, 0, 0], y: 0.015 * slow };
    case "fist": return {    // Pesilat: silat guard, one palm forward, bouncing low
      hips: [0, -0.4, 0], spine: [0.2, -0.2, 0], head: [-0.15, 0.4, 0], neck: [0, 0, 0],
      lSh: [-1.5, 0, -0.1], lEl: [-0.7, 0, 0], rSh: [-0.8, 0, 0.4], rEl: [-2.0, 0, 0],
      lHip: [-0.55, 0, -0.35], lKn: [0.85, 0, 0], rHip: [0.3, 0, 0.35], rKn: [0.8, 0, 0], y: -0.18 + 0.03 * Math.abs(b) };
    case "brawler": return { // Preman: fists up, bouncing
      hips: [0, -0.3, 0], spine: [0.15, -0.1, 0], head: [-0.1, 0.25, 0], neck: [0, 0, 0],
      lSh: [-1.2, 0, -0.3], lEl: [-1.9, 0, 0], rSh: [-0.9, 0, 0.35], rEl: [-2.0, 0, 0],
      lHip: [-0.35, 0, -0.18], lKn: [0.5, 0, 0], rHip: [0.25, 0, 0.18], rKn: [0.45, 0, 0], y: -0.06 + 0.025 * Math.abs(b) };
    default: return {        // Pengangguran: nervous guard, knife forward
      hips: [0, -0.2, 0], spine: [0.12, 0, 0], head: [-0.1, 0.15, 0], neck: [0, 0, 0],
      rSh: [-0.7, 0, 0.2], rEl: [-1.1, 0, 0], lSh: [-0.6, 0, -0.25], lEl: [-1.5, 0, 0],
      lHip: [-0.3, 0, -0.12], lKn: [0.45, 0, 0], rHip: [0.25, 0, 0.12], rKn: [0.4, 0, 0], y: -0.06 + 0.02 * Math.abs(b) };
  }
}
// knocked out: flat on the back, arms flung out, head rolled to one side
const DEAD = { hips: [-1.52, 0, 0.04], spine: [-0.05, 0, 0], neck: [0, 0, 0], head: [-0.15, 0.75, 0.1],
               lSh: [-0.3, 0, -1.25], rSh: [-0.45, 0, 1.1], lEl: [-0.35, 0, 0], rEl: [-0.6, 0, 0],
               lHip: [0.12, 0, -0.18], rHip: [-0.15, 0, 0.12], lKn: [0.35, 0, 0], rKn: [0.1, 0, 0], z: -0.1 };
// sitting styles per job line (the base one is for Pengangguran)
const SITS = {
  base:    { hips: [0, 0, 0], spine: [0.3, 0, 0], neck: [0, 0, 0], head: [-0.1, 0, 0], lHip: [-2.05, 0, -0.12], rHip: [-2.05, 0, 0.12],
             lKn: [2.45, 0, 0], rKn: [2.45, 0, 0], lSh: [-1.15, 0, 0.3], lEl: [-1.0, 0, 0], rSh: [-1.15, 0, -0.3], rEl: [-1.0, 0, 0], y: 0 },
  warrior: { hips: [0, 0, 0], spine: [0.15, 0, 0], neck: [0, 0, 0], head: [-0.05, 0.3, 0], lHip: [-2.05, 0, -0.15], rHip: [-1.6, 0, 0.55],
             lKn: [2.35, 0, 0], rKn: [1.0, 0, 0], lSh: [-1.0, 0, -0.05], lEl: [-0.8, 0, 0], rSh: [0.35, 0, 0.35], rEl: [-0.15, 0, 0], y: 0 },
  mage:    { hips: [0, 0, 0], spine: [0.05, 0, 0], neck: [0, 0, 0], head: [0.2, 0, 0], lHip: [-1.45, 0.75, -0.95], rHip: [-1.45, -0.75, 0.95],
             lKn: [2.4, 0, 0], rKn: [2.4, 0, 0], lSh: [-0.55, 0, -0.35], lEl: [-0.7, 0, 0], rSh: [-0.55, 0, 0.35], rEl: [-0.7, 0, 0], y: 0 },
  pray:    { hips: [0, 0, 0], spine: [0.08, 0, 0], neck: [0, 0, 0], head: [0.3, 0, 0], lHip: [-1.25, 0, -0.08], rHip: [-1.25, 0, 0.08],
             lKn: [2.85, 0, 0], rKn: [2.85, 0, 0], lSh: [-1.05, 0, 0.55], rSh: [-1.05, 0, -0.55], lEl: [-1.25, 0, 0], rEl: [-1.25, 0, 0], y: 0 },
  squat:   { hips: [0, 0, 0], spine: [0.55, 0, 0], neck: [0, 0, 0], head: [-0.35, 0.2, 0], lHip: [-2.0, 0, -0.35], rHip: [-2.0, 0, 0.35],
             lKn: [2.6, 0, 0], rKn: [2.6, 0, 0], lSh: [-0.9, 0, -0.1], lEl: [-0.6, 0, 0], rSh: [-0.9, 0, 0.1], rEl: [-0.6, 0, 0], y: 0 },
  lean:    { hips: [0, 0, 0], spine: [-0.35, 0, 0], neck: [0, 0, 0], head: [0.3, 0.2, 0], lHip: [-1.55, 0, -0.15], rHip: [-1.95, 0, 0.2],
             lKn: [0.15, 0, 0], rKn: [2.1, 0, 0], lSh: [0.75, 0, -0.35], lEl: [-0.1, 0, 0], rSh: [0.75, 0, 0.35], rEl: [-0.1, 0, 0], y: 0 },
  sprawl:  { hips: [0, 0, 0], spine: [-0.15, 0, 0], neck: [0, 0, 0], head: [0.1, -0.2, 0], lHip: [-1.5, 0, -0.45], rHip: [-1.5, 0, 0.45],
             lKn: [0.35, 0, 0], rKn: [0.35, 0, 0], lSh: [-0.5, 0, -0.25], lEl: [-0.9, 0, 0], rSh: [-0.5, 0, 0.25], rEl: [-0.9, 0, 0], y: 0 },
};
export const SIT_STYLE = { swordsman: "warrior", hero: "warrior", knight: "warrior", mage: "mage", wizard: "mage", seer: "mage",
  acolyte: "pray", priest: "pray", monk: "pray", thief: "squat", assassin: "squat", rogue: "squat",
  archer: "lean", hunter: "lean", bard: "lean", merchant: "sprawl", blacksmith: "sprawl", alchemist: "sprawl" };
// how far the hips drop for each style so the body rests on the ground (worked out once from the rig)
const SIT_DROP = { base: 0.6, warrior: 0.6, mage: 0.66, pray: 0.5, squat: 0.42, lean: 0.64, sprawl: 0.66 };
const SIT = { hips: [0, 0, 0], spine: [0.15, 0, 0], head: [0.1, 0, 0], lHip: [-1.5, 0, -0.25], rHip: [-1.5, 0, 0.25],
              lKn: [1.6, 0, 0], rKn: [1.6, 0, 0], lSh: [-0.4, 0, -0.1], rSh: [-0.4, 0, 0.1], lEl: [-0.8, 0, 0], rEl: [-0.8, 0, 0], y: -0.5 };

// ---------- actions (attacks and skills), k = 0..1 ----------
export const ACTIONS = {
  swing: k => ({ rSh: [strike(k, 0.35, -2.5, 0.3), 0, 0.2], rEl: [strike(k, 0.35, -1.4, -0.1), 0, 0], spine: [0.1, strike(k, 0.35, -0.35, 0.4), 0],
                 lSh: [-0.5, 0, -0.2], lEl: [-1.2, 0, 0], lHip: [-0.3, 0, -0.1], lKn: [0.35, 0, 0], rHip: [0.2, 0, 0.1], rKn: [0.3, 0, 0] }),
  punch: k => ({ rSh: [strike(k, 0.3, -0.6, -1.6), 0, 0.15], rEl: [strike(k, 0.3, -2.2, -0.1), 0, 0], spine: [0.15, strike(k, 0.3, -0.4, 0.45), 0],
                 lSh: [-1.2, 0, -0.3], lEl: [-1.9, 0, 0], lHip: [-0.4, 0, -0.15], lKn: [0.5, 0, 0], rHip: [0.3, 0, 0.15], rKn: [0.4, 0, 0], y: -0.05 }),
  // Pendekar 3-hit combo
  slash1: k => ({ ...KUDA, rSh: [strike(k, 0.3, -2.7, 0.1), 0, strike(k, 0.3, 0.7, -0.8)], rEl: [strike(k, 0.3, -1.2, -0.1), 0, 0],
                  spine: [0.1, strike(k, 0.3, 0.6, -0.7), 0], head: [0, strike(k, 0.3, -0.3, 0.4), 0], lSh: [-1.0, 0, -0.4], lEl: [-0.6, 0, 0] }),
  slash2: k => ({ ...KUDA, rSh: [strike(k, 0.3, -0.5, -2.2), 0, strike(k, 0.3, -1.1, 0.9)], rEl: [strike(k, 0.3, -0.2, -0.6), 0, 0],
                  spine: [0.1, strike(k, 0.3, -0.7, 0.6), 0], head: [0, strike(k, 0.3, 0.4, -0.3), 0], lSh: [-0.6, 0, -0.6], lEl: [-1.0, 0, 0] }),
  stab: k => ({ rSh: [strike(k, 0.35, 0.6, -1.6), 0, 0.1], rEl: [strike(k, 0.35, -1.7, 0), 0, 0], lSh: [strike(k, 0.35, -1.2, 0.5), 0, -0.3], lEl: [-0.4, 0, 0],
                spine: [strike(k, 0.35, -0.1, 0.35), strike(k, 0.35, 0.3, -0.2), 0], lHip: [strike(k, 0.35, -0.1, -1.05), 0, -0.1],
                lKn: [strike(k, 0.35, 0.3, 0.9), 0, 0], rHip: [strike(k, 0.35, 0.1, 0.55), 0, 0.1], rKn: [0.25, 0, 0], y: strike(k, 0.35, -0.05, -0.18), z: strike(k, 0.35, -0.15, 0.45) }),
  jumpslash: k => {
    const air = k < 0.62, a = Math.min(1, k / 0.62), l = Math.max(0, (k - 0.62) / 0.38);
    return {
      rSh: [air ? lerp(0, -3.0, ease(a)) : lerp(-3.0, 0.3, Math.min(1, l * 3)), 0, 0.1], rEl: [air ? -0.5 : lerp(-0.5, -0.1, l), 0, 0],
      lSh: [air ? lerp(0, -2.6, ease(a)) : lerp(-2.6, 0.2, Math.min(1, l * 3)), 0, -0.1], lEl: [-0.5, 0, 0],
      spine: [air ? -0.25 * bell(a) : 0.5 * bell(l), 0, 0], head: [air ? -0.2 : 0.2, 0, 0],
      lHip: [air ? -1.1 * bell(a) : lerp(-0.9, -0.3, l), 0, -0.1], lKn: [air ? 1.5 * bell(a) : lerp(1.2, 0.4, l), 0, 0],
      rHip: [air ? -0.6 * bell(a) : lerp(0.6, 0.2, l), 0, 0.1], rKn: [air ? 1.6 * bell(a) : lerp(0.9, 0.3, l), 0, 0], y: air ? 0 : -0.2 * bell(l),
    };
  },
  // Dukun
  thrust: k => ({ lSh: [strike(k, 0.3, -0.5, -1.6), 0, -0.1], lEl: [strike(k, 0.3, -1.6, 0), 0, 0], rSh: [-0.5, 0, 0.25], rEl: [-1.7, 0, 0],
                  spine: [0.05, strike(k, 0.3, -0.35, 0.3), 0], lHip: [-0.3, 0, -0.1], lKn: [0.3, 0, 0], rHip: [0.25, 0, 0.1], rKn: [0.2, 0, 0] }),
  cast: k => {
    const up = ease(Math.min(1, k / 0.18)), end = k > 0.88 ? ease((k - 0.88) / 0.12) : 0, tr = 0.04 * Math.sin(k * 90) * up;
    return { lSh: [lerp(0, -2.85, up) + end * 1.2, 0, lerp(0, -0.4, up)], rSh: [lerp(0, -2.85, up) + end * 1.2, 0, lerp(0, 0.4, up)],
             lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], head: [-0.35 * up + tr, 0, 0], spine: [-0.15 * up, 0, 0],
             lHip: [-0.1, 0, -0.2], rHip: [0.1, 0, 0.2], lKn: [0.15, 0, 0], rKn: [0.15, 0, 0], y: 0.01 + tr * 0.5 };
  },
  // Pemburu
  draw: k => {             // archer, side-on to the target (left shoulder towards it), in three beats:
                            // 1) both hands on the bow, the bow arm reaching straight at the target; 2) the drawing elbow travels back,
                            // forearm level along the arrow (elbow at 90 degrees); 3) full draw, elbow straight behind, folded to 45 degrees.
                            // The head turns to look along the arrow. The elbow bends sideways so the forearm never stands up.
    const T = 1.2;                                                              // how far the body turns side-on
    const raise = ease(Math.min(1, k / 0.12)), a = ease(Math.min(1, Math.max(0, (k - 0.12) / 0.26))), b = ease(Math.min(1, Math.max(0, (k - 0.38) / 0.22)));
    const rel = k > 0.72 ? ease((k - 0.72) / 0.28) : 0;
    const swing = lerp(lerp(-T + 0.12, 0.45, a), 1.95, b) + rel * 0.3;         // upper arm: at the bow, out to the side, straight back
    const bend = lerp(lerp(-0.05, -1.57, a), -2.36, b) + rel * 0.6;             // elbow: straight, 90 degrees, 45 degrees left between the bones
    return { lSh: [lerp(-1.2, -1.57, raise), 0, lerp(-0.6, -T, raise)], lEl: [0, 0, 0],                                    // bow arm straight, in line with the bow
             rSh: [lerp(-1.2, -1.57, raise), 0, swing], rEl: [bend, DRAW_TWIST * Math.min(1, a * 2), 0],
             spine: [0.03, 0.7 * raise, 0], head: [0, -1.05 * raise, 0], hips: [0, 0.5 * raise, 0],
             lHip: [-0.3, 0, -0.18], lKn: [0.3, 0, 0], rHip: [0.25, 0, 0.2], rKn: [0.25, 0, 0], y: -0.05 };
  },
  draw2: k => ACTIONS.draw(k < 0.5 ? 0.3 + k * 1.4 : 0.3 + (k - 0.5) * 1.4),
  // Maling
  doublestab: k => {        // two straight stabs, right then left: the wrist turns the blade to point along the forearm, the arm drives it forward
    const a = k < 0.5 ? k * 2 : 1, c = k >= 0.5 ? (k - 0.5) * 2 : 0;
    const R = k < 0.5, lunge = R ? bell(a) : bell(c);
    return { rSh: [R ? strike(a, 0.3, -0.75, -1.55, -0.9) : -0.85, R ? strike(a, 0.3, 0.1, -0.05, 0.05) : 0.05, R ? strike(a, 0.3, 0.15, -0.2, 0.12) : 0.12],
             rEl: [R ? strike(a, 0.3, -2.1, -0.05, -1.5) : -1.6, 0, 0], rHand: [R ? strike(a, 0.3, 1.45, 1.72, 1.0) : 1.0, 0, 0],
             lSh: [!R ? strike(c, 0.3, -0.75, -1.55, -0.9) : -0.85, !R ? strike(c, 0.3, -0.1, 0.05, -0.05) : -0.05, !R ? strike(c, 0.3, -0.15, 0.2, -0.12) : -0.12],
             lEl: [!R ? strike(c, 0.3, -2.1, -0.05, -1.5) : -1.6, 0, 0], lHand: [!R ? strike(c, 0.3, 1.45, 1.72, 1.0) : 1.0, 0, 0],
             spine: [0.25 + 0.1 * lunge, R ? -0.3 * lunge : 0.3 * lunge, 0], head: [-0.2, R ? 0.2 * lunge : -0.2 * lunge, 0],
             lHip: [-0.75, 0, -0.25], lKn: [1.0, 0, 0], rHip: [-0.05, 0, 0.25], rKn: [0.85, 0, 0], y: -0.18, z: 0.3 * lunge };
  },
  dash: k => ({ spine: [0.5 * bell(k), 0, 0], rSh: [-1.5 * bell(k * 1.2), 0, 0.3], rEl: [-0.3, 0, 0], lSh: [0.8 * bell(k), 0, -0.2], lEl: [-0.6, 0, 0],
                lHip: [-0.9 * bell(k), 0, 0], lKn: [1.0 * bell(k), 0, 0], rHip: [0.8 * bell(k), 0, 0], rKn: [0.6, 0, 0], y: -0.12 * bell(k) }),
  // Tabib
  overhead: k => ({ rSh: [strike(k, 0.4, -3.0, -0.4), 0, 0.15], lSh: [strike(k, 0.4, -2.7, -0.6), 0, -0.15], rEl: [-0.3, 0, 0], lEl: [-0.4, 0, 0],
                    spine: [strike(k, 0.4, -0.25, 0.35), 0, 0], lHip: [-0.3, 0, -0.1], lKn: [0.35, 0, 0], rHip: [0.2, 0, 0.1], rKn: [0.3, 0, 0] }),
  pray: k => { const t = bell(Math.min(1, k * 1.2));
    return { lSh: [-1.05 * t, 0, 0.55 * t], rSh: [-1.05 * t, 0, -0.55 * t], lEl: [-1.25 * t, 0, 0], rEl: [-1.25 * t, 0, 0],
             head: [0.3 * t, 0, 0], spine: [0.1 * t, 0, 0] }; },
  bless: k => { const t = bell(Math.min(1, k * 1.2));
    return { lSh: [-2.2 * t, 0, -0.5 * t], rSh: [-2.2 * t, 0, 0.5 * t], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], head: [-0.25 * t, 0, 0], spine: [-0.1 * t, 0, 0] }; },
  // Saudagar
  heavy: k => ({ rSh: [strike(k, 0.5, -3.1, -0.6), 0, 0.15], lSh: [strike(k, 0.5, -2.9, -0.7), 0, -0.15], rEl: [strike(k, 0.5, -1.2, -0.1), 0, 0],
                 lEl: [strike(k, 0.5, -1.2, -0.2), 0, 0], spine: [strike(k, 0.5, -0.3, 0.55), 0, 0], head: [strike(k, 0.5, -0.2, 0.2), 0, 0],
                 lHip: [strike(k, 0.5, 0, -0.6), 0, -0.2], lKn: [0.5, 0, 0], rHip: [0.3, 0, 0.2], rKn: [0.35, 0, 0], y: strike(k, 0.5, 0.02, -0.15) }),
  // great sword: a huge overhead diagonal cleave, then a full horizontal sweep
  greatslash: k => ({ ...KUDA, rSh: [strike(k, 0.42, -2.9, -0.45), 0, strike(k, 0.42, 0.25, -0.55)], rEl: [strike(k, 0.42, -0.9, -0.2), 0, 0],
                      rHand: [strike(k, 0.42, -0.3, 0.15), 0, 0], spine: [strike(k, 0.42, -0.25, 0.45), strike(k, 0.42, 0.45, -0.45), 0],
                      head: [strike(k, 0.42, -0.2, 0.25), strike(k, 0.42, -0.3, 0.3), 0], lHip: [strike(k, 0.42, -0.3, -0.85), 0, -0.35], lKn: [strike(k, 0.42, 0.6, 0.95), 0, 0],
                      y: strike(k, 0.42, -0.08, -0.24), z: strike(k, 0.42, -0.1, 0.35) }),
  greatsweep: k => ({ ...KUDA, rSh: [-1.25, 0, strike(k, 0.38, 1.1, -1.25)], rEl: [-0.25, 0, 0], rHand: [1.15, 0, 0],
                      spine: [0.12, strike(k, 0.38, 0.9, -0.95), 0], head: [0, strike(k, 0.38, -0.5, 0.5), 0],
                      hips: [0, strike(k, 0.38, 0.35, -0.5), 0], y: -0.2, z: strike(k, 0.38, 0, 0.2) }),
  spin: k => ({ rSh: [-0.4, 0, 1.4 * bell(k)], lSh: [-0.4, 0, -1.4 * bell(k)], rEl: [-0.2, 0, 0], lEl: [-0.2, 0, 0], spine: [0.1, 0, 0],
                lHip: [-0.2, 0, -0.2], rHip: [0.2, 0, 0.2], lKn: [0.4, 0, 0], rKn: [0.4, 0, 0], y: -0.08 }),
  // ---------- second jobs ----------
  clawflurry: k => {         // Jagal: claws slash left, right, left, right very fast
    const ph = (k * 4) % 1, side = Math.floor(k * 4) % 2 ? 1 : -1;
    const a = strike(ph, 0.3, -1.2, 0.3);
    return { lSh: [side < 0 ? a : -0.6, 0, side < 0 ? strike(ph, 0.3, -0.9, 0.4) : -0.7], rSh: [side > 0 ? a : -0.6, 0, side > 0 ? strike(ph, 0.3, 0.9, -0.4) : 0.7],
             lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], spine: [0.45, side * 0.35 * bell(ph), 0], head: [-0.35, 0, 0],
             lHip: [-0.8, 0, -0.3], lKn: [1.2, 0, 0], rHip: [-0.2, 0, 0.3], rKn: [1.0, 0, 0], y: -0.24, z: 0.2 * bell(k) };
  },
  clawswipe: k => ({ lSh: [strike(k, 0.3, -1.6, 0.2), 0, strike(k, 0.3, -1.0, 0.3)], rSh: [strike(k, 0.3, -1.6, 0.2), 0, strike(k, 0.3, 1.0, -0.3)],
                     lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0], spine: [strike(k, 0.3, 0.1, 0.6), 0, 0], head: [-0.3, 0, 0],
                     lHip: [-0.75, 0, -0.3], lKn: [1.1, 0, 0], rHip: [-0.2, 0, 0.3], rKn: [1.0, 0, 0], y: -0.22, z: strike(k, 0.3, -0.1, 0.35) }),
  spearthrust: k => ({ rSh: [strike(k, 0.35, -0.2, -1.2), 0, strike(k, 0.35, 0.3, 0.05)], rEl: [strike(k, 0.35, -1.3, -0.3), 0, 0],
                       rHand: [strike(k, 0.35, 1.3, 1.45), 0, 0],
                       lSh: [strike(k, 0.35, -1.0, -1.5), 0, -0.15], lEl: [strike(k, 0.35, -1.0, -0.2), 0, 0],
                       spine: [strike(k, 0.35, -0.1, 0.25), strike(k, 0.35, -0.4, 0.1), 0], head: [0, 0.5, 0], hips: [0, -0.5, 0],
                       lHip: [strike(k, 0.35, -0.3, -1.0), 0, -0.3], lKn: [strike(k, 0.35, 0.5, 0.9), 0, 0], rHip: [0.45, 0, 0.3], rKn: [0.3, 0, 0],
                       y: strike(k, 0.35, -0.08, -0.2), z: strike(k, 0.35, -0.2, 0.5) }),
  shieldbash: k => ({ lSh: [strike(k, 0.35, -0.9, -1.5), 0, strike(k, 0.35, -0.5, 0.1)], lEl: [strike(k, 0.35, -1.6, -0.4), 0, 0],
                      rSh: [-0.3, 0, 0.4], rEl: [-1.2, 0, 0], spine: [strike(k, 0.35, -0.1, 0.4), strike(k, 0.35, 0.5, -0.3), 0],
                      lHip: [strike(k, 0.35, -0.2, -0.9), 0, -0.2], lKn: [0.7, 0, 0], rHip: [0.4, 0, 0.2], rKn: [0.3, 0, 0], y: -0.12, z: strike(k, 0.35, -0.2, 0.55) }),
  knightslash: k => ({ ...KUDA, rSh: [strike(k, 0.32, -2.8, 0.1), 0, strike(k, 0.32, 0.5, -0.6)], rEl: [strike(k, 0.32, -1.1, -0.1), 0, 0],
                       lSh: [-1.2, 0.2, -0.1], lEl: [-1.3, 0, 0], spine: [0.15, strike(k, 0.32, 0.4, -0.5), 0], head: [0, 0.2, 0] }),
  strum: k => ({ lSh: [-0.9, 0.5, -0.2], lEl: [-1.3, 0, 0], rSh: [-0.6, -0.2, 0.15], rEl: [-1.6 + 0.45 * Math.sin(k * 30), 0, 0],
                 spine: [-0.1 * bell(k), 0.15 * Math.sin(k * 12), 0], head: [-0.25 * bell(k), 0, 0.1 * Math.sin(k * 10)],
                 lHip: [-0.2, 0, -0.1], rHip: [0.15, 0, 0.1], lKn: [0.3 * bell(k), 0, 0], rKn: [0.2, 0, 0], y: 0.05 * bell(k) }),
  hammer: k => ({ rSh: [strike(k, 0.55, -3.2, -0.4), 0, 0.1], lSh: [strike(k, 0.55, -3.0, -0.5), 0, -0.1], rEl: [strike(k, 0.55, -0.8, 0), 0, 0],
                  lEl: [strike(k, 0.55, -0.8, -0.1), 0, 0], spine: [strike(k, 0.55, -0.45, 0.75), 0, 0], head: [strike(k, 0.55, -0.3, 0.3), 0, 0],
                  lHip: [strike(k, 0.55, 0, -0.7), 0, -0.25], lKn: [strike(k, 0.55, 0.2, 0.8), 0, 0], rHip: [0.4, 0, 0.25], rKn: [0.5, 0, 0], y: strike(k, 0.55, 0.05, -0.25) }),
  throw: k => ({ rSh: [strike(k, 0.4, -2.8, -1.0), 0, 0.2], rEl: [strike(k, 0.4, -1.6, -0.1), 0, 0], lSh: [strike(k, 0.4, -0.9, 0.2), 0, -0.3], lEl: [-0.6, 0, 0],
                 spine: [strike(k, 0.4, -0.25, 0.35), strike(k, 0.4, 0.5, -0.4), 0], lHip: [strike(k, 0.4, 0, -0.7), 0, -0.15], lKn: [0.4, 0, 0],
                 rHip: [0.3, 0, 0.15], rKn: [0.3, 0, 0], y: -0.05 }),
  cardthrow: k => ({ rSh: [strike(k, 0.3, -1.9, -1.4), strike(k, 0.3, 0.9, -0.3), strike(k, 0.3, 0.9, 0.1)], rEl: [strike(k, 0.3, -1.9, -0.1), 0, 0],
                     lSh: [-0.9, 0, -0.45], lEl: [-0.4, 0, 0], spine: [0.05, strike(k, 0.3, 0.6, -0.4), 0], head: [0, 0.2, 0],
                     lHip: [-0.25, 0, -0.12], rHip: [0.2, 0, 0.12], lKn: [0.3, 0, 0], rKn: [0.25, 0, 0], y: -0.03 }),
  punch3: k => {             // Pesilat: jab, hook, then a front kick
    const n = Math.min(2, Math.floor(k * 3)), ph = (k * 3) % 1;
    if (n === 0) return ACTIONS.punch(ph);
    if (n === 1) return { lSh: [strike(ph, 0.3, -0.8, -1.5), 0, strike(ph, 0.3, -1.2, 0.4)], lEl: [strike(ph, 0.3, -2.0, -0.6), 0, 0],
                          rSh: [-0.9, 0, 0.4], rEl: [-2.0, 0, 0], spine: [0.15, strike(ph, 0.3, 0.5, -0.6), 0],
                          lHip: [-0.4, 0, -0.2], lKn: [0.6, 0, 0], rHip: [0.3, 0, 0.2], rKn: [0.5, 0, 0], y: -0.1 };
    return { rHip: [strike(ph, 0.3, -0.6, -1.9), 0, 0.1], rKn: [strike(ph, 0.3, 1.6, 0.1), 0, 0], lHip: [0.1, 0, -0.15], lKn: [0.3, 0, 0],
             spine: [strike(ph, 0.3, 0.1, -0.35), 0, 0], lSh: [-1.2, 0, -0.5], rSh: [-0.5, 0, 0.6], lEl: [-1.2, 0, 0], rEl: [-1.4, 0, 0], y: -0.05 };
  },
  hook: k => ACTIONS.punch3(0.334 + k * 0.33),
  kick: k => ACTIONS.punch3(0.667 + k * 0.33),
  // being hit
  hit: k => ({ spine: [-0.35 * bell(k), 0, 0], head: [-0.3 * bell(k), 0, 0], lSh: [0.3 * bell(k), 0, -0.4], rSh: [0.3 * bell(k), 0, 0.4], z: -0.12 * bell(k) }),
};
// new animations from the Animation Studio: they hold their starting pose, and their keyframes (ANIM_TWEAKS) do the moving
function startPose(st) {
  if (!st || st === "idle") return jobIdle(0, "novice");
  if (st.startsWith("stance:")) { const p = { ...combatIdle(st.slice(7), 0) }; addTweak(p, tweakAt(st, 0)); return p; }
  const n = st.slice(7); if (!ACTIONS[n] || CUSTOM_ANIMS[n]) return jobIdle(0, "novice");
  const p = { ...ACTIONS[n](0) }; addTweak(p, tweakAt(st, 0)); return p;
}
// the pose of an animation at k without any studio keys (actions sit on top of the fighting stance), for the studio's "first frame" paste
export function poseAt(clip, k, style) {
  if (clip.startsWith("stance:")) return { ...combatIdle(clip.slice(7), 0) };
  if (clip.startsWith("idle:")) return { ...jobIdle(0, clip.slice(5)) };
  const n = clip.slice(7); return { ...combatIdle(style, 0), ...(ACTIONS[n] ? ACTIONS[n](k) : {}) };
}
export function registerCustom(name, C) { if (C) { const P = () => startPose(C.start); ACTIONS[name] = () => P(); } else delete ACTIONS[name]; }
for (const [n, C] of Object.entries(CUSTOM_ANIMS)) registerCustom(n, C);
// arms while running with a two-handed weapon (legs come from the walk cycle)
const CARRY = {
  great: { rSh: [-0.6, 0, -0.1], rEl: [-0.7, 0, 0], rHand: [0.5, 0, 0] },
  spear: { rSh: [-0.35, 0, 0.15], rEl: [-1.15, 0, 0], rHand: [1.25, 0, 0] },
  hammer: { rSh: [-0.9, 0, -0.1], rEl: [-1.9, 0, 0], rHand: [-0.3, 0, 0] },
};
const KUDA = { hips: [0, -0.3, 0], lHip: [-0.45, 0, -0.35], lKn: [0.75, 0, 0], rHip: [0.3, 0, 0.35], rKn: [0.7, 0, 0], y: -0.14 };

// ---------------------------------------------------------------------
// drive a rig each frame. s = { moving, speed(0..1.5), combat, style, sit, dead, action:{name,k}, flinch(0..1), dodge(-1..1) }
// ---------------------------------------------------------------------
function handShapes(J, s) {
  const holds = h => h.children.some(c => c.userData.isWeapon);
  const r = holds(J.rHand), l = holds(J.lHand) || (!!J.twoGrip && r);
  const bare = !J.weapon && !r && !l && (s.combat || !!s.action);        // fighting with bare hands: make fists
  for (const [h, hold] of [[J.rHand, r], [J.lHand, l]]) {
    const o = h.userData.open; if (!o) continue;
    const f = hold || bare || !!s.dead && false;
    o.visible = !f; h.userData.fist.visible = f;
  }
}
const RIDE = { lHip: [-0.75, 0, 0.62], rHip: [-0.75, 0, -0.62], lKn: [1.05, 0, 0], rKn: [1.05, 0, 0], spine: [0.08, 0, 0] };

// Animation Studio adjustments: offsets eased between keyframes, starting and ending at nothing unless a key sits at 0 or 1
const ease01 = k => 0.5 - Math.cos(Math.PI * k) / 2;
export function tweakAt(key, k) {
  const L = ANIM_TWEAKS[key]; if (!L || !L.length) return null;
  if (key.startsWith("stance:")) return L[0].j;
  const K = [...L].sort((a, b) => a.k - b.k);
  if (key.startsWith("idle:")) {        // idles loop: after the last key the pose eases back round to the first
    const f = K[0], l = K[K.length - 1];
    K.unshift({ k: l.k - 1, j: l.j }); K.push({ k: f.k + 1, j: f.j });
  }
  if (K[0].k > 0) K.unshift({ k: 0, j: {} });
  if (K[K.length - 1].k < 1) K.push({ k: 1, j: {} });
  let i = 0; while (i < K.length - 2 && k > K[i + 1].k) i++;
  while (i > 0 && k < K[i].k) i--;
  const a = K[i], b = K[i + 1], t = b.k > a.k ? ease01(Math.min(1, Math.max(0, (k - a.k) / (b.k - a.k)))) : 0, out = {};
  for (const n of new Set([...Object.keys(a.j), ...Object.keys(b.j)])) {
    const va = a.j[n], vb = b.j[n];
    if (!Array.isArray(va) && !Array.isArray(vb)) out[n] = (va || 0) + ((vb || 0) - (va || 0)) * t;
    else out[n] = [0, 1, 2].map(c => (va?.[c] || 0) + ((vb?.[c] || 0) - (va?.[c] || 0)) * t);
  }
  return out;
}
// a job's own version of an animation ("<key>@<job>") is used instead of the one for every job
let TWJOB = null;
let LEGTW = false;   // studio keys bend the legs this frame: keep the feet on the ground
const LEGJ = ["lHip", "rHip", "lKn", "rKn", "lFoot", "rFoot", "hips"];
const tw = (key, k) => { const r = TWJOB && ANIM_TWEAKS[key + "@" + TWJOB] ? tweakAt(key + "@" + TWJOB, k) : tweakAt(key, k); if (r && LEGJ.some(n => r[n])) LEGTW = true; return r; };
const _fl = new THREE.Vector3(), _fr = new THREE.Vector3();
function feetY(J) { J.hips.updateMatrixWorld(true); J.lFoot.getWorldPosition(_fl); J.rFoot.getWorldPosition(_fr); J.hips.parent.worldToLocal(_fl); J.hips.parent.worldToLocal(_fr); return Math.min(_fl.y, _fr.y); }
function addTweak(target, tw) {
  if (!tw) return;
  for (const n of Object.keys(tw)) {
    if (!Array.isArray(tw[n])) target[n] = (target[n] || 0) + tw[n];
    else target[n] = (target[n] || [0, 0, 0]).map((v, c) => v + tw[n][c]);
  }
}
export function animateRig(obj, dt, s) {
  const r = animateRigCore(obj, dt, s);
  obj.userData.animS = s;                 // what the character is doing, for the VRM's own clips (vrm_avatar.js)
  obj.userData.afterAnim?.(dt);          // a VRM character following this rig (vrm_avatar.js)
  return r;
}
function animateRigCore(obj, dt, s) {
  if (obj.userData.rig) handShapes(obj.userData.rig, s || {});
  const J = obj.userData.rig, A = obj.userData.anim;
  if (!J) return;
  A.t += dt; TWJOB = s.job || s.sitStyle || s.idleStyle || null; LEGTW = false;
  if (obj.userData.cart && s.moving) obj.userData.cart.traverse(o => { if (o.userData.spin) o.rotation.x += dt * 6 * (s.speed || 1); });   // cart wheels roll while walking
  if (A.foot0 === undefined && J.lFoot) { obj.updateMatrixWorld(true); A.foot0 = feetY(J); }
  A.walkT = (A.walkT || 0) + dt * (s.moving ? 9 * (s.speed || 1) : 0);
  // pick the base layer
  let target;
  if (!s.sit) A.sitT = 0;
  if (s.dead) target = { ...DEAD, y: -(A.hipsY - 0.17) };
  else if (s.sit) {
    const st = SIT_STYLE[s.sitStyle] || "base";
    A.sitOff ??= {};
    target = { ...SITS[st], y: -SIT_DROP[st] * (A.hipsY / 0.95) + (A.sitOff[st] || 0) };
    // settle onto the ground: measure the lowest point now and then and nudge the hips so it touches y = 0
    A.sitT = (A.sitT || 0) + dt;
    if (A.sitT > 0.8 && A.sitT % 0.5 < dt && !A.sitDone?.[st]) {
      obj.updateMatrixWorld(true);
      _box.setFromObject(J.lHip); _box2.setFromObject(J.rHip); _box.union(_box2); const low = (_box.min.y - obj.position.y) / (obj.scale.y || 1);
      A.sitOff[st] = (A.sitOff[st] || 0) - low * 0.8;
      if (Math.abs(low) < 0.015) (A.sitDone ??= {})[st] = true;
    }
  }
  else if (s.moving) target = walk(A.walkT, Math.min(1.2, s.speed || 1));
  else if (s.combat) { target = { ...combatIdle(s.style, A.t) }; addTweak(target, tw("stance:" + s.style, 0)); }
  else {
    const k = s.idleStyle || s.sitStyle, kind = SIT_STYLE[k] || (IDLE_KINDS.has(k) ? k : null);
    target = jobIdle(A.t, kind); if (s.pose) target = { ...target, ...s.pose };
    target = { ...target }; addTweak(target, tw("idle:" + (P_IDLE.has(kind) ? kind : "novice"), (A.t % IDLE_LOOP) / IDLE_LOOP));
  }
  target = { ...target };
  // two-handed weapon while running into a fight: keep it raised in both hands
  const inHand = !J.back || ((s.combat || !!s.action) && !s.dead);
  if (J.weapon && inHand && s.moving && !s.sit && !s.action && !s.dead) Object.assign(target, CARRY[s.style] || CARRY.great);
  // actions override the joints they use
  if (s.action && !s.dead && ACTIONS[s.action.name]) { Object.assign(target, ACTIONS[s.action.name](s.action.k)); addTweak(target, tw("action:" + s.action.name, s.action.k)); }
  if (s.flinch > 0) {
    const h = ACTIONS.hit(1 - s.flinch);
    for (const k of Object.keys(h)) {
      if (Array.isArray(h[k])) target[k] = (target[k] || [0, 0, 0]).map((v, i) => v + h[k][i]);
      else target[k] = (target[k] || 0) + h[k];
    }
  }
  // Tunggang Arwah (Spirit Ride): floating upright in the air, legs together with one knee a little bent, toes down,
  // arms hanging a little away from the body; a slow bob, and leaning into the direction of travel when moving
  if (obj.userData.spirit && !s.dead && !s.sit) {
    const bob = Math.sin(A.t * 1.6) * 0.07, lean = s.moving ? 0.28 : 0;
    Object.assign(target, {
      hips: [lean, 0, 0], spine: [lean * 0.2 + 0.02, 0, 0], neck: [-lean * 0.3, 0, 0], head: [-lean * 0.4 + 0.04, Math.sin(A.t * 0.37) * 0.12, 0],
      lHip: [0.06 + (s.moving ? 0.15 : 0), 0, -0.03], rHip: [-0.1 + (s.moving ? 0.22 : 0), 0, 0.03], lKn: [0.12, 0, 0], rKn: [0.42 + (s.moving ? 0.2 : 0), 0, 0],
    });
    if (!s.action && !(J.weapon && s.combat)) Object.assign(target, { lSh: [0.05 + Math.sin(A.t * 1.6) * 0.03, 0, -0.2], rSh: [0.05 + Math.sin(A.t * 1.6 + 0.5) * 0.03, 0, 0.2], lEl: [-0.18, 0, 0], rEl: [-0.18, 0, 0] });
    target.y = 0.55 + bob;
    const glow = obj.userData.spiritGlow;
    if (glow) { glow.material.opacity = 0.26 + 0.1 * Math.sin(A.t * 3.2); glow.scale.setScalar(1 + 0.08 * Math.sin(A.t * 1.6)); }
  }
  // riding: astride the saddle, thighs hugging the sides, feet in the stirrups; the mount trots under you
  const MT = obj.userData.mount;
  if (MT) {
    MT.obj.visible = !s.dead;
    if (!s.dead) {
      const gait = s.moving ? A.walkT * 0.9 : 0, bob = s.moving ? Math.abs(Math.sin(gait)) * 0.06 : Math.sin(A.t * 1.6) * 0.01;
      Object.assign(target, RIDE);
      target.y = MT.seat - A.hipsY + bob;
      MT.obj.position.y = bob * 0.4;
      const P = MT.obj.userData.parts || {}, sw = s.moving ? Math.sin(gait) * 0.55 : 0;
      if (P.legL) { P.legL.rotation.x = sw; P.legR.rotation.x = -sw; P.armL.rotation.x = -sw; P.armR.rotation.x = sw; }
      if (P.headG) { P.headG.userData.r0 ??= P.headG.rotation.x; P.headG.rotation.x = P.headG.userData.r0 + (s.moving ? Math.sin(gait * 2 + 1) * 0.06 : Math.sin(A.t * 0.7) * 0.04); }
      animateMount(MT.obj, A.t, s.moving);
    }
  }
  // blend toward the target pose (fast for attacks, soft otherwise)
  const rate = s.dead ? 6 : s.action ? 26 : s.flinch > 0 ? 30 : s.moving ? 14 : 7;
  const f = 1 - Math.exp(-rate * dt);
  for (const k of JOINTS) {
    const j = J[k]; if (!j) continue;
    const r = A.rest[k];
    const t = target[k] || [0, 0, 0];
    j.rotation.x += (r.x + t[0] - j.rotation.x) * f;
    j.rotation.y += (r.y + t[1] - j.rotation.y) * f;
    j.rotation.z += (r.z + t[2] - j.rotation.z) * f;
  }
  const ty = A.hipsY + (target.y || 0), tz = (target.z || 0), tx = (s.dodge || 0) * 0.7 + (target.x || 0);
  for (const [h, c] of [[J.rHand, "rFist"], [J.lHand, "lFist"]]) if (target[c] !== undefined && h?.userData.open) { const f = target[c] > 0.5; h.userData.open.visible = !f; h.userData.fist.visible = f; }
  J.hips.position.y += (ty - J.hips.position.y) * f;
  J.hips.position.z += (tz - J.hips.position.z) * f;
  J.hips.position.x += (tx - J.hips.position.x) * (1 - Math.exp(-30 * dt));
  // planted feet: when studio keys bend the legs, move the body up or down so the lowest foot stands on the ground
  if (LEGTW && J.lFoot && A.foot0 !== undefined && !s.dead && !s.sit && !obj.userData.mount && !obj.userData.spirit) {
    J.hips.position.y += A.foot0 + (target.y || 0) - feetY(J);
  }
  if (J.weapon) {
    const holder = s.dead ? obj : inHand && !s.sit ? J.rHand : J.back || J.rHand;
    if (J.weapon.parent !== holder) {
      holder.add(J.weapon);
      if (holder === J.rHand) { J.weapon.position.set(0, -0.03, 0.02); J.weapon.rotation.set(0, 0, 0); }
      else if (holder === obj) { J.weapon.position.set(0.85, 0.05, -0.5); J.weapon.rotation.set(0, 0.35, Math.PI / 2); }   // dropped beside the body
      else { J.weapon.position.set(0, 0, 0); J.weapon.rotation.set(0, 0, 0); }
    }
    if (holder === J.rHand) { const w = target.weapon || [0, 0, 0]; J.weapon.rotation.set(w[0], w[1], w[2]); }
    if (holder === J.rHand && !s.dead && !s.sit && !(s.action && (NO_GRIP.has(s.action.name) || CUSTOM_ANIMS[s.action.name]?.grip === false))) gripIK(J);
  }
  // one-handed weapons: in the hand while fighting, put away otherwise
  if (J.stows) {
    const armed = (s.combat || !!s.action) && !s.dead && !s.sit;
    for (const st of J.stows) {
      const h = armed ? st.hand : st.anchor;
      if (st.w.parent !== h) {
        h.add(st.w); if (armed) st.w.position.set(0, -0.03, 0.02); else st.w.position.set(0, 0, 0); st.w.quaternion.identity();
        if (st.w.userData.fold) st.w.userData.fold.rotation.x = armed ? 0 : Math.PI;      // a folding knife opens in the hand, closes in the pocket
      }
    }
  }
  // a bow always stands upright, its belly toward where the body faces and the string toward the archer, whatever the arm does
  if (J.bow && J.bow.parent === J.lHand) {
    if (s.dead) J.bow.quaternion.identity();
    else {
      obj.updateMatrixWorld(true);
      J.lHand.getWorldQuaternion(_bq1); obj.getWorldQuaternion(_bq2);
      _bq2.multiply(_bq3.setFromEuler(_be.set(0, 0, s.sit ? 1.3 : 0)));      // sitting: laid across the lap
      J.bow.quaternion.copy(_bq1.invert().multiply(_bq2));
    }
  }
}
const _bq1 = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bq3 = new THREE.Quaternion(), _be = new THREE.Euler();
