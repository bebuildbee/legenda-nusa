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
    blotches(x, S, 5, 200, 255, 1); blotches(x, S, 14, 210, 255, 0.6); blotches(x, S, 64, 200, 255, 0.45);   // mottling + fine grain
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(60,40,30,${0.05 + rnd() * 0.08})`; x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1); }
  } else if (kind === "metal") {
    blotches(x, S, 4, 200, 255, 1);
    const g = x.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255,.6)"); g.addColorStop(0.6, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  } else {                                            // cloth: soft folds running down the garment + weave mottling
    blotches(x, S, 6, 215, 255, 1);
    for (let i = 0; i < 13; i++) {                   // folds: darker valleys with a lit ridge beside each
      const p = rnd() * S, w = 7 + rnd() * 16, v = 140 + rnd() * 45;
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
// Painterly character lighting (stylised MMORPG look):
//  - a key light from the top left of the screen with a smooth gradient: warm light, cool shadow (skin: warm shadow)
//  - baked ambient occlusion (attribute aoOcc, 0 = open, 1 = deep crease; meshes without it get 0)
//  - specular: tight and bright on metal, broad and soft on leather, a sheen band on hair, none on cloth
//  - a thin rim light along the silhouette, stronger on the lit side
// The scene's own light level is kept (night, dungeons) by blending with the standard toon result.
const SPEC = { metal: [1.0, 46.0], leather: [0.28, 10.0], hair: [0.35, 18.0], hairU: [0.35, 18.0], skin: [0.08, 8.0], cloth: [0.04, 6.0] };
export function paintShader(sh) {
  const kind = this.userData.kind || "cloth";
  sh.uniforms.uSpec = { value: new THREE.Vector2(...(SPEC[kind] || SPEC.cloth)) };
  sh.uniforms.uSkin = { value: kind === "skin" ? 1 : 0 };
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWN;\nattribute float aoOcc;\nvarying float vAO;")
    .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);\nvAO = aoOcc;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWN;\nvarying float vAO;\nuniform vec2 uSpec;\nuniform float uSkin;")
    .replace("#include <opaque_fragment>",
      `vec3 N = normalize(normal);
       vec3 L = normalize(vec3(-0.55, 0.72, 0.42));          // key light: top left of the screen, a little in front
       vec3 V = vec3(0.0, 0.0, 1.0);
       float ndl = dot(N, L);
       float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
       float g = smoothstep(0.05, 0.95, wrap);                  // soft gradient, no hard terminator
       vec3 shadowTint = mix(vec3(0.50, 0.50, 0.64), vec3(0.78, 0.52, 0.48), uSkin);
       vec3 lightTint = vec3(1.10, 1.05, 0.96);
       float sky = smoothstep(-0.8, 0.9, normalize(vWN).y);   // tops of shapes catch the sky, undersides darker
       vec3 base = diffuseColor.rgb;
       vec3 painted = base * mix(shadowTint, lightTint, g) * mix(0.86, 1.04, sky);
       float occ = clamp(vAO, 0.0, 1.0);                       // creases: darker and a little cooler
       painted *= mix(vec3(1.0), vec3(0.40, 0.38, 0.46), occ);
       vec3 H = normalize(L + V);
       float sp = pow(max(dot(N, H), 0.0), uSpec.y) * uSpec.x * (1.0 - occ * 0.8);
       painted += vec3(1.0, 0.96, 0.88) * sp * smoothstep(0.0, 0.25, ndl);
       float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
       float litSide = clamp(0.35 + 0.65 * dot(normalize(N.xy + 1e-4), normalize(L.xy)), 0.0, 1.0);
       painted += mix(base, vec3(1.0, 0.95, 0.86), 0.55) * rim * 0.42 * litSide * (1.0 - occ);
       float lvl = clamp(dot(outgoingLight, vec3(0.333)) / max(dot(base, vec3(0.333)), 0.02), 0.0, 1.6);
       outgoingLight = painted * mix(1.0, clamp(lvl / 1.25, 0.35, 1.15), 0.5);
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

// ---------------------------------------------------------------- baked ambient occlusion for a character
const _bA = new THREE.Vector3(), _bB = new THREE.Vector3(), _bP = new THREE.Vector3(), _bN = new THREE.Vector3(), _bS = new THREE.Vector3();
const BAKED = new WeakSet();
export function bakeAO(root, strength = 1) {
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse(m => {
    if (!m.isMesh || m.userData.noFlash || !m.geometry?.attributes?.position || m.material?.isMeshBasicMaterial) return;
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
    m.matrixWorld.decompose(_bA, new THREE.Quaternion(), _bS);
    const ax = size.x >= size.y && size.x >= size.z ? "x" : size.y >= size.z ? "y" : "z";
    const len = size[ax], minor = Math.min(...["x", "y", "z"].filter(k => k !== ax).map(k => size[k])) / 2;
    const n = Math.max(1, Math.min(6, Math.round(len / Math.max(0.02, minor * 2)))), spheres = [];
    const sc = Math.max(_bS.x, _bS.y, _bS.z);
    for (let i = 0; i < n; i++) {
      const c = ctr.clone(); c[ax] = bb.min[ax] + len * (i + 0.5) / n;
      spheres.push([c.applyMatrix4(m.matrixWorld), Math.max(minor, len / n / 2) * sc * 0.9]);
    }
    const ws = new THREE.Sphere(); if (!g.boundingSphere) g.computeBoundingSphere(); ws.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
    parts.push({ m, spheres, ws });
  });
  for (const P of parts) {
    const g = P.m.geometry, pos = g.attributes.position, nor = g.attributes.normal;
    if (!nor) continue;
    const near = [];
    for (const Q of parts) if (Q !== P) for (const [c, r] of Q.spheres) if (c.distanceTo(P.ws.center) < P.ws.radius + r * 3.2) near.push([c, r]);
    const occ = new Float32Array(pos.count);
    if (near.length) {
      const nm = new THREE.Matrix3().getNormalMatrix(P.m.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        _bP.fromBufferAttribute(pos, i).applyMatrix4(P.m.matrixWorld);
        _bN.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        let o = 0;
        for (const [c, r] of near) {
          _bB.subVectors(c, _bP); const d = _bB.length(); if (d < 1e-4) continue;
          const cos = _bB.dot(_bN) / d; if (cos <= 0) continue;
          o += cos * Math.min(1, (r * r) / (d * d)) * 0.9;
        }
        occ[i] = Math.min(0.85, o * strength);
      }
    }
    // geometry may be shared between characters: give this mesh its own copy before writing
    if (BAKED.has(P.m.geometry)) P.m.geometry = g.clone();
    BAKED.add(P.m.geometry);
    P.m.geometry.setAttribute("aoOcc", new THREE.BufferAttribute(occ, 1));
  }
  return root;
}
