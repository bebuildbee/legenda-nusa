// Low-poly, rounded models built from primitives (no blocky characters)
import * as THREE from "./lib/three.min.js";
import { artWeapon } from "./art_weapons.js";

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return matCache.get(key);
}
function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 12);
const sphere = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);

// ---------- humanoid (players, NPCs, preman) ----------
// returns a group with .parts for a simple walk / attack animation
export function humanoid(o = {}) {
  const c = {
    skin: "#c98f62", shirt: "#3f7cc8", pants: "#3b3b46", hair: "#1f1a17", shoes: "#2b2320",
    scale: 1, hat: null, hatColor: "#b23a2e", weapon: null, hand: "right", belly: 0, sash: null, mask: false, ...o,
  };
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const skin = mat(c.skin), shirt = mat(c.shirt), pants = mat(c.pants), hair = mat(c.hair), shoes = mat(c.shoes);

  // torso and hips (rounded)
  const torso = mesh(capsule(0.3 + c.belly, 0.45), shirt, 0, 1.18, 0);
  body.add(torso);
  const hips = mesh(sphere(0.29, 14, 10), pants, 0, 0.86, 0);
  hips.scale.set(1.05, 0.7, 0.85);
  body.add(hips);
  // head
  const headG = new THREE.Group();
  headG.position.set(0, 1.78, 0);
  const head = mesh(sphere(0.26), skin);
  head.scale.set(1, 1.08, 1);
  headG.add(head);
  const hairM = mesh(sphere(0.275, 16, 8, ), hair, 0, 0.06, -0.02);
  hairM.scale.set(1, 0.8, 1.02);
  headG.add(hairM);
  // eyes
  const eyeM = mat("#141414");
  headG.add(mesh(sphere(0.035, 8, 6), eyeM, -0.09, 0.02, 0.24), mesh(sphere(0.035, 8, 6), eyeM, 0.09, 0.02, 0.24));
  if (c.hat === "bandana") {
    const band = mesh(new THREE.TorusGeometry(0.255, 0.05, 8, 20), mat(c.hatColor), 0, 0.1, 0);
    band.rotation.x = Math.PI / 2;
    headG.add(band);
    const knot = mesh(sphere(0.07, 8, 6), mat(c.hatColor), 0, 0.08, -0.28);
    headG.add(knot);
  } else if (c.hat === "peci") {
    const peci = mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.17, 18), mat("#1b1b1b"), 0, 0.22, 0);
    headG.add(peci);
  } else if (c.hat === "caping") {
    const cap = mesh(new THREE.ConeGeometry(0.55, 0.28, 18), mat("#d9b26a"), 0, 0.3, 0);
    headG.add(cap);
  } else if (c.hat === "blangkon") {
    const b = mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.16, 18), mat(c.hatColor), 0, 0.16, 0);
    headG.add(b);
    const knot = mesh(sphere(0.1, 10, 8), mat(c.hatColor), 0, 0.05, -0.27);
    knot.scale.set(1, 0.8, 0.7);
    headG.add(knot);
  } else if (c.hat === "kerudung") {
    const k = mesh(sphere(0.3, 16, 12), mat(c.hatColor), 0, 0.02, -0.03);
    k.scale.set(1.05, 1.1, 1.05);
    headG.add(k);
    head.position.z = 0.03;
  }
  if (c.mask) {
    const m = mesh(new THREE.TorusGeometry(0.262, 0.045, 6, 20), mat("#111111"), 0, 0.02, 0);
    m.rotation.x = Math.PI / 2;
    headG.add(m);
  }
  body.add(headG);
  if (c.sash) {
    const s = mesh(new THREE.TorusGeometry(0.31 + c.belly, 0.05, 6, 20), mat(c.sash), 0, 0.98, 0);
    s.rotation.x = Math.PI / 2;
    body.add(s);
  }

  // arms and legs pivot at the shoulder / hip so they can swing
  function limb(material, r, len, x, y, handMat) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const l = mesh(capsule(r, len), material, 0, -len / 2 - r * 0.6, 0);
    pivot.add(l);
    if (handMat) pivot.add(mesh(sphere(r * 1.05, 10, 8), handMat, 0, -len - r * 1.3, 0));
    body.add(pivot);
    return pivot;
  }
  const armL = limb(shirt, 0.09, 0.42, -0.4, 1.42, skin);
  const armR = limb(shirt, 0.09, 0.42, 0.4, 1.42, skin);
  const legL = limb(pants, 0.11, 0.48, -0.14, 0.82, shoes);
  const legR = limb(pants, 0.11, 0.48, 0.14, 0.82, shoes);

  if (c.weapon) {
    const put = arm => { const w = weaponMesh(c.weapon); w.position.set(0, -0.62, 0.08); arm.add(w); return w; };
    if (c.hand === "left") put(armL);
    else { put(armR); if (c.hand === "both") put(armL); }
  }
  g.scale.setScalar(c.scale);
  g.userData.parts = { body, armL, armR, legL, legR, headG };
  g.userData.kind = "humanoid";
  return g;
}

