// Character Studio: body shape, face and hair, outfit parts and painted-outfit fit, for men and women.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook } from "../rig.js";
import { CHAR_TUNE } from "../char_tune.js";
import { OUTFIT_ART, SLOTS, setOverride } from "../art_outfits.js";
import { JOBS } from "../data.js";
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
    ["legThick", "Leg thickness", 0.6, 1.6], ["footSize", "Foot size", 0.6, 1.5]]],
  ["Face and hair", [["eyeSize", "Eye size", 0.6, 1.5], ["eyeY", "Eye height", -0.08, 0.08, 0, 0.002], ["eyeGap", "Eye spacing", 0.7, 1.3], ["mouthY", "Mouth height", -0.08, 0.08, 0, 0.002],
    ["earSize", "Ear size", 0, 2], ["earY", "Ear height", -0.08, 0.08, 0, 0.002], ["hairSize", "Hair size", 0.85, 1.25], ["hairY", "Hair up / down", -0.08, 0.08, 0, 0.002], ["hairZ", "Hair forward / back", -0.06, 0.06, 0, 0.002]]],
  ["Outfit parts", [["sleeveLen", "Sleeve length", 0.4, 1.6], ["sleevePuff", "Sleeve puffiness", 0.7, 1.5], ["bootHeight", "Boot height", 0.4, 1.8], ["skirtLen", "Skirt length", 0.5, 2]]],
];
const FIT = [["backCloth", "Back of shirt: 0 = back picture, 1 = sleeve cloth", 0, 1, 0, 1], ["collar", "Collar / top stretch", 1, 2.2, 1.45], ["sleeveTile", "Sleeve pattern size", 0.3, 3], ["pantsTile", "Trouser pattern size", 0.3, 3], ["bootsTile", "Boot pattern size", 0.3, 3], ["glovesTile", "Glove pattern size", 0.3, 3], ["female_skirtTile", "Skirt pattern size", 0.3, 3]];
const BASE = JSON.stringify(CHAR_TUNE), KEY = "ln-charstudio", ORIG = JSON.parse(BASE);
try { const S = JSON.parse(localStorage.getItem(KEY)); if (S && S.base === BASE) for (const k of ["m", "f", "fit"]) CHAR_TUNE[k] = S.data[k] || {}; } catch {}
let openFit = false, gender = "m", both = false, kid = false, hair = 0, job = "novice", fitJob = "novice", char = null, showOrig = false;
let yaw = 0.5, pitch = 0.12, dist = 4.2, aimY = 0.95, focus = "full", zoom = 1;
const def = (row) => row[4] ?? 1;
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
  $("groups").innerHTML = GROUPS.map(([g, rows]) => `<details ${g === "Body" ? "open" : ""}><summary>${g}</summary>${rows.map(r => sliderRow(gender + ":" + r[0], r[1], r[2], r[3], T[r[0]] ?? def(r), r[5])).join("")}</details>`).join("") +
    `<details ${openFit ? "open" : ""} id="fitBox"><summary>Painted outfit: pictures and fit</summary>
      <select id="fitJob">${Object.keys(JOBS).map(j => `<option ${j === fitJob ? "selected" : ""} value="${j}">${JOBS[j]?.name || j}${OUTFIT_ART[j] && !OUTFIT_ART[j].trial ? " (painted)" : ""}</option>`).join("")}</select>
      <p class="help">Try your own pictures on this job: pick a file for any part. Shirt pictures are trimmed to their painted area automatically. Parts without a picture keep the game's own.</p>
      ${SLOTS.map(sl => `<div class="slot"><span>${SLOT_NAMES[sl]}</span><label class="file">${loaded[fitJob]?.[sl] ? "✓ " + loaded[fitJob][sl] : "Choose picture"}<input type="file" accept="image/*" data-slot="${sl}"></label>${loaded[fitJob]?.[sl] ? `<button data-clear="${sl}">✕</button>` : ""}</div>`).join("")}
      ${FIT.map(r => sliderRow("fit:" + r[0], r[1], r[2], r[3], CHAR_TUNE.fit[fitJob]?.[r[0]] ?? def(r), r[5])).join("")}</details>`;
  const set = (id, v) => {
    const [g, k] = id.split(":");
    if (g === "fit") { (CHAR_TUNE.fit[fitJob] ||= {})[k] = +v; }
    else for (const gg of both ? ["m", "f"] : [g]) CHAR_TUNE[gg][k] = +v;
    save(); rebuild();
  };
  $("groups").querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { const n = $("groups").querySelector(`[data-n="${i.dataset.id}"]`); n.value = (+i.value).toFixed(+i.step < 0.01 ? 3 : 2); set(i.dataset.id, i.value); });
  $("groups").querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { $("groups").querySelector(`[data-id="${i.dataset.n}"]`).value = i.value; set(i.dataset.n, i.value); });
  $("groups").querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const [g, k] = b.dataset.r.split(":"), row = [...GROUPS.flatMap(x => x[1]), ...FIT].find(r => r[0] === k);
    if (g === "fit") { const o = ORIG.fit[fitJob]?.[k]; if (o == null) delete CHAR_TUNE.fit[fitJob]?.[k]; else CHAR_TUNE.fit[fitJob][k] = o; }
    else for (const gg of both ? ["m", "f"] : [g]) { const o = ORIG[gg]?.[k]; if (o == null) delete CHAR_TUNE[gg][k]; else CHAR_TUNE[gg][k] = o; }
    save(); render(); rebuild();
  });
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
  document.querySelectorAll("details").forEach(d => d.ontoggle = () => { if (d.open && d.querySelector("summary").textContent === "Face and hair") { focus = "face"; zoom = 1; } });
}
function save() {
  const out = {};
  for (const g of ["m", "f"]) for (const [k, v] of Object.entries(CHAR_TUNE[g])) { const row = GROUPS.flatMap(x => x[1]).find(r => r[0] === k); if (row && Math.abs(v - def(row)) < 1e-6) delete CHAR_TUNE[g][k]; }
  for (const j of Object.keys(CHAR_TUNE.fit)) { for (const [k, v] of Object.entries(CHAR_TUNE.fit[j])) { const row = FIT.find(r => r[0] === k); if (row && Math.abs(v - def(row)) < 1e-6) delete CHAR_TUNE.fit[j][k]; } if (!Object.keys(CHAR_TUNE.fit[j]).length) delete CHAR_TUNE.fit[j]; }
  try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: CHAR_TUNE })); } catch {}
  const n = Object.keys(CHAR_TUNE.m).length + Object.keys(CHAR_TUNE.f).length + Object.values(CHAR_TUNE.fit).reduce((a, o) => a + Object.keys(o).length, 0);
  $("count").textContent = n ? `${n} setting${n > 1 ? "s" : ""} changed` : "No changes yet";
}
// ---------- character ----------
function rebuild() {
  if (char) scene.remove(char);
  let stash = null;
  if (showOrig) { stash = JSON.parse(JSON.stringify(CHAR_TUNE)); for (const k of ["m", "f", "fit"]) CHAR_TUNE[k] = JSON.parse(JSON.stringify(ORIG[k] || {})); }
  const L = JOBS[job]?.look || {};
  char = character({ ...L, outfit: job, look: { ...defaultLook(gender), hair }, kid });
  if (stash) for (const k of ["m", "f", "fit"]) CHAR_TUNE[k] = stash[k];
  scene.add(char);
}
// ---------- buttons ----------
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Editing: Male" : "Editing: Female"; hair = gender === "f" ? 3 : 0; render(); rebuild(); };
$("both").onchange = () => { both = $("both").checked; };
$("kid").onclick = () => { kid = !kid; $("kid").textContent = kid ? "Kid" : "Adult"; rebuild(); };
$("hair").onclick = () => { hair = (hair + 1) % 8; $("hair").textContent = "Hair " + (hair + 1); rebuild(); };
$("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}">${JOBS[j].name || j}</option>`).join(""); $("job").value = job;
$("job").onchange = () => { job = $("job").value; rebuild(); };
$("orig").onclick = () => { showOrig = !showOrig; $("orig").textContent = showOrig ? "Showing original" : "Showing your version"; $("orig").classList.toggle("on", showOrig); rebuild(); };
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { const [y, p, f] = b.dataset.view.split(","); yaw = +y; pitch = +p; focus = f || "full"; zoom = 1; });
const text = () => {
  const pics = Object.entries(loaded).flatMap(([j, o]) => Object.entries(o).map(([sl, n]) => `${j}_${sl} = ${n}`));
  return "Legenda Nusa character studio changes:\n" + JSON.stringify(CHAR_TUNE) + (pics.length ? "\nPictures tried (send these files too):\n" + pics.join("\n") : "");
};
$("copy").onclick = async () => {
  const t = text();
  try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied!"; } catch { $("out").style.display = "block"; $("out").value = t; $("out").select(); $("copy").textContent = "Select and copy below"; }
  setTimeout(() => ($("copy").textContent = "Copy changes for Claude"), 2000);
};
$("download").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" })); a.download = "character-changes.txt"; a.click(); };
$("resetAll").onclick = () => { if (!confirm("Undo every change in the studio?")) return; for (const k of ["m", "f", "fit"]) CHAR_TUNE[k] = JSON.parse(JSON.stringify(ORIG[k] || {})); save(); render(); rebuild(); };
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
render(); save(); rebuild(); loop();
