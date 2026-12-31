// VRM test: our character next to a VRM character (pixiv three-vrm), both driven by our own animations.
// Our joint rotations are copied onto the VRM's humanoid bones each frame (retargeting).
import * as THREE from "../lib/three.min.js";
import { GLTFLoader } from "../lib/vrm/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "../lib/vrm/three-vrm.module.js";
import { character, defaultLook, animateRig } from "../rig.js";
import { ART } from "../art_weapons.js";
import { ITEMS, JOBS } from "../data.js";
import { ANIM_ASSIGN } from "../anim_tweaks.js";
import { STYLE_ANIMS } from "./job_anims.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById("view").appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color("#9cc8e8");
scene.add(new THREE.HemisphereLight("#ffffff", "#6a8a4a", 1.6));
const sun = new THREE.DirectionalLight("#fff4e0", 2.2); sun.position.set(-3, 6, 4); scene.add(sun);
const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshLambertMaterial({ color: "#7aa056" }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
window.__scene = scene;

// ---------- UI state ----------
const $ = id => document.getElementById(id);
let job = "swordsman", gender = "f", anim = "idle", layout = "both", matchH = true;
let ours = null, vrm = null, vrmH = 1, t = 0;
// every job: first jobs, then each line's two second jobs
const JOB_GROUPS = [["First jobs", ["novice", "swordsman", "mage", "archer", "thief", "acolyte", "merchant"]],
  ["Pendekar line", ["knight", "hero"]], ["Pawang line", ["wizard", "seer"]], ["Pemanah line", ["hunter", "bard"]],
  ["Maling line", ["assassin", "rogue"]], ["Pertapa line", ["priest", "monk"]], ["Makelar line", ["blacksmith", "alchemist"]]];
const EN = { novice: "Novice", swordsman: "Swordsman", mage: "Mage", archer: "Archer", thief: "Thief", acolyte: "Acolyte", merchant: "Merchant",
  knight: "Knight", hero: "Hero", wizard: "Wizard", seer: "Seer", hunter: "Hunter", bard: "Bard", assassin: "Assassin", rogue: "Rogue",
  priest: "Priest", monk: "Monk", blacksmith: "Blacksmith", alchemist: "Alchemist" };
const DEFAULT_WEAPON = { novice: "pisau_lipat", swordsman: "pedang_kayu", mage: "tongkat_sihir", archer: "busur_bambu", thief: "pisau_lipat", acolyte: "tongkat_kayu", merchant: "kapak_kayu",
  knight: "pedang_kayu", hero: "tombak_bambu", wizard: "tongkat_ranting", seer: "kantong_kain", hunter: "busur_bambu", bard: "kecapi_bambu",
  assassin: "cakar_besi", rogue: "pisau_lipat", priest: "tongkat_ranting", monk: "lilitan_kain", blacksmith: "palu_tukang", alchemist: "kapak_kayu" };
const weaponOf = j => { const w = DEFAULT_WEAPON[j]; return ITEMS[w] ? w : Object.keys(ITEMS).find(id => ITEMS[id].type === "weapon" && (ITEMS[id].jobs || []).includes(j)) || null; };
const styleOf = (j, w) => { const J = JOBS[j] || JOBS.novice, wt = w && ITEMS[w]?.wtype; return (wt && J.styleBy?.[wt]) || J.style || "melee"; };

// ---------- our character ----------
const J_OF = { hips: "hips", spine: "spine", neck: "neck", head: "head",
  lClav: "leftShoulder", lSh: "leftUpperArm", lEl: "leftLowerArm", lHand: "leftHand",
  rClav: "rightShoulder", rSh: "rightUpperArm", rEl: "rightLowerArm", rHand: "rightHand",
  lHip: "leftUpperLeg", lKn: "leftLowerLeg", lFoot: "leftFoot", rHip: "rightUpperLeg", rKn: "rightLowerLeg", rFoot: "rightFoot" };
// parent in our tree (for the bones we drive) and the child used to find each bone's direction
const PARENT = { hips: null, spine: "hips", neck: "spine", head: "neck", lClav: "spine", lSh: "lClav", lEl: "lSh", lHand: "lEl",
  rClav: "spine", rSh: "rClav", rEl: "rSh", rHand: "rEl", lHip: "hips", lKn: "lHip", lFoot: "lKn", rHip: "hips", rKn: "rHip", rFoot: "rKn" };
const CHILD = { lClav: "lSh", lSh: "lEl", lEl: "lHand", rClav: "rSh", rSh: "rEl", rEl: "rHand", lHip: "lKn", lKn: "lFoot", rHip: "rKn", rKn: "rFoot" };
const VCHILD = { leftShoulder: "leftUpperArm", leftUpperArm: "leftLowerArm", leftLowerArm: "leftHand", rightShoulder: "rightUpperArm", rightUpperArm: "rightLowerArm",
  rightLowerArm: "rightHand", leftUpperLeg: "leftLowerLeg", leftLowerLeg: "leftFoot", rightUpperLeg: "rightLowerLeg", rightLowerLeg: "rightFoot" };
const SAME_AS = { lHand: "lEl", rHand: "rEl" };          // hands keep the forearm's rest offset

let rest = null;        // our rest: rotations in world (corrected for the mirror) + hips height
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function worldRot(o, out) {           // rotation of a joint in the character's own space, with the mirror removed
  _m.copy(ours.matrixWorld).invert().multiply(o.matrixWorld).decompose(_p, out, _s);
  // the body sits inside a mirror (scale x = -1): decompose() already returns the rotation as seen through it
  return out;
}
function worldPos(o, out) { return out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_m.copy(ours.matrixWorld).invert()); }

