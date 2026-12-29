// Ragnarok-style outfits for the six 1st jobs: classic fantasy pieces built from smooth shapes with painted
// cloth, leather and metal. Each job layers several garments (under-tunic, armour or coat, collar, belt, skirt,
// cuffs, greaves) so the silhouette reads at a glance, like the RO sprites.
import * as THREE from "./lib/three.min.js";
import { limb, smoothLathe, band, bustK } from "./paint.js";

export const RO_JOBS = new Set(["swordsman", "mage", "acolyte", "thief", "archer", "merchant"]);
// job lines share one colour theme: 1st job and both 2nd jobs
export const LINE_OF = { swordsman: "swordsman", hero: "swordsman", knight: "swordsman", thief: "thief", assassin: "thief", rogue: "thief",
  archer: "archer", hunter: "archer", bard: "archer", mage: "mage", wizard: "mage", seer: "mage", acolyte: "acolyte", priest: "acolyte", monk: "acolyte",
  merchant: "merchant", blacksmith: "merchant", alchemist: "merchant" };
// default theme per line: muted, grown-up tones (main garment, accent, light under-garment, metal trim, leather)
const THEMES = {
  swordsman: { main: "#46566c", accent: "#6a4e3a", light: "#d8d0bc", trim: "#b39a62", leather: "#5e4430" },
  thief:     { main: "#343a34", accent: "#6e3030", light: "#cfc6b4", trim: "#8e9298", leather: "#3a2e28" },
  archer:    { main: "#56663e", accent: "#7a6040", light: "#d8cfb8", trim: "#a8904e", leather: "#6e4e30" },
  mage:      { main: "#3a3352", accent: "#6a5a7a", light: "#d8cfb8", trim: "#b39a62", leather: "#4a3a30" },
  acolyte:   { main: "#6e2e36", accent: "#d8ccb0", light: "#e8e2d4", trim: "#c0a466", leather: "#5a3a2a" },
  merchant:  { main: "#8a6440", accent: "#a86a36", light: "#e0d4b4", trim: "#b39a62", leather: "#5e4430" },
};
// the dye colourways the tailor offers (#1 onwards; #0 is the line's own theme)
export const DYES = [
  { name: "Asli", en: "Original" },
  { name: "Abu", en: "Ash", main: "#5c6064", accent: "#8a8478", light: "#d6d2c8", trim: "#b8bcc0" },
  { name: "Merah Tua", en: "Crimson", main: "#6a2c30", accent: "#b8a07a", light: "#e0d6c2", trim: "#b39a62" },
  { name: "Hutan", en: "Forest", main: "#3e5236", accent: "#8a7a52", light: "#dcd4bc", trim: "#a8904e" },
  { name: "Malam", en: "Midnight", main: "#262c40", accent: "#5e6a88", light: "#d0d4dc", trim: "#a8b0c0" },
  { name: "Pasir", en: "Sand", main: "#9a8664", accent: "#5a4632", light: "#ece2cc", trim: "#8a6a3a" },
  { name: "Ungu Tua", en: "Plum", main: "#4e3248", accent: "#a89878", light: "#e2d8cc", trim: "#b39a62" },
  { name: "Hijau Laut", en: "Teal", main: "#2e5052", accent: "#c0b494", light: "#dcd8cc", trim: "#b39a62" },
  { name: "Bara", en: "Ember", main: "#7a4a2c", accent: "#2e2622", light: "#e4d6bc", trim: "#c09a50" },
  { name: "Gading", en: "Ivory", main: "#d4ccb8", accent: "#5a4a3e", light: "#f2eee4", trim: "#b39a62" },
  { name: "Arang", en: "Onyx", main: "#232326", accent: "#6a2c30", light: "#cfcbc4", trim: "#a8a8b0" },
  { name: "Biru Raja", en: "Royal", main: "#2c3a66", accent: "#8a6a3a", light: "#e4dcc8", trim: "#c0a060" },
];
const mix = (a, b, t) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const shade = (a, k) => "#" + new THREE.Color(a).multiplyScalar(k).getHexString();
export function palette(job, dye = 0) {
  const line = LINE_OF[job] || "swordsman", T = THEMES[line], D = DYES[dye] && dye > 0 ? DYES[dye] : {};
  const q = { ...T, ...Object.fromEntries(Object.entries(D).filter(([k]) => !["name", "en"].includes(k))) };
  q.dark = shade(q.main, 0.78); q.pants = mix(q.main, "#2a2624", 0.62); q.leatherDark = shade(q.leather, 0.65);
  return q;
}
// base colours handed to the body builder (shirt = torso + sleeves unless `sleeve` is given)
export const RO_BASE = {
  swordsman: (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#3a281c", robe: null, sash: null, noSkirt: true }),
  mage:      (f, Q) => ({ shirt: Q.light, sleeve: Q.main, pants: Q.pants, shoes: "#2a1c22", robe: null, sash: null }),
  acolyte:   (f, Q) => ({ shirt: Q.main, pants: Q.dark, shoes: "#2a1a16", robe: null, sash: null }),
  thief:     (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#2a2220", bareArms: true, robe: null, sash: null, noSkirt: true }),
  archer:    (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#4a3020", robe: null, sash: null, noSkirt: true }),
  merchant:  (f, Q) => ({ shirt: Q.light, pants: Q.pants, shoes: "#3a2818", robe: null, sash: null }),
};

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

export function dressRO(job, J, h, c) {
  const { part, toon } = h;
  const cloth = (col, ds = true) => toon(col, ds ? { side: THREE.DoubleSide } : {});
  const leather = (col, ds = true) => toon(col, { kind: "leather", ...(ds ? { side: THREE.DoubleSide } : {}) });
  const metal = (col, ds = true) => toon(col, { kind: "metal", ...(ds ? { side: THREE.DoubleSide } : {}) });
  const Q = palette(job, c.o.dye || 0);
  // the lower body is wider in the RO proportions: skirts, flaps and belts hung on the hips widen with it
  const HIPS = new THREE.Group(); HIPS.scale.set(1.16, 1, 1.16); J.hips.add(HIPS);
  const GOLD = metal(Q.trim, false), STEEL = metal("#b8c0c8"), STEEL1 = metal("#b8c0c8", false);
  const P = c.prof, [sx, sy, sz] = c.tsc, F = c.female;
  // torso radius at height y (torso space, unscaled)
  const torsoR = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return P[P.length - 1][0]; };
  const onTorso = mesh => { const g = new THREE.Group(); g.scale.set(sx, sy, sz); g.add(mesh); J.spine.add(g); return mesh; };
  // a garment wrapped round the torso between heights y0..y1; gap = half-opening at the front (radians), top/bottom
  const shell = (y0, y1, push, mat, gapTop = 0, gapBot = gapTop, o = {}) => onTorso(part(band((u, v) => {
    const y = lerp(y1, y0, v), gap = lerp(gapTop, gapBot, v), phi = gap + u * (TAU - 2 * gap);
    const r = torsoR(y) + push + (o.flare || 0) * v * v;
    let x = Math.sin(phi) * r, z = Math.cos(phi) * r, yy = y;
    if (F && z > 0) { const k = bustK(x, y); z += 0.085 * k * (1 + push * 4); yy -= 0.01 * k; }
    return [x, yy, z];
  }, 48, 14), mat, 0, 0, 0, o.outline ?? 1.03));
  // a ring band (trim) round the torso at height y
  const torsoTrim = (y, push, mat, gap = 0, w = 0.014) => onTorso(part(band((u, v) => {
    const phi = gap + u * (TAU - 2 * gap), yy = y + (v - 0.5) * w * 2, r = torsoR(y) + push + Math.sin(v * Math.PI) * w * 0.6;
    let x = Math.sin(phi) * r, z = Math.cos(phi) * r;
    if (F && z > 0) z += 0.085 * bustK(x, y) * (1 + push * 4);
    return [x, yy, z];
  }, 48, 4), mat, 0, 0, 0, 0));
  // a skirt / coat tail hanging from the hips: radius r0 -> r1 over y0..y1, front gap, optional hem shape
  const skirt = (y0, y1, r0, r1, mat, gapTop = 0, gapBot = gapTop, hem = null, zs = 0.84) => {
    const m = part(band((u, v) => {
      const gap = lerp(gapTop, gapBot, v), phi = gap + u * (TAU - 2 * gap);
      const vv = hem ? v * (1 - hem(phi)) : v;
      const r = lerp(r0, r1, ease(vv)), y = lerp(y0, y1, vv);
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * zs];
    }, 56, 12), mat, 0, 0, 0, 1.03);
    HIPS.add(m); return m;
  };
  const hipTrim = (y, r, mat, gap = 0, zs = 0.84, w = 0.013) => {
    const m = part(band((u, v) => { const phi = gap + u * (TAU - 2 * gap), rr = r + Math.sin(v * Math.PI) * w * 0.6; return [Math.sin(phi) * rr, y + (v - 0.5) * w * 2, Math.cos(phi) * rr * zs]; }, 56, 4), mat, 0, 0, 0, 0);
    HIPS.add(m); return m;
  };
  const belt = (y, mat, buckle = GOLD, w = 0.03) => {
    torsoTrim(y, 0.012, mat, 0, w);
    const b = onTorso(part(new THREE.SphereGeometry(0.035, 16, 12), buckle, 0, y, torsoR(y) + 0.03, 1.03)); b.scale.set(1.25, 1, 0.45);
  };
  // shoulder dome(s) riding on the arm
  const pauldron = (mat, rim, r = 0.12, layers = 2) => [[J.lSh, -1], [J.rSh, 1]].forEach(([sh, s]) => {
    for (let k = 0; k < layers; k++) {
      const rr = r - k * 0.014, g = new THREE.Group();
      g.position.copy(sh.position).add(new THREE.Vector3(s * (0.01 + k * 0.03), 0.04 - k * 0.055, 0)); g.rotation.z = -s * (0.35 + k * 0.25); g.scale.set(1.12, 0.72, 1.05);
      g.add(part(new THREE.SphereGeometry(rr, 28, 16, 0, TAU, 0, Math.PI * 0.52), mat, 0, 0, 0, 1.03));
      if (rim) { const t = part(new THREE.TorusGeometry(rr * Math.sin(Math.PI * 0.52), 0.014, 8, 36), rim, 0, rr * Math.cos(Math.PI * 0.52), 0, 0); t.rotation.x = Math.PI / 2; g.add(t); }
      J.spine.add(g);
    }
  });
  // flared cuff over the forearm (gauntlet / sleeve cuff)
  const cuffs = (mat, rTop = 0.088, rBot = 0.064, y0 = -0.06, y1 = -0.2, trim = null, which = [J.lEl, J.rEl]) => which.forEach(e => {
    e.add(part(smoothLathe([[rTop, y0], [rTop * 0.92, y0 - 0.025], [lerp(rTop, rBot, 0.6), lerp(y0, y1, 0.6)], [rBot, y1]], 22, 10), mat, 0, 0, 0, 1.03));
    if (trim) { const t = part(new THREE.TorusGeometry(rTop, 0.01, 8, 24), trim, 0, y0, 0, 0); t.rotation.x = Math.PI / 2; e.add(t); }
  });
  const greaves = (mat, rim) => [J.lKn, J.rKn].forEach(k => {
    k.add(part(smoothLathe([[0.118, -0.03], [0.116, -0.1], [0.108, -0.2], [0.104, -0.24]], 22, 10, -1.25, 2.5), mat, 0, 0, 0, 1.03));
    const cop = part(new THREE.SphereGeometry(0.07, 22, 14, 0, TAU, 0, Math.PI * 0.55), STEEL1, 0, 0.01, 0.07, 1.03); cop.rotation.x = Math.PI / 2; cop.scale.set(1, 1, 0.7); k.add(cop);
    if (rim) { const t = part(new THREE.TorusGeometry(0.068, 0.009, 8, 24), rim, 0, 0.01, 0.075, 0); k.add(t); }
  });
  const collar = (mat, h = 0.12, r0 = 0.11, r1 = 0.17, rim = null, span = 0.95) => {
    const ph0 = Math.PI * (1 - span / 2) * 1, len = Math.PI * span;
    const cl = part(smoothLathe([[r1, c.top + h], [lerp(r0, r1, 0.5), c.top + h * 0.5], [r0, c.top - 0.01]], 26, 10, ph0, len), mat, 0, 0, -0.01, 1.03);
    cl.scale.z = 0.92; J.spine.add(cl);
    if (rim) { const t = part(new THREE.TorusGeometry(r1, 0.01, 8, 28, len), rim, 0, c.top + h, -0.01, 0); t.rotation.set(Math.PI / 2, 0, -ph0 + Math.PI / 2 - len); t.rotation.z = Math.PI / 2 - ph0 - len; t.scale.y = 0.92; J.spine.add(t); }
  };
  const capelet = (mat, rim, len = 0.2, r1 = 0.31, gap = 0) => {
    const m = part(band((u, v) => {
      const phi = gap + u * (TAU - 2 * gap), r = lerp(0.085, r1, Math.sin(Math.min(1, v * 1.7) * Math.PI / 2)), y = c.top + 0.03 - len * v - 0.04 * v * v;
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82];
    }, 56, 12), mat, 0, 0, 0, 1.03);
    J.spine.add(m);
    if (rim) { const t = part(band((u, v) => { const phi = gap + u * (TAU - 2 * gap), r = r1 + 0.004 + Math.sin(v * Math.PI) * 0.008; return [Math.sin(phi) * r, c.top + 0.03 - len - 0.04 + (v - 0.5) * 0.03, Math.cos(phi) * r * 0.82]; }, 56, 4), rim, 0, 0, 0, 0); J.spine.add(t); }
    return m;
  };
  const pouch = (x, z, mat, flap) => {
    const p = part(new THREE.SphereGeometry(0.055, 18, 14), mat, x, -0.05, z, 1.04); p.scale.set(0.9, 1.05, 0.6);
    const f = part(new THREE.SphereGeometry(0.057, 18, 10, 0, TAU, 0, Math.PI * 0.45), flap, 0, 0.012, 0, 0); p.add(f);
    HIPS.add(p); return p;
  };
  const scarf = (mat, tails = true) => {
    const s = part(new THREE.TorusGeometry(0.088, 0.04, 14, 28), mat, 0, 0.0, 0.005, 1.03); s.rotation.x = Math.PI / 2 - 0.2; s.scale.set(1, 1, 0.8); J.neck.add(s);
    if (tails) [[0.05, 0.1], [-0.03, -0.12]].forEach(([x, rz], i) => {
      const t = part(limb(0.034, 0.02, 0.32 - i * 0.06, 0.15, 0.4, 14), mat, x, -0.03, -0.1, 1.03);
      t.rotation.set(0.45, 0, rz); t.scale.set(1.5, 1, 0.5); J.neck.add(t);
    });
  };

  switch (job) {
    case "swordsman": {
      // steel cuirass over a blue tunic, layered pauldrons, gorget, leather-and-steel tassets, gauntlets, greaves
      const cuirassY0 = 0.17;
      shell(cuirassY0, 0.5, 0.024, STEEL);
      torsoTrim(0.5, 0.03, GOLD); torsoTrim(cuirassY0, 0.03, GOLD);
      onTorso(part(new THREE.SphereGeometry(0.03, 14, 10), GOLD, 0, 0.38, torsoR(0.38) + 0.03 + (F ? 0.05 : 0), 0)).scale.set(1, 1, 0.5);
      J.neck.add(part(smoothLathe([[0.115, 0.0], [0.1, 0.04], [0.09, 0.07]], 24, 8), STEEL, 0, -0.02, 0, 1.03));   // gorget
      pauldron(STEEL1, GOLD, 0.125, 2);
      belt(0.1, leather(Q.leatherDark, false));
      skirt(0.03, -0.3, 0.215, 0.26, cloth(Q.dark));                                     // tunic skirt
      // tassets: rounded steel-edged leather flaps over the skirt
      [-0.55, 0, 0.55, Math.PI - 0.5, Math.PI + 0.5].forEach((a, i) => {
        const w = i < 3 ? 0.42 : 0.5, fl = part(band((u, v) => {
          const phi = a + (u - 0.5) * w, round = 1 - 0.25 * ((u - 0.5) * 2) ** 2, r = lerp(0.225, 0.27, v) + 0.004, y = lerp(0.02, -0.2 * round, v);
          return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84];
        }, 12, 8), leather(Q.leather), 0, 0, 0, 1.03);
        HIPS.add(fl);
        const rim = part(band((u, v) => { const phi = a + (u - 0.5) * w, round = 1 - 0.25 * ((u - 0.5) * 2) ** 2, r = 0.275, y = -0.2 * round + (v - 0.5) * 0.026; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 12, 2), STEEL, 0, 0, 0, 0);
        HIPS.add(rim);
      });
      cuffs(STEEL, 0.088, 0.066, -0.05, -0.2, GOLD);
      greaves(STEEL, GOLD);
      break;
    }
    case "mage": {
      // long open coat with a high flared collar and gold trim over a cream tunic, shoulder capelet, gem sash
      const coat = cloth(Q.main), coatDark = cloth(Q.dark);
      shell(0.02, 0.53, 0.018, coat, 0.38, 0.62);
      skirt(0.04, -0.74, 0.215, 0.37, coat, 0.62, 0.95);
      // gold trim along both front edges of the coat
      [1, -1].forEach(sd => {
        HIPS.add(part(band((u, v) => { const phi = sd * (lerp(0.62, 0.95, v) + u * 0.06), r = lerp(0.218, 0.373, ease(v)), y = lerp(0.04, -0.74, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0));
        onTorso(part(band((u, v) => { const y = lerp(0.53, 0.02, v), phi = sd * (lerp(0.38, 0.62, v) + u * 0.07), r = torsoR(y) + 0.022; let x = Math.sin(phi) * r, z = Math.cos(phi) * r; if (F && z > 0) z += 0.085 * bustK(x, y) * 1.1; return [x, y, z]; }, 2, 14), GOLD, 0, 0, 0, 0));
      });
      hipTrim(-0.74, 0.373, GOLD, 0.95);
      collar(coatDark, 0.15, 0.11, 0.2, null, 1.05);
      capelet(coatDark, GOLD, 0.16, 0.315, 0.32);
      belt(0.07, cloth(Q.pants, false));
      onTorso(part(new THREE.OctahedronGeometry(0.03, 1), toon("#c070ff", { emissive: "#7a2cff", emissiveIntensity: 1.1 }), 0, 0.07, torsoR(0.07) + 0.045, 0));
      cuffs(coatDark, 0.09, 0.07, -0.13, -0.21, GOLD);
      break;
    }
    case "acolyte": {
      // crimson cassock to the ankles with a white front panel, white capelet with gold trim, gold cross, rope belt
      const red = cloth(Q.main), white = cloth(Q.light);
      skirt(0.04, -0.78, 0.21, 0.33, red);
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 0.42, r = lerp(0.214, 0.335, ease(v)), y = lerp(0.03, -0.78, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 8, 14), white, 0, 0, 0, 0));
      [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (0.21 + u * 0.03), r = lerp(0.216, 0.337, ease(v)), y = lerp(0.03, -0.78, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0)));
      hipTrim(-0.78, 0.334, GOLD);
      capelet(white, GOLD, 0.21, 0.345);
      J.neck.add(part(smoothLathe([[0.1, 0.0], [0.088, 0.035], [0.082, 0.06]], 24, 8), white, 0, -0.02, 0, 1.03));   // white collar
      // gold cross on the chest
      const cz = torsoR(0.3) + 0.03 + (F ? 0.08 : 0);
      onTorso(part(limb(0.016, 0.016, 0.13, 0, 0.5, 12), GOLD, 0, 0.36, cz, 0));
      { const arm = onTorso(part(limb(0.014, 0.014, 0.09, 0, 0.5, 12), GOLD, -0.045, 0.31, cz, 0)); arm.rotation.z = Math.PI / 2; }
      belt(0.05, cloth(Q.accent, false), cloth(Q.accent, false), 0.022);
      [0.06, 0.1].forEach((x, i) => { const t = part(limb(0.014, 0.01, 0.22 - i * 0.04, 0, 0.5, 10), cloth(Q.accent), x, 0.02, 0.17, 0); t.rotation.z = 0.08; HIPS.add(t); });
      cuffs(white, 0.09, 0.075, -0.12, -0.2, GOLD);
      break;
    }
    case "thief": {
      // bare arms with bandage wraps, dark sleeveless top under a short leather vest, big red scarf with long tails,
      // low slung belt with a dagger sheath and pouches, fingerless gloves, shin wraps
      const vest = leather(Q.leather);
      shell(0.17, 0.5, 0.02, vest, 0.5, 0.65);
      [1, -1].forEach(sd => onTorso(part(band((u, v) => { const y = lerp(0.5, 0.17, v), phi = sd * (lerp(0.5, 0.65, v) + u * 0.05), r = torsoR(y) + 0.024; let x = Math.sin(phi) * r, z = Math.cos(phi) * r; if (F && z > 0) z += 0.085 * bustK(x, y) * 1.1; return [x, y, z]; }, 2, 12), metal("#9aa0a8", false), 0, 0, 0, 0)));
      scarf(cloth(Q.accent));
      // slung belt, tilted, with a sheathed dagger at the back and two pouches
      const belt2 = part(new THREE.TorusGeometry(0.225, 0.02, 10, 40), leather("#2a1d17", false), 0, -0.02, 0, 0);
      belt2.rotation.set(Math.PI / 2 + 0.12, 0, 0.15); belt2.scale.set(1, 0.84, 1); HIPS.add(belt2);
      const sheath = part(limb(0.03, 0.016, 0.22, 0, 0.5, 12), leather("#1e1612", false), -0.12, -0.02, -0.17, 1.03); sheath.rotation.set(0.3, 0, 1.2); HIPS.add(sheath);
      pouch(0.2, 0.08, leather("#4a3424", false), leather("#2a1d17", false)); pouch(-0.2, 0.06, leather("#4a3424", false), leather("#2a1d17", false));
      // bandages on the forearms, a band on the upper arm, fingerless gloves
      const wrap = cloth("#d8cfbc");
      [J.lEl, J.rEl].forEach(e => {
        e.add(part(smoothLathe([[0.068, -0.03], [0.07, -0.08], [0.062, -0.15], [0.058, -0.19]], 20, 10), wrap, 0, 0, 0, 1.03));
        e.add(part(new THREE.TorusGeometry(0.056, 0.016, 10, 22), leather("#2a1d17", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2));
      });
      [J.lSh, J.rSh].forEach(s => s.add(part(new THREE.TorusGeometry(0.07, 0.012, 8, 22), leather("#2a1d17", false), 0, -0.12, 0, 0).rotateX(Math.PI / 2)));
      [J.lKn, J.rKn].forEach(k => k.add(part(smoothLathe([[0.108, -0.1], [0.104, -0.16], [0.098, -0.22], [0.094, -0.25]], 20, 10), wrap, 0, 0, 0, 1.03)));
      break;
    }
    case "archer": {
      // green tunic with a laced leather corset, short hooded capelet, tunic skirt with a notched hem,
      // bracer on the bow arm, quiver on the back
      const corset = leather(Q.leather);
      shell(0.06, 0.36, 0.02, corset);
      for (let i = 0; i < 4; i++) [1, -1].forEach(sd => {          // criss-cross lacing at the front
        const y = 0.1 + i * 0.065;
        const l = onTorso(part(limb(0.006, 0.006, 0.07, 0, 0.5, 6), cloth("#e8d8b0", false), 0, y + 0.03, torsoR(y) + 0.028 + (F ? 0.06 * bustK(0.04, y) : 0), 0)); l.rotation.z = sd * 0.9;
      });
      torsoTrim(0.36, 0.026, leather("#4a2e1a", false), 0, 0.01); torsoTrim(0.06, 0.026, leather("#4a2e1a", false), 0, 0.01);
      capelet(cloth(Q.dark), leather(Q.leatherDark, false), 0.2, 0.34);
      // hood resting behind the neck
      const hood = part(new THREE.SphereGeometry(0.14, 24, 16, 0, TAU, 0, Math.PI * 0.6), cloth(Q.dark), 0, c.top - 0.02, -0.12, 1.03);
      hood.rotation.x = -2.2; hood.scale.set(1.05, 0.8, 0.7); J.spine.add(hood);
      skirt(0.03, -0.28, 0.215, 0.27, cloth(Q.main), 0, 0, phi => 0.25 * Math.max(0, Math.cos(phi * 6)) ** 4);
      cuffs(leather("#5a3a22"), 0.084, 0.066, -0.06, -0.2, null, [J.lEl]);
      J.rEl.add(part(new THREE.TorusGeometry(0.058, 0.016, 10, 22), leather("#5a3a22", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2));
      // quiver with fletched arrows and a strap across the chest
      const q = new THREE.Group();
      q.add(part(limb(0.06, 0.05, 0.42, 0.04, 0.5, 18), leather("#6a4426", false), 0, 0.21, 0, 1.03));
      q.add(part(new THREE.TorusGeometry(0.062, 0.01, 8, 22), GOLD, 0, 0.2, 0, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 5; i++) {
        const ax = Math.cos(i * 1.3) * 0.025, az = Math.sin(i * 1.3) * 0.025;
        q.add(part(limb(0.005, 0.005, 0.2, 0, 0.5, 6), toon("#c9a35a"), ax, 0.42, az, 0));
        const f = part(new THREE.SphereGeometry(0.03, 10, 8), cloth(i % 2 ? "#e8443a" : "#f2efe6", false), ax, 0.4, az, 0); f.scale.set(0.15, 1.2, 1); f.rotation.y = i; q.add(f);
      }
      q.position.set(0.08, 0.15, -0.2); q.rotation.set(0.15, 0, -0.45); J.spine.add(q);
      { const s = onTorso(part(new THREE.TorusGeometry(0.23, 0.012, 8, 40), leather("#4a2e1a", false), 0, 0.3, 0, 0)); s.rotation.set(0.05, 0, -0.8); s.scale.set(1, 1, 0.95); }
      belt(0.02, leather("#4a2e1a", false));
      pouch(-0.2, 0.06, leather("#6a4426", false), leather("#4a2e1a", false));
      break;
    }
    case "merchant": {
      // cream shirt with rolled sleeves, open leather waistcoat, long work apron, kerchief, wide belt with coin pouches
      const vest = leather(Q.main);
      shell(0.1, 0.52, 0.02, vest, 0.42, 0.55);
      [0.18, 0.28, 0.38].forEach(y => [1, -1].forEach(sd => onTorso(part(new THREE.SphereGeometry(0.012, 10, 8), GOLD, Math.sin(sd * 0.58) * (torsoR(y) + 0.024), y, Math.cos(0.58) * (torsoR(y) + 0.024), 0))));
      // apron: a long front panel from the waist to the knees, with a pocket
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 1.6, r = lerp(0.222, 0.25, v) + 0.006, y = lerp(0.06, -0.5, v) - 0.04 * ((u - 0.5) * 2) ** 2 * v; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.86]; }, 20, 12), leather(Q.leather), 0, 0, 0, 1.03));
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 0.7, r = lerp(0.235, 0.245, v) + 0.016, y = lerp(-0.12, -0.26, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.86]; }, 10, 6), leather("#5a3c22"), 0, 0, 0, 1.02));
      scarf(cloth(Q.accent), false);
      { const knot = part(new THREE.ConeGeometry(0.05, 0.09, 16), cloth(Q.accent), 0, -0.06, 0.1, 1.03); knot.rotation.x = Math.PI; knot.scale.z = 0.4; J.neck.add(knot); }
      belt(0.04, leather("#3a2414", false), GOLD, 0.034);
      pouch(0.21, 0.04, toon("#c9a35a", { kind: "leather" }), leather("#7a1f1f", false)); pouch(-0.21, 0.04, toon("#c9a35a", { kind: "leather" }), leather("#7a1f1f", false));
      cuffs(cloth(shade(Q.light, 0.92)), 0.088, 0.08, 0.0, -0.05);                                    // rolled-up sleeves at the elbow
      [J.lEl, J.rEl].forEach(e => e.add(part(new THREE.TorusGeometry(0.06, 0.017, 10, 22), leather("#5a3c22", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2)));
      break;
    }
  }
}
