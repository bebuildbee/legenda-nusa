// VRM characters (made in VRoid Studio) shown in place of our modelled characters.
// The files stay private on the server laptop: only logged-in accounts on its list get them (server.js, serveVrm).
// Our own rig still runs every animation: each frame its pose is copied onto the VRM's bones (retargeting).
import * as THREE from "./lib/three.min.js";
import { GLTFLoader } from "./lib/vrm/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "./lib/vrm/three-vrm.module.js";
import { COLORS18 } from "./anime.js";
import { SKINS } from "./rig.js";

export const VRMX = { on: false, list: null, base: "", token: "" };
// our job ids -> the names of the VRoid files
const BODY_OF = { novice: "novice", swordsman: "pendekar", mage: "pawang", archer: "pemanah", thief: "maling", acolyte: "acolyte", merchant: "makelar",
  knight: "ksatria", hero: "jawara", assassin: "jagal", rogue: "penyamun", alchemist: "apoteker",
  hunter: "pemburu", bard: "pengelana", blacksmith: "juragan", wizard: "penyihir", seer: "peramal", priest: "tabib", monk: "pesilat" };
// a 2nd job whose VRoid file isn't made yet wears its 1st job's
const FIRST_OF = { knight: "swordsman", hero: "swordsman", assassin: "thief", rogue: "thief", hunter: "archer", bard: "archer",
  blacksmith: "merchant", alchemist: "merchant", wizard: "mage", seer: "mage", priest: "acolyte", monk: "acolyte" };
const has = n => !!VRMX.list?.some(f => f.name === n);
const ver = n => VRMX.list?.find(f => f.name === n)?.v || 0;
export const vrmHairs = g => (VRMX.list || []).map(f => f.name).filter(n => n.startsWith(`hair_${g}_`)).sort();
export const vrmDefaultHair = g => has(`hair_${g}_short`) ? `hair_${g}_short` : vrmHairs(g)[0] || null;
export const vrmHairName = n => n.replace(/^hair_[mf]_/, "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
export function vrmBodyFor(app) {
  if (!VRMX.on || app?.costume?.body) return null;              // costumes are still our own models
  const g = app?.look?.gender === "f" ? "f" : "m", job = app?.job || "novice";
  for (const j of [job, FIRST_OF[job]]) { const b = BODY_OF[j]; if (b && has(`${b}_${g}_body`)) return `${b}_${g}_body`; }
  return null;
}

// ---------- files: fetched with the login token, kept in this browser's cache between visits ----------
const headers = () => ({ Authorization: "Bearer " + VRMX.token, "ngrok-skip-browser-warning": "1" });
export async function vrmConfigure({ host, token, allowed, sameOrigin }) {
  VRMX.on = false; VRMX.list = null;
  if (!allowed || !token) return false;
  const secure = location.protocol === "https:" || !/^(localhost|127\.|192\.168\.|10\.)/.test(host || "");
  VRMX.base = sameOrigin ? "" : `${secure ? "https" : "http"}://${host}`; VRMX.token = token;
  try {
    const r = await fetch(VRMX.base + "/vrm/list", { headers: headers(), cache: "no-store" });
    if (!r.ok) return false;
    VRMX.list = await r.json(); VRMX.on = VRMX.list.length > 0;
  } catch { return false; }
  return VRMX.on;
}
const bufs = new Map();
function fetchBuf(name) {
  const key = `${name}@${ver(name)}`;
  if (bufs.has(key)) return bufs.get(key);
  const p = (async () => {
    const cacheKey = `https://ln-vrm.local/${name}.vrm?v=${ver(name)}`;          // a made-up address: only a label for the cache
    let cache = null;
    try { cache = await caches.open("ln-vrm"); const hit = await cache.match(cacheKey); if (hit) return await hit.arrayBuffer(); } catch {}
    const r = await fetch(`${VRMX.base}/vrm/${name}.vrm`, { headers: headers(), cache: "no-store" });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const buf = await r.arrayBuffer();
    try {
      if (cache) {
        for (const k of await cache.keys()) if (k.url.startsWith(`https://ln-vrm.local/${name}.vrm?`)) await cache.delete(k);   // older versions of this file
        await cache.put(cacheKey, new Response(buf.slice(0)));
      }
    } catch {}
    return buf;
  })();
  bufs.set(key, p); p.catch(() => bufs.delete(key));
  return p;
}
const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));
function loadVrm(name) {
  return fetchBuf(name).then(buf => new Promise((ok, fail) => loader.parse(buf.slice(0), "", g => {
    const v = g.userData.vrm; VRMUtils.removeUnnecessaryVertices(g.scene); VRMUtils.combineSkeletons?.(g.scene); VRMUtils.rotateVRM0(v);
    v.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.raycast = () => {}; });   // clicks still hit our (hidden) model
    ok(v);
  }, fail)));
}

