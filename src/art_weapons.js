// Weapons built from painted 2D artwork: the outline of each painting is extruded into a solid with a little
// thickness and a soft bevel, and the painting itself is wrapped onto both faces. So the 3D weapon in the
// character's hand looks exactly like its icon (that is how Ragnarok's weapons read too).
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import ART from "./art_weapons.json";
export { ART };
const THICK = { knuckle: 0.05, claw: 0.03, lute: 0.06, pouch: 0.05, hammer: 0.05, golok: 0.034, spear: 0.042, bow: 0.04, sword: 0.03, dagger: 0.026, staff: 0.045, axe: 0.04, mace: 0.05 };
const loader = new THREE.TextureLoader(), geoCache = new Map(), matCache = new Map();
// the bow's main colour: the most common colour among the painting's solid pixels, for the walls between the two painted faces
function mainColour(img, out) {
  const c = document.createElement("canvas"), W = c.width = 96, H = c.height = Math.max(1, Math.round(96 * img.height / img.width));
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, n = new Map();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; n.set(k, (n.get(k) || 0) + 1); }
  let best = 0, bk = -1; for (const [k, v] of n) if (v > best) { best = v; bk = k; }
  if (bk < 0) return;
  let r = 0, g = 0, b = 0, m = 0;                                          // average the pixels inside the winning colour bucket
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && ((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4) === bk) { r += d[i]; g += d[i + 1]; b += d[i + 2]; m++; }
  out.color.setRGB(r / m / 255, g / m / 255, b / m / 255, THREE.SRGBColorSpace);
}
function material(id) {
  if (!matCache.has(id) && ART[id].kind === "bow") {
    const side = new THREE.MeshToonMaterial({ color: "#b08840", gradientMap: SOFT, side: THREE.DoubleSide });
    const t = loader.load("art/weapons/" + id + ".png", tx => mainColour(tx.image, side));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    matCache.set(id, [new THREE.MeshToonMaterial({ map: t, gradientMap: SOFT, alphaTest: 0.35, side: THREE.DoubleSide }), side]);
  }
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
  const t = (THICK[A.kind] || 0.035) * (A.kind === "bow" ? 0.75 : 1);
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: true, bevelThickness: t * 0.25, bevelSize: 0.004, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -t / 2);
  // every vertex takes the painting's colour at its own spot (faces get the art, edges continue its border)
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const al = p.getX(i) / s, ac = -p.getY(i) / s;
    const px = G[0] + al * ax[0] + ac * bx[0], py = G[1] + al * ax[1] + ac * bx[1];
    uv.setXY(i, px / w, 1 - py / h);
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
