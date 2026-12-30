// Headgear studio: pick a hat, move and size it on a character, then copy the numbers for Claude.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook } from "../rig.js";
import { HAT3D } from "../art_hats3d.js";
import { ITEMS } from "../data.js";
import { JOBS } from "../data.js";
const $ = id => document.getElementById(id);
const view = $("view"), renderer = new THREE.WebGLRenderer({ antialias: true, canvas: view });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(); scene.background = new THREE.Color("#dfe6ee");
scene.add(new THREE.HemisphereLight("#ffffff", "#8a9a7a", 1.7));
const sun = new THREE.DirectionalLight("#fff4e0", 2.0); sun.position.set(-2, 5, 4); scene.add(sun);
const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
const ORIG = JSON.parse(JSON.stringify(HAT3D));
const KEY = "ln-hatstudio";
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
for (const [id, v] of Object.entries(saved)) if (HAT3D[id]) Object.assign(HAT3D[id], v);
const IDS = Object.keys(HAT3D).sort((a, b) => (ITEMS[a]?.name || a).localeCompare(ITEMS[b]?.name || b));
const FIELDS = [["w", "Size (width)", 0.3, 4.5, 0.01], ["y", "Up / down", -2, 2, 0.01], ["z", "Forward / back", -1.5, 2, 0.01], ["x", "Left / right", -1, 1, 0.01],
                ["t", "Tilt back / forward", -0.8, 0.8, 0.01], ["ry", "Turn", -3.15, 3.15, 0.01], ["sy", "Height stretch", 0.3, 2, 0.01]];
let cur = IDS[0], char = null, gender = "m", kid = false, hair = 0, job = "novice";
let yaw = 0.5, pitch = 0.15, dist = 3;
// ---------- list ----------
function renderList() {
  $("list").innerHTML = IDS.map(id => `<button data-id="${id}" class="${id === cur ? "on" : ""}">
    <img src="art/hats/${id}_front.webp" alt=""><span>${ITEMS[id]?.name || id}<small>${id}</small></span></button>`).join("");
  $("list").querySelectorAll("button").forEach(b => b.onclick = () => { cur = b.dataset.id; renderList(); renderSliders(); rebuild(); });
  save();
}
// ---------- sliders ----------
function renderSliders() {
  const F = HAT3D[cur];
  $("title").textContent = (ITEMS[cur]?.name || cur) + "  (" + cur + ")";
  $("sliders").innerHTML = FIELDS.map(([k, label, lo, hi, st]) => {
    const v = F[k] ?? (k === "sy" ? 1 : 0);
    return `<label><span>${label}</span><input type="range" min="${lo}" max="${hi}" step="${st}" value="${v}" data-k="${k}">
      <input type="number" step="${st}" value="${(+v).toFixed(2)}" data-n="${k}"><button data-r="${k}" title="back to the start">↺</button></label>`;
  }).join("");
  const set = (k, v) => { F[k] = +v; save(); rebuild(); };
  $("sliders").querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { $("sliders").querySelector(`[data-n=${i.dataset.k}]`).value = (+i.value).toFixed(2); set(i.dataset.k, i.value); });
  $("sliders").querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { $("sliders").querySelector(`[data-k=${i.dataset.n}]`).value = i.value; set(i.dataset.n, i.value); });
  $("sliders").querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const k = b.dataset.r; F[k] = ORIG[cur][k] ?? (k === "sy" ? 1 : 0); save(); renderSliders(); rebuild(); });
}
function save() {
  const out = {};
  for (const id of IDS) { const d = {}; for (const [k] of FIELDS) { const a = HAT3D[id][k] ?? (k === "sy" ? 1 : 0), b = ORIG[id][k] ?? (k === "sy" ? 1 : 0); if (Math.abs(a - b) > 1e-6) d[k] = +(+a).toFixed(3); } if (Object.keys(d).length) out[id] = d; }
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
  $("count").textContent = Object.keys(out).length + " changed";
  renderListMarks(out); return out;
}
function renderListMarks(out) { $("list").querySelectorAll("button").forEach(b => { const has = !!out[b.dataset.id], m = b.querySelector("b"); if (has && !m) b.insertAdjacentHTML("beforeend", '<b title="changed">●</b>'); if (!has && m) m.remove(); }); }
// ---------- character ----------
function rebuild() {
  if (char) scene.remove(char);
  const it = ITEMS[cur] || {}, slot = it.type === "mid" ? "mid" : it.type === "low" ? "low" : "hat";
  const k = it.hat || { blangkon: "blangkon", peci: "peci", ikat_kepala: "bandana" }[cur] || cur;
  const look = { ...defaultLook(gender), hair };
  char = character({ outfit: job, look, kid, [slot]: k, hatColor: "#6b4a2a" });
  scene.add(char);
}
function frame() {
  let c = new THREE.Vector3(0, 1.3, 0);
  char?.traverse(o => { if (o.userData.isHead) o.getWorldPosition(c); });
  cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  cam.lookAt(c);
}
function loop() {
  const w = view.clientWidth, h = view.clientHeight;
  if (view.width !== Math.round(w * renderer.getPixelRatio()) || view.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  frame(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
// drag to turn, wheel / pinch to zoom
const pts = new Map(); let pinch0 = 0, dist0 = 0;
view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist; } });
view.addEventListener("pointermove", e => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()]; dist = Math.min(6, Math.max(0.8, dist0 * pinch0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])))); return; }
  yaw -= (e.clientX - p[0]) * 0.01; pitch = Math.min(1.5, Math.max(-0.6, pitch + (e.clientY - p[1]) * 0.008)); pts.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => pts.delete(e.pointerId); view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
view.addEventListener("wheel", e => { e.preventDefault(); dist = Math.min(6, Math.max(0.8, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
// ---------- buttons ----------
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { [yaw, pitch] = b.dataset.view.split(",").map(Number); });
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Male" : "Female"; hair = gender === "f" ? 3 : 0; rebuild(); };
$("kid").onclick = () => { kid = !kid; $("kid").textContent = kid ? "Kid" : "Adult"; rebuild(); };
$("hair").onclick = () => { hair = (hair + 1) % 8; $("hair").textContent = "Hair " + (hair + 1); rebuild(); };
$("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}">${JOBS[j].name || j}</option>`).join(""); $("job").onchange = () => { job = $("job").value; rebuild(); };
$("prev").onclick = () => { cur = IDS[(IDS.indexOf(cur) - 1 + IDS.length) % IDS.length]; renderList(); renderSliders(); rebuild(); };
$("next").onclick = () => { cur = IDS[(IDS.indexOf(cur) + 1) % IDS.length]; renderList(); renderSliders(); rebuild(); };
const text = () => "Legenda Nusa headgear studio changes:\n" + JSON.stringify(save());
$("copy").onclick = async () => {
  const t = text();
  try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied!"; } catch { $("out").style.display = "block"; $("out").value = t; $("out").select(); $("copy").textContent = "Select and copy below"; }
  setTimeout(() => ($("copy").textContent = "Copy changes for Claude"), 2000);
};
$("download").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" })); a.download = "headgear-changes.txt"; a.click(); };
$("resetAll").onclick = () => { if (!confirm("Undo every change in the studio?")) return; for (const id of IDS) { for (const k of Object.keys(HAT3D[id])) delete HAT3D[id][k]; Object.assign(HAT3D[id], JSON.parse(JSON.stringify(ORIG[id]))); } save(); renderList(); renderSliders(); rebuild(); };
renderList(); renderSliders(); save(); rebuild(); loop();
