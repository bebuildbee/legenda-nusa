// VRM characters (made in VRoid Studio) shown in place of our modelled characters.
// The files stay private on the server laptop: only logged-in accounts on its list get them (server.js, serveVrm).
// Our own rig still runs every animation: each frame its pose is copied onto the VRM's bones (retargeting).
import { ANIM_ASSIGN } from "./anim_tweaks.js";
import * as THREE from "./lib/three.min.js";
import { GLTFLoader } from "./lib/vrm/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "./lib/vrm/three-vrm.module.js";
import { COLORS18 } from "./anime.js";
import { SKINS } from "./rig.js";

export const VRMX = { on: false, list: null, base: "", token: "" };
// our job ids -> the names of the VRoid files
const BODY_OF = { novice: "novice", swordsman: "jawara", mage: "pawang", archer: "pemanah", thief: "maling", acolyte: "acolyte", merchant: "makelar",
  knight: "ksatria", hero: "pendekar", assassin: "jagal", rogue: "penyamun", alchemist: "apoteker",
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
const got = new Map();                      // bytes received so far per file (for the loading bar)
function fetchBuf(name) {
  const key = `${name}@${ver(name)}`;
  if (bufs.has(key)) return bufs.get(key);
  const p = (async () => {
    const cacheKey = `https://ln-vrm.local/${name}.vrm?v=${ver(name)}`;          // a made-up address: only a label for the cache
    let cache = null;
    try { cache = await caches.open("ln-vrm"); const hit = await cache.match(cacheKey); if (hit) { const b = await hit.arrayBuffer(); got.set(name, b.byteLength); return b; } } catch {}
    const r = await fetch(`${VRMX.base}/vrm/${name}.vrm`, { headers: headers(), cache: "no-store" });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    let buf;
    if (r.body?.getReader) {
      const rd = r.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got.set(name, n); }
      const u = new Uint8Array(n); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } buf = u.buffer;
    } else buf = await r.arrayBuffer();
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
// every copy of one file shares the first copy's textures (the GPU holds each picture once, however many NPCs wear it)
const TEX_PROPS = ["map", "shadeMultiplyTexture", "normalMap", "emissiveMap", "matcapTexture", "rimMultiplyTexture", "shadingShiftTexture", "outlineWidthMultiplyTexture", "uvAnimationMaskTexture"];
const sharedTex = new Map();
function shareTextures(name, scene) {
  const kept = new Set(), dropped = new Set();
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of TEX_PROPS) {
    const t = m[k]; if (!t?.isTexture) continue;
    const key = `${name}|${t.name}|${t.image?.width}x${t.image?.height}|${k === "normalMap" ? "n" : "c"}`;
    const have = sharedTex.get(key);
    if (have && have !== t) { m[k] = have; dropped.add(t); } else { sharedTex.set(key, t); kept.add(t); }
  } });
  for (const t of dropped) if (!kept.has(t)) t.dispose();        // its picture is freed with it (never closed: copies can share one picture)
}
// phones: shrink textures before they reach the GPU (a 1024 picture holds 4x the memory of a 512 one; iPhone Safari restarts the tab when memory runs out)
// drawn through a canvas: iPhone Safari ignores createImageBitmap's resize options
async function shrinkImage(img, max) {
  const w = img.width, h = img.height, k = max / Math.max(w, h);
  const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, cv.width, cv.height);
  try { img.close?.(); } catch {}
  try { const b = await createImageBitmap(cv); cv.width = cv.height = 0; return b; } catch { return cv; }
}
async function shrinkTextures(scene) {
  const max = Q.tex; if (!max) return;
  const done = new Map(), jobs = [];
  scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of TEX_PROPS) {
    const t = m[k], img = t?.image; if (!t?.isTexture || !img || !(Math.max(img.width, img.height) > max)) continue;
    if (!done.has(img)) done.set(img, shrinkImage(img, max).catch(() => null));
    jobs.push(done.get(img).then(b => { if (b) { t.image = b; t.needsUpdate = true; } }));
  } });
  await Promise.all(jobs);
}
function loadVrm(name) {
  return fetchBuf(name).then(buf => new Promise((ok, fail) => loader.parse(buf.slice(0), "", g => ok(g), fail))).then(async g => {
    const v = g.userData.vrm; VRMUtils.removeUnnecessaryVertices(g.scene); VRMUtils.combineSkeletons?.(g.scene); VRMUtils.rotateVRM0(v);
    await shrinkTextures(v.scene);
    if (Q.tex) bufs.delete(`${name}@${ver(name)}`);                 // phones: drop the raw file from memory (the browser cache still has it)
    shareTextures(name, v.scene);
    v.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.raycast = () => {}; });   // clicks still hit our (hidden) model
    return v;
  });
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
  const hex = typeof idx === "string" ? idx : SKINS[idx];
  if (!hex) return;
  const want = new THREE.Color(hex);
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
const _grip = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3(), _t = new THREE.Matrix4();
const OUR_HEIGHT = 1.95;          // our characters' height inside their own (scaled) group, see rig.js

