// Weapons built from painted 2D artwork: the outline of each painting is extruded into a solid with a little
// thickness and a soft bevel, and the painting itself is wrapped onto both faces. So the 3D weapon in the
// character's hand looks exactly like its icon (that is how Ragnarok's weapons read too).
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import ART from "./art_weapons.json";
export { ART };
const BLADE = new Set(["sword", "dagger", "golok"]);                  // wedge-shaped blades
const THICK = { knuckle: 0.05, claw: 0.03, lute: 0.06, pouch: 0.05, hammer: 0.05, golok: 0.034, spear: 0.042, bow: 0.04, sword: 0.03, dagger: 0.026, staff: 0.045, axe: 0.04, mace: 0.05 };
const loader = new THREE.TextureLoader(), geoCache = new Map(), matCache = new Map();
// the bow's main colour: the most common colour among the painting's solid pixels, for the walls between the two painted faces
export function mainColour(img, out, keep) {
  const c = document.createElement("canvas"), W = c.width = 96, H = c.height = Math.max(1, Math.round(96 * img.height / img.width));
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, n = new Map();
  const ok = i => d[i + 3] > 200 && (!keep || keep(((i >> 2) % W + 0.5) / W, (Math.floor((i >> 2) / W) + 0.5) / H));
  for (let i = 0; i < d.length; i += 4) if (ok(i)) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; n.set(k, (n.get(k) || 0) + 1); }
  let best = 0, bk = -1; for (const [k, v] of n) if (v > best) { best = v; bk = k; }
  if (bk < 0) return false;
  let r = 0, g = 0, b = 0, m = 0;                                          // average the pixels inside the winning colour bucket
  for (let i = 0; i < d.length; i += 4) if (ok(i) && ((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4) === bk) { r += d[i]; g += d[i + 1]; b += d[i + 2]; m++; }
  out.setRGB(r / m / 255, g / m / 255, b / m / 255, THREE.SRGBColorSpace);
  return true;
}
function material(id) {
  if (!matCache.has(id) && ART[id].kind === "bow") {
    const side = new THREE.MeshToonMaterial({ color: "#b08840", gradientMap: SOFT, side: THREE.DoubleSide });
    const t = loader.load("art/weapons/" + id + ".png", tx => mainColour(tx.image, side.color));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    matCache.set(id, [new THREE.MeshToonMaterial({ map: t, gradientMap: SOFT, alphaTest: 0.35, side: THREE.DoubleSide }), side]);
  }
  if (!matCache.has(id)) {
    // every other weapon: the walls between the painted faces are solid, in the painting's main colour;
    // bladed ones split it, blade walls in the blade's main colour and handle walls in the handle's
    const wall = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: SOFT, side: THREE.DoubleSide });
    const t = loader.load("art/weapons/" + id + ".png", tx => {
      const g = geometry(id), U = g.userData, cb = new THREE.Color("#b8bcc2"), ch = new THREE.Color("#6a4a2a");
      if (U.xg === undefined) { mainColour(tx.image, cb); ch.copy(cb); }
      else { mainColour(tx.image, cb, (u, v) => U.along(u, v) > U.xg); mainColour(tx.image, ch, (u, v) => U.along(u, v) <= U.xg); }
      const c = g.attributes.color, p = g.attributes.position, xg = U.xg ?? -1e9;
      for (let i = 0; i < c.count; i++) { const k = U.x0[i] > xg ? cb : ch; c.setXYZ(i, k.r, k.g, k.b); }
      c.needsUpdate = true;
    });
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    matCache.set(id, [new THREE.MeshToonMaterial({ map: t, gradientMap: SOFT, alphaTest: 0.35, side: THREE.DoubleSide }), wall]);
  }
  return matCache.get(id);
}
function geometry(id) {
  if (geoCache.has(id)) return geoCache.get(id);
  const A = ART[id], w = A.w, h = A.h, G = [A.grip[0] * w, A.grip[1] * h];
  // bows: some paintings were measured tip-to-tip the other way round, which turned the bow back to front; make them all run the same way
  const ax = A.kind === "bow" && A.axis[1] > 0 ? [-A.axis[0], -A.axis[1]] : A.axis, bx = [-ax[1], ax[0]];
  const s = A.len / (A.span[1] - A.span[0]);                               // pixels -> metres
  const toLocal = ([u, v]) => { const dx = u * w - G[0], dy = v * h - G[1]; return [(dx * ax[0] + dy * ax[1]) * s, -(dx * bx[0] + dy * bx[1]) * s]; };
  const shape = new THREE.Shape(A.pts.map(p => new THREE.Vector2(...toLocal(p))));
  const t = (THICK[A.kind] || 0.035) * (A.kind === "bow" ? 0.75 : 1);
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: true, bevelThickness: t * 0.25, bevelSize: A.kind === "bow" ? 0.004 : 0, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -t / 2);
  // every vertex takes the painting's colour at its own spot (faces get the art, edges continue its border)
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const al = p.getX(i) / s, ac = -p.getY(i) / s;
    const px = G[0] + al * ax[0] + ac * bx[0], py = G[1] + al * ax[1] + ac * bx[1];
    uv.setXY(i, px / w, 1 - py / h);
  }
  if (BLADE.has(A.kind)) {
    // a blade is a wedge: full thickness along its back (the spine), narrowing to a line at the cutting edge;
    // the straighter of the two outlines is taken as the spine. The handle and guard keep their full thickness.
    const L = A.pts.map(toLocal), n = L.length;
    const ext = x => { let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
      return [lo, hi]; };
    let x1 = -Infinity; for (const q of L) x1 = Math.max(x1, q[0]);
    let xg = 0, wg = 0;                                                     // the guard: the widest spot in the first 45%
    for (let x = 0; x < x1 * 0.45; x += x1 / 200) { const [lo, hi] = ext(x); if (hi - lo > wg) { wg = hi - lo; xg = x; } }
    xg += 0.015;
    const line = side => { const P = []; for (let k = 1; k < 20; k++) { const x = xg + (x1 - xg) * k / 20, e = ext(x); if (isFinite(e[0])) P.push([x, e[side]]); }
      const m = P.length, mx = P.reduce((a, q) => a + q[0], 0) / m, my = P.reduce((a, q) => a + q[1], 0) / m;
      let sxy = 0, sxx = 0; for (const q of P) { sxy += (q[0] - mx) * (q[1] - my); sxx += (q[0] - mx) ** 2; } const b = sxy / sxx;
      return P.reduce((a, q) => a + (q[1] - my - b * (q[0] - mx)) ** 2, 0) / m; };
    const rLo = line(0), rHi = line(1), mode = rHi <= rLo ? 1 : 0;   // the straighter side is the spine
    const x0 = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i); x0[i] = x;
      if (x <= xg) continue;
      const [lo, hi] = ext(Math.min(x, x1 - 1e-4)); if (!isFinite(lo) || hi - lo < 1e-4) { p.setZ(i, p.getZ(i) * 0.08); continue; }
      const r = Math.min(1, Math.max(0, (y - lo) / (hi - lo)));
      let f = mode === 1 ? r : mode === 0 ? 1 - r : 1 - Math.abs(2 * r - 1);
      f = Math.max(0.08, f); f = f + (1 - f) * Math.max(0, 1 - (x - xg) / 0.03);       // eases in just past the guard
      p.setZ(i, p.getZ(i) * f);
    }
    g.userData = { xg, x0, along: (u, v) => ((u * w - G[0]) * ax[0] + (v * h - G[1]) * ax[1]) * s };
  }
  if (A.kind !== "bow") {
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(0.7), 3));
    if (!g.userData.x0) { const x0 = new Float32Array(p.count); for (let i = 0; i < p.count; i++) x0[i] = p.getX(i); g.userData = { x0 }; }
  }
  if (A.kind === "bow") {
    // a bow is a wedge seen from above: full thickness at the grip, narrowing to nothing at the string,
    // so both painted faces meet in one line where the string is
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const yS = Math.abs(y0) > Math.abs(y1) ? y0 : y1;                     // the string is the side farthest from the grip
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * Math.min(1, Math.max(0.04, (p.getY(i) - yS) / (0 - yS))));
    g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); }   // bows stand upright in the hand, seen from the side: length along +y
  else g.rotateY(-Math.PI / 2);                                         // length along +z (forward from the fist), blade face sideways
  g.computeVertexNormals();
  geoCache.set(id, g);
  return g;
}
export function artWeapon(id) {
  const m = new THREE.Mesh(geometry(id), material(id));
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}
