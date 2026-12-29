// Painted look for players and NPCs, after Ragnarok's hand-painted sprites:
// soft shading (no hard cel bands), light from above with soft shade underneath, painted cloth / leather /
// skin / hair textures, outlines in a darker tone of each part's own colour, and smooth rounded limb shapes.
import * as THREE from "./lib/three.min.js";

// ---------------------------------------------------------------- soft light ramp
const N = 64, ramp = new Uint8Array(N * 4);
for (let i = 0; i < N; i++) {
  const t = i / (N - 1), s = t * t * (3 - 2 * t);            // smoothstep: soft terminator, never pitch dark
  const v = Math.round(150 + 105 * s);
  ramp.set([v, v, v, 255], i * 4);
}
export const SOFT = new THREE.DataTexture(ramp, N, 1);
SOFT.magFilter = SOFT.minFilter = THREE.LinearFilter; SOFT.needsUpdate = true;

// ---------------------------------------------------------------- painted textures (made once)
const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
// value noise: a tiny random canvas blown up with smoothing gives soft brush blotches
function blotches(x, S, cells, lo, hi, alpha) {
  const c = document.createElement("canvas"); c.width = c.height = cells;
  const g = c.getContext("2d"), d = g.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) { const v = lo + (hi - lo) * rnd(); d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0);
  x.globalAlpha = alpha; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
  x.drawImage(c, 0, 0, S, S); x.globalAlpha = 1;
}
function makeTex(kind) {
  if (kind === "hairU") {                             // same hair texture turned 90°: for locks whose length runs along U
    const src = tex("hair").image, S = src.width, c = document.createElement("canvas"); c.width = c.height = S;
    const x = c.getContext("2d"); x.translate(0, S); x.rotate(-Math.PI / 2); x.drawImage(src, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, S, S);
  if (kind === "skin") { blotches(x, S, 6, 236, 255, 1); blotches(x, S, 16, 240, 255, 0.5); }
  else if (kind === "hair") {
    blotches(x, S, 8, 225, 255, 1);
    for (let i = 0; i < 26; i++) {                  // soft strand lines along the lock
      const p = rnd() * S, w = 2 + rnd() * 5, v = 185 + rnd() * 50;
      const g = x.createLinearGradient(p - w, 0, p + w, 0);
      g.addColorStop(0, `rgba(${v},${v},${v},0)`); g.addColorStop(0.5, `rgba(${v},${v},${v},.55)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      x.fillStyle = g; x.fillRect(p - w, 0, w * 2, S);
    }
    const g = x.createLinearGradient(0, 0, 0, S);      // darker at the root, a soft shine, darker tips
    g.addColorStop(0, "rgba(70,50,40,.35)"); g.addColorStop(0.14, "rgba(0,0,0,0)");
    g.addColorStop(0.22, "rgba(255,255,240,.0)"); g.addColorStop(0.3, "rgba(255,255,240,.45)"); g.addColorStop(0.4, "rgba(255,255,240,0)");
    g.addColorStop(0.75, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(40,25,20,.3)");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  } else if (kind === "leather") {
    blotches(x, S, 5, 205, 255, 1); blotches(x, S, 14, 215, 255, 0.6); blotches(x, S, 40, 225, 255, 0.35);
  } else if (kind === "metal") {
    blotches(x, S, 4, 200, 255, 1);
    const g = x.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255,.6)"); g.addColorStop(0.6, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  } else {                                            // cloth: soft folds running down the garment + weave mottling
    blotches(x, S, 6, 215, 255, 1);
    for (let i = 0; i < 9; i++) {
      const p = rnd() * S, w = 8 + rnd() * 18, v = 170 + rnd() * 50;
      const g = x.createLinearGradient(p - w, 0, p + w, 0);
      g.addColorStop(0, `rgba(${v},${v},${v},0)`); g.addColorStop(0.5, `rgba(${v},${v},${v},.5)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      x.fillStyle = g; x.fillRect(p - w, 0, w * 2, S);
    }
    blotches(x, S, 48, 228, 255, 0.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}
const TEX = {};
function tex(k) { return (TEX[k] ??= makeTex(k)); }

// ---------------------------------------------------------------- material
// adds a top-down "sky" shade (tops of shapes lighter, undersides warmer and darker) and a soft rim
function paintShader(sh) {
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWN;")
    .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWN;")
    .replace("#include <opaque_fragment>",
      `float sky = smoothstep(-0.8, 0.9, normalize(vWN).y);
       outgoingLight *= mix(vec3(0.74, 0.68, 0.70), vec3(1.05), sky);
       float rim = pow(1.0 - clamp(abs(dot(normalize(normal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 3.0);
       outgoingLight += diffuseColor.rgb * rim * 0.16;
       #include <opaque_fragment>`);
}
const cache = new Map();
export const KIND_OF = { skin: "skin", hair: "hair", leather: "leather", metal: "metal" };
export function paint(color, extra = {}) {
  const { kind = "cloth", ...rest } = extra;
  const key = color + kind + JSON.stringify(rest);
  if (!cache.has(key)) {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: SOFT, map: tex(kind), ...rest });
    m.onBeforeCompile = paintShader;
    m.customProgramCacheKey = () => "paint";
    m.userData.kind = kind;
    cache.set(key, m);
  }
  return cache.get(key);
}

// ---------------------------------------------------------------- outlines in each part's own darker tone
const outCache = new Map();
export function outlineMat(mat) {
  const base = mat?.color ? mat.color : new THREE.Color("#3a2a20");
  const key = base.getHexString();
  if (!outCache.has(key)) {
    const c = base.clone(), hsl = {};
    c.getHSL(hsl); c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + 0.1), Math.max(0.05, hsl.l * 0.32));
    outCache.set(key, new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }));
  }
  return outCache.get(key);
}
// push every vertex out along its normal: an outline that stays even on long thin shapes
export function inflate(geo, t) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
  return g;
}