function buildOurs() {
  if (ours) scene.remove(ours);
  const w = weaponOf(job), it = ITEMS[w];
  ours = character({ outfit: job, look: { ...defaultLook(gender) }, hat: JOBS[job]?.look?.hat, robe: JOBS[job]?.look?.robe, shirt: JOBS[job]?.look?.shirt,
    pants: JOBS[job]?.look?.pants, sash: JOBS[job]?.look?.sash, weapon: w ? (ART[w] && w !== "pisau_lipat" ? "art:" + w : it?.mesh || w) : null, weaponKind: it?.mesh, hand: it?.hand || "right" });
  scene.add(ours); ours.updateMatrixWorld(true);
  const J = ours.userData.rig;
  rest = { q: {}, dir: {}, hipsY: worldPos(J.hips, new THREE.Vector3()).y, hips: worldPos(J.hips, new THREE.Vector3()) };
  for (const k in J_OF) { if (!J[k]) continue; rest.q[k] = worldRot(J[k], new THREE.Quaternion()); }
  for (const k in CHILD) if (J[k] && J[CHILD[k]]) rest.dir[k] = worldPos(J[CHILD[k]], new THREE.Vector3()).sub(worldPos(J[k], new THREE.Vector3())).normalize();
  const box = new THREE.Box3().setFromObject(ours); rest.height = box.max.y - box.min.y;
  if (vrm) fitVrm();
  place();
}

// ---------- the VRM ----------
const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));
let base = {};           // per VRM bone: rotation that turns its T-pose into our rest pose
function loadVrm(url) {
  $("status").textContent = "Loading VRM...";
  loader.load(url, g => {
    if (vrm) scene.remove(vrm.scene);
    vrm = g.userData.vrm; VRMUtils.removeUnnecessaryVertices(g.scene); VRMUtils.combineSkeletons?.(g.scene);
    VRMUtils.rotateVRM0(vrm);          // VRM 0.x faces the other way
    vrm.scene.traverse(o => { o.frustumCulled = false; });
    scene.add(vrm.scene);
    let tris = 0; vrm.scene.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    const m = vrm.meta || {};
    $("status").textContent = `${m.name || m.title || "VRM"} · ${Math.round(tris).toLocaleString()} triangles · by ${(m.authors || [m.author]).filter(Boolean).join(", ") || "?"}`;
    fitVrm(); place();
  }, e => { if (e.total) $("status").textContent = `Loading VRM... ${Math.round(100 * e.loaded / e.total)}%`; },
  err => { $("status").textContent = "Could not load: " + err.message; });
}
function fitVrm() {
  const H = vrm.humanoid; H.resetNormalizedPose(); vrm.scene.scale.setScalar(1); vrm.update(0); vrm.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(vrm.scene); vrmH = box.max.y - box.min.y;
  vrm.scene.scale.setScalar(matchH && rest ? rest.height / vrmH : 1); vrm.scene.updateMatrixWorld(true);
  // the T-pose bone directions, and the turn from each to our rest direction
  const pos = n => H.getNormalizedBoneNode(n).getWorldPosition(new THREE.Vector3());
  base = {};
  for (const k in J_OF) {
    const v = J_OF[k]; if (!H.getNormalizedBoneNode(v)) continue;
    const kk = SAME_AS[k] || k;
    if (rest.dir[kk] && VCHILD[J_OF[kk]]) {
      const vd = pos(VCHILD[J_OF[kk]]).sub(pos(J_OF[kk])).normalize();
      base[k] = new THREE.Quaternion().setFromUnitVectors(vd, rest.dir[kk]);
    } else base[k] = new THREE.Quaternion();
  }
  vrm.restHips = H.getNormalizedBoneNode("hips").position.clone();
}