export function weaponMesh(kind) {
  if (kind && kind.startsWith("art:")) return artWeapon(kind.slice(4));
  const w = new THREE.Group();
  if (kind === "pisau_lipat") {                    // folding knife: wooden scales with brass pins; the blade swings shut when it is put away
    const wood = mat("#7a4526", { roughness: .7 }), steel = mat("#c9ced4", { metalness: .7, roughness: .3 }), brass = mat("#c9a24a", { metalness: .6, roughness: .35 });
    w.add(mesh(new THREE.BoxGeometry(0.045, 0.06, 0.17), wood, 0, 0, 0.0));
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.065, 0.035), steel, 0, 0, 0.095));            // bolster
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.062, 0.025), steel, 0, 0, -0.092));           // end cap
    for (const z of [-0.05, 0.095]) w.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.056, 8), brass, 0, 0, z, 0, 0, Math.PI / 2));
    const pivot = new THREE.Group(); pivot.position.set(0, 0.012, 0.095); w.add(pivot);
    const sh = new THREE.Shape();                    // drop-point blade outline in the y-z plane (z = along the blade)
    sh.moveTo(0, -0.022); sh.lineTo(0.17, -0.024); sh.quadraticCurveTo(0.235, -0.02, 0.255, 0.012); sh.lineTo(0.16, 0.022); sh.lineTo(0, 0.02); sh.lineTo(0, -0.022);
    const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); bg.translate(0, 0, -0.006); bg.rotateY(-Math.PI / 2);
    const blade = new THREE.Mesh(bg, steel); blade.castShadow = true; blade.position.y = -0.012; pivot.add(blade);
    w.userData.fold = pivot;                          // rotation.x = 0 open, = PI folded into the handle
  } else if (kind === "pisau_dapur") {
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), mat("#5a3a24"), 0, 0, 0));
    w.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.3), mat("#d9dee4", { metalness: .6, roughness: .3 }), 0, 0, 0.18));
  } else if (kind === "golok") {
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.18), mat("#5a3a24"), 0, 0, 0.02));
    const b = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.6), mat("#cfd6dd", { metalness: .6, roughness: .3 }), 0, -0.03, 0.4);
    w.add(b);
  } else if (kind === "keris") {
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.16), mat("#7a4a1f"), 0, 0, 0));
    for (let i = 0; i < 6; i++)   // wavy blade
      w.add(mesh(new THREE.BoxGeometry(0.025, 0.06, 0.1), mat("#9fa8b3", { metalness: .7, roughness: .3 }),
        Math.sin(i * 1.4) * 0.03, 0, 0.12 + i * 0.09));
  } else if (kind === "pedang") {
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.2), mat("#3b2416"), 0, 0, 0));
    w.add(mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), mat("#c9a35a", { metalness: .5 }), 0, 0, 0.11));
    w.add(mesh(new THREE.BoxGeometry(0.035, 0.08, 0.9), mat("#dfe5ea", { metalness: .7, roughness: .25 }), 0, 0, 0.58));
  } else if (kind === "tongkat_sihir") {
    w.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 8), mat("#3a2414"), 0, 0, 0.3).rotateX(Math.PI / 2));
    w.add(mesh(new THREE.OctahedronGeometry(0.11), mat("#b06bff", { emissive: "#8a3cff", emissiveIntensity: 1.4 }), 0, 0, 0.9));
  } else if (kind === "busur") {
    // the hand grips the middle of the bow; limbs go up and down, curving back to the string
    const pts = [[-0.62, -0.2], [-0.5, -0.06], [-0.3, 0.03], [-0.1, 0.05], [0, 0.05], [0.1, 0.05], [0.3, 0.03], [0.5, -0.06], [0.62, -0.2]]
      .map(([y, z]) => new THREE.Vector3(0, y, z));
    w.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 7), mat("#b08a4e"), 0, 0, 0));
    // dark lacquer bands (bamboo nodes) along the limbs, a leather grip and horn tips
    [-0.45, -0.25, 0.25, 0.45].forEach(y => {
      const zc = 0.05 - (Math.abs(y) > 0.4 ? 0.07 : 0.01);
      const band = mesh(new THREE.TorusGeometry(0.032, 0.01, 5, 10), mat("#5a3a1a"), 0, y, zc);
      band.rotation.x = Math.PI / 2;
      w.add(band);
    });
    w.add(mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 8), mat("#6b3a1f"), 0, 0, 0.05));
    w.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 6), mat("#e8dcc0"), 0, 0.66, -0.22), mesh(new THREE.ConeGeometry(0.03, 0.08, 6), mat("#e8dcc0"), 0, -0.66, -0.22).rotateX(Math.PI));
    w.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.24, 4), mat("#f2efe6"), 0, 0, -0.2));
  } else if (kind === "pisau_kembar") {
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.1, 0.05), mat("#222"), 0, 0, 0));
    w.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.36), mat("#cfd6dd", { metalness: .7, roughness: .3 }), 0, 0, 0.2));
  } else if (kind === "tongkat_kayu") {
    w.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8), mat("#8a6a45"), 0, 0, 0.35).rotateX(Math.PI / 2));
    w.add(mesh(sphere(0.07, 10, 8), mat("#6fd39a", { emissive: "#2f8f5a", emissiveIntensity: .8 }), 0, 0, 1.1));
  } else if (kind === "kapak") {
    w.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.0, 8), mat("#6b4a2b"), 0, 0, 0.35).rotateX(Math.PI / 2));
    const head = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12, 1, false, 0, Math.PI), mat("#b8c0c8", { metalness: .6, roughness: .35 }), 0.02, 0, 0.75);
    head.rotation.set(0, 0, Math.PI / 2);
    w.add(head);
  } else if (kind === "tombak") {
    w.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 6), mat("#8a6a3a"), 0, 0, 0.5).rotateX(Math.PI / 2));
    w.add(mesh(new THREE.ConeGeometry(0.06, 0.3, 4), mat("#cfd6dd", { metalness: .6, roughness: .3 }), 0, 0, 1.55).rotateX(Math.PI / 2));
    w.add(mesh(new THREE.TorusGeometry(0.05, 0.015, 5, 10), mat("#b8322a"), 0, 0, 1.36));
  } else if (kind === "gada") {
    w.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.7, 7), mat("#6a4a2a"), 0, 0, 0.3).rotateX(Math.PI / 2));
    w.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), mat("#5a5a5a", { metalness: .5, roughness: .4 }), 0, 0, 0.68));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; w.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 4), mat("#3a3a3a"), Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.68).rotateZ(a - Math.PI / 2)); }
  } else if (kind === "pedang_kayu") {
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.06, 0.18), mat("#3b2416"), 0, 0, 0));
    w.add(mesh(new THREE.BoxGeometry(0.04, 0.09, 0.8), mat("#a8824e"), 0, 0, 0.5));
  } else if (kind === "gitar") {
    const gb = mesh(new THREE.SphereGeometry(0.16, 10, 8), mat("#b8703a"), 0, 0, 0.55); gb.scale.set(1, 0.4, 1.2); w.add(gb);
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.03, 0.5), mat("#5a3a1a"), 0, 0, 0.2));
  } else if (kind === "tas") {
    w.add(mesh(new THREE.BoxGeometry(0.25, 0.2, 0.1), mat("#b8322a"), 0, -0.15, 0.05));
    w.add(mesh(new THREE.TorusGeometry(0.08, 0.012, 5, 12, Math.PI), mat("#1c1c1e"), 0, -0.05, 0.05));
  } else if (kind === "tiket") {
    w.add(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.22), mat("#f2c230"), 0, 0, 0.1));
  } else if (kind === "buku") {
    w.add(mesh(new THREE.BoxGeometry(0.04, 0.22, 0.3), mat("#1c1c1e"), 0, 0, 0.12));
  } else if (kind === "pikulan") {
    w.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), mat("#8a6a3a"), 0, 0, 0).rotateZ(Math.PI / 2));
    [-0.75, 0.75].forEach(x => w.add(mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.25, 8), mat("#c9a868"), x, -0.3, 0)));
  } else if (kind === "sumpit") {
    w.add(mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.3, 6), mat("#5a4a2a"), 0, 0, 0.4).rotateX(Math.PI / 2));
  } else if (kind === "stick") {
    w.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), mat("#6b4a2b"), 0, 0, 0.35).rotateX(Math.PI / 2));
  } else if (kind === "pedang_besar") {      // long sword with a gold guard and engraved fuller
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), mat("#2a1a10"), 0, 0, 0));
    w.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), mat("#e0b04a", { metalness: .6 }), 0, 0, -0.13));
    w.add(mesh(new THREE.BoxGeometry(0.3, 0.05, 0.06), mat("#e0b04a", { metalness: .6 }), 0, 0, 0.13));
    w.add(mesh(new THREE.BoxGeometry(0.04, 0.1, 1.05), mat("#e8eef2", { metalness: .75, roughness: .2 }), 0, 0, 0.68));
    w.add(mesh(new THREE.BoxGeometry(0.045, 0.02, 0.8), mat("#9aa8b8", { metalness: .7 }), 0, 0, 0.62));
    w.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 4), mat("#e8eef2", { metalness: .75 }), 0, 0, 1.25).rotateX(Math.PI / 2));
  } else if (kind === "golok_besar") {      // giant two-handed golok: long wrapped grip, heavy blade that widens to a clipped tip
    const steel = mat("#dfe6ec", { metalness: .75, roughness: .22 }), dark = mat("#2a1a10"), gold = mat("#d9a640", { metalness: .6, roughness: .35 });
    w.add(mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 10), dark, 0, 0, -0.06).rotateX(Math.PI / 2));     // grip for both hands
    for (let i = 0; i < 5; i++) w.add(mesh(new THREE.TorusGeometry(0.044, 0.009, 5, 12), gold, 0, 0, -0.26 + i * 0.095));
    w.add(mesh(new THREE.SphereGeometry(0.065, 10, 8), gold, 0, 0, -0.31));                                         // pommel
    const guard = mesh(new THREE.BoxGeometry(0.08, 0.42, 0.07), gold, 0, 0.02, 0.19); w.add(guard);                    // wide cross guard
    [-1, 1].forEach(sd => w.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), gold, 0, 0.02 + sd * 0.22, 0.19)));
    const sh = new THREE.Shape();                    // blade outline: x = along the blade, y = across (curved edge at +y, so it faces down in the stance)
    sh.moveTo(0, 0.1); sh.lineTo(0.9, 0.13); sh.quadraticCurveTo(1.32, 0.17, 1.5, 0.05); sh.lineTo(1.42, -0.13);
    sh.lineTo(0, -0.1); sh.lineTo(0, 0.1);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -0.015); g.rotateY(-Math.PI / 2);
    w.add(mesh(g, steel, 0, 0, 0.22));
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.035, 1.0), mat("#8f9cab", { metalness: .7 }), 0, -0.035, 0.75));     // fuller groove
    w.add(mesh(new THREE.BoxGeometry(0.052, 0.012, 1.35), mat("#f6f9fb", { metalness: .9, roughness: .1 }), 0, 0.115, 0.85));  // bright edge
    w.scale.setScalar(1.12);
  } else if (kind === "cakar") {             // katar-like claws over the knuckles
    w.add(mesh(new THREE.BoxGeometry(0.11, 0.07, 0.08), mat("#3a2a20"), 0, 0, 0.02));
    for (const x of [-0.035, 0, 0.035]) {
      const c = mesh(new THREE.ConeGeometry(0.018, 0.36, 4), mat("#d8dee4", { metalness: .7, roughness: .25 }), x, -0.02, 0.24);
      c.rotation.x = Math.PI / 2 + 0.12; w.add(c);
    }
  } else if (kind === "knuckle") {           // wrapped knuckle dusters
    w.add(mesh(new THREE.TorusGeometry(0.06, 0.022, 6, 14), mat("#b8b0a0", { metalness: .5 }), 0, 0, 0.05));
    w.add(mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), mat("#8a6a45"), 0, 0.02, 0.07));
  } else if (kind === "kecapi") {            // lute: round body, long neck, strings
    const body = mesh(new THREE.SphereGeometry(0.18, 12, 10), mat("#a8651e"), 0, 0, 0.0); body.scale.set(1, 0.42, 1.2); w.add(body);
    w.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), mat("#2a1a10"), 0, 0.075, 0.0));
    w.add(mesh(new THREE.BoxGeometry(0.06, 0.03, 0.55), mat("#5a3a1a"), 0, 0, 0.42));
    w.add(mesh(new THREE.BoxGeometry(0.09, 0.05, 0.1), mat("#3a2414"), 0, 0, 0.72));
    for (const x of [-0.015, 0.015]) w.add(mesh(new THREE.BoxGeometry(0.003, 0.003, 0.82), mat("#f2efe6"), x, 0.03, 0.32));
  } else if (kind === "palu") {              // big two-handed smith hammer
    w.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.2, 8), mat("#6b4a2b"), 0, 0, 0.42).rotateX(Math.PI / 2));
    w.add(mesh(new THREE.BoxGeometry(0.22, 0.2, 0.34), mat("#7a828a", { metalness: .6, roughness: .35 }), 0, 0, 1.02));
    w.add(mesh(new THREE.BoxGeometry(0.24, 0.22, 0.04), mat("#c9a35a", { metalness: .5 }), 0, 0, 0.86));
  } else if (kind === "kantong") {           // card pouch with a fan of cards in the hand
    w.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), mat("#7a2a5a"), 0, -0.08, 0));
    for (let i = 0; i < 5; i++) {
      const c = mesh(new THREE.BoxGeometry(0.1, 0.005, 0.15), mat(i % 2 ? "#ffffff" : "#d83a6a"), 0, 0.02 + i * 0.004, 0.1);
      c.rotation.y = (i - 2) * 0.25; w.add(c);
    }
  } else if (kind === "chain") {
    for (let i = 0; i < 5; i++) {
      const t = mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 10), mat("#8c939b", { metalness: .7, roughness: .4 }), 0, 0, 0.1 + i * 0.1);
      t.rotation.y = i % 2 ? Math.PI / 2 : 0;
      w.add(t);
    }
  }
  return w;
}

