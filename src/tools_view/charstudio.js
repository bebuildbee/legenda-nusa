// Character Studio: body shape, face and hair, outfit parts and painted-outfit fit, for men and women.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook } from "../rig.js";
import { CHAR_TUNE } from "../char_tune.js";
import { OUTFIT_ART, SLOTS, setOverride } from "../art_outfits.js";
import { JOBS } from "../data.js";
import { GEAR } from "../gear_data.js";
import { TYPES, KINDS, GEAR_JOINTS, PATTERN_URLS } from "../gear.js";
import { SCULPT, SCULPT_DO } from "../anime.js";
const $ = id => document.getElementById(id);
const view = $("view"), renderer = new THREE.WebGLRenderer({ antialias: true, canvas: view });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(); scene.background = new THREE.Color("#dfe6ee");
scene.add(new THREE.HemisphereLight("#ffffff", "#8a9a7a", 1.7));
const sun = new THREE.DirectionalLight("#fff4e0", 2.0); sun.position.set(-2, 5, 4); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ color: "#c9d3cf" })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
// ---------- settings ----------
const GROUPS = [
  ["Body", [["headSize", "Head size", 0.6, 1.5], ["neckLen", "Neck length", 0.3, 2.5], ["neckThick", "Neck thickness", 0.5, 1.8], ["shoulderW", "Shoulder width", 0.7, 1.4],
    ["chestW", "Chest / body width", 0.7, 1.4], ["chestD", "Chest / body depth", 0.7, 1.5], ["torsoLen", "Body length", 0.7, 1.4], ["hipW", "Hip width", 0.7, 1.4],
    ["armLen", "Arm length", 0.7, 1.4], ["armThick", "Arm thickness", 0.6, 1.6], ["handSize", "Hand size", 0.5, 1.5], ["legLen", "Leg length", 0.7, 1.4],
    ["legThick", "Leg thickness", 0.6, 1.6], ["thighTop", "Thigh: top width", 0.4, 2], ["thighBot", "Thigh: bottom width (at the knee)", 0.4, 2], ["calfTop", "Calf: top width (at the knee)", 0.4, 2], ["calfBot", "Calf: bottom width (at the ankle)", 0.4, 2], ["footSize", "Foot size", 0.6, 1.5]]],
  ["Face and hair", [["eyeSize", "Eye size", 0.6, 1.5], ["eyeY", "Eye height", -0.08, 0.08, 0, 0.002], ["eyeGap", "Eye spacing", 0.7, 1.3], ["mouthY", "Mouth height", -0.08, 0.08, 0, 0.002],
    ["earSize", "Ear size", 0, 2], ["earY", "Ear height", -0.08, 0.08, 0, 0.002], ["hairSize", "Hair size", 0.85, 1.25], ["hairY", "Hair up / down", -0.08, 0.08, 0, 0.002], ["hairZ", "Hair forward / back", -0.06, 0.06, 0, 0.002]]],
  ["Face painting", [["eyeW", "Eye width", 0.5, 1.6], ["eyeH", "Eye height (shape)", 0.5, 1.6], ["eyeTilt", "Eye tilt", -0.5, 0.5, 0, 0.005], ["browY", "Brow height", -0.06, 0.06, 0, 0.001],
    ["browSize", "Brow size", 0.5, 1.8], ["browTilt", "Brow tilt", -0.6, 0.6, 0, 0.005], ["browThick", "Brow thickness", 0.3, 3], ["noseY", "Nose shadow height", -0.06, 0.06, 0, 0.001],
    ["noseSize", "Nose shadow size", 0, 2.5], ["mouthW", "Mouth width", 0.3, 2.5], ["mouthSize", "Mouth size", 0.3, 2.5], ["blush", "Blush", 0, 2.5]]],
  ["Ears", [["earOut", "Out from the head", -0.15, 0.15, 0, 0.002], ["earFwd", "Forward / back", -0.06, 0.06, 0, 0.001], ["earLong", "Length", 0.3, 3], ["earThin", "Thickness", 0.3, 2],
    ["earTurn", "Turn", -1.5, 1.5, 0, 0.01], ["earTilt", "Tilt (pointy elf ears with length)", -1.2, 1.2, 0, 0.01]]],
  ...SCULPT.map(([n]) => ["Head shape: " + ({ forehead: "Forehead", brow: "Brow ridge", eye: "Eye sockets", cheekbone: "Cheekbones", cheek: "Cheeks", nose: "Nose", mouth: "Mouth area", chin: "Chin", jaw: "Jaw", temple: "Temples", crown: "Top of the head", back: "Back of the head" })[n],
    SCULPT_DO.map(([k, l]) => [n + "." + k, l, -0.35, 0.35, 0, 0.002])]),
  ["Outfit parts", [["sleeveLen", "Sleeve length", 0.4, 1.6], ["sleevePuff", "Sleeve puffiness", 0.7, 1.5], ["bootHeight", "Boot height", 0.4, 1.8], ["skirtLen", "Skirt length", 0.5, 2]]],
];
const FIT = [["backCloth", "Back of shirt: 0 = back picture, 1 = sleeve cloth", 0, 1, 0, 1], ["collar", "Collar / top stretch", 1, 2.2, 1.45], ["sleeveTile", "Sleeve pattern size", 0.3, 3], ["pantsTile", "Trouser pattern size", 0.3, 3], ["bootsTile", "Boot pattern size", 0.3, 3], ["glovesTile", "Glove pattern size", 0.3, 3], ["female_skirtTile", "Skirt pattern size", 0.3, 3]];
CHAR_TUNE.job ||= {};
const BASE = JSON.stringify([CHAR_TUNE, GEAR]), KEY = "ln-charstudio", ORIG = JSON.parse(JSON.stringify(CHAR_TUNE)), GORIG = JSON.parse(JSON.stringify(GEAR));
try { const S = JSON.parse(localStorage.getItem(KEY)); if (S && S.base === BASE) { for (const k of ["m", "f", "fit", "job"]) CHAR_TUNE[k] = S.data[k] || {}; if (S.gear) { for (const k of Object.keys(GEAR)) delete GEAR[k]; Object.assign(GEAR, S.gear); } if (S.snap) SNAP = S.snap; } } catch {}
let openPieces = false, openFit = false, gender = "m", both = false, kid = false, hair = 0, job = "novice", fitJob = "novice", char = null, showOrig = false;
let yaw = 0.5, pitch = 0.12, dist = 4.2, aimY = 0.95, focus = "full", zoom = 1;
const def = (row) => row[4] ?? 1;
// the session: changes are counted and copied from this snapshot (the game's own values, until "New session" is pressed)
let SNAP = null;
const JOB_GROUPS = new Set(["Body", "Outfit parts"]);     // these can be set for one job only
const jobKey = () => job + ":" + gender;
let scopeJob = false;
const SLOT_NAMES = { male_torso_front: "Shirt front (male)", male_torso_back: "Shirt back (male)", female_torso_front: "Shirt front (female)", female_torso_back: "Shirt back (female)",
  sleeve: "Sleeves (repeating)", pants: "Trousers (repeating)", boots: "Boots (repeating)", gloves: "Gloves (repeating)", female_skirt: "Skirt, female (repeating)" };
