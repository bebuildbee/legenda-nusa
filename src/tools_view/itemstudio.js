// Item Studio: size, place and turn weapons, shields and garments as worn, and design the Makelar's five carts.
import * as THREE from "../lib/three.min.js";
import { character, defaultLook, animateRig } from "../rig.js";
import { ITEM_TUNE } from "../item_tune.js";
import { CARTS, buildCart, cartToParts, PART_TYPES } from "../carts.js";
import { PATTERN_URLS } from "../gear.js";
import { ART } from "../art_weapons.js";
import { ITEMS, JOBS } from "../data.js";
import { GARMENTS } from "../garments.js";
const $ = id => document.getElementById(id);
// ---------- scene ----------
const view = $("view"), renderer = new THREE.WebGLRenderer({ antialias: true, canvas: view });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(); scene.background = new THREE.Color("#dfe6ee");
const hemi = new THREE.HemisphereLight("#ffffff", "#8a9a7a", 1.7); scene.add(hemi); let sunDir = 0;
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
let helper = null, pics = {};
function rebuild() {
  if (char) scene.remove(char); if (helper) { scene.remove(helper); helper = null; }
  const saved = showOrig ? JSON.stringify({ t: ITEM_TUNE, c: CARTS }) : null;
  if (showOrig) { const O = JSON.parse(ORIG); swap(ITEM_TUNE, O.t); CARTS.splice(0, CARTS.length, ...O.c); }
  const w = tab === "weapon" ? sel.weapon : JOBS[job]?.weapon, it = ITEMS[w];
  const sh = tab === "shield" ? sel.shield : null;
  char = character({ outfit: job, look: { ...defaultLook(gender) }, weapon: w ? (ART[w] && w !== "pisau_lipat" ? "art:" + w : it?.mesh || w) : null, weaponKind: it?.mesh, weaponId: w, hand: it?.hand || "right",
    shield: sh ? (/rotan|panci|tempurung/.test(sh) ? "round" : "kite") : null, shieldId: sh, shieldColor: sh ? SHIELD_COL[sh] || "#7a828a" : null,
    garment: tab === "garment" ? sel.garment : null });
  if (tab === "cart") { const c = buildCart(CARTS[sel.cart].parts?.length ? CARTS[sel.cart] : { ...CARTS[sel.cart], parts: partsOf() }, { showHidden }); c.position.set(0, 0, -1.5); char.add(c); char.userData.cart = c;
    if (hideChar) char.children.forEach(o => { if (o !== c) o.visible = false; });
    if (selPart) { const box = new THREE.Box3(); c.updateMatrixWorld(true); c.traverse(o => { if (o.isMesh && o.userData.partId === selPart) box.expandByObject(o); }); if (!box.isEmpty()) { const hb = new THREE.Box3Helper(box, 0xff3030); hb.userData.helper = true; scene.add(hb); helper = hb; } } }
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
  P.querySelectorAll("input[type=range][data-id]").forEach(i => i.oninput = () => { P.querySelector(`[data-n="${i.dataset.id}"]`).value = (+i.value).toFixed(+i.step < 0.01 ? 3 : 2); set(i.dataset.id, +i.value); });
  P.querySelectorAll("input[type=number][data-n]").forEach(i => i.onchange = () => { const r = P.querySelector(`[data-id="${i.dataset.n}"]`); if (r) r.value = i.value; set(i.dataset.n, +i.value); });
  P.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { const v = def(b.dataset.r); set(b.dataset.r, v); renderPanel(); });
}
// ---------- carts: built from parts (outliner, shapes, transforms, materials, copies) ----------
let selPart = null, snapPos = 0.01, snapRot = 5, showHidden = true, hideChar = false;
const R = (v, st) => Math.round(v / st) * st;
// a cart made from numbers gets parts to edit; they are kept only once something is changed
const TEMP = {};
const partsOf = () => { const C = CARTS[sel.cart]; return C.parts?.length ? C.parts : (TEMP[sel.cart] ||= cartToParts(C)); };
const commit = () => { const C = CARTS[sel.cart]; if (!C.parts?.length && TEMP[sel.cart]) { C.parts = TEMP[sel.cart]; delete TEMP[sel.cart]; } };
const uid = t => t + "_" + Math.random().toString(36).slice(2, 7);
const PATTERNS = ["batik_jawa", "jubah_acolyte", "kemeja_makelar", "kulit_coklat", "kulit_karamel", "kulit_merah", "rompi_kulit", "satin_coklat", "satin_gading", "ungu_kilau"];
function renderCart() {
  const C = CARTS[sel.cart], parts = partsOf();
  const P = parts.find(q => q.id === selPart);
  const depth = q => { let d = 0, c = q; while (c?.parent && d < 8) { c = parts.find(x => x.id === c.parent); d++; } return d; };
  const order = []; const walk = par => parts.filter(q => (q.parent || null) === par).forEach(q => { order.push(q); walk(q.id); });
  walk(null); for (const q of parts) if (!order.includes(q)) order.push(q);
  const typeOpts = Object.entries(PART_TYPES).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join("");
  let h = `<select id="cartsel">${CARTS.map((c, i) => `<option value="${i}" ${i === sel.cart ? "selected" : ""}>Cart ${i + 1}: ${c.en} (Lv ${c.minLv || 1}-99)</option>`).join("")}</select>
    <div class="grid2"><label><span>Name (Indonesian)</span><input type="text" data-t="name" value="${C.name}"></label><label><span>Name (English)</span><input type="text" data-t="en" value="${C.en}"></label></div>
    <div class="grid2"><label><span>Lowest level that can use it</span><input type="number" min="1" max="99" step="1" value="${C.minLv || 1}" id="maxlv"></label>
      <label><span>Snap: move / turn</span><select id="snap">${[[0.001, 1], [0.01, 5], [0.05, 15], [0.1, 45]].map(([a, b]) => `<option value="${a},${b}" ${a === snapPos ? "selected" : ""}>${a} m / ${b}°</option>`).join("")}</select></label></div>
    <h4>Parts</h4><div class="row"><select id="addtype">${typeOpts}</select><button id="addpart">+ Add part</button></div>
    <div class="own" id="outliner">${order.map(q => `<div class="pl ${q.id === selPart ? "on" : ""} ${q.hidden ? "hid" : ""}" data-part="${q.id}" style="margin-left:${depth(q) * 14}px">
      <i class="sw" style="background:${q.mat?.color || "#999"}"></i>${q.name || q.type} <small>${PART_TYPES[q.type]?.label.split(" ")[0] || q.type}${q.mirror ? " ⇋" : ""}${(q.array?.n || 1) > 1 ? " ×" + q.array.n : ""}${q.spin ? " ⟳" : ""}</small></div>`).join("")}</div>
    <div class="row"><label class="inl"><input type="checkbox" id="showhid" ${showHidden ? "checked" : ""}> show hidden parts faintly</label><label class="inl"><input type="checkbox" id="hidechar" ${hideChar ? "checked" : ""}> hide the character</label></div>`;
  if (P) {
    const T = PART_TYPES[P.type], A = P.array ||= { n: 1, pos: [0, 0, 0], rot: [0, 0, 0] }, M = P.mat ||= { color: "#a0744a" };
    const v3 = (key, label, arr, min, max, st) => ["X", "Y", "Z"].map((a, c) => num(`${key}${c}`, `${label} ${a}`, arr[c], min, max, st)).join("");
    h += `<div class="ed"><h4>Editing: ${P.name || P.type}</h4>
      <div class="row"><button id="dup">Duplicate</button><button id="del">Delete</button><button id="up">▲</button><button id="down">▼</button><button id="hide">${P.hidden ? "Show" : "Hide"}</button></div>
      <div class="grid2"><label><span>Name</span><input type="text" id="pname" value="${P.name || ""}"></label>
        <label><span>Shape</span><select id="ptype">${Object.entries(PART_TYPES).map(([k, t]) => `<option value="${k}" ${k === P.type ? "selected" : ""}>${t.label}</option>`).join("")}</select></label>
        <label><span>Attached to (moves and spins with it)</span><select id="parent"><option value="">(the cart)</option>${parts.filter(q => q.id !== P.id).map(q => `<option value="${q.id}" ${q.id === P.parent ? "selected" : ""}>${q.name || q.id}</option>`).join("")}</select></label>
        <label><span>Other side copy (mirror)</span><select id="mirror"><option value="0">no</option><option value="1" ${P.mirror ? "selected" : ""}>yes, left and right</option></select></label></div>
      <label class="inl"><input type="checkbox" id="spin" ${P.spin ? "checked" : ""}> turns while walking (wheels)</label>
      <h4>Shape</h4><div class="grid2">${T.p.map(([k, l, d]) => typeof d === "string" ? `<label style="grid-column:1/3"><span>${l}</span><input type="text" data-pp="${k}" value="${P.p?.[k] ?? d}"></label>`
        : `<label><span>${l}</span><input type="number" step="${k === "seg" || k === "bseg" || k === "open" ? 1 : k === "arc" || k === "start" || k === "top" ? 5 : 0.01}" value="${P.p?.[k] ?? d}" data-pp="${k}"></label>`).join("")}</div>
      <h4>Place, turn, size</h4>${v3("pp_", "Move", P.pos, -2.5, 2.5, snapPos)}${v3("pr_", "Turn", P.rot, -180, 180, snapRot)}${v3("ps_", "Size", P.scale, 0.05, 4, 0.01)}
      <h4>Copies in a row (array)</h4>${num("an", "How many", A.n, 1, 32, 1)}${v3("ap_", "Step move", A.pos, -1, 1, snapPos)}${v3("ar_", "Step turn", A.rot, -180, 180, 1)}
      <h4>Material</h4><div class="grid2"><label><span>Colour</span><input type="color" id="mcol" value="${M.color || "#a0744a"}"></label>
        <label><span>Look</span><select id="mtoon"><option value="0">Realistic (shiny / rough)</option><option value="1" ${M.toon ? "selected" : ""}>Cartoon (like the characters)</option></select></label>
        <label><span>Roughness (0 shiny - 1 matte)</span><input type="number" min="0" max="1" step="0.05" id="mrough" value="${M.rough ?? 0.75}"></label>
        <label><span>Metal (0 - 1)</span><input type="number" min="0" max="1" step="0.05" id="mmetal" value="${M.metal ?? 0}"></label>
        <label><span>See-through (1 solid - 0 clear)</span><input type="number" min="0" max="1" step="0.05" id="mopa" value="${M.opacity ?? 1}"></label>
        <label><span>Glow colour</span><input type="color" id="memc" value="${M.emissive || "#000000"}"></label>
        <label><span>Glow strength</span><input type="number" min="0" max="5" step="0.1" id="mglow" value="${M.glow ?? 0}"></label>
        <label><span>Pattern picture</span><select id="mpat"><option value="">(none)</option>${[...new Set([...PATTERNS, ...Object.keys(PATTERN_URLS), M.pattern].filter(Boolean))].map(n => `<option ${n === M.pattern ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label><span>Pattern repeats</span><input type="number" min="0.1" max="20" step="0.1" id="mprep" value="${M.prep || 1}"></label>
        <label><span>Your own picture</span><input type="file" accept="image/*" id="mfile"></label></div></div>`;
  }
  h += `<h4>Light and camera (studio only)</h4><div class="grid2"><label><span>Sun strength</span><input type="number" step="0.1" id="lsun" value="${sun.intensity}"></label><label><span>Sky light</span><input type="number" step="0.1" id="lhemi" value="${hemi.intensity}"></label>
    <label><span>Sun direction (degrees)</span><input type="number" step="15" id="ldir" value="${sunDir}"></label><label><span>Lens (field of view)</span><input type="number" step="2" id="lfov" value="${cam.fov}"></label></div>
    <div class="row"><button id="resetcart">Back to the game's cart</button><button id="toparts">Rebuild parts from the simple cart</button></div>
    <p class="help">Click a part in the picture or the list to edit it. Not here: cutting one shape out of another, sculpting, painting on the model and physics; build those looks from parts instead.</p>`;
  $("panel").innerHTML = h;
  const Pn = $("panel"), upd = () => { commit(); save(); rebuild(); }, rer = () => { upd(); renderPanel(); };
  $("cartsel").onchange = () => { sel.cart = +$("cartsel").value; selPart = null; renderPanel(); rebuild(); };
  Pn.querySelectorAll("[data-t]").forEach(i => i.onchange = () => { C[i.dataset.t] = i.value; upd(); });
  $("maxlv").onchange = () => { C.minLv = Math.max(1, Math.min(99, Math.round(+$("maxlv").value))); upd(); };
  $("snap").onchange = () => { [snapPos, snapRot] = $("snap").value.split(",").map(Number); renderPanel(); };
  $("addpart").onclick = () => { const t = $("addtype").value, p = Object.fromEntries(PART_TYPES[t].p.map(([k, , d]) => [k, d]));
    const q = { id: uid(t), name: PART_TYPES[t].label.split(" ")[0] + " " + (parts.length + 1), type: t, p, pos: [0, 1.2, 0], rot: [0, 0, 0], scale: [1, 1, 1], mat: { color: "#c9a24a" }, array: { n: 1, pos: [0, 0, 0], rot: [0, 0, 0] }, mirror: false, spin: false, parent: null, hidden: false };
    parts.push(q); selPart = q.id; rer(); };
  Pn.querySelectorAll("[data-part]").forEach(d => d.onclick = () => { selPart = d.dataset.part; renderPanel(); rebuild(); });
  $("showhid").onchange = () => { showHidden = $("showhid").checked; rebuild(); };
  $("hidechar").onchange = () => { hideChar = $("hidechar").checked; rebuild(); };
  $("lsun").onchange = () => (sun.intensity = +$("lsun").value); $("lhemi").onchange = () => (hemi.intensity = +$("lhemi").value);
  $("ldir").onchange = () => { sunDir = +$("ldir").value; sun.position.set(Math.sin(sunDir * Math.PI / 180) * 5, 5, Math.cos(sunDir * Math.PI / 180) * 5); };
  $("lfov").onchange = () => { cam.fov = +$("lfov").value; cam.updateProjectionMatrix(); };
  $("resetcart").onclick = () => { if (!confirm("Put this cart back the way the game has it?")) return; CARTS[sel.cart] = JSON.parse(ORIG).c[sel.cart]; delete TEMP[sel.cart]; selPart = null; save(); rebuild(); renderPanel(); };
  $("toparts").onclick = () => { if (!confirm("Replace the parts with ones made from the simple cart numbers?")) return; C.parts = cartToParts(C); selPart = null; rer(); };
  if (!P) return;
  const desc = q => [q, ...parts.filter(c => c.parent === q.id).flatMap(desc)];
  $("dup").onclick = () => { const map = {}, copies = desc(P).map(q => { const c = JSON.parse(JSON.stringify(q)); map[q.id] = c.id = uid(q.type); return c; });
    copies.forEach(c => { if (map[c.parent]) c.parent = map[c.parent]; }); copies[0].name += " copy"; copies[0].pos[0] += 0.1; parts.push(...copies); selPart = copies[0].id; rer(); };
  $("del").onclick = () => { commit(); const gone = new Set(desc(P).map(q => q.id)); C.parts = partsOf().filter(q => !gone.has(q.id)); selPart = null; rer(); };
  $("up").onclick = () => { const i = parts.indexOf(P); if (i > 0) { parts.splice(i, 1); parts.splice(i - 1, 0, P); rer(); } };
  $("down").onclick = () => { const i = parts.indexOf(P); if (i < parts.length - 1) { parts.splice(i, 1); parts.splice(i + 1, 0, P); rer(); } };
  $("hide").onclick = () => { P.hidden = !P.hidden; rer(); };
  $("pname").onchange = () => { P.name = $("pname").value; rer(); };
  $("ptype").onchange = () => { P.type = $("ptype").value; P.p = Object.fromEntries(PART_TYPES[P.type].p.map(([k, , d]) => [k, d])); rer(); };
  $("parent").onchange = () => { const v = $("parent").value || null; if (v && desc(P).some(q => q.id === v)) return renderPanel(); P.parent = v; rer(); };
  $("mirror").onchange = () => { P.mirror = $("mirror").value === "1"; rer(); };
  $("spin").onchange = () => { P.spin = $("spin").checked; rer(); };
  Pn.querySelectorAll("[data-pp]").forEach(i => i.onchange = () => { (P.p ||= {})[i.dataset.pp] = i.type === "text" ? i.value : +i.value; upd(); });
  const M = P.mat;
  $("mcol").oninput = () => { M.color = $("mcol").value; upd(); };
  $("mtoon").onchange = () => { M.toon = $("mtoon").value === "1" || undefined; upd(); };
  for (const [id, k] of [["mrough", "rough"], ["mmetal", "metal"], ["mopa", "opacity"], ["mglow", "glow"], ["mprep", "prep"]]) $(id).onchange = () => { M[k] = +$(id).value; upd(); };
  $("memc").oninput = () => { M.emissive = $("memc").value; upd(); };
  $("mpat").onchange = () => { M.pattern = $("mpat").value || undefined; upd(); };
  $("mfile").onchange = () => { const f = $("mfile").files[0]; if (!f) return; const n = f.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "_"); PATTERN_URLS[n] = URL.createObjectURL(f); pics[n] = f.name; M.pattern = n; rer(); };
  bindNums((k, v) => {
    const A = P.array;
    if (k === "an") A.n = Math.max(1, Math.round(v));
    else { const [g, c] = k.split("_"), arr = { pp: P.pos, pr: P.rot, ps: P.scale, ap: A.pos, ar: A.rot }[g]; arr[+c] = g === "pp" || g === "ap" ? R(v, snapPos) : g === "pr" ? R(v, snapRot) : v; }
    upd();
  }, k => k.startsWith("ps") ? 1 : k === "an" ? 1 : 0);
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
  const P = Object.entries(pics).map(([n, f]) => `pattern ${n} = ${f}`);
  const t = `Legenda Nusa item studio changes${SNAP ? " (this session only)" : ""}:\n` + JSON.stringify(diff(SNAP || ORIG)) + (P.length ? "\nPictures tried (send these files too):\n" + P.join("\n") : "");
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
let downAt = null; view.addEventListener("pointerdown", e => (downAt = [e.clientX, e.clientY]));
view.addEventListener("pointerup", e => {
  if (tab !== "cart" || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5 || !char?.userData.cart) return;
  const r = view.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
  const hit = rc.intersectObject(char.userData.cart, true).find(h => h.object.userData.partId);
  if (hit) { selPart = hit.object.userData.partId; renderPanel(); rebuild(); }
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
