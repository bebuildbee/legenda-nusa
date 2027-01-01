// Detailed environment props: trees, palms, bushes, mossy rocks, grass, flowers, fences.
// Every prop is merged into one vertex-coloured mesh so a whole forest stays cheap to draw.
import * as THREE from "./lib/three.min.js";

const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
const vcMatSmooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
const vcMatLeaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, flatShading: true, side: THREE.DoubleSide });

// small deterministic noise so shapes look hand-made but stay stable
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + rnd() * (b - a);
export const reseed = s => (seed = Math.max(1, Math.floor(s * 9973) % 2147483646));
export const getSeed = () => seed, setSeed = v => (seed = v);

const col = new THREE.Color();
// collects parts (geometry + colour [+ colour function]) and merges them into one geometry
class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  add(geo, color, m = null, colorFn = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    const base = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (colorFn) colorFn(col.copy(base), p.getX(i), p.getY(i), p.getZ(i), n.getY(i));
      else col.copy(base);
      this.col.push(col.r, col.g, col.b);
    }
    g.dispose();
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(material = vcMat, shadow = true) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = shadow; m.receiveShadow = true;
    return m;
  }
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// lumpy blob (foliage, bushes, rocks)
function lumpy(r, detail, amount) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position, v = new THREE.Vector3();
  const s1 = rr(0, 9), s2 = rr(0, 9);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + amount * (Math.sin(v.x * 3.1 + s1) * Math.cos(v.z * 2.7 + s2) + Math.sin(v.y * 4.3 + s1) * 0.5);
    v.multiplyScalar(n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
// a jittered colour so leaves and rocks are not one flat tone
const jitter = (amt, topLight = 0) => (c, x, y, z, ny) => {
  const k = 1 + (rnd() - 0.5) * amt + ny * topLight;
  c.multiplyScalar(k);
};

// ---------------------------------------------------------------------
// broadleaf tree: bent trunk, branches, clustered lumpy crowns, roots
// ---------------------------------------------------------------------
// o: { greens: [...], bark, dead, flat (acacia), stilts (mangrove), flowers }
export function tree(s = 1, o = {}) {
  const b = new Builder();
  const bark = o.bark || "#6a4b2f", barkDark = o.barkDark || "#4e3622";
  const h = 2.6 * s * (o.tall || 1);
  let x = 0, z = 0, y = 0;
  const lean = rr(-0.25, 0.25), leanZ = rr(-0.25, 0.25);
  for (let i = 0; i < 4; i++) {                 // trunk in 4 tapered, slightly bent segments
    const r0 = (0.36 - i * 0.06) * s, r1 = (0.3 - i * 0.06) * s, seg = h / 4;
    const nx = x + lean * seg * 0.4, nz = z + leanZ * seg * 0.4;
    const cyl = new THREE.CylinderGeometry(r1, r0, seg * 1.05, o.lo ? 6 : 9, o.lo ? 1 : 2);
    const dir = new THREE.Vector3(nx - x, seg, nz - z).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    b.add(cyl, i % 2 ? bark : barkDark, new THREE.Matrix4().compose(new THREE.Vector3((x + nx) / 2, y + seg / 2, (z + nz) / 2), q, new THREE.Vector3(1, 1, 1)), jitter(0.25));
    x = nx; z = nz; y += seg;
  }
  for (let i = 0; i < (o.lo ? 0 : o.stilts ? 8 : 5); i++) {  // roots (none on the light far version) (mangroves stand on arching stilt roots)
    const a = (i / (o.stilts ? 8 : 5)) * Math.PI * 2 + rr(0, 0.5);
    if (o.stilts) b.add(new THREE.TorusGeometry(0.6 * s, 0.05 * s, 5, 10, Math.PI), barkDark, M4(Math.cos(a) * 0.5 * s, 0, Math.sin(a) * 0.5 * s, 0, -a, 0));
    else b.add(new THREE.ConeGeometry(0.16 * s, 0.9 * s, 5), barkDark, M4(Math.cos(a) * 0.32 * s, 0.12 * s, Math.sin(a) * 0.32 * s, Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25));
  }
  const crowns = [];
  for (let i = 0; i < 3; i++) {                 // branches
    const a = (i / 3) * Math.PI * 2 + rr(0, 1), len = rr(0.9, 1.3) * s;
    const by = y - rr(0.2, 0.9) * s;
    const ex = x + Math.cos(a) * len, ez = z + Math.sin(a) * len, ey = by + len * 0.7;
    const dir = new THREE.Vector3(ex - x, ey - by, ez - z);
    const L = dir.length(); dir.normalize();
    b.add(new THREE.CylinderGeometry(0.07 * s, 0.13 * s, L, o.lo ? 4 : 6),
      bark, new THREE.Matrix4().compose(new THREE.Vector3((x + ex) / 2, (by + ey) / 2, (z + ez) / 2),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1)));
    crowns.push([ex, ey + 0.2 * s, ez, rr(0.85, 1.1)]);
  }
  crowns.push([x, y + 0.9 * s, z, 1.35], [x + rr(-0.4, 0.4) * s, y + 1.7 * s, z + rr(-0.4, 0.4) * s, 1.0]);
  const greens = o.greens || ["#3f7f34", "#4c8f3c", "#5a9e45", "#356d2e"];
  if (o.dead) { const g0 = new THREE.Group(); g0.add(b.mesh()); { const _o = g0; _o.userData.block = true; return _o; } }
  if (o.flowers) crowns.forEach(([cx, cy, cz, r]) => { for (let k = 0; k < 6; k++) b.add(new THREE.IcosahedronGeometry(0.12 * s, 0), o.flowers, M4(cx + rr(-1, 1) * r * s, cy + rr(0, 0.8) * r * s, cz + rr(-1, 1) * r * s)); });
  crowns.forEach(([cx, cy, cz, r], i) => {
    const leaf = lumpy(r * s, o.lo ? 1 : 2, 0.16);
    b.add(leaf, greens[i % greens.length], M4(cx, cy + (o.flat ? 0.4 * s : 0), cz, 0, rr(0, 6), 0, o.flat ? 1.5 : 1, o.flat ? 0.4 : rr(0.8, 0.95), o.flat ? 1.5 : 1), jitter(0.22, 0.25));
    for (let k = 0; k < (o.lo ? 0 : 3); k++)     // small leaf clumps break up the silhouette
      b.add(lumpy(r * s * 0.45, 1, 0.2), greens[(i + k + 1) % greens.length],
        M4(cx + rr(-1, 1) * r * s, cy + rr(-0.4, 0.6) * r * s, cz + rr(-1, 1) * r * s), jitter(0.25, 0.25));
  });
  const g = new THREE.Group();
  g.add(b.mesh());
  { const _o = g; _o.userData.block = true; return _o; }
}

