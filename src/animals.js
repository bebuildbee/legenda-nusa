// Realistic field animals, built like the orangutan and the Macan Siliwangi: a lofted body (deep chest, tucked waist),
// jointed legs (shoulder, elbow, wrist / hip, knee, hock), a sculpted head with the species' muzzle, ears and eyes,
// painted fur with a lighter belly. userData.parts = { body, headG, legL, legR (hind), armL, armR (front) } so the
// monster walk animation drives them; userData.tail swings.
import * as THREE from "./lib/three.min.js";
import { paint, SOFT } from "./paint.js";
import { part, grp, ell, tube, jointLeg, loft2, curve, stripeFur } from "./mounts.js";

const cone = (r, h, s = 10) => new THREE.ConeGeometry(r, h, s);
const furOf = (base, belly, stripe, n = 0) => stripeFur(base, belly, stripe || base, n);

// shared skeleton: body, neck, legs, tail. o.head(headG, M) draws the species' head.
function beast(o) {
  const M = o.mats;
  const root = new THREE.Group(), body = grp(0, 0, 0); root.add(body);
  body.add(part(loft2(o.L, curve(o.w), curve(o.top), curve(o.bot), curve(o.yc)), M.fur));
  if (o.neck) { const n = part(ell(...o.neck.r), M.fur, ...o.neck.p); n.rotation.x = o.neck.rx; body.add(n); }
  const headG = grp(...o.headAt); body.add(headG);
  o.head(headG, M);
  const [fx, fy, fz] = o.front, [hx, hy, hz] = o.hind;
  const legs = {
    armL: jointLeg(fx, fy, fz, o.frontSegs, M.leg, M.foot, o.foot(true)), armR: jointLeg(-fx, fy, fz, o.frontSegs, M.leg, M.foot, o.foot(true)),
    legL: jointLeg(hx, hy, hz, o.hindSegs, M.leg, M.foot, o.foot(false)), legR: jointLeg(-hx, hy, hz, o.hindSegs, M.leg, M.foot, o.foot(false)),
  };
  Object.values(legs).forEach(g => body.add(g));
  const tail = grp(...o.tailAt); body.add(tail); o.tail(tail, M);
  o.extra?.(body, M);
  root.userData.parts = { body, headG, ...legs };
  root.userData.kind = "beast"; root.userData.tail = tail; root.userData.height = o.height;
  return root;
}
const eyes = (H, M, x, y, z, r, iris, slit, rotY = 0.35) => {
  for (const s of [-1, 1]) {
    const e = H(ell(r * 1.15, r, r * 0.55), M.eyeW || paint(iris), s * x, y, z, 0.004); e.rotation.y = s * rotY;
    if (M.eyeW) e.add(part(ell(r * 0.85, r * 0.85, r * 0.4), paint(iris), 0, 0, r * 0.25, 0));
    e.add(part(slit ? ell(r * 0.18, r * 0.75, r * 0.3) : slit === 0 ? ell(r * 0.7, r * 0.28, r * 0.3) : ell(r * 0.45, r * 0.45, r * 0.3), paint("#0c0a08"), 0, 0, r * 0.5, 0));
    e.add(part(ell(r * 0.18, r * 0.18, r * 0.1), paint("#ffffff"), -r * 0.3, r * 0.3, r * 0.6, 0));   // catchlight
  }
};
// the angry eye of an aggressive animal: a flat slanted wedge (no pupil), brow-low at the inner corner, white or glowing red
export function angryEyes(H, x, y, z, w, color = "#ffffff", rotY = 0.45) {
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();                     // trapezoid: low inner corner, tall outer corner
    sh.moveTo(-w, -w * 0.15); sh.lineTo(w, -w * 0.35); sh.lineTo(w * 0.85, w * 0.32); sh.lineTo(-w * 0.7, -w * 0.02); sh.closePath();
    const g = new THREE.ShapeGeometry(sh); if (s > 0) g.scale(-1, 1, 1);
    const e = new THREE.Mesh(g, mat); e.position.set(s * x, y, z); e.rotation.y = s * rotY; e.userData.noFlash = true; H.add ? H.add(e) : null;
    const back = new THREE.Mesh(new THREE.ShapeGeometry(sh).scale(s > 0 ? -1.25 : 1.25, 1.35, 1), new THREE.MeshBasicMaterial({ color: "#120a06", side: THREE.DoubleSide }));
    back.position.set(s * x, y, z - 0.002); back.rotation.y = s * rotY; H.add && H.add(back);   // dark rim around it
  }
}
const hoof = (dark, r) => front => f => { f.add(part(cone(r, r * 1.3, 12).translate(0, -r * 0.2, 0), dark, 0, 0, 0.01)); f.add(part(ell(r * 0.9, r * 0.25, r * 0.95), dark, 0, -r * 0.85, 0.015)); };
const pawF = (m, r, toes = 4) => front => f => { f.add(part(ell(r, r * 0.6, r * 1.25), m, 0, -r * 0.2, r * 0.35)); for (let k = 0; k < toes; k++) f.add(part(ell(r * 0.32, r * 0.3, r * 0.38), m, (k - (toes - 1) / 2) * r * 0.5, -r * 0.35, r * 1.2, 0)); };

// ---------------------------------------------------------------- Kucing Garong: a scruffy orange tabby tomcat
export function alleyCat(o = {}) {
  const M = { fur: furOf("#d6862c", "#f3dcb2", "#9c4f18", 13), leg: furOf("#d6862c", "#e7b77a", "#9c4f18", 6), foot: paint("#f0d8b0", { kind: "hair" }),
    head: paint("#d6862c", { kind: "hair" }), white: paint("#f3e2c4", { kind: "hair" }), dark: paint("#8a4416"), nose: paint("#c87a76"), pink: paint("#e0a8a0") };
  return beast({ mats: M, L: 0.6, height: 0.48,
    w: [[0, 0.09], [0.2, 0.125], [0.5, 0.11], [0.78, 0.12], [1, 0.1]], top: [[0, 0.08], [0.3, 0.1], [0.6, 0.09], [1, 0.09]],
    bot: [[0, 0.08], [0.25, 0.11], [0.5, 0.1], [0.8, 0.11], [1, 0.09]], yc: [[0, 0.28], [0.5, 0.27], [1, 0.29]],
    neck: { r: [0.08, 0.085, 0.1], p: [0, 0.33, 0.3], rx: -0.6 }, headAt: [0, 0.4, 0.36],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      hg.scale.setScalar(1.3);
      H(ell(0.085, 0.075, 0.08), M.head, 0, 0, 0);                                  // round skull
      for (const s of [-1, 1]) {
        H(ell(0.032, 0.026, 0.03), M.white, s * 0.022, -0.032, 0.068);              // whisker pads
        const ear = grp(s * 0.05, 0.06, -0.01); ear.rotation.set(-0.15, s * 0.25, -s * 0.3); hg.add(ear);
        ear.add(part(cone(0.035, 0.065, 3).scale(1, 1, 0.5), M.head, 0, 0.02, 0)); ear.add(part(cone(0.02, 0.04, 3).scale(1, 1, 0.3), M.pink, 0, 0.012, 0.008, 0));
        for (let k = 0; k < 3; k++) { const wk = H(new THREE.CylinderGeometry(0.0015, 0.0008, 0.11, 3), paint("#f8f4ea"), s * 0.09, -0.032 + k * 0.009, 0.07, 0); wk.rotation.set(0, 0, s * (Math.PI / 2 - 0.15 + k * 0.15)); }
        H(ell(0.022, 0.005, 0.006), M.dark, s * 0.03, 0.06, 0.06, 0).rotation.z = s * 0.4;   // tabby forehead bars
      }
      H(ell(0.012, 0.03, 0.006), M.dark, 0, 0.06, 0.068, 0);                        // the "M" on the forehead
      eyes(H, M, 0.032, 0.012, 0.068, 0.017, "#b8d23a", true);
      H(cone(0.012, 0.012, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), M.nose, 0, -0.012, 0.1, 0);
      H(ell(0.03, 0.02, 0.03), M.white, 0, -0.055, 0.05);                            // chin
      H(ell(0.006, 0.02, 0.01), M.dark, 0.05, 0.005, 0.07, 0).rotation.z = 0.3;      // a torn ear notch scar line (scrappy tom)
    },
    front: [0.075, 0.25, 0.2], frontSegs: [[0.12, 0.06, 0.042, 0.03], [0.1, -0.06, 0.03, 0.025]],
    hind: [0.08, 0.26, -0.21], hindSegs: [[0.11, -0.5, 0.06, 0.035], [0.1, 1.0, 0.03, 0.025], [0.06, -0.5, 0.024, 0.022]],
    foot: pawF(M.foot, 0.03),
    tailAt: [0, 0.33, -0.29],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, 0.04, -0.12], [0, 0.16, -0.2], [0, 0.3, -0.2], [0, 0.38, -0.14]], [0.022, 0.02, 0.019, 0.018, 0.014]), furOf("#d6862c", "#d6862c", "#9c4f18", 7))); },
  });
}