// ---------- Mixamo clips (anim_mixamo.vrm, private like the bodies): idle, walk, fighting stances and attacks ----------
let animPack = null, animData = null;
function loadAnims() {
  if (animPack || !has("anim_mixamo")) return animPack;
  animPack = fetchBuf("anim_mixamo").then(buf => {
    const n = new DataView(buf).getUint32(4, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    for (const c of Object.values(meta.clips)) {
      c.Q = new Int16Array(buf, base + c.q[0], c.q[1] / 2); c.P = new Float32Array(buf.slice(base + c.p[0], base + c.p[0] + c.p[1]));
    }
    return (animData = meta);
  }).catch(e => { console.warn("anims", e); return null; });
  return animPack;
}
// the basic attack poses of our rig (skills have their own and keep our animations until they get clips)
const BASIC = new Set(["punch3", "clawswipe", "spearthrust", "knightslash", "shieldbash", "strum", "hammer", "cardthrow", "punch", "hook", "kick",
  "slash1", "slash2", "stab", "thrust", "draw", "doublestab", "overhead", "greatslash", "greatsweep", "heavy", "swing"]);
// a job can swap one of those poses for its own (Animation Studio: ANIM_ASSIGN, e.g. the Merchant's makelar_kapak): still a basic attack
for (const map of Object.values(ANIM_ASSIGN || {})) for (const [pose, custom] of Object.entries(map)) if (BASIC.has(pose)) BASIC.add(custom);
const STANCE = { unarmed: "stance_unarmed", "1h": "stance_1h", "2h": "stance_2h", dagger: "stance_knife", twin: "stance_knife", claw: "stance_claw", instrument: "stance_instrument",
  spear: "stance_pole", staff: "stance_pole", cards: "stance_pole", bow: "stance_bow" };
const ATTACKS = { unarmed: ["atk_unarmed_1", "atk_unarmed_2", "atk_unarmed_3"], dagger: ["atk_dagger_1", "atk_dagger_3"], twin: ["atk_dagger_1", "atk_dagger_2"], claw: ["atk_claw_1", "atk_claw_2"],
  "1h": ["atk_1h_1", "atk_1h_2"], "1h+shield": ["atk_1h_1", "atk_1h_2", "atk_shield"], "2h": ["atk_2h_1"],
  spear: ["atk_spear_1"], bow: ["atk_bow"], staff: ["atk_staff"], cards: ["atk_cards"], instrument: ["atk_instrument"] };

// a copy of a weapon without its userData: some (katar, knuckles) point back at the character, which clone() can't copy
function cloneBare(src) {
  const saved = []; src.traverse(o => { saved.push([o, o.userData]); o.userData = {}; });
  try { return src.clone(true); } finally { for (const [o, u] of saved) o.userData = u; }
}
class Avatar {
  constructor(obj, vrm, hair, look, kid) {
    this.obj = obj; this.vrm = vrm; this.hair = hair; this.w = {}; this.held = { r: {}, l: {} };
    if (kid) this.kidK = 0.95;
    this.sizeK = !kid && look?.gender !== "f" ? 1.15 : 1;     // grown men 15% bigger than the women
    this.female = look?.gender === "f"; this.cw = 0; this.combo = 0; this.lastAtk = -9; this.time = 0;
    const pk = loadAnims(); if (pk) pk.then(d => { if (d) this.initClips(d); });                  // the grown-up body a bit smaller, and its head (with the hair) bigger: a child's proportions
    this.root = new THREE.Group(); this.root.name = "vrm"; obj.add(this.root); this.root.add(vrm.scene);
    vrm.scene.traverse(o => { if (o.isMesh && [].concat(o.material).some(isHairMat)) o.visible = !hair; });   // a body file that still has its own hair
    this.measure();
    if (hair) { this.root.add(hair.scene); this.fitHair(); }
    // clicks and the hover cursor find the character through our own (hidden, simple) model: testing the ray against
    // a skinned VRoid body bends every triangle through the skeleton, far too slow to do every frame
    for (const m of [vrm, hair]) m?.scene.traverse(o => { if (o.isMesh) o.raycast = () => {}; });
    if (kid) for (const m of [vrm, hair]) { const h = m?.humanoid.getRawBoneNode("head"); if (h) h.scale.setScalar(1.3); }
    this.tint(look);
    // our own model stays (animations, clicks) but is not drawn
    const mirror = obj.children.find(c => c.userData.mirror);
    mirror?.traverse(o => { if (o.isMesh || o.isSprite) { o.visible = false; o.userData.vrmHidden = true; } });
  }
  initClips(d) {
    const H = this.vrm.humanoid, hh = this.vrm.restHips.y;           // hips height in the VRM's own units
    this.mixer = new THREE.AnimationMixer(this.vrm.scene); this.acts = {}; this.clipNodes = new Set();
    for (const [key, c] of Object.entries(d.clips)) {
      const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / d.fps;
      const tracks = [];
      c.bones.forEach((b, k) => {
        const node = H.getNormalizedBoneNode(b); if (!node) return;
        this.clipNodes.add(node);
        const v = new Float32Array(c.n * 4); for (let i = 0; i < v.length; i++) v[i] = c.Q[k * c.n * 4 + i] / 32767;
        tracks.push(new THREE.QuaternionKeyframeTrack(node.name + ".quaternion", times, v));
        if (b === "hips") { const p = new Float32Array(c.P.length); for (let i = 0; i < p.length; i++) p[i] = c.P[i] * hh; tracks.push(new THREE.VectorKeyframeTrack(node.name + ".position", times, p)); }
      });
      const a = this.mixer.clipAction(new THREE.AnimationClip(key, c.dur, tracks));
      if (!c.loop) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      a.meta = c; this.acts[key] = a;
    }
    this.hipsNode = H.getNormalizedBoneNode("hips");
  }
  play(key, fade = 0.22, restart = false) {
    const a = this.acts[key]; if (!a) return;
    if (this.cur === a && !restart) return;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (this.cur && this.cur !== a) this.cur.crossFadeTo(a, fade, false); else a.fadeIn(fade);
    this.cur = a;
  }
  // which clip fits what the character is doing now (null: our own rig animates it)
  pickClip(s, dt) {
    if (!this.acts) return null;
    const cat = this.obj.userData.wcat || "unarmed", act = s?.action;
    this.time += dt;
    if (s?.dead) return "death";
    if (s?.sit) return null;
    if (act && !BASIC.has(act.name)) { this.atk = null; return null; }            // a skill: our animation for now
    if (act) {
      const fresh = act.name !== this.lastName || act.k < (this.lastK ?? 1) - 0.05;
      this.lastName = act.name; this.lastK = act.k;
      if (fresh) {
        const list = ATTACKS[cat === "1h" && this.obj.userData.hasShield ? "1h+shield" : cat];     // with a shield every third blow is a bash
        if (!list) { this.atk = null; return null; }
        if (this.time - this.lastAtk > 2.5) this.combo = 0;
        this.atk = list[this.combo++ % list.length]; this.lastAtk = this.time; this.atkNew = true;
      }
      return this.atk;
    }
    this.lastName = null; this.lastK = null;
    if (this.atk && this.cur?.meta === this.acts[this.atk]?.meta && this.cur.isRunning() && !s?.moving) return this.atk;   // let the blow finish
    this.atk = null;
    if (s?.moving) return this.female ? "walk_f" : "walk_m";
    if (s?.combat && STANCE[cat]) return STANCE[cat];
    if (this.isNpc && this.acts[this.female ? "stand_f" : "stand_m"]) return this.female ? "stand_f" : "stand_m";   // NPCs hold a still standing pose
    return this.female ? "idle_f" : "idle_m";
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
    const box = new THREE.Box3().setFromObject(v.scene), k = (this.kidK ? this.obj.userData.height * this.kidK : OUR_HEIGHT * this.sizeK) / (box.max.y - box.min.y);   // kids: their own (small) height
    v.scene.scale.setScalar(k); v.scene.updateMatrixWorld(true);
    const pos = n => H.getNormalizedBoneNode(n).getWorldPosition(new THREE.Vector3());
    this.base = {};
    for (const j in J_OF) {
      if (!H.getNormalizedBoneNode(J_OF[j])) continue;
      const jj = SAME_AS[j] || j;
      this.base[j] = rest.dir[jj] && VCHILD[J_OF[jj]] ? new THREE.Quaternion().setFromUnitVectors(pos(VCHILD[J_OF[jj]]).sub(pos(J_OF[jj])).normalize(), rest.dir[jj]) : new THREE.Quaternion();
    }
    v.restHips = H.getNormalizedBoneNode("hips").position.clone();
    // X = inverse(our hand's rest turn) x base: the VRM hand's turn = our hand's turn x X (both in the character's space)
    this.handX = {};
    for (const hk of ["rHand", "lHand"]) if (rest.q[hk] && this.base[hk]) this.handX[hk] = rest.q[hk].clone().invert().multiply(this.base[hk]);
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
    const obj = this.obj, J = obj.userData.rig, H = this.vrm.humanoid, s = obj.userData.animS;
    obj.updateMatrixWorld(true); _inv4.copy(obj.matrixWorld).invert();
    // our speed over the ground, for the walk clip's pace
    const px = obj.position.x, pz = obj.position.z;
    if (this.px != null && dt > 0) this.vel = (this.vel || 0) * 0.8 + 0.2 * Math.hypot(px - this.px, pz - this.pz) / dt;
    this.px = px; this.pz = pz;
    const key = this.pickClip(s, dt);
    if (key && this.acts?.[key]) {
      const restart = this.atkNew && key === this.atk; this.atkNew = false;
      this.play(key, key === "death" ? 0.3 : restart ? 0.12 : 0.25, restart);
      const a = this.acts[key];
      if (key.startsWith("walk")) {
        const hipsW = this.vrm.restHips.y * this.vrm.scene.scale.y * (obj.scale.y || 1);
        a.setEffectiveTimeScale(THREE.MathUtils.clamp((this.vel || 0) / (a.meta.stride * hipsW), 0.6, 2.2) * (this.isNpc ? 1 : 0.75));   // players: 25% calmer steps, same speed
      } else if (key.startsWith("atk")) a.setEffectiveTimeScale(key === "atk_instrument" ? 1.1 : THREE.MathUtils.clamp(a.meta.dur / 1.05, 1.35, 2.6));   // long Mixamo moves sped up so the blow lands with the hit
      else a.setEffectiveTimeScale(1);
    }
    const want = key && this.acts?.[key] ? 1 : 0;
    this.cw += (want - this.cw) * Math.min(1, dt * 9); if (Math.abs(want - this.cw) < 0.01) this.cw = want;
    if (this.cw > 0) {
      this.mixer.update(dt);
      this.clipQ ||= new Map(); for (const n of this.clipNodes) (this.clipQ.get(n) || this.clipQ.set(n, new THREE.Quaternion()).get(n)).copy(n.quaternion);
      (this.clipHips ||= new THREE.Vector3()).copy(this.hipsNode.position);
    }
    if (this.cw >= 1) { this.finish(dt, true); return; }
    if (this.cw > 0) for (const n of this.clipNodes) n.quaternion.identity();
    for (const k in J_OF) {
      const node = H.getNormalizedBoneNode(J_OF[k]); if (!node || !J[k] || !this.rest.q[k]) continue;
      this.rot(J[k], _q); _d.copy(_q).multiply(_iq.copy(this.rest.q[k]).invert());
      const w = (this.w[k] ||= new THREE.Quaternion()).copy(_d).multiply(this.base[k]);
      const par = PARENT[k] ? this.w[PARENT[k]] : null;
      node.quaternion.copy(par ? _iq.copy(par).invert().multiply(w) : w);
    }
    const hp = this.local(J.hips, _a).sub(this.rest.hips), sc = this.vrm.restHips.y / this.rest.hipsY;
    H.getNormalizedBoneNode("hips").position.copy(this.vrm.restHips).addScaledVector(hp, sc);
    if (this.cw > 0) {                                   // fading between our rig and a clip
      for (const n of this.clipNodes) n.quaternion.slerp(this.clipQ.get(n), this.cw);
      this.hipsNode.position.lerp(this.clipHips, this.cw);
    }
    this.finish(dt, this.cw > 0.5);
  }
  // outlines are a second draw of every outlined mesh: NPCs never have them, players only on Medium and High
  setOutline(on) {
    if (this.olOn === on) return; this.olOn = on;
    for (const m of [this.vrm, this.hair]) m?.scene.traverse(o => { if (o.isMesh) for (const mt of [].concat(o.material)) if (mt.isOutline) mt.visible = on; });
  }
  finish(dt, clipHands) {
    const H = this.vrm.humanoid;
    this.clipHands = clipHands;
    this.setOutline(!this.isNpc && Q.pcOutline);
    // hair and cloth physics only near the player (it is the costliest part of a VRoid character on the CPU)
    const near = !viewAt || Math.hypot(this.obj.position.x - viewAt.x, this.obj.position.z - viewAt.z) < Q.springR;
    if (near !== this.physOn) { this.physOn = near; if (near) { this.vrm.springBoneManager?.reset(); this.hair?.springBoneManager?.reset(); } }
    const sb = this.vrm.springBoneManager; if (!near) this.vrm.springBoneManager = undefined;
    this.vrm.update(dt);
    this.vrm.springBoneManager = sb;
    if (this.hair) {
      const B = this.hair.humanoid;
      for (const name in H.humanBones) { const a = H.getNormalizedBoneNode(name), b = B.getNormalizedBoneNode(name); if (a && b) b.quaternion.copy(a.quaternion); }
      B.getNormalizedBoneNode("hips").position.copy(this.hair.restHips).add(H.getNormalizedBoneNode("hips").position).sub(this.vrm.restHips);
      const hsb = this.hair.springBoneManager; if (!this.physOn) this.hair.springBoneManager = undefined;
      this.hair.update(dt);
      this.hair.springBoneManager = hsb;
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
      if (src || !this.clipHands) this.curl(side, src ? 1 : 0.15);
      if (!src) { if (H.copy) H.copy.visible = false; continue; }
      if (src !== H.src) {
        if (H.copy) this.root.remove(H.copy);
        H.src = src; H.copy = cloneBare(src); H.copy.matrixAutoUpdate = false;
        H.copy.traverse(o => { o.visible = true; o.raycast = () => {}; delete o.userData.vrmHidden; }); this.root.add(H.copy);
      }
      H.copy.visible = true;
      this.vrm.humanoid.getRawBoneNode(side + "Hand").getWorldPosition(_b);
      _b.add(_e.copy(_b).sub(this.vrm.humanoid.getRawBoneNode(side + "LowerArm").getWorldPosition(_p)).multiplyScalar(0.35));
      // the weapon keeps its grip in our hand, put on the VRM hand with the VRM hand's turn
      // (our hand's turn = the VRM hand's turn x the constant offset between the two rigs at rest)
      const hk = k === "r" ? "rHand" : "lHand", X = this.handX?.[hk];
      if (X) {
        _grip.copy(hand.matrixWorld).invert().multiply(src.matrixWorld);                       // weapon in our hand's frame
        hand.matrixWorld.decompose(_p, _q, _s);
        this.vrm.humanoid.getNormalizedBoneNode(side + "Hand").getWorldQuaternion(_d);
        _d.multiply(_iq.copy(X).invert());
        _t.compose(_b, _d, _s).multiply(_grip);
        H.copy.matrix.copy(rootInv).multiply(_t);
      } else {
        hand.getWorldPosition(_a);
        H.copy.matrix.copy(rootInv).multiply(_t.makeTranslation(_b.sub(_a))).multiply(src.matrixWorld);
      }
      H.copy.matrixWorldNeedsUpdate = true;
    }
  }
}

// put the VRM character on one of our characters (when the files are there); safe to call again after a change
export function attachVrm(obj, app, remote) {
  const body = vrmBodyFor(app); if (!body || !obj?.userData?.rig) return false;
  // Very Low graphics: other players wear a VRoid body only while they are among the nearest few (pcVrmTick)
  if (remote && Q.pcMax < 99) { obj.userData.vrmApp = app; obj.userData.vrmDeferred = true; return true; }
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

// =====================================================================
// NPCs on VRoid bodies: townsfolk wear the npc_<n>_<m|f>_body files; each NPC gets its own outfit variant
// (painted textures packed in npc_outfits.vrm), skin, hairstyle and hair colour, all picked from its id.
// Only the nearest few NPCs wear a VRoid body at a time; the rest keep our own models.
// =====================================================================
const NPC_NEAR = 45, NPC_FAR = 55;
// set by the game's graphics quality (main.js GFX): NPC count, player outlines, hair/cloth physics radius
const Q = { npcMax: 8, pcOutline: true, springR: 10, tex: 0, pcMax: 99 };     // tex: largest texture size (0 = as made)
let viewAt = null;                                   // the local player's position (for the physics radius)
export function vrmQuality(q) { if (q) Object.assign(Q, q); }
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
let outfits = null;                       // { meta, buf }
function loadOutfits() {
  if (outfits || !has("npc_outfits")) return outfits;
  outfits = fetchBuf("npc_outfits").then(buf => {
    const dv = new DataView(buf), n = dv.getUint32(4, true);
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
    return { meta, buf, base: 8 + n, tex: new Map() };
  }).catch(e => { console.warn("npc outfits", e); return null; });
  return outfits;
}
function outfitTex(O, garment, i, like) {
  const key = garment + "_" + i;
  if (O.tex.has(key)) return O.tex.get(key);
  const e = O.meta.garments[garment]?.[i - 1]; if (!e) return Promise.resolve(null);
  const p = createImageBitmap(new Blob([new Uint8Array(O.buf, O.base + e.off, e.len)], { type: "image/webp" }),
    { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }).then(bmp => Q.tex && Math.max(bmp.width, bmp.height) > Q.tex ? shrinkImage(bmp, Q.tex) : bmp).then(bmp => {
    const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
    if (like) { t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.magFilter = like.magFilter; t.minFilter = like.minFilter; t.anisotropy = like.anisotropy; }
    t.needsUpdate = true; return t;
  }).catch(() => null);
  O.tex.set(key, p); return p;
}
function npcBodyFor(e) {
  const L = e.look || {}; if (L.tuyul) return null;
  const g = L.look?.gender === "f" ? "f" : "m";
  const job = L.outfit && BODY_OF[L.outfit] && has(`${BODY_OF[L.outfit]}_${g}_body`) ? `${BODY_OF[L.outfit]}_${g}_body` : null;   // guild masters wear their job
  if (job) return { body: job, own: true };
  const list = (VRMX.list || []).map(f => f.name).filter(n => new RegExp(`^npc_\\d+_${g}_body$`).test(n)).sort();
  return list.length ? { body: list[hash(e.id) % list.length], own: false } : null;
}
async function dressNpc(e, v, pick) {
  if (pick.own) return;
  const O = await loadOutfits(); if (!O) return;
  const slots = O.meta.bodies[pick.body.replace(/_body$/, "")]; if (!slots) return;
  for (const m of mats(v, m => /_CLOTH/i.test(m?.name || ""))) {
    const slot = Object.keys(slots).find(k => m.name.includes(k)); if (!slot) continue;
    const garment = slots[slot], n = O.meta.garments[garment]?.length || 0;
    const i = hash(e.id + slot) % (n + 1);                  // 0 = the body's own paint
    if (!i) continue;
    const t = await outfitTex(O, garment, i, m.map); if (!t) continue;
    m.map = t; if (m.shadeMultiplyTexture) m.shadeMultiplyTexture = t; m.needsUpdate = true;
  }
}
const npcOn = new Set(); let npcBusy = 0, npcT = 0, npcWant = new Set();
if (typeof window !== "undefined") window.__npcVrm = () => [...npcOn].map(e => [e.id, e.obj.userData.vrmAv ? "on" : "loading"]);
function npcAttach(e) {
  const pick = npcBodyFor(e); if (!pick) { e.vrmSkip = true; return; }
  const L = e.look || {}, g = L.look?.gender === "f" ? "f" : "m", hairs = vrmHairs(g);
  const hairName = hairs.length ? hairs[hash(e.id + "hair") % hairs.length] : null;
  const look = { gender: g, hairColor: L.look?.hairColor ?? 0, eyeColor: [1, 2, 2, 3, 0][hash(e.id + "eye") % 5], skin: L.skin };
  const req = {}; e.obj.userData.vrmReq = req; npcBusy++; npcOn.add(e);
  Promise.all([loadVrm(pick.body), hairName ? loadVrm(hairName) : null]).then(async ([v, h]) => {
    await dressNpc(e, v, pick);
    if (e.obj.userData.vrmReq !== req || !npcOn.has(e)) { disposeVrm(v); if (h) disposeVrm(h); return; }
    const av = new Avatar(e.obj, v, h, look, !!(e.look || {}).kid); av.isNpc = true;
    e.obj.userData.vrmAv = av; e.obj.userData.afterAnim = dt => av.update(dt); av.update(0);
  }).catch(err => { console.warn("NPC VRM", err); e.vrmSkip = true; npcOn.delete(e); })
    .finally(() => { npcBusy--; npcT = 0; });
}
function disposeVrm(v) { v?.scene.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); for (const m of [].concat(o.material)) m.dispose?.(); } }); }
function npcDetach(e) {
  npcOn.delete(e); const u = e.obj.userData; u.vrmReq = null;
  const av = u.vrmAv; if (!av) return;
  av.root.removeFromParent(); disposeVrm(av.vrm); if (av.hair) disposeVrm(av.hair);
  e.obj.traverse(o => { if (o.userData.vrmHidden) { o.visible = true; delete o.userData.vrmHidden; } });
  u.vrmAv = null; u.afterAnim = null;
}
// call every frame with the live entity list and the player's position
export function npcVrmTick(entities, at, dt) {
  viewAt = at;
  if ((npcT -= dt) > 0) return; npcT = 0.4;
  for (const e of npcOn) if (!entities.includes(e) || !VRMX.on) npcDetach(e);
  if (!VRMX.on) return;
  const d = e => Math.hypot(e.obj.position.x - at.x, e.obj.position.z - at.z);
  const cand = entities.filter(e => e.type === "npc" && !e.vrmSkip && e.obj?.userData?.rig).map(e => [d(e), e]).sort((a, b) => a[0] - b[0]);
  const want = new Set(cand.filter(([dd]) => dd < NPC_NEAR).slice(0, Q.npcMax).map(([, e]) => e));
  npcWant = want;
  for (const [dd, e] of cand) if (npcOn.has(e) && !want.has(e) && (dd > NPC_FAR || npcOn.size > Q.npcMax)) npcDetach(e);
  if (npcBusy >= 2) return;
  for (const e of want) if (!npcOn.has(e) && npcOn.size < Q.npcMax) { npcAttach(e); npcT = 0.05; break; }     // at most two loading at once: no hitch
}

