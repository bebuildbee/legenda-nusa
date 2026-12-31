// Animation Studio: pick an attack or skill animation (or a fighting stance), scrub or play it on a character,
// add keyframes and bend joints, then copy the changes for Claude.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook, animateRig, ACTIONS, JOINTS, IDLE_LOOP, EXTRA_CH } from "../rig.js";
import { ANIM_TWEAKS, CUSTOM_ANIMS, ANIM_ASSIGN } from "../anim_tweaks.js";
import { registerCustom, poseAt, tweakAt } from "../rig.js";
import { ART } from "../art_weapons.js";
import { ITEMS, JOBS, SKILLS } from "../data.js";
import { SIT_STYLE } from "../rig.js";
import { STYLE_ANIMS, SKILL_ANIMS } from "./job_anims.js";
const $ = id => document.getElementById(id);
// ---------- scene ----------
const view = $("view"), renderer = new THREE.WebGLRenderer({ antialias: true, canvas: view });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(); scene.background = new THREE.Color("#dfe6ee");
scene.add(new THREE.HemisphereLight("#ffffff", "#8a9a7a", 1.7));
const sun = new THREE.DirectionalLight("#fff4e0", 2.0); sun.position.set(-2, 5, 4); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshBasicMaterial({ color: "#c9d3cf" })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 3), new THREE.MeshBasicMaterial({ color: "#c0392b" }));   // where the enemy is
arrow.rotation.x = Math.PI / 2; arrow.position.set(0, 0.02, 1.6); scene.add(arrow);
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
// ---------- data ----------
const OLDBASE = JSON.stringify(ANIM_TWEAKS), BASE = JSON.stringify({ t: ANIM_TWEAKS, c: CUSTOM_ANIMS, a: ANIM_ASSIGN }), KEY = "ln-animstudio";
const swap = (obj, v) => { for (const k of Object.keys(obj)) delete obj[k]; Object.assign(obj, v || {}); };
try { const S = JSON.parse(localStorage.getItem(KEY)); if (S && (S.base === BASE || (!S.custom && S.base === OLDBASE))) { swap(ANIM_TWEAKS, S.data); if (S.custom) { swap(CUSTOM_ANIMS, S.custom); swap(ANIM_ASSIGN, S.assign); } } } catch {}
for (const [n, C] of Object.entries(CUSTOM_ANIMS)) registerCustom(n, C);
const ORIG = JSON.parse(OLDBASE);
const save = () => { clean(); try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: ANIM_TWEAKS, custom: CUSTOM_ANIMS, assign: ANIM_ASSIGN })); } catch {} renderCount(); };
const clean = () => { for (const [k, L] of Object.entries(ANIM_TWEAKS)) { for (const key of L) for (const n of Object.keys(key.j)) { const v = key.j[n]; if (Array.isArray(v) ? v.every(x => Math.abs(x) < 1e-4) : Math.abs(v) < 1e-4) delete key.j[n]; } if (!L.length) delete ANIM_TWEAKS[k]; } };
const NAMES = { hips: "Hips (whole body)", spine: "Upper body", neck: "Neck", head: "Head", lClav: "Left collarbone", rClav: "Right collarbone", lSh: "Left shoulder", lEl: "Left elbow", rSh: "Right shoulder", rEl: "Right elbow",
                lHand: "Left wrist", rHand: "Right wrist", lHip: "Left thigh", lKn: "Left knee", rHip: "Right thigh", rKn: "Right knee", lFoot: "Left ankle", rFoot: "Right ankle",
                y: "Body up / down", x: "Body left / right", z: "Body forward / back", lFist: "Left hand: open / fist", rFist: "Right hand: open / fist", weapon: "Weapon in the hand" };
const SCALAR = { x: [-0.6, 0.6, "Left / right"], y: [-0.6, 0.6, "Up / down"], z: [-0.6, 0.6, "Forward / back"], lFist: [0, 1, "0 = open, 1 = fist"], rFist: [0, 1, "0 = open, 1 = fist"] };
const GROUPS_J = [["Body", ["hips", "spine", "neck", "head", "x", "y", "z"]], ["Left arm", ["lClav", "lSh", "lEl", "lHand", "lFist"]], ["Right arm", ["rClav", "rSh", "rEl", "rHand", "rFist", "weapon"]],
                  ["Left leg", ["lHip", "lKn", "lFoot"]], ["Right leg", ["rHip", "rKn", "rFoot"]]];