// ---------------------------------------------------------------- Anjing Liar: a lean tan village dog
export function strayDog(o = {}) {
  const base = o.fur || "#b88d58", belly = o.belly || "#e6cfa6";
  const M = { fur: furOf(base, belly), leg: furOf(base, belly), foot: paint(belly, { kind: "hair" }), head: paint(base, { kind: "hair" }), muzzle: paint(o.muzzle || "#5a4636", { kind: "hair" }),
    light: paint(belly, { kind: "hair" }), nose: paint("#1c1816"), dark: paint("#3a2c22"), tongue: paint("#c8646a") };
  return beast({ mats: M, L: 0.72, height: 0.75,
    w: [[0, 0.08], [0.2, 0.11], [0.45, 0.09], [0.75, 0.125], [1, 0.1]], top: [[0, 0.08], [0.3, 0.1], [0.6, 0.09], [1, 0.1]],
    bot: [[0, 0.09], [0.25, 0.1], [0.45, 0.06], [0.75, 0.15], [1, 0.11]], yc: [[0, 0.5], [0.5, 0.5], [1, 0.53]],
    neck: { r: [0.075, 0.1, 0.14], p: [0, 0.6, 0.36], rx: -0.75 }, headAt: [0, 0.69, 0.44],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.085, 0.08, 0.095), M.head, 0, 0.01, 0);                               // skull
      const snout = H(ell(0.05, 0.045, 0.1), M.head, 0, -0.025, 0.11); snout.rotation.x = 0.08;   // long muzzle
      H(ell(0.042, 0.03, 0.08), M.muzzle, 0, -0.03, 0.15, 0.004);                    // darker muzzle tip
      H(ell(0.022, 0.017, 0.016), M.nose, 0, -0.012, 0.225, 0.003);
      H(ell(0.035, 0.012, 0.05), M.light, 0, -0.06, 0.13);                           // lower jaw
      if (o.angry) H(ell(0.02, 0.006, 0.03), M.tongue, 0, -0.065, 0.16, 0);
      for (const s of [-1, 1]) {                                                     // semi-erect ears with tipped-over points
        const ear = grp(s * 0.055, 0.075, -0.02); ear.rotation.set(-0.2, s * 0.2, -s * 0.35); hg.add(ear);
        ear.add(part(cone(0.035, 0.075, 4).scale(1, 1, 0.4), M.head, 0, 0.03, 0));
        const tip = part(cone(0.018, 0.035, 4).scale(1, 1, 0.4), M.head, 0, 0.068, 0.01, 0); tip.rotation.x = 0.9; ear.add(tip);
        H(ell(0.025, 0.012, 0.01), M.dark, s * 0.035, 0.03, 0.075, 0).rotation.z = -s * 0.3;   // brow
      }
      eyes(H, M, 0.035, 0.02, 0.07, 0.014, "#6a3e18", false, 0.5);
    },
    front: [0.07, 0.48, 0.24], frontSegs: [[0.22, 0.05, 0.04, 0.028], [0.2, -0.06, 0.028, 0.022]],
    hind: [0.075, 0.5, -0.25], hindSegs: [[0.2, -0.45, 0.06, 0.035], [0.18, 0.95, 0.03, 0.022], [0.1, -0.5, 0.022, 0.02]],
    foot: pawF(M.foot, 0.03),
    tailAt: [0, 0.57, -0.35],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, 0.08, -0.08], [0, 0.17, -0.1], [0, 0.22, -0.04]], [0.028, 0.026, 0.022, 0.014]), M.fur)); },   // curled up over the back
  });
}

// ---------------------------------------------------------------- Kambing Ngamuk: a kambing kacang billy goat
export function goat(o = {}) {
  const base = o.fur || "#5a4232";
  const M = { fur: furOf(base, o.belly || "#8a6a4e"), leg: furOf(o.legC || "#3a2c22", o.legC || "#3a2c22"), foot: paint("#3a302a"), head: paint(base, { kind: "hair" }), horn: paint("#8a7a5a", { kind: "leather" }),
    beard: paint(o.beard || "#2a2018", { kind: "hair" }), nose: paint("#c8a898"), dark: paint("#2a2420"), patch: paint(o.patch || "#e8dcc4", { kind: "hair" }) };
  return beast({ mats: M, L: 0.78, height: 0.95,
    w: [[0, 0.1], [0.25, 0.14], [0.5, 0.15], [0.8, 0.14], [1, 0.11]], top: [[0, 0.1], [0.3, 0.12], [0.7, 0.12], [1, 0.12]],
    bot: [[0, 0.11], [0.3, 0.16], [0.6, 0.17], [0.85, 0.15], [1, 0.12]], yc: [[0, 0.66], [0.5, 0.64], [1, 0.68]],
    neck: { r: [0.075, 0.09, 0.16], p: [0, 0.78, 0.44], rx: -0.55 }, headAt: [0, 0.86, 0.56],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      hg.scale.setScalar(0.85); hg.rotation.x = 0.25;
      const skull = H(ell(0.06, 0.07, 0.08), M.head, 0, 0.02, 0);
      const face = H(ell(0.045, 0.055, 0.1), M.head, 0, -0.04, 0.08); face.rotation.x = 0.45;    // long narrow face angled down
      H(ell(0.035, 0.03, 0.035), M.nose, 0, -0.09, 0.15, 0.004);
      H(ell(0.022, 0.04, 0.01), M.patch, 0, -0.02, 0.105, 0).rotation.x = 0.45;                          // face stripe
      const beard = H(cone(0.025, 0.1, 8), M.beard, 0, -0.15, 0.1, 0.004); beard.rotation.x = Math.PI + 0.25;
      for (const s of [-1, 1]) {
        const ear = grp(s * 0.06, 0.03, -0.02); ear.rotation.set(0, 0, -s * 1.3); hg.add(ear);    // ears stick out sideways
        ear.add(part(ell(0.018, 0.05, 0.01), M.head, 0, 0.04, 0));
        // horns: ridged, sweeping back and out
        const pts = [], rs = [];
        for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([s * (0.02 + t * 0.06), 0.07 + t * 0.09 - t * t * 0.05, -0.01 - t * 0.17]); rs.push(0.02 * (1 - t * 0.85)); }
        hg.add(part(tube(pts, rs, 8), M.horn));
      }
      if (o.angry) angryEyes(hg, 0.052, 0.018, 0.045, 0.02, o.eyeColor || "#ffffff", 0.9);
      else eyes(H, { eyeW: paint("#c8a040") }, 0.052, 0.015, 0.035, 0.014, "#c8a040", 0, 0.9);   // wide-set eyes, bar pupils
    },
    front: [0.09, 0.62, 0.27], frontSegs: [[0.28, 0.03, 0.04, 0.025], [0.26, -0.03, 0.022, 0.018]],
    hind: [0.09, 0.63, -0.28], hindSegs: [[0.25, -0.35, 0.065, 0.035], [0.22, 0.75, 0.025, 0.02], [0.17, -0.4, 0.019, 0.017]],
    foot: hoof(M.foot, 0.02),
    tailAt: [0, 0.75, -0.39],
    tail(t, M) { const s = part(cone(0.025, 0.08, 6), M.fur, 0, 0.03, -0.01); s.rotation.x = -0.5; t.add(s); },   // short tail flicked up
  });
}