// ---------- monsters ----------
export function monsterModel(model) {
  if (model === "ayam") return chicken();
  if (model === "tuyul") return tuyul();
  if (model === "preman") return humanoid({ shirt: "#2a2a2e", pants: "#4a5a78", skin: "#a8724a", hat: "bandana",
                                            hatColor: "#b8322a", weapon: "stick", belly: 0.04 });
  if (model === "preman2") return humanoid({ shirt: "#6e2626", pants: "#2c2c2c", skin: "#8f5d3a", hat: "bandana",
                                             hatColor: "#1d1d1d", weapon: "chain", belly: 0.08, scale: 1.12 });
  return chicken();
}

function chicken() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const feathers = mat("#b5532e"), light = mat("#e9c48e");
  const torso = mesh(sphere(0.38), feathers, 0, 0.5, 0);
  torso.scale.set(0.9, 0.85, 1.15);
  body.add(torso);
  body.add(mesh(sphere(0.25), light, 0, 0.47, 0.18));
  const tail = mesh(new THREE.ConeGeometry(0.2, 0.45, 8), mat("#2c3d2a"), 0, 0.78, -0.38);
  tail.rotation.x = -0.9;
  body.add(tail);
  const headG = new THREE.Group();
  headG.position.set(0, 0.88, 0.3);
  headG.add(mesh(sphere(0.17), feathers));
  headG.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mat("#f0b429"), 0, -0.02, 0.2).rotateX(Math.PI / 2));
  const comb = mesh(sphere(0.07), mat("#d6332a"), 0, 0.17, 0.02);
  comb.scale.set(0.6, 1, 1.4);
  headG.add(comb);
  headG.add(mesh(sphere(0.03, 8, 6), mat("#111"), -0.08, 0.04, 0.12), mesh(sphere(0.03, 8, 6), mat("#111"), 0.08, 0.04, 0.12));
  body.add(headG);
  const legM = mat("#e0a23a");
  const legL = new THREE.Group(); legL.position.set(-0.12, 0.22, 0);
  legL.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), legM, 0, -0.05, 0));
  const legR = legL.clone(); legR.position.x = 0.12;
  body.add(legL, legR);
  g.userData.parts = { body, legL, legR, headG };
  g.userData.kind = "chicken";
  return g;
}

