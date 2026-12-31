// Parametric outfit pieces for the Character Studio. Every shape is built from a few numbers, so a piece can be
// resized and reshaped freely: a plate whose top width goes to 0 becomes a triangle whose corners meet in one point.
import * as THREE from "./lib/three.min.js";
import { GEAR } from "./gear_data.js";
import { SOFT, paintShader, outlineMat } from "./paint.js";
// patterns: pictures in art/patterns/<name>.webp (from GitHub Pages when played through the laptop server);
// PATTERN_URLS holds pictures picked in the Character Studio, by name, while it is open
const BASE = /github\.io$|^localhost$|^127\./.test(location.hostname) ? "" : "https://bebuildbee.github.io/legenda-nusa/";
export const PATTERN_URLS = {};
const pLoader = new THREE.TextureLoader(), pTex = new Map(), pMat = new Map();
// load a pattern picture; if it can't be fetched, try the other copy (this site / GitHub Pages), and if that fails too
// the piece falls back to its plain colour instead of showing black
const PAGES = "https://bebuildbee.github.io/legenda-nusa/";
function loadPattern(url, name) {
  const t = new THREE.Texture(), img = new Image(); img.crossOrigin = "anonymous";
  const alt = url.startsWith(PAGES) ? `art/patterns/${name}.webp` : url.startsWith("blob:") ? null : PAGES + `art/patterns/${name}.webp`;
  let tried = false;
  img.onload = () => { t.image = img; t.needsUpdate = true; };
  img.onerror = () => {
    if (!tried && alt) { tried = true; console.warn("pattern: retrying", name, "from", alt); img.src = alt; return; }
    console.warn("pattern: could not load", name);
    for (const m of pMat.values()) if (m.map === t) { m.map = null; m.needsUpdate = true; }
  };
  img.src = url;
  return t;
}
function patternMat(name, kind, side, rep, tint, rot = 0, p3 = null, tx = 0, ty = 0, ox = 0, oy = 0) {
  const key = [name, kind, side, rep, tint, rot, tx, ty, ox, oy, p3 ? p3.join(",") : "", PATTERN_URLS[name] || ""].join("|");
  if (!pMat.has(key)) {
    const url = PATTERN_URLS[name] || BASE + `art/patterns/${name}.webp`;
    const tk = url + "|" + rep + "|" + rot + "|" + tx + "|" + ty + "|" + ox + "|" + oy;
    // wrapped on the surface: Z turns the pattern flat on the cloth; X and Y tip it away like a sheet seen at an angle
    // (it squeezes, and past 90 degrees it shows mirrored, as if seen from behind)
    const cs = a => { const c = Math.cos(a * Math.PI / 180); return Math.sign(c || 1) * Math.max(0.08, Math.abs(c)); };
    if (!pTex.has(tk)) { const t = loadPattern(url, name); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(-rep / cs(ty), rep / cs(tx)); t.offset.set(ox * t.repeat.x, oy * t.repeat.y); t.center.set(0.5, 0.5); t.rotation = rot * Math.PI / 180; t.anisotropy = 4; pTex.set(tk, t); }
    const m = new THREE.MeshToonMaterial({ color: tint || "#ffffff", map: pTex.get(tk), gradientMap: SOFT, side });
    m.userData.kind = kind === "cloth" ? undefined : kind; m.onBeforeCompile = paintShader; m.customProgramCacheKey = () => "paint";
    if (p3) {        // projected from 3D: the pattern is laid on from three sides of the piece, turned on all three axes
      const R = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p3[0] * Math.PI / 180, p3[1] * Math.PI / 180, p3[2] * Math.PI / 180, "XYZ")));
      m.onBeforeCompile = function (sh) {
        paintShader.call(this, sh);
        sh.uniforms.uR3 = { value: R }; sh.uniforms.uRep3 = { value: rep * 2.5 };
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat3 uR3;\nvarying vec3 vP3;\nvarying vec3 vN3;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP3 = uR3 * position;\nvN3 = uR3 * normal;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uRep3;\nvarying vec3 vP3;\nvarying vec3 vN3;")
          .replace("#include <map_fragment>", `vec3 bw3 = pow(abs(normalize(vN3)), vec3(4.0)); bw3 /= (bw3.x + bw3.y + bw3.z);
            vec3 p3 = vP3 * uRep3; p3.x = -p3.x;
            vec4 tc3 = texture2D(map, p3.zy) * bw3.x + texture2D(map, p3.xz) * bw3.y + texture2D(map, p3.xy) * bw3.z;
            diffuseColor *= tc3;`);
      };
      m.customProgramCacheKey = () => "paint3d";
    }
    pMat.set(key, m);
  }
  return pMat.get(key);
}
// the look of a piece: a pattern picture, or a solid colour with a material (cloth, leather, metal, skin)
function lookMat(h, L, orig) {
  const side = orig?.side ?? THREE.DoubleSide, kind = L.kind || orig?.userData?.kind || "cloth";
  if (L.pattern) return patternMat(L.pattern, kind, side, L.prep || 2, L.ptint, L.prot || 0, L.p3 || null, L.ptx || 0, L.pty || 0, L.pox || 0, L.poy || 0);
  const col = L.color || (orig?.color ? "#" + orig.color.getHexString() : "#8a6a40");
  return h.toon(col, { kind: kind === "cloth" ? undefined : kind, side });
}
export const GEAR_JOINTS = ["spine", "neck", "head", "hips", "lSh", "rSh", "lEl", "rEl", "lHand", "rHand", "lHip", "rHip", "lKn", "rKn"];
export const MIRROR = { lSh: "rSh", rSh: "lSh", lEl: "rEl", rEl: "lEl", lHand: "rHand", rHand: "lHand", lHip: "rHip", rHip: "lHip", lKn: "rKn", rKn: "lKn" };
// shape settings for each kind of piece: [key, label, min, max, default]
export const TYPES = {
  band: { label: "Ring / collar / muffler / mantle / belt", params: [["rt", "Top radius", 0, 0.5, 0.12], ["rb", "Bottom radius", 0, 0.6, 0.2], ["h", "Height", 0.005, 0.8, 0.1],
    ["t", "Thickness", 0.002, 0.1, 0.015], ["bulge", "Bulge (rounded side)", -0.1, 0.15, 0], ["arc", "How far round (1 = all the way)", 0.05, 1, 1], ["face", "Opening faces (0 front, 0.5 back)", 0, 1, 0.5], ["depth", "Front-to-back squash", 0.3, 1.5, 0.8]] },
  plate: { label: "Plate / tabard / faulds / tassets / panel", params: [["wt", "Top width", 0, 0.8, 0.3], ["wb", "Bottom width", 0, 0.8, 0.3], ["h", "Height", 0.01, 1.2, 0.3],
    ["t", "Thickness", 0.002, 0.1, 0.012], ["curve", "Wrap round the body (radius, 0 = flat)", 0, 1, 0.22], ["flare", "Flare out at the bottom", -0.3, 0.4, 0], ["tilt", "Lean (top in / out)", -0.3, 0.3, 0], ["round", "Round the bottom edge", 0, 1, 0]] },
  pad: { label: "Shoulder pad / dome", params: [["w", "Width", 0.02, 0.5, 0.13], ["d", "Depth", 0.02, 0.5, 0.12], ["h", "Height", 0.01, 0.4, 0.08], ["cap", "Dome size (1 = half ball)", 0.1, 1, 0.7],
    ["lames", "Extra layers below", 0, 4, 0], ["lgap", "Layer spacing", 0, 0.08, 0.025]] },
  box: { label: "Box", params: [["w", "Width", 0.005, 0.6, 0.06], ["h", "Height", 0.005, 0.6, 0.06], ["d", "Depth", 0.005, 0.6, 0.03], ["r", "Corner rounding", 0, 1, 0.3]] },
  ball: { label: "Ball / stud / button", params: [["w", "Width", 0.005, 0.5, 0.03], ["h", "Height", 0.005, 0.5, 0.03], ["d", "Depth", 0.005, 0.5, 0.015]] },
  tube: { label: "Tube / cylinder / cone", params: [["rt", "Top radius", 0, 0.4, 0.03], ["rb", "Bottom radius", 0, 0.4, 0.03], ["h", "Height", 0.005, 1, 0.1], ["sides", "Sides", 3, 32, 16]] },
  torus: { label: "Hoop / rope / bead ring", params: [["R", "Ring radius", 0.01, 0.5, 0.15], ["r", "Rope thickness", 0.002, 0.08, 0.012], ["arc", "How far round (1 = all the way)", 0.05, 1, 1], ["depth", "Front-to-back squash", 0.3, 1.5, 0.8]] },
};
export const KINDS = ["cloth", "leather", "metal", "skin"];
const P = (piece, k) => piece.p?.[k] ?? TYPES[piece.type].params.find(q => q[0] === k)[4];
export function gearGeo(piece) {
  const g = k => P(piece, k);
  switch (piece.type) {
    case "band": {
      const rt = g("rt"), rb = g("rb"), h = g("h"), t = g("t"), bu = g("bulge"), N = 10, pts = [];
      for (let i = 0; i <= N; i++) { const v = i / N; pts.push(new THREE.Vector2(Math.max(0, rb + (rt - rb) * v + bu * Math.sin(Math.PI * v)), h * v)); }
      for (let i = N; i >= 0; i--) { const v = i / N; pts.push(new THREE.Vector2(Math.max(0, rb + (rt - rb) * v + bu * Math.sin(Math.PI * v) - t), h * v)); }
      pts.push(pts[0].clone());
      const arc = g("arc") * Math.PI * 2, geo = new THREE.LatheGeometry(pts, 40, Math.PI * 2 * g("face") + (Math.PI * 2 - arc) / 2 - Math.PI, arc);
      geo.scale(1, 1, g("depth")); return geo;
    }
    case "plate": {
      const wt = g("wt"), wb = g("wb"), h = g("h"), t = g("t"), R = g("curve"), fl = g("flare"), tl = g("tilt"), rd = g("round");
      const geo = new THREE.BoxGeometry(1, 1, 1, 16, 12, 1), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const bx = p.getX(i), by = p.getY(i) + 0.5, bz = p.getZ(i);
        const w = wb + (wt - wb) * by;
        let y = by * h - h;                                   // hangs down from the top edge
        if (rd > 0) y += rd * h * 0.35 * (1 - Math.cos(Math.PI * bx)) * (1 - by) * 0.5;   // rounded bottom corners
        let x = bx * w, z = bz * t;
        z += fl * (1 - by) * h + tl * by * h;                  // flare at the bottom, lean at the top
        if (R > 0.001) { const a = x / R, rr = R + z; x = Math.sin(a) * rr; z = Math.cos(a) * rr - R; }
        p.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals(); return geo;
    }
    case "pad": {
      const cap = g("cap"), geos = [], n = Math.round(g("lames"));
      for (let i = 0; i <= n; i++) {
        const s = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5 * cap);
        const k = 1 - i * 0.08; s.scale(g("w") * k, g("h") * k, g("d") * k); s.translate(0, -i * g("lgap"), 0); geos.push(s);
      }
      return merge(geos);
    }
    case "box": {
      const w = g("w"), h = g("h"), d = g("d"), r = g("r") * Math.min(w, h, d) * 0.5;
      const geo = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = geo.attributes.position, v = new THREE.Vector3();
      if (r > 0) for (let i = 0; i < p.count; i++) {          // round the corners by pulling them onto a smaller box's offset surface
        v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
        const o = v.clone().sub(c); if (o.lengthSq() > 0) v.copy(c.add(o.setLength(r))); p.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals(); return geo;
    }
    case "ball": { const geo = new THREE.SphereGeometry(1, 16, 12); geo.scale(g("w") / 2, g("h") / 2, g("d") / 2); return geo; }
    case "tube": { const geo = new THREE.CylinderGeometry(g("rt"), g("rb"), g("h"), Math.round(g("sides"))); geo.translate(0, -g("h") / 2, 0); return geo; }
    case "torus": { const geo = new THREE.TorusGeometry(g("R"), g("r"), 8, 40, g("arc") * Math.PI * 2); geo.rotateX(Math.PI / 2); geo.scale(1, 1, g("depth")); return geo; }
  }
}
function merge(list) {
  let n = 0; const ix = []; for (const g of list) n += g.attributes.position.count;
  const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3); let o = 0;
  for (const g of list) { P2.set(g.attributes.position.array, o * 3); N2.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) ix.push(i + o); o += g.attributes.position.count; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P2, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N2, 3)); geo.setIndex(ix); return geo;
}
const D2R = Math.PI / 180;
// build the added pieces and apply the changes to the job's own ones. B: [{ id, joint, obj }] of the job's own pieces
export function applyGear(J, job, female, B, h, root) {
  const E = GEAR[job + ":" + (female ? "f" : "m")];
  root.userData.builtins = B;
  if (!E) return;
  for (const b of B) {
    const c = E.builtin?.[b.id]; if (!c) continue;
    if (!b.orig) b.orig = { p: b.obj.position.clone(), r: b.obj.rotation.clone(), s: b.obj.scale.clone() };
    b.obj.visible = !c.hide;
    if (c.pos) b.obj.position.copy(b.orig.p).add(new THREE.Vector3(...c.pos));
    if (c.rot) b.obj.rotation.set(b.orig.r.x + c.rot[0] * D2R, b.orig.r.y + c.rot[1] * D2R, b.orig.r.z + c.rot[2] * D2R);
    if (c.scale) b.obj.scale.set(b.orig.s.x * c.scale[0], b.orig.s.y * c.scale[1], b.orig.s.z * c.scale[2]);
    if (c.color || c.kind || c.pattern) relook(b.obj, h, c);
  }
  (E.add || []).forEach((pc, i) => buildPiece(J, pc, i, h));
}
function relook(obj, h, c) {
  obj.traverse(o => {
    if (!o.isMesh || !o.material || o.material.type === "MeshBasicMaterial") return;
    o.material = lookMat(h, c, o.material);
    for (const k of o.children) if (k.isMesh && k.material?.type === "MeshBasicMaterial" && k.material.side === THREE.BackSide) k.material = outlineMat(o.material.map ? { color: new THREE.Color(c.ptint || c.color || "#8a6a40") } : o.material);
  });
}
export const BASE_NAMES = ["shirt", "shoulders", "sleeves", "arms", "gloves", "hands", "hips", "trousers", "legs", "stockings", "skirt", "skirt hem", "boot shafts", "boot toes", "soles", "feet"];
// basic clothes: every mesh tagged userData.base, grouped by name (both sides together), ids "base:<name>"
export function applyBase(root, job, female, B, h) {
  const groups = new Map();
  root.traverse(o => { const n = o.userData.base; if (n && !o.userData.gear) { if (!groups.has(n)) groups.set(n, []); groups.get(n).push(o); } });
  const E = GEAR[job + ":" + (female ? "f" : "m")];
  for (const n of BASE_NAMES) {
    const objs = groups.get(n); if (!objs) continue;
    const b = { id: "base:" + n, joint: "base", obj: objs[0], objs, base: n }; B.push(b);
    const own = E?.builtin?.[b.id], shirt = n === "shoulders" ? E?.builtin?.["base:shirt"] : null;
    // the shoulders wear the shirt's colour or picture unless they are given their own
    const LK = ["color", "kind", "pattern", "prep", "ptint", "prot", "ptx", "pty", "pox", "poy", "p3"];
    const look = own && LK.some(k => own[k] !== undefined) ? own : shirt;
    if (!own && !look) continue;
    for (const o of objs) {
      if (own?.hide) o.visible = false;
      if (own?.scale) o.scale.set(o.scale.x * own.scale[0], o.scale.y * own.scale[1], o.scale.z * own.scale[2]);
      if (objs.length === 1 && own?.pos) o.position.set(o.position.x + own.pos[0], o.position.y + own.pos[1], o.position.z + own.pos[2]);
      if (objs.length === 1 && own?.rot) o.rotation.set(o.rotation.x + own.rot[0] * Math.PI / 180, o.rotation.y + own.rot[1] * Math.PI / 180, o.rotation.z + own.rot[2] * Math.PI / 180);
      if (look && (look.color || look.kind || look.pattern)) relook(o, h, look);
    }
  }
}
export function buildPiece(J, pc, i, h) {
  const make = (joint, flip) => {
    const parent = J[joint]; if (!parent) return;
    const geo = gearGeo(pc), mat = lookMat(h, { color: pc.color || "#8a6a40", kind: pc.kind || "cloth", pattern: pc.pattern, prep: pc.prep, ptint: pc.ptint, prot: pc.prot, p3: pc.p3, ptx: pc.ptx, pty: pc.pty, pox: pc.pox, poy: pc.poy }, null);
    const m = h.part(geo, mat, 0, 0, 0, pc.outline === false ? 0 : 1.04);
    const ps = pc.pos || [0, 0, 0], rt = pc.rot || [0, 0, 0], sc = pc.scale || [1, 1, 1];
    m.position.set(flip ? -ps[0] : ps[0], ps[1], ps[2]);
    m.rotation.set(rt[0] * D2R, (flip ? -rt[1] : rt[1]) * D2R, (flip ? -rt[2] : rt[2]) * D2R);
    m.scale.set(flip ? -sc[0] : sc[0], sc[1], sc[2]);
    m.userData.gear = i; m.traverse(o => { o.userData.gear = i; });
    parent.add(m);
  };
  make(pc.joint || "spine", false);
  if (pc.mirror) make(MIRROR[pc.joint] || pc.joint, true);
}