// ---------------------------------------------------------------- Kerbau: a water buffalo with crescent horns
export function waterBuffalo(o = {}) {
  const base = o.fur || "#4a4a52";
  const M = { fur: furOf(base, o.belly || "#5c5c64"), leg: furOf(o.legC || base, o.legC || base), foot: paint("#1c1c20"), head: paint(base, { kind: "leather" }),
    horn: paint(o.horn || "#5a5448", { kind: "leather" }), nose: paint("#2a2a2e", { roughness: 0.3 }), light: paint(o.chevron || "#b8b0a8", { kind: "hair" }) };
  return beast({ mats: M, L: 1.55, height: 1.45,
    w: [[0, 0.22], [0.25, 0.32], [0.55, 0.34], [0.8, 0.34], [1, 0.26]], top: [[0, 0.2], [0.3, 0.24], [0.7, 0.24], [1, 0.27]],
    bot: [[0, 0.22], [0.3, 0.32], [0.6, 0.34], [0.85, 0.32], [1, 0.25]], yc: [[0, 1.0], [0.5, 0.96], [0.85, 1.0], [1, 1.02]],
    neck: { r: [0.2, 0.25, 0.3], p: [0, 1.02, 0.78], rx: -0.3 }, headAt: [0, 0.98, 1.02],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.15, 0.14, 0.15), M.head, 0, 0.05, 0);                                // broad poll
      const face = H(ell(0.12, 0.13, 0.2), M.head, 0, -0.07, 0.16); face.rotation.x = 0.55;   // long face held low
      H(ell(0.1, 0.075, 0.08), M.nose, 0, -0.2, 0.3, 0.005);                         // wet muzzle
      for (const s of [-1, 1]) {
        H(ell(0.018, 0.012, 0.01), paint("#0c0c0e"), s * 0.04, -0.19, 0.375, 0);
        const ear = grp(s * 0.15, 0.0, 0.0); ear.rotation.set(0, s * 0.3, -s * 1.45); hg.add(ear);   // ears out under the horns
        ear.add(part(ell(0.04, 0.09, 0.02), M.head, 0, 0.08, 0));
        // the great flat crescent horns: out, back and up
        const pts = [], rs = [];
        for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([s * (0.1 + t * 0.55 - t * t * 0.12), 0.12 + t * 0.06 + t * t * 0.24, -0.02 - t * 0.28 - t * t * 0.1]); rs.push(0.065 * (1 - t * 0.85)); }
        const horn = part(tube(pts, rs, 10), M.horn); horn.scale.set(1, 0.85, 1); hg.add(horn);
      }
      if (o.angry) angryEyes(hg, 0.12, 0.0, 0.125, 0.03, o.eyeColor || "#ff3a2a", 0.8);
      else eyes(H, M, 0.12, 0.0, 0.11, 0.022, "#2a1a10", false, 0.8);
    },
    front: [0.21, 0.92, 0.48], frontSegs: [[0.42, 0.04, 0.19, 0.13], [0.4, -0.04, 0.12, 0.1]],
    hind: [0.21, 0.95, -0.55], hindSegs: [[0.38, -0.3, 0.23, 0.15], [0.34, 0.65, 0.13, 0.105], [0.26, -0.35, 0.1, 0.09]],
    foot: hoof(M.foot, 0.095),
    tailAt: [0, 1.12, -0.76],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.2, -0.06], [0, -0.45, -0.08], [0, -0.62, -0.06]], [0.035, 0.025, 0.02, 0.018]), M.fur)); t.add(part(ell(0.04, 0.09, 0.04), paint("#1e1e22", { kind: "hair" }), 0, -0.68, -0.06)); },
    extra(b, M) {
      b.add(part(ell(0.3, 0.12, 0.35), M.fur, 0, 1.2, 0.45));                                   // shoulder hump
      for (const s of [-1, 1]) { const c = part(ell(0.13, 0.035, 0.03), M.light, s * 0.09, 0.86, 0.93, 0); c.rotation.set(-0.4, s * 0.25, s * 0.45); b.add(c); }   // pale throat chevron
    },
  });
}

// ---------------------------------------------------------------- Babi Hutan: a bristly wild boar with tusks
export function wildBoar(o = {}) {
  const base = o.fur || "#4a3a2c";
  const M = { fur: furOf(base, o.belly || "#5e4c3a"), leg: furOf("#3a2c22", "#3a2c22"), foot: paint("#1a1410"), head: paint(base, { kind: "hair" }),
    snout: paint("#6a5244", { kind: "skin" }), disc: paint("#3a2a24"), tusk: paint("#ece2c8"), mane: paint(o.mane || "#2a2018", { kind: "hair" }) };
  return beast({ mats: M, L: 1.0, height: 0.95,
    w: [[0, 0.13], [0.3, 0.19], [0.65, 0.21], [0.88, 0.22], [1, 0.17]], top: [[0, 0.14], [0.3, 0.18], [0.7, 0.24], [1, 0.25]],
    bot: [[0, 0.13], [0.3, 0.17], [0.6, 0.18], [0.85, 0.2], [1, 0.16]], yc: [[0, 0.48], [0.5, 0.5], [1, 0.54]],
    headAt: [0, 0.52, 0.52],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      const skull = H(ell(0.13, 0.15, 0.2), M.head, 0, 0.02, 0); skull.rotation.x = 0.45;       // wedge head, no neck
      H(ell(0.1, 0.1, 0.16), M.head, 0, -0.04, 0.12).rotation.x = 0.4;                         // long face tapering into the snout
      const snout = H(new THREE.CylinderGeometry(0.06, 0.1, 0.22, 14), M.snout, 0, -0.08, 0.2); snout.rotation.x = Math.PI / 2 + 0.35;
      const disc = H(new THREE.CylinderGeometry(0.062, 0.062, 0.025, 16), M.disc, 0, -0.12, 0.31, 0.004); disc.rotation.x = Math.PI / 2 + 0.35;
      for (const s of [-1, 1]) {
        H(ell(0.012, 0.016, 0.006), paint("#0c0a08"), s * 0.022, -0.12, 0.325, 0);
        const tusk = H(cone(0.014, 0.09, 8), M.tusk, s * 0.07, -0.1, 0.2, 0.003); tusk.rotation.set(-0.3, 0, -s * 0.5);   // tusks curving up out of the lip
        const ear = grp(s * 0.08, 0.13, -0.06); ear.rotation.set(-0.3, s * 0.4, -s * 0.5); hg.add(ear);
        ear.add(part(cone(0.04, 0.09, 4).scale(1, 1, 0.45), M.head, 0, 0.035, 0)); ear.add(part(cone(0.012, 0.04, 4), M.mane, 0, 0.09, 0, 0));
      }
      angryEyes(hg, 0.082, 0.045, 0.2, 0.034, "#ffffff", 0.55);
    },
    front: [0.12, 0.42, 0.3], frontSegs: [[0.19, 0.04, 0.08, 0.045], [0.17, -0.04, 0.04, 0.033]],
    hind: [0.12, 0.44, -0.36], hindSegs: [[0.18, -0.3, 0.1, 0.055], [0.15, 0.65, 0.045, 0.035], [0.1, -0.35, 0.033, 0.03]],
    foot: hoof(M.foot, 0.032),
    tailAt: [0, 0.58, -0.5],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.1, -0.03], [0, -0.22, -0.02]], [0.014, 0.011, 0.009], 6), M.fur)); t.add(part(ell(0.018, 0.04, 0.018), M.mane, 0, -0.25, -0.02)); },
    extra(b, M) {                                                                     // a crest of stiff bristles along the spine, tallest over the shoulders
      for (let i = 0; i < 12; i++) { const t = i / 11, z = -0.3 + t * 0.72, h = 0.06 + Math.sin(t * Math.PI * 0.9) * 0.1;
        const c = part(cone(0.03, h, 5), M.mane, 0, 0.65 + t * 0.12 + h * 0.3, z, 0.004); c.rotation.x = -0.5; b.add(c); }
    },
  });
}

