// Animation Studio: pick an attack or skill animation (or a fighting stance), scrub or play it on a character,
// add keyframes and bend joints, then copy the changes for Claude.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook, animateRig, ACTIONS, JOINTS, IDLE_LOOP } from "../rig.js";
import { ANIM_TWEAKS } from "../anim_tweaks.js";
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
const BASE = JSON.stringify(ANIM_TWEAKS), KEY = "ln-animstudio";
try { const S = JSON.parse(localStorage.getItem(KEY)); if (S && S.base === BASE) { for (const k of Object.keys(ANIM_TWEAKS)) delete ANIM_TWEAKS[k]; Object.assign(ANIM_TWEAKS, S.data); } } catch {}
const ORIG = JSON.parse(BASE);
const save = () => { clean(); try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: ANIM_TWEAKS })); } catch {} renderCount(); };
const clean = () => { for (const [k, L] of Object.entries(ANIM_TWEAKS)) { for (const key of L) for (const n of Object.keys(key.j)) { const v = key.j[n]; if (Array.isArray(v) ? v.every(x => Math.abs(x) < 1e-4) : Math.abs(v) < 1e-4) delete key.j[n]; } if (!L.length) delete ANIM_TWEAKS[k]; } };
const NAMES = { hips: "Hips (whole body)", spine: "Upper body", neck: "Neck", head: "Head", lSh: "Left shoulder", lEl: "Left elbow", rSh: "Right shoulder", rEl: "Right elbow",
                lHand: "Left wrist", rHand: "Right wrist", lHip: "Left thigh", lKn: "Left knee", rHip: "Right thigh", rKn: "Right knee", y: "Body height" };
const AX = ["X: bend forward / back", "Y: twist", "Z: sideways"];
const STYLES = ["melee", "magic", "bow", "twin", "staff", "heavy", "claw", "great", "spear", "knight", "lute", "hammer", "cards", "fist", "brawler"];
const styleOf = (job, w) => { const J = JOBS[job] || JOBS.novice, wt = w && ITEMS[w]?.wtype; return (wt && J.styleBy?.[wt]) || J.style; };
const IDLES = { novice: "Novice (and anyone without their own)", warrior: "Pendekar / Ksatria (firm, arms wide)", lean: "Pemburu (elbows bent)", mage: "Pawang (one foot forward)",
                sprawl: "Makelar (sturdy)", squat: "Maling (knees soft, ready)", pray: "Acolyte (calm, head bowed)" };
