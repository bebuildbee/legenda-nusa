// Headgear made from the icon paintings: masks carry the painting on a face-shaped curved shell with a solid
// back and solid edges; wraps like the blangkon take the batik pattern from their icon and repeat it.
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import { mainColour } from "./art_weapons.js";
import SH from "./art_shields.json";
const loader = new THREE.TextureLoader(), mcache = new Map(), pcache = new Map();
// mask layout, in head radii: height, centre height, and how far it sits in front of the head centre
export const MASKS = { barong_mask: ["topeng_barong", 2.15, -0.12], kala_mask: ["topeng_kala", 2.0, -0.05], panji_mask: ["topeng_panji", 1.75, 0.0],
                       fox_mask: ["masker_rubah", 1.7, 0.05], cloth_mask: ["masker_kain", 1.15, -0.5] };
const T = 0.022;
function maskParts(kind, r) {
  const key = kind + r.toFixed(3); if (mcache.has(key)) return mcache.get(key);
  const [id, hgt, yc] = MASKS[kind], A = SH[id], [bx, by, bw, bh] = A.box, cx = bx + bw / 2, cy = by + bh / 2;
  const s = hgt * r / bh, toL = (u, v) => [(u - cx) * s, -(v - cy) * s + yc * r];
  const z0 = r * 1.04, curve = (x, y) => z0 - x * x / (2 * r * 1.15) - (y - yc * r) ** 2 / (2 * r * 2.6);   // wraps round the face
  const col = new THREE.Color("#8a6a40");
  const front = new THREE.MeshToonMaterial({ gradientMap: SOFT, alphaTest: 0.35 });
  const back = new THREE.MeshToonMaterial({ color: col, gradientMap: SOFT, side: THREE.DoubleSide });
  const wall = new THREE.MeshToonMaterial({ color: col, gradientMap: SOFT, side: THREE.DoubleSide });
  loader.load("art/icons/" + id + ".png", tx => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; front.map = tx; front.needsUpdate = true;
    mainColour(tx.image, col); wall.color.copy(col); back.color.copy(col).multiplyScalar(0.75); });
  const g = new THREE.PlaneGeometry(1, 1, 24, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = bx + (p.getX(i) + 0.5) * bw, v = by + (0.5 - p.getY(i)) * bh, [x, y] = toL(u, v); p.setXYZ(i, x, y, curve(x, y)); uv.setXY(i, u, 1 - v); }
  g.computeVertexNormals();
  const L = A.pts.map(([u, v]) => toL(u, v));
  const bg = new THREE.ShapeGeometry(new THREE.Shape(L.map(q => new THREE.Vector2(q[0], q[1])))), bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) bp.setZ(i, curve(bp.getX(i), bp.getY(i)) - T);
  bg.computeVertexNormals();
  const pos = [], n = L.length;
  for (let i = 0; i < n; i++) { const [x1, y1] = L[i], [x2, y2] = L[(i + 1) % n], f1 = curve(x1, y1), f2 = curve(x2, y2);
    pos.push(x1, y1, f1 - T, x2, y2, f2 - T, x2, y2, f2, x1, y1, f1 - T, x2, y2, f2, x1, y1, f1); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); wg.computeVertexNormals();
  const r0 = [[g, front], [bg, back], [wg, wall]]; mcache.set(key, r0); return r0;
}
export function artMask(head, kind, r) {
  for (const [geo, mat] of maskParts(kind, r)) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; head.add(m); }
}
// a repeating pattern cut from the middle of an icon (crop = [x, y, w, h] as fractions of the icon)
export function patternMat(id, crop, rep = [3, 1]) {
  const key = id + crop + rep; if (pcache.has(key)) return pcache.get(key);
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: SOFT });
  const img = new Image(); img.onload = () => {
    const c = document.createElement("canvas"), W = img.width, H = img.height; c.width = Math.round(crop[2] * W); c.height = Math.round(crop[3] * H);
    c.getContext("2d").drawImage(img, crop[0] * W, crop[1] * H, c.width, c.height, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(...rep);
    m.map = t; m.needsUpdate = true;
  };
  img.src = "art/icons/" + id + ".png"; pcache.set(key, m); return m;
}