// ================================================================ more animals (same skeleton)
const spotCache = new Map();
function spotFur(base, belly, spot, n = 70, rosette = true) {     // leopard rosettes / plain spots, light belly
  const key = base + belly + spot + n + rosette;
  if (spotCache.has(key)) return spotCache.get(key);
  const W = 256, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, base); gr.addColorStop(0.34, base); gr.addColorStop(0.5, belly); gr.addColorStop(0.66, base); gr.addColorStop(1, base);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, rad = 6 + r() * 6;
    if (Math.abs(x / W - 0.5) < 0.1) continue;                   // the belly stays clear
    g.fillStyle = spot;
    if (rosette) { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); g.beginPath(); g.ellipse(x + Math.cos(a) * rad, y + Math.sin(a) * rad, rad * 0.42, rad * 0.32, a, 0, Math.PI * 2); g.fill(); } }
    else { g.beginPath(); g.ellipse(x, y, rad * 0.6, rad * 0.5, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(0.5, 1);
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", map: tx, gradientMap: SOFT }); m.userData.kind = "fur";
  spotCache.set(key, m); return m;
}

// dense flowing tiger stripes (an original pattern drawn here): long wavy bands that taper, fork and vary in width,
// running from the spine down the sides; the belly (u = 0.5) gets a soft light overlay on top of the pattern
const tigerCache = new Map();
function tigerFur(base, dark, belly, n = 34, seed = 3, rot = 0) {
  const key = [base, dark, belly, n, seed, rot].join();
  if (tigerCache.has(key)) return tigerCache.get(key);
  const W = 512, H = 1024, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  let sd = seed * 7919 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const stripe = (y0, x0, x1, th, wob, ph) => {           // one tapering wavy band from x0 to x1 (x = around the body)
    const steps = 28, top = [], bot = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, x = x0 + (x1 - x0) * t, taper = Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.7;
      const y = y0 + Math.sin(t * 6.3 * wob + ph) * 13 + Math.sin(t * 15 + ph * 2) * 4, w = th * (0.35 + 0.65 * taper);
      top.push([x, y - w]); bot.push([x, y + w]);
    }
    g.beginPath(); g.moveTo(...top[0]); top.forEach(p => g.lineTo(...p)); bot.reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fill();
  };
  g.fillStyle = dark;
  for (let i = 0; i < n; i++) {
    const y = (i + 0.5 + (r() - 0.5) * 0.5) / n * H, th = (5 + r() * 8) * 34 / n * (n < 30 ? 0.8 : 1), wob = 0.7 + r() * 1.1, ph = r() * 6;
    const len = 0.32 + r() * 0.16;                                     // from the spine (x = 0 and x = W) down each side
    stripe(y, -10, W * len, th, wob, ph);
    stripe(y + (r() - 0.5) * 14, W + 10, W * (1 - len - r() * 0.05), th * (0.8 + r() * 0.4), wob, ph + 1);
    if (r() < 0.55) stripe(y + (r() < 0.5 ? -1 : 1) * (8 + r() * 10), W * (0.1 + r() * 0.12), W * (0.28 + r() * 0.12), th * 0.6, wob, ph + 2);   // forks
    if (r() < 0.55) stripe(y + (r() < 0.5 ? -1 : 1) * (8 + r() * 10), W * (0.9 - r() * 0.12), W * (0.72 - r() * 0.12), th * 0.6, wob, ph + 3);
  }
  if (belly) {                                              // the light belly lies over the stripes, fading out up the sides
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0.3, belly + "00"); gr.addColorStop(0.4, belly + "e6"); gr.addColorStop(0.5, belly); gr.addColorStop(0.6, belly + "e6"); gr.addColorStop(0.7, belly + "00");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(0.5, 1); tx.anisotropy = 4;
  if (rot) { tx.center.set(0.5, 0.5); tx.rotation = rot; }
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", map: tx, gradientMap: SOFT }); m.userData.kind = "fur";
  tigerCache.set(key, m); return m;
}

// leopard rosettes (an original pattern drawn here): rings of broken dark blobs around a slightly deeper centre,
// packed all over; "solid" gives plain spots (legs, head). The belly gets the same light overlay as the tiger.
const leoCache = new Map();
function leopardFur(base, dark, belly, n = 260, seed = 5, solid = false, inner = null, asp = 5) {
  const key = [base, dark, belly, n, seed, solid, inner, asp].join();
  if (leoCache.has(key)) return leoCache.get(key);
  const W = 512, H = 1024, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  let sd = seed * 7919 + 29; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // the texture is stretched about asp times along the body, so the spots are drawn in a squashed space to come out round
  g.setTransform(1, 0, 0, asp, 0, 0);
  const blob = (x, y, rx, ry, a) => { for (const dx of [-W, 0, W]) for (const dy of [-H / asp, 0, H / asp]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, Math.PI * 2); g.fill(); } };
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H / asp, R = (solid ? 5 : 11) + r() * (solid ? 5 : 8);
    if (solid) { g.fillStyle = dark; blob(x, y, R * (0.7 + r() * 0.5), R * (0.6 + r() * 0.4), r() * 3); continue; }
    if (inner) { g.fillStyle = inner; blob(x, y, R * 0.75, R * 0.65, r() * 3); }
    g.fillStyle = dark;
    const k = 4 + Math.floor(r() * 3), a0 = r() * 6;
    for (let j = 0; j < k; j++) { if (r() < 0.12) continue; const a = a0 + j / k * Math.PI * 2 + (r() - 0.5) * 0.4; blob(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.9, R * 0.42, R * 0.28, a + Math.PI / 2); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (belly) {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0.3, belly + "00"); gr.addColorStop(0.4, belly + "e6"); gr.addColorStop(0.5, belly); gr.addColorStop(0.6, belly + "e6"); gr.addColorStop(0.7, belly + "00");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(0.5, 1); tx.anisotropy = 4;
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", map: tx, gradientMap: SOFT }); m.userData.kind = "fur";
  leoCache.set(key, m); return m;
}