const AX = ["X: bend forward / back", "Y: twist", "Z: sideways"];
const STYLES = ["melee", "magic", "bow", "twin", "staff", "heavy", "claw", "great", "spear", "knight", "lute", "hammer", "cards", "fist", "brawler"];
const styleOf = (job, w) => { const J = JOBS[job] || JOBS.novice, wt = w && ITEMS[w]?.wtype; return (wt && J.styleBy?.[wt]) || J.style; };
const IDLES = { novice: "Novice (and anyone without their own)", warrior: "Pendekar / Ksatria (firm, arms wide)", lean: "Pemburu (elbows bent)", mage: "Pawang (one foot forward)",
                sprawl: "Makelar (sturdy)", squat: "Maling (knees soft, ready)", pray: "Acolyte (calm, head bowed)" };
const IDLE_JOB = { novice: "novice", warrior: "swordsman", lean: "archer", mage: "mage", sprawl: "merchant", squat: "thief", pray: "acolyte" };
const CLIPS = [...Object.keys(IDLES).map(i => "idle:" + i), ...Object.keys(ACTIONS).filter(a => !CUSTOM_ANIMS[a]).filter(a => a !== "hit").map(a => "action:" + a), ...STYLES.map(s => "stance:" + s)];
const WEAPONS = Object.keys(ITEMS).filter(id => ITEMS[id].type === "weapon").sort((a, b) => (ITEMS[a].wtypeEn || ITEMS[a].wtype || "").localeCompare(ITEMS[b].wtypeEn || ITEMS[b].wtype || "") || ITEMS[a].name.localeCompare(ITEMS[b].name));
let clip = "action:draw", job = "archer", weapon = "busur_bambu", styleSel = "", gender = "m";
let prevDur = 0.8, k = 0, playing = false, dur = 0.8, selKey = -1, joint = "rSh", showOrig = false, char = null;
let yaw = 0.6, pitch = 0.2, dist = 5.2;
const isStance = () => clip.startsWith("stance:");
const isIdle = () => clip.startsWith("idle:");
const isCustom = () => clip.startsWith("action:") && !!CUSTOM_ANIMS[clip.slice(7)];
const customClips = () => Object.keys(CUSTOM_ANIMS).map(n => "action:" + n);
let onlyJob = false;                     // edit this job's own version of the animation
const tkey = () => onlyJob ? clip + "@" + job : clip;
const keys = () => (ANIM_TWEAKS[tkey()] ||= []);
// ---------- character ----------
function rebuild() {
  if (char) scene.remove(char);
  const it = ITEMS[weapon];
  char = character({ outfit: job, look: { ...defaultLook(gender) }, hat: JOBS[job]?.look?.hat, robe: JOBS[job]?.look?.robe, shirt: JOBS[job]?.look?.shirt, pants: JOBS[job]?.look?.pants,
    sash: JOBS[job]?.look?.sash, weapon: weapon ? (ART[weapon] && weapon !== "pisau_lipat" ? "art:" + weapon : it?.mesh || weapon) : null, weaponKind: it?.mesh, hand: it?.hand || "right" });
  scene.add(char);
}
const style = () => styleSel || (isStance() ? clip.slice(7) : styleOf(job, weapon));
// ---------- ui ----------
// the animations the picked job actually plays: its idle, its attack styles (basic attack + stance) and its skills'
let showAll = false;
function jobClips(j) {
  const J = JOBS[j] || JOBS.novice, chain = [j, J.from, J.from && JOBS[J.from]?.from, "novice"].filter(Boolean), why = {};
  const add = (c, w) => { if (!CLIPS.includes(c)) return; (why[c] ||= []).includes(w) || why[c].push(w); };
  const kind = SIT_STYLE[j]; add("idle:" + (IDLES[kind] ? kind : "novice"), "standing");
  const styles = new Set([J.style || "none", ...Object.values(J.styleBy || {})]);
  for (const st of styles) { for (const a of STYLE_ANIMS[st] || []) add("action:" + a, "basic attack"); add("stance:" + st, "fighting stance"); }
  for (const [id, sk] of Object.entries(SKILLS)) {
    if (!chain.includes(sk.job) || sk.passive) continue;
    const list = SKILL_ANIMS[id] || [sk.cast ? "cast" : null, sk.anim || (sk.target ? "swing" : "pray")].filter(Boolean);
    for (const a of list) add("action:" + a, sk.en || sk.name);
  }
  return why;
}
function fillSelects() {
  const why = showAll ? null : jobClips(job), list = showAll ? CLIPS : CLIPS.filter(c => why[c]), mine = customClips();
  if (!list.includes(clip) && !mine.includes(clip)) clip = list[0];
  const used = n => Object.entries(ANIM_ASSIGN).flatMap(([j, m]) => Object.entries(m).filter(([, v]) => v === n).map(([o]) => `${j === "*" ? "all jobs" : JOBS[j]?.name || j}: ${o}`));
  const lbl = (c, base) => base + (why ? ` (${why[c].slice(0, 3).join(", ")}${why[c].length > 3 ? ", ..." : ""})` : "");
  $("clip").innerHTML = `<optgroup label="Standing idle (loops every ${IDLE_LOOP} s)">${list.filter(c => c.startsWith("idle:")).map(c => `<option value="${c}">${lbl(c, "idle: " + IDLES[c.slice(5)])}</option>`).join("")}</optgroup>
    <optgroup label="Attacks and skills">${list.filter(c => c.startsWith("action:")).map(c => `<option value="${c}">${lbl(c, c.slice(7))}</option>`).join("")}</optgroup>
    <optgroup label="Fighting stances">${list.filter(c => c.startsWith("stance:")).map(c => `<option value="${c}">${lbl(c, "stance: " + c.slice(7))}</option>`).join("")}</optgroup>
    ${mine.length ? `<optgroup label="My new animations">${mine.map(c => { const u = used(c.slice(7)); return `<option value="${c}">new: ${c.slice(7)}${u.length ? ` (used by ${u.slice(0, 2).join(", ")}${u.length > 2 ? ", ..." : ""})` : " (not used yet)"}</option>`; }).join("")}</optgroup>` : ""}`;
  $("clip").value = clip;
  $("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}">${JOBS[j].name || j}</option>`).join(""); $("job").value = job;
  $("weapon").innerHTML = `<option value="">(no weapon)</option>` + WEAPONS.map(w => `<option value="${w}">${ITEMS[w].wtypeEn || ITEMS[w].wtype}: ${ITEMS[w].name}</option>`).join(""); $("weapon").value = weapon;
  $("style").innerHTML = `<option value="">auto (${styleOf(job, weapon)})</option>` + STYLES.map(s => `<option>${s}</option>`).join(""); $("style").value = styleSel;
}
// ---------- new animations: create, starting pose, assign ----------
const START_OPTS = () => [["idle", "Standing (relaxed)"], ...STYLES.map(st => ["stance:" + st, "Fighting stance: " + st]),
  ...Object.keys(ACTIONS).filter(a => !CUSTOM_ANIMS[a] && a !== "hit").map(a => ["action:" + a, "First frame of: " + a])];
function renderCustom() {
  const box = $("custom"), n = clip.slice(7), C = CUSTOM_ANIMS[n];
  if (!isCustom()) { box.innerHTML = `<div class="row"><button id="newanim">+ New animation</button></div>`; $("newanim").onclick = newAnim; return; }
  const std = Object.keys(jobClips(job)).filter(c => c.startsWith("action:")).map(c => c.slice(7));
  const mine = Object.entries(ANIM_ASSIGN).flatMap(([j, m]) => Object.entries(m).filter(([, v]) => v === n).map(([o]) => [j, o]));
  box.innerHTML = `<div class="row"><button id="newanim">+ New animation</button><button id="delanim">Delete "${n}"</button></div>
    <label class="help">Starting pose (the first frame; keys move the body from there)</label><select id="startpose">${START_OPTS().map(([v, l]) => `<option value="${v}" ${v === C.start ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label class="help">Use it: <b>${JOBS[job]?.name || job}</b> plays "${n}" instead of</label>
    <div class="row"><select id="asgfrom">${std.map(a => `<option>${a}</option>`).join("")}</select><label style="font-size:12px"><input type="checkbox" id="asgall"> for every job</label><button id="asgadd">Use it</button></div>
    ${mine.length ? `<div class="help">Used by: ${mine.map(([j, o]) => `<span class="chip">${j === "*" ? "all jobs" : JOBS[j]?.name || j}: ${o} <button data-unasg="${j}|${o}">✕</button></span>`).join(" ")}</div>` : `<div class="help">Not used by any job yet.</div>`}`;
  $("newanim").onclick = newAnim;
  $("delanim").onclick = () => { if (!confirm(`Delete the animation "${n}"?`)) return; delete CUSTOM_ANIMS[n]; delete ANIM_TWEAKS[clip]; registerCustom(n, null);
    for (const m of Object.values(ANIM_ASSIGN)) for (const [o, v] of Object.entries(m)) if (v === n) delete m[o];
    for (const [j, m] of Object.entries(ANIM_ASSIGN)) if (!Object.keys(m).length) delete ANIM_ASSIGN[j];
    save(); clip = ""; fillSelects(); pickClip($("clip").value); };
  $("startpose").onchange = () => { C.start = $("startpose").value; registerCustom(n, C); save(); };
  $("asgadd").onclick = () => { const from = $("asgfrom").value; if (!from) return; const j = $("asgall").checked ? "*" : job; (ANIM_ASSIGN[j] ||= {})[from] = n; save(); fillSelects(); renderCustom(); };
  box.querySelectorAll("[data-unasg]").forEach(b => b.onclick = () => { const [j, o] = b.dataset.unasg.split("|"); delete ANIM_ASSIGN[j][o]; if (!Object.keys(ANIM_ASSIGN[j]).length) delete ANIM_ASSIGN[j]; save(); fillSelects(); renderCustom(); });
}
function newAnim() {
  let n = (prompt("Name for the new animation (letters, numbers and _ only):", "my_attack") || "").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
  if (!n) return; if (ACTIONS[n] && !CUSTOM_ANIMS[n]) n += "_new"; while (CUSTOM_ANIMS[n]) n += "2";
  const st = isStance() ? clip : clip.startsWith("action:") ? clip : "stance:" + (styleSel || styleOf(job, weapon));
  CUSTOM_ANIMS[n] = { start: st, dur: isIdle() ? 0.8 : dur }; registerCustom(n, CUSTOM_ANIMS[n]); save();
  fillSelects(); pickClip("action:" + n);
}
function renderJoints() {
  const tw = curOffsets();
  const btn = n => `<button data-j="${n}" class="${n === joint ? "on" : ""}">${NAMES[n] || n}${tw[n] !== undefined && (Array.isArray(tw[n]) ? tw[n].some(v => Math.abs(v) > 1e-4) : Math.abs(tw[n]) > 1e-4) ? " ●" : ""}</button>`;
  $("joints").innerHTML = GROUPS_J.map(([g, L]) => `<div class="jg">${g}</div>${L.map(btn).join("")}`).join("");
  $("joints").querySelectorAll("button").forEach(b => b.onclick = () => { joint = b.dataset.j; renderJoints(); renderSliders(); });
}
function curOffsets() { const K = keys()[selKey]; return K ? K.j : {}; }
function renderSliders() {
  const K = keys()[selKey];
  $("keyinfo").textContent = isStance() ? "Stance: one pose, added to the whole stance" : K ? `Editing the key at ${(K.k * 100).toFixed(0)}%` : `No key at ${(k * 100).toFixed(0)}%: moving a slider adds one here`;
  const v = K?.j[joint], S1 = SCALAR[joint], vals = S1 ? [v || 0] : v || [0, 0, 0];
  $("sliders").innerHTML = vals.map((x, c) => `<label><span>${S1 ? S1[2] : AX[c]}</span>
    <input type="range" min="${S1 ? S1[0] : -3.14}" max="${S1 ? S1[1] : 3.14}" step="0.01" value="${x}" data-c="${c}">
    <input type="number" step="0.01" value="${x.toFixed(2)}" data-n="${c}"><button data-z="${c}" title="back to 0">0</button></label>`).join("");
  const set = (c, val) => {
    let K2 = keys()[selKey];
    if (!K2) { const kk = isStance() ? 0 : Math.round(k * 100) / 100; K2 = keys().find(q => Math.abs(q.k - kk) < 0.005); if (!K2) { K2 = { k: kk, j: {} }; keys().push(K2); keys().sort((a, b) => a.k - b.k); } selKey = keys().indexOf(K2); }
    if (SCALAR[joint]) K2.j[joint] = +val; else { K2.j[joint] ||= [0, 0, 0]; K2.j[joint][c] = +val; }
    save(); renderTimeline(); renderJoints(); $("keyinfo").textContent = isStance() ? "Stance: one pose, added to the whole stance" : `Editing the key at ${(K2.k * 100).toFixed(0)}%`;
  };
  $("sliders").querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { $("sliders").querySelector(`[data-n="${i.dataset.c}"]`).value = (+i.value).toFixed(2); set(+i.dataset.c, i.value); });
  $("sliders").querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { $("sliders").querySelector(`[data-c="${i.dataset.n}"]`).value = i.value; set(+i.dataset.n, i.value); });
  $("sliders").querySelectorAll("[data-z]").forEach(b => b.onclick = () => { set(+b.dataset.z, 0); renderSliders(); });
}
function renderTimeline() {
  $("tl").style.display = isStance() ? "none" : "";
  $("marks").innerHTML = keys().map((K, i) => `<button class="mk ${i === selKey ? "on" : ""}" style="left:${K.k * 100}%" data-i="${i}" title="${(K.k * 100).toFixed(0)}%"></button>`).join("");
  $("marks").querySelectorAll(".mk").forEach(b => b.onclick = e => { e.stopPropagation(); selKey = +b.dataset.i; k = keys()[selKey].k; playing = false; syncK(); renderSliders(); renderJoints(); renderTimeline(); renderKeyInfo(); });
}
function syncK() { $("k").value = k; $("kv").textContent = (k * 100).toFixed(0) + "%"; if (!playing) { const i = keys().findIndex(q => Math.abs(q.k - k) < 0.005); if (i !== selKey) { selKey = i; renderSliders(); renderJoints(); renderTimeline(); } } }
function renderCount() { let D = null; try { D = diff(); } catch {}
  if (D) { const n = Object.values(D).reduce((a, o) => a + Object.keys(o).length, 0); $("count").textContent = n ? `${n} change${n > 1 ? "s" : ""} this session` : "No changes this session yet"; return; }
  const n = Object.keys(ANIM_TWEAKS).length; $("count").textContent = n ? `${n} animation${n > 1 ? "s" : ""} changed` : "No changes yet"; }
function pickClip(c) {
  if (!c) return;
  if (c.startsWith("idle:") && !clip.startsWith("idle:")) { prevDur = dur; }
  if (c.startsWith("idle:")) { dur = IDLE_LOOP; if (showAll) job = IDLE_JOB[c.slice(5)]; weapon = ""; const was = clip; clip = c; fillSelects(); clip = was; rebuild(); }
  else if (clip.startsWith("idle:")) dur = prevDur;
  $("dur").value = dur; $("durv").textContent = dur.toFixed(2) + " s"; $("dur").disabled = c.startsWith("idle:");
  clip = c; selKey = -1; if (CUSTOM_ANIMS[c.slice(7)]) { dur = CUSTOM_ANIMS[c.slice(7)].dur || dur; $("dur").value = dur; $("durv").textContent = dur.toFixed(2) + " s"; } k = isStance() ? 0 : 0.5; if (isStance()) selKey = keys().length ? 0 : -1; if (onlyJob) { setScope(true); } syncK(); renderTimeline(); renderJoints(); renderSliders(); renderCustom(); renderScope(); }
$("clip").onchange = () => pickClip($("clip").value);
$("job").onchange = () => { job = $("job").value; const was = clip; fillSelects(); rebuild(); if (clip !== was) pickClip(clip); else { renderCustom(); if (onlyJob) setScope(true); renderScope(); } };
$("showall").onchange = () => { showAll = $("showall").checked; const was = clip; fillSelects(); if (clip !== was) pickClip(clip); };
$("weapon").onchange = () => { weapon = $("weapon").value; fillSelects(); rebuild(); };
$("style").onchange = () => { styleSel = $("style").value; };
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Male" : "Female"; rebuild(); };
$("k").oninput = () => { k = +$("k").value; playing = false; $("play").textContent = "▶ Play"; syncK(); };
$("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "❚❚ Pause" : "▶ Play"; };
$("dur").oninput = () => { dur = +$("dur").value; $("durv").textContent = dur.toFixed(2) + " s"; if (isCustom()) { CUSTOM_ANIMS[clip.slice(7)].dur = dur; save(); } renderKeyInfo(); };
// move the picked key one frame (1/30 s of the animation) left or right
const FPS = 30, frames = () => Math.max(4, Math.round(dur * FPS));
function moveKey(d) {
  if (isStance()) return; const K = keys()[selKey]; if (!K) { $("keyinfo").textContent = "Pick a key first (click its mark on the timeline)."; return; }
  const n = frames(), f = Math.min(n, Math.max(0, Math.round(K.k * n) + d)), nk = Math.round(f / n * 1000) / 1000;
  if (keys().some(q => q !== K && Math.abs(q.k - nk) < 0.0005)) return;
  K.k = nk; keys().sort((a, b) => a.k - b.k); selKey = keys().indexOf(K); k = nk; save(); syncK(); renderTimeline(); renderKeyInfo();
}
function renderKeyInfo() { const K = keys()[selKey]; if (K && !isStance()) $("keyinfo").textContent = `Editing the key at frame ${Math.round(K.k * frames())} of ${frames()} (${(K.k * 100).toFixed(0)}%)`; }
function renderScope() {
  $("scopejob").textContent = JOBS[job]?.name || job;
  const has = !!ANIM_TWEAKS[clip + "@" + job]; $("scopeinfo").textContent = has ? `${JOBS[job]?.name || job} has its own version of this animation.` : "";
}
const setScope = v => {
  onlyJob = v;
  if (v && !ANIM_TWEAKS[clip + "@" + job] && ANIM_TWEAKS[clip]) ANIM_TWEAKS[clip + "@" + job] = JSON.parse(JSON.stringify(ANIM_TWEAKS[clip]));   // start from the shared version
  selKey = -1; if (isStance()) selKey = keys().length ? 0 : -1; save(); syncK(); renderTimeline(); renderJoints(); renderSliders(); renderScope();
};
$("scopeall").onchange = () => setScope(false); $("scopeone").onchange = () => setScope(true);
// ---------- sessions: copy only what changed since "New session" ----------
const SNAPKEY = "ln-animstudio-snap", snapNow = () => JSON.stringify({ t: ANIM_TWEAKS, c: CUSTOM_ANIMS, a: ANIM_ASSIGN });
let SNAP = null; try { SNAP = JSON.parse(localStorage.getItem(SNAPKEY)); } catch {}
function diff() {
  if (!SNAP) return null;
  const nz = v => (Array.isArray(v) && !v.length) || (v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) ? undefined : v;
  const d = (cur, old) => { const o = {}; for (const k of new Set([...Object.keys(cur), ...Object.keys(old)])) if (JSON.stringify(nz(cur[k])) !== JSON.stringify(nz(old[k]))) o[k] = nz(cur[k]) ?? null; return o; };
  const out = { tweaks: d(ANIM_TWEAKS, SNAP.t), custom: d(CUSTOM_ANIMS, SNAP.c), assign: d(ANIM_ASSIGN, SNAP.a) };
  for (const k of Object.keys(out)) if (!Object.keys(out[k]).length) delete out[k];
  return out;
}
$("newsession").onclick = () => { if (!confirm("Start a new session? Copy anything you haven't sent yet first. Your changes stay; from now on Copy only includes new ones.")) return;
  clean(); SNAP = JSON.parse(snapNow()); try { localStorage.setItem(SNAPKEY, JSON.stringify(SNAP)); } catch {} renderCount(); };
// ---------- paste a copied pose to use as the first frame ----------
let PASTED = null;
$("pastebox").oninput = () => {
  const t = $("pastebox").value, i = t.indexOf("{"); PASTED = null; $("pastesel").innerHTML = "";
  try { let o = JSON.parse(t.slice(i)); if (o.tweaks) o = o.tweaks; PASTED = o; } catch { $("pasteinfo").textContent = t.trim() ? "Can't read that: paste the whole copied text." : ""; return; }
  const ks = Object.keys(PASTED).filter(k => PASTED[k]?.length);
  $("pastesel").innerHTML = ks.map(k => `<option value="${k}">${k.replace("@", " (only ") + (k.includes("@") ? ")" : "")}</option>`).join("");
  $("pasteinfo").textContent = ks.length ? "Pick which pasted animation's first frame to use, then press the button." : "No poses found in that text.";
};
$("pasteuse").onclick = () => {
  const pk = $("pastesel").value; if (!PASTED || !pk) return;
  const pclip = pk.split("@")[0], st = style();
  const saved = ANIM_TWEAKS[pk]; ANIM_TWEAKS[pk] = PASTED[pk];
  const abs = poseAt(pclip, 0, st), add = tweakAt(pk, 0) || {};
  if (saved) ANIM_TWEAKS[pk] = saved; else delete ANIM_TWEAKS[pk];
  for (const n of Object.keys(add)) abs[n] = !Array.isArray(add[n]) ? (abs[n] || 0) + add[n] : (abs[n] || [0, 0, 0]).map((v, c) => v + add[n][c]);
  const here = poseAt(clip, 0, st), j = {};
  for (const n of new Set([...Object.keys(abs), ...Object.keys(here)])) {
    if (!Array.isArray(abs[n]) && !Array.isArray(here[n])) { const v = (abs[n] || 0) - (here[n] || 0); if (Math.abs(v) > 1e-4) j[n] = Math.round(v * 100) / 100; }
    else if (Array.isArray(abs[n]) || Array.isArray(here[n])) { const v = [0, 1, 2].map(c => Math.round(((abs[n]?.[c] || 0) - (here[n]?.[c] || 0)) * 100) / 100); if (v.some(x => x)) j[n] = v; }
  }
  const K0 = keys().find(q => q.k === 0); if (K0) K0.j = j; else keys().unshift({ k: 0, j });
  selKey = keys().findIndex(q => q.k === 0); k = 0; playing = false; save(); syncK(); renderTimeline(); renderJoints(); renderSliders();
  $("pasteinfo").textContent = `The first frame of ${clip.slice(clip.indexOf(":") + 1)} is now the pasted pose of ${pk}.`;
};
// copy the pose of the key before this moment (or after, with "next") into a key here
function copyNeighbour(dir) {
  if (isStance()) return;
  const here = selKey >= 0 && keys()[selKey] ? keys()[selKey].k : Math.round(k * 1000) / 1000;
  const src = dir < 0 ? [...keys()].filter(q => q.k < here - 0.0005).pop() : keys().find(q => q.k > here + 0.0005);
  if (!src) { $("keyinfo").textContent = dir < 0 ? "There is no key before this one to copy." : "There is no key after this one to copy."; return; }
  let K = keys().find(q => Math.abs(q.k - here) < 0.0005);
  if (!K) { K = { k: here, j: {} }; keys().push(K); keys().sort((a, b) => a.k - b.k); }
  K.j = JSON.parse(JSON.stringify(src.j)); selKey = keys().indexOf(K); k = K.k; playing = false;
  save(); syncK(); renderTimeline(); renderJoints(); renderSliders(); renderKeyInfo();
}
$("copyprev").onclick = () => copyNeighbour(-1); $("copynext").onclick = () => copyNeighbour(1);
$("keyl").onclick = () => moveKey(-1); $("keyr").onclick = () => moveKey(1);
$("addkey").onclick = () => { const kk = Math.round(k * 100) / 100; let i = keys().findIndex(q => Math.abs(q.k - kk) < 0.005); if (i < 0) { keys().push({ k: kk, j: {} }); keys().sort((a, b) => a.k - b.k); i = keys().findIndex(q => q.k === kk); } selKey = i; save(); renderTimeline(); renderSliders(); renderJoints(); };
$("delkey").onclick = () => { if (selKey < 0) return; keys().splice(selKey, 1); selKey = -1; save(); renderTimeline(); renderSliders(); renderJoints(); };
$("prevkey").onclick = () => { const K = keys().filter(q => q.k < k - 0.004); if (K.length) { k = K[K.length - 1].k; playing = false; syncK(); } };
$("nextkey").onclick = () => { const K = keys().find(q => q.k > k + 0.004); if (K) { k = K.k; playing = false; syncK(); } };
$("orig").onclick = () => { showOrig = !showOrig; $("orig").textContent = showOrig ? "Showing original" : "Showing your version"; $("orig").classList.toggle("on", showOrig); };
$("resetclip").onclick = () => { if (!confirm("Remove all your changes to this animation?")) return; const K = tkey(); if (ORIG[K]) ANIM_TWEAKS[K] = JSON.parse(JSON.stringify(ORIG[K])); else delete ANIM_TWEAKS[K]; selKey = -1; save(); renderTimeline(); renderSliders(); renderJoints(); };
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { [yaw, pitch] = b.dataset.view.split(",").map(Number); });
const text = () => { const D = diff(); if (D) return "Legenda Nusa animation studio changes (this session only):\n" + JSON.stringify(D); return textAll(); };
const textAll = () => "Legenda Nusa animation studio changes:\n" + JSON.stringify(Object.keys(CUSTOM_ANIMS).length || Object.keys(ANIM_ASSIGN).length ? { tweaks: ANIM_TWEAKS, custom: CUSTOM_ANIMS, assign: ANIM_ASSIGN } : ANIM_TWEAKS);
$("copy").onclick = async () => {
  const t = text();
  try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied!"; } catch { $("out").style.display = "block"; $("out").value = t; $("out").select(); $("copy").textContent = "Select and copy below"; }
  setTimeout(() => ($("copy").textContent = "Copy changes for Claude"), 2000);
};
$("download").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" })); a.download = "animation-changes.txt"; a.click(); };
// ---------- camera: drag to turn, wheel / pinch to zoom ----------
const pts = new Map(); let pinch0 = 0, dist0 = 0;
view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist; } });
view.addEventListener("pointermove", e => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()]; dist = Math.min(9, Math.max(1.2, dist0 * pinch0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])))); return; }
  yaw -= (e.clientX - p[0]) * 0.01; pitch = Math.min(1.5, Math.max(-0.4, pitch + (e.clientY - p[1]) * 0.008)); pts.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => pts.delete(e.pointerId); view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