function tuyul() {
  // small bald spirit child: big head, pale grey-green skin, glowing eyes
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const skin = mat("#a9b8a0"), cloth = mat("#e8e2d0");
  body.add(mesh(capsule(0.22, 0.25), skin, 0, 0.6, 0));
  const diaper = mesh(sphere(0.24, 12, 8), cloth, 0, 0.42, 0);
  diaper.scale.set(1, 0.6, 0.9);
  body.add(diaper);
  const headG = new THREE.Group();
  headG.position.set(0, 1.05, 0);
  const head = mesh(sphere(0.33), skin);
  head.scale.set(1, 1.05, 1);
  headG.add(head);
  const eye = mat("#ffef6b", { emissive: "#ffcc00", emissiveIntensity: 1.2 });
  headG.add(mesh(sphere(0.06, 10, 8), eye, -0.12, 0.02, 0.28), mesh(sphere(0.06, 10, 8), eye, 0.12, 0.02, 0.28));
  headG.add(mesh(sphere(0.08, 8, 6), skin, -0.33, 0.02, 0), mesh(sphere(0.08, 8, 6), skin, 0.33, 0.02, 0));
  body.add(headG);
  function limb(x, y, len) {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    p.add(mesh(capsule(0.07, len), skin, 0, -len / 2 - 0.05, 0));
    body.add(p); return p;
  }
  const armL = limb(-0.26, 0.78, 0.25), armR = limb(0.26, 0.78, 0.25);
  const legL = limb(-0.1, 0.36, 0.2), legR = limb(0.1, 0.36, 0.2);
  g.userData.parts = { body, armL, armR, legL, legR, headG };
  g.userData.kind = "humanoid";
  return g;
}