// ---------------------------------------------------------------------
// coconut palm: ringed curved trunk, drooping fronds with leaflets, coconuts
// ---------------------------------------------------------------------
function frondGeometry(len, droop) {
  // spine along +x drooping down; leaflets on both sides
  const pos = [];
  const N = 9;
  const pt = t => new THREE.Vector3(t * len, Math.sin(t * Math.PI * 0.55) * len * 0.25 - t * t * droop, 0);
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N;
    const a = pt(t0), c = pt(t1);
    const w = Math.sin(Math.PI * Math.min(1, t0 + 0.12)) * 0.55 + 0.05;
    for (const side of [-1, 1]) {
      const tip = a.clone().lerp(c, 0.5).add(new THREE.Vector3(len * 0.03, -0.22 * w, side * w));
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, tip.x, tip.y, tip.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
export function palm(h = 5, lo = false) {
  const trunk = new Builder(), leaves = new Builder();
  const segs = lo ? 5 : 10;
  let x = 0, y = 0;
  const bend = rr(0.04, 0.09), dirA = rr(0, Math.PI * 2);
  for (let i = 0; i < segs; i++) {
    const sh = h / segs, r = 0.2 - i * 0.008;
    const nx = x + bend * i * 0.35;
    const dir = new THREE.Vector3(Math.cos(dirA) * (nx - x), sh, Math.sin(dirA) * (nx - x)).normalize();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(dirA) * (x + nx) / 2, y + sh / 2, Math.sin(dirA) * (x + nx) / 2),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1));
    trunk.add(new THREE.CylinderGeometry(r * 0.92, r * 1.08, sh * 1.02, 8), i % 2 ? "#8a6a45" : "#7a5c3a", m, jitter(0.15));
    if (!lo) trunk.add(new THREE.TorusGeometry(r * 1.02, 0.035, 4, 10), "#5e4630", M4(Math.cos(dirA) * x, y + 0.02, Math.sin(dirA) * x, Math.PI / 2));
    x = nx; y += sh;
  }
  const tx = Math.cos(dirA) * x, tz = Math.sin(dirA) * x;
  trunk.add(lumpy(0.28, 1, 0.1), "#6b5a2a", M4(tx, y, tz));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + rr(0, 0.4);
    trunk.add(new THREE.SphereGeometry(0.15, lo ? 5 : 8, lo ? 4 : 6), "#5a4a20", M4(tx + Math.cos(a) * 0.2, y - 0.2, tz + Math.sin(a) * 0.2), jitter(0.2, 0.2));
  }
  const greens = ["#3f8f3a", "#4f9e3f", "#357a30"];
  const nF = 9;
  for (let i = 0; i < nF; i++) {
    const a = (i / nF) * Math.PI * 2 + rr(-0.15, 0.15);
    const up = i % 3 === 0 ? 0.35 : rr(-0.15, 0.15);
    leaves.add(frondGeometry(rr(2.3, 2.9), rr(0.9, 1.3)), greens[i % 3], M4(tx, y + 0.05, tz, 0, a, up), (c, px) => c.multiplyScalar(0.8 + px * 0.08));
  }
  const g = new THREE.Group();
  g.add(trunk.mesh(), leaves.mesh(vcMatLeaf));
  { const _o = g; _o.userData.block = true; return _o; }
}