// ---------------------------------------------------------------- big cats: leopard, tiger, black panther, were-tiger
export function bigCat(o = {}) {
  const base = o.fur || "#d89a3a", belly = o.belly || "#f2e2c0", dark = o.mark || "#2a1a10";
  const fur = o.pattern === "stripes" ? tigerFur(base, dark, belly, 40, 3) : o.pattern === "spots" ? leopardFur(base, dark, belly, 75, 5, false, o.inner, 5) : furOf(base, belly);
  const legFur = o.pattern === "stripes" ? tigerFur(base, dark, null, 16, 5) : o.pattern === "spots" ? leopardFur(base, dark, null, 70, 6, true, null, 5) : furOf(base, base);
  const M = { fur, leg: legFur, foot: paint(belly, { kind: "hair" }), head: paint(base, { kind: "hair" }), white: paint(belly, { kind: "hair" }), dark: paint(dark), nose: paint(o.nose || "#b06a5a"), pink: paint("#d8a0a0") };
  if (o.pattern === "stripes") {                         // tigers: paws, head, cheeks and mouth wear the same striped coat as the body
    const headFur = tigerFur(base, dark, null, 22, 7, Math.PI / 2);        // on the head the stripes run the other way
    M.foot = legFur; M.head = headFur; M.white = headFur; M.mouth = paint(belly, { kind: "hair" });   // a white muzzle under the nose
  }
  if (o.pattern === "spots") {                           // leopard and panther: the spotted coat over head and paws too, a lighter muzzle
    const headFur = leopardFur(base, dark, null, 45, 8, true, null, 8);
    M.foot = legFur; M.head = headFur; M.white = headFur; M.mouth = paint(o.muzzle || belly, { kind: "hair" });
  }
  const B = o.bulk || 1, LB = 1 + (B - 1) * 1.6;           // bulk: heavier legs, paws and head (tigers)
  const BB = o.body || B, bw = a => a.map(([t, v]) => [t, v * BB]);   // body thickness (can go further than the bulk)
  return beast({ mats: M, L: 1.25, height: 1.05,
    w: bw([[0, 0.14], [0.18, 0.2], [0.45, 0.17], [0.75, 0.21], [1, 0.18]]), top: bw([[0, 0.12], [0.3, 0.15], [0.6, 0.13], [1, 0.15]]),
    bot: bw([[0, 0.13], [0.25, 0.18], [0.48, 0.12], [0.78, 0.22], [1, 0.18]]), yc: [[0, 0.66], [0.5, 0.66], [1, 0.7]],
    neck: { r: [0.14 * (B + BB) / 2 * (o.neck || 1), 0.16 * (B + BB) / 2 * (o.neck || 1), 0.2], p: [0, 0.76, 0.6], rx: -0.45 }, headAt: [0, 0.8, 0.74 + (BB - 1) * 0.08],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      hg.scale.setScalar(1 + (B - 1) * 0.45);           // a heavier cat gets a broader head too
      H(ell(0.15, 0.125, 0.15), M.head, 0, 0.02, 0);
      for (const s of [-1, 1]) {
        H(ell(0.1, 0.085, 0.1), M.white, s * 0.08, -0.04, 0.05);                       // cheeks
        const ear = grp(s * 0.1, 0.12, -0.04); ear.rotation.set(-0.2, s * 0.3, -s * 0.25); hg.add(ear);
        ear.add(part(cone(0.05, 0.08, 12).scale(1, 1, 0.45), M.head, 0, 0.025, 0)); ear.add(part(cone(0.03, 0.05, 10).scale(1, 1, 0.3), M.pink, 0, 0.016, 0.013, 0));
        if (o.pattern === "stripes") for (let k = 0; k < 2; k++) H(ell(0.045, 0.006, 0.01), M.dark, s * 0.12, 0.0 - k * 0.035, 0.08 - k * 0.01, 0).rotation.set(0, s * 0.9, s * 0.3);
        if (!o.noBrow) H(ell(0.045, 0.008, 0.012), M.dark, s * 0.065, 0.06, 0.13, 0).rotation.z = s * 0.4;        // brow
      }
      H(ell(0.065, 0.048, 0.1), M.head, 0, 0.0, 0.09).rotation.x = -0.25;           // nose bridge
      H(ell(0.09, 0.06, 0.08), M.mouth || M.white, 0, -0.055, 0.13);               // muzzle
      H(cone(0.028, 0.026, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), M.nose, 0, -0.02, 0.205, 0);
      H(ell(0.05, 0.025, 0.04), M.mouth || M.white, 0, -0.1, 0.1);                 // chin
      if (o.angry) angryEyes(hg, 0.065, 0.035, 0.145, 0.03, o.eyeColor || "#ffffff", 0.5);
      else eyes(H, M, 0.062, 0.035, 0.13, 0.024, o.iris || "#d8b23a", true, 0.45);
    },
    front: [0.12 * (B + BB) / 2, 0.7, 0.42], frontSegs: [[0.34, 0.08, 0.1 * LB, 0.07 * LB], [0.3, -0.08, 0.07 * LB, 0.058 * LB]],
    hind: [0.13 * (B + BB) / 2, 0.68, -0.42], hindSegs: [[0.29, -0.45, 0.13 * LB, 0.08 * LB], [0.25, 0.95, 0.075 * LB, 0.058 * LB], [0.18, -0.5, 0.058 * LB, 0.054 * LB]],
    foot: front => f => { f.scale.setScalar(1 + (LB - 1) * 0.6); f.add(part(ell(0.08, 0.05, 0.1), M.foot, 0, 0.0, 0.035)); for (let k = -1; k <= 1; k++) f.add(part(ell(0.025, 0.022, 0.03), M.foot, k * 0.04, -0.01, 0.115, 0)); },
    tailAt: [0, 0.72, -0.6],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.1, -0.16], [0, -0.28, -0.26], [0, -0.44, -0.3], [0, -0.5, -0.22]], [0.05, 0.045, 0.04, 0.038, 0.034]), o.pattern === "stripes" ? tigerFur(base, dark, null, 12, 9) : M.fur));
      if (o.pattern === "stripes") t.add(part(ell(0.04, 0.05, 0.04), M.dark, 0, -0.5, -0.21)); },
  });
}