// ---------- copy our pose onto the VRM ----------
const _d = new THREE.Quaternion(), _w = {}, _inv = new THREE.Quaternion();
function retarget() {
  const J = ours.userData.rig, H = vrm.humanoid; ours.updateMatrixWorld(true);
  for (const k of Object.keys(J_OF)) {
    const node = H.getNormalizedBoneNode(J_OF[k]); if (!node || !J[k]) continue;
    // how much this joint has turned in the world since rest, applied on top of the VRM's rest-matched pose
    worldRot(J[k], _q); _d.copy(_q).multiply(_inv.copy(rest.q[k]).invert());
    const w = (_w[k] ||= new THREE.Quaternion()).copy(_d).multiply(base[k]);
    const par = PARENT[k] ? _w[PARENT[k]] : null;
    node.quaternion.copy(par ? _inv.copy(par).invert().multiply(w) : w);
  }
  // hips height and sway, scaled to the VRM's size
  const hp = worldPos(J.hips, new THREE.Vector3()).sub(rest.hips), sc = (vrm.restHips.y) / rest.hipsY;
  H.getNormalizedBoneNode("hips").position.copy(vrm.restHips).addScaledVector(hp, sc);
}

// fingers: closed around the grip, else relaxed (fingers lie along x; they close toward the palm, -y)
const FINGERS = ["Index", "Middle", "Ring", "Little"], SEGS = ["Proximal", "Intermediate", "Distal"];
function curl(side, a) {
  const H = vrm.humanoid, sg = side === "left" ? -1 : 1;
  for (const f of FINGERS) for (const s of SEGS) { const n = H.getNormalizedBoneNode(side + f + s); if (n) n.rotation.set(0, 0, sg * a * 1.35); }
  for (const s of ["Proximal", "Distal"]) { const n = H.getNormalizedBoneNode(side + "Thumb" + s); if (n) n.rotation.set(0, -sg * a * 0.5, 0); }
}

