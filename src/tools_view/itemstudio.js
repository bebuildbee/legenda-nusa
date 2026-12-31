// Item Studio: size, place and turn weapons, shields and garments as worn, and design the Makelar's five carts.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook, animateRig } from "../rig.js";
import { ITEM_TUNE } from "../item_tune.js";
import { CARTS, buildCart } from "../carts.js";
import { ART } from "../art_weapons.js";
import { ITEMS, JOBS } from "../data.js";
import { GARMENTS } from "../garments.js";
const $ = id => document.getElementById(id);
// ---------- scene ----------
const view = $("view"), renderer = new THREE.WebGLRenderer({ antialias: true, canvas: view });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(); scene.background = new THREE.Color("#dfe6ee");
scene.add(new THREE.HemisphereLight("#ffffff", "#8a9a7a", 1.7));
const sun = new THREE.DirectionalLight("#fff4e0", 2.0); sun.position.set(-2, 5, 4); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshBasicMaterial({ color: "#c9d3cf" })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
// ---------- data, saved in this browser ----------
const ORIG = JSON.stringify({ t: ITEM_TUNE, c: CARTS }), KEY = "ln-itemstudio", SNAPKEY = "ln-itemstudio-snap";
const swap = (o, v) => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, v); };
try { const S = JSON.parse(localStorage.getItem(KEY)); if (S && S.base === ORIG) { swap(ITEM_TUNE, S.t); CARTS.splice(0, CARTS.length, ...S.c); } } catch {}
let SNAP = null; try { SNAP = JSON.parse(localStorage.getItem(SNAPKEY)); } catch {}
const clean = () => { for (const g of Object.values(ITEM_TUNE)) for (const [id, T] of Object.entries(g)) {
  for (const k of Object.keys(T)) if (T[k].every((v, i) => Math.abs(v - (k === "s" ? 1 : 0)) < 1e-4)) delete T[k];
  if (!Object.keys(T).length) delete g[id]; } };