// ---------------------------------------------------------------- cattle: banteng, anoa, the giant white buffalo (via waterBuffalo)
export function banteng(o = {}) {
  const base = o.fur || "#3a2a1e", sock = "#f2efe6";
  const M = { fur: furOf(base, o.belly || "#4a382a"), leg: furOf(base, base), foot: paint("#1a1410"), head: paint(base, { kind: "leather" }), horn: paint("#cfc6a8", { kind: "leather" }),
    nose: paint("#c8b8a0"), white: paint(sock, { kind: "hair" }) };
  const small = o.small;                                 // the anoa: a little forest buffalo with straight back-swept horns
  const k = small ? 0.7 : 1;
  const m = beast({ mats: M, L: 1.4 * k, height: 1.4 * k,
    w: [[0, 0.2 * k], [0.3, 0.27 * k], [0.6, 0.28 * k], [0.85, 0.28 * k], [1, 0.22 * k]], top: [[0, 0.18 * k], [0.3, 0.22 * k], [0.75, 0.24 * k], [1, 0.25 * k]],
    bot: [[0, 0.2 * k], [0.3, 0.28 * k], [0.6, 0.3 * k], [0.85, 0.28 * k], [1, 0.22 * k]], yc: [[0, 0.98 * k], [0.5, 0.95 * k], [1, 1.0 * k]],
    neck: { r: [0.17 * k, 0.22 * k, 0.28 * k], p: [0, 1.0 * k, 0.7 * k], rx: -0.35 }, headAt: [0, 0.98 * k, 0.92 * k],
    head(hg, M) {
      hg.scale.setScalar(k);
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.13, 0.13, 0.14), M.head, 0, 0.04, 0);
      const face = H(ell(0.1, 0.12, 0.19), M.head, 0, -0.07, 0.15); face.rotation.x = 0.55;
      H(ell(0.085, 0.065, 0.07), M.nose, 0, -0.19, 0.28, 0.004);
      for (const s of [-1, 1]) {
        H(ell(0.015, 0.01, 0.008), paint("#2a2018"), s * 0.035, -0.18, 0.345, 0);
        const ear = grp(s * 0.13, 0.0, 0.0); ear.rotation.set(0, s * 0.3, -s * 1.35); hg.add(ear); ear.add(part(ell(0.035, 0.08, 0.02), M.head, 0, 0.07, 0));
        const pts = [], rs = [];
        for (let i = 0; i <= 7; i++) { const t = i / 7;
          pts.push(small ? [s * (0.06 + t * 0.06), 0.1 + t * 0.12, -0.04 - t * 0.2] : [s * (0.1 + t * 0.2), 0.1 + t * 0.2 - t * t * 0.02, -0.02 + t * 0.06 - t * t * 0.1]);
          rs.push(0.04 * (1 - t * 0.85)); }
        hg.add(part(tube(pts, rs, 8), M.horn));
      }
      if (o.angry) angryEyes(hg, 0.11, 0.0, 0.12, 0.026, o.eyeColor || "#ff3a2a", 0.85);
      else eyes(H, M, 0.11, 0.0, 0.1, 0.02, "#2a1a10", false, 0.8);
    },
    front: [0.18 * k, 0.9 * k, 0.45 * k], frontSegs: [[0.42 * k, 0.04, 0.15 * k, 0.1 * k], [0.4 * k, -0.04, 0.09 * k, 0.075 * k, small ? null : M.white]],
    hind: [0.18 * k, 0.93 * k, -0.5 * k], hindSegs: [[0.38 * k, -0.3, 0.19 * k, 0.11 * k], [0.34 * k, 0.65, 0.09 * k, 0.07 * k, small ? null : M.white], [0.26 * k, -0.35, 0.07 * k, 0.065 * k, small ? null : M.white]],
    foot: hoof(M.foot, 0.07 * k),
    tailAt: [0, 1.12 * k, -0.7 * k],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.2, -0.06], [0, -0.45, -0.08], [0, -0.6, -0.06]].map(p => p.map(v => v * k)), [0.03, 0.022, 0.018, 0.016].map(v => v * k)), M.fur)); },
    extra(b, M) { if (!small) { b.add(part(ell(0.22, 0.18, 0.16), M.white, 0, 1.0, -0.62, 0.004)); b.add(part(ell(0.25, 0.12, 0.3), M.fur, 0, 1.2, 0.4)); } },   // the white rump patch; the shoulder hump
  });
  return m;
}

// ---------------------------------------------------------------- rats
export function rat(o = {}) {
  const base = o.fur || "#6a5a4a";
  const M = { fur: furOf(base, o.belly || "#a89a88"), leg: furOf(base, base), foot: paint("#d8a8a0"), head: paint(base, { kind: "hair" }), pink: paint("#d89a98"), light: paint(o.belly || "#a89a88", { kind: "hair" }) };
  return beast({ mats: M, L: 0.42, height: 0.32,
    w: [[0, 0.07], [0.3, 0.1], [0.6, 0.095], [0.85, 0.08], [1, 0.05]], top: [[0, 0.07], [0.35, 0.1], [0.7, 0.085], [1, 0.06]],
    bot: [[0, 0.06], [0.35, 0.08], [0.7, 0.07], [1, 0.05]], yc: [[0, 0.16], [0.5, 0.17], [1, 0.16]],
    headAt: [0, 0.17, 0.24],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      const sn = H(ell(0.05, 0.045, 0.09), M.head, 0, 0, 0.02); sn.rotation.x = 0.15;
      H(ell(0.012, 0.01, 0.01), M.pink, 0, -0.012, 0.11, 0.002);
      for (const s of [-1, 1]) {
        H(ell(0.028, 0.032, 0.008), M.pink, s * 0.035, 0.04, -0.02, 0.003).rotation.y = s * 0.4;     // round ears
        for (let k = 0; k < 3; k++) { const wk = H(new THREE.CylinderGeometry(0.001, 0.0006, 0.07, 3), paint("#2a2420"), s * 0.04, -0.008 + k * 0.006, 0.09, 0); wk.rotation.set(0, 0, s * (Math.PI / 2 - 0.15 + k * 0.15)); }
      }
      if (o.angry) angryEyes(hg, 0.028, 0.02, 0.06, 0.012, "#ff3a2a", 0.6); else eyes(H, M, 0.026, 0.018, 0.05, 0.009, "#100808", false, 0.6);
    },
    front: [0.05, 0.15, 0.13], frontSegs: [[0.07, 0.2, 0.025, 0.016], [0.06, -0.2, 0.016, 0.012]],
    hind: [0.06, 0.16, -0.12], hindSegs: [[0.07, -0.5, 0.035, 0.02], [0.06, 1.0, 0.016, 0.012], [0.035, -0.5, 0.012, 0.011]],
    foot: front => f => f.add(part(ell(0.018, 0.008, 0.03), M.foot, 0, 0, 0.012, 0.002)),
    tailAt: [0, 0.15, -0.2],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0.02, -0.05, -0.12], [0.06, -0.1, -0.24], [0.04, -0.12, -0.36]], [0.016, 0.011, 0.007, 0.003], 6), M.pink)); },
  });
}

// ---------------------------------------------------------------- civet (musang): long and low, masked face, ringed tail
export function civet(o = {}) {
  const M = { fur: spotFur("#8a7a60", "#b8a888", "#3a3024", 60, false), leg: furOf("#2a2420", "#2a2420"), foot: paint("#1e1a16"), head: paint("#8a7a60", { kind: "hair" }),
    mask: paint("#1e1a16", { kind: "hair" }), white: paint("#e8e0cc", { kind: "hair" }), nose: paint("#1a1412") };
  return beast({ mats: M, L: 0.72, height: 0.42,
    w: [[0, 0.07], [0.3, 0.1], [0.6, 0.09], [0.85, 0.09], [1, 0.07]], top: [[0, 0.07], [0.4, 0.09], [1, 0.08]],
    bot: [[0, 0.06], [0.4, 0.08], [1, 0.07]], yc: [[0, 0.24], [0.5, 0.25], [1, 0.25]],
    neck: { r: [0.06, 0.065, 0.1], p: [0, 0.28, 0.36], rx: -0.4 }, headAt: [0, 0.3, 0.44],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.06, 0.055, 0.07), M.head, 0, 0, 0);
      const sn = H(ell(0.035, 0.03, 0.07), M.mask, 0, -0.012, 0.07); sn.rotation.x = 0.15;
      H(ell(0.012, 0.01, 0.01), M.nose, 0, -0.008, 0.135, 0.002);
      for (const s of [-1, 1]) {
        H(ell(0.03, 0.022, 0.03), M.mask, s * 0.028, 0.01, 0.045, 0.003);               // the bandit mask
        H(ell(0.02, 0.01, 0.02), M.white, s * 0.03, 0.035, 0.05, 0);                    // white brow
        const ear = grp(s * 0.04, 0.045, -0.01); hg.add(ear); ear.add(part(ell(0.018, 0.022, 0.008), M.mask, 0, 0.01, 0));
      }
      if (o.angry) angryEyes(hg, 0.03, 0.012, 0.075, 0.014, "#ff3a2a", 0.5); else eyes(H, M, 0.03, 0.012, 0.065, 0.011, "#3a2410", false, 0.5);
    },
    front: [0.05, 0.22, 0.25], frontSegs: [[0.11, 0.06, 0.03, 0.02], [0.1, -0.06, 0.02, 0.016]],
    hind: [0.055, 0.23, -0.25], hindSegs: [[0.1, -0.45, 0.04, 0.024], [0.09, 0.95, 0.02, 0.016], [0.05, -0.5, 0.016, 0.015]],
    foot: front => f => f.add(part(ell(0.02, 0.01, 0.03), M.foot, 0, 0, 0.012, 0.002)),
    tailAt: [0, 0.25, -0.35],
    tail(t, M) {
      const pts = [[0, 0, 0], [0, -0.06, -0.15], [0, -0.1, -0.32], [0, -0.08, -0.48]];
      t.add(part(tube(pts, [0.03, 0.028, 0.025, 0.015], 10), M.head));
      for (let k = 1; k < 6; k++) { const q = k / 6; t.add(part(new THREE.TorusGeometry(0.027 - q * 0.008, 0.008, 6, 12), M.mask, 0, -0.1 * Math.sin(q * 2.6), -0.48 * q, 0)); }   // dark rings
    },
  });
}

