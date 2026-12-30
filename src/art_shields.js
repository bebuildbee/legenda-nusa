// Shields built from their icon painting: the painting on a gently bulging front, a plain back in the
// shield's main colour with an arm strap, and solid walls around the outline in the same colour.
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import { mainColour } from "./art_weapons.js";
import SH from "./art_shields.json";
export { SH as SHIELD_ART };
const SIZE = { tameng_garuda: 0.5, tameng_ksatria: 0.54, tameng_tempurung: 0.5 };   // height in metres (others 0.46)
const T = 0.035, BULGE = 0.045, loader = new THREE.TextureLoader(), cache = new Map();
function parts(id) {
  if (cache.has(id)) return cache.get(id);
  const A = SH[id], [bx, by, bw, bh] = A.box, cx = bx + bw / 2, cy = by + bh / 2;
  const size = SIZE[id] || 0.46, s = size / Math.max(bw, bh), R = size / 2;
  const toL = (u, v) => [(u - cx) * s, -(v - cy) * s];
  const bulge = (x, y) => BULGE * Math.max(0, 1 - (x * x + y * y) / (R * R));
  const wallC = new THREE.Color("#8a6a40");
  const front = new THREE.MeshToonMaterial({ gradientMap: SOFT, alphaTest: 0.35, side: THREE.FrontSide });
  const back = new THREE.MeshToonMaterial({ color: wallC, gradientMap: SOFT, side: THREE.DoubleSide });
  const wall = new THREE.MeshToonMaterial({ color: wallC, gradientMap: SOFT, side: THREE.DoubleSide });
  const strap = new THREE.MeshToonMaterial({ color: "#4a3020", gradientMap: SOFT });
  loader.load("art/icons/" + id + ".png", tx => {
    tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; front.map = tx; front.needsUpdate = true;
    mainColour(tx.image, wallC); wall.color.copy(wallC); back.color.copy(wallC).multiplyScalar(0.8);

  });
  // front and back: fine grids covering the icon, curved, cut to the outline by the painting's transparency
  const face = (z0, k, flip) => {
    const g = new THREE.PlaneGeometry(1, 1, 28, 28), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = bx + (p.getX(i) + 0.5) * bw, v = by + (0.5 - p.getY(i)) * bh, [x, y] = toL(u, v);
      p.setXYZ(i, x, y, z0 + bulge(x, y) * k); uv.setXY(i, u, 1 - v);
    }
    if (flip) g.scale(1, 1, 1), g.index.array.reverse();
    g.computeVertexNormals(); return g;
  };
  // walls: the outline extruded between the back and the front edge
  const L = A.pts.map(([u, v]) => toL(u, v)), n = L.length, pos = [];
  for (let i = 0; i < n; i++) {
    const [x1, y1] = L[i], [x2, y2] = L[(i + 1) % n];
    const f1 = T / 2 + bulge(x1, y1), f2 = T / 2 + bulge(x2, y2), b1 = -T / 2, b2 = -T / 2;
    pos.push(x1, y1, b1, x2, y2, b2, x2, y2, f2, x1, y1, b1, x2, y2, f2, x1, y1, f1);
  }
  // the back: one solid flat piece filling the whole outline, nothing see-through
  const backFace = () => { const g = new THREE.ShapeGeometry(new THREE.Shape(L.map(q => new THREE.Vector2(q[0], q[1])))); g.translate(0, 0, -T / 2); g.computeVertexNormals(); return g; };
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.computeVertexNormals();
  const r = { front: [face(T / 2, 1, false), front], back: [backFace(), back], wall: [wg, wall], strap: [new THREE.BoxGeometry(size * 0.55, 0.05, 0.02), strap], backZ: -T / 2 };
  cache.set(id, r); return r;
}
export function artShield(id) {
  const P = parts(id), g = new THREE.Group();
  for (const k of ["front", "back", "wall"]) { const m = new THREE.Mesh(...P[k]); m.castShadow = true; g.add(m); }
  const st = new THREE.Mesh(...P.strap); st.position.z = P.backZ - 0.012; g.add(st);
  return g;
}