// ---------- scenery ----------
export function palm(h = 5) {
  const g = new THREE.Group();
  const trunkM = mat("#8a6a45");
  let x = 0, y = 0;
  for (let i = 0; i < 6; i++) {           // slightly curved trunk
    const seg = mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, h / 6, 8), trunkM, x, y + h / 12, 0);
    g.add(seg);
    y += h / 6; x += 0.06 * i * 0.3;
  }
  const leafM = mat("#3f8f3a", { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.ConeGeometry(0.35, 2.4, 4, 1, true), leafM, x, y, 0);
    leaf.scale.set(1, 1, 0.25);
    leaf.rotation.z = Math.PI / 2 + 0.5;
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    leaf.position.set(1.0, -0.2, 0);
    pivot.add(leaf);
    pivot.rotation.y = (i / 7) * Math.PI * 2;
    g.add(pivot);
  }
  g.add(mesh(sphere(0.14, 8, 6), mat("#5a4a20"), x + 0.12, y - 0.15, 0.1), mesh(sphere(0.14, 8, 6), mat("#5a4a20"), x - 0.1, y - 0.18, -0.08));
  return g;
}

export function tree(s = 1) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.2 * s, 8), mat("#6e4f33"), 0, 1.1 * s, 0));
  const leaf = mat("#4c8f3c");
  [[0, 3, 0, 1.5], [0.9, 2.6, 0.3, 1.1], [-0.8, 2.7, -0.2, 1.15], [0.2, 3.6, -0.5, 1.05]].forEach(([x, y, z, r]) =>
    g.add(mesh(new THREE.IcosahedronGeometry(r * s, 1), leaf, x * s, y * s, z * s)));
  return g;
}