// ---------------------------------------------------------------- deer: the kancil (mouse deer) and the Timor deer (antlers)
export function deer(o = {}) {
  const tiny = o.tiny, k = tiny ? 0.45 : 1, lk = tiny ? 0.62 : 1, base = o.fur || (tiny ? "#a8743a" : "#9a6a3a");   // the mouse deer: short legs, round back
  const M = { fur: furOf(base, o.belly || "#e8d0a0"), leg: furOf(base, base), foot: paint("#2a2018"), head: paint(base, { kind: "hair" }), light: paint("#f2e6cc", { kind: "hair" }),
    nose: paint("#1e1814"), antler: paint("#cdb890", { kind: "leather" }) };
  return beast({ mats: M, L: 0.9 * k, height: 1.5 * k,
    w: [[0, 0.12 * k], [0.3, 0.16 * k], [0.6, 0.15 * k], [0.85, 0.15 * k], [1, 0.12 * k]], top: [[0, 0.12 * k], [0.4, 0.14 * k], [1, 0.14 * k]],
    bot: [[0, 0.12 * k], [0.4, 0.16 * k], [0.7, 0.17 * k], [1, 0.13 * k]], yc: [[0, (0.82 - (1 - lk) * 0.7) * k], [0.5, (0.8 - (1 - lk) * 0.62) * k], [1, (0.84 - (1 - lk) * 0.72) * k]],
    neck: { r: [0.07 * k, 0.08 * k, (tiny ? 0.12 : 0.22) * k], p: [0, (tiny ? 0.68 : 1.0) * k, 0.48 * k], rx: -0.4 }, headAt: [0, (tiny ? 0.78 : 1.16) * k, (tiny ? 0.54 : 0.58) * k],
    head(hg, M) {
      hg.scale.setScalar(k * (tiny ? 1.25 : 1));
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.065, 0.07, 0.08), M.head, 0, 0.02, 0);
      const face = H(ell(0.045, 0.05, 0.11), M.head, 0, -0.03, 0.09); face.rotation.x = 0.35;
      H(ell(0.025, 0.02, 0.02), M.nose, 0, -0.065, 0.18, 0.003);
      H(ell(0.03, 0.02, 0.05), M.light, 0, -0.07, 0.1);
      for (const s of [-1, 1]) {
        const ear = grp(s * 0.055, 0.06, -0.03); ear.rotation.set(-0.2, s * 0.4, -s * 0.9); hg.add(ear);
        ear.add(part(ell(0.025, 0.06, 0.012), M.head, 0, 0.05, 0));
        if (!tiny) {                                                                     // branched antlers
          const main = [], rs = []; for (let i = 0; i <= 6; i++) { const t = i / 6; main.push([s * (0.03 + t * 0.12), 0.07 + t * 0.32, -0.03 - t * 0.1 + t * t * 0.08]); rs.push(0.018 * (1 - t * 0.6)); }
          hg.add(part(tube(main, rs, 7), M.antler));
          for (const [t, len] of [[0.3, 0.1], [0.65, 0.09]]) { const b = main[Math.round(t * 6)]; hg.add(part(tube([b, [b[0] + s * 0.01, b[1] + len * 0.8, b[2] + len * 0.6]], [0.012, 0.006], 6), M.antler)); }
        }
      }
      if (o.angry) angryEyes(hg, 0.05, 0.03, 0.06, 0.016, "#ffffff", 0.9); else eyes(H, M, 0.052, 0.028, 0.05, 0.017, "#1e1208", false, 0.95);
    },
    front: [0.09 * k, 0.76 * k * lk + (1 - lk) * 0.02, 0.32 * k], frontSegs: [[0.36 * k * lk, 0.03, 0.045 * k, 0.026 * k], [0.36 * k * lk, -0.03, 0.022 * k, 0.018 * k]],
    hind: [0.09 * k, 0.78 * k * lk + (1 - lk) * 0.02, -0.34 * k], hindSegs: [[0.32 * k * lk, -0.35, 0.07 * k, 0.035 * k], [0.3 * k * lk, 0.75, 0.025 * k, 0.02 * k], [0.2 * k * lk, -0.4, 0.019 * k, 0.017 * k]],
    foot: hoof(M.foot, 0.022 * k),
    tailAt: [0, (tiny ? 0.58 : 0.9) * k, -0.45 * k],
    tail(t, M) { const s = part(ell(0.035 * k, 0.07 * k, 0.03 * k), M.light, 0, -0.03 * k, -0.02 * k); s.rotation.x = 0.4; t.add(s); },
    extra(b, M) { if (o.spots) for (let i = 0; i < 10; i++) b.add(part(ell(0.03 * k, 0.012 * k, 0.04 * k), M.light, (i % 2 ? 1 : -1) * 0.13 * k, (0.86 + (i % 3) * 0.04) * k, (-0.3 + i * 0.06) * k, 0)); },
  });
}