const save = () => { clean(); try { localStorage.setItem(KEY, JSON.stringify({ base: ORIG, t: ITEM_TUNE, c: CARTS })); } catch {} renderCount(); };
// ---------- state ----------
const WEAPONS = Object.keys(ITEMS).filter(id => ITEMS[id].type === "weapon").sort((a, b) => (ITEMS[a].wtypeEn || ITEMS[a].wtype || "").localeCompare(ITEMS[b].wtypeEn || ITEMS[b].wtype || "") || ITEMS[a].name.localeCompare(ITEMS[b].name));
const SHIELDS = Object.keys(ITEMS).filter(id => ITEMS[id].type === "shield");
const GARMS = Object.keys(ITEMS).filter(id => ITEMS[id].type === "garment" && GARMENTS[id]);
const SHIELD_COL = { tutup_panci: "#9aa3ad", tameng_rotan: "#a8824e", tameng_kayu_jati: "#7a5232", tameng_besi: "#8a929a", tameng_garuda: "#e0b04a", tameng_ksatria: "#2f5aa0", tameng_tempurung: "#4a7a5a" };
let tab = "weapon", job = "swordsman", gender = "m", sel = { weapon: "golok", shield: SHIELDS[0], garment: GARMS[0], cart: 0 }, showOrig = false, char = null;
let yaw = 0.7, pitch = 0.25, dist = 5;
function rebuild() {
  if (char) scene.remove(char);
  const saved = showOrig ? JSON.stringify({ t: ITEM_TUNE, c: CARTS }) : null;
  if (showOrig) { const O = JSON.parse(ORIG); swap(ITEM_TUNE, O.t); CARTS.splice(0, CARTS.length, ...O.c); }
  const w = tab === "weapon" ? sel.weapon : JOBS[job]?.weapon, it = ITEMS[w];
  const sh = tab === "shield" ? sel.shield : null;
  char = character({ outfit: job, look: { ...defaultLook(gender) }, weapon: w ? (ART[w] && w !== "pisau_lipat" ? "art:" + w : it?.mesh || w) : null, weaponKind: it?.mesh, weaponId: w, hand: it?.hand || "right",
    shield: sh ? (/rotan|panci|tempurung/.test(sh) ? "round" : "kite") : null, shieldId: sh, shieldColor: sh ? SHIELD_COL[sh] || "#7a828a" : null,
    garment: tab === "garment" ? sel.garment : null });
  if (tab === "cart") { const c = buildCart(CARTS[sel.cart]); c.position.set(0, 0, -1.5); char.add(c); }
  scene.add(char);
  if (saved) { const S = JSON.parse(saved); swap(ITEM_TUNE, S.t); CARTS.splice(0, CARTS.length, ...S.c); }
}
// ---------- panel ----------
const num = (id, label, v, min, max, step) => `<label><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-id="${id}"><input type="number" step="${step}" value="${(+v).toFixed(step < 0.01 ? 3 : 2)}" data-n="${id}"><button data-r="${id}" title="back to the start">↺</button></label>`;
const LIST = { weapon: WEAPONS, shield: SHIELDS, garment: GARMS };
const nameOf = id => `${ITEMS[id].wtypeEn || ITEMS[id].wtype ? (ITEMS[id].wtypeEn || ITEMS[id].wtype) + ": " : ""}${ITEMS[id].name}`;
function renderPanel() {
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  if (tab === "cart") return renderCart();
  const id = sel[tab], T = ITEM_TUNE[tab][id] || {}, s = T.s || [1, 1, 1], p = T.pos || [0, 0, 0], r = T.rot || [0, 0, 0];
  $("panel").innerHTML = `<select id="item">${LIST[tab].map(i => `<option value="${i}" ${i === id ? "selected" : ""}>${nameOf(i)}${ITEM_TUNE[tab][i] ? " ●" : ""}</option>`).join("")}</select>
    <h4>Size</h4>${num("all", "Size (all)", Math.cbrt(s[0] * s[1] * s[2]), 0.2, 3, 0.01)}${["X (width)", "Y (height)", "Z (length)"].map((a, c) => num("s" + c, a, s[c], 0.1, 3, 0.01)).join("")}
    <h4>Place</h4>${["X (left / right)", "Y (up / down)", "Z (forward / back)"].map((a, c) => num("p" + c, a, p[c], -0.6, 0.6, 0.005)).join("")}
    <h4>Turn (degrees)</h4>${["X", "Y", "Z"].map((a, c) => num("r" + c, a, r[c], -180, 180, 1)).join("")}
    <div class="row"><button id="resetitem">Back to normal</button></div>
    <p class="help">${tab === "weapon" ? "Place and Turn move the weapon in the hand (Z runs along the handle)." : tab === "shield" ? "The shield sits on the left forearm." : "The garment hangs from the upper body."}</p>`;
  $("item").onchange = () => { sel[tab] = $("item").value; renderPanel(); rebuild(); };
  $("resetitem").onclick = () => { delete ITEM_TUNE[tab][id]; save(); renderPanel(); rebuild(); };
  bindNums((k, v) => {
    const E = (ITEM_TUNE[tab][id] ||= {});
    if (k === "all") { const cur = E.s || [1, 1, 1], f = v / Math.cbrt(cur[0] * cur[1] * cur[2]); E.s = cur.map(x => Math.round(x * f * 1000) / 1000); }
    else { const g = { s: "s", p: "pos", r: "rot" }[k[0]], c = +k[1]; E[g] ||= g === "s" ? [1, 1, 1] : [0, 0, 0]; E[g][c] = v; }
    save(); rebuild(); if (k === "all" || k[0] === "s") syncSize();
  }, k => k === "all" || k[0] === "s" ? 1 : 0);
}
function syncSize() { const s = ITEM_TUNE[tab][sel[tab]]?.s || [1, 1, 1]; s.forEach((v, c) => { const n = $("panel").querySelector(`[data-n="s${c}"]`), r = $("panel").querySelector(`[data-id="s${c}"]`); if (n) { n.value = v.toFixed(2); r.value = v; } }); }
function bindNums(set, def) {
  const P = $("panel");
  P.querySelectorAll("input[type=range]").forEach(i => i.oninput = () => { P.querySelector(`[data-n="${i.dataset.id}"]`).value = (+i.value).toFixed(+i.step < 0.01 ? 3 : 2); set(i.dataset.id, +i.value); });
  P.querySelectorAll("input[type=number]").forEach(i => i.onchange = () => { const r = P.querySelector(`[data-id="${i.dataset.n}"]`); if (r) r.value = i.value; set(i.dataset.n, +i.value); });
  P.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const v = def(b.dataset.r); set(b.dataset.r, v); renderPanel(); });
}
// ---------- carts ----------
const CART_FIELDS = [
  ["Body", [["body.w", "Width", 0.4, 2, 0.01], ["body.d", "Length", 0.4, 2.5, 0.01], ["body.h", "Height", 0.1, 1.2, 0.01], ["body.y", "Raised", 0.2, 1.2, 0.01], ["body.color", "Colour"]]],
  ["Rim", [["rim.h", "Thickness", 0.01, 0.3, 0.005], ["rim.color", "Colour (also roof poles)"]]],
  ["Wheels", [["wheels.n", "Count", [2, 4]], ["wheels.r", "Size", 0.1, 0.6, 0.01], ["wheels.t", "Tyre thickness", 0.02, 0.15, 0.005], ["wheels.spokes", "Spokes", 0, 16, 1], ["wheels.color", "Colour"]]],
  ["Handle", [["handle.len", "Length", 0.4, 2, 0.01], ["handle.tilt", "Tilt (degrees)", 20, 110, 1], ["handle.color", "Colour"]]],
  ["Roof", [["roof.kind", "Kind", ["none", "canopy", "arch"]], ["roof.h", "Height", 0.2, 1.5, 0.01], ["roof.color", "Colour"]]],
  ["Goods", [["goods.kind", "Kind", ["boxes", "sacks", "barrels"]], ["goods.n", "How many", 0, 8, 1], ["goods.c0", "Colour 1"], ["goods.c1", "Colour 2"], ["goods.c2", "Colour 3"], ["goods.c3", "Colour 4"]]],
];
const getF = (C, path) => { const [a, b] = path.split("."); return b.startsWith("c") && a === "goods" && /^c\d$/.test(b) ? C.goods.colors[+b[1]] || "#a08060" : C[a][b]; };
const setF = (C, path, v) => { const [a, b] = path.split("."); if (a === "goods" && /^c\d$/.test(b)) C.goods.colors[+b[1]] = v; else C[a][b] = v; };
function renderCart() {
  const C = CARTS[sel.cart];
  $("panel").innerHTML = `<select id="cartsel">${CARTS.map((c, i) => `<option value="${i}" ${i === sel.cart ? "selected" : ""}>Cart ${i + 1}: ${c.en} (Lv 1-${c.maxLv})</option>`).join("")}</select>
    <div class="grid2"><label><span>Name (Indonesian)</span><input type="text" data-t="name" value="${C.name}"></label><label><span>Name (English)</span><input type="text" data-t="en" value="${C.en}"></label></div>
    <label><span>Highest level that can use it</span><input type="range" min="1" max="99" step="1" value="${C.maxLv}" data-id="maxLv"><input type="number" step="1" value="${C.maxLv}" data-n="maxLv"><button data-r="maxLv">↺</button></label>
    ${CART_FIELDS.map(([g, F]) => `<h4>${g}</h4><div class="grid2">${F.map(([path, label, a, b, st]) => {
      const v = getF(C, path);
      if (Array.isArray(a)) return `<label><span>${label}</span><select data-sel="${path}">${a.map(o => `<option ${String(o) === String(v) ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
      if (a === undefined) return `<label><span>${label}</span><input type="color" data-col="${path}" value="${v}"></label>`;
      return `<label><span>${label}</span><input type="number" min="${a}" max="${b}" step="${st}" value="${v}" data-num="${path}"></label>`;
    }).join("")}</div>`).join("")}
    <div class="row"><button id="resetcart">Back to normal</button></div>`;
  const P = $("panel"), upd = () => { save(); rebuild(); };
  $("cartsel").onchange = () => { sel.cart = +$("cartsel").value; renderPanel(); rebuild(); };
  P.querySelectorAll("[data-t]").forEach(i => i.onchange = () => { C[i.dataset.t] = i.value; upd(); renderPanel(); });
  P.querySelectorAll("[data-sel]").forEach(i => i.onchange = () => { setF(C, i.dataset.sel, isNaN(+i.value) ? i.value : +i.value); upd(); });
  P.querySelectorAll("[data-col]").forEach(i => i.oninput = () => { setF(C, i.dataset.col, i.value); upd(); });
  P.querySelectorAll("[data-num]").forEach(i => i.onchange = () => { setF(C, i.dataset.num, +i.value); upd(); });
  bindNums((k, v) => { C.maxLv = Math.round(v); upd(); }, () => JSON.parse(ORIG).c[sel.cart].maxLv);
  $("resetcart").onclick = () => { CARTS[sel.cart] = JSON.parse(ORIG).c[sel.cart]; upd(); renderPanel(); };
}
// ---------- changes for Claude ----------
function diff(base) {
  const B = typeof base === "string" ? JSON.parse(base) : base, out = {};
  for (const g of Object.keys(ITEM_TUNE)) for (const id of new Set([...Object.keys(ITEM_TUNE[g]), ...Object.keys(B.t[g] || {})]))
    if (JSON.stringify(ITEM_TUNE[g][id]) !== JSON.stringify(B.t[g]?.[id])) ((out.items ||= {})[g] ||= {})[id] = ITEM_TUNE[g][id] || null;
  CARTS.forEach((c, i) => { if (JSON.stringify(c) !== JSON.stringify(B.c[i])) (out.carts ||= {})[i + 1] = c; });
  return out;
}
function renderCount() { const d = diff(SNAP || ORIG), n = Object.values(d.items || {}).reduce((a, g) => a + Object.keys(g).length, 0) + Object.keys(d.carts || {}).length;
  $("count").textContent = n ? `${n} change${n > 1 ? "s" : ""}${SNAP ? " this session" : ""}` : SNAP ? "No changes this session yet" : "No changes yet"; }
$("copy").onclick = async () => {
  const t = `Legenda Nusa item studio changes${SNAP ? " (this session only)" : ""}:\n` + JSON.stringify(diff(SNAP || ORIG));
  try { await navigator.clipboard.writeText(t); $("copy").textContent = "Copied!"; } catch { $("out").style.display = "block"; $("out").value = t; $("out").select(); $("copy").textContent = "Select and copy below"; }
  setTimeout(() => ($("copy").textContent = "Copy changes for Claude"), 2000);
};
$("newsession").onclick = () => { if (!confirm("Start a new session? Copy anything you haven't sent yet first.")) return; SNAP = JSON.parse(JSON.stringify({ t: ITEM_TUNE, c: CARTS })); try { localStorage.setItem(SNAPKEY, JSON.stringify(SNAP)); } catch {} renderCount(); };
$("undoall").onclick = () => { if (!confirm("Remove all your changes (back to the game's items)?")) return; const O = JSON.parse(ORIG); swap(ITEM_TUNE, O.t); CARTS.splice(0, CARTS.length, ...O.c); SNAP = null; try { localStorage.removeItem(SNAPKEY); } catch {} save(); renderPanel(); rebuild(); };
// ---------- controls ----------
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; if (tab === "cart") job = "merchant"; fillJob(); renderPanel(); rebuild(); });
function fillJob() { $("job").innerHTML = Object.keys(JOBS).map(j => `<option value="${j}" ${j === job ? "selected" : ""}>${JOBS[j].name || j}</option>`).join(""); }
$("job").onchange = () => { job = $("job").value; rebuild(); };
$("gender").onclick = () => { gender = gender === "m" ? "f" : "m"; $("gender").textContent = gender === "m" ? "Male" : "Female"; rebuild(); };
$("orig").onclick = () => { showOrig = !showOrig; $("orig").textContent = showOrig ? "Showing original" : "Showing your version"; $("orig").classList.toggle("on", showOrig); rebuild(); };
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { [yaw, pitch] = b.dataset.view.split(",").map(Number); });
const pts = new Map(); let pinch0 = 0, dist0 = 0;
view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist; } });
view.addEventListener("pointermove", e => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()]; dist = Math.min(10, Math.max(1, dist0 * pinch0 / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])))); return; }
  yaw -= (e.clientX - p[0]) * 0.01; pitch = Math.min(1.5, Math.max(-0.4, pitch + (e.clientY - p[1]) * 0.008)); pts.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = e => pts.delete(e.pointerId); view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
view.addEventListener("wheel", e => { e.preventDefault(); dist = Math.min(10, Math.max(1, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const w = view.clientWidth, h = view.clientHeight;
  if (view.width !== Math.round(w * renderer.getPixelRatio()) || view.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  if (char) animateRig(char, dt, tab === "cart" || tab === "garment" ? { job } : { combat: true, style: JOBS[job]?.style || "melee", job });
  const c = new THREE.Vector3(0, tab === "cart" ? 0.8 : 1.0, tab === "cart" ? -0.6 : 0);
  cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(c);
  renderer.render(scene, cam); requestAnimationFrame(loop);
}
fillJob(); renderPanel(); rebuild(); renderCount(); requestAnimationFrame(loop);