export function rock(s = 1) {
  const m = mesh(new THREE.DodecahedronGeometry(0.6 * s, 0), mat("#8d8f88"), 0, 0.3 * s, 0);
  m.scale.set(1.3, 0.7, 1);
  m.rotation.y = Math.random() * 3;
  return m;
}

// Javanese-style house: walls + tiered joglo roof
export function house(w = 6, d = 5, wallColor = "#efe2c4", roofColor = "#9c4a2a") {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4), mat("#9a8f80"), 0, 0.17, 0));
  g.add(mesh(new THREE.BoxGeometry(w, 2.6, d), mat(wallColor), 0, 1.65, 0));
  // door and windows
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.9, 0.08), mat("#6a4226"), 0, 1.3, d / 2 + 0.02));
  [-w / 3, w / 3].forEach(x => g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.08), mat("#3b5f7a"), x, 1.9, d / 2 + 0.02)));
  // roof: lower wide pyramid + steep top (joglo)
  const roof = mat(roofColor);
  const low = mesh(new THREE.ConeGeometry(1, 1, 4), roof, 0, 3.4, 0);
  low.scale.set((w + 1.6) * 0.72, 1.3, (d + 1.6) * 0.72);
  low.rotation.y = Math.PI / 4;
  g.add(low);
  const top = mesh(new THREE.ConeGeometry(1, 1, 4), roof, 0, 4.4, 0);
  top.scale.set(w * 0.33, 1.6, d * 0.3);
  top.rotation.y = Math.PI / 4;
  g.add(top);
  return g;
}