// ---------------------------------------------------------------- Malayan tapir: black with a white saddle, short trunk
export function tapir(o = {}) {
  const M = { fur: furOf("#1e1c1e", "#2a282a"), leg: furOf("#1e1c1e", "#1e1c1e"), foot: paint("#141214"), head: paint("#1e1c1e", { kind: "leather" }),
    white: paint("#e8e4dc", { kind: "hair" }), rim: paint("#e8e4dc") };
  return beast({ mats: M, L: 1.4, height: 1.1,
    w: [[0, 0.22], [0.3, 0.28], [0.6, 0.28], [0.85, 0.25], [1, 0.2]], top: [[0, 0.22], [0.3, 0.27], [0.7, 0.25], [1, 0.22]],
    bot: [[0, 0.2], [0.4, 0.26], [0.7, 0.25], [1, 0.2]], yc: [[0, 0.78], [0.5, 0.78], [1, 0.76]],
    headAt: [0, 0.74, 0.78],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.16, 0.17, 0.2), M.head, 0, 0.02, 0).rotation.x = 0.3;
      const tr = H(tube([[0, -0.02, 0.15], [0, -0.06, 0.26], [0, -0.14, 0.32]], [0.08, 0.06, 0.045], 10), M.head);   // the short trunk
      for (const s of [-1, 1]) { const ear = grp(s * 0.11, 0.14, -0.08); ear.rotation.set(-0.3, s * 0.5, -s * 0.4); hg.add(ear); ear.add(part(ell(0.05, 0.06, 0.015), M.head, 0, 0.04, 0)); ear.add(part(ell(0.052, 0.012, 0.016), M.rim, 0, 0.095, 0, 0)); }
      if (o.angry) angryEyes(hg, 0.1, 0.04, 0.12, 0.02, "#ffffff", 0.9); else eyes(H, M, 0.11, 0.04, 0.1, 0.014, "#1a1210", false, 0.9);
    },
    front: [0.18, 0.66, 0.45], frontSegs: [[0.3, 0.04, 0.12, 0.08], [0.28, -0.04, 0.07, 0.06]],
    hind: [0.18, 0.68, -0.5], hindSegs: [[0.28, -0.3, 0.15, 0.09], [0.24, 0.65, 0.07, 0.06], [0.18, -0.35, 0.06, 0.055]],
    foot: hoof(M.foot, 0.07),
    tailAt: [0, 0.85, -0.7], tail(t, M) { t.add(part(cone(0.04, 0.08, 6).rotateX(Math.PI), M.fur, 0, -0.05, 0)); },
    extra(b, M) { const s = part(loft2(0.62, curve([[0, 0.25], [0.5, 0.295], [1, 0.27]]), curve([[0, 0.24], [0.5, 0.28], [1, 0.27]]), curve([[0, 0.24], [0.5, 0.27], [1, 0.26]]), curve([[0, 0.79], [1, 0.79]])), M.white, 0, 0, -0.32, 0.004); b.add(s); },   // white saddle
  });
}

// ---------------------------------------------------------------- Sumatran rhino: hairy, two horns, skin folds
export function rhino(o = {}) {
  const base = o.fur || "#6a4a36";
  const M = { fur: furOf(base, "#7a5a44"), leg: furOf(base, base), foot: paint("#2a1e16"), head: paint(base, { kind: "leather" }), horn: paint("#4a3a2a", { kind: "leather" }), fold: paint("#4a3226", { kind: "leather" }) };
  return beast({ mats: M, L: 1.6, height: 1.35,
    w: [[0, 0.24], [0.3, 0.32], [0.6, 0.33], [0.85, 0.32], [1, 0.26]], top: [[0, 0.24], [0.3, 0.28], [0.7, 0.29], [1, 0.27]],
    bot: [[0, 0.24], [0.4, 0.32], [0.7, 0.33], [1, 0.26]], yc: [[0, 0.88], [0.5, 0.86], [1, 0.88]],
    headAt: [0, 0.84, 0.9],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.17, 0.17, 0.24), M.head, 0, 0.0, 0.02).rotation.x = 0.35;
      H(ell(0.12, 0.1, 0.12), M.head, 0, -0.12, 0.2);
      const h1 = H(cone(0.07, 0.24, 10), M.horn, 0, 0.02, 0.27); h1.rotation.x = 0.4;          // front horn
      const h2 = H(cone(0.045, 0.1, 10), M.horn, 0, 0.11, 0.14); h2.rotation.x = 0.2;          // small back horn
      for (const s of [-1, 1]) { const ear = grp(s * 0.1, 0.15, -0.12); ear.rotation.set(-0.2, s * 0.4, -s * 0.3); hg.add(ear); ear.add(part(cone(0.045, 0.1, 8).scale(1, 1, 0.5), M.head, 0, 0.04, 0)); }
      if (o.angry) angryEyes(hg, 0.13, 0.0, 0.12, 0.022, "#ffffff", 0.95); else eyes(H, M, 0.13, 0.0, 0.1, 0.014, "#140c08", false, 0.95);
    },
    front: [0.21, 0.78, 0.5], frontSegs: [[0.36, 0.04, 0.16, 0.12], [0.32, -0.04, 0.11, 0.1]],
    hind: [0.21, 0.8, -0.58], hindSegs: [[0.34, -0.3, 0.2, 0.13], [0.28, 0.65, 0.11, 0.1], [0.2, -0.35, 0.1, 0.095]],
    foot: hoof(M.foot, 0.095),
    tailAt: [0, 0.98, -0.8], tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.15, -0.05], [0, -0.32, -0.05]], [0.03, 0.022, 0.016], 6), M.fur)); },
    extra(b, M) { for (const z of [0.4, -0.36]) { const f = part(new THREE.TorusGeometry(0.31, 0.02, 6, 20, Math.PI), M.fold, 0, 0.85, z, 0); f.scale.set(1.02, 0.9, 1); b.add(f); } },   // skin folds behind the shoulders and before the hips
  });
}

// ---------------------------------------------------------------- cuscus: a round woolly tree-dweller with huge eyes and a bare curled tail
export function cuscus(o = {}) {
  const M = { fur: spotFur(o.fur || "#e8e0cc", "#f6f2e6", "#8a6a4a", 40, false), leg: furOf("#e8e0cc", "#e8e0cc"), foot: paint("#e0b0a0"), head: paint(o.fur || "#e8e0cc", { kind: "hair" }),
    face: paint("#f2c8a8"), nose: paint("#e89a8a") };
  return beast({ mats: M, L: 0.46, height: 0.48,
    w: [[0, 0.13], [0.4, 0.16], [0.8, 0.14], [1, 0.11]], top: [[0, 0.13], [0.5, 0.16], [1, 0.13]], bot: [[0, 0.12], [0.5, 0.14], [1, 0.11]], yc: [[0, 0.26], [0.5, 0.28], [1, 0.3]],
    headAt: [0, 0.36, 0.24],
    head(hg, M) {
      const H = (g, m, x, y, z, ol) => { const p = part(g, m, x, y, z, ol); hg.add(p); return p; };
      H(ell(0.1, 0.095, 0.09), M.head, 0, 0, 0);
      H(ell(0.05, 0.04, 0.05), M.face, 0, -0.03, 0.07);
      H(ell(0.016, 0.012, 0.012), M.nose, 0, -0.015, 0.12, 0.002);
      for (const s of [-1, 1]) H(ell(0.02, 0.016, 0.006), M.head, s * 0.07, 0.05, 0.0, 0.003);       // tiny ears hidden in the fur
      if (o.angry) angryEyes(hg, 0.04, 0.02, 0.08, 0.022, "#ff3a2a", 0.4); else eyes(H, M, 0.04, 0.018, 0.07, 0.026, "#c84a1a", false, 0.35);
    },
    front: [0.08, 0.24, 0.14], frontSegs: [[0.12, 0.1, 0.045, 0.03], [0.1, -0.1, 0.03, 0.025]],
    hind: [0.08, 0.24, -0.12], hindSegs: [[0.1, -0.4, 0.055, 0.03], [0.1, 0.8, 0.03, 0.025], [0.05, -0.4, 0.025, 0.022]],
    foot: front => f => f.add(part(ell(0.03, 0.014, 0.035), M.foot, 0, 0, 0.012, 0.002)),
    tailAt: [0, 0.24, -0.22],
    tail(t, M) { t.add(part(tube([[0, 0, 0], [0, -0.06, -0.12], [0, -0.16, -0.18], [0, -0.22, -0.12], [0, -0.18, -0.06]], [0.03, 0.025, 0.02, 0.014, 0.01], 8), M.foot)); },
  });
}