// ---------------------------------------------------------------------
// bushes, mossy rocks, stumps
// ---------------------------------------------------------------------
export function bush(s = 1) {
  const b = new Builder();
  const n = 4 + Math.floor(rnd() * 3);
  const greens = ["#3f7f34", "#4c8f3c", "#58a04a"];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, d = rr(0, 0.5) * s, r = rr(0.35, 0.6) * s;
    b.add(lumpy(r, 1, 0.18), greens[i % 3], M4(Math.cos(a) * d, r * 0.75, Math.sin(a) * d, 0, 0, 0, 1, 0.85, 1), jitter(0.25, 0.25));
  }
  if (rnd() < 0.5) for (let i = 0; i < 5; i++)                       // little flowers on some bushes
    b.add(new THREE.IcosahedronGeometry(0.06 * s, 0), ["#f2f2f2", "#f7d046", "#e86a9a"][i % 3],
      M4(rr(-0.5, 0.5) * s, rr(0.6, 0.95) * s, rr(-0.5, 0.5) * s));
  const g = new THREE.Group(); g.add(b.mesh()); return g;
}

export function rock(s = 1, moss = true) {
  const b = new Builder();
  const mossC = new THREE.Color("#5f8f3a");
  const paint = (c, x, y, z, ny) => {
    c.multiplyScalar(1 + (rnd() - 0.5) * 0.18);
    if (moss && ny > 0.55 && rnd() < 0.85) c.lerp(mossC, 0.75);      // moss grows on top faces
  };
  const main = lumpy(0.65 * s, 1, 0.22);
  b.add(main, "#8d8f88", M4(0, 0.28 * s, 0, rr(0, 1), rr(0, 6), 0, 1.25, 0.72, 1), paint);
  for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.28, d = rr(0.6, 0.95) * s;
    b.add(lumpy(rr(0.14, 0.26) * s, 0, 0.25), "#7d7f78", M4(Math.cos(a) * d, 0.08 * s, Math.sin(a) * d, rr(0, 3), rr(0, 3), 0), paint);
  }
  const g = new THREE.Group(); g.add(b.mesh()); return g;
}