const IDLE_JOB = { novice: "novice", warrior: "swordsman", lean: "archer", mage: "mage", sprawl: "merchant", squat: "thief", pray: "acolyte" };
const CLIPS = [...Object.keys(IDLES).map(i => "idle:" + i), ...Object.keys(ACTIONS).filter(a => a !== "hit").map(a => "action:" + a), ...STYLES.map(s => "stance:" + s)];
const WEAPONS = Object.keys(ITEMS).filter(id => ITEMS[id].type === "weapon").sort((a, b) => (ITEMS[a].wtypeEn || ITEMS[a].wtype || "").localeCompare(ITEMS[b].wtypeEn || ITEMS[b].wtype || "") || ITEMS[a].name.localeCompare(ITEMS[b].name));
let clip = "action:draw", job = "archer", weapon = "busur_bambu", styleSel = "", gender = "m";
let prevDur = 0.8, k = 0, playing = false, dur = 0.8, selKey = -1, joint = "rSh", showOrig = false, char = null;
let yaw = 0.6, pitch = 0.2, dist = 5.2;
const isStance = () => clip.startsWith("stance:");
const isIdle = () => clip.startsWith("idle:");
const keys = () => (ANIM_TWEAKS[clip] ||= []);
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
  const why = showAll ? null : jobClips(job), list = showAll ? CLIPS : CLIPS.filter(c => why[c]);
  if (!list.includes(clip)) clip = list[0];
  const lbl = (c, base) => base + (why ? ` (${why[c].slice(0, 3).join(", ")}${why[c].length > 3 ? ", ..." : ""})` : "");
  $("clip").innerHTML = `<optgroup label="Standing idle (loops every ${IDLE_LOOP} s)">${list.filter(c => c.startsWith("idle:")).map(c => `<option value="${c}">${lbl(c, "idle: " + IDLES[c.slice(5)])}</option>`).join("")}</optgroup>
    <optgroup label="Attacks and skills">${list.filter(c => c.startsWith("action:")).map(c => `<option value="${c}">${lbl(c, c.slice(7))}</option>`).join("")}</optgroup>
    <optgroup label="Fighting stances">${list.filter(c => c.startsWith("stance:")).map(c => `<option value="${c}">${lbl(c, "stance: " + c.slice(7))}</option>`).join("")}</optgroup>`;
  $("clip").value = clip;
  $("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}">${JOBS[j].name || j}</option>`).join(""); $("job").value = job;
  $("weapon").innerHTML = `<option value="">(no weapon)</option>` + WEAPONS.map(w => `<option value="${w}">${ITEMS[w].wtypeEn || ITEMS[w].wtype}: ${ITEMS[w].name}</option>`).join(""); $("weapon").value = weapon;
  $("style").innerHTML = `<option value="">auto (${styleOf(job, weapon)})</option>` + STYLES.map(s => `<option>${s}</option>`).join(""); $("style").value = styleSel;
}
function renderJoints() {
  const tw = curOffsets();
  $("joints").innerHTML = [...JOINTS, "y"].map(n => `<button data-j="${n}" class="${n === joint ? "on" : ""}">${NAMES[n] || n}${tw[n] && (Array.isArray(tw[n]) ? tw[n].some(v => Math.abs(v) > 1e-4) : Math.abs(tw[n]) > 1e-4) ? " ●" : ""}</button>`).join("");
  $("joints").querySelectorAll("button").forEach(b => b.onclick = () => { joint = b.dataset.j; renderJoints(); renderSliders(); });
}
function curOffsets() { const K = keys()[selKey]; return K ? K.j : {}; }
function renderSliders() {
  const K = keys()[selKey];
  $("keyinfo").textContent = isStance() ? "Stance: one pose, added to the whole stance" : K ? `Editing the key at ${(K.k * 100).toFixed(0)}%` : `No key at ${(k * 100).toFixed(0)}%: moving a slider adds one here`;
  const v = K?.j[joint], vals = joint === "y" ? [v || 0] : v || [0, 0, 0];
  $("sliders").innerHTML = vals.map((x, c) => `<label><span>${joint === "y" ? "Up / down" : AX[c]}</span>
    <input type="range" min="${joint === "y" ? -0.6 : -3.14}" max="${joint === "y" ? 0.6 : 3.14}" step="0.01" value="${x}" data-c="${c}">
    <input type="number" step="0.01" value="${x.toFixed(2)}" data-n="${c}"><button data-z="${c}" title="back to 0">0</button></label>`).join("");
  const set = (c, val) => {
    let K2 = keys()[selKey];
    if (!K2) { const kk = isStance() ? 0 : Math.round(k * 100) / 100; K2 = keys().find(q => Math.abs(q.k - kk) < 0.005); if (!K2) { K2 = { k: kk, j: {} }; keys().push(K2); keys().sort((a, b) => a.k - b.k); } selKey = keys().indexOf(K2); }
    if (joint === "y") K2.j.y = +val; else { K2.j[joint] ||= [0, 0, 0]; K2.j[joint][c] = +val; }
    save(); renderTimeline(); renderJoints(); $("keyinfo").textContent = isStance() ? "Stance: one pose, added to the whole stance" : `Editing the key at ${(K2.k * 100).toFixed(0)}%`;
  };
  $("sliders").querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { $("sliders").querySelector(`[data-n="${i.dataset.c}"]`).value = (+i.value).toFixed(2); set(+i.dataset.c, i.value); });
  $("sliders").querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { $("sliders").querySelector(`[data-c="${i.dataset.n}"]`).value = i.value; set(+i.dataset.n, i.value); });
  $("sliders").querySelectorAll("[data-z]").forEach(b => b.onclick = () => { set(+b.dataset.z, 0); renderSliders(); });
}
function renderTimeline() {
  $("tl").style.display = isStance() ? "none" : "";
  $("marks").innerHTML = keys().map((K, i) => `<button class="mk ${i === selKey ? "on" : ""}" style="left:${K.k * 100}%" data-i="${i}" title="${(K.k * 100).toFixed(0)}%"></button>`).join("");
  $("marks").querySelectorAll(".mk").forEach(b => b.onclick = e => { e.stopPropagation(); selKey = +b.dataset.i; k = keys()[selKey].k; playing = false; syncK(); renderSliders(); renderJoints(); renderTimeline(); });
}
function syncK() { $("k").value = k; $("kv").textContent = (k * 100).toFixed(0) + "%"; if (!playing) { const i = keys().findIndex(q => Math.abs(q.k - k) < 0.005); if (i !== selKey) { selKey = i; renderSliders(); renderJoints(); renderTimeline(); } } }
function renderCount() { const n = Object.keys(ANIM_TWEAKS).length; $("count").textContent = n ? `${n} animation${n > 1 ? "s" : ""} changed` : "No changes yet"; }
function pickClip(c) {
  if (c.startsWith("idle:") && !clip.startsWith("idle:")) { prevDur = dur; }
  if (c.startsWith("idle:")) { dur = IDLE_LOOP; if (showAll) job = IDLE_JOB[c.slice(5)]; weapon = ""; const was = clip; clip = c; fillSelects(); clip = was; rebuild(); }
  else if (clip.startsWith("idle:")) dur = prevDur;
  $("dur").value = dur; $("durv").textContent = dur.toFixed(2) + " s"; $("dur").disabled = c.startsWith("idle:");
  clip = c; selKey = -1; k = isStance() ? 0 : 0.5; if (isStance()) selKey = keys().length ? 0 : -1; syncK(); renderTimeline(); renderJoints(); renderSliders(); }
$("clip").onchange = () => pickClip($("clip").value);
$("job").onchange = () => { job = $("job").value; const was = clip; fillSelects(); rebuild(); if (clip !== was) pickClip(clip); };
$("showall").onchange = () => { showAll = $("showall").checked; const was = clip; fillSelects(); if (clip !== was) pickClip(clip); };
$("weapon").onchange = () => { weapon = $("weapon").value; fillSelects(); rebuild(); };
$("style").onchange = () => { styleSel = $("style").value; };
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Male" : "Female"; rebuild(); };
$("k").oninput = () => { k = +$("k").value; playing = false; $("play").textContent = "▶ Play"; syncK(); };
$("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "❚❚ Pause" : "▶ Play"; };
$("dur").oninput = () => { dur = +$("dur").value; $("durv").textContent = dur.toFixed(2) + " s"; };
$("addkey").onclick = () => { const kk = Math.round(k * 100) / 100; let i = keys().findIndex(q => Math.abs(q.k - kk) < 0.005); if (i < 0) { keys().push({ k: kk, j: {} }); keys().sort((a, b) => a.k - b.k); i = keys().findIndex(q => q.k === kk); } selKey = i; save(); renderTimeline(); renderSliders(); renderJoints(); };
$("delkey").onclick = () => { if (selKey < 0) return; keys().splice(selKey, 1); selKey = -1; save(); renderTimeline(); renderSliders(); renderJoints(); };
$("prevkey").onclick = () => { const K = keys().filter(q => q.k < k - 0.004); if (K.length) { k = K[K.length - 1].k; playing = false; syncK(); } };
$("nextkey").onclick = () => { const K = keys().find(q => q.k > k + 0.004); if (K) { k = K.k; playing = false; syncK(); } };
$("orig").onclick = () => { showOrig = !showOrig; $("orig").textContent = showOrig ? "Showing original" : "Showing your version"; $("orig").classList.toggle("on", showOrig); };
$("resetclip").onclick = () => { if (!confirm("Remove all your changes to this animation?")) return; if (ORIG[clip]) ANIM_TWEAKS[clip] = JSON.parse(JSON.stringify(ORIG[clip])); else delete ANIM_TWEAKS[clip]; selKey = -1; save(); renderTimeline(); renderSliders(); renderJoints(); };
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { [yaw, pitch] = b.dataset.view.split(",").map(Number); });
const text = () => "Legenda Nusa animation studio changes:\n" + JSON.stringify(ANIM_TWEAKS);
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
    const saved = showOrig ? ANIM_TWEAKS[clip] : null; if (showOrig) delete ANIM_TWEAKS[clip];
    if (isIdle()) { char.userData.anim.t = k * IDLE_LOOP - 1; animateRig(char, 1, { idleStyle: clip.slice(5) }); }
    else if (isStance()) animateRig(char, dt, { combat: true, style: style() });
    else animateRig(char, 1, { combat: true, style: style(), action: { name: clip.slice(7), k } });
    if (saved) ANIM_TWEAKS[clip] = saved;
  }
  const c = new THREE.Vector3(0, 1.0, 0);
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(c);
  renderer.render(scene, cam); requestAnimationFrame(loop);
}
fillSelects(); rebuild(); pickClip(clip); renderCount(); requestAnimationFrame(loop);
