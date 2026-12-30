// Detailed hands: a palm with knuckles, four fingers of three joints each and a two-joint thumb, built in two poses
// (open and relaxed, and a closed fist for holding things). Each pose is baked into one mesh per material, so a
// hand with 17 pieces still costs only a couple of draws.
import * as THREE from "./lib/three.min.js";
const geoCache = new Map();
const cap = (r, len) => {                       // a capsule hanging down from its top end
  const k = r.toFixed(4) + ":" + len.toFixed(4);
  if (!geoCache.has(k)) { const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10); g.translate(0, -len / 2, 0); geoCache.set(k, g); }
  return geoCache.get(k);
};
const ball = (r) => { const k = "b" + r.toFixed(4); if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(r, 14, 10)); return geoCache.get(k); };
// fingers: index, middle, ring, little: where they sit across the palm (z, + = thumb side), length, thickness
const FINGERS = [[0.027, 0.058, 0.0088], [0.0092, 0.064, 0.0091], [-0.0088, 0.06, 0.0086], [-0.025, 0.047, 0.0078]];
const SEG = [0.44, 0.31, 0.25];
// pose: curl per joint (radians) for the fingers, spread, thumb (forward, towards the palm, curl to the palm, curl backwards over the fingers)
const POSES = {
  open: { curl: [[0.12, 0.22, 0.16], [0.14, 0.26, 0.18], [0.18, 0.3, 0.2], [0.24, 0.34, 0.22]], spread: 0.06, thumb: [0.32, 0.3, 0.3, 0] },
  fist: { curl: [[1.45, 1.6, 1.0], [1.5, 1.65, 1.05], [1.55, 1.65, 1.05], [1.6, 1.6, 1.0]], spread: 0, thumb: [0.2, 1.2, 0, 0.9] },
};
function bake(root, mats) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), parts = new Map(), out = new THREE.Group();
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material).push(g);
  });
  for (const [m, list] of parts) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
    for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; out.add(mesh);
  }
  return out;
}
// side: -1 left, 1 right. palmM: palm and back of the hand; fingerM: fingers (skin for fingerless gloves); nailM: nails or null (gloved)
export function makeHand(side, pose, palmM, fingerM, nailM, female) {
  const P = POSES[pose], k = female ? 0.9 : 1, inn = -side;       // inn: the palm side, towards the body
  const root = new THREE.Group();
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); parent.add(me); return me; };
  // palm: a flattened rounded block, a little thicker at the heel of the hand
  const palm = add(root, ball(0.04 * k), palmM, 0, -0.036 * k, 0.001); palm.scale.set(0.5, 1.02, 0.95);
  const heel = add(root, ball(0.03 * k), palmM, inn * 0.006, -0.02 * k, -0.006); heel.scale.set(0.7, 0.9, 1.05);
  // fingers
  FINGERS.forEach(([z, len, r], i) => {
    const base = new THREE.Group(); base.position.set(0, -0.072 * k, z * k); root.add(base);
    base.rotation.x = (i - 1.5) * P.spread;                         // spread apart a little when open
    add(base, ball(r * 1.15 * k), palmM, -inn * 0.007, 0.006, 0);  // knuckle on the back of the hand
    let joint = base;
    SEG.forEach((f, j) => {
      const g = new THREE.Group(); g.rotation.z = inn * P.curl[i][j]; joint.add(g);
      const rr = r * k * (1 - j * 0.1), L = len * k * f;
      add(g, cap(rr, L + rr), fingerM);
      if (j === 2 && nailM) { const nl = add(g, ball(rr * 0.75), nailM, -inn * rr * 0.55, -L * 0.62, 0); nl.scale.set(0.35, 1.1, 0.85); }
      const nx = new THREE.Group(); nx.position.y = -L; g.add(nx); joint = nx;
    });
  });
  // thumb: from the side of the palm towards the front, two joints, crossing over the fingers in a fist
  const tb = new THREE.Group(); tb.position.set(inn * 0.012, -0.03 * k, 0.034 * k); root.add(tb);
  tb.rotation.set(-P.thumb[0], 0, inn * P.thumb[1]);
  add(tb, ball(0.019 * k), palmM, 0, -0.006, 0).scale.set(0.8, 1.2, 0.9);   // the thumb's fleshy base
  let tj = tb;
  [[0.03, 0.011], [0.027, 0.0102]].forEach(([L, r], j) => {
    const g = new THREE.Group(); g.position.y = j ? 0 : -0.012 * k; g.rotation.z = inn * P.thumb[2] * (j ? 1 : 0.5); g.rotation.x = P.thumb[3] * (j ? 1 : 0.6); tj.add(g);
    add(g, cap(r * k, (L + r) * k), fingerM);
    if (j === 1 && nailM) { const nl = add(g, ball(r * k * 0.72), nailM, 0, -L * k * 0.62, r * k * 0.5); nl.scale.set(0.85, 1.1, 0.35); }
    const nx = new THREE.Group(); nx.position.y = -L * k; g.add(nx); tj = nx;
  });
  return bake(root);
}