export function warung(color = "#d6453a") {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3, 1, 1.4), mat("#a0744a"), 0, 0.5, 0));
  [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(([x, z]) =>
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat("#6b4a2b"), x, 1.2, z)));
  // striped awning
  for (let i = 0; i < 6; i++)
    g.add(mesh(new THREE.BoxGeometry(0.52, 0.06, 2), mat(i % 2 ? "#f4f1e8" : color), -1.3 + i * 0.52, 2.45, 0));
  // jars on the counter
  [-0.9, -0.3, 0.3, 0.9].forEach((x, i) =>
    g.add(mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.35, 10), mat(["#e0a23a", "#c45a2a", "#f0e6c8", "#7aa64a"][i]), x, 1.18, 0.2)));
  return g;
}

export function tugu() {
  // Yogyakarta-style monument for the town square
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(3, 3.3, 0.5, 8), mat("#cfc7b6"), 0, 0.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.4, 1.6, 8), mat("#e8e1d2"), 0, 1.3, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.45, 0.7, 3.6, 8), mat("#f2ede2"), 0, 3.9, 0));
  g.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 8), mat("#d8b04a", { metalness: .4, roughness: .4 }), 0, 6.4, 0));
  g.add(mesh(sphere(0.25), mat("#e6c25a", { metalness: .5, roughness: .3, emissive: "#6b4a10", emissiveIntensity: .3 }), 0, 7.25, 0));
  { const _o = g; _o.userData.block = true; return _o; }
}