// ---------- colours ----------
const isHairMat = m => /_HAIR|^Hair|hair/i.test(m?.name || "") && !/Brow/i.test(m?.name || "");
const mats = (v, test) => { const out = []; v?.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (test(m)) out.push(m); }); return out; };
function paint(list, idx, outline) {
  const c = new THREE.Color(COLORS18[idx] || COLORS18[0]);
  for (const m of list) {
    m.color?.copy(c); m.shadeColorFactor?.copy(c);
    if (outline) m.outlineColorFactor?.copy(c).multiplyScalar(0.35);
    m.uniformsNeedUpdate = true;
  }
}

// skin: the creator's skin swatch. Each skin texture's own average tone is measured once, and the material colour
// becomes (swatch / that tone), so every VRoid body lands on the same swatch whatever skin it was exported with.
export const isSkinMat = m => /_SKIN/i.test(m?.name || "");
const _cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
function texTone(tex) {
  if (tex.userData.tone) return tex.userData.tone;
  let tone = new THREE.Color(1, 1, 1);
  try {
    const img = tex.image, W = 64, H = 64; _cv.width = W; _cv.height = H;
    const g = _cv.getContext("2d", { willReadFrequently: true }); g.clearRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2], d[i] + d[i + 1] + d[i + 2]]);
    px.sort((a, b) => a[3] - b[3]);
    const mid = px.slice(Math.floor(px.length * 0.35), Math.ceil(px.length * 0.85));     // skip shadows, lines and highlights
    if (mid.length) { const a = [0, 0, 0]; for (const q of mid) for (let k = 0; k < 3; k++) a[k] += q[k];
      tone = new THREE.Color().setRGB(a[0] / mid.length / 255, a[1] / mid.length / 255, a[2] / mid.length / 255, THREE.SRGBColorSpace); }
  } catch {}
  return (tex.userData.tone = tone);
}
export function paintSkin(list, idx) {
  if (idx == null || !SKINS[idx]) return;
  const want = new THREE.Color(SKINS[idx]);
  for (const m of list) {
    const u = m.userData;
    if (!u.skin0) u.skin0 = { c: m.color?.clone(), s: m.shadeColorFactor?.clone(), o: m.outlineColorFactor?.clone() };
    const tone = m.map ? texTone(m.map) : new THREE.Color(1, 1, 1);
    const f = new THREE.Color(Math.min(1.8, want.r / Math.max(0.05, tone.r)), Math.min(1.8, want.g / Math.max(0.05, tone.g)), Math.min(1.8, want.b / Math.max(0.05, tone.b)));
    if (u.skin0.c) m.color.copy(f);                                                  // texture x f = the swatch
    if (u.skin0.s) m.shadeColorFactor.copy(u.skin0.s).multiply(f);
    if (u.skin0.o) m.outlineColorFactor.copy(u.skin0.o).multiply(f);
    m.uniformsNeedUpdate = true;
  }
}

// ---------- our rig -> VRM bones ----------
const J_OF = { hips: "hips", spine: "spine", neck: "neck", head: "head",
  lClav: "leftShoulder", lSh: "leftUpperArm", lEl: "leftLowerArm", lHand: "leftHand",
  rClav: "rightShoulder", rSh: "rightUpperArm", rEl: "rightLowerArm", rHand: "rightHand",
  lHip: "leftUpperLeg", lKn: "leftLowerLeg", lFoot: "leftFoot", rHip: "rightUpperLeg", rKn: "rightLowerLeg", rFoot: "rightFoot" };
const PARENT = { hips: null, spine: "hips", neck: "spine", head: "neck", lClav: "spine", lSh: "lClav", lEl: "lSh", lHand: "lEl",
  rClav: "spine", rSh: "rClav", rEl: "rSh", rHand: "rEl", lHip: "hips", lKn: "lHip", lFoot: "lKn", rHip: "hips", rKn: "rHip", rFoot: "rKn" };
const CHILD = { lClav: "lSh", lSh: "lEl", lEl: "lHand", rClav: "rSh", rSh: "rEl", rEl: "rHand", lHip: "lKn", lKn: "lFoot", rHip: "rKn", rKn: "rFoot" };
const VCHILD = { leftShoulder: "leftUpperArm", leftUpperArm: "leftLowerArm", leftLowerArm: "leftHand", rightShoulder: "rightUpperArm", rightUpperArm: "rightLowerArm",
  rightLowerArm: "rightHand", leftUpperLeg: "leftLowerLeg", leftLowerLeg: "leftFoot", rightUpperLeg: "rightLowerLeg", rightLowerLeg: "rightFoot" };