view.addEventListener("wheel", e => { e.preventDefault(); dist = Math.min(9, Math.max(1.2, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
// ---------- loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const w = view.clientWidth, h = view.clientHeight;
  if (view.width !== Math.round(w * renderer.getPixelRatio()) || view.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  if (playing && !isStance()) { k += dt / dur; if (k >= 1) k = 0; $("k").value = k; $("kv").textContent = (k * 100).toFixed(0) + "%"; }
  if (char) {
    const tk = tkey(), saved = showOrig ? ANIM_TWEAKS[tk] : null; if (showOrig) delete ANIM_TWEAKS[tk];
    if (isIdle()) { char.userData.anim.t = k * IDLE_LOOP - 1; animateRig(char, 1, { idleStyle: clip.slice(5), job }); }
    else if (isStance()) animateRig(char, dt, { combat: true, style: style(), job });
    else animateRig(char, 1, { combat: true, style: style(), action: { name: clip.slice(7), k }, job });
    if (saved) ANIM_TWEAKS[tk] = saved;
  }
  const c = new THREE.Vector3(0, 1.0, 0);
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(c);
  renderer.render(scene, cam); requestAnimationFrame(loop);
}
fillSelects(); rebuild(); pickClip(clip); renderCount(); requestAnimationFrame(loop);