// Very Low graphics: the nearest Q.pcMax other players wear their VRoid body, the rest keep our own models
const pcOn = new Set(); let pcT = 0;
function objDetach(obj) {
  const u = obj.userData; u.vrmReq = null;
  const av = u.vrmAv; if (!av) return;
  av.root.removeFromParent(); disposeVrm(av.vrm); if (av.hair) disposeVrm(av.hair);
  obj.traverse(o => { if (o.userData.vrmHidden) { o.visible = true; delete o.userData.vrmHidden; } });
  u.vrmAv = null; u.afterAnim = null;
}
export function pcVrmTick(entities, at, dt) {
  if ((pcT -= dt) > 0) return; pcT = 0.5;
  const alive = new Set(entities.filter(e => e.type === "pc" && e.obj?.userData?.vrmDeferred).map(e => e.obj));
  for (const o of pcOn) if (!alive.has(o) || !VRMX.on) { objDetach(o); pcOn.delete(o); }
  if (!VRMX.on) return;
  const d = o => Math.hypot(o.position.x - at.x, o.position.z - at.z);
  const cand = [...alive].map(o => [d(o), o]).sort((a, b) => a[0] - b[0]);
  const want = new Set(cand.filter(([dd]) => dd < 30).slice(0, Q.pcMax).map(([, o]) => o));
  for (const o of [...pcOn]) if (!want.has(o)) { objDetach(o); pcOn.delete(o); }
  for (const o of want) if (!pcOn.has(o)) { pcOn.add(o); o.userData.vrmDeferred = false; attachVrm(o, o.userData.vrmApp); o.userData.vrmDeferred = true; break; }   // one at a time
}

