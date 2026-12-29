// Weapons built from painted 2D artwork: the outline of each painting is extruded into a solid with a little
// thickness and a soft bevel, and the painting itself is wrapped onto both faces. So the 3D weapon in the
// character's hand looks exactly like its icon (that is how Ragnarok's weapons read too).
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import ART from "./art_weapons.json";
export { ART };
const THICK = { knuckle: 0.05, claw: 0.03, lute: 0.06, pouch: 0.05, hammer: 0.05, golok: 0.034, spear: 0.042, bow: 0.04, sword: 0.03, dagger: 0.026, staff: 0.045, axe: 0.04, mace: 0.05 };
const loader = new THREE.TextureLoader(), geoCache = new Map(), matCache = new Map();
function material(id) {
  if (!matCache.has(id)) {
    const t = loader.load("art/weapons/" + id + ".png");
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    matCache.set(id, new THREE.MeshToonMaterial({ map: t, gradientMap: SOFT, alphaTest: 0.35, side: THREE.DoubleSide }));
  }
  return matCache.get(id);
}
function geometry(id) {
  if (geoCache.has(id)) return geoCache.get(id);
  const A = ART[id], w = A.w, h = A.h, G = [A.grip[0] * w, A.grip[1] * h], ax = A.axis, bx = [-ax[1], ax[0]];
  const s = A.len / (A.span[1] - A.span[0]);                               // pixels -> metres
  const toLocal = ([u, v]) => { const dx = u * w - G[0], dy = v * h - G[1]; return [(dx * ax[0] + dy * ax[1]) * s, -(dx * bx[0] + dy * bx[1]) * s]; };
  const shape = new THREE.Shape(A.pts.map(p => new THREE.Vector2(...toLocal(p))));
  const t = THICK[A.kind] || 0.035;
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: true, bevelThickness: t * 0.25, bevelSize: 0.004, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -t / 2);
  // every vertex takes the painting's colour at its own spot (faces get the art, edges continue its border)
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const al = p.getX(i) / s, ac = -p.getY(i) / s;
    const px = G[0] + al * ax[0] + ac * bx[0], py = G[1] + al * ax[1] + ac * bx[1];
    uv.setXY(i, px / w, 1 - py / h);
  }
  if (A.kind === "bow") { g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); }   // bows stand upright in the hand, seen from the side: length along +y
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