const SAME_AS = { lHand: "lEl", rHand: "rEl" };
const FINGERS = ["Index", "Middle", "Ring", "Little"], SEGS = ["Proximal", "Intermediate", "Distal"];
const _m = new THREE.Matrix4(), _inv4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _iq = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3(), _t = new THREE.Matrix4();
const OUR_HEIGHT = 1.95;          // our characters' height inside their own (scaled) group, see rig.js

class Avatar {
  constructor(obj, vrm, hair, look) {
    this.obj = obj; this.vrm = vrm; this.hair = hair; this.w = {}; this.held = { r: {}, l: {} };
    this.root = new THREE.Group(); this.root.name = "vrm"; obj.add(this.root); this.root.add(vrm.scene);
    vrm.scene.traverse(o => { if (o.isMesh && [].concat(o.material).some(isHairMat)) o.visible = !hair; });   // a body file that still has its own hair
    this.measure();
    if (hair) { this.root.add(hair.scene); this.fitHair(); }
    this.tint(look);
    // our own model stays (animations, clicks) but is not drawn
    const mirror = obj.children.find(c => c.userData.mirror);
    mirror?.traverse(o => { if (o.isMesh || o.isSprite) { o.visible = false; o.userData.vrmHidden = true; } });
  }
  local(o, out) { return out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_inv4); }
  rot(o, out) { _m.copy(_inv4).multiply(o.matrixWorld).decompose(_p, out, _s); return out; }
  measure() {
    // our rig in its rest pose, in the character's own space
    const J = this.obj.userData.rig, A = this.obj.userData.anim;
    for (const k in A.rest) J[k]?.rotation?.copy(A.rest[k]);
    J.hips.position.y = A.hipsY;
    this.obj.updateMatrixWorld(true); _inv4.copy(this.obj.matrixWorld).invert();
    const rest = this.rest = { q: {}, dir: {}, hips: this.local(J.hips, new THREE.Vector3()) };
    rest.hipsY = rest.hips.y;
    for (const k in J_OF) if (J[k]) rest.q[k] = this.rot(J[k], new THREE.Quaternion());
    for (const k in CHILD) if (J[k] && J[CHILD[k]]) rest.dir[k] = this.local(J[CHILD[k]], new THREE.Vector3()).sub(this.local(J[k], new THREE.Vector3())).normalize();
    // the VRM at our height, and the turn from each of its T-pose bones to our rest direction
    const v = this.vrm, H = v.humanoid; H.resetNormalizedPose(); v.scene.scale.setScalar(1); v.update(0); v.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(v.scene), k = OUR_HEIGHT / (box.max.y - box.min.y);
    v.scene.scale.setScalar(k); v.scene.updateMatrixWorld(true);
    const pos = n => H.getNormalizedBoneNode(n).getWorldPosition(new THREE.Vector3());
    this.base = {};
    for (const j in J_OF) {
      if (!H.getNormalizedBoneNode(J_OF[j])) continue;
      const jj = SAME_AS[j] || j;
      this.base[j] = rest.dir[jj] && VCHILD[J_OF[jj]] ? new THREE.Quaternion().setFromUnitVectors(pos(VCHILD[J_OF[jj]]).sub(pos(J_OF[jj])).normalize(), rest.dir[jj]) : new THREE.Quaternion();
    }
    v.restHips = H.getNormalizedBoneNode("hips").position.clone();
  }
  fitHair() {
    const v = this.vrm, h = this.hair;
    v.humanoid.resetNormalizedPose(); v.update(0); h.humanoid.resetNormalizedPose();
    h.scene.scale.copy(v.scene.scale); h.scene.position.set(0, 0, 0); h.update(0);
    this.root.updateMatrixWorld(true);
    const a = v.humanoid.getRawBoneNode("head").getWorldPosition(new THREE.Vector3()), b = h.humanoid.getRawBoneNode("head").getWorldPosition(new THREE.Vector3());
    this.hairOff = this.root.worldToLocal(a.clone()).sub(this.root.worldToLocal(b.clone()));
    h.restHips = h.humanoid.getNormalizedBoneNode("hips").position.clone();
    h.scene.position.copy(this.hairOff); h.scene.updateMatrixWorld(true); h.springBoneManager?.reset();
  }
  tint(look) {
    const hc = look?.hairColor ?? 0, ec = look?.eyeColor ?? 2;
    paint([...mats(this.vrm, isHairMat), ...mats(this.hair, isHairMat)], hc, true);
    paint(mats(this.vrm, m => /Brow/i.test(m?.name || "")), hc);
    paint(mats(this.vrm, m => /EyeIris|Iris/i.test(m?.name || "")), ec);
    paintSkin(mats(this.vrm, isSkinMat), look?.skin);
  }
  update(dt) {
    const obj = this.obj, J = obj.userData.rig, H = this.vrm.humanoid;
    obj.updateMatrixWorld(true); _inv4.copy(obj.matrixWorld).invert();
    for (const k in J_OF) {
      const node = H.getNormalizedBoneNode(J_OF[k]); if (!node || !J[k] || !this.rest.q[k]) continue;
      this.rot(J[k], _q); _d.copy(_q).multiply(_iq.copy(this.rest.q[k]).invert());
      const w = (this.w[k] ||= new THREE.Quaternion()).copy(_d).multiply(this.base[k]);
      const par = PARENT[k] ? this.w[PARENT[k]] : null;
      node.quaternion.copy(par ? _iq.copy(par).invert().multiply(w) : w);
    }
    const hp = this.local(J.hips, _a).sub(this.rest.hips), sc = this.vrm.restHips.y / this.rest.hipsY;
    H.getNormalizedBoneNode("hips").position.copy(this.vrm.restHips).addScaledVector(hp, sc);
    this.vrm.update(dt);
    if (this.hair) {
      const B = this.hair.humanoid;
      for (const name in H.humanBones) { const a = H.getNormalizedBoneNode(name), b = B.getNormalizedBoneNode(name); if (a && b) b.quaternion.copy(a.quaternion); }
      B.getNormalizedBoneNode("hips").position.copy(this.hair.restHips).add(H.getNormalizedBoneNode("hips").position).sub(this.vrm.restHips);
      this.hair.update(dt);
    }
    this.holdWeapons();
  }
  curl(side, a) {
    const H = this.vrm.humanoid, sg = side === "left" ? -1 : 1;
    for (const f of FINGERS) for (const s of SEGS) { const n = H.getNormalizedBoneNode(side + f + s); if (n) n.rotation.set(0, 0, sg * a * 1.35); }
    for (const s of ["Proximal", "Distal"]) { const n = H.getNormalizedBoneNode(side + "Thumb" + s); if (n) n.rotation.set(0, -sg * a * 0.5, 0); }
  }
  holdWeapons() {
    // a copy of our weapon, moved from our hand to the VRM's hand (same turn: the arms follow ours)
    const J = this.obj.userData.rig; this.root.updateMatrixWorld(true);
    const rootInv = _m.copy(this.root.matrixWorld).invert();
    for (const [k, hand, side] of [["r", J.rHand, "right"], ["l", J.lHand, "left"]]) {
      const H = this.held[k]; let src = null;
      hand?.traverse(o => { if (!src && o.userData.isWeapon) src = o; });
      this.curl(side, src ? 1 : 0.15);
      if (!src) { if (H.copy) H.copy.visible = false; continue; }
      if (src !== H.src) {
        if (H.copy) this.root.remove(H.copy);
        H.src = src; H.copy = src.clone(true); H.copy.matrixAutoUpdate = false;
        H.copy.traverse(o => { o.visible = true; o.raycast = () => {}; delete o.userData.vrmHidden; }); this.root.add(H.copy);
      }
      H.copy.visible = true;
      hand.getWorldPosition(_a); this.vrm.humanoid.getRawBoneNode(side + "Hand").getWorldPosition(_b);
      _b.add(_e.copy(_b).sub(this.vrm.humanoid.getRawBoneNode(side + "LowerArm").getWorldPosition(_p)).multiplyScalar(0.35));
      H.copy.matrix.copy(rootInv).multiply(_t.makeTranslation(_b.sub(_a))).multiply(src.matrixWorld); H.copy.matrixWorldNeedsUpdate = true;
    }
  }
}

// put the VRM character on one of our characters (when the files are there); safe to call again after a change
export function attachVrm(obj, app) {
  const body = vrmBodyFor(app); if (!body || !obj?.userData?.rig) return false;
  const g = app.look?.gender === "f" ? "f" : "m";
  const hairName = app.look?.vhair && has(app.look.vhair) && app.look.vhair.startsWith(`hair_${g}_`) ? app.look.vhair : vrmDefaultHair(g);
  const req = {}; obj.userData.vrmReq = req;
  Promise.all([loadVrm(body), hairName ? loadVrm(hairName) : null]).then(([v, h]) => {
    if (obj.userData.vrmReq !== req) return;                 // rebuilt or changed meanwhile
    obj.userData.vrmAv?.root.removeFromParent();
    const av = new Avatar(obj, v, h, app.look);
    obj.userData.vrmAv = av;
    obj.userData.afterAnim = dt => av.update(dt);
    av.update(0);
  }).catch(e => console.warn("VRM", e));
  return true;
}