export function gubuk() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(2.6, 0.15, 2.2), mat("#8a6a45"), 0, 0.7, 0));
  [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]].forEach(([x, z]) =>
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), mat("#6b4a2b"), x, 1.2, z)));
  const roof = mesh(new THREE.ConeGeometry(1, 1, 4), mat("#c9a35a"), 0, 2.8, 0);
  roof.scale.set(2.3, 1.1, 2.1);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

export function fence(len) {
  const g = new THREE.Group();
  const m = mat("#9b7a50");
  for (let x = 0; x <= len; x += 1.2) g.add(mesh(new THREE.BoxGeometry(0.12, 1, 0.12), m, x - len / 2, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(len, 0.1, 0.06), m, 0, 0.75, 0), mesh(new THREE.BoxGeometry(len, 0.1, 0.06), m, 0, 0.4, 0));
  return g;
}

export function portal() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 32),
    new THREE.MeshBasicMaterial({ color: "#8fe0ff", transparent: true, opacity: .9 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.4, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: "#6fd0ff", transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.y = 1.2;
  g.add(glow);
  g.userData.spin = ring;
  return g;
}

const texCache = new Map();
export function lootDrop(iconUrl) {
  // small glowing pouch on the ground with the item's icon floating above it
  const g = new THREE.Group();
  if (iconUrl) {
    if (!texCache.has(iconUrl)) {
      const t = new THREE.TextureLoader().load(iconUrl);
      t.colorSpace = THREE.SRGBColorSpace;
      texCache.set(iconUrl, t);
    }
    const painted = !iconUrl.startsWith("data:");
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCache.get(iconUrl), depthWrite: false, alphaTest: painted ? 0.2 : 0 }));
    sp.scale.set(painted ? 0.52 : 0.55, painted ? 0.52 : 0.55, 1);
    sp.position.y = painted ? 0.26 : 0.95;
    sp.userData.noFlash = true;
    g.add(sp);
    g.userData.icon = sp;
    if (painted) {                                  // RO style: the item itself lies on the ground, with a soft shadow
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.22, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.userData.noFlash = true; g.add(sh);
      return g;
    }
  }
  const bag = new THREE.Mesh(sphere(0.2, 10, 8), mat("#c9a35a", { emissive: "#6b4a10", emissiveIntensity: .5 }));
  bag.position.y = 0.2;
  bag.castShadow = true;
  g.add(bag);
  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.15, 8), mat("#8a6a45"));
  tie.position.y = 0.42;
  g.add(tie);
  return g;
}

// merchant's pushcart (follows behind the Saudagar)
export function cart() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.45, 1.1), mat("#a0744a"), 0, 0.6, 0));
  g.add(mesh(new THREE.BoxGeometry(0.95, 0.06, 1.15), mat("#6b4a2b"), 0, 0.84, 0));
  [[-0.5, 0.3], [0.5, 0.3]].forEach(([x]) => {
    const w = mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 14), mat("#3b2a1f"), x, 0.3, 0);
    w.rotation.y = Math.PI / 2;
    g.add(w);
  });
  const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), mat("#6b4a2b"), 0, 0.8, 0.85);
  h.rotation.x = Math.PI / 2.4;
  g.add(h);
  [["#d6453a", -0.2], ["#e0a23a", 0.15], ["#3b9a4f", 0.0]].forEach(([c, x], i) =>
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.25, 0.3), mat(c), x, 1.0, -0.25 + i * 0.25)));
  return g;
}