// everything the opening scene needs, downloaded before the world is shown: the player's body and hair, the townsfolk
// bodies, their outfits and every hairstyle (NPCs pick from them). onProgress(0..1)
export async function vrmPreload(app, onProgress) {
  if (!VRMX.on) return;
  const names = new Set((VRMX.list || []).map(f => f.name).filter(n => /^npc_\d+_[mf]_body$|^npc_outfits$|^anim_mixamo$|^hair_[mf]_/.test(n)));
  const b = vrmBodyFor(app); if (b) names.add(b);
  const list = [...names], size = n => VRMX.list.find(f => f.name === n)?.size || 1, total = list.reduce((a, n) => a + size(n), 0);
  const tick = setInterval(() => onProgress?.(Math.min(1, list.reduce((a, n) => a + Math.min(size(n), got.get(n) || 0), 0) / total)), 200);
  try { await Promise.all(list.map(n => fetchBuf(n).catch(() => null))); } finally { clearInterval(tick); onProgress?.(1); }
}
// true once the player (if it wears one) and every NPC that should wear a VRoid body have theirs on
export function vrmSettled(playerObj) {
  if (!VRMX.on) return true;
  if (playerObj?.userData?.vrmReq && !playerObj.userData.vrmAv) return false;
  for (const e of npcWant) if (!e.obj?.userData?.vrmAv && !e.vrmSkip) return false;
  return true;
}