const loaded = {};   // job -> slot -> file name
// a shirt picture is trimmed to its painted area, the way the game's own pictures are prepared
function trim(file) {
  return new Promise(res => {
    const img = new Image(); img.onload = () => {
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 <= x0) return res(URL.createObjectURL(file));
      const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext("2d").drawImage(c, -x0, -y0);
      o.toBlob(b => res(URL.createObjectURL(b)), "image/png");
    };
    img.src = URL.createObjectURL(file);
  });
}
// ---------- ui ----------
function sliderRow(id, label, lo, hi, val, st = 0.01) {
  return `<label><span>${label}</span><input type="range" min="${lo}" max="${hi}" step="${st}" value="${val}" data-id="${id}">
    <input type="number" step="${st}" value="${(+val).toFixed(st < 0.01 ? 3 : 2)}" data-n="${id}"><button data-r="${id}" title="back to the start">↺</button></label>`;
}
function render() {
  const T = CHAR_TUNE[gender];
  const JT = CHAR_TUNE.job[jobKey()] || {};
  $("groups").innerHTML = `<div class="scope"><b>Body and outfit parts apply to:</b>
      <label class="inl"><input type="radio" name="scope" value="all" ${!scopeJob ? "checked" : ""}> every ${gender === "m" ? "man" : "woman"}</label>
      <label class="inl"><input type="radio" name="scope" value="job" ${scopeJob ? "checked" : ""}> only ${JOBS[job]?.name || job} (${gender === "m" ? "men" : "women"})</label></div>` +
    GROUPS.map(([g, rows]) => { const jb = scopeJob && JOB_GROUPS.has(g);
      return `<details ${g === "Body" ? "open" : ""}><summary>${g}${jb ? ` <small>(only ${JOBS[job]?.name || job})</small>` : ""}</summary>${rows.map(r => sliderRow((jb ? "job" : gender) + ":" + r[0], r[1], r[2], r[3], (jb ? JT[r[0]] : undefined) ?? T[r[0]] ?? def(r), r[5])).join("")}</details>`; }).join("") +
    `<details ${openFit ? "open" : ""} id="fitBox"><summary>Painted outfit: pictures and fit</summary>
      <select id="fitJob">${Object.keys(JOBS).map(j => `<option ${j === fitJob ? "selected" : ""} value="${j}">${JOBS[j]?.name || j}${OUTFIT_ART[j] && !OUTFIT_ART[j].trial ? " (painted)" : ""}</option>`).join("")}</select>
      <p class="help">Try your own pictures on this job: pick a file for any part. Shirt pictures are trimmed to their painted area automatically. Parts without a picture keep the game's own.</p>
      ${SLOTS.map(sl => `<div class="slot"><span>${SLOT_NAMES[sl]}</span><label class="file">${loaded[fitJob]?.[sl] ? "✓ " + loaded[fitJob][sl] : "Choose picture"}<input type="file" accept="image/*" data-slot="${sl}"></label>${loaded[fitJob]?.[sl] ? `<button data-clear="${sl}">✕</button>` : ""}</div>`).join("")}
      ${FIT.map(r => sliderRow("fit:" + r[0], r[1], r[2], r[3], CHAR_TUNE.fit[fitJob]?.[r[0]] ?? def(r), r[5])).join("")}</details>
    <details id="piecesBox" ${openPieces ? "open" : ""}><summary>Outfit pieces: collars, mufflers, shoulder pads, plates...</summary><div id="pieces"></div></details>`;
  const set = (id, v) => {
    const [g, k] = id.split(":");
    if (g === "fit") { (CHAR_TUNE.fit[fitJob] ||= {})[k] = +v; }
    else if (g === "job") for (const gg of both ? ["m", "f"] : [gender]) (CHAR_TUNE.job[job + ":" + gg] ||= {})[k] = +v;
    else for (const gg of both ? ["m", "f"] : [g]) CHAR_TUNE[gg][k] = +v;
    save(); rebuild();
  };
  $("groups").querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { const n = $("groups").querySelector(`[data-n="${i.dataset.id}"]`); n.value = (+i.value).toFixed(+i.step < 0.01 ? 3 : 2); set(i.dataset.id, i.value); });
  $("groups").querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { $("groups").querySelector(`[data-id="${i.dataset.n}"]`).value = i.value; set(i.dataset.n, i.value); });
  $("groups").querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const [g, k] = b.dataset.r.split(":"), row = [...GROUPS.flatMap(x => x[1]), ...FIT].find(r => r[0] === k);
    if (g === "fit") { const o = ORIG.fit[fitJob]?.[k]; if (o == null) delete CHAR_TUNE.fit[fitJob]?.[k]; else CHAR_TUNE.fit[fitJob][k] = o; }
    else if (g === "job") for (const gg of both ? ["m", "f"] : [gender]) { const o = ORIG.job?.[job + ":" + gg]?.[k]; const J = CHAR_TUNE.job[job + ":" + gg]; if (!J) continue; if (o == null) delete J[k]; else J[k] = o; }
    else for (const gg of both ? ["m", "f"] : [g]) { const o = ORIG[gg]?.[k]; if (o == null) delete CHAR_TUNE[gg][k]; else CHAR_TUNE[gg][k] = o; }
    save(); render(); rebuild();
  });
  document.querySelectorAll("[name=scope]").forEach(r => r.onchange = () => { scopeJob = r.value === "job" && r.checked; render(); });
  const fj = $("fitJob"); if (fj) fj.onchange = () => { fitJob = fj.value; job = fitJob; $("job").value = job; openFit = true; render(); rebuild(); };
  $("groups").querySelectorAll("[data-slot]").forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const sl = inp.dataset.slot;
    const url = sl.includes("torso") ? await trim(f) : URL.createObjectURL(f);
    setOverride(fitJob, sl, url); (loaded[fitJob] ||= {})[sl] = f.name;
    if (sl.startsWith("female") && gender !== "f") $("gender").click(); else if (sl.startsWith("male") && gender !== "m") $("gender").click();
    job = fitJob; $("job").value = job; openFit = true; render(); rebuild();
  });
  $("groups").querySelectorAll("[data-clear]").forEach(b => b.onclick = () => { setOverride(fitJob, b.dataset.clear, null); delete loaded[fitJob][b.dataset.clear]; openFit = true; render(); rebuild(); });
  const fb = $("fitBox"); if (fb) fb.ontoggle = () => { openFit = fb.open; };
  const pb = $("piecesBox"); if (pb) pb.ontoggle = () => { openPieces = pb.open; if (pb.open) renderPieces(); };
  renderPieces();
  document.querySelectorAll("details").forEach(d => d.ontoggle = () => { const t = d.querySelector("summary").textContent; if (d.open && /Face|Ears|Head shape/.test(t)) { focus = "face"; zoom = 1; } });
}
// ---------- outfit pieces ----------
let sel = null;                     // { kind: "add" | "own", i | id }
let helper = null;
const gkey = () => job + ":" + gender;
const entry = () => { const E = (GEAR[gkey()] ||= { add: [], builtin: {} }); E.add ||= []; E.builtin ||= {}; return E; };
function selObjects() {
  const out = []; if (!char || !sel) return out;
  if (sel.kind === "add") char.traverse(o => { if (o.isMesh && o.userData.gear === sel.i && !o.userData.isOutline) out.push(o); });
  else { const b = char.userData.builtins?.find(b => b.id === sel.id); if (b) out.push(...(b.objs || [b.obj]).filter(o => o.visible)); }
  return out;
}
function highlight() {
  if (helper) { scene.remove(helper); helper = null; }
  const objs = selObjects(); if (!objs.length) return;
  const box = new THREE.Box3(); objs.forEach(o => box.expandByObject(o));
  helper = new THREE.Box3Helper(box, new THREE.Color("#ff3b30")); scene.add(helper);
}
const vec3Rows = (pre, label, v, lo, hi, st) => ["X (left / right)", "Y (up / down)", "Z (forward / back)"].map((ax, c) => sliderRow(`${pre}:${c}`, `${label} ${ax}`, lo, hi, v[c], st)).join("");
function ownColour(id) { const b = char?.userData.builtins?.find(b => b.id === id); let m = null; b?.obj.traverse(q => { if (!m && q.isMesh && q.material?.color) m = q; }); return m ? "#" + m.material.color.getHexString() : "#888888"; }
function ownName(b) {
  if (b.base) { const m = b.obj.isMesh ? b.obj : b.obj.getObjectByProperty("isMesh", true); return `<i class="sw" style="background:#${m?.material?.color?.getHexString() || "999"}"></i>${b.base[0].toUpperCase() + b.base.slice(1)}`; }
  const m = b.obj.isMesh ? b.obj : b.obj.children.find(c => c.isMesh) || b.obj;
  const t = (m.geometry?.type || "Group").replace("Geometry", "").replace("Buffer", "");
  const col = m.material?.color ? "#" + m.material.color.getHexString() : "#999";
  return `<i class="sw" style="background:${col}"></i>${b.joint} ${b.id.split("#")[1]} <small>${t}</small>`;
}
// colour, material and pattern controls, shared by added pieces and the job's own ones
const patternFiles = {};          // pattern name -> file name picked
const pname = f => f.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "pattern";
function lookBlock(L, own, origCol) {
  const hasPic = L.pattern && PATTERN_URLS[L.pattern];
  return `<div class="look"><div class="row">
      ${own ? `<label class="inl"><input type="checkbox" id="lColOn" ${L.color ? "checked" : ""}> new colour</label>` : ""}<input type="color" id="lColor" value="${L.color || origCol || "#8a6a40"}" ${own && !L.color ? "disabled" : ""}>
      <label class="inl">Material <select id="lKind">${own ? `<option value="" ${!L.kind ? "selected" : ""}>(as it was)</option>` : ""}${KINDS.map(k => `<option ${k === L.kind ? "selected" : ""}>${k}</option>`).join("")}</select></label></div>
    <div class="slot"><span>Pattern picture${L.pattern ? `: <b>${L.pattern}</b>${hasPic ? "" : " (pick the file again to see it)"}` : ""}</span><label class="file">${L.pattern ? "Change" : "Choose picture"}<input type="file" accept="image/*" id="lPat"></label>${L.pattern ? `<button id="lPatX">✕</button>` : ""}</div>
    ${L.pattern ? sliderRow("lk:prep", "Pattern repeats (bigger = smaller pattern)", 0.25, 12, L.prep || 2, 0.05) + `<div class="row"><label class="inl"><input type="radio" name="lMode" id="lModeW" ${L.p3 ? "" : "checked"}> wrap along the surface</label><label class="inl"><input type="radio" name="lMode" id="lMode3" ${L.p3 ? "checked" : ""}> lay on from 3D (turn on 3 axes)</label></div>` +
      (L.p3 ? ["X (tip forward / back)", "Y (spin left / right)", "Z (tilt sideways)"].map((ax, c) => sliderRow("lk3:" + c, "Pattern turn " + ax, -180, 180, L.p3[c], 1)).join("")
            : [["ptx", "X (tip forward / back)"], ["pty", "Y (tip left / right)"], ["prot", "Z (turn flat on the cloth)"]].map(([k, ax]) => sliderRow("lk:" + k, "Pattern turn " + ax, -180, 180, L[k] || 0, 1)).join("") +
              sliderRow("lk:pox", "Pattern shift around the piece (0.5 = back to front)", -1, 1, L.pox || 0, 0.01) + sliderRow("lk:poy", "Pattern shift up / down", -1, 1, L.poy || 0, 0.01)) + `<div class="row"><button id="lRot90">Turn 90°</button><button id="lRot0">Straight</button></div>` + `<div class="row"><label class="inl">Tint <input type="color" id="lTint" value="${L.ptint || "#ffffff"}"></label><button id="lTintX">no tint</button></div>` : ""}</div>`;
}
function bindLook(L, upd, own) {
  const cOn = $("lColOn"); if (cOn) cOn.onchange = () => { if (cOn.checked) L.color = $("lColor").value; else delete L.color; $("lColor").disabled = !cOn.checked; upd(); };
  $("lColor").oninput = () => { L.color = $("lColor").value; upd(); };
  $("lKind").onchange = () => { const v = $("lKind").value; if (v) L.kind = v; else delete L.kind; upd(); };
  $("lPat").onchange = () => { const f = $("lPat").files[0]; if (!f) return; const n = pname(f); PATTERN_URLS[n] = URL.createObjectURL(f); patternFiles[n] = f.name; L.pattern = n; upd(); renderPieces(); };
  const x = $("lPatX"); if (x) x.onclick = () => { delete L.pattern; delete L.prep; delete L.ptint; delete L.prot; delete L.p3; delete L.ptx; delete L.pty; delete L.pox; delete L.poy; upd(); renderPieces(); };
  const r9 = $("lRot90"); if (r9) r9.onclick = () => { if (L.p3) L.p3[1] = ((L.p3[1] + 90 + 180) % 360) - 180; else { let v = ((L.prot || 0) + 90 + 180) % 360 - 180; if (v) L.prot = v; else delete L.prot; } upd(); renderPieces(); };
  const r0 = $("lRot0"); if (r0) r0.onclick = () => { if (L.p3) L.p3 = [0, 0, 0]; else { delete L.prot; delete L.ptx; delete L.pty; delete L.pox; delete L.poy; } upd(); renderPieces(); };
  const mW = $("lModeW"); if (mW) mW.onchange = () => { delete L.p3; upd(); renderPieces(); };
  const m3 = $("lMode3"); if (m3) m3.onchange = () => { L.p3 = [0, 0, 0]; delete L.prot; delete L.ptx; delete L.pty; upd(); renderPieces(); };
  const t = $("lTint"); if (t) t.oninput = () => { L.ptint = t.value; upd(); };
  const tx = $("lTintX"); if (tx) tx.onclick = () => { delete L.ptint; upd(); renderPieces(); };
}
function renderPieces() {
  const box = $("pieces"); if (!box) return;
  const E = GEAR[gkey()] || { add: [], builtin: {} }, B = char?.userData.builtins || [];
  let h = `<p class="help">For <b>${JOBS[job]?.name || job}</b>, ${gender === "m" ? "male" : "female"} (pick the job at the bottom left, and the gender at the top). Click a piece on the character, or in the lists, to select it.</p>
    <h4>Remove parts (show skin instead)</h4><div class="row">${[["shirt", "Shirt body"], ["sleeves", "Sleeves"], ["pants", "Trousers"], ["gloves", "Gloves"], ["boots", "Boots"], ["skirt", "Skirt (female)"]].map(([k, l]) =>
      `<label class="inl"><input type="checkbox" data-bare="${k}" ${E.bare?.[k] ? "checked" : ""}> ${l}</label>`).join("")}</div>
    <h4>Add a piece</h4><div class="row"><select id="newType">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join("")}</select><button id="addPiece">+ Add piece</button></div>
    <h4>Added pieces</h4>${(E.add || []).map((pc, i) => `<div class="pl ${sel?.kind === "add" && sel.i === i ? "on" : ""}" data-add="${i}"><i class="sw" style="background:${pc.color}"></i>${TYPES[pc.type].label.split(" /")[0]} ${i + 1} <small>${pc.joint}${pc.mirror ? " + mirror" : ""}</small></div>`).join("") || '<p class="help">None yet.</p>'}
    <h4>Basic clothes</h4><div class="own">${B.filter(b => b.base).map(b => { const c = E.builtin?.[b.id]; return `<div class="pl ${sel?.kind === "own" && sel.id === b.id ? "on" : ""} ${c?.hide ? "hid" : ""}" data-own="${b.id}">${ownName(b)}${c ? " ●" : ""}</div>`; }).join("")}</div>
    <h4>The job's own pieces</h4><div class="own">${B.filter(b => !b.base).map(b => { const c = E.builtin?.[b.id]; return `<div class="pl ${sel?.kind === "own" && sel.id === b.id ? "on" : ""} ${c?.hide ? "hid" : ""}" data-own="${b.id}">${ownName(b)}${c ? " ●" : ""}</div>`; }).join("") || '<p class="help">This outfit has no extra pieces.</p>'}</div>`;
  if (sel?.kind === "add" && E.add?.[sel.i]) {
    const pc = E.add[sel.i];
    h += `<div class="ed"><h4>Editing: ${TYPES[pc.type].label.split(" /")[0]} ${sel.i + 1}</h4>
      <div class="row"><label class="inl">On <select id="pJoint">${GEAR_JOINTS.map(j => `<option ${j === pc.joint ? "selected" : ""}>${j}</option>`).join("")}</select></label>
      <label class="inl"><input type="checkbox" id="pMirror" ${pc.mirror ? "checked" : ""}> mirror on the other side</label></div>
      ${lookBlock(pc, false)}<div class="row"><label class="inl"><input type="checkbox" id="pOutline" ${pc.outline !== false ? "checked" : ""}> outline</label></div>
      <details open><summary>Shape</summary>${TYPES[pc.type].params.map(([k, l, lo, hi, d]) => sliderRow("gp:" + k, l, lo, hi, pc.p?.[k] ?? d, k === "lames" || k === "sides" ? 1 : 0.002)).join("")}</details>
      <details open><summary>Position, turn and size</summary>${vec3Rows("gpos", "Move", pc.pos, -0.8, 0.8, 0.002)}${vec3Rows("grot", "Turn", pc.rot, -180, 180, 1)}${vec3Rows("gscl", "Size", pc.scale, 0.01, 3, 0.01)}</details>
      <div class="row"><button id="pDup">Duplicate</button><button id="pDel">Delete</button></div></div>`;
  } else if (sel?.kind === "own") {
    const c = E.builtin?.[sel.id] || {};
    const isBase = sel.id.startsWith("base:");
    h += `<div class="ed"><h4>Editing: ${isBase ? sel.id.slice(5) : sel.id}</h4><div class="row"><label class="inl"><input type="checkbox" id="oHide" ${c.hide ? "checked" : ""}> hide this piece</label><button id="oReset">Back to normal</button></div>
      ${lookBlock(c, true, ownColour(sel.id))}
      ${isBase && (char.userData.builtins.find(b => b.id === sel.id)?.objs.length || 1) > 1 ? `<p class="help">Both sides change together. Size works on each piece where it sits.</p>` : (sel.id === "base:shoulders" ? `<p class="help">The shoulders wear the shirt's colour or picture until you give them their own here.</p>` : "") + vec3Rows("opos", "Move", c.pos || [0, 0, 0], -0.5, 0.5, 0.002) + vec3Rows("orot", "Turn", c.rot || [0, 0, 0], -180, 180, 1)}${vec3Rows("oscl", "Size", c.scale || [1, 1, 1], 0.01, 3, 0.01)}</div>`;
  }
  box.innerHTML = h;
  bindRows(box);
  $("addPiece").onclick = () => {
    const t = $("newType").value, E2 = entry();
    E2.add.push({ type: t, joint: t === "pad" ? "lSh" : t === "plate" ? "hips" : "spine", mirror: t === "pad", pos: t === "band" ? [0, 0.44, 0] : t === "plate" ? [0, 0.06, 0.28] : t === "pad" ? [0, 0.04, 0] : t === "torus" ? [0, 0.46, 0] : [0, 0.3, 0.24],
      rot: [0, 0, 0], scale: [1, 1, 1], color: "#8a6a40", kind: t === "pad" ? "metal" : "cloth",
      p: t === "band" ? { rt: 0.13, rb: 0.3, h: 0.12, depth: 0.75 } : t === "pad" ? { w: 0.16, d: 0.15, h: 0.1 } : t === "torus" ? { R: 0.2 } : {} });   // starts outside the body, where it can be seen
    sel = { kind: "add", i: E2.add.length - 1 }; save(); rebuild(); renderPieces();
  };
  box.querySelectorAll("[data-bare]").forEach(c => c.onchange = () => { const E2 = entry(); (E2.bare ||= {})[c.dataset.bare] = c.checked ? 1 : 0; sel = null; save(); rebuild(); renderPieces(); });
  box.querySelectorAll("[data-add]").forEach(d => d.onclick = () => { sel = { kind: "add", i: +d.dataset.add }; highlight(); renderPieces(); });
  box.querySelectorAll("[data-own]").forEach(d => d.onclick = () => { sel = { kind: "own", id: d.dataset.own }; highlight(); renderPieces(); });
  const pc = sel?.kind === "add" ? E.add?.[sel.i] : null;
  const upd = () => { save(); rebuild(); };
  if (pc) {
    $("pJoint").onchange = () => { pc.joint = $("pJoint").value; upd(); };
    $("pMirror").onchange = () => { pc.mirror = $("pMirror").checked; upd(); };
    bindLook(pc, upd, false);
    $("pOutline").onchange = () => { pc.outline = $("pOutline").checked; upd(); };
    $("pDup").onclick = () => { E.add.push(JSON.parse(JSON.stringify(pc))); sel = { kind: "add", i: E.add.length - 1 }; upd(); renderPieces(); };
    $("pDel").onclick = () => { E.add.splice(sel.i, 1); sel = null; upd(); renderPieces(); };
  }
  if (sel?.kind === "own") {
    $("oHide").onchange = () => { const c = (entry().builtin[sel.id] ||= {}); c.hide = $("oHide").checked || undefined; if (!c.hide) delete c.hide; upd(); renderPieces(); };
    $("oReset").onclick = () => { delete entry().builtin[sel.id]; upd(); renderPieces(); };
    bindLook((entry().builtin[sel.id] ||= {}), upd, true);
  }
}
// sliders inside the pieces panel
function bindRows(box) {
  const apply = (id, v) => {
    const [g, k] = id.split(":"), E = entry();
    if (g === "lk3") { const L = sel.kind === "add" ? E.add[sel.i] : (E.builtin[sel.id] ||= {}); (L.p3 ||= [0, 0, 0])[+k] = +v; }
    else if (g === "lk") { const L = sel.kind === "add" ? E.add[sel.i] : (E.builtin[sel.id] ||= {}); L[k] = +v; }
    else if (g === "gp") { const pc = E.add[sel.i]; (pc.p ||= {})[k] = +v; }
    else if (g.startsWith("g")) { const pc = E.add[sel.i], f = { gpos: "pos", grot: "rot", gscl: "scale" }[g]; pc[f][+k] = +v; }
    else { const c = (E.builtin[sel.id] ||= {}), f = { opos: "pos", orot: "rot", oscl: "scale" }[g]; c[f] ||= f === "scale" ? [1, 1, 1] : [0, 0, 0]; c[f][+k] = +v;
      if (c[f].every((x, i) => Math.abs(x - (f === "scale" ? 1 : 0)) < 1e-6)) delete c[f]; }
    save(); rebuild();
  };
  box.querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { const n = box.querySelector(`[data-n="${i.dataset.id}"]`); n.value = (+i.value).toFixed(+i.step < 0.01 ? 3 : 2); apply(i.dataset.id, i.value); });
  box.querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { box.querySelector(`[data-id="${i.dataset.n}"]`).value = i.value; apply(i.dataset.n, i.value); });
  box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const [g, k] = b.dataset.r.split(":");
    const d = g === "lk3" ? 0 : g === "lk" ? (k === "prep" ? 2 : 0) : g === "gp" ? TYPES[entry().add[sel.i].type].params.find(q => q[0] === k)[4] : g.endsWith("scl") ? 1 : 0;
    apply(b.dataset.r, d); renderPieces();
  });
}
// click on the character to pick a piece
const ray = new THREE.Raycaster(); let downAt = null;
view.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; });
view.addEventListener("click", e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5 || !char) return;
  const r = view.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
  const hits = ray.intersectObject(char, true).filter(h => h.object.visible && Number.isFinite(h.distance));
  for (const h of hits) {
    let o = h.object;
    if (o.userData.gear != null) { sel = { kind: "add", i: o.userData.gear }; break; }
    const B = char.userData.builtins || []; let found = null;
    while (o && !found) { found = B.find(b => !b.base && b.obj === o) || B.find(b => b.base && b.objs.includes(o)); o = o.parent; }
    if (found) { sel = { kind: "own", id: found.id }; break; }
  }
  highlight(); renderPieces(); const d = $("piecesBox"); if (d) d.open = true;
});
function save() {
  const out = {};
  for (const g of ["m", "f"]) for (const [k, v] of Object.entries(CHAR_TUNE[g])) { const row = GROUPS.flatMap(x => x[1]).find(r => r[0] === k); if (row && Math.abs(v - def(row)) < 1e-6) delete CHAR_TUNE[g][k]; }
  for (const j of Object.keys(CHAR_TUNE.fit)) { for (const [k, v] of Object.entries(CHAR_TUNE.fit[j])) { const row = FIT.find(r => r[0] === k); if (row && Math.abs(v - def(row)) < 1e-6) delete CHAR_TUNE.fit[j][k]; } if (!Object.keys(CHAR_TUNE.fit[j]).length) delete CHAR_TUNE.fit[j]; }
  for (const k of Object.keys(GEAR)) { const E = GEAR[k]; if (E.builtin) for (const [id, c] of Object.entries(E.builtin)) if (!c.hide && !c.pos && !c.rot && !c.scale && !c.color && !c.kind && !c.pattern) delete E.builtin[id];
    if (E.bare) for (const b of Object.keys(E.bare)) if (!E.bare[b]) delete E.bare[b];
    if ((!E.add || !E.add.length) && (!E.builtin || !Object.keys(E.builtin).length) && (!E.bare || !Object.keys(E.bare).length)) delete GEAR[k]; }
  for (const j of Object.keys(CHAR_TUNE.job)) if (!Object.keys(CHAR_TUNE.job[j]).length) delete CHAR_TUNE.job[j];
  try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: CHAR_TUNE, gear: GEAR, snap: SNAP })); } catch {}
  const d = diff(), n = countDiff(d); $("count").textContent = n ? `${n} change${n > 1 ? "s" : ""} this session` : "No changes this session"; return;
  const n0 = Object.values(GEAR).reduce((a, E) => a + (E.add?.length || 0) + Object.keys(E.builtin || {}).length, 0) + Object.keys(CHAR_TUNE.m).length + Object.keys(CHAR_TUNE.f).length + Object.values(CHAR_TUNE.fit).reduce((a, o) => a + Object.keys(o).length, 0);
  $("count").textContent = n ? `${n} setting${n > 1 ? "s" : ""} changed` : "No changes yet";
}
// ---------- character ----------
function rebuild() {
  if (char) scene.remove(char);
  let stash = null;
  if (showOrig) { stash = JSON.parse(JSON.stringify(CHAR_TUNE)); for (const k of ["m", "f", "fit", "job"]) CHAR_TUNE[k] = JSON.parse(JSON.stringify(ORIG[k] || {})); }
  const L = JOBS[job]?.look || {};
  char = character({ ...L, outfit: job, look: { ...defaultLook(gender), hair }, kid });
  if (stash) for (const k of ["m", "f", "fit", "job"]) CHAR_TUNE[k] = stash[k];
  scene.add(char);
  highlight();
}
// ---------- buttons ----------
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Editing: Male" : "Editing: Female"; hair = gender === "f" ? 3 : 0; sel = null; render(); rebuild(); renderPieces(); };
$("both").onchange = () => { both = $("both").checked; };
$("kid").onclick = () => { kid = !kid; $("kid").textContent = kid ? "Kid" : "Adult"; rebuild(); };
$("hair").onclick = () => { hair = (hair + 1) % 8; $("hair").textContent = "Hair " + (hair + 1); rebuild(); };
$("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}">${JOBS[j].name || j}</option>`).join(""); $("job").value = job;
$("job").onchange = () => { job = $("job").value; sel = null; rebuild(); renderPieces(); };
$("orig").onclick = () => { showOrig = !showOrig; $("orig").textContent = showOrig ? "Showing original" : "Showing your version"; $("orig").classList.toggle("on", showOrig); rebuild(); };
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { const [y, p, f] = b.dataset.view.split(","); yaw = +y; pitch = +p; focus = f || "full"; zoom = 1; });
// what changed since the snapshot: settings (null = put back to normal) and whole outfit-piece entries (null = removed)
function snapNow() { return SNAP || { tune: JSON.parse(JSON.stringify({ ...ORIG, job: ORIG.job || {} })), gear: JSON.parse(JSON.stringify(GORIG)) }; }
function diff() {
  const S = snapNow(), out = { tune: {}, gear: {} };
  const cmp = (path, a = {}, b = {}) => { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) (out.tune[path] ||= {})[k] = b[k] ?? null; };
  cmp("m", S.tune.m, CHAR_TUNE.m); cmp("f", S.tune.f, CHAR_TUNE.f);
  for (const j of new Set([...Object.keys(S.tune.fit || {}), ...Object.keys(CHAR_TUNE.fit)])) cmp("fit:" + j, S.tune.fit?.[j], CHAR_TUNE.fit[j]);
  for (const j of new Set([...Object.keys(S.tune.job || {}), ...Object.keys(CHAR_TUNE.job)])) cmp("job:" + j, S.tune.job?.[j], CHAR_TUNE.job[j]);
  for (const k of new Set([...Object.keys(S.gear), ...Object.keys(GEAR)])) if (JSON.stringify(S.gear[k]) !== JSON.stringify(GEAR[k])) out.gear[k] = GEAR[k] ?? null;
  return out;
}
const countDiff = d => Object.values(d.tune).reduce((a, o) => a + Object.keys(o).length, 0) + Object.keys(d.gear).length;
const text = () => {
  const pics = [...Object.entries(loaded).flatMap(([j, o]) => Object.entries(o).map(([sl, n]) => `${j}_${sl} = ${n}`)), ...Object.entries(patternFiles).map(([n, f]) => `pattern ${n} = ${f}`)];
  return "Legenda Nusa character studio changes" + (SNAP ? " (this session only)" : "") + ":\n" + JSON.stringify(diff()) + (pics.length ? "\nPictures tried (send these files too):\n" + pics.join("\n") : "");
};
$("newSession").onclick = () => {
  if (!confirm("Start a new session? Your current changes stay on screen, but from now on only new changes are counted and copied for Claude. (Copy the current ones first if you haven't sent them.)")) return;
  SNAP = { tune: JSON.parse(JSON.stringify(CHAR_TUNE)), gear: JSON.parse(JSON.stringify(GEAR)) }; save();
};
$("copy").onclick = async () => { save();
  const t = text();
  try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied!"; } catch { $("out").style.display = "block"; $("out").value = t; $("out").select(); $("copy").textContent = "Select and copy below"; }
  setTimeout(() => ($("copy").textContent = "Copy changes for Claude"), 2000);
};
$("download").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" })); a.download = "character-changes.txt"; a.click(); };
$("resetAll").onclick = () => { if (!confirm("Undo every change in the studio?")) return; for (const k of ["m", "f", "fit", "job"]) CHAR_TUNE[k] = JSON.parse(JSON.stringify(ORIG[k] || {}));
  for (const k of Object.keys(GEAR)) delete GEAR[k]; Object.assign(GEAR, JSON.parse(JSON.stringify(GORIG))); sel = null; SNAP = null; save(); render(); rebuild(); };
// ---------- camera ----------
const pts = new Map(); let pinch0 = 0, dist0 = 0;
view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = zoom; } });
view.addEventListener("pointermove", e => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()]; zoom = Math.min(3, Math.max(0.3, dist0 * pinch0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])))); return; }
  if (e.shiftKey) { aimY += (e.clientY - p[1]) * 0.004; } else { yaw -= (e.clientX - p[0]) * 0.01; pitch = Math.min(1.4, Math.max(-0.5, pitch + (e.clientY - p[1]) * 0.008)); }
  pts.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => pts.delete(e.pointerId); view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
view.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.min(3, Math.max(0.3, zoom * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
function loop() {
  const w = view.clientWidth, h = view.clientHeight;
  if (view.width !== Math.round(w * renderer.getPixelRatio()) || view.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  // frame the chosen part, following the character as it changes size
  if (char) {
    const head = new THREE.Vector3(); let J = null; char.traverse(o => { if (o.userData.isHead && !J) { J = o; o.getWorldPosition(head); } });
    const box = new THREE.Box3().setFromObject(char), hgt = box.max.y - box.min.y;
    const tgt = focus === "face" ? [head.y, 1.7] : focus === "upper" ? [head.y - 0.45, 2.3] : [hgt * 0.5, hgt * 2.3];
    aimY += (tgt[0] - aimY) * 0.25; dist += (tgt[1] * zoom - dist) * 0.25;
  }
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, aimY + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, aimY, 0);
  renderer.render(scene, cam); requestAnimationFrame(loop);
}
render(); save(); rebuild(); renderPieces(); loop();