// ---------------------------------------------------------------- smooth shapes
const sm = t => t * t * (3 - 2 * t);
// a closed rounded limb along -Y from the joint: radius r0 at the top, r1 at the bottom, a smooth bulge
// (peak `bulge` × radius at `at` along the length), rounded caps at both ends
export function limb(r0, r1, len, bulge = 0, at = 0.4, seg = 18) {
  const pts = [], cap = 6, n = 14;
  const rAt = t => (r0 + (r1 - r0) * sm(t)) * (1 + bulge * Math.exp(-(((t - at) / 0.32) ** 2)));
  for (let i = 0; i <= cap; i++) { const a = (i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r1 * 0.999, -len - Math.cos(a) * r1 * 0.85)); }
  for (let i = n; i >= 0; i--) { const t = i / n; pts.push(new THREE.Vector2(rAt(t), -len * t)); }
  for (let i = 1; i <= cap; i++) { const a = (1 - i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0005, Math.sin(a) * r0), Math.cos(a) * r0 * 0.85)); }
  pts[0].x = 0.0005; pts[pts.length - 1].x = 0.0005;
  const g = new THREE.LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return g;
}
// an open lathe from a list of [radius, y] (top to bottom), resampled smoothly; for sleeves, cuffs, trousers
export function smoothLathe(prof, seg = 20, steps = 16, phiStart = 0, phiLen = Math.PI * 2) {
  const curve = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(steps).reverse();
  const g = new THREE.LatheGeometry(pts, seg, phiStart, phiLen);
  g.computeVertexNormals();
  return g;
}

// the female chest: two soft lobes pushing the front of anything wrapped round the torso (torso space, before scaling)
export function bustK(x, y) { return Math.exp(-(((y - 0.35) / 0.075) ** 2)) * Math.exp(-(((Math.abs(x) - 0.075) / 0.07) ** 2)); }
// a surface from a function f(u, v) -> [x, y, z]; u around, v top to bottom
export function band(f, us = 32, vs = 12) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= us; i++) for (let j = 0; j <= vs; j++) { const p = f(i / us, j / vs); pos.push(p[0], p[1], p[2]); uv.push(i / us * 2, 1 - j / vs); }
  for (let i = 0; i < us; i++) for (let j = 0; j < vs; j++) { const a = i * (vs + 1) + j, b = a + vs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