export function stump(s = 1) {
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.32 * s, 0.42 * s, 0.45 * s, 9), "#6a4b2f", M4(0, 0.22 * s, 0), jitter(0.2));
  b.add(new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.03, 9), "#c9a978", M4(0, 0.46 * s, 0));
  b.add(lumpy(0.22 * s, 0, 0.3), "#5f8f3a", M4(0.25 * s, 0.25 * s, 0.1 * s, 0, 0, 0, 1, 0.5, 1));
  const g = new THREE.Group(); g.add(b.mesh()); return g;
}

// flat irregular moss / clover patch lying on the ground
export function mossPatch(s = 1) {
  const b = new Builder();
  const shape = new THREE.Shape();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, r = s * rr(0.7, 1.15);
    i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  b.add(new THREE.ShapeGeometry(shape), "#4f7f33", M4(0, 0.035, 0, -Math.PI / 2), jitter(0.3));
  for (let i = 0; i < 6; i++)
    b.add(lumpy(rr(0.08, 0.16) * s, 0, 0.3), "#5c9140", M4(rr(-0.6, 0.6) * s, 0.04, rr(-0.6, 0.6) * s, 0, 0, 0, 1, 0.45, 1), jitter(0.3));
  const m = b.mesh(vcMat, false);
  const g = new THREE.Group(); g.add(m); return g;
}

// wooden fence: rounded posts, two rails, a little moss at the feet
export function fence(len) {
  const b = new Builder();
  const posts = Math.max(2, Math.round(len / 1.3));
  for (let i = 0; i <= posts; i++) {
    const x = -len / 2 + (i / posts) * len;
    b.add(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 7), "#8a6a44", M4(x, 0.57, 0, rr(-0.05, 0.05), 0, rr(-0.05, 0.05)), jitter(0.2));
    b.add(new THREE.ConeGeometry(0.1, 0.14, 7), "#7a5c38", M4(x, 1.2, 0));
    if (rnd() < 0.5) b.add(lumpy(0.14, 0, 0.3), "#5c9140", M4(x + 0.1, 0.05, 0.08, 0, 0, 0, 1, 0.5, 1));
  }
  for (const y of [0.42, 0.86]) {
    for (let i = 0; i < posts; i++) {
      const x0 = -len / 2 + (i / posts) * len, x1 = -len / 2 + ((i + 1) / posts) * len;
      b.add(new THREE.BoxGeometry(x1 - x0 + 0.12, 0.1, 0.07), i % 2 ? "#9b7a50" : "#8f6f47",
        M4((x0 + x1) / 2, y + rr(-0.03, 0.03), 0.06, 0, 0, rr(-0.03, 0.03)), jitter(0.15));
    }
  }
  const g = new THREE.Group(); g.add(b.mesh()); return g;
}

// ---------------------------------------------------------------------
// instanced ground cover: grass tufts, flowers, pebbles (one draw call each)
// ---------------------------------------------------------------------
function tuftGeometry() {
  const b = new Builder();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + rr(-0.2, 0.2), h = rr(0.35, 0.6), lean = rr(-0.35, 0.35);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, lean * 0.4, h, 0.05], 3));
    b.add(g, "#4f8f37", M4(rr(-0.08, 0.08), 0, rr(-0.08, 0.08), 0, a, 0), (c, x, y) => c.lerp(new THREE.Color("#a9d46a"), Math.min(1, y * 1.6)));
  }
  return b.geometry();
}
function flowerGeometry() {
  const b = new Builder();
  const stem = new THREE.BufferGeometry();
  stem.setAttribute("position", new THREE.Float32BufferAttribute([-0.015, 0, 0, 0.015, 0, 0, 0, 0.3, 0], 3));
  b.add(stem, "#3f7f34");
  b.add(new THREE.IcosahedronGeometry(0.07, 0), "#ffffff", M4(0, 0.31, 0, 0, 0, 0, 1, 0.55, 1));
  b.add(new THREE.IcosahedronGeometry(0.03, 0), "#f2c230", M4(0, 0.34, 0));
  return b.geometry();
}
const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });

// spots(x,z) -> true where cover may grow. returns a Group of instanced meshes
export function groundCover(area, count, spots) {
  const g = new THREE.Group();
  const dummy = new THREE.Object3D();
  const place = (geo, material, n, scale, tint) => {
    const im = new THREE.InstancedMesh(geo, material, n);
    let k = 0, tries = 0;
    const c = new THREE.Color();
    while (k < n && tries < n * 8) {
      tries++;
      const x = rr(-area.x, area.x), z = rr(-area.z, area.z);
      if (!spots(x, z)) continue;
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, rr(0, 6.28), 0);
      dummy.scale.setScalar(rr(scale[0], scale[1]));
      dummy.updateMatrix();
      im.setMatrixAt(k, dummy.matrix);
      if (tint) im.setColorAt(k, c.set(tint[Math.floor(rnd() * tint.length)]));
      k++;
    }
    im.count = k;
    im.receiveShadow = true;
    g.add(im);
  };
  place(tuftGeometry(), grassMat, count, [0.45, 0.95]);
  place(flowerGeometry(), flowerMat, Math.floor(count / 14), [0.8, 1.2], ["#ffffff", "#ffd1e6", "#ffe680", "#c7b8ff", "#ff9b8a"]);
  place(new THREE.IcosahedronGeometry(0.09, 0), vcMat.clone(), Math.floor(count / 10), [0.6, 1.6]);
  // pebbles need a colour attribute for the vertex-colour material
  const peb = g.children[2];
  const pc = []; for (let i = 0; i < peb.geometry.attributes.position.count; i++) pc.push(0.58, 0.58, 0.55);
  peb.geometry.setAttribute("color", new THREE.Float32BufferAttribute(pc, 3));
  return g;
}

// ground with gentle colour variation (patchy grass, worn spots); with a texture the
// vertex colours only lighten / darken it in big soft patches
import { texMaterial, TEX as TEXLIB } from "./textures.js";
export function groundPlane(w, d, color, texName = null, tile = 7) {
  const g = new THREE.PlaneGeometry(w, d, Math.round(w / 2), Math.round(d / 2));
  const p = g.attributes.position, cols = [];
  const base = new THREE.Color(texName ? "#ffffff" : color);
  const dark = base.clone().multiplyScalar(texName ? 0.8 : 0.82), light = texName ? base.clone() : base.clone().lerp(new THREE.Color("#c8d77a"), 0.25);
  if (texName) base.multiplyScalar(0.92);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const n = Math.sin(x * 0.21) * Math.cos(y * 0.17) + Math.sin((x + y) * 0.09) * 0.7 + (rnd() - 0.5) * 0.35;
    const c = n > 0 ? base.clone().lerp(light, Math.min(1, n * 0.6)) : base.clone().lerp(dark, Math.min(1, -n * 0.6));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  const material = texName ? texMaterial(texName, w, d, tile, { vertexColors: true }) : vcMatSmooth;
  const m = new THREE.Mesh(g, material);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  m.userData.ground = true;
  return m;
}
// flat textured strip (roads, plazas, paddies) lying just above the ground
export function texturedPatch(w, d, texName, tile = 5, y = 0.02, shape = "rect") {
  const geo = shape === "circle" ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d);
  if (shape === "circle") {   // circle UVs go 0..1 across the diameter
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i));
  }
  const m = new THREE.Mesh(geo, texMaterial(texName, w, shape === "circle" ? w : d, tile));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}
// a road that follows a list of [x, z] points, with the texture running along it
export function pathRibbon(pts, width, texName, tile = 5, y = 0.022) {
  const pos = [], uv = [], idx = [];
  let dist = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const [px, pz] = pts[Math.max(0, i - 1)], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)];
    let dx = nx - px, dz = nz - pz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (i) dist += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const ox = -dz * width / 2, oz = dx * width / 2;
    pos.push(x + ox, y, z + oz, x - ox, y, z - oz);
    uv.push(0, dist / tile, width / tile, dist / tile);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const t = TEXLIB[texName]().clone(); t.needsUpdate = true; t.repeat.set(1, 1);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}
export { Builder, M4, lumpy, jitter, rr, rnd };