// the job's weapon in the VRM's hand: a copy of ours, moved from our hand to hers (same turn, since the arms match)
const held = { r: { copy: null, src: null }, l: { copy: null, src: null } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Matrix4(), _e = new THREE.Vector3();
function holdWeapon() {
  const J = ours.userData.rig; ours.updateMatrixWorld(true); vrm.scene.updateMatrixWorld(true);
  for (const [k, hand, side] of [["r", J.rHand, "right"], ["l", J.lHand, "left"]]) {
    const H = held[k]; let src = null;
    hand.traverse(o => { if (!src && o.userData.isWeapon) src = o; });     // only while it is in the hand (not put away)
    curl(side, src ? 1 : 0.15);
    if (!src) { if (H.copy) H.copy.visible = false; continue; }
    if (src !== H.src) { if (H.copy) scene.remove(H.copy); H.src = src; H.copy = src.clone(true); H.copy.matrixAutoUpdate = false; scene.add(H.copy); }
    H.copy.visible = vrm.scene.visible;
    hand.getWorldPosition(_a); vrm.humanoid.getRawBoneNode(side + "Hand").getWorldPosition(_b);
    // our hand joint sits a little further down the palm than her wrist bone
    _b.add(_e.copy(_b).sub(vrm.humanoid.getRawBoneNode(side + "LowerArm").getWorldPosition(new THREE.Vector3())).multiplyScalar(0.35));
    H.copy.matrix.copy(_t.makeTranslation(_b.sub(_a))).multiply(src.matrixWorld); H.copy.matrixWorldNeedsUpdate = true;
  }
}

// ---------- layout + camera ----------
function place() {
  if (ours) { ours.visible = layout !== "vrm"; ours.position.x = layout === "both" ? -0.55 : 0; }
  if (vrm) { vrm.scene.visible = layout !== "ours"; vrm.scene.position.x = layout === "both" ? 0.55 : 0; }
}
let yaw = 0.35, pitch = 0.12, dist = innerWidth < innerHeight ? 3.3 : 4.6;
function frame() {
  const w = innerWidth, h = $("view").clientHeight; renderer.setSize(w, h); cam.aspect = w / h;
  cam.fov = w < h ? 44 : 30; cam.updateProjectionMatrix();
}
addEventListener("resize", frame);
const ptrs = new Map(); let pinch0 = 0;
renderer.domElement.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointerup", e => { ptrs.delete(e.pointerId); pinch0 = 0; });
renderer.domElement.addEventListener("pointermove", e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    const [a2, b2] = [...ptrs.values()], d2 = Math.hypot(a2[0] - b2[0], a2[1] - b2[1]); dist = Math.min(9, Math.max(1.2, dist * d / d2)); return; }
  yaw -= (e.clientX - p[0]) * 0.008; pitch = Math.min(1.2, Math.max(-0.3, pitch + (e.clientY - p[1]) * 0.006)); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
});
renderer.domElement.addEventListener("wheel", e => { dist = Math.min(9, Math.max(1.2, dist * (1 + e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });

// ---------- animation choice ----------
function state() {
  const w = weaponOf(job), st = styleOf(job, w);
  if (anim === "walk") return { moving: true, speed: 1, job };
  if (anim === "stance") return { combat: true, style: st, job };
  if (anim === "attack") {
    let name = (STYLE_ANIMS[st] || ["swing"])[0]; name = ANIM_ASSIGN[job]?.[name] || ANIM_ASSIGN["*"]?.[name] || name;
    return { combat: true, style: st, action: { name, k: (t % 1.1) / 1.1 }, job };
  }
  return { job, idleStyle: job };
}
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  if (ours) animateRig(ours, anim === "attack" ? 1 : dt, state());
  if (ours && vrm) { retarget(); vrm.update(dt); holdWeapon(); }
  const cx = layout === "both" ? 0 : 0, cy = (rest?.height || 1.8) * 0.52;
  cam.position.set(cx + Math.sin(yaw) * Math.cos(pitch) * dist, cy + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  cam.lookAt(cx, cy, 0); renderer.render(scene, cam);
  requestAnimationFrame(loop);
}

// ---------- controls ----------
function seg(id, list, get, set) {
  const el = $(id); el.innerHTML = "";
  for (const [v, label] of list) { const b = document.createElement("button"); b.textContent = label; b.onclick = () => { set(v); seg(id, list, get, set); }; if (get() === v) b.className = "on"; el.appendChild(b); }
}
seg("anim", [["idle", "Idle"], ["walk", "Walk"], ["stance", "Fight stance"], ["attack", "Attack"]], () => anim, v => (anim = v));
seg("layout", [["both", "Side by side"], ["ours", "Ours"], ["vrm", "VRM"]], () => layout, v => { layout = v; place(); });
seg("gender", [["m", "Male"], ["f", "Female"]], () => gender, v => { gender = v; buildOurs(); });
$("job").innerHTML = JOB_GROUPS.map(([g, js]) => `<optgroup label="${g}">` + js.map(j => `<option value="${j}">${JOBS[j]?.name || j} (${EN[j]})</option>`).join("") + "</optgroup>").join("");
$("job").value = job; $("job").onchange = e => { job = e.target.value; buildOurs(); };
$("match").checked = matchH; $("match").onchange = e => { matchH = e.target.checked; if (vrm) fitVrm(); };
$("file").onchange = e => { const f = e.target.files[0]; if (f) loadVrm(URL.createObjectURL(f)); };

frame(); buildOurs(); loadVrm("art/vrm/sample.vrm"); loop();
window.__vt = { get vrm() { return vrm; }, get ours() { return ours; }, setAnim: a => (anim = a), setJob: j => { job = j; buildOurs(); } };
