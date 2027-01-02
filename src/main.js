// Legenda Nusa (web) - single-player slice
import * as THREE from "./lib/three.min.js";
import { ITEMS as BASE_ITEMS, MONSTERS, SKILLS, QUESTS, JOBS, ELEMENTS, baseExpNeed, jobExpNeed, JOB_MAX, JOB1_MAX, PETS, INTIMACY, TRIALS1, TRIALS2, HERB_QUIZ, migrateSave } from "./data.js";
// ---------------------------------------------------------------------
// item instances: refined or carded gear is stored as "id@refine@card,card" and resolves to its own item
// ---------------------------------------------------------------------
const instCache = new Map();
const parseKey = k => { const [id, r, c] = String(k).split("@"); return { id, r: +r || 0, cards: c ? c.split(",").filter(Boolean) : [] }; };
const makeKey = (id, r, cards) => (r || cards.length ? `${id}@${r || 0}@${cards.join(",")}` : id);
const baseOf = k => String(k).split("@")[0];
function mergeBonus(a, b) {
  const o = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (typeof v === "number") o[k] = (o[k] || 0) + v;
    else if (typeof v === "object") { o[k] = { ...(o[k] || {}) }; for (const [kk, vv] of Object.entries(v)) o[k][kk] = (o[k][kk] || 0) + vv; }
    else o[k] = v;
  }
  return o;
}
const REFINE_ATK = [0, 2, 3, 5, 7];
function instItem(key) {
  if (instCache.has(key)) return instCache.get(key);
  const { id, r, cards } = parseKey(key);
  const b = BASE_ITEMS[id];
  if (!b) return undefined;
  let bonus = { ...(b.bonus || {}) };
  cards.forEach(c => { bonus = mergeBonus(bonus, BASE_ITEMS[c]?.bonus); });
  const it = { ...b, base: id, refine: r, cards, bonus, name: (r ? `+${r} ` : "") + b.name + (cards.length ? ` [${cards.length}]` : "") };
  if (b.type === "weapon") it.atk = (b.atk || 0) + r * REFINE_ATK[b.wlv || 1];
  else it.def = (b.def || 0) + r;
  if (cards.length) it.desc = (b.desc || "") + "\nJimat: " + cards.map(c => BASE_ITEMS[c]?.name).join(", ");
  instCache.set(key, it);
  return it;
}
for (const k of Object.keys(PETS)) {
  const m = MONSTERS[k];
  BASE_ITEMS["telur_" + k] = { name: `Telur ${m.name}`, en: `${m.en} Egg`, type: "egg", pet: k, price: 0, sell: 1, eggColor: ["#c98f62", "#6ab89a", "#d8805a", "#7a84d6", "#e0b04a"][k.length % 5],
    desc: `Telur peliharaan. Klik dua kali untuk mengeluarkan ${m.name}. (Double-click to hatch your pet.) Bonus: ${PETS[k].txt}` };
}
const ITEMS = new Proxy(BASE_ITEMS, { get: (t, k) => (typeof k === "string" && k.includes("@") ? instItem(k) : t[k]) });
import { createCombatFx, resetPose, hitFlash } from "./combat.js";
import { iconSVG, iconURL } from "./icons.js";
import * as E from "./env.js";
import * as B from "./buildings.js";
import { monsterBody, rosterBody, animateExtras } from "./monsters.js";
import { macanSiliwangi, kudaSembrani } from "./mounts.js";
import { LOOKS } from "./monster_looks.js";
import { createMaps, DUNGEONS } from "./maps.js";
import { buildStories, tellStory } from "./stories.js";
import { CITIES, CITY_FOLK, CITY_ORDER, buildShops, consumableRank } from "./cities.js";
import { TEX } from "./textures.js";
import { NET, connect, defaultServer, servedByServer } from "./net.js";
import { VRMX, vrmConfigure, attachVrm, vrmHairs, vrmDefaultHair, vrmHairName, npcVrmTick, pcVrmTick, vrmPreload, vrmSettled, vrmQuality } from "./vrm_avatar.js";
import { initI18n, startI18n, setLang, getLang, tr } from "./i18n.js";
// an item's or skill's name in the player's language (hover tooltips)
// items: the English item name list (the database "en" field often holds the type or the description); skills: their own "en"
const nm = (o, skill) => { if (!o) return ""; const L = getLang(); if (L === "id") return o.name;
  const en = skill ? o.en || o.name : (() => { const t = tr(o.name); return t !== o.name ? t : o.en || o.name; })();
  return L === "en" ? en : en !== o.name ? `${o.name} (${en})` : o.name; };
import { sfx, startMusic, getVolume, setVolume } from "./audio.js";
// which music each map plays
const moodFor = id => {
  const m = MAPS[id] || {};
  if (m.dungeon || m.cave) return "dungeon";
  if (id === "balai" || id === "gang") return "hall";
  if (m.town) return "town";
  return { sawah: "field", pasar: "market", hutan: "forest", pantai: "beach", rawa: "swamp", hujan: "forest", savana: "savanna", merapi: "mountain" }[m.theme] || "field";
};
const ACTION_SFX = { slash1: "swing", slash2: "swing", stab: "swing", swing: "swing", knightslash: "swing", doublestab: "swing", clawswipe: "swing", clawflurry: "swing",
  spearthrust: "swing", punch: "swing", hook: "swing", kick: "swing", punch3: "swing", dash: "swing", shieldbash: "heavy", heavy: "heavy", hammer: "heavy", overhead: "heavy",
  jumpslash: "heavy", spin: "heavy", cast: "cast", strum: "note", throw: "throw", cardthrow: "throw", thrust: "throw" };
const itemKind = id => (ITEMS[id].type === "heal" ? "heal" : ITEMS[id].type);
// rarity (Brand Guidelines 06): Common grey, Uncommon green, Rare blue, Epic purple, Legendary gold; shown on the frame only
function rarityOf(id) {
  const it = BASE_ITEMS[baseOf(id)] || ITEMS[id]; if (!it || it.type === "card") return "common";
  if (/boss|Boss/.test(it.desc || "") || (it.dropOnly && !it.price && it.sell >= 20000)) return "legendary";
  const lv = Math.max(it.reqLv || 0, Math.max(0, (it.wlv || 1) - 1) * 20);
  return lv >= 70 ? "epic" : lv >= 40 ? "rare" : lv >= 20 ? "uncommon" : "common";
}
const RARITY_NAME = { common: ["Biasa", "Common"], uncommon: ["Tidak biasa", "Uncommon"], rare: ["Langka", "Rare"], epic: ["Epik", "Epic"], legendary: ["Legendaris", "Legendary"] };
var uiScale = 1;
const uz = px => Math.round(px / (uiScale || 1));   // a screen position for an element drawn at the Display size zoom
const icI = id => `<span class="sq rar-${rarityOf(id)}">${iconSVG(baseOf(id), itemKind(id), ITEMS[baseOf(id)])}</span>`;
const icS = id => `<span class="sq">${iconSVG(id, SKILLS[id].job)}</span>`;
import { ANIM_ASSIGN } from "./anim_tweaks.js";
import { character, animateRig, defaultLook, HAIR_STYLES, HAIR_STYLES_EN, HAIR_COLORS, FACES, FACES_EN, SKINS, EYE_NAMES, EYE_COLORS, COLOR_NAMES, migrateEye } from "./rig.js";
import { DYES, DYE_GROUPS, palette, LINE_OF, RO_JOBS } from "./ro_outfits.js";
import { ART as WEAPON_ART } from "./art_weapons.js";
const OWN_MESH = new Set(["pisau_lipat"]);          // weapons with a moving 3D model instead of their painting (the folding knife opens and closes)
import * as M from "./models.js";
import { CARTS, cartFor, buildCart } from "./carts.js";

const $ = id => document.getElementById(id);
let rng = Math.random;                          // maps are built with a seeded generator so every player sees the same world
const rand = (a, b) => a + rng() * (b - a);
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// a plain money bag (no $ sign on it)
const BAG_IC = `<svg class="bag-ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 3h6l-1.6 3.2h-2.8z" fill="#b9822e" stroke="#5a3a14" stroke-width="1"/><path d="M8.6 6.6h6.8c3.6 2.6 5.6 6 5.6 9.2 0 3.6-3 5.2-9 5.2s-9-1.6-9-5.2c0-3.2 2-6.6 5.6-9.2z" fill="#e0b04a" stroke="#5a3a14" stroke-width="1.2"/><path d="M8.4 6.6h7.2" stroke="#7a4a1a" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="9" cy="12" rx="1.6" ry="2.6" fill="#f6d88a" opacity=".7"/></svg>`;
const fmt = n => Math.floor(n).toLocaleString("en-US");          // 5,000 (amounts of Ruple are shown as "5,000 r")
const SAVE_KEY = "legenda-nusa-save-v1";

// =====================================================================
// renderer, scene, camera
// =====================================================================
const canvas = $("view");
// graphics quality: "auto" picks a level for the device, then steps down if the frame rate is low
const GFX_KEY = "ln-gfx";
const isTouchDevice = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
let gfxChoice = (() => { try { return localStorage.getItem(GFX_KEY) || "auto"; } catch { return "auto"; } })();
let gfxAuto = (() => { try { return localStorage.getItem(GFX_KEY + "-auto"); } catch { return null; } })();
const gfxLevel = () => GFX[gfxChoice] ? gfxChoice : GFX[gfxAuto] ? gfxAuto : lowMemDevice ? "vlow" : isTouchDevice ? "med" : "high";
const GFX = {
  // vrm: how many NPCs wear a VRoid body, whether VRoid players keep their outline, how near hair/cloth physics runs
  high: { ratio: 2, shadows: true, shadowSize: 2048, aa: true, far: 34, fog: [55, 120], outlines: true, vrm: { npcMax: 14, pcOutline: true, springR: 16, tex: 0, pcMax: 99 } },
  med:  { ratio: 1.25, shadows: true, shadowSize: 1024, aa: false, far: 28, fog: [45, 100], outlines: true, vrm: { npcMax: 8, pcOutline: true, springR: 10, tex: 0, pcMax: 99 } },
  vlow: { ratio: 0.7, shadows: false, shadowSize: 512, aa: false, far: 18, fog: [26, 60], outlines: false, vrm: { npcMax: 0, pcOutline: false, springR: 0, tex: 256, pcMax: 2 } },
  low:  { ratio: 0.9, shadows: false, shadowSize: 512, aa: false, far: 22, fog: [32, 75], outlines: false, vrm: { npcMax: 4, pcOutline: false, springR: 5, tex: 0, pcMax: 99 } },
};
// phones and tablets: smaller VRoid textures and fewer VRoid NPCs at every level (iPhone Safari restarts a tab that uses too much memory)
if (isTouchDevice) for (const L of [GFX.high, GFX.med, GFX.low]) Object.assign(L.vrm, { tex: 512, npcMax: L === GFX.high ? 4 : L === GFX.med ? 2 : 0 });
// 3D (VRoid) characters on this device (on unless switched off); phones/tablets with 4 GB memory or less start on Very Low graphics
const VRM3D_KEY = "ln-vrm3d";
let vrm3d = (() => { try { return localStorage.getItem(VRM3D_KEY) || "auto"; } catch { return "auto"; } })();
const lowMemDevice = isTouchDevice && navigator.deviceMemory > 0 && navigator.deviceMemory <= 4;
const vrmWanted = () => vrm3d !== "off";
let G = GFX[gfxLevel()];
const renderer = new THREE.WebGLRenderer({ canvas, antialias: G.aa, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, G.ratio));
renderer.shadowMap.enabled = G.shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#9fd3f0");
scene.fog = new THREE.Fog("#9fd3f0", G.fog[0], G.fog[1]);

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
const cam = { yaw: Math.PI / 4, pitch: 0.9, dist: 26 };

const hemi = new THREE.HemisphereLight("#fff6e0", "#5c7a4a", 1.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff1d6", 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(G.shadowSize, G.shadowSize);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);
const fx = createCombatFx(scene);
vrmQuality(G.vrm);

function applyGfx(level) {
  const prevAA = G.aa;
  G = GFX[level];
  renderer.setPixelRatio(Math.min(devicePixelRatio, G.ratio));
  renderer.shadowMap.enabled = G.shadows; sun.castShadow = G.shadows;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  sun.shadow.mapSize.set(G.shadowSize, G.shadowSize);
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  if (scene.fog && !MAPS[mapId]?.cave) { scene.fog.near = G.fog[0]; scene.fog.far = G.fog[1]; }
  setOutlines(scene);
  vrmQuality(G.vrm);
  resize();
  return prevAA !== G.aa;
}
// outlines are a second copy of every mesh: on Low they are switched off
function setOutlines(root) { root.traverse(o => { if (o.userData.noFlash && !o.userData.vrmHidden && o.material?.side === THREE.BackSide) o.visible = G.outlines; }); }
// phones: iOS sometimes keeps a stale, shorter viewport after rotating or after the toolbars hide,
// which leaves a black strip at the bottom. Re-measure on every viewport change and keep checking.
function viewH() {
  const vv = window.visualViewport;
  return Math.round(Math.max(innerHeight, vv ? vv.height : 0, document.documentElement.clientHeight));
}
function fixViewport() {
  if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  const h = viewH();
  if (Math.abs(canvas.clientHeight - h) > 2 || Math.abs(canvas.clientWidth - innerWidth) > 2 || Math.abs(renderer.domElement.height - h * renderer.getPixelRatio()) > 3) resize();
}
["orientationchange", "pageshow", "focus"].forEach(ev => addEventListener(ev, () => [60, 300, 800, 1500].forEach(t => setTimeout(fixViewport, t))));
window.visualViewport?.addEventListener("resize", () => setTimeout(fixViewport, 50));
document.addEventListener("visibilitychange", () => { if (!document.hidden) [100, 600].forEach(t => setTimeout(fixViewport, t)); });
setInterval(fixViewport, 1500);
function resize() {
  if (window.scrollY) window.scrollTo(0, 0);
  const w = innerWidth, h = viewH();
  document.documentElement.style.setProperty("--app-h", h + "px");
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  setTimeout(() => { try { if (P && player.obj) snapMinimap(); } catch {} }, 50);
}
addEventListener("resize", resize);
resize();

// =====================================================================
// player state (saved)
// =====================================================================
const newPlayer = name => ({
  name, job: "novice", baseLv: 1, jobLv: 1, bexp: 0, jexp: 0,
  str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1, statPts: 48, skillPts: 0,
  hp: 1, sp: 1, zeny: 300,
  inv: { jamu_merah: 10, pisau_dapur: 1, kaos_oblong: 1, sandal_jepit: 1 },
  equip: { weapon: "pisau_dapur", head: null, armor: "kaos_oblong", shoes: "sandal_jepit" },
  skills: { bash: 0, aid: 1, regen: 0 },
  hotbar: [{ t: "item", id: "jamu_merah" }, { t: "skill", id: "bash" }, { t: "skill", id: "aid" }, null, null, null, null, null, null, null],
  quests: {},          // id -> { kills, done }
  map: "kota", pos: [0, 6],
  kills: 0, deaths: 0,
});
let P = null;

const statCost = v => Math.floor((v - 1) / 10) + 2;
const jobMax = () => (P.job === "novice" ? JOB_MAX : JOB1_MAX);
// attack style follows the job, and for some jobs the weapon type
// a bow job with empty hands has nothing to shoot: it punches (and fights up close) instead
const RANGED_STYLES = new Set(["bow", "cards"]);
const styleOf = (job, wkey) => { const J = JOBS[job] || JOBS.novice; const wt = wkey && ITEMS[wkey]?.wtype; const st = (wt && J.styleBy?.[wt]) || J.style; return !wkey && RANGED_STYLES.has(st) ? "fist" : st; };
// everything that adds stats: gear (with cards and refines), job bonus, passives, buffs, the pet
function bonusSources() {
  const out = [];
  EQUIP_SLOTS.forEach(([k]) => { const it = P.equip[k] && ITEMS[P.equip[k]]; if (it?.bonus) out.push(it.bonus); });
  const J = JOBS[P.job];
  if (J?.bonus && P.job !== "novice") { const f = P.jobLv / JOB1_MAX, b = {}; for (const [k, v] of Object.entries(J.bonus)) b[k] = Math.floor(v * f); out.push(b); }
  const wIt = P.equip.weapon && ITEMS[P.equip.weapon];
  const wt = wIt && (wIt.wtype || { pedang: "Pedang", pedang_besar: "Pedang", pedang_kayu: "Pedang", pisau_dapur: "Belati", keris: "Belati", pisau_kembar: "Belati", golok_besar: "Golok Besar" }[wIt.mesh || baseOf(P.equip.weapon)]);
  for (const [sid, lv] of Object.entries(P.skills)) {
    const S = SKILLS[sid];
    if (!lv || !(S?.passive || (S?.toggle === "cart" && !P.cartOff && JOBS[P.job]?.look?.cart)) || !S.bonus) continue;
    if (S.weapon && !S.weapon.includes(wt)) continue;
    out.push(S.bonus(lv, { riding: !!P.riding }));
  }
  if (P.riding) { const mast = Math.max(P.skills.tunggang_mahir_k || 0, P.skills.tunggang_mahir_h || 0); out.push({ speedPct: 25, aspd: -(30 - 6 * mast) }); }
  for (const b of Object.values(player.buffs || {})) if (b.bonus) out.push(b.bonus);
  if (P.petOut && P.pets?.[P.petOut] && petActive()) out.push(PETS[P.petOut].bonus);
  return out;
}
function derived() {
  const lv = P.baseLv;
  const J = JOBS[P.job || "novice"];
  const wItem = P.equip.weapon ? ITEMS[P.equip.weapon] : null;
  const w = wItem ? wItem.atk : 0;
  const worn = EQUIP_SLOTS.map(([k]) => P.equip[k] && ITEMS[P.equip[k]]).filter(Boolean);
  const srcs = bonusSources();
  const def = worn.reduce((s, it) => s + (it.type !== "weapon" ? it.def || 0 : 0), 0) + srcs.reduce((s, b) => s + (b.def || 0), 0);
  const mdef = worn.reduce((s, it) => s + (it.mdef || 0), 0);
  const bon = k => srcs.reduce((s, b) => s + (typeof b[k] === "number" ? b[k] : 0), 0);
  const map = k => { const o = {}; srcs.forEach(b => { if (b[k]) for (const [kk, v] of Object.entries(b[k])) o[kk] = (o[kk] || 0) + v; }); return o; };
  const last = k => { let v = null; srcs.forEach(b => { if (b[k]) v = b[k]; }); return v; };
  const toughness = P.skills.regen || 0;
  const bless = player.buffs.berkah ? player.buffs.berkah.lv : 0;
  const STR = P.str + bless + bon("str"), DEX = P.dex + bless + bon("dex"), INT = P.int + bless + bon("int");
  const AGI = P.agi + bon("agi"), VIT = P.vit + bon("vit"), LUK = P.luk + bon("luk");
  return {
    atk: Math.floor((STR + Math.floor(STR / 10) ** 2 + Math.floor(DEX / 5) + Math.floor(LUK / 5) + w + bon("atk")) * (1 + bon("atkPct") / 100)),
    weaponAtk: w,
    matk: INT + Math.floor(INT / 7) ** 2 + (wItem?.matk || 0) + bon("matk"),
    mdef, raceDmg: map("raceDmg"), elemDmg: map("elemDmg"), resist: map("resist"), raceRes: map("raceRes"),
    armorElem: last("armorElem"), weaponElem: last("weaponElem"), magicPct: bon("magicPct"), reflect: bon("reflect"), dropPct: bon("dropPct"),
    block: bon("block"), sellPct: bon("sellPct"), regenPct: bon("regenPct"), poisonPct: bon("poisonPct"),
    def, softDef: Math.floor(VIT / 2),
    hit: lv + DEX + 25 + bon("hit"),                           // database rule: Lv + DEX + 25
    flee: lv + AGI + 25 + bon("flee") + (P.job === "thief" ? 10 : 0),
    crit: 1 + LUK * 0.3 + (P.job === "thief" ? 3 : 0) + (wItem?.crit || 0) + bon("crit"),
    maxHp: Math.floor(((40 + lv * 9) * (1 + VIT / 100) * (1 + toughness * 0.04) * J.hpMul + bon("hp")) * (1 + bon("hpPct") / 100)),
    maxSp: Math.floor(((10 + lv * 2.2) * (1 + INT / 100) * J.spMul + bon("sp")) * (1 + bon("spPct") / 100)),
    delay: Math.max(0.3, (1.45 - AGI * 0.011 - DEX * 0.003) / (1 + bon("aspd") / 100)),
    speed: 4.6 * (1 + Math.min(40, bon("speedPct")) / 100),
    range: !P.equip.weapon && RANGED_STYLES.has(J.style) ? 1.5 : J.range + (J.range > 2 ? bon("range") : 0), dblPct: bon("dblPct"), buyPct: Math.min(30, bon("buyPct")),
  };
}

// every slot a character can wear something in
const EQUIP_SLOTS = [["head", "Kepala Atas (Head)"], ["mid", "Kepala Tengah (Face)"], ["low", "Kepala Bawah (Mouth)"], ["armor", "Baju (Armor)"],
  ["weapon", "Senjata (Weapon)"], ["shield", "Tameng (Shield)"], ["garment", "Selendang (Garment)"], ["shoes", "Alas Kaki (Shoes)"],
  ["acc", "Aksesoris 1"], ["acc2", "Aksesoris 2"]];
const WEARABLE = ["weapon", "head", "mid", "low", "armor", "shield", "garment", "shoes", "acc"];
// costumes: worn over the equipment for looks only. Top / Mid / Low replace the headgear you see, Body replaces the job outfit.
const COSTUME_SLOTS = [["head", "Kostum Atas", "Costume Top"], ["mid", "Kostum Tengah", "Costume Mid"], ["low", "Kostum Bawah", "Costume Low"], ["body", "Kostum Badan", "Costume Body"]];
// inventory tabs and sorting
const INV_TABS = [["use", "Habis Pakai", "Consumables"], ["equip", "Perlengkapan", "Equipment"], ["misc", "Lain-lain", "Misc"]];
const INV_TAB_OF = it => ["heal", "use"].includes(it.type) ? "use" : [...WEARABLE, "costume"].includes(it.type) ? "equip" : "misc";
const INV_SORTS = [["none", "Urutan masuk", "As picked up"], ["type", "Jenis", "Type"], ["rarity", "Kelangkaan", "Rarity"]];
const TYPE_ORDER = ["heal", "use", "weapon", "shield", "armor", "garment", "shoes", "head", "mid", "low", "acc", "costume", "card", "egg", "etc"];
const RARITY_ORDER = ["legendary", "epic", "rare", "uncommon", "common"];
let invTab = "use", eqTab = "equip";
function sortInv(ids) {
  const by = P.invSort || "none";
  if (by === "none") return ids;
  const name = i => ITEMS[i].name, t = i => { const k = TYPE_ORDER.indexOf(ITEMS[i].type); return k < 0 ? 99 : k; }, r = i => RARITY_ORDER.indexOf(rarityOf(i));
  const lv = i => -(ITEMS[i].reqLv || 0);
  const cr = i => ["heal", "use"].includes(ITEMS[i].type) ? consumableRank(ITEMS[i], baseOf(i)) : 0;
  return [...ids].sort((a, b) => by === "type" ? cr(a) - cr(b) || t(a) - t(b) || lv(a) - lv(b) || name(a).localeCompare(name(b))
                                               : r(a) - r(b) || t(a) - t(b) || name(a).localeCompare(name(b)));
}

// =====================================================================
// world: maps, entities
// =====================================================================
let world = new THREE.Group();
scene.add(world);
let ground = null;
let obstacles = [];        // {x, z, r}
let entities = [];         // monsters, npcs, loot, portals
let bounds = { x: 30, z: 30 };
let mapId = null;

const groundPlane = (w, d, color) => E.groundPlane(w, d, color);
// solid fence: a row of small collision circles along its length
function addFence(x, z, len, rotY = 0) {
  const f = E.fence(len);
  f.position.set(x, 0, z); f.rotation.y = rotY;
  world.add(f);
  const ca = Math.cos(rotY), sa = Math.sin(rotY);
  for (let t = -len / 2; t <= len / 2 + 0.01; t += 0.5) obstacles.push({ x: x + t * ca, z: z - t * sa, r: 0.3 });
}
// scatter bushes, stumps and moss where free(x, z) allows, then grass and flowers
function decorate(area, free, n) {
  for (let i = 0; i < n.bush; i++) { const [x, z] = freeSpot(area, free, 1.2); addObstacle(E.bush(rand(0.8, 1.3)), x, z, 0.7); }
  for (let i = 0; i < n.stump; i++) { const [x, z] = freeSpot(area, free, 0.8); addObstacle(E.stump(rand(0.8, 1.2)), x, z, 0.45); }
  for (let i = 0; i < n.moss; i++) { const [x, z] = freeSpot(area, free, 0.5); addObstacle(E.mossPatch(rand(0.8, 1.8)), x, z, 0); }
  const gc = E.groundCover(area, n.grass, (x, z) => free(x, z) && !blocked(x, z, 0.2));
  gc.userData.detail = "cover"; gc.visible = DETAIL.cover; world.add(gc);
}
// map details you walk through (they never block anyone): they can be switched off in Settings to make the game lighter
const DETAIL_KEY = "ln-detail";
const DETAIL = (() => { try { return { cover: true, props: true, ...JSON.parse(localStorage.getItem(DETAIL_KEY) || "{}") }; } catch { return { cover: true, props: true }; } })();
function applyDetail() { world.traverse(o => { const d = o.userData.detail; if (d) o.visible = !!DETAIL[d]; }); }
function freeSpot(area, free, r) {
  for (let i = 0; i < 40; i++) {
    const x = rand(-area.x, area.x), z = rand(-area.z, area.z);
    if (free(x, z) && !blocked(x, z, r)) return [x, z];
  }
  return [area.x, area.z];
}
// What blocks walking: fences, trees, walls (buildings, dungeon walls), pillars, and carts, boats, wells, piers and furniture. Everything else on the ground
// (rocks, bushes, stumps, lamps, gravestones) is walked through by players and monsters alike,
// so nothing gets stuck on it; those still count when placing things on the map (pass: true).
function addObstacle(obj, x, z, r, rotY = 0) {
  if (obj.build) return addPiece(obj, x, z, rotY || ((x * 12.9898 + z * 78.233) % 6.283), false, r);
  obj.position.set(x, 0, z);
  obj.rotation.y = rotY;
  if (!obj.userData.block) { obj.userData.detail = "props"; obj.visible = DETAIL.props; }
  world.add(obj);
  if (r) obstacles.push({ x, z, r, pass: !obj.userData.block });
  return obj;
}

// ---------- shared models: trees, palms, rocks, bamboo and border shops ----------
// maps.js hands over "pieces" ({ key, build, s, sy }) instead of finished models. A few variants of each key are
// built once and kept between maps, and every copy on the map is drawn through one BatchedMesh per material
// (one draw call each, still culled per copy). Settings can switch this off to compare (every copy its own model).
const PIECE_KEY = "ln-pieces";
let PIECES_ON = (() => { try { return localStorage.getItem(PIECE_KEY) !== "off"; } catch { return true; } })();
const PIECE_VARIANTS = new Map();
let pieceQueue = [];
const strHash = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; };
function pieceVariants(piece, lo) {
  const k = piece.key + (lo ? ":lo" : ""), n = piece.key.startsWith("toko") ? 1 : lo ? 3 : 4;
  let v = PIECE_VARIANTS.get(k);
  if (!v) {
    const keep = E.getSeed(); v = [];
    for (let i = 0; i < n; i++) { E.reseed(strHash(k) + i * 131); const o = piece.build(lo); o.updateMatrixWorld(true); v.push(o); }
    E.setSeed(keep); PIECE_VARIANTS.set(k, v);
  }
  return v;
}
function addPiece(piece, x, z, rot = 0, lo = false, r = 0, solid = null) {
  let o;
  if (!PIECES_ON) {                                          // the old way: a model of its own for every copy
    o = piece.build(false); o.scale.set(piece.s, piece.s * (piece.sy || 1), piece.s);
    if (solid) addSolid(o, x, z, solid[0], solid[1], rot);
    else { addObstacle(o, x, z, r, rot); }
    return o;
  }
  const v = pieceVariants(piece, lo);
  o = v[Math.abs(Math.floor(x * 7.31 + z * 3.17)) % v.length];
  pieceQueue.push({ o, x, z, rot, s: piece.s, sy: piece.sy || 1 });
  if (solid) addSolid(new THREE.Object3D(), x, z, solid[0], solid[1], rot);
  else if (r) obstacles.push({ x, z, r, pass: !o.userData.block });
  return o;
}
const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _pv = new THREE.Vector3(), _ps = new THREE.Vector3();
function flushPieces() {
  if (!pieceQueue.length) return;
  const groups = new Map();
  for (const it of pieceQueue) {
    _pm.compose(_pv.set(it.x, 0, it.z), _pq.setFromEuler(_pe.set(0, it.rot, 0)), _ps.set(it.s, it.s * it.sy, it.s));
    const block = !!it.o.userData.block;
    it.o.traverse(m => {
      if (!m.isMesh) return;
      const key = m.material.uuid + (block ? "b" : "p") + (m.castShadow ? "s" : "");
      let g = groups.get(key);
      if (!g) groups.set(key, g = { mat: m.material, block, cast: m.castShadow, items: [] });
      g.items.push({ geo: m.geometry, m: _pm.clone().multiply(m.matrixWorld) });
    });
  }
  for (const g of groups.values()) {
    const geos = [...new Set(g.items.map(i => i.geo))];
    let verts = 0, idx = 0;
    for (const ge of geos) { verts += ge.attributes.position.count; idx += ge.index ? ge.index.count : 0; }
    const bm = new THREE.BatchedMesh(g.items.length, verts, idx, g.mat);
    const ids = new Map(geos.map(ge => [ge, bm.addGeometry(ge)]));
    for (const it of g.items) bm.setMatrixAt(bm.addInstance(ids.get(it.geo)), it.m);
    bm.castShadow = g.cast; bm.receiveShadow = true; bm.raycast = () => {};
    bm.userData.batched = true;
    if (!g.block) { bm.userData.detail = "props"; bm.visible = DETAIL.props; }
    world.add(bm);
  }
  pieceQueue = [];
}

// ---------- map building helpers handed to maps.js ----------
// solid building: place it and fill its footprint with collision circles
function addSolid(obj, x, z, w, d, rot = 0) {
  obj.position.set(x, 0, z); obj.rotation.y = rot; world.add(obj);
  const long = Math.max(w, d), short = Math.min(w, d), r = short / 2;
  const along = w >= d ? [Math.cos(rot), -Math.sin(rot)] : [Math.sin(rot), Math.cos(rot)];
  const n = Math.max(1, Math.ceil((long - short) / r) + 1);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : -((long - short) / 2) + i * ((long - short) / (n - 1));
    obstacles.push({ x: x + along[0] * t, z: z + along[1] * t, r: r * 0.95 });     // buildings, carts, boats, wells, piers, furniture: solid
  }
  return obj;
}
let seaMesh = null, torchFlames = [];
const MA = {
  rand,
  setBounds: (x, z) => { bounds = { x, z }; },
  ground: (w, d, tex, tile) => { ground = E.groundPlane(w, d, null, tex, tile); world.add(ground); },
  patch: (mesh, x = 0, z = 0, rot = 0) => { mesh.position.x = x; mesh.position.z = z; mesh.rotation.z = rot; world.add(mesh); },
  add: o => world.add(o),
  obstacle: (o, x, z, r, rot = 0) => addObstacle(o, x, z, r, rot),
  borderPiece: (piece, x, z, rot, lo) => addPiece(piece, x, z, rot, lo, 0),
  solidPiece: (piece, x, z, w, d, rot = 0) => addPiece(piece, x, z, rot, false, 0, [w, d]),
  solid: addSolid,
  fence: addFence,
  freeSpot,
  decorate,
  blocked: (x, z, r) => blocked(x, z, r),
  gate: (x, z, rot) => {
    const g = B.gapura(6); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
    const c = Math.cos(rot), sn = Math.sin(rot);
    for (const s of [-1, 1]) obstacles.push({ x: x + s * 3.9 * c, z: z - s * 3.9 * sn, r: 1.1 });
  },
  portal: (x, z, to, toPos, name, en, color) => addPortal(x, z, to, toPos, name, en, color),
  townNPCs: () => townNPCs(),
  cityNPCs: id => cityNPCs(id),
  roomNPCs: (kind, town, x, z) => roomNPCs(kind, town, x, z),
  ghoibGate: (city, x, z, rot) => ghoibGate(city, x, z, rot),
  area: () => ({ x: bounds.x, z: bounds.z }),
  refiner: (x, z) => addNPC("pande", "Mbah Pande", "Master Smith · Refine", x, z,
    { outfit: "merchant", shirt: "#5a3a22", pants: "#2a2420", skin: "#8f5d3a", hat: "blangkon", hatColor: "#3a2a1a", look: { gender: "m", hair: 0, hairColor: 6, face: 4 } }, () => talkRefiner("Mbah Pande"), 0),
  shopNPCs: () => {
    addNPC("ucok", "Bang Ucok", "Penjual Senjata · Weapon Seller", -4.5, -3.5, { shirt: "#3a3a3e", pants: "#2a2a2a", skin: "#9a6440", hat: "bandana", hatColor: "#b8322a", look: { gender: "m", hair: 10, hairColor: 0, face: 1 }, weapon: "golok" }, talkWeaponSeller, 0);
    addNPC("lilis", "Kak Lilis", "Penjual Baju · Clothing Seller", 4.5, -3.5, { shirt: "#c96a8a", pants: "#3a2a4a", robe: "#8a3a5a", skin: "#e0b48a", look: { gender: "f", hair: 12, hairColor: 2, face: 3 } }, talkClothSeller, 0);
  },
  petNpc: (x, z) => addNPC("rina", "Mbak Rina", "Pet Tamer", x, z,
    { shirt: "#e8a0b4", pants: "#3a5a7a", skin: "#d9a47a", look: { gender: "f", hair: 6, hairColor: 2, face: 2 } }, talkPetNpc, Math.PI),
  masters: () => {
    const order = ["assassin", "rogue", "hero", "knight", "hunter", "bard", "blacksmith", "alchemist", "wizard", "seer", "priest", "monk"];
    order.forEach((job, i) => {
      const J = JOBS[job], T = TRIALS2[job];
      const x = -15 + (i % 6) * 6, z = i < 6 ? -8 : 6;
      const female = ["bard", "alchemist", "seer", "priest"].includes(job);
      const look = { outfit: job, shirt: J.look.shirt, pants: J.look.pants, robe: J.look.robe, sash: J.look.sash, skin: ["#8f5d3a", "#a8724a", "#c98f62"][i % 3],
                     look: { gender: female ? "f" : "m", hair: female ? [6, 3, 1, 8][i % 4] : [0, 4, 5, 1][i % 4], hairColor: [5, 0, 6, 1][i % 4], face: 4 },
                     weapon: ITEMS[J.weapon]?.mesh || { hero: "golok_besar", knight: "pedang_besar", hunter: "busur", rogue: "pisau_kembar", alchemist: "kapak", wizard: "tongkat_sihir", priest: "tongkat_kayu" }[job],
                     hand: ITEMS[J.weapon]?.hand || (job === "hunter" ? "left" : job === "hero" ? "two" : "right"), shield: job === "knight" ? "kite" : null, shieldColor: "#2f5aa0",
                     hat: BASE_ITEMS["hat_" + job]?.hat };
      const talk = job === "seer" ? () => dialog(T.master, "Kartu tidak pernah bohong... (The cards never lie...)",
        [["Ujian Peramal (Seer trial)", () => talkMaster(job)], ["Beli Kartu Polos (Buy cards)", () => openShop("kartu")], ["Tutup (Close)", null]]) : () => talkMaster(job);
      addNPC("master_" + job, T.master, `Guru ${J.name} (${J.en})`, x, z, look, talk, i < 6 ? 0 : Math.PI);
    });
  },
  obstacleCircle: (x, z, r) => obstacles.push({ x, z, r }),
  // a dungeon entrance: its look, a keeper who explains it, and the portal down to floor 1
  entrance: (kind, x, z, style) => {
    const D = DUNGEONS[kind];
    const l = Math.hypot(x, z) || 1, dx = -x / l, dz = -z / l;          // facing the middle of the map
    const bx = x - dx * 3.2, bz = z - dz * 3.2, rot = Math.atan2(dx, dz);
    if (style === "house") {
      addSolid(B.limasan(6, 4.6, "#6a6052", "#3a2e26"), bx - dx * 1.5, bz - dz * 1.5, 6, 4.6, rot);
      addObstacle(B.nisan(0), x + dz * 4, z - dx * 4, 0.5, rot);
    } else if (style === "temple" || style === "pura") {
      const g = B.gapura(5); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
      for (const s of [-1, 1]) obstacles.push({ x: x + s * 3.3 * dz, z: z - s * 3.3 * dx, r: 1.1 });
      for (const s of [-1, 1]) addObstacle(style === "pura" ? B.meru(3) : B.stupa(1.2), bx + s * 5 * dz, bz - s * 5 * dx, 1.2);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = rot + Math.PI + (i - 3) * 0.42;
        addObstacle(E.rock(rand(1.6, 2.4), true), x + Math.sin(a) * 3.2, z + Math.cos(a) * 3.2, 1.4);
      }
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({ color: style === "crater" ? "#3a0a04" : "#05040a" }));
      mouth.rotation.x = -Math.PI / 2; mouth.position.set(x - dx * 0.8, 0.03, z - dz * 0.8); world.add(mouth);
    }
    addObstacle(B.torch(), x + dz * 2.6 + dx, z - dx * 2.6 + dz, 0.3); addObstacle(B.torch(), x - dz * 2.6 + dx, z + dx * 2.6 + dz, 0.3);
    const look = { shirt: "#3a3a2a", pants: "#2a2a22", skin: "#9a6a4a", sash: "#6b4a2a", look: { gender: "m", hair: 5, hairColor: 5, face: 4 } };
    addNPC("keeper_" + kind, D.keeper, D.keeperEn, x + dz * 4 + dx * 2, z - dx * 4 + dz * 2, look, () => talkDungeon(kind), rot);
    addPortal(x, z, kind + "1", [0, D.half - 7], D.name, `${D.en} · Lv ${D.floors[0].lv}`, "#ff6a5a");
  },
  wall: (theme, len) => {
    if (theme === "temple" || theme === "pura" || theme === "grave") return MA.templeWall(len, theme === "pura" ? "#7a5a48" : theme === "grave" ? "#5a564e" : "#857f72");
    if (theme === "house") { const g = B.innerWall(len, 4.4); return g; }
    return B.caveWall(len, 6);
  },
  pool: (x, z, r, color, tex) => {
    const mat = tex === "lava" ? new THREE.MeshBasicMaterial({ color: "#ff6a1a" }) : new THREE.MeshStandardMaterial({ color: color || "#2a7fa0", roughness: 0.2, transparent: true, opacity: 0.85 });
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.userData.noFlash = true;
    if (tex === "lava") { const l = new THREE.PointLight("#ff6a2a", 6, r * 4, 1.6); l.position.set(x, 1.5, z); world.add(l); }
    return m;
  },
  sea: (x, z, w, d) => {
    const t = TEX.water().clone(); t.needsUpdate = true; t.repeat.set(w / 10, d / 10);
    seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.92 }));
    seaMesh.rotation.x = -Math.PI / 2; seaMesh.position.set(x, 0.05, z); world.add(seaMesh);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 }));
    foam.rotation.x = -Math.PI / 2; foam.position.set(x, 0.06, z - d / 2); world.add(foam); seaMesh.userData.foam = foam;
  },
  smoke: (x, y, z) => {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(5, 9), 1), new THREE.MeshStandardMaterial({ color: "#8a827a", transparent: true, opacity: 0.55, flatShading: true }));
      p.position.set(x + rand(-5, 5), y + i * 6, z + rand(-5, 5)); p.userData.smoke = i; g.add(p);
    }
    world.add(g); world.userData.smoke = g;
  },
  templeWall: (len, col = "#857f72") => {
    const b = new E.Builder();
    for (let x = -len / 2; x < len / 2; x += 2) {
      b.add(new THREE.BoxGeometry(2.02, 4.2, 1.4), col, E.M4(x + 1, 2.1, 0), E.jitter(0.12, 0.1));
      b.add(new THREE.BoxGeometry(2.1, 0.35, 1.6), "#7d776a", E.M4(x + 1, 4.3, 0));
      if ((x / 2) % 2 === 0) b.add(new THREE.ConeGeometry(0.5, 0.9, 4), "#7d776a", E.M4(x + 1, 4.9, 0, 0, Math.PI / 4, 0));
    }
    return b.mesh();
  },
  torchLights: (list, col = "#ffa34a") => list.forEach(([x, z]) => { const l = new THREE.PointLight(col, 9, 16, 1.6); l.position.set(x, 2.4, z); world.add(l); }),
};
const MAPS = createMaps(MA);
// language: every name with its English twin
initI18n([
  Object.values(BASE_ITEMS).filter(it => it.type === "card").map(it => [it.name, `${MONSTERS[it.monster]?.en || it.name.slice(6)} Charm`]),
  Object.values(BASE_ITEMS).map(it => [it, (it.en || "").replace(/ \((taming|pet food|light|heavy|mage)\)$/, "")]).filter(([it, en]) => en && !/\d|·|Jimat card|\(|\)/i.test(en) && en.length < 34 && it.type !== "card" && !/^(Belati|Pedang|Tombak|Busur|Kapak|Gada|Tongkat|Cakar|Kecapi|Palu|Knuckle|Kantong Kartu|Golok Besar)$/.test(en)).map(([it, en]) => [it.name, en]),
  Object.values(MONSTERS).map(m => [m.name, m.en]),
  Object.values(JOBS).map(j => [j.name, j.en]),
  Object.values(SKILLS).map(k => [k.name, k.en]),
  Object.values(MAPS).filter(m => m.en).map(m => [m.name.replace(/ \(Run\)$/, ""), m.en.replace(/ ·.*$/, "")]),
  Object.values(DUNGEONS).map(d => [d.name, d.en]),
]);
startI18n();
// ---------- labels ----------
const labelBox = $("labels");
function makeLabel(cls, html) {
  const d = document.createElement("div");
  d.className = "lbl " + cls;
  d.innerHTML = html;
  labelBox.appendChild(d);
  return d;
}

const subLang = t => { const m = /^(.+?) · (.+)$/.exec(t || ""); const L = getLang(); return !m || L === "mix" ? t : L === "en" ? m[2] : m[1]; };
function addNPC(id, name, en, x, z, look, onTalk, rot = 0, wander = 0) {
  const obj = character({ ...look, skinColor: look.skin });
  obj.position.set(x, 0, z);
  obj.rotation.y = rot;
  world.add(obj);
  if (!wander) obstacles.push({ x, z, r: 0.7, pass: true });        // keeps things from being placed on them; walking passes through
  const e = { type: "npc", id, name, en, obj, onTalk, look, height: obj.userData.height + 0.2,
    idle: look.outfit || ["sprawl", "novice", "lean", "pray", "warrior"][[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5], label: makeLabel("npc", `${name}<span class="en">${subLang(en)}</span>`),
              wander: wander ? { home: { x, z }, r: wander, dest: null, wait: rand(1, 3) } : null };
  obj.traverse(o => (o.userData.entity = e));
  entities.push(e);
  return e;
}

// walking through NPCs, monsters and other players is fine, but you never stop on top of one: step to the nearest free spot
const STACK_R = { npc: 0.6, monster: 0.55, pc: 0.55 };
function crowded(x, z) {
  for (const e of entities) {
    const r = STACK_R[e.type];
    if (!r || !e.obj.visible || (e.type === "monster" && e.hp <= 0) || (e.type === "pc" && e.dead)) continue;
    if (Math.hypot(e.obj.position.x - x, e.obj.position.z - z) < r) return true;
  }
  return false;
}
function unstack(me) {
  const x = me.position.x, z = me.position.z;
  if (!crowded(x, z)) return;
  for (let r = 0.7; r <= 2.6; r += 0.3) for (let i = 0; i < 12; i++) {
    const a = me.rotation.y + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6);   // behind you first, then around
    const nx = x + Math.sin(a) * r, nz = z + Math.cos(a) * r;
    if (!crowded(nx, nz) && !moveBlocked(nx, nz, 0.4) && Math.abs(nx) < bounds.x && Math.abs(nz) < bounds.z) { player.dest = { x: nx, z: nz }; return; }
  }
}
function usePortal(t) {
  if (t.to.startsWith("@")) return talkDungeon(t.to.slice(1));
  if (t.to === "#next") return nextFloor();
  if (t.to === "#exit") return finishRun(true);
  loadMap(t.to, t.toPos);
}
function addPortal(x, z, to, toPos, name, en, color) {
  const obj = M.portal();
  if (color) obj.traverse(o => { if (o.material?.color && o.material.transparent) { o.material = o.material.clone(); o.material.color.set(color); } });
  obj.position.set(x, 0, z);
  world.add(obj);
  const e = { type: "portal", obj, to, toPos, name, height: 2.7, label: makeLabel("npc", `${name}<span class="en">${subLang(en)}</span>`) };
  obj.traverse(o => (o.userData.entity = e));
  entities.push(e);
}

function spawnMonster(kind, xr, zr, at = null) {
  const def = MONSTERS[kind];
  const obj = rosterBody(kind, def);
  let x, z, tries = 0;
  if (at) { x = at.x; z = at.z; tries = 99; }
  else
  do { x = rand(xr[0], xr[1]); z = rand(zr[0], zr[1]); tries++; }
  while ((blocked(x, z, 0.6) || (mapId === "sawah" && Math.abs(z) < 2.5 && Math.abs(x) > 50) ||
          (spawnAvoid && Math.hypot(x - spawnAvoid[0], z - spawnAvoid[1]) < (def.boss ? 0 : 11))) && tries < 40);
  if (at) { x = at.x; z = at.z; }
  obj.position.set(x, 0, z);
  obj.rotation.y = rand(0, Math.PI * 2);
  if (!G.outlines) setOutlines(obj);
  world.add(obj);
  const e = {
    type: "monster", kind, def, obj, hp: def.hp, maxHp: def.hp, state: "idle", target: null,
    home: { x, z }, range: [xr, zr], dest: null, wait: rand(1, 4), atkTimer: 0, anim: 0, hurt: 0,
    height: obj.userData.height ? obj.userData.height + 0.25 : 1.35,
    label: makeLabel(def.boss ? "boss" : def.aggressive ? "aggr" : "", `${def.boss ? "★ " : ""}${def.name} <small>Lv${def.lv}</small>${def.en && def.en !== def.name ? `<span class="en">${def.en}</span>` : ""}<div class="mhp"><i style="width:100%"></i></div>`),
  };
  obj.traverse(o => (o.userData.entity = e));
  entities.push(e);
  return e;
}

function dropLoot(x, z, id, qty = 1) {
  const it = ITEMS[id];
  const obj = M.lootDrop(iconURL(baseOf(id), itemKind(id), ITEMS[baseOf(id)]));
  obj.position.set(x + rand(-0.7, 0.7), 0, z + rand(-0.7, 0.7));
  world.add(obj);
  const e = { type: "loot", id, qty, obj, height: 0.7, life: 60, label: makeLabel("item", `${it.name}${qty > 1 ? " x" + qty : ""}`) };
  obj.traverse(o => (o.userData.entity = e));
  entities.push(e);
}

function removeEntity(e) {
  world.remove(e.obj);
  e.label.remove();
  entities = entities.filter(x => x !== e);
  if (player.target === e) player.target = null;
}

function blocked(x, z, r) {                      // for placing things: every obstacle counts
  if (Math.abs(x) > bounds.x || Math.abs(z) > bounds.z) return true;
  return obstacles.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2);
}
function moveBlocked(x, z, r) {                  // for walking: only fences, trees, walls and pillars
  if (Math.abs(x) > bounds.x || Math.abs(z) > bounds.z) return true;
  return obstacles.some(o => !o.pass && (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2);
}

// FPS and draw-call counter (Settings): to compare the same map before and after a change
const STATS_KEY = "ln-stats";
const STATS = { on: (() => { try { return localStorage.getItem(STATS_KEY) === "on"; } catch { return false; } })(), t: 0, n: 0, el: null };
function statsFrame(dt) {
  STATS.t += dt; STATS.n++;
  if (STATS.t < 0.5) return;
  if (!STATS.el) { STATS.el = document.createElement("div"); STATS.el.id = "statsBox";
    STATS.el.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:60;background:#000a;color:#8f8;font:11px/1.35 monospace;padding:4px 7px;border-radius:6px;pointer-events:none;white-space:pre";
    document.body.appendChild(STATS.el); }
  const info = renderer.info.render;
  STATS.el.textContent = `${Math.round(STATS.n / STATS.t)} fps · ${(1000 * STATS.t / STATS.n).toFixed(1)} ms\n${info.calls} draw calls · ${(info.triangles / 1000).toFixed(0)}k tris\nshared models: ${PIECES_ON ? "on" : "off"}`;
  STATS.t = 0; STATS.n = 0;
}
let lastMusicMap = null, stepT = 0, bossMusicT = 0;
function loadMap(id, pos) {
  player.selected = null; selRing = null; fightRing = null;
  entities.forEach(e => e.label.remove());
  entities = [];
  obstacles = [];
  scene.remove(world); world.traverse(o => { if (o.userData.batched) o.dispose(); });
  fx.clear();
  // the map's effects were cleared: give every active buff its glow back
  for (const [id, b] of Object.entries(player.buffs || {})) if (b && typeof b === "object") b.fx = glowFor(id) ? fx.aura(() => player.obj, id === "berkah" ? undefined : SKILLS[id]?.color || "#ffd86b") : null;
  player.action = null;
  world = new THREE.Group();
  scene.add(world);
  seaMesh = null;
  if (!MAPS[id] && MAPS[id + "1"]) id = id + "1";              // saves from before the fields were split
  if (!MAPS[id]) id = "kota";
  if (!pos) pos = MAPS[id].cave || MAPS[id].dungeon ? [0, (DUNGEONS[MAPS[id].cave ? id.replace(/\d+$/, "") : MAPS[id].dungeon]?.half || 26) - 7] : [0, 6];
  if (MAPS[id].dungeon && !P.run) [id, pos] = DUNGEONS[MAPS[id].dungeon].exit;
  mapId = id;
  const m = MAPS[id];
  rng = seeded(id);
  GAME = null; NAV = null;
  pieceQueue = [];
  m.build();
  flushPieces();
  if (LIFE_TOWNS.includes(id)) townLife(id);          // storytellers on their routes, the kids' game
  coverUntilVrm();
  rng = Math.random;
  scene.background.set(m.sky);
  scene.fog.color.set(m.sky);
  const L = m.light || {};
  hemi.intensity = L.hemi ?? 1.25; sun.intensity = L.sun ?? 2.1;
  scene.fog.near = Math.min(L.fog?.[0] ?? 55, G.fog[0]); scene.fog.far = Math.min(L.fog?.[1] ?? 120, G.fog[1]);
  respawnQueue = [];
  spawnAvoid = m.dungeon ? pos : null;
  if (!NET.on) m.spawns.forEach(([kind, count, xr, zr]) => {
    if (MONSTERS[kind].fieldBoss && !fieldBossReady(kind)) return;          // still waiting for its hour
    if (MONSTERS[kind].fieldBoss && P.fieldBoss?.[kind]) delete P.fieldBoss[kind];
    for (let i = 0; i < count; i++) spawnMonster(kind, xr, zr);
  });
  (m.localSpawns || []).forEach(([kind, x, z]) => spawnMonster(kind, null, null, { x, z }));   // trial dummies: always local
  spotEnts = []; guards = []; petEnt = null;
  trialTownSetup(); gangSetup(); spawnPet();
  bossEntity = entities.find(e => e.type === "monster" && e.def.boss) || null;
  floorCleared = false;
  renderRunHud();
  world.add(player.obj);
  player.obj.position.set(pos[0], 0, pos[1]);
  // never arrive inside a tree, rock or wall (old saves, changed maps)
  if (blocked(pos[0], pos[1], 0.6)) {
    outer: for (let r = 1; r < 30; r += 0.75) for (let a = 0; a < Math.PI * 2; a += 0.3) {
      const x = pos[0] + Math.cos(a) * r, z = pos[1] + Math.sin(a) * r;
      if (!blocked(x, z, 0.8)) { player.obj.position.set(x, 0, z); break outer; }
    }
  }
  player.dest = null; player.target = null; player.cast = null; player.support = null;
  $("mapName").textContent = `${m.name} · ${m.en}`;
  if (mapId !== lastMusicMap) { if (lastMusicMap) sfx("portal"); lastMusicMap = mapId; }
  if (!G.outlines) setOutlines(world);
  startMusic(moodFor(id));
  log(`Kamu tiba di ${m.name} (${m.en})${m.lv ? ` · monster Lv ${m.lv}` : ""}.`, "sys");
  if (!m.dungeon) P.map = id;
  save();
  snapMinimap();
  if (NET.on) NET.send({ t: "enter", map: id, x: pos[0], z: pos[1], run: P.run?.runId || null, app: appearance(),
    info: { bounds, obstacles: obstacles.filter(o => !o.pass).map(o => ({ x: +o.x.toFixed(2), z: +o.z.toFixed(2), r: +o.r.toFixed(2) })), spawns: m.local ? [] : m.spawns,
            dungeon: m.dungeon || null, floor: m.floor || 0, last: !!m.last, avoid: m.dungeon ? pos : null } });
}

// =====================================================================
// player entity
// =====================================================================
const player = { obj: null, dest: null, target: null, atkTimer: 0, anim: 0, sitting: false, regenT: 0, spRegenT: 0,
                 cast: null, cooldown: 0, dead: false, label: null, hurt: 0, action: null, combo: 0, buffs: {}, dodge: 0 };

const SELF = { type: "self", get obj() { return player.obj; }, get height() { return player.height; } };
// what other players need to draw you
const appearance = () => ({ cartOff: !!P.cartOff, cart: P.cart || 1, lv: P.baseLv, mount: P.riding || null, look: P.look, dye: P.dye || 0, costume: P.costume || null, cdye: P.cdye || 0, job: P.job, equip: { ...P.equip }, pet: P.petOut ? { k: P.petOut, n: P.pets[P.petOut]?.name } : null });
// seat: height of the saddle top; z: shift so the saddle sits under the rider's hips
const MOUNTS = { kuda_sembrani: { make: kudaSembrani, scale: 1.15, seat: 1.3, z: -0.04 }, macan_siliwangi: { make: macanSiliwangi, scale: 1.35, seat: 1.1, z: -0.08 } };
function charFromApp(app, remote) {
  const job = JOBS[app.job] ? app.job : "novice";
  const L = JOBS[job].look, eq = app.equip || {};
  const HAT = { ikat_kepala: "bandana", caping: "caping", topi_caping: "caping", blangkon: "blangkon", peci: "peci" };
  const hatOf = k => k && (ITEMS[k]?.hat || HAT[baseOf(k)]);
  const C = app.costume || {}, cBody = C.body && ITEMS[C.body];          // costumes are only looks: they cover what is worn
  const head = hatOf(C.head) || hatOf(eq.head) || L.hat;
  const hatColor = baseOf(eq.head || "") === "ikat_kepala" ? "#c0392b" : baseOf(eq.head || "") === "blangkon" ? "#6b4a2a" : L.hatColor || "#c0392b";
  const shirt = eq.armor === "rompi_kulit" ? "#7a5232" : L.shirt;
  const wItem = eq.weapon ? ITEMS[eq.weapon] : null;
  const shield = eq.shield && ITEMS[eq.shield];
  const garment = eq.garment && baseOf(eq.garment);
  const CAPE = { selendang_katun: "#c9b892", selendang_batik: "#8a3a2a", jubah_pendekar: "#2a2a2e", selendang_bidadari: "#f2d0e0", selendang_gajah: "#7a7a80",
                 rambut_rangda: "#f2efe6", bulu_raja_mawas: "#8a4a22", sarung_lusuh: "#8a7a5a" };
  const obj = character({ outfit: cBody?.outfit || job, dye: cBody ? app.cdye || 0 : app.dye || 0, look: app.look || defaultLook("m"), shirt, pants: L.pants, hat: head, hatColor, robe: L.robe,
                          mid: hatOf(C.mid) || hatOf(eq.mid), low: hatOf(C.low) || hatOf(eq.low),
                          shield: shield ? (/rotan|panci|tempurung/.test(baseOf(eq.shield)) ? "round" : "kite") : null, shieldId: shield ? baseOf(eq.shield) : null,
                          shieldColor: shield ? ({ tutup_panci: "#9aa3ad", tameng_rotan: "#a8824e", tameng_kayu_jati: "#7a5232", tameng_besi: "#8a929a",
                                                   tameng_garuda: "#e0b04a", tameng_ksatria: "#2f5aa0", tameng_tempurung: "#4a7a5a" }[baseOf(eq.shield)] || "#7a828a") : null,
                          cape: garment && garment !== "sayap_garuda" ? CAPE[garment] || "#6a4a3a" : null, garment: garment !== "sayap_garuda" ? garment : null, wings: garment === "sayap_garuda",
                          sash: L.sash, mask: L.mask, weapon: eq.weapon && WEAPON_ART[baseOf(eq.weapon)] && !OWN_MESH.has(baseOf(eq.weapon)) ? "art:" + baseOf(eq.weapon) : wItem?.mesh || (eq.weapon && baseOf(eq.weapon)), weaponKind: wItem?.mesh, weaponId: eq.weapon && baseOf(eq.weapon), hand: wItem?.hand || "right",
                          scale: job === "novice" ? 0.9 : 1 });       // Pengangguran (Novice) characters are 10% smaller
  if (L.cart && !app.cartOff) { const c = buildCart(CARTS[cartFor(app.cart, app.lv || 1)]); c.position.set(0, 0, -1.5); obj.add(c); obj.userData.cart = c; }
  if (app.mount) {                                        // Tunggang Arwah (Spirit Ride): the character floats in the air (rig.js)
    obj.userData.spirit = true;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: "#5ab8ff", transparent: true, opacity: 0.3, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; glow.userData.noFlash = true; glow.raycast = () => {}; obj.add(glow); obj.userData.spiritGlow = glow;
  } else if (false && app.mount && MOUNTS[app.mount]) {
    const MT = MOUNTS[app.mount], mob = MT.make({ saddle: true }), k = (MT.scale || 1) / (obj.scale.x || 1);
    mob.scale.setScalar(k); mob.position.set(0, 0, (MT.z || 0) * k);
    mob.traverse(o => { o.userData.mountPart = true; });
    obj.add(mob); obj.userData.mount = { obj: mob, seat: MT.seat * k };
  }
  // the weapon family picks the VRoid character's fighting clips (vrm_avatar.js)
  const wt = wItem?.wtype, wk = eq.weapon && baseOf(eq.weapon);
  obj.userData.wcat = !wItem || wt === "Knuckle" ? "unarmed" : wt === "Belati" ? (wItem.hand === "both" ? "twin" : "dagger") : wt === "Cakar" ? "claw"
    : ["Pedang", "Kapak", "Gada"].includes(wt) ? "1h" : ["Golok Besar", "Palu"].includes(wt) ? "2h" : wt === "Tombak" ? "spear" : wt === "Busur" ? "bow"
    : wt === "Kecapi" ? "instrument" : wt === "Tongkat" ? "staff" : wt === "Kantong Kartu" ? "cards" : /pisau|keris/.test(wk || "") ? "dagger" : "other";
  obj.userData.hasShield = !!eq.shield;
  attachVrm(obj, app, remote);                            // the VRoid character, for accounts that have them (vrm_avatar.js)
  return obj;
}
function buildPlayerModel() {
  if (player.obj) { player.obj.parent?.remove(player.obj); }
  P.look = P.look || defaultLook("m");
  player.obj = charFromApp(appearance());
  player.obj.traverse(o => (o.userData.entity = SELF));
  if (player.label) player.label.remove();
  player.label = makeLabel("me", P.name);
  player.height = player.obj.userData.height + 0.2;
  world.add(player.obj);
  if (NET.on) NET.send({ t: "app", app: appearance() });
}

// =====================================================================
// input
// =====================================================================
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let mouseDown = false, holdTimer = 0, rightDrag = null, hoverEntity = null;

const NPC_TALK = 9;            // a clicked NPC talks from this far away; the player only walks up when further than this
function pick(ev) {
  mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const objs = entities.filter(e => (e.type !== "monster" || e.hp > 0) && e.obj.visible).map(e => e.obj);
  if (player.cast && SKILLS[player.cast].target === "ally") objs.push(player.obj);
  const hit = ray.intersectObjects(objs, true).find(h => Number.isFinite(h.distance));   // a broken mesh can report NaN hits
  if (hit) {
    let o = hit.object;
    while (o && !o.userData.entity) o = o.parent;
    if (o) return { entity: o.userData.entity };
  }
  // missed every mesh: take the nearest character or item on screen within a finger's (or cursor's) reach
  const near = nearestOnScreen(ev.clientX, ev.clientY, ev.pointerType === "tap" || ev.pointerType === "touch" ? 64 : 30);
  if (near) return { entity: near };
  const g = ray.intersectObject(ground)[0];
  return g ? { point: g.point } : {};
}

const _sv = new THREE.Vector3();
function nearestOnScreen(cx, cy, radius) {
  let best = null, bd = radius;
  for (const e of entities) {
    // NPCs are not in this list: talking to one needs a tap or click right on its body
    if (!["monster", "loot", "pc", "chest", "portal"].includes(e.type) || (e.type === "monster" && e.hp <= 0) || !e.obj.visible) continue;
    // test the middle and the feet of the thing, so tall and small targets both work
    for (const f of [0.15, 0.55]) {
      _sv.copy(e.obj.position); _sv.y += (e.height || 1.6) * f;
      _sv.project(camera);
      if (_sv.z > 1) continue;
      const x = (_sv.x + 1) / 2 * innerWidth, y = (1 - _sv.y) / 2 * innerHeight;
      const d = Math.hypot(x - cx, y - cy) - (e.type === "portal" ? 0 : 6);
      if (d < bd) { bd = d; best = e; }
    }
  }
  return best;
}

// ---------- phone buttons: Pick Up (all loot nearby) and Attack (nearest monster) ----------
const pickBtn = document.createElement("button");
pickBtn.id = "pickBtn"; pickBtn.textContent = "Ambil · Pick Up";
const atkBtn = document.createElement("button");
atkBtn.id = "atkBtn"; atkBtn.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 20l4-4M6 14l4 4M9 15L20 4V3h-1L8 14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-id="Serang" data-en="Attack">Serang</span>`;
document.body.append(pickBtn, atkBtn);
const touchUI = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const PICK_R = 3.2;
const lootNear = () => player.obj ? entities.filter(e => e.type === "loot" && distTo(e.obj, player.obj) < PICK_R) : [];
function pickUpNearby() {
  if (!P || player.dead) return;
  const list = lootNear();
  for (const t of list) {
    if (t.netId) NET.send({ t: "pick", id: t.netId });
    else { addItem(t.id, t.qty); log(`Mengambil ${ITEMS[t.id].name}${t.qty > 1 ? " x" + t.qty : ""}.`, "loot"); removeEntity(t); }
  }
  if (list.length) { renderOpenWindows(); renderHotbar(); }
}
// targets you can pick with Attack / Switch: alive monsters you can see on screen, within 3.5x the pick-up radius
const TARGET_R = PICK_R * 7;           // attack + switch-target lock radius (doubled)
const _tv = new THREE.Vector3();
function targetCandidates() {
  if (!player.obj) return [];
  const out = [];
  for (const e of entities) {
    if (e.type !== "monster" || e.hp <= 0 || !e.obj.visible) continue;
    const d = distTo(e.obj, player.obj);
    if (d > TARGET_R) continue;
    _tv.copy(e.obj.position); _tv.y += (e.height || 1.2) * 0.5; _tv.project(camera);
    if (_tv.z > 1 || Math.abs(_tv.x) > 1 || Math.abs(_tv.y) > 1) continue;
    out.push([d, e]);
  }
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
// picking a monster only selects it (a ring under its feet); attacking it is a second step:
// tap it again, press Attack, or use a skill (skills go straight to the selected or fought monster)
const aliveMon = e => (e && e.type === "monster" && e.hp > 0 && entities.includes(e) ? e : null);
function selectTarget(e) {                         // a fight in progress goes on; only the ring moves
  standUp(); player.support = null; player.cast = null;
  player.selected = e;
  if (!aliveMon(player.target)) player.dest = null;
  sfx("open", { gap: 0.1 });
}
// an attack ordered while the stick is held wins: the stick only takes over again once it is moved on
function holdJoy() { if (joy) { joy.hold = true; joy.hx = joy.x; joy.hy = joy.y; } }
function setTarget(e) {                            // attack this monster
  standUp(); player.support = null; player.cast = null; player.pendingSkill = null;
  player.selected = e; player.target = e; player.dest = null; holdJoy();
}
function attackNearest() {
  if (!P || player.dead || !player.obj) return;
  const sel = aliveMon(player.selected), cur = aliveMon(player.target);
  if (sel && sel !== cur) return setTarget(sel);                                // attack the monster with the gold ring
  if (cur) { holdJoy(); return; }                                               // already fighting it
  if (sel) return setTarget(sel);
  const c = targetCandidates();
  if (!c.length) return log("Tidak ada monster di dekatmu. (No monster nearby.)", "sys");
  setTarget(c[0]);
}
function switchTarget() {
  if (!P || player.dead || !player.obj) return;
  const c = targetCandidates();
  if (!c.length) return log("Tidak ada monster di dekatmu. (No monster nearby.)", "sys");
  const now = aliveMon(player.target) || aliveMon(player.selected), cur = now ? c.indexOf(now) : -1;
  const next = c[(cur + 1) % c.length];
  if (aliveMon(player.target)) setTarget(next); else selectTarget(next);        // fighting: keep fighting the next one; otherwise just move the ring
}
const tgtBtn = document.createElement("button");
tgtBtn.id = "tgtBtn"; tgtBtn.className = "phoneBtn";
tgtBtn.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#fff"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg><span data-id="Ganti" data-en="Switch">Ganti</span>`;
document.body.append(tgtBtn);
// the phone buttons' size and place can be changed in Settings (saved on this device)
const BTN = {
  atk: { el: atkBtn, key: "ln-atkbtn", base: 78, icon: 34, font: 12 },
  tgt: { el: tgtBtn, key: "ln-tgtbtn", base: 54, icon: 24, font: 10 },
};
for (const b of Object.values(BTN)) b.cfg = (() => { try { return JSON.parse(localStorage.getItem(b.key)) || {}; } catch { return {}; } })();
let atkCfg = BTN.atk.cfg;                 // kept for the settings sliders
let atkEdit = null;
function applyBtn(id) {
  const b = BTN[id], k = (b.cfg.size || 100) / 100, el = b.el;
  el.style.width = el.style.height = Math.round(b.base * k) + "px";
  el.style.fontSize = Math.round(b.font * k) + "px";
  const svg = el.querySelector("svg"); svg.setAttribute("width", Math.round(b.icon * k)); svg.setAttribute("height", Math.round(b.icon * k));
  if (b.cfg.right != null) { el.style.right = b.cfg.right + "px"; el.style.bottom = b.cfg.bottom + "px"; }
  else if (id === "tgt") {                // not moved yet: sits right above the attack button
    const a = BTN.atk, ak = (a.cfg.size || 100) / 100, aw = Math.round(a.base * ak), tw = Math.round(b.base * k);
    const r = atkBtn.getBoundingClientRect(), shown = r.width > 0;
    const ar = shown ? innerWidth - r.right : a.cfg.right ?? 12, ab = shown ? innerHeight - r.bottom : a.cfg.bottom ?? 72;
    el.style.right = Math.round(ar + (aw - tw) / 2) + "px"; el.style.bottom = Math.round(ab + aw + 10) + "px";
  } else { el.style.right = ""; el.style.bottom = ""; }
}
function applyAtkBtn() { applyBtn("atk"); applyBtn("tgt"); }
function saveBtn(id) { try { localStorage.setItem(BTN[id].key, JSON.stringify(BTN[id].cfg)); } catch {} }
function saveAtk() { saveBtn("atk"); saveBtn("tgt"); }
applyAtkBtn();
function startAtkEdit() {
  document.querySelectorAll(".panel.open").forEach(w => w.classList.remove("open"));
  atkEdit = { bar: document.createElement("div"), drag: null };
  atkEdit.bar.id = "atkEditBar";
  atkEdit.bar.innerHTML = `${bi("Geser tombol Serang dan Ganti ke tempat yang nyaman.", "Drag the Attack and Switch buttons where you like them.", " (", ")")}<button id="atkEditDone">${bi("Selesai", "Done", " (", ")")}</button>`;
  document.body.appendChild(atkEdit.bar);
  atkBtn.classList.add("editing"); tgtBtn.classList.add("editing");
  $("atkEditDone").onclick = () => { atkEdit.bar.remove(); atkEdit = null; atkBtn.classList.remove("editing"); tgtBtn.classList.remove("editing"); saveAtk(); toggleWin("setWin"); };
}
for (const [id, b] of Object.entries(BTN)) {
  b.el.addEventListener("pointermove", ev => {
    if (!atkEdit || atkEdit.drag !== id) return;
    const w = b.el.offsetWidth;
    if (id === "atk" && BTN.tgt.cfg.right == null) {     // keep the switch button with it until it is moved on its own
      BTN.tgt.cfg.right = parseFloat(tgtBtn.style.right); BTN.tgt.cfg.bottom = parseFloat(tgtBtn.style.bottom);
      BTN.tgt.cfg.follow = true;
    }
    const oldR = b.cfg.right ?? parseFloat(b.el.style.right || 12), oldB = b.cfg.bottom ?? parseFloat(b.el.style.bottom || 72);
    b.cfg.right = Math.round(Math.min(innerWidth - w, Math.max(0, innerWidth - ev.clientX - w / 2)));
    b.cfg.bottom = Math.round(Math.min(innerHeight - w, Math.max(0, innerHeight - ev.clientY - w / 2)));
    if (id === "atk" && BTN.tgt.cfg.follow) { BTN.tgt.cfg.right += b.cfg.right - oldR; BTN.tgt.cfg.bottom += b.cfg.bottom - oldB; }
    if (id === "tgt") delete b.cfg.follow;
    applyAtkBtn();
  });
  b.el.addEventListener("pointerup", () => { if (atkEdit) atkEdit.drag = null; });
}
for (const [b, f] of [[pickBtn, pickUpNearby], [atkBtn, attackNearest], [tgtBtn, switchTarget]]) {
  b.addEventListener("pointerdown", ev => {
    ev.stopPropagation(); ev.preventDefault();
    if (atkEdit && (b === atkBtn || b === tgtBtn)) { atkEdit.drag = b === atkBtn ? "atk" : "tgt"; b.setPointerCapture(ev.pointerId); return; }
    f();
  });
  b.addEventListener("contextmenu", ev => ev.preventDefault());
}
function phoneButtonsTick() {
  const on = touchUI && P && player.obj && !document.body.classList.contains("titling");
  atkBtn.style.display = on || atkEdit ? "flex" : "none";
  tgtBtn.style.display = (on && !player.dead) || atkEdit ? "flex" : "none";
  if (BTN.tgt.cfg.right == null && on) applyBtn("tgt");
  pickBtn.style.display = on && !player.dead && lootNear().length ? "block" : "none";
}

canvas.addEventListener("contextmenu", e => e.preventDefault());
// Mouse buttons use mousedown / mouseup: they fire for every button, even while another
// one is held (pointerdown does not), so left and right can be used together.
let lastTouchAt = -1e9;
canvas.addEventListener("pointerdown", ev => { if (ev.pointerType !== "mouse") { lastTouchAt = performance.now(); touchDown(ev); } });
canvas.addEventListener("mousedown", ev => { if (performance.now() - lastTouchAt > 900) onPress(ev); });   // skip the fake mouse event after a tap
addEventListener("mouseup", ev => { if (ev.button === 0) mouseDown = false; if (ev.button === 2) rightDrag = null; });
function onPress(ev) {
  document.activeElement?.blur?.();
  if (!P || player.dead) return;
  if (ev.button === 2) { rightDrag = { x: ev.clientX, y: ev.clientY, yaw: cam.yaw, pitch: cam.pitch }; return; }
  if (ev.button !== 0) return;
  closeDialogIfAny();
  const p = pick(ev);
  if (player.cast) {             // a targeted skill is armed
    const ally = SKILLS[player.cast].target === "ally";
    if (ally && p.entity && ["self", "npc", "monster", "pc"].includes(p.entity.type)) supportOn(player.cast, p.entity);
    else if (!ally && p.entity && p.entity.type === "monster") useSkillOn(player.cast, p.entity);
    else log(ally ? "Klik karakter atau dirimu sendiri. (Click a character or yourself.)" : "Pilih monster sebagai target. (Click a monster.)", "sys");
    player.cast = null; renderHotbar(); return;
  }
  standUp();
  player.support = null;
  if (p.entity && p.entity.type === "self") return;
  if (p.entity && p.entity.type === "pet") { if (p.entity.owner === "me") petMenu(); return; }
  if (p.entity) {
    const e = p.entity;
    if (e.type === "monster") { if (e === player.selected || e === player.target) setTarget(e); else selectTarget(e); }
    else { player.target = e; player.dest = null; }
    return;
  }
  if (p.point) { player.target = null; player.dest = p.point.clone(); mouseDown = true; holdTimer = 0; }
}
const PITCH_MIN = 0.3, PITCH_MAX = 1.45;
const CAM_MAX = 40;
// closest zoom: the whole character fills the screen height. Looking down from above needs a little more room.
const camMin = () => 3.6 + 2.2 * clamp((cam.pitch - 0.3) / 1.15, 0, 1);
// ---------- phones: left half = analog stick, right half = turn the camera, a quick tap = click ----------
const touches = new Map();
let pinch = null, joy = null;
const joyEl = document.createElement("div");
joyEl.id = "joystick"; joyEl.innerHTML = "<i></i>";
document.body.appendChild(joyEl);
function touchDown(ev) {
  if (!P) return;
  const t = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, t0: performance.now(),
              side: ev.clientX < innerWidth / 2 ? "L" : "R", mode: null, yaw: cam.yaw, pitch: cam.pitch };
  touches.set(ev.pointerId, t);
  const right = [...touches.values()].filter(o => o.side === "R");
  if (right.length >= 2) {                         // two fingers on the right: pinch to zoom
    const [a, b] = right;
    a.mode = b.mode = "pinch";
    pinch = { a: a.id, b: b.id, d: Math.hypot(a.x - b.x, a.y - b.y), dist: cam.dist };
  }
}
function touchMove(t, ev) {
  t.x = ev.clientX; t.y = ev.clientY;
  const dx = t.x - t.x0, dy = t.y - t.y0;
  if (!t.mode && Math.hypot(dx, dy) > 12) {
    t.mode = t.side === "L" ? "joy" : "cam";
    if (t.mode === "joy") {
      joy = t; standUp(); player.target = null; player.support = null;
      joyEl.style.left = t.x0 + "px"; joyEl.style.top = t.y0 + "px"; joyEl.style.display = "block";
    } else { t.yaw = cam.yaw; t.pitch = cam.pitch; t.x0 = t.x; t.y0 = t.y; }
  }
  if (t.mode === "joy") {
    const len = Math.hypot(dx, dy), k = Math.min(1, 55 / Math.max(1, len));
    joyEl.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  } else if (t.mode === "cam") {
    cam.yaw = t.yaw - (t.x - t.x0) * 0.009;
    cam.pitch = clamp(t.pitch + (t.y - t.y0) * 0.007, PITCH_MIN, PITCH_MAX);
  } else if (t.mode === "pinch" && pinch) {
    const a = touches.get(pinch.a), b = touches.get(pinch.b);
    if (a && b) cam.dist = clamp(pinch.dist * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), camMin(), CAM_MAX);
  }
}
function touchUp(ev) {
  const t = touches.get(ev.pointerId);
  if (!t) return;
  touches.delete(ev.pointerId);
  if (t.mode === "pinch") pinch = null;
  if (t === joy) { joy = null; joyEl.style.display = "none"; player.dest = null; }
  if (!t.mode && performance.now() - t.t0 < 450 && ev.type === "pointerup") {   // a tap works like a mouse click
    onPress({ clientX: t.x0, clientY: t.y0, button: 0, pointerType: "tap" });
    mouseDown = false;
  }
}
// called every frame: walk where the stick points, relative to the camera
function joyTick() {
  if (!joy || player.dead || !player.obj) return;
  if (joy.hold) { if (Math.hypot(joy.x - joy.hx, joy.y - joy.hy) < 28) return; joy.hold = false; }
  const dx = joy.x - joy.x0, dy = joy.y - joy.y0, len = Math.hypot(dx, dy);
  if (len < 10) { player.dest = null; return; }
  const sx = dx / len, sy = dy / len;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);           // camera forward on the ground
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);            // camera right
  const wx = rx * sx - fx * sy, wz = rz * sx - fz * sy;
  const p = player.obj.position;
  player.dest = new THREE.Vector3(p.x + wx * 2.5, 0, p.z + wz * 2.5);
  player.target = null;
}
// Several fingers at once: phones (iPhones especially) drop the click on a button when another finger is already
// down, holding the stick or turning the camera. So a quick tap on any button, slot or window counts as a click by
// itself, and the browser's own late click that may follow is skipped so nothing fires twice.
const uiTaps = new Map(); let synthAt = -1e9;
const typingEl = el => el.closest?.("input, textarea, select, [contenteditable]");
addEventListener("pointerdown", ev => {
  if (ev.pointerType === "mouse" || ev.target === canvas || typingEl(ev.target)) return;
  uiTaps.set(ev.pointerId, { el: ev.target, x: ev.clientX, y: ev.clientY, t: performance.now() });
}, true);
addEventListener("pointerup", ev => {
  const u = uiTaps.get(ev.pointerId); uiTaps.delete(ev.pointerId);
  if (!u || performance.now() - u.t > 600 || Math.hypot(ev.clientX - u.x, ev.clientY - u.y) > 14 || !u.el.isConnected) return;
  synthAt = performance.now();
  u.el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: ev.clientX, clientY: ev.clientY, detail: 1 }));
}, true);
addEventListener("pointercancel", ev => uiTaps.delete(ev.pointerId), true);
addEventListener("click", ev => { if (ev.isTrusted && performance.now() - synthAt < 800 && !typingEl(ev.target)) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
// iPhones ignore "no zoom" in the page settings: two fingers would zoom the page and cancel the stick
for (const g of ["gesturestart", "gesturechange"]) document.addEventListener(g, ev => ev.preventDefault(), { passive: false });
addEventListener("pointerup", ev => { if (ev.pointerType !== "mouse") touchUp(ev); });
addEventListener("pointercancel", ev => { if (ev.pointerType !== "mouse") touchUp(ev); mouseDown = false; });
addEventListener("pointermove", ev => {
  if (rightDrag) {
    if (P && mouseDown) lastMouse = ev;            // still walking with the left button while turning
    cam.yaw = rightDrag.yaw - (ev.clientX - rightDrag.x) * 0.008;
    cam.pitch = clamp(rightDrag.pitch + (ev.clientY - rightDrag.y) * 0.006, PITCH_MIN, PITCH_MAX);
    return;
  }
  const t = touches.get(ev.pointerId);
  if (t) { touchMove(t, ev); return; }
  if (!P) return;
  if (ev.pointerType !== "touch" || mouseDown) { lastMouse = ev; mouseOnView = ev.target === canvas; }
});
let lastMouse = null, mouseOnView = false, hoverT = 0;
canvas.addEventListener("wheel", ev => { cam.dist = clamp(cam.dist * (ev.deltaY > 0 ? 1.12 : 1 / 1.12), camMin(), CAM_MAX); ev.preventDefault(); }, { passive: false });   // zoom steps shrink as you get closer

// PC keys: I items, C character (status + equipment + skills), Q quests, H help, X sit, W A S D walk, Shift switch target,
// Space attack, 1-9 and 0 the hotbar, ` swaps the primary and secondary hotbar, Z picks up loot nearby
const HOT_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8, Digit0: 9 };
const MOVE_KEYS = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d" };
const kbMove = new Set(); let kbDriving = false;
const typing = () => ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
addEventListener("keydown", ev => {
  if (!P || typing()) return;
  const k = ev.key, code = ev.code;
  if (code in HOT_KEYS && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); const i = HOT_KEYS[code]; if (hotPick) placeHot(i); else useHotbar(i); return; }
  if (ev.altKey) {
    const map = { a: "statWin", e: "invWin", q: "equipWin", s: "skillWin", u: "questWin", h: "helpWin" };
    const w = map[k.toLowerCase()];
    if (w) { ev.preventDefault(); toggleWin(w); }
    return;
  }
  if (k === "Escape") {
    if (hotPick) { cancelHotPick(); return; }
    if (player.cast) { player.cast = null; renderHotbar(); return; }
    if ($("dialog").classList.contains("open")) { closeDialog(); return; }
    document.querySelectorAll(".panel.open").forEach(p => p.classList.remove("open"));
  }
  if (k === "Insert") { ev.preventDefault(); toggleSit(); }
  if (ev.ctrlKey || ev.metaKey) return;
  if (code in MOVE_KEYS) { ev.preventDefault(); if (!kbMove.size) { standUp(); player.target = null; player.support = null; } kbMove.add(MOVE_KEYS[code]); return; }
  if (ev.repeat) return;
  if (code === "KeyI") { ev.preventDefault(); toggleWin("invWin"); }
  else if (code === "KeyC") { ev.preventDefault(); toggleCharWins(); }
  else if (code === "KeyQ") { ev.preventDefault(); toggleWin("questWin"); }
  else if (code === "KeyH") { ev.preventDefault(); toggleWin("helpWin"); }
  else if (code === "KeyX") { ev.preventDefault(); toggleSit(); }
  else if (code === "KeyZ") { ev.preventDefault(); if (lootNear().length) pickUpNearby(); else log("Tidak ada barang di dekatmu. (No loot nearby.)", "sys"); }
  else if (code === "Space") { ev.preventDefault(); attackNearest(); }
  else if (code === "ShiftLeft" || code === "ShiftRight") { ev.preventDefault(); switchTarget(); }
  else if (code === "Backquote") { ev.preventDefault(); swapHotbar(); }
  if (k === "PageUp" || k === "PageDown") { ev.preventDefault(); cam.pitch = clamp(cam.pitch + (k === "PageUp" ? 0.1 : -0.1), PITCH_MIN, PITCH_MAX); }
});
addEventListener("keyup", ev => { if (ev.code in MOVE_KEYS) kbMove.delete(MOVE_KEYS[ev.code]); });
addEventListener("blur", () => kbMove.clear());
// called every frame: W walks where the character faces and the camera swings in behind;
// A / S / D walk left, back and right of the camera, which stays where it is
const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
function kbTick(dt) {
  if (typing()) kbMove.clear();
  if (!kbMove.size || player.dead || !player.obj) { if (kbDriving) { player.dest = null; kbDriving = false; } return; }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const side = (kbMove.has("d") ? 1 : 0) - (kbMove.has("a") ? 1 : 0);
  let wx = 0, wz = 0;
  if (kbMove.has("w") && !kbMove.has("s")) {
    const ry = player.obj.rotation.y;
    wx = Math.sin(ry) + rx * side * 0.8; wz = Math.cos(ry) + rz * side * 0.8;
  } else {
    const back = kbMove.has("s") && !kbMove.has("w") ? 1 : 0;
    wx = rx * side - fx * back; wz = rz * side - fz * back;
  }
  const len = Math.hypot(wx, wz);
  if (len < 0.01) { if (kbDriving) { player.dest = null; kbDriving = false; } return; }
  wx /= len; wz /= len;
  const p = player.obj.position;
  player.dest = new THREE.Vector3(p.x + wx * 2.5, 0, p.z + wz * 2.5);
  player.target = null; kbDriving = true;
  if (kbMove.has("w") && !kbMove.has("s")) cam.yaw += wrapAng(Math.atan2(-wx, -wz) - cam.yaw) * Math.min(1, dt * 3.5);   // camera follows from behind
}
// C: Status on the left, Equipment in the middle, Skills on the right (C again closes all three)
function toggleCharWins() {
  const ids = ["statWin", "equipWin", "skillWin"], ws = ids.map(id => $(id));
  if (ws.every(w => w.classList.contains("open"))) { ws.forEach(w => w.classList.remove("open")); return; }
  ws.forEach((w, i) => { w.classList.add("open"); renderWin(ids[i]); });
  const top = uz(innerHeight < 520 ? 8 : 70) + "px";
  const [a, b, c] = ws.map(w => w.getBoundingClientRect());
  ws.forEach(w => { w.style.right = "auto"; w.style.top = top; });
  ws[0].style.left = uz(8) + "px";
  ws[1].style.left = uz(Math.max(8, (innerWidth - b.width) / 2)) + "px";
  ws[2].style.left = uz(Math.max(8, innerWidth - c.width - 8)) + "px";
}


function toggleSit() {
  if (player.dead) return;
  if (P.riding && !player.sitting) return log("Turun dulu ke tanah untuk duduk. (Land first to sit down.)", "sys");
  player.sitting = !player.sitting;
  player.dest = null; player.target = null;
  log(player.sitting ? "Kamu duduk. (Sitting: faster recovery.)" : "Kamu berdiri. (Standing up.)", "sys");
  syncSitBtn();
}
function standUp() { if (player.sitting) { player.sitting = false; syncSitBtn(); } }
function syncSitBtn() {
  const b = $("sitBtn");
  b.classList.toggle("on", !!player.sitting);
  b.querySelector("span").textContent = player.sitting ? "Berdiri" : "Duduk";
}
$("sitBtn").onclick = () => { if (P) toggleSit(); };
$("logoutBtn").onclick = () => { if (P) logout(); };
document.addEventListener("click", ev => { if (ev.target.closest?.("button")) sfx("click"); }, true);
// fold the minimap away (only the menu buttons stay), tap again to bring it back
function setMapFolded(on) {
  $("mapInfo").classList.toggle("nomap", on);
  $("mapToggle").querySelector("i").textContent = on ? "▾" : "▴";
  try { localStorage.setItem("ln-nomap", on ? "1" : ""); } catch {}
  if (!on && P) snapMinimap();
}
$("mapToggle").onclick = ev => { ev.stopPropagation(); setMapFolded(!$("mapInfo").classList.contains("nomap")); };
try { if (localStorage.getItem("ln-nomap")) setMapFolded(true); } catch {}

// ---------- full screen (also locks phones to landscape where allowed) ----------
const fsEl = document.documentElement;
const canFs = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// iPhone Safari has no full screen for web pages: installing the game to the Home Screen does the same
const standalone = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone;
if (standalone) $("fsBtn").style.display = "none";
else if (!canFs && !/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))) $("fsBtn").style.display = "none";
$("fsBtn").onclick = async () => {
  if (!canFs) return dialog("Layar penuh (Full screen)",
    "iPhone tidak mengizinkan halaman web layar penuh. Pasang game ke layar utama:\n1. Ketuk tombol Bagikan (kotak dengan panah ke atas) di Safari\n2. Pilih \"Tambah ke Layar Utama\" (Add to Home Screen)\n3. Buka Legenda Nusa dari ikon barunya: tampil layar penuh!\n\n(iPhone doesn't allow full screen web pages. Tap Share, then \"Add to Home Screen\", and open the game from the new icon to play full screen.)",
    [["OK", null]]);
  try {
    if (isFs()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      await (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl, { navigationUI: "hide" });
      screen.orientation?.lock?.("landscape").catch(() => {});
    }
  } catch { /* browser said no */ }
};
const syncFs = () => { $("fsBtn").classList.toggle("on", isFs()); $("fsBtn").querySelector("span").textContent = isFs() ? "Keluar" : "Full"; };
document.addEventListener("fullscreenchange", syncFs);
document.addEventListener("webkitfullscreenchange", syncFs);

// =====================================================================
// minimap: a top-down picture of the map taken once, with live dots on top
// =====================================================================
const mini = $("minimap"), miniCtx = mini.getContext("2d");
const miniBg = document.createElement("canvas");
let miniInfo = null, miniT = 0;
function snapMinimap() {
  const bx = bounds.x + 3, bz = bounds.z + 3;
  const W = 256, H = Math.round(256 * bz / bx);
  const oc = new THREE.OrthographicCamera(-bx, bx, bz, -bz, 1, 200);
  oc.position.set(0, 100, 0); oc.up.set(0, 0, -1); oc.lookAt(0, 0, 0);
  const hidden = [];
  for (const e of entities) if (e.type !== "portal" && e.obj.visible) { e.obj.visible = false; hidden.push(e.obj); }
  if (player.obj?.visible) { player.obj.visible = false; hidden.push(player.obj); }
  const fog = scene.fog; scene.fog = null;
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, W / pr, H / pr); renderer.setScissor(0, 0, W / pr, H / pr);
  renderer.render(scene, oc);
  miniBg.width = W; miniBg.height = H;
  const c = miniBg.getContext("2d");
  c.drawImage(renderer.domElement, 0, renderer.domElement.height - H, W, H, 0, 0, W, H);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, size.x, size.y);
  scene.fog = fog;
  hidden.forEach(o => (o.visible = true));
  miniInfo = { bx, bz, W, H };
  const cssW = mini.clientWidth || 200;
  mini.width = cssW * 2; mini.height = Math.round(cssW * 2 * H / W);
  mini.style.height = Math.round(cssW * H / W) + "px";
}
function drawMinimap(dt) {
  if (!miniInfo || !P) return;
  if ((miniT -= dt) > 0) return;
  miniT = 0.12;
  const { bx, bz } = miniInfo, w = mini.width, h = mini.height, c = miniCtx;
  const toX = x => (x + bx) / (2 * bx) * w, toY = z => (z + bz) / (2 * bz) * h;
  c.drawImage(miniBg, 0, 0, w, h);
  c.lineWidth = 2;
  for (const e of entities) {
    const x = toX(e.obj.position.x), y = toY(e.obj.position.z);
    if (e.type === "monster") {
      if (e.hp <= 0 || (player.obj && distTo(e.obj, player.obj) > 24 && !e.def.boss)) continue;
      c.fillStyle = e.def.aggressive ? "#ff3b30" : "#ffb02e";
      c.beginPath(); c.arc(x, y, e === player.target ? 6 : 4, 0, 7); c.fill();
      c.strokeStyle = "#2a1010"; c.stroke();
    } else if (e.type === "npc") {
      c.fillStyle = "#4aa3ff"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.strokeStyle = "#0d2a4a"; c.stroke();
    } else if (e.type === "portal") {
      c.fillStyle = "#c56bff"; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.stroke();
    } else if (e.type === "pc") {
      c.fillStyle = e.party ? "#7dff7a" : "#ffffff"; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.strokeStyle = "#103010"; c.stroke();
    } else if (e.type === "loot") {
      c.fillStyle = "#ffe14d"; c.fillRect(x - 3, y - 3, 6, 6);
    }
  }
  // camera view cone, then the player arrow
  const me = player.obj, px = toX(me.position.x), py = toY(me.position.z);
  const look = cam.yaw + Math.PI;                            // camera looks from yaw toward the player
  c.fillStyle = "rgba(255,255,255,.18)";
  c.beginPath(); c.moveTo(px, py);
  c.arc(px, py, 46, Math.atan2(Math.cos(look), Math.sin(look)) - 0.5, Math.atan2(Math.cos(look), Math.sin(look)) + 0.5);
  c.closePath(); c.fill();
  c.save(); c.translate(px, py); c.rotate(-me.rotation.y + Math.PI);
  c.fillStyle = "#ffffff"; c.strokeStyle = "#10202e"; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
  c.restore();
  if (player.dest) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(toX(player.dest.x), toY(player.dest.z), 5, 0, 7); c.stroke(); }
}
// click / tap the minimap to walk there
mini.addEventListener("pointerdown", ev => {
  if (!P || !miniInfo || player.dead) return;
  ev.stopPropagation();
  const r = mini.getBoundingClientRect();
  const x = (ev.clientX - r.left) / r.width * 2 * miniInfo.bx - miniInfo.bx;
  const z = (ev.clientY - r.top) / r.height * 2 * miniInfo.bz - miniInfo.bz;
  standUp(); player.target = null; player.support = null;
  player.dest = new THREE.Vector3(clamp(x, -bounds.x + 1, bounds.x - 1), 0, clamp(z, -bounds.z + 1, bounds.z - 1));
});

// =====================================================================
// combat
// =====================================================================
const dmgBox = labelBox;
function floatText(pos3, text, cls) {
  if (cls === "heal" && /^\+\d/.test(text)) sfx("heal", { gap: 0.25 });
  const v = pos3.clone().project(camera);
  if (v.z > 1) return;
  const d = document.createElement("div");
  d.className = "dmgnum " + cls;
  d.textContent = text;
  d.style.left = ((v.x + 1) / 2) * innerWidth + rand(-10, 10) + "px";
  d.style.top = ((1 - v.y) / 2) * innerHeight + "px";
  dmgBox.appendChild(d);
  setTimeout(() => d.remove(), 1000);
}
const headPos = e => e.obj.position.clone().add(new THREE.Vector3(0, e.height || 2, 0));

// ---------- one hit landing on a monster ----------
// mult: damage multiplier. opts: { magic, hitBonus, noCrit }
function playerHit(m, mult = 1, opts = {}) {
  if (!m || m.hp <= 0) return false;
  const D = derived();
  const crit = !opts.magic && !opts.noCrit && Math.random() * 100 < D.crit;
  const chance = clamp(80 + D.hit + (opts.hitBonus || 0) - m.def.flee, 5, 95);
  if (!opts.magic && !crit && !opts.neverMiss && Math.random() * 100 > chance) { floatText(headPos(m), "Miss", "miss"); sfx("miss"); return false; }
  let dmg;
  if (opts.magic) dmg = D.matk * rand(0.9, 1.15) * mult * (1 + D.magicPct / 100) - (m.def.mdef || 0) * 0.5;   // magic ignores FLEE
  else {
    dmg = D.atk * rand(0.88, 1.12) * mult;
    if (crit) dmg *= 1.4; else if (!opts.ignoreDef) dmg -= m.def.def;
  }
  if (m.weak > 0) dmg *= 1.15;                                                // stripped gear
  if (m.provoked > 0) dmg *= 1 + 0.03 * (m.provokeLv || 1);                  // provoked: guard down
  const elem = opts.element || (!opts.magic && D.weaponElem) || "Neutral";
  dmg *= 1 + ((D.raceDmg[m.def.race] || 0) + (opts.skill ? D.elemDmg[elem] || 0 : 0)) / 100;   // Jimat cards
  const elMod = ELEMENTS[elem]?.[m.def.element] ?? 1;   // element table from the database
  dmg *= elMod;
  if (m.def.dummy) trialDummyHit(elem, opts);
  if (elMod === 0) { floatText(headPos(m), "Kebal", "miss"); sfx("block"); return false; }
  sfx(crit ? "crit" : opts.magic ? "magichit" : "hit");
  dmg = Math.max(1, Math.round(dmg));
  m.flinch = 0.22;
  hitFlash(m.obj);
  floatText(headPos(m), String(dmg), crit ? "crit" : elMod > 1 ? "crit" : "mine");
  if (crit) slowMo(0.28);
  if (opts.stun) stunMonster(m, opts.stun);
  if (opts.slow) slowMonster(m, opts.slow);
  if (D.poisonPct && !opts.magic && Math.random() * 100 < D.poisonPct) slowMonster(m, 3);
  if (m.def.dummy) return true;
  hurtMonster(m, dmg, crit);
  return true;
}

// crits get a short slow-motion moment
let timeScale = 1, slowT = 0;
function slowMo(sec) { timeScale = 0.3; slowT = sec; }

// ---------- actions: an animation with impact moments ----------
function startAction(pose, dur, impacts = [], extra = {}) {
  const snd = ACTION_SFX[pose];
  pose = ANIM_ASSIGN[P.job]?.[pose] || ANIM_ASSIGN["*"]?.[pose] || pose;     // a new animation from the Animation Studio, if one is set for this job
  if (snd) setTimeout(() => sfx(snd), dur * (snd === "cast" ? 0 : 350));
  if (pose === "draw" || pose === "draw2") setTimeout(() => sfx("arrow"), dur * 700);
  if (NET.on) NET.send({ t: "act", name: pose });
  player.action = { pose, dur, t: 0, impacts: impacts.map(([at, fn]) => ({ at, fn, done: false })), ...extra };
}
const chest = e => e.obj.position.clone().add(new THREE.Vector3(0, (e.height || 2) * 0.55, 0));
const handPos = () => player.obj.position.clone().add(new THREE.Vector3(0, 1.4, 0))
  .add(new THREE.Vector3(Math.sin(player.obj.rotation.y), 0, Math.cos(player.obj.rotation.y)).multiplyScalar(0.6));

// the selection ring under the picked monster: gold when only selected, red while you fight it
let selRing = null, fightRing = null;
function makeRing() {
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: "#ffd86b", transparent: true, opacity: 0.9, depthWrite: false }));
  const m2 = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.62, 40), new THREE.MeshBasicMaterial({ color: "#ffd86b", transparent: true, opacity: 0.55, depthWrite: false }));
  for (const m of [m1, m2]) { m.rotation.x = -Math.PI / 2; m.userData.noFlash = true; g.add(m); }
  g.renderOrder = 2;
  return g;
}
function placeRing(r, e, color) {
  if (!e) { if (r) r.visible = false; return r; }
  r ||= makeRing();
  if (r.parent !== world) world.add(r);
  const size = Math.max(0.8, Math.min(2.6, (e.height || 1.4) * 0.55 * (e.def?.boss ? 1.4 : 1)));
  r.children.forEach(m => m.material.color.set(color));
  r.visible = true;
  r.position.set(e.obj.position.x, 0.05, e.obj.position.z);
  r.scale.setScalar(size * (1 + Math.sin(performance.now() / 260) * 0.05));
  r.rotation.y += 0.01;
  return r;
}
// gold ring: the monster you picked. Red ring: the one you are fighting (one red ring when they are the same)
function selRingTick() {
  if (!aliveMon(player.selected)) player.selected = null;
  const sel = aliveMon(player.selected), fight = aliveMon(player.target);
  selRing = placeRing(selRing, sel && sel !== fight ? sel : null, "#ffd86b");
  fightRing = placeRing(fightRing, fight || null, "#ff5a4a");
}

// normal attack, different for each job
function doAttack(m) {
  player.combatT = 6;
  breakHide();
  const D = derived();
  const dur = Math.min(D.delay * 0.92, 0.7);
  if (D.dblPct && Math.random() * 100 < D.dblPct) setTimeout(() => { if (m.hp > 0) { playerHit(m, 1); } }, dur * 650);
  const st = styleOf(P.job, P.equip.weapon);
  // passive procs: the Hunter's hawk, the Pesilat triple attack
  const hawkLv = P.job === "hunter" && P.skills.serangan_elang;
  if (hawkLv && Math.random() * 100 < 1 + hawkLv + (P.skills.ikatan_elang || 0) + P.luk / 10) setTimeout(() => m.hp > 0 && genericArea("serangan_elang", Math.max(1, hawkLv), m, true), 350);
  const triLv = P.skills.pukulan_tiga_rangkai;
  if (triLv && st === "fist" && Math.random() * 100 < 3 + triLv * 1.5) {
    floatText(headPos(player).add(new THREE.Vector3(0, 0.4, 0)), "Tiga Rangkai!", "lvl");
    startAction("punch3", Math.max(dur, 0.75), [[0.2, () => playerHit(m, 1)], [0.55, () => playerHit(m, 1)], [0.9, () => { if (playerHit(m, 1.3)) shake(0.12); }]]);
    return;
  }
  switch (st) {
    case "claw":                                       // Jagal: both claws rake across
      startAction("clawswipe", dur, [[0.3, () => { if (playerHit(m, 0.6)) fx.slashArc(player.obj, 1, "#d070ff", 1.1); }], [0.5, () => { if (playerHit(m, 0.6)) fx.slashArc(player.obj, -1, "#d070ff", 1.1); }]]);
      break;
    case "spear":                                      // Jawara / Ksatria with a spear: long thrust
      startAction("spearthrust", Math.max(dur, 0.5), [[0.4, () => playerHit(m, 1.1)]]);
      break;
    case "knight": {                                   // Ksatria: slash, then a shield shove every third hit
      const step = player.combo++ % 3;
      startAction(step === 2 ? "shieldbash" : "knightslash", dur, [[0.42, () => { if (playerHit(m, step === 2 ? 1.15 : 1) && step < 2) fx.slashArc(player.obj, 1, "#fff2a0"); }]]);
      break;
    }
    case "lute":                                       // Pengelana: a strummed note flies at the target
      startAction("strum", Math.max(dur, 0.5), [[0.4, () => fx.projectile(handPos(), m, "note", 16, () => playerHit(m, 1))]]);
      break;
    case "hammer":                                     // Juragan: big overhead smash
      startAction("hammer", Math.max(dur, 0.6), [[0.62, () => { if (playerHit(m, 1.2)) { shake(0.09); fx.dust(m.obj.position); } }]]);
      break;
    case "cards":                                      // Peramal: throw a card
      startAction("cardthrow", Math.max(dur, 0.45), [[0.35, () => fx.projectile(handPos(), m, "card", 22, () => playerHit(m, 1))]]);
      break;
    case "fist": {                                     // Pesilat: jab, hook, kick
      const step = player.combo++ % 3;
      startAction(["punch", "hook", "kick"][step], dur, [[0.4, () => { if (playerHit(m, step === 2 ? 1.2 : 0.9) && step === 2) shake(0.08); }]]);
      break;
    }
    case "melee": {                                    // Pendekar: slash, backslash, stab
      const step = player.combo++ % 3;
      const pose = ["slash1", "slash2", "stab"][step];
      startAction(pose, dur, [[0.45, () => {
        if (playerHit(m, step === 2 ? 1.2 : 1)) { if (step < 2) fx.slashArc(player.obj, step === 0 ? 1 : -1); }
      }]]);
      break;
    }
    case "magic":                                      // Dukun: palm thrust fires a spirit orb
      startAction("thrust", dur, [[0.4, () => fx.projectile(handPos(), m, "orb", 14, () => playerHit(m, 1))]]);
      break;
    case "bow":                                        // Pemburu: draw, release, step back
      startAction("draw", Math.max(dur, 0.5), [[0.72, () => fx.projectile(handPos(), m, "arrow", 26, () => playerHit(m, 1))]],
        { after: () => stepBack(m, 0.5) });
      break;
    case "twin":                                       // Maling: two quick stabs
      startAction("doublestab", dur, [[0.25, () => playerHit(m, 0.62)], [0.75, () => playerHit(m, 0.62)]]);
      break;
    case "staff":                                      // Tabib: overhead staff strike
      startAction("overhead", dur, [[0.55, () => playerHit(m, 1)]]);
      break;
    case "great": {                                    // great sword: overhead cleave, then a wide sweep
      const step = player.combo++ % 2;
      startAction(step ? "greatsweep" : "greatslash", Math.max(dur, 0.6), [[step ? 0.42 : 0.47, () => {
        if (playerHit(m, step ? 1.05 : 1.15)) { fx.slashArc(player.obj, step ? -1 : 1, "#ffe9b0", 1.7); shake(0.06); }
      }]]);
      break;
    }
    case "heavy":                                      // Saudagar: heavy two-handed swing
      startAction("heavy", Math.max(dur, 0.55), [[0.62, () => { if (playerHit(m, 1.1)) shake(0.075); }]]);
      break;
    default:                                           // Pengangguran
      startAction("swing", dur, [[0.5, () => playerHit(m, 1)]]);
  }
}

// skills that need a target
function doSkill(id, lv, m) {
  const sk = SKILLS[id];
  if (sk.kind) return genericTarget(id, lv, m);
  P.sp -= sk.sp(lv);
  updateHud();
  floatText(headPos(player).add(new THREE.Vector3(0, 0.4, 0)), sk.name + "!", "lvl");
  const me = player.obj;
  if (id === "bash") startAction("swing", 0.5, [[0.5, () => playerHit(m, 1 + 0.3 * lv, { hitBonus: 5 * lv })]]);
  else if (id === "tebasan_kilat") {
    // leap from where you stand to right in front of the target
    const from = me.position.clone();
    const dir = m.obj.position.clone().sub(from); dir.y = 0;
    const to = from.clone().add(dir.clone().setLength(Math.max(0, dir.length() - 1.2)));
    startAction("jumpslash", 0.75, [[0.72, () => { fx.dust(me.position); shake(0.2); if (playerHit(m, 1.5 + 0.3 * lv)) fx.slashArc(me, 1, "#ffe066", 1.6); }]],
      { move: { from, to, height: 1.8, until: 0.65 } });
  } else if (id === "bola_api") {
    const n = Math.min(3, lv);
    const cast = 0.9;
    fx.runeCircle(me, cast + 0.2, "#ff8a3d");
    startAction("cast", cast, [], { after: () => {
      for (let i = 0; i < n; i++) fx.fireball(m, i * 0.22, () => { sfx("fire", { gap: 0.1 }); playerHit(m, 1 + 0.2 * lv, { magic: true, element: "Fire" }); });
    } });
  } else if (id === "panah_ganda") {
    const shot = () => fx.projectile(handPos(), m, "arrow", 30, () => playerHit(m, 1 + 0.1 * lv));
    startAction("draw2", 0.6, [[0.3, shot], [0.8, shot]]);
  } else if (id === "rampas") {
    const from = me.position.clone();
    const dir = m.obj.position.clone().sub(from); dir.y = 0;
    const to = from.clone().add(dir.clone().setLength(Math.max(0, dir.length() - 0.9)));
    startAction("dash", 0.55, [[0.45, () => steal(m, lv)]], { move: { from, to, height: 0, until: 0.4, back: true } });
  }
}

// skills without a target (start straight away)
function doSelfSkill(id, lv) {
  const sk = SKILLS[id];
  if (P.sp < sk.sp(lv)) return log("SP tidak cukup. (Not enough SP.)", "sys");
  if (player.action) return;
  P.sp -= sk.sp(lv);
  updateHud();
  floatText(headPos(player).add(new THREE.Vector3(0, 0.4, 0)), sk.name + "!", "lvl");
  const me = player.obj;
  if (id === "penyembuhan") {
    startAction("pray", 0.8, [[0.45, () => {
      const amt = Math.floor((P.baseLv + derived().matk) / 8) * (4 + 8 * lv);
      P.hp = Math.min(derived().maxHp, P.hp + amt);
      floatText(headPos(player), "+" + amt, "heal");
      fx.sparkles(me, "#6dff8a");
      updateHud();
    }]]);
  } else if (id === "berkah") {
    startAction("pray", 0.8, [[0.45, () => {
      if (player.buffs.berkah) player.buffs.berkah.fx.stop();
      player.buffs.berkah = { lv, t: 60 + lv * 20, fx: fx.aura(() => player.obj) };
      fx.sparkles(me, "#ffd86b", 22, 1.3);
      log(`Berkah aktif: STR, DEX, INT +${lv}.`, "sys");
      updateHud(); renderOpenWindows();
    }]]);
  } else if (id === "lemparan_gerobak") {
    fx.whirl(me);
    startAction("spin", 0.7, [[0.55, () => {
      shake(0.2);
      let n = 0;
      entities.forEach(e => {
        if (e.type === "monster" && e.hp > 0 && distTo(e.obj, me) < 3.6) { playerHit(e, 1.5 + 0.5 * lv, { noCrit: true }); n++; }
      });
      if (!n) floatText(headPos(player), "Miss", "miss");
    }]], { spin: true });
  }
}

function steal(m, lv) {
  if (m.hp <= 0) return;
  if (m.stolen) { floatText(headPos(m), "Kosong!", "miss"); return; }
  const chance = 10 + lv * 6 + P.dex - m.def.dex;
  if (Math.random() * 100 < chance) {
    m.stolen = true;
    const pool = m.def.drops.map(([id]) => id);
    const id = pool[Math.floor(Math.random() * pool.length)];
    addItem(id);
    floatText(headPos(m), "Dapat!", "heal");
    trialProgress("steal");
    log(`Rampas berhasil: ${ITEMS[id].name}!`, "loot");
    renderOpenWindows(); renderHotbar();
  } else floatText(headPos(m), "Gagal", "miss");
  m.target = "player"; m.state = "chase";
}

function stepBack(m, d) {
  if (!m || m.hp <= 0) return;
  const me = player.obj;
  const dir = me.position.clone().sub(m.obj.position); dir.y = 0;
  if (dir.length() < 0.01) return;
  const to = me.position.clone().add(dir.setLength(d));
  if (!moveBlocked(to.x, to.z, 0.45)) player.nudge = { from: me.position.clone(), to, t: 0, dur: 0.18 };
}

// small camera shake for heavy hits
let shakeT = 0;
function shake(sec) { shakeT = Math.max(shakeT, sec); }

function monsterAnim(m) {
  if (m.obj.userData.rig) m.action = { name: m.def.model === "tuyul" ? "punch" : m.def.model === "preman" ? "swing" : "punch", t: 0, dur: 0.5 };
  else swing(m.obj);
}
function monsterAttack(m) {
  const D = derived();
  monsterAnim(m);
  const chance = clamp(80 + m.def.hit - D.flee, 5, 95);
  if (Math.random() * 100 > chance) {
    floatText(headPos(player), "Miss", "miss"); sfx("miss");
    if (P.job === "thief") { player.dodge = 0.3; player.dodgeDir = Math.random() < 0.5 ? -1 : 1; fx.afterimage(player.obj); }
    return;
  }
  if (m.def.dummy) return;
  if (D.block && Math.random() * 100 < D.block) { floatText(headPos(player), "Blok!", "miss"); sfx("block"); fx.sparkles(player.obj, "#bcd0ff", 8, 0.4); return; }
  let dmg = randi(m.def.atk[0], m.def.atk[1]) * (m.weak > 0 ? 0.75 : 1) * (m.provoked > 0 ? 1.02 + 0.03 * (m.provokeLv || 1) : 1) - D.def - D.softDef * 0.5;
  dmg *= ELEMENTS[m.def.element || "Neutral"]?.[D.armorElem || "Neutral"] ?? 1;              // armor element from Jimat cards
  dmg *= 1 - Math.min(80, (D.resist[m.def.element] || 0) + (D.raceRes[m.def.race] || 0)) / 100;
  dmg = Math.max(1, Math.round(dmg));
  const sh = player.buffs.selubung_cahaya;
  if (sh?.bonus?.shield > 0) {                                                            // Selubung Cahaya soaks the hit
    const soak = Math.min(sh.bonus.shield, dmg); sh.bonus.shield -= soak; dmg -= soak;
    if (sh.bonus.shield <= 0) endBuff("selubung_cahaya");
    if (!dmg) { floatText(headPos(player), "Perisai", "miss"); return; }
  }
  if (D.reflect && !m.def.ranged) { const r = Math.ceil(dmg * D.reflect / 100); if (m.netId || m.hp > r) hurtMonster(m, r, false); }
  if (player.immortal) { floatText(headPos(player), "0", "miss"); return; }      // /immortal
  if (m.def.sparring && P.hp - dmg <= 0) { sparLost(m); return; }
  P.hp -= dmg;
  player.combatT = 6;
  if (!player.buffs?.kuda_kuda) { player.hurt = 0.25; player.flinch = 0.2; }       // Kuda-kuda Teguh: no stagger
  hitFlash(player.obj);
  standUp();
  floatText(headPos(player), String(dmg), "taken"); sfx("hurt");
  if (P.hp <= 0) die();
  updateHud();
}

function killMonster(m) {
  m.hp = 0;
  m.state = "dead";
  m.deadT = 1.3;
  m.fallDir = Math.random() < 0.5 ? 1 : -1;
  const d = m.def;
  sfx(d.boss || d.mini ? "bossdie" : "die");
  if (d.sparring) { removeEntity(m); sparWon(m); return; }
  if (d.fieldBoss && !MAPS[mapId].dungeon) { (P.fieldBoss ||= {})[m.kind] = Date.now() + FIELD_BOSS_MS; log(`${d.name} kalah! Muncul lagi dalam 1 jam. (Back in 1 hour.)`, "sys"); }
  trialProgress("kill", m.kind);
  log(`${d.name} dikalahkan! +${d.exp} Base EXP, +${d.jexp} Job EXP`, "dmg");
  gainExp(d.exp, d.jexp);
  const z = randi(d.zeny[0], d.zeny[1]);
  P.zeny += z;
  log(`+${z} r`, "loot");
  const dropMul = 1 + derived().dropPct / 100;
  d.drops.forEach(([id, ch]) => { if (Math.random() < ch * dropMul) dropLoot(m.obj.position.x, m.obj.position.z, id); });
  (m.looted || []).forEach(id => dropLoot(m.obj.position.x, m.obj.position.z, id));
  P.kills++;
  Object.entries(P.quests).forEach(([qid, q]) => {
    if (!q.done && QUESTS[qid].target === m.kind && q.kills < QUESTS[qid].count) {
      q.kills++;
      log(`Misi "${QUESTS[qid].name}": ${q.kills}/${QUESTS[qid].count}`, "sys");
      if (q.kills >= QUESTS[qid].count) log(`Misi selesai! Lapor ke ${QUESTS[qid].giver}. (Quest complete, report back.)`, "sys");
    }
  });
  if (player.target === m) player.target = null;
  if (m.slamRing) { world.remove(...m.slamRing); m.slamRing = null; }
  if (MAPS[mapId].dungeon) { if (P.run) P.run.kills++; setTimeout(checkFloorClear, 400); }
  else if (!d.fieldBoss && !d.dummy) respawnQueue.push({ kind: m.kind, xr: m.range[0], zr: m.range[1], t: rand(d.respawn?.[0] || 12, d.respawn?.[1] || 22) });
  updateHud();
  renderOpenWindows();
}
let respawnQueue = [];
let spawnAvoid = null, envT = 0, runHudT = 0, bossEntity = null, floorCleared = false;

function gainExp(b, j) {
  P.bexp += b;
  while (P.bexp >= baseExpNeed(P.baseLv) && P.baseLv < 99) {
    P.bexp -= baseExpNeed(P.baseLv);
    P.baseLv++;
    const pts = Math.floor(P.baseLv / 5) + 3;
    P.statPts += pts;
    const D = derived();
    P.hp = D.maxHp; P.sp = D.maxSp;
    floatText(headPos(player), "LEVEL UP!", "lvl"); sfx("levelup");
    log(`Base Level naik ke ${P.baseLv}! +${pts} status points.`, "sys");
    cartLevelCheck(P.baseLv - 1);
  }
  if (P.jobLv < jobMax()) {
    P.jexp += j;
    while (P.jobLv < jobMax() && P.jexp >= jobExpNeed(P.jobLv)) {
      P.jexp -= jobExpNeed(P.jobLv);
      P.jobLv++;
      P.skillPts++;
      floatText(headPos(player).add(new THREE.Vector3(0, 0.5, 0)), "JOB UP!", "lvl"); sfx("jobup");
      log(`Job Level naik ke ${P.jobLv}! +1 skill point.`, "sys");
      if (P.job === "novice" && P.jobLv === JOB_MAX) log("Job Level 10! Temui Guru Silat di kota untuk ganti job. (Visit the Silat Master to change job.)", "sys");
    }
  } else P.jexp = 0;
}

function die() {
  if (player.immortal) { P.hp = derived().maxHp; updateHud(); return; }
  P.hp = 0;
  player.dead = true;
  player.target = null; player.dest = null;
  P.deaths++;
  entities.forEach(e => { if (e.type === "monster" && e.target === "player") { e.target = null; e.state = "idle"; } });
  log("Kamu pingsan! (You fainted.)", "dmg");
  // Ragnarok style: everyone but the Pengangguran (Novice) loses 1% of the Base EXP needed for the next level
  let lossTxt;
  if (P.job === "novice") lossTxt = "Pengangguran tidak kehilangan EXP.\n(Novices do not lose EXP.)";
  else {
    const loss = Math.min(P.bexp, Math.floor(baseExpNeed(P.baseLv) * 0.01));
    P.bexp -= loss;
    lossTxt = `Kamu kehilangan ${fmt(loss)} Base EXP.\n(You lost ${fmt(loss)} Base EXP.)`;
    log(`-${fmt(loss)} Base EXP`, "dmg");
  }
  updateHud();
  reviveAt = 0;
  deathDialog(lossTxt);
}
// after fainting: go back to town now, or wait 90 seconds and get up on the same spot
const REVIVE_WAIT = 90;
let reviveAt = 0, reviveTimer = null;
function deathDialog(lossTxt) {
  if (!player.dead) return;
  const left = reviveAt ? Math.max(0, Math.ceil((reviveAt - performance.now()) / 1000)) : 0;
  const text = `Kamu pingsan...\nYou fainted.\n${lossTxt}` + (reviveAt ? `\n\nBangkit di sini dalam ${left} detik...\n(Getting up here in ${left} s...)` : "");
  dialog("Legenda Nusa", text, [
    ["Kembali ke kota (Return to town)", () => {
      stopRevive();
      player.dead = false;
      const D = derived();
      P.hp = Math.ceil(D.maxHp / 2); P.sp = Math.ceil(D.maxSp / 2);
      player.obj.rotation.x = 0;
      if (P.run) { log("Run gagal. (Run failed.)", "dmg"); P.run = null; renderRunHud(); }
      goHome();
      updateHud();
    }],
    reviveAt ? [`Menunggu ${left} detik... (Waiting ${left} s)`, () => deathDialog(lossTxt)]
             : [`Bangkit di sini, tunggu ${REVIVE_WAIT} detik (Get up here, wait ${REVIVE_WAIT} s)`, () => {
                 reviveAt = performance.now() + REVIVE_WAIT * 1000;
                 clearInterval(reviveTimer);
                 reviveTimer = setInterval(() => {
                   if (!player.dead) return stopRevive();
                   if (performance.now() >= reviveAt) { stopRevive(); reviveHere(); return; }
                   deathDialog(lossTxt);
                 }, 1000);
                 deathDialog(lossTxt);
               }],
  ]);
}
function stopRevive() { clearInterval(reviveTimer); reviveTimer = null; reviveAt = 0; }
function reviveHere() {
  closeDialog();
  player.dead = false;
  const D = derived();
  P.hp = Math.ceil(D.maxHp / 2); P.sp = Math.ceil(D.maxSp / 2);
  player.obj.rotation.x = 0;
  player.safeT = 5;                                   // a few seconds before monsters notice you again
  entities.forEach(e => { if (e.type === "monster" && e.target === "player") { e.target = null; e.state = "idle"; } });
  log("Kamu bangkit kembali di sini. (You got back up.)", "sys");
  fx.sparkles(player.obj, "#fff2a8", 18, 1.2);
  updateHud(); save();
}

function learnedLv(id) { const sk = SKILLS[id], lv = P.skills[id] || 0; return lv && sk && (sk.job === P.job || sk.job === P.job1) ? lv : 0; }
function swing(obj) { obj.userData.swing = 0.3; }

// =====================================================================
// skills, items, hotbar
// =====================================================================
function useHotbar(i) {
  const s = P.hotbar[i];
  if (!s || player.dead) return;
  if (s.t === "item") useItem(s.id);
  else useSkill(s.id);
}

function useItem(id) {
  let it = ITEMS[id];
  if (!P.inv[id]) { log(`${it.name} habis. (Out of ${it.en}.)`, "sys"); return; }
  if (it.type === "heal") {
    const D = derived();
    const hp = Math.round(((it.hp || 0) + Math.round((it.hpPct || 0) * D.maxHp)) * (1 + learnedLv("napas_pendekar") * 0.1));
    if (it.sp) it = { ...it, sp: Math.round(it.sp * (1 + Math.max(learnedLv("semedi_batin"), learnedLv("doa_hening")) * 0.02)) };
    if (hp) { P.hp = Math.min(D.maxHp, P.hp + hp); floatText(headPos(player), "+" + hp, "heal"); }
    if (it.sp) { P.sp = Math.min(D.maxSp, P.sp + it.sp); floatText(headPos(player), "+" + it.sp + " SP", "heal"); }
    removeItem(id, 1);
  } else if (it.type === "use") {
    const m = MAPS[mapId];
    if (it.use === "home") { removeItem(id, 1); if (P.run) { P.run = null; renderRunHud(); } goHome(); }
    else if (it.use === "escape") {
      if (!m.cave && !m.dungeon) return log("Hanya bisa dipakai di dalam dungeon. (Only works inside a dungeon.)", "sys");
      removeItem(id, 1);
      if (P.run) finishRun(false); else loadMap(m.exit[0], m.exit[1]);
    } else if (it.use === "teleport") {
      if (m.town) return log("Tidak bisa di kota. (Not in town.)", "sys");
      const [x, z] = freeSpot({ x: bounds.x - 2, z: bounds.z - 2 }, () => true, 1);
      removeItem(id, 1); player.dest = null; player.target = null;
      player.obj.position.set(x, 0, z); fx.sparkles(player.obj, "#b06bff", 20, 1.2);
    }
    else if (it.use === "tame") { tameWith(id); return; }
    else if (it.use === "revive") {                     // Daun Kehidupan: bring back the nearest fallen player
      if (player.dead) return log("Daun Kehidupan tidak bisa dipakai untuk dirimu sendiri. (You can't use it on yourself.)", "sys");
      const fallen = entities.filter(e => e.type === "pc" && e.dead && distTo(e.obj, player.obj) < 8).sort((a, b) => distTo(a.obj, player.obj) - distTo(b.obj, player.obj));
      if (!fallen.length) return log("Tidak ada pemain yang pingsan di dekatmu. (No fallen player near you: stand next to them.)", "sys");
      const t = fallen[0];
      removeItem(id, 1);
      player.obj.rotation.y = Math.atan2(t.obj.position.x - player.obj.position.x, t.obj.position.z - player.obj.position.z);
      startAction("bless", 0.8, [[0.45, () => { NET.send({ t: "aid", to: t.netId, kind: "revive" }); fx.sparkles(t.obj, "#9aff8a", 26, 1.4); sfx("heal"); }]]);
      log(`Kamu memakai Daun Kehidupan pada ${t.name}. (You used a Leaf of Life on ${t.name}.)`, "sys");
    }
    else if (it.use === "cure") {
      removeItem(id, 1); player.buffs.poison && endBuff("poison", true);
      floatText(headPos(player), "Sembuh!", "heal"); fx.sparkles(player.obj, "#7dff7a", 14, 0.8);
    } else if (it.use === "buff") { removeItem(id, 1); applyBuff("item_" + baseOf(id), 1, true, it.buff.t, it.buff.bonus); player.buffs["item_" + baseOf(id)].name = it.name; }
  } else if (it.type === "egg") { hatchEgg(it.pet); return; }
  else if (it.type === "card") { openSmithy("card:" + id, "Jimat"); return; }
  else if (WEARABLE.includes(it.type)) equipItem(id);
  updateHud(); renderOpenWindows(); renderHotbar();
}

function useSkill(id) {
  const lv = P.skills[id] || 0;
  const sk = SKILLS[id];
  if (!lv) { log(`Belum mempelajari ${sk.name}. (Skill not learned: use skill points in Skills, C.)`, "sys"); return; }
  if (sk.passive) return;
  if (sk.toggle === "cart") return cartMenu();
  if (id === "lemparan_gerobak" && P.cartOff) { log("Butuh gerobak: pakai Penguasaan Gerobak dulu. (You need your cart: use Pushcart first.)", "sys"); return; }
  if (sk.kind && !sk.target) return genericSelf(id, lv);
  if (!sk.target && id !== "aid") return doSelfSkill(id, lv);
  if (sk.target === "ally") {
    if (partySel && player.cast !== id) {                            // a party member is picked in the party box
      const t = partyTargetOf(partySel);
      if (t) return supportOn(id, t);
      log(`${partySel} tidak ada di dekatmu. (${partySel} is not nearby.)`, "sys");
    }
    if (player.cast === id) { player.cast = null; renderHotbar(); return supportOn(id, SELF); }   // press again = yourself
    player.cast = id; renderHotbar();
    log(`${sk.name}: klik target, atau tekan lagi untuk diri sendiri. (Click a target, or press again for yourself.)`, "sys");
    return;
  }
  if (sk.target) {
    const cur = aliveMon(player.selected) || aliveMon(player.target);   // the selected monster first, else the one you are fighting
    if (cur) { player.cast = null; renderHotbar(); return useSkillOn(id, cur); }
    player.cast = id; renderHotbar();
    log(`${sk.name}: klik monster. (Click a monster.)`, "sys");
    return;
  }
  if (id === "aid") {
    if (P.sp < sk.sp(lv)) return log("SP tidak cukup. (Not enough SP.)", "sys");
    P.sp -= sk.sp(lv);
    P.hp = Math.min(derived().maxHp, P.hp + 5);
    floatText(headPos(player), "+5", "heal");
    updateHud();
  }
}

function supportOn(id, target) {
  const lv = P.skills[id], sk = SKILLS[id];
  if (P.sp < sk.sp(lv)) return log("SP tidak cukup. (Not enough SP.)", "sys");
  standUp();
  player.target = null; player.dest = null;
  player.support = { id, lv, target };
}

// Penyembuhan / Berkah landing on a target
function applySupport(id, lv, t) {
  const sk = SKILLS[id];
  if (sk.kind) return genericAlly(id, lv, t);
  if (P.sp < sk.sp(lv)) return log("SP tidak cukup. (Not enough SP.)", "sys");
  P.sp -= sk.sp(lv); updateHud();
  player.combatT = Math.max(player.combatT || 0, 3);
  floatText(headPos(player).add(new THREE.Vector3(0, 0.4, 0)), sk.name + "!", "lvl");
  const heal = Math.floor((P.baseLv + derived().matk) / 8) * (4 + 8 * lv);
  startAction(id === "berkah" ? "bless" : "pray", 0.8, [[0.45, () => {
    if (t.type === "monster" && t.hp <= 0) return;
    if (id === "penyembuhan") {
      if (t.type === "self") { P.hp = Math.min(derived().maxHp, P.hp + heal); floatText(headPos(player), "+" + heal, "heal"); fx.sparkles(player.obj, "#6dff8a"); updateHud(); }
      else if (t.type === "pc") {
        floatText(headPos(t), "+" + heal, "heal"); fx.sparkles(t.obj, "#6dff8a");
        NET.send({ t: "aid", to: t.netId, kind: "heal", amt: heal });
      } else if (t.type === "monster" && t.def.spirit) {        // holy light burns spirits
        const dmg = Math.floor(heal / 2);
        fx.sparkles(t.obj, "#fff6a8", 16, 0.8);
        spiritDamage(t, dmg);
      } else if (t.type === "monster") {
        t.hp = Math.min(t.maxHp, t.hp + heal); floatText(headPos(t), "+" + heal, "heal"); fx.sparkles(t.obj, "#6dff8a");
        if (NET.on && t.netId) NET.send({ t: "mheal", id: t.netId, amt: heal });
      } else {                                                  // NPC
        floatText(headPos(t), "+" + heal, "heal"); fx.sparkles(t.obj, "#6dff8a");
        if (t.sick) trialHealNpc(t);                            // a sick villager for the Priest trial
        else log(`${t.name}: Wah, segar! Terima kasih, ${P.name}. (Thank you!)`, "npc");
      }
    } else {   // Berkah
      const dur = 60 + lv * 20;
      if (t.type === "self") {
        if (player.buffs.berkah) player.buffs.berkah.fx.stop();
        player.buffs.berkah = { lv, t: dur, fx: fx.aura(() => player.obj) };
        fx.sparkles(player.obj, "#ffd86b", 22, 1.3);
        log(`Berkah aktif: STR, DEX, INT +${lv}.`, "sys"); updateHud(); renderOpenWindows();
      } else if (t.type === "pc") {
        fx.sparkles(t.obj, "#ffd86b", 22, 1.3);
        NET.send({ t: "aid", to: t.netId, kind: "bless", lv, dur });
      } else if (t.type === "monster" && t.def.spirit) {        // spirits get cursed: slower
        t.cursed = 10 + lv;
        if (NET.on && t.netId) NET.send({ t: "curse", id: t.netId, sec: 10 + lv });
        fx.sparkles(t.obj, "#a06bff", 18, 1);
        floatText(headPos(t), "Terkutuk!", "miss");
        t.target = "player"; t.state = "chase";
      } else if (t.type === "monster") {
        floatText(headPos(t), "Tidak berpengaruh", "miss");
      } else {
        if (t.blessFx) t.blessFx.stop();
        t.blessFx = fx.aura(t.obj); t.blessT = dur;
        fx.sparkles(t.obj, "#ffd86b", 22, 1.3);
        log(`${t.name}: Berkahnya terasa! (I feel blessed!)`, "npc");
      }
    }
  }]]);
}
function spiritDamage(m, dmg) {
  m.flinch = 0.22;
  hitFlash(m.obj);
  floatText(headPos(m), String(dmg), "crit");
  hurtMonster(m, dmg, true);
}
// offline: the monster loses HP here. online: the server decides, we only show it right away
function hurtMonster(m, dmg, crit) {
  if (NET.on && m.netId) {
    m.hp = Math.max(1, m.hp - dmg);
    NET.send({ t: "hit", id: m.netId, dmg, crit });
    return;
  }
  m.hp -= dmg;
  if (m.hp > 0) {
    m.target = "player"; m.state = "chase";
    if (m.def.assist) entities.forEach(e => { if (e.type === "monster" && e.kind === m.kind && e.hp > 0 && !e.target && distTo(e.obj, m.obj) < 9) { e.target = "player"; e.state = "chase"; } });
  } else killMonster(m);
}

// Penguasaan Gerobak (Pushcart): bring the cart out or put it away (no SP)
// Penguasaan Gerobak (Pushcart): Use Cart (bring it out or put it away) or Change Cart (five carts, each up to a base level)
function cartMenu() {
  if (!JOBS[P.job]?.look?.cart) { log("Hanya Makelar yang punya gerobak. (Only the Merchant line has a cart.)", "sys"); return; }
  dialog("Gerobak · Cart", `Gerobak sekarang: ${CARTS[cartFor(P.cart, P.baseLv)].name}. ${P.cartOff ? "(disimpan · put away)" : ""}\nYour cart: ${CARTS[cartFor(P.cart, P.baseLv)].en}.`,
    [[P.cartOff ? "Pakai gerobak (Use Cart)" : "Simpan gerobak (Put cart away)", toggleCart], ["Ganti gerobak (Change Cart)", changeCart], ["Tutup (Close)", null]]);
}
function changeCart() {
  const cur = cartFor(P.cart, P.baseLv);
  dialog("Ganti gerobak · Change Cart", "Pilih gerobak. Gerobak yang lebih bagus terbuka di level lebih tinggi.\nPick a cart. Better carts open at higher base levels.",
    [...CARTS.map((c, i) => {
      const ok = P.baseLv >= (c.minLv || 1);
      return [`${i === cur ? "✓ " : ""}${c.name} (${c.en}) · Lv ${c.minLv || 1}-99${ok ? "" : " ✕"}`, () => {
        if (!ok) { log(`${c.name} bisa dipakai mulai Lv ${c.minLv}. (${c.en} needs base level ${c.minLv}.)`, "sys"); return; }
        P.cart = i + 1; P.cartOff = false; rebuildPlayerKeepPos(); fx.dust(player.obj.position);
        log(`Gerobak diganti: ${c.name}. (Cart changed: ${c.en}.)`, "sys"); save();
      }];
    }), ["Tutup (Close)", null]]);
}
// after a level change, a cart this level may no longer use is swapped for the first one it may
function cartLevelCheck(prevLv) {
  if (!JOBS[P.job]?.look?.cart || P.cartOff) return;
  if (cartFor(P.cart, prevLv) !== cartFor(P.cart, P.baseLv) && player.obj) { rebuildPlayerKeepPos(); log(`Gerobakmu sekarang ${CARTS[cartFor(P.cart, P.baseLv)].name}. (Your cart is now the ${CARTS[cartFor(P.cart, P.baseLv)].en}.)`, "sys"); }
}
function toggleCart() {
  if (!JOBS[P.job]?.look?.cart) { log("Hanya Makelar yang punya gerobak. (Only the Merchant line has a cart.)", "sys"); return; }
  P.cartOff = !P.cartOff;
  rebuildPlayerKeepPos(); fx.dust(player.obj.position);
  log(P.cartOff ? "Gerobak disimpan. (Cart put away.)" : "Gerobak dipakai. (Cart out.)", "sys");
  updateHud(); renderOpenWindows(); renderHotbar(); save();
}
function useSkillOn(id, m) {
  const lv = P.skills[id], sk = SKILLS[id];
  if (P.sp < sk.sp(lv)) return log("SP tidak cukup. (Not enough SP.)", "sys");
  standUp(); player.dest = null;
  player.target = m; player.selected = m; holdJoy();
  player.pendingSkill = { id, lv };
}

// find an item by its id, Indonesian name or English name: exact match first, then "starts with", then "contains"
function findItem(q) {
  const norm = t => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const k = norm(q); if (!k) return null;
  const all = Object.entries(BASE_ITEMS);
  const keys = ([id, it]) => [norm(id), norm(it.name), norm(it.en)];
  return (all.find(e => keys(e).includes(k)) || all.find(e => keys(e).some(x => x.startsWith(k))) || all.find(e => keys(e).some(x => x.includes(k))) || [])[0] || null;
}
function addItem(id, n = 1) { P.inv[id] = (P.inv[id] || 0) + n; }
function removeItem(id, n = 1) { P.inv[id] -= n; if (P.inv[id] <= 0) delete P.inv[id]; }
function equipItem(id) {
  let slot = ITEMS[id].type;
  if (slot === "acc") slot = P.equip.acc === id ? "acc" : P.equip.acc2 === id ? "acc2" : !P.equip.acc ? "acc" : !P.equip.acc2 ? "acc2" : "acc";
  const jobs = ITEMS[id].jobs;
  if (ITEMS[id].reqLv && P.baseLv < ITEMS[id].reqLv && P.equip[slot] !== id)
    return log(`${ITEMS[id].name} butuh Base Lv ${ITEMS[id].reqLv}. (Requires Base Lv ${ITEMS[id].reqLv}.)`, "sys");
  if (jobs && P.equip[slot] !== id && !jobs.includes(P.job)) {
    return log(`${ITEMS[id].name} hanya untuk: ${jobs.map(j => JOBS[j].name).join(", ")}. (Not for your job.)`, "sys");
  }
  P.equip[slot] = P.equip[slot] === id ? null : id;
  log(P.equip[slot] ? `Memakai ${ITEMS[id].name}.` : `Melepas ${ITEMS[id].name}.`, "sys");
  const pos = player.obj.position.clone(), rot = player.obj.rotation.y;
  buildPlayerModel();
  player.obj.position.copy(pos); player.obj.rotation.y = rot;
  P.hp = Math.min(P.hp, derived().maxHp);
}

// =====================================================================
// NPC dialogues
// =====================================================================
let dialogOpen = false;
function dialog(name, text, options) {
  sfx("talk", { gap: 0.2 });
  $("dlgName").textContent = name;
  $("dlgText").textContent = text;
  const box = $("dlgBtns");
  box.innerHTML = "";
  (options || [["Tutup (Close)", closeDialog]]).forEach(([label, fn]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => { closeDialog(); fn && fn(); };
    box.appendChild(b);
  });
  $("dialog").classList.add("open");
  dialogOpen = true;
}
function closeDialog() { $("dialog").classList.remove("open"); dialogOpen = false; }
function closeDialogIfAny() { if (dialogOpen && !player.dead) closeDialog(); }

function talkKades() {
  // hand in finished quests first
  for (const [qid, q] of Object.entries(P.quests)) {
    const Q = QUESTS[qid];
    if (Q && !q.done && q.kills >= Q.count) {
      q.done = true;
      P.zeny += Q.reward.zeny;
      gainExp(Q.reward.exp, Q.reward.jexp);
      Q.reward.items.forEach(([id, n]) => addItem(id, n));
      log(`Hadiah misi: ${fmt(Q.reward.zeny)} r, ${Q.reward.exp} Base EXP, ${Q.reward.jexp} Job EXP, ` +
          Q.reward.items.map(([id, n]) => `${ITEMS[id].name} x${n}`).join(", "), "loot");
      updateHud(); renderOpenWindows(); renderHotbar(); save();
      return dialog("Pak Kades", `Terima kasih, ${P.name}! "${Q.name}" selesai.\n(Thank you! "${Q.en}" is done.)`);
    }
  }
  const active = Object.entries(P.quests).filter(([qid, q]) => QUESTS[qid] && !q.done);
  const open = Object.entries(QUESTS).filter(([qid, Q]) => !P.quests[qid] && (!Q.needs || P.quests[Q.needs]?.done));
  if (!active.length && !open.length)
    return dialog("Pak Kades", "Semua misi sudah selesai. Kamu pahlawan Nusantara!\n(All quests done. You are a hero of Nusantara!)");
  const text = (active.length ? "Misi berjalan (Active):\n" + active.map(([qid, q]) => `· ${QUESTS[qid].name}: ${q.kills}/${QUESTS[qid].count}`).join("\n") + "\n\n" : "") +
               (open.length ? "Ada pekerjaan baru untukmu. (New work for you.)" : "Selesaikan dulu misimu. (Finish your quests first.)");
  dialog("Pak Kades", text, open.map(([qid, Q]) => [`${Q.name} (${Q.en})`, () => offerQuest(qid)]).concat([["Tutup (Close)", null]]));
}
function offerQuest(qid) {
  const Q = QUESTS[qid];
  dialog("Pak Kades", Q.text, [
    ["Terima misi (Accept quest)", () => { P.quests[qid] = { kills: 0, done: false }; log(`Misi baru: ${Q.name} (${Q.en})`, "sys"); renderOpenWindows(); save(); }],
    ["Kembali (Back)", talkKades],
  ]);
}
function talkKeeper() {
  dialog("Mbak Sari", `Selamat datang di Kota Nusa, ${P.name}.\nWelcome! I can heal you and save your progress.`, [
    ["Sembuhkan (Heal, free)", () => { const D = derived(); P.hp = D.maxHp; P.sp = D.maxSp; updateHud(); floatText(headPos(player), "Healed", "heal"); }],
    ["Simpan (Save)", () => { setSavePoint("kota", [0, 6]); save(); log("Progres tersimpan. Titik simpan: Kota Nusa. (Saved. Save point: Nusa Town.)", "sys"); }],
    ["Tutup (Close)", null],
  ]);
}
function talkJamu() {
  dialog("Mbok Jamu", "Jamu, jamu! Biar kuat lawan preman.\nHerbal tonics to keep you strong.", [
    ["Beli / Jual (Buy / Sell)", () => openShop("jamu")], ["Tutup (Close)", null]]);
}
function talkSmith() { talkRefiner("Pak Pandai Besi"); }

// every shop's stock lives in cities.js (gear by city level band, consumables sorted potions first)
const SHOP_DEF = buildShops(BASE_ITEMS, PETS);
const SHOPS = Object.fromEntries(Object.entries(SHOP_DEF).map(([k, v]) => [k, v.items]));
let shopTab = "buy", shopId = null;
const buyPrice = id => Math.max(1, Math.round(ITEMS[id].price * (1 - derived().buyPct / 100)));
function openShop(id) { shopId = id; shopTab = "buy"; openWin("shopWin"); }
function renderShop() {
  const w = $("shopWin");
  w.dataset.title = { jamu: "Warung Mbok Jamu", smith: "Pandai Besi", kue: "Kue Nenek", tailor: "Penjahit", pengepul: "Koh Ahong", pet: "Mbak Rina · Hewan", kartu: "Nyai Kartika", senjata: "Bang Ucok · Senjata", baju: "Kak Lilis · Baju" }[shopId]
    || (SHOP_DEF[shopId] ? `${SHOP_DEF[shopId].who} · ${SHOP_DEF[shopId].where}` : "Toko");
  if (!SHOPS[shopId].length && shopTab === "buy") shopTab = "sell";
  let html = `<button class="x" data-close>✕</button><div class="tabs"><button data-tab="buy" class="${shopTab === "buy" ? "on" : ""}">Beli (Buy)</button>` +
             `<button data-tab="sell" class="${shopTab === "sell" ? "on" : ""}">Jual (Sell)</button></div>`;
  if (shopTab === "buy") {
    html += SHOPS[shopId].map(id => { const it = ITEMS[id], pr = buyPrice(id);
      return `<div class="list-row"><span class="ic">${icI(id)}</span><span class="nm">${it.name}<small>${it.desc}${it.jobs ? " · " + it.jobs.map(j => JOBS[j].name).join(", ") : ""}</small></span>` +
             `<button data-buy="${id}" ${P.zeny < pr ? "disabled" : ""}>${fmt(pr)} r</button></div>`; }).join("");
  } else {
    const ids = Object.keys(P.inv).filter(id => !Object.values(P.equip).includes(id) || P.inv[id] > 1);
    html += ids.length ? ids.map(id => { const it = ITEMS[id];
      return `<div class="list-row"><span class="ic">${icI(id)}</span><span class="nm">${it.name} x${P.inv[id]}<small>${it.en}</small></span>` +
             `<button data-sell="${id}">+${fmt(it.sell)} r</button>${P.inv[id] > 1 ? `<button data-sellall="${id}">All</button>` : ""}</div>`; }).join("")
      : `<p class="muted">Tidak ada barang untuk dijual. (Nothing to sell.)</p>`;
  }
  html += `<div class="sep"></div>${BAG_IC} ${fmt(P.zeny)} r`;
  w.innerHTML = html;
  w.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { shopTab = b.dataset.tab; renderShop(); });
  w.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => {
    const id = b.dataset.buy, it = ITEMS[id], pr = buyPrice(id); if (P.zeny < pr) return;
    askQty({ id, title: `Beli ${it.name} (Buy)`, max: Math.min(999, Math.floor(P.zeny / Math.max(1, pr))), price: pr, ok: n => {
      if (P.zeny < pr * n) return;
      P.zeny -= pr * n; addItem(id, n); log(`Membeli ${it.name} x${n}. (Bought)`, "loot"); afterTrade(); } });
  });
  const sellPrice = id => Math.round(ITEMS[id].sell * (1 + derived().sellPct / 100));
  const sell = (id, n) => { const v = sellPrice(id) * n; P.zeny += v; trialProgress("sell", null, v); removeItem(id, n); log(`Menjual ${ITEMS[id].name} x${n}. (Sold)`, "loot"); afterTrade(); };
  const sellable = id => P.inv[id] - (Object.values(P.equip).includes(id) ? 1 : 0);
  w.querySelectorAll("[data-sell]").forEach(b => b.onclick = () => {
    const id = b.dataset.sell, max = sellable(id);
    if (max <= 1) return sell(id, Math.max(1, max));
    askQty({ id, title: `Jual ${ITEMS[id].name} (Sell)`, max, price: sellPrice(id), start: 1, ok: n => sell(id, Math.min(n, sellable(id))) });
  });
  w.querySelectorAll("[data-sellall]").forEach(b => b.onclick = () => { const id = b.dataset.sellall; sell(id, sellable(id)); });
  bindClose(w);
}
function afterTrade() { updateHud(); renderShop(); renderOpenWindows(); renderHotbar(); }

// =====================================================================
// windows
// =====================================================================
const openWin = id => { sfx("open"); $(id).classList.add("open"); renderWin(id); placeWin($(id)); };
function toggleWin(id) { const w = $(id); w.classList.toggle("open"); if (w.classList.contains("open")) { renderWin(id); placeWin(w); } }
// put a window somewhere visible: centred the first time, pulled back on screen if it ended up outside
const WIN_ORDER = ["menuWin", "statWin", "invWin", "equipWin", "skillWin", "questWin", "shopWin", "storeWin", "salonWin", "dyeWin", "helpWin", "smithWin", "setWin", "tradeWin"];
function placeWin(w) {
  const r = w.getBoundingClientRect();
  const off = r.right > innerWidth || r.left < 0 || r.bottom > innerHeight + 40 || r.top < 0;
  if (!w.style.left || off) {
    const i = Math.max(0, WIN_ORDER.indexOf(w.id));
    const small = innerHeight < 520;
    w.style.right = "auto";
    if (w.id === "salonWin" || w.id === "dyeWin") {       // preview windows sit at the side so the character stays in view
      w.style.left = uz(Math.max(4, Math.min(innerWidth - r.width - 4, innerWidth * 0.5 + 90))) + "px";
      w.style.top = uz(small ? 8 : 70) + "px"; return;
    }
    w.style.left = uz(Math.max(4, Math.min(innerWidth - r.width - 4, (innerWidth - r.width) / 2 + (small ? 0 : (i % 4 - 1.5) * 26)))) + "px";
    w.style.top = uz(small ? 8 : Math.max(8, Math.min(innerHeight - r.height - 8, 70 + (i % 4) * 18))) + "px";
  }
}
addEventListener("resize", () => document.querySelectorAll(".panel.open").forEach(placeWin));
function renderOpenWindows() { document.querySelectorAll(".panel.open").forEach(w => renderWin(w.id)); }
function bindClose(w) { w.querySelectorAll("[data-close]").forEach(b => b.onclick = () => { w.classList.remove("open"); if (w.id === "statWin") statPend = {}; }); }
document.querySelectorAll("[data-win]").forEach(b => b.onclick = () => toggleWin(b.dataset.win));
// the gear under the map opens the menu; picking anything in it closes the menu
$("menuBtn").onclick = () => toggleWin("menuWin");
document.querySelectorAll("#menuWin .menu-btns button").forEach(b => b.addEventListener("click", () => $("menuWin").classList.remove("open")));

let invSel = null, skillTab = null;
// status points picked but not saved yet; the cost of each point depends on the stat's value at that moment
let statPend = {};
function statLeft() {
  let left = P.statPts;
  for (const [s, n] of Object.entries(statPend)) for (let i = 0; i < n; i++) left -= statCost(P[s] + i);
  return left;
}
function renderWin(id) {
  const w = $(id);
  if (id === "shopWin") return renderShop();
  if (id === "storeWin") return renderStore();
  if (id === "salonWin") return renderSalon();
  if (id === "dyeWin") return renderDye();
  if (id === "smithWin") return renderSmithy();
  if (id === "menuWin") { bindClose(w); return; }
  if (id === "setWin") return renderSettings();
  if (id === "tradeWin") return renderTrade();
  if (id === "helpWin") {
    if (!w.querySelector(".x")) { w.insertAdjacentHTML("afterbegin", `<button class="x" data-close>✕</button><a class="wiki-link" href="wiki/" target="_blank" rel="noopener">📖 Legenda Nusa Wiki</a><div id="findBox"></div>`); bindClose(w); renderFind(); }
    return;
  }
  let html = `<button class="x" data-close>✕</button>`;
  const D = derived();
  if (id === "statWin") {
    const st = ["str", "agi", "vit", "int", "dex", "luk"];
    // points are picked first (shown in gold) and only applied with Save
    const left = statLeft(), pend = Object.values(statPend).some(v => v > 0);
    html += `<div class="statgrid">` + st.map(s => { const v = P[s] + (statPend[s] || 0), c = statCost(v);
      return `<div class="stat-line"><b>${s.toUpperCase()}</b><span>${v}${statPend[s] ? ` <em class="st-pend">+${statPend[s]}</em>` : ""}</span>` +
      `<button data-dn="${s}" ${statPend[s] ? "" : "disabled"} title="-">−</button>` +
      `<button data-up="${s}" ${left < c || v >= 99 ? "disabled" : ""} title="Cost ${c}">+</button></div>`; }).join("") + `</div>` +
      `<div class="st-save"><span>${bi("Sisa poin", "Points left")}: <b>${left}</b></span>` +
      `<button data-streset ${pend ? "" : "disabled"}>${bi("Batal", "Reset", " (", ")")}</button><button data-stsave class="primary" ${pend ? "" : "disabled"}>${bi("Simpan", "Save", " (", ")")}</button></div>`;
    html += `<div class="sep"></div><div class="statgrid">
      <div class="stat-line"><span>ATK</span><b>${D.atk}</b></div><div class="stat-line"><span>MATK</span><b>${D.matk}</b></div>
      <div class="stat-line"><span>DEF</span><b>${D.def} + ${D.softDef}</b></div><div class="stat-line"><span>HIT</span><b>${D.hit}</b></div>
      <div class="stat-line"><span>FLEE</span><b>${D.flee}</b></div><div class="stat-line"><span>CRIT</span><b>${D.crit.toFixed(1)}</b></div>
      <div class="stat-line"><span>ASPD</span><b>${(200 - D.delay * 50).toFixed(0)}</b></div><div class="stat-line"><span>Status Pts</span><b>${P.statPts}</b></div>
    </div><p class="muted small">STR: damage · AGI: attack speed, FLEE · VIT: HP, DEF · INT: SP · DEX: HIT · LUK: critical</p>`;
  } else if (id === "invWin") {
    const all = Object.keys(P.inv).filter(i => P.inv[i] > 0 && ITEMS[i]);
    const tabOf = i => INV_TAB_OF(ITEMS[i]);
    const ids = sortInv(all.filter(i => tabOf(i) === invTab));
    const count = t => all.filter(i => tabOf(i) === t).length;
    html += `<div class="tabs inv-tabs">${INV_TABS.map(([t, a, b]) => `<button data-itab="${t}" class="${invTab === t ? "on" : ""}">${bi(a, b, " (", ")")} <small>${count(t)}</small></button>`).join("")}</div>
      <div class="inv-sort"><span class="muted small">${bi("Urutkan", "Sort", " · ")}:</span>${INV_SORTS.map(([k, a, b]) => `<button data-isort="${k}" class="${(P.invSort || "none") === k ? "on" : ""}">${bi(a, b, " · ")}</button>`).join("")}</div>`;
    html += `<div class="inv-grid">` + ids.map(i => `<div class="inv-cell ${invSel === i ? "sel" : ""} ${Object.values(P.equip).includes(i) || Object.values(P.costume || {}).includes(i) ? "eq" : ""}" data-it="${i}" title="${nm(ITEMS[i])}">${icI(i)}<span class="q">${P.inv[i]}</span></div>`).join("") +
      Array(Math.max(0, 18 - ids.length)).fill(`<div class="inv-cell"></div>`).join("") + `</div>`;
    if (invSel && P.inv[invSel]) {
      const it = ITEMS[invSel];
      const usable = ["heal", "use", ...WEARABLE].includes(it.type);
      const label = it.type === "heal" || it.type === "use" ? "Pakai (Use)" : P.equip[it.type] === invSel ? "Lepas (Unequip)" : "Pakai (Equip)";
      html += `<div class="detail"><b class="dt">${icI(invSel)} ${it.name}</b> <span class="muted">(${it.en})</span><br>${it.desc}<br><span class="muted">Jual: ${it.sell} r</span>
        <div class="btns">${usable ? `<button data-use>${label}</button>` : ""}${it.type === "heal" || it.type === "use" ? `<button data-hot>Ke hotbar</button>` : ""}</div></div>`;
    } else html += `<div class="detail muted">Klik barang untuk detail, klik dua kali untuk pakai. (Click: details · double-click: use / wear.)</div>`;
  } else if (id === "equipWin") {
    const row = (slot, label) => { const e = P.equip[slot];
      return `<div class="list-row" ${e ? `data-eqrow="${slot}"` : ""}><span class="ic">${e ? icI(e) : `<span class="sq">${iconSVG("_empty", "empty")}</span>`}</span><span class="nm">${label}<small>${e ? ITEMS[e].name + " · " + ITEMS[e].desc : "-"}</small></span>${e ? `<button data-unequip="${slot}" data-en="Take off">Lepas</button>` : ""}</div>`; };
    html += `<div class="tabs">${[["equip", "Perlengkapan", "Equipment"], ["costume", "Kostum", "Costumes"]].map(([t, a, b]) => `<button data-etab="${t}" class="${eqTab === t ? "on" : ""}">${bi(a, b, " (", ")")}</button>`).join("")}</div>`;
    if (eqTab === "equip") {
      html += EQUIP_SLOTS.map(([k, label]) => row(k, label)).join("");
      html += `<p class="muted small">Klik dua kali untuk melepas, pakai dari jendela Barang. (Double-click to take off; equip from Items.)</p>`;
    } else {
      const C = P.costume || {};
      html += COSTUME_SLOTS.map(([k, a, b]) => { const e = C[k];
        return `<div class="list-row" ${e ? `data-cosrow="${k}"` : ""}><span class="ic">${e ? icI(e) : `<span class="sq">${iconSVG("_empty", "empty")}</span>`}</span><span class="nm">${bi(a, b, " (", ")")}<small>${e ? ITEMS[e].name : "-"}</small></span>${e ? `<button data-uncos="${k}" data-en="Take off">Lepas</button>` : ""}</div>`; }).join("");
      html += `<p class="muted small">Kostum hanya mengubah tampilan: Atas, Tengah dan Bawah menggantikan topi yang terlihat, Badan menggantikan baju job. Belum ada kostum, segera hadir! (Costumes only change your look: Top, Mid and Low replace the headgear you see, Body replaces your job outfit. No costumes yet, coming soon!)</p>`;
    }
  } else if (id === "skillWin") {
    // tabs like RO: Pengangguran, first job, second job. Skills learned in earlier jobs stay.
    const tiers = [["novice", "novice"]];
    const first = P.job1 || (P.job !== "novice" ? P.job : null), second = P.job1 ? P.job : null;
    if (first) tiers.push(["first", first]);
    if (second) tiers.push(["second", second]);
    if (!tiers.some(t => t[0] === skillTab)) skillTab = tiers[tiers.length - 1][0];
    const tabJob = tiers.find(t => t[0] === skillTab)[1];
    html += `<div class="tabs">${tiers.map(([t, j]) => `<button data-stab="${t}" class="${skillTab === t ? "on" : ""}">${JOBS[j]?.name || j}</button>`).join("")}</div>` +
      `<p>Skill points: <b>${P.skillPts}</b></p>` + Object.entries(SKILLS).filter(([, sk]) => sk.job === tabJob).map(([sid, sk]) => {
      const lv = P.skills[sid] || 0;
      return `<div class="list-row"><span class="ic">${icS(sid)}</span><span class="nm">${sk.name} <b>Lv${lv}/${sk.max}</b><small>${sk.en} · ${sk.desc(Math.max(1, lv))}</small></span>` +
        (!sk.passive && lv ? `<button data-hotskill="${sid}">F</button>` : "") +
        `<button data-learn="${sid}" ${P.skillPts < 1 || lv >= sk.max ? "disabled" : ""}>+</button></div>`;
    }).join("") + `<p class="muted small">Naik Job Level = +1 poin skill. Tombol "F" menaruh jurus di hotbar. Skill job sebelumnya tetap bisa dipakai. (Job level up = +1 skill point. "F" puts the skill on the hotbar. Skills from earlier jobs stay.)</p>`;
  } else if (id === "questWin") {
    const qs = Object.entries(P.quests);
    html += qs.length ? qs.map(([qid, q]) => { const Q = QUESTS[qid];
      return `<div class="list-row"><span class="ic">${q.done ? "✅" : "📜"}</span><span class="nm">${Q.name}<small>${Q.en} · ${q.done ? "Selesai (Done)" : `${q.kills}/${Q.count}${q.kills >= Q.count ? " · lapor ke " + Q.giver : ""}`}</small></span></div>`; }).join("")
      : `<p class="muted">Belum ada misi. Bicara dengan Pak Kades di kota.<br>(No quests yet. Talk to Pak Kades in town.)</p>`;
    if (P.trial) html = html.replace(`<button class="x" data-close>✕</button>`, `<button class="x" data-close>✕</button><div class="list-row"><span class="ic">🎓</span><span class="nm">Ujian ${jobName(P.trial.job)}<small>${trialStatus().replace(/\n/g, "<br>")}</small></span></div><div class="sep"></div>`);
    const bf = Object.values(player.buffs).filter(b => b.name);
    if (bf.length) html += `<div class="sep"></div><p class="muted small">Efek aktif: ${bf.map(b => `${b.name} ${Math.ceil(b.t)}s`).join(" · ")}</p>`;
  }
  w.innerHTML = html;
  bindClose(w);
  w.querySelectorAll("[data-stab]").forEach(b => b.onclick = () => { skillTab = b.dataset.stab; renderWin(id); });
  w.querySelectorAll("[data-itab]").forEach(b => b.onclick = () => { invTab = b.dataset.itab; invSel = null; renderWin(id); });
  w.querySelectorAll("[data-isort]").forEach(b => b.onclick = () => { P.invSort = b.dataset.isort; renderWin(id); save(); });
  w.querySelectorAll("[data-etab]").forEach(b => b.onclick = () => { eqTab = b.dataset.etab; renderWin(id); });
  w.querySelectorAll("[data-uncos]").forEach(b => b.onclick = () => { wearCostume(P.costume[b.dataset.uncos]); });
  w.querySelectorAll("[data-cosrow]").forEach(b => b.onclick = ev => { if (ev.target.tagName !== "BUTTON" && doubleTap("cos:" + b.dataset.cosrow)) wearCostume(P.costume[b.dataset.cosrow]); });
  w.querySelectorAll("[data-up]").forEach(b => b.onclick = () => {
    const s = b.dataset.up, c = statCost(P[s] + (statPend[s] || 0)); if (statLeft() < c) return;
    statPend[s] = (statPend[s] || 0) + 1; renderWin(id); });
  w.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => { const s = b.dataset.dn; if (statPend[s] > 0) statPend[s]--; renderWin(id); });
  w.querySelector("[data-streset]")?.addEventListener("click", () => { statPend = {}; renderWin(id); });
  w.querySelector("[data-stsave]")?.addEventListener("click", () => {
    for (const [s, n] of Object.entries(statPend)) for (let i = 0; i < n; i++) { const c = statCost(P[s]); if (P.statPts < c) break; P.statPts -= c; P[s]++; }
    statPend = {}; updateHud(); renderOpenWindows(); save();
    log("Poin status disimpan. (Status points saved.)", "sys");
  });
  w.querySelectorAll("[data-it]").forEach(b => b.onclick = () => {
    const it = b.dataset.it;
    if (doubleTap("inv:" + it)) {                       // double-click: use or wear (or take off)
      if (ITEMS[it].type === "costume") wearCostume(it);
      else if (["heal", "use", "egg", "card", ...WEARABLE].includes(ITEMS[it].type)) useItem(it);
      else log(`${ITEMS[it].name} tidak bisa dipakai. (Can't be used.)`, "sys");
      invSel = it; renderOpenWindows(); return;
    }
    invSel = it; renderWin(id);
  });
  w.querySelectorAll("[data-eqrow]").forEach(b => b.onclick = ev => {
    if (ev.target.tagName === "BUTTON") return;
    if (doubleTap("eq:" + b.dataset.eqrow)) { equipItem(P.equip[b.dataset.eqrow]); renderOpenWindows(); updateHud(); }
  });
  w.querySelector("[data-use]")?.addEventListener("click", () => useItem(invSel));
  w.querySelector("[data-hot]")?.addEventListener("click", () => toHotbar({ t: "item", id: invSel }));
  w.querySelectorAll("[data-unequip]").forEach(b => b.onclick = () => { equipItem(P.equip[b.dataset.unequip]); renderOpenWindows(); updateHud(); });
  w.querySelectorAll("[data-learn]").forEach(b => b.onclick = () => {
    const sid = b.dataset.learn; if (P.skillPts < 1) return;
    P.skillPts--; P.skills[sid] = (P.skills[sid] || 0) + 1; log(`${SKILLS[sid].name} naik ke Lv${P.skills[sid]}.`, "sys");
    updateHud(); renderWin(id); renderHotbar(); });
  w.querySelectorAll("[data-hotskill]").forEach(b => b.onclick = () => toHotbar({ t: "skill", id: b.dataset.hotskill }));
}
// our own double-click: windows redraw on every click, so the browser's dblclick never fires (works for taps too)
let lastTap = { key: null, t: 0 };
function doubleTap(key) {
  const now = performance.now(), dbl = lastTap.key === key && now - lastTap.t < 420;
  lastTap = dbl ? { key: null, t: 0 } : { key, t: now };
  return dbl;
}
// "To hotbar": the slots glow gold and the player picks one (click/tap it or press 1-0; Esc or a click elsewhere cancels)
let hotPick = null;
function toHotbar(entry) {
  hotPick = entry; renderHotbar();
  log("Pilih slot hotbar untuknya (klik atau tekan 1-0, Esc untuk batal). (Pick a hotbar slot: click it or press 1-0, Esc to cancel.)", "sys");
}
function placeHot(i) {
  const e = hotPick; hotPick = null;
  if (!e) return;
  P.hotbar = P.hotbar.map(s => (s && s.t === e.t && s.id === e.id ? null : s));   // already on the bar: it moves
  P.hotbar[i] = e; renderHotbar(); save();
  log(`Dipasang di F${i + 1}. (Set to F${i + 1}.)`, "sys");
}
function cancelHotPick() { if (hotPick) { hotPick = null; renderHotbar(); } }
document.addEventListener("pointerdown", ev => { if (hotPick && !ev.target.closest?.("#hotbar, [data-hot], [data-hotskill]")) cancelHotPick(); }, true);

// drag windows by their title bar
document.querySelectorAll(".panel").forEach(w => {
  w.addEventListener("pointerdown", ev => {
    const r = w.getBoundingClientRect();
    if (ev.clientY - r.top > 24 || ev.target.tagName === "BUTTON") return;
    const ox = ev.clientX - r.left, oy = ev.clientY - r.top;
    const move = e => { w.style.left = uz(e.clientX - ox) + "px"; w.style.top = uz(e.clientY - oy) + "px"; w.style.right = "auto"; };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  });
});
// default window positions
[["statWin", 270, 8], ["invWin", 270, 300], ["equipWin", 590, 8], ["skillWin", 590, 300], ["questWin", 910, 8], ["shopWin", 910, 120], ["helpWin", 270, 120]]
  .forEach(([id, x, y]) => Object.assign($(id).style, { left: x + "px", top: y + "px" }));

// =====================================================================
// HUD
// =====================================================================
// ---------- status bar: active buffs and debuffs, under the map box (follows it when the map is hidden) ----------
const statusBar = document.createElement("div"); statusBar.id = "statusBar"; document.body.appendChild(statusBar);
const statusTip = document.createElement("div"); statusTip.id = "statusTip"; document.body.appendChild(statusTip);
const STAT_NAMES = { atk: "ATK", atkPct: "% ATK", matk: "MATK", def: "DEF", mdef: "MDEF", hit: "HIT", flee: "FLEE", crit: "% crit", aspd: "% attack speed",
  speedPct: "% walking speed", hp: "max HP", hpPct: "% max HP", sp: "max SP", spPct: "% max SP", str: "STR", agi: "AGI", vit: "VIT", int: "INT", dex: "DEX", luk: "LUK",
  block: "% block", shield: "damage shield", dropPct: "% drop rate" };
function bonusText(b) {
  const out = [];
  for (const [k, v] of Object.entries(b || {})) {
    if (typeof v === "number" && STAT_NAMES[k] && v) out.push(`${v > 0 ? "+" : ""}${v}${STAT_NAMES[k].startsWith("%") ? STAT_NAMES[k] : " " + STAT_NAMES[k]}`);
    else if (k === "weaponElem") out.push(`weapon becomes ${v}`);
    else if (k === "elemDmg" || k === "resist" || k === "raceRes") for (const [e, n] of Object.entries(v)) out.push(`${k === "elemDmg" ? "+" + n + "% " + e + " damage" : n + "% less " + e + " damage"}`);
  }
  return out.join(", ");
}
// everything that is on you right now: [key, icon html, seconds left or null, title, text, debuff?]
function statusList() {
  const L = [];
  for (const [id, b] of Object.entries(player.buffs || {})) {
    const base = id.startsWith("item_") ? id.slice(5) : null, sk = SKILLS[id];
    const bad = Object.values(b.bonus || {}).some(v => typeof v === "number" && v < 0) && !Object.values(b.bonus || {}).some(v => typeof v === "number" && v > 0);
    const name = base ? ITEMS[base]?.name : sk ? `${sk.name} Lv ${b.lv}` : b.name || id;
    const desc = base ? ITEMS[base]?.desc : sk?.desc ? sk.desc(b.lv || 1) : "";
    const extra = id === "berkah" ? `+${b.lv} STR, DEX and INT` : b.hide ? "Monsters cannot see you. Attacking or using a skill ends it." : bonusText(b.bonus);
    L.push([id, base && ITEMS[base] ? icI(base) : sk ? icS(id) : `<span class="sq">✨</span>`, b.t, name, [desc, extra && !base && extra !== desc ? `<span class="muted">Now: ${extra}</span>` : ""].filter(Boolean).join("<br>"), bad || !!b.debuff]);
  }
  if (P?.riding) L.push(["riding", `<span class="sq st-emoji">👻</span>`, null, "Spirit Ride",
    "Floating on spirit power: +25% movement speed. Attacks are slower until you train Cavalier Mastery. Use Spirit Ride again to land.", false]);
  if (player.safeT > 0 && !Object.values(player.buffs || {}).some(b => b.hide)) L.push(["safe", `<span class="sq st-emoji">🛡️</span>`, player.safeT, "Protected", "You just got back up: monsters leave you alone for a few seconds.", false]);
  return L;
}
let statusKey = "", statusOpen = null, statusT = 0;
function statusTick(dt) {
  statusT += dt; if (statusT < 0.25) return; statusT = 0;
  const box = $("mapInfo"), on = P && player.obj && !document.body.classList.contains("titling");
  const L = on ? statusList() : [];
  statusBar.style.display = L.length ? "flex" : "none";
  if (!L.length) { statusTip.style.display = "none"; statusOpen = null; statusKey = ""; return; }
  const r = box.getBoundingClientRect();
  statusBar.style.top = uz(r.bottom + 11 * uiScale) + "px"; statusBar.style.right = uz(innerWidth - r.right) + "px"; statusBar.style.maxWidth = uz(Math.max(r.width, 150)) + "px";
  const key = L.map(x => x[0]).join("|");
  if (key !== statusKey) {
    statusKey = key;
    statusBar.innerHTML = L.map(([k, ic, , , , bad]) => `<button class="st-ic ${bad ? "bad" : ""}" data-st="${k}">${ic}<b class="st-t"></b></button>`).join("");
    statusBar.querySelectorAll("[data-st]").forEach(bt => bt.onpointerdown = ev => { ev.stopPropagation(); ev.preventDefault(); statusOpen = statusOpen === bt.dataset.st ? null : bt.dataset.st; statusT = 1; });
  }
  L.forEach(([k, , t]) => { const el = statusBar.querySelector(`[data-st="${k}"] .st-t`); if (el) el.textContent = t == null ? "" : Math.ceil(t); });
  const open = statusOpen && L.find(x => x[0] === statusOpen);
  if (!open) { statusTip.style.display = "none"; statusOpen = null; return; }
  const [, , t, title, text, bad] = open, ic = statusBar.querySelector(`[data-st="${statusOpen}"]`).getBoundingClientRect();
  statusTip.innerHTML = `<b class="${bad ? "bad" : ""}">${esc(title || "")}</b>${t != null ? ` <span class="muted">${Math.ceil(t)}s</span>` : ""}<div>${text || ""}</div>`;
  statusTip.style.display = "block";
  statusTip.style.top = uz(ic.bottom + 6) + "px"; statusTip.style.right = uz(Math.max(4, innerWidth - ic.right - 8)) + "px";
}
addEventListener("pointerdown", () => { if (statusOpen) { statusOpen = null; statusTip.style.display = "none"; } });
function updateHud() {
  const D = derived();
  P.hp = Math.min(P.hp, D.maxHp); P.sp = Math.min(P.sp, D.maxSp);
  $("biName").textContent = P.name;
  $("biJob").textContent = `${JOBS[P.job].name} (${JOBS[P.job].en})`;
  $("hpBar").style.width = (P.hp / D.maxHp) * 100 + "%";
  $("hpBar").parentElement.classList.toggle("low", P.hp / D.maxHp < 0.25);
  $("hpText").textContent = `${Math.max(0, Math.ceil(P.hp))} / ${D.maxHp}`;
  $("spBar").style.width = (P.sp / D.maxSp) * 100 + "%";
  $("spText").textContent = `${Math.floor(P.sp)} / ${D.maxSp}`;
  $("baseLv").textContent = P.baseLv;
  $("jobLv").textContent = P.jobLv;
  const bp = (P.bexp / baseExpNeed(P.baseLv)) * 100, jp = P.jobLv >= jobMax() ? 100 : (P.jexp / jobExpNeed(P.jobLv)) * 100;
  $("bexpBar").style.width = bp + "%"; $("bexpPct").textContent = bp.toFixed(1) + "%";
  $("jexpBar").style.width = jp + "%"; $("jexpPct").textContent = P.jobLv >= jobMax() ? "MAX" : jp.toFixed(1) + "%";
  $("zeny").textContent = fmt(P.zeny);
}
function renderHotbar() {
  const bar = $("hotbar");
  bar.innerHTML = "";
  // a slot whose skill or item no longer exists (old save) is emptied instead of breaking the whole bar
  const okSlot = s => s && (s.t === "skill" ? SKILLS[s.id] : ITEMS[s.id]) ? s : null;
  P.hotbar = Array.from({ length: 10 }, (_, i) => okSlot(P.hotbar?.[i]));          // 10 slots (old saves had 9)
  P.hotbar2 = Array.from({ length: 10 }, (_, i) => okSlot(P.hotbar2?.[i]));         // the other page, swapped in with `
  P.hotbar.forEach((s, i) => {
    const d = document.createElement("div");
    d.className = "slot" + (s && s.t === "skill" && player.cast === s.id ? " armed" : "") + (hotPick ? " pick" : "");
    let icon = "", q = "";
    if (s?.t === "item") { icon = icI(s.id); q = P.inv[s.id] || 0; }
    if (s?.t === "skill") { icon = icS(s.id); q = "Lv" + (P.skills[s.id] || 0); }
    d.innerHTML = `<span class="k">${(i + 1) % 10}</span>${icon}<span class="q${s?.t === "item" ? " cnt" + (q ? "" : " none") : ""}">${q}</span>`;
    d.title = s ? (s.t === "item" ? nm(ITEMS[s.id]) : nm(SKILLS[s.id], true)) : getLang() === "id" ? "Kosong" : "Empty";
    d.onclick = () => (hotPick ? placeHot(i) : useHotbar(i));
    d.oncontextmenu = ev => { ev.preventDefault(); P.hotbar[i] = null; renderHotbar(); };
    let lp = null;
    d.onpointerdown = ev => { if (ev.pointerType === "touch" && s) lp = setTimeout(() => { P.hotbar[i] = null; renderHotbar(); log("Slot dikosongkan. (Slot cleared.)", "sys"); }, 700); };
    d.onpointerup = d.onpointerleave = () => clearTimeout(lp);
    bar.appendChild(d);
  });
  const pg = document.createElement("button");
  pg.className = "hb-page"; pg.title = "` : " + (getLang() === "id" ? "ganti hotbar" : "swap hotbar");
  pg.innerHTML = `<b>${(P.hotbarPage || 0) + 1}</b><small>/2</small>`;
  pg.onclick = swapHotbar; bar.appendChild(pg);
}
// ` : the primary and secondary hotbar trade places (whatever is showing is always P.hotbar)
function swapHotbar() {
  if (!P) return;
  if (hotPick) cancelHotPick();
  [P.hotbar, P.hotbar2] = [P.hotbar2 || Array(10).fill(null), P.hotbar];
  P.hotbarPage = 1 - (P.hotbarPage || 0);
  renderHotbar(); save();
}
function log(text, cls = "") {
  const box = $("chatLog");
  if (/^Mengambil/.test(text)) sfx("pickup"); else if (/^(Membeli|Menjual)/.test(text)) sfx("coin");
  else if (/^Memakai|^Melepas/.test(text)) sfx("equip"); else if (cls === "party" || cls === "whisper") sfx("whisper");
  flashChat();
  const d = document.createElement("div");
  d.className = cls;
  d.textContent = text;
  box.appendChild(d);
  while (box.children.length > 80) box.firstChild.remove();
  box.scrollTop = box.scrollHeight;
}

// =====================================================================
// chat box (Enter to type). Also hidden test commands.
// =====================================================================
const chatInput = $("chatInput");
// the chat log stays folded away: it opens while you type (or tap the field) and folds again after
const chatBox = $("chat");
let chatFoldT = null, flashT = null;
chatInput.addEventListener("focus", () => { clearTimeout(chatFoldT); chatBox.classList.add("open"); $("chatLog").scrollTop = 1e9; });
chatInput.addEventListener("blur", () => { chatFoldT = setTimeout(() => chatBox.classList.remove("open"), 2500); });
$("chatLog").addEventListener("pointerdown", () => { clearTimeout(chatFoldT); chatFoldT = setTimeout(() => { if (document.activeElement !== chatInput) chatBox.classList.remove("open"); }, 6000); });
function flashChat() {                       // a new line shows for a moment above the field
  if (chatBox.classList.contains("open")) return;
  chatBox.classList.add("peek"); clearTimeout(flashT); flashT = setTimeout(() => chatBox.classList.remove("peek"), 3500);
}
addEventListener("keydown", ev => {
  if (ev.key === "Enter" && P && document.activeElement !== chatInput && document.activeElement?.tagName !== "INPUT") {
    ev.preventDefault(); chatInput.focus();
  }
});
chatInput.addEventListener("keydown", ev => {
  ev.stopPropagation();                                // typing never triggers hotkeys
  if (ev.key === "Escape") { chatInput.value = ""; chatInput.blur(); }
  if (ev.key !== "Enter") return;
  const text = chatInput.value.trim();
  chatInput.value = "";
  chatInput.blur();
  if (!text || !P) return;
  if (runSecretCommand(text)) return;
  if (NET.on) return netChat(text);
  log(`${P.name} : ${text}`, "say");
});

// level up properly so status / skill points come with it
function setBaseLevel(target) {
  target = clamp(Math.floor(target), 1, 99);
  while (P.baseLv < target) { P.baseLv++; P.statPts += Math.floor(P.baseLv / 5) + 3; }
  const was = P.baseLv;
  if (P.baseLv > target) P.baseLv = target;
  P.bexp = 0; cartLevelCheck(was);
}
function setJobLevel(target) {
  target = clamp(Math.floor(target), 1, jobMax());
  if (target > P.jobLv) P.skillPts += target - P.jobLv;
  P.jobLv = target;
  P.jexp = 0;
}
function findJob(name) {
  const n = name.trim().toLowerCase();
  return Object.keys(JOBS).find(id => id === n || JOBS[id].name.toLowerCase() === n || JOBS[id].en.toLowerCase() === n);
}
// switch job without losing Job Level; that job's skill points start fresh
function switchJob(id, bare = false) {
  const J = JOBS[id];
  const keep = new Set(["novice", id, J.from].filter(Boolean));          // a second job keeps its first job's skills
  Object.keys(P.skills).forEach(sid => { if (!keep.has(SKILLS[sid]?.job)) delete P.skills[sid]; });
  P.hotbar = P.hotbar.map(s => (s && s.t === "skill" && !keep.has(SKILLS[s.id]?.job) ? null : s));
  P.job1 = J.from || null;
  P.job = id;
  P.riding = null;
  P.jobLv = Math.min(P.jobLv, jobMax());
  P.jexp = 0;
  const noviceSpent = (P.skills.bash || 0) + (P.skills.regen || 0);
  P.skillPts = id === "novice" ? Math.max(0, P.jobLv - 1 - noviceSpent) : P.jobLv - 1;   // 1 point per job level, first skill free
  if (J.weapon && !bare) {
    addItem(J.weapon);
    P.equip.weapon = J.weapon;
    P.skills[J.skill] = 1;
    const i = P.hotbar.findIndex(s => !s);
    if (i >= 0) P.hotbar[i] = { t: "skill", id: J.skill };
  } else if (bare) {                                           // /setjob_cha: the new job starts with empty hands
    P.equip.weapon = null;
    if (J.skill) { P.skills[J.skill] = 1; const i = P.hotbar.findIndex(s => !s); if (i >= 0 && !P.hotbar.some(s => s && s.id === J.skill)) P.hotbar[i] = { t: "skill", id: J.skill }; }
  } else if (P.equip.weapon && ITEMS[P.equip.weapon].jobs && !ITEMS[P.equip.weapon].jobs.includes("novice")) {
    P.equip.weapon = P.inv.pisau_dapur ? "pisau_dapur" : null;
  }
  const pos = player.obj.position.clone(), rot = player.obj.rotation.y;
  buildPlayerModel();
  player.obj.position.copy(pos); player.obj.rotation.y = rot;
  fx.sparkles(player.obj, "#ffd86b", 24, 1.3);
  renderHotbar();
}
function runSecretCommand(text) {
  // /unstuck: step to the nearest open ground · /town: back to Kota Nusa
  if (/^\/(unstuck|stuck|lepas)$/i.test(text.trim())) {
    if (P.run || MAPS[mapId].dungeon) { log("Di dalam run, pakai Keluar di kotak run. (In a run, use Leave.)", "sys"); return true; }
    const me = player.obj.position;
    let best = null;
    for (let r = 1; r < 30 && !best; r += 0.75) for (let a = 0; a < Math.PI * 2; a += 0.3) {
      const x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r;
      if (!blocked(x, z, 0.8)) { best = [x, z]; break; }
    }
    player.dest = null; player.target = null; player.sitting = false; player.action = null;
    if (best) { me.set(best[0], 0, best[1]); fx.sparkles(player.obj, "#8fe0ff", 16, 0.8); log("Kamu dipindah ke tempat terbuka. (Moved to open ground.)", "sys"); }
    else loadMap(mapId, null);
    save(); return true;
  }
  if (/^\/(town|kota|pulang)$/i.test(text.trim())) {
    if (P.run) { P.run = null; renderRunHud(); }
    if (player.dead) { player.dead = false; P.hp = Math.max(1, Math.floor(derived().maxHp / 2)); }
    goHome(); log(`Kembali ke ${MAPS[P.savePoint?.map]?.name || "Kota Nusa"}. (Back to your save point.)`, "sys"); return true;
  }
  if (/^\/memo\s*$/i.test(text)) {                            // remember this spot for Pintu Gaib (Warp Portal)
    const n = Math.max(0, (P.skills.pintu_gaib || 0) - 1), m = MAPS[mapId];
    if (!n) { log("Butuh Pintu Gaib Lv 2 untuk mengingat tempat. (You need Warp Portal Lv 2 to remember places.)", "sys"); return true; }
    if (P.run || m.dungeon || m.room) { log("Tempat ini tidak bisa diingat. (This place can't be remembered.)", "sys"); return true; }
    const pos = [+player.obj.position.x.toFixed(1), +player.obj.position.z.toFixed(1)];
    P.memo = [{ map: mapId, pos }, ...(P.memo || []).filter(d => d.map !== mapId)].slice(0, n);
    log(`Tempat diingat: ${m.name}. (Remembered: ${m.en}.) ${P.memo.map((d, i) => `${i + 1}. ${MAPS[d.map]?.en}`).join(", ")}`, "sys"); save();
    return true;
  }
  if (/^\/immortal\s*$/i.test(text)) {                       // /immortal: no damage at all (toggle)
    player.immortal = !player.immortal;
    if (player.immortal) { const D = derived(); P.hp = D.maxHp; updateHud(); }
    log(player.immortal ? "Kebal: tidak menerima damage. (Immortal: you take no damage. /immortal again to turn it off.)" : "Kebal mati. (Immortal off.)", "sys");
    return true;
  }
  const jc = text.match(/^\/setjob_cha\s+(.+)$/i);
  if (jc) {
    const id = findJob(jc[1]);
    if (!id) return true;                                    // unknown job: stay silent
    switchJob(id, true);
    const D = derived(); P.hp = D.maxHp; P.sp = D.maxSp;
    updateHud(); renderOpenWindows(); save();
    return true;
  }
  const sg = text.match(/^\/setgender_spe\s+(m|f|male|female|l|p)\s*$/i);
  if (sg) {                                                  // /setgender_spe m | f
    const g = /^(f|female|p)$/i.test(sg[1]) ? "f" : "m";
    P.look = { ...(P.look || defaultLook(g)), gender: g };
    rebuildPlayerKeepPos(); fx.sparkles(player.obj, "#ff9bd2", 16, 1.0);
    log(g === "f" ? "Sekarang perempuan. (Now female.)" : "Sekarang laki-laki. (Now male.)", "sys");
    updateHud(); save();
    return true;
  }
  const ai = text.match(/^\/additem_spe\s+(.+?)(?:\s+(\d+))?\s*$/i);
  if (ai) {                                                  // /additem_spe <item id, name or English name> [amount]
    const id = findItem(ai[1]);
    if (!id) { log(`Barang "${ai[1]}" tidak ditemukan. (No item called "${ai[1]}".)`, "sys"); return true; }
    const n = Math.max(1, Math.min(9999, +(ai[2] || 1)));
    addItem(id, n);
    log(`+${n} ${ITEMS[id].name}`, "sys");
    updateHud(); renderOpenWindows(); save();
    return true;
  }
  const m = text.match(/^\/(setbase_spe|setjob_spe|setgold_spe)\s+(\d+)$/i);
  if (!m) return false;
  const n = +m[2], cmd = m[1].toLowerCase();
  if (cmd === "setbase_spe") setBaseLevel(n);
  if (cmd === "setjob_spe") setJobLevel(n);
  if (cmd === "setgold_spe") P.zeny = Math.min(n, 999999999);
  const D = derived();
  P.hp = D.maxHp; P.sp = D.maxSp;
  floatText(headPos(player), "✦", "lvl");
  updateHud(); renderOpenWindows(); save();
  return true;
}

// =====================================================================
// save / load
// =====================================================================
function save() {
  if (!P) return;
  if (!MAPS[mapId]?.dungeon) P.pos = [player.obj.position.x, player.obj.position.z];
  if (NET.on) { NET.send({ t: "save", data: { ...P, run: null } }); return; }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(P)); } catch {}
}
function loadSave() { try { return migrateSave(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch { return null; } }
setInterval(save, 10000);
addEventListener("beforeunload", save);

// =====================================================================
// update loop
// =====================================================================
const tmp = new THREE.Vector3();
function moveToward(obj, tx, tz, speed, dt, r = 0.45) {
  const dx = tx - obj.position.x, dz = tz - obj.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.05) return true;
  const step = Math.min(dist, speed * dt);
  const nx = obj.position.x + (dx / dist) * step, nz = obj.position.z + (dz / dist) * step;
  obj.rotation.y = Math.atan2(dx, dz);
  if (!moveBlocked(nx, nz, r)) { obj.position.x = nx; obj.position.z = nz; }
  else if (!moveBlocked(nx, obj.position.z, r)) obj.position.x = nx;    // slide along walls
  else if (!moveBlocked(obj.position.x, nz, r)) obj.position.z = nz;
  else return true;                                                     // stuck
  return dist - step < 0.05;
}
const distTo = (a, b) => Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);

function animate(obj, moving, dt, speed = 1) {
  const p = obj.userData.parts;
  if (!p) return;
  obj.userData.t = (obj.userData.t || 0) + dt * (moving ? 9 * speed : 2);
  const t = obj.userData.t;
  const sw = moving ? Math.sin(t) * 0.7 : 0;
  if (p.legL) { p.legL.rotation.x = sw; p.legR.rotation.x = -sw; }
  if (p.armL) { p.armL.rotation.x = -sw * 0.8; p.armR.rotation.x = sw * 0.8; }
  p.body.position.y = moving ? Math.abs(Math.sin(t)) * 0.06 : Math.sin(t) * 0.015;
  // squash and stretch, breathing, tail wag, head bob, ear twitches
  const u = obj.userData, sq = moving ? Math.sin(t * 2) * 0.035 : Math.sin(t * 0.9) * 0.02;
  p.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
  if (u.tail) { u.tail.rotation.y = Math.sin(t * (moving ? 1 : 1.6)) * (moving ? 0.25 : 0.4); u.tail.rotation.x = moving ? 0.1 : Math.sin(t * 0.7) * 0.08; }
  if (p.headG && (u.kind === "beast" || u.kind === "bird")) p.headG.rotation.x += moving ? Math.sin(t * 2) * 0.06 : Math.sin(t * 0.45) * 0.05;
  if (p.headG && !moving && (u.kind === "beast" || u.kind === "bird")) p.headG.rotation.y += Math.sin(t * 0.23) * 0.25;
  if (u.ears) { const tw = Math.sin(t * 0.8 + (u.earSeed ??= Math.random() * 9)) > 0.96 ? 0.35 : 0; u.ears.forEach((e, i) => { e.userData.r0 ??= e.rotation.x; e.rotation.x = e.userData.r0 - (i ? tw : tw * 0.5); }); }
  if (u.trunk) u.trunk.rotation.x = Math.sin(t * 0.8) * 0.15;
  if (obj.userData.kind === "chicken" && p.headG) p.headG.position.z = 0.3 + (moving ? Math.sin(t * 1.5) * 0.06 : 0);
  if (obj.userData.swing > 0) {
    obj.userData.swing -= dt;
    const k = Math.sin((obj.userData.swing / 0.3) * Math.PI);
    if (obj.userData.kind === "beast") p.body.position.z = 0.4 * k;   // lunge / bite
    else if (p.armR) p.armR.rotation.x = -1.8 * k;
    else if (obj.userData.kind === "chicken") p.headG.position.z = 0.3 + 0.25 * k;      // chicken peck
    else p.body.position.z = 0.35 * k;
  }
}

let last = performance.now();
let coordT = 0;
let fpsT = 0, fpsN = 0, fpsChecks = 0;
function fpsWatch(dt) {
  if (gfxChoice !== "auto" || fpsChecks > 3 || document.hidden) return;
  fpsT += dt; fpsN++;
  if (fpsT < 5) return;
  const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; fpsChecks++;
  const lv = gfxLevel(), down = lv === "high" ? "med" : lv === "med" ? "low" : lv === "low" ? "vlow" : null;
  if (fps < 32 && down) {
    gfxAuto = down; try { localStorage.setItem(GFX_KEY + "-auto", down); } catch {}
    applyGfx(down);
    log(`Grafis diturunkan ke ${({ med: "Sedang", low: "Ringan", vlow: "Sangat Ringan" })[down]} supaya lancar, ${Math.round(fps)} FPS. (Graphics lowered to ${({ med: "Medium", low: "Low", vlow: "Very Low" })[down]} for smoother play: Settings.)`, "sys");
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const realDt = Math.min(0.05, (now - last) / 1000);
  if (P) fpsWatch((now - last) / 1000);
  last = now;
  if (slowT > 0) { slowT -= realDt; if (slowT <= 0) timeScale = 1; }
  const dt = realDt * timeScale;
  if (!P || !player.obj) { titleFrame(dt); renderer.render(scene, camera); return; }
  const D = derived();
  const me = player.obj;

  // ---------- player ----------
  joyTick(); kbTick(realDt);
  let moving = false;
  if (!player.dead && !player.sitting) {
    if (mouseDown && lastMouse && !player.target) {        // hold to keep walking toward the cursor
      holdTimer += dt;
      if (holdTimer > 0.15) { holdTimer = 0; const p = pick(lastMouse); if (p.point) player.dest = p.point.clone(); }
    }
    const sup = player.support;
    if (sup && !player.action) {
      const tg = sup.target;
      const dist = tg.type === "self" ? 0 : distTo(me, tg.obj);
      if ((tg.type === "monster" && tg.hp <= 0) || player.dead) player.support = null;
      else if (dist > (SKILLS[sup.id].range || 7)) { moveToward(me, tg.obj.position.x, tg.obj.position.z, D.speed, dt); moving = true; }
      else {
        if (tg.type !== "self") me.rotation.y = Math.atan2(tg.obj.position.x - me.position.x, tg.obj.position.z - me.position.z);
        player.support = null;
        applySupport(sup.id, sup.lv, tg);
      }
    }
    selRingTick();
    const t = player.target;
    if (t) {
      if (t.type === "monster") {
        if (t.hp <= 0) player.target = null;
        else {
          const pend = player.pendingSkill;
          const reach = pend ? SKILLS[pend.id].range || 1.6 : D.range;
          const face = () => (me.rotation.y = Math.atan2(t.obj.position.x - me.position.x, t.obj.position.z - me.position.z));
          if (player.action) { if (!player.action.spin && !player.action.move) face(); }
          else if (distTo(me, t.obj) > reach) { moveToward(me, t.obj.position.x, t.obj.position.z, D.speed, dt); moving = true; }
          else {
            face();
            if (pend) {
              player.pendingSkill = null;
              if (P.sp >= SKILLS[pend.id].sp(pend.lv)) { doSkill(pend.id, pend.lv, t); player.atkTimer = D.delay; }
              else log("SP tidak cukup. (Not enough SP.)", "sys");
            } else if (player.atkTimer <= 0) { doAttack(t); player.atkTimer = D.delay; }
          }
        }
      } else {
        const reach = t.type === "loot" ? 1.0 : t.type === "chest" ? 1.8 : t.type === "npc" ? NPC_TALK : 2.4;
        if (distTo(me, t.obj) > reach) { moveToward(me, t.obj.position.x, t.obj.position.z, D.speed, dt); moving = true; }
        else {
          player.target = null;
          if (t.type === "npc") { me.rotation.y = Math.atan2(t.obj.position.x - me.position.x, t.obj.position.z - me.position.z); t.onTalk(); }
          if (t.type === "loot" && t.netId) NET.send({ t: "pick", id: t.netId });
          else if (t.type === "loot") {
            addItem(t.id, t.qty); log(`Mengambil ${ITEMS[t.id].name}${t.qty > 1 ? " x" + t.qty : ""}.`, "loot");
            removeEntity(t); renderOpenWindows(); renderHotbar();
          }
          if (t.type === "pc") pcMenu(t);
          if (t.type === "portal") { t.waitLeave = true; usePortal(t); return; }
          if (t.type === "chest") openChest(t);
        }
      }
    } else if (player.dest) {
      moving = !moveToward(me, player.dest.x, player.dest.z, D.speed, dt);
      if (!moving) player.dest = null;
    }
    if (!moving && !player.target && !player.dest && !player.action && !joy && !player.sitting && !player.dead) unstack(me);
  }
  player.atkTimer -= dt;
  // ---------- current action (attack / skill animation) ----------
  const A = player.action;
  let actionState = null;
  if (A) {
    A.t += dt;
    const k = Math.min(1, A.t / A.dur);
    actionState = { name: A.pose, k };
    if (A.move) {
      const mv = A.move;
      if (k <= mv.until) {
        const mk = k / mv.until;
        me.position.lerpVectors(mv.from, mv.to, mk);
        me.position.y = mv.height * Math.sin(Math.PI * mk);
      } else if (mv.back) me.position.lerpVectors(mv.to, mv.from, Math.min(1, (k - mv.until) / (1 - mv.until)));
      else me.position.y = 0;
    }
    if (A.spin) me.rotation.y += dt * 20;
    A.impacts.forEach(im => { if (!im.done && k >= im.at) { im.done = true; im.fn(); } });
    if (A.t >= A.dur) {
      A.impacts.forEach(im => { if (!im.done) { im.done = true; im.fn(); } });
      me.position.y = 0;
      player.action = null;
      A.after && A.after();
    }
  }
  if (player.nudge) {                                   // Pemburu steps back after a shot
    const n = player.nudge; n.t += dt;
    me.position.lerpVectors(n.from, n.to, Math.min(1, n.t / n.dur));
    if (n.t >= n.dur) player.nudge = null;
  }
  let dodge = 0;
  if (player.dodge > 0) { player.dodge -= dt; dodge = player.dodgeDir * Math.sin(Math.PI * Math.max(0, player.dodge) / 0.3); }
  if (player.flinch > 0) player.flinch -= dt;
  player.combatT = Math.max(0, (player.combatT || 0) - dt);
  const inCombat = player.combatT > 0 || (player.target && player.target.type === "monster");
  animateRig(me, dt, {
    moving: moving && !player.dead, speed: 1.1, sit: player.sitting, sitStyle: P.job, action: player.dead ? null : actionState, dead: player.dead,
    combat: inCombat && !player.dead, style: styleOf(P.job, P.equip.weapon),
    flinch: player.dead ? 0 : Math.max(0, player.flinch || 0) / 0.2, dodge,
  });
  if (moving && !player.action) { stepT -= dt; if (stepT <= 0) { stepT = 0.32; sfx("step", { k: MAPS[mapId]?.cave ? 1.4 : 1 }); } } else stepT = 0;
  // boss music while a boss is close and fighting
  bossMusicT -= dt;
  if (bossMusicT <= 0) {
    bossMusicT = 1;
    const near = bossEntity && bossEntity.hp > 0 && entities.includes(bossEntity) && distTo(bossEntity.obj, me) < 22 && (bossEntity.target === "player" || bossEntity.hp < bossEntity.maxHp);
    startMusic(near ? "boss" : moodFor(mapId));
  }
  if (player.hurt > 0) player.hurt -= dt;
  // NPCs breathe and look around
  for (const e of entities) if (e.type === "npc") {
    let walking = false;
    const w = e.wander;
    if (e.route && !dialogOpen) walking = routeTick(e, dt);
    if (w && !dialogOpen) {
      if (w.dest) { walking = !moveToward(e.obj, w.dest.x, w.dest.z, 2.2, dt, 0.3); if (!walking) { w.dest = null; w.wait = rand(1.5, 4); } }
      else if ((w.wait -= dt) <= 0) w.dest = { x: w.home.x + rand(-w.r, w.r), z: w.home.z + rand(-w.r, w.r) };
    }
    animateRig(e.obj, dt, { moving: walking, speed: e.route ? e.route.speed / 2.2 : 0.8, idleStyle: e.idle });
    if (e.blessT > 0 && (e.blessT -= dt) <= 0) { e.blessFx.stop(); e.blessFx = null; }
  }
  npcVrmTick(entities, me.position, dt); pcVrmTick(entities, me.position, dt);                 // the nearest NPCs on VRoid bodies (vrm_avatar.js)
  gameTick(dt);
  // Blessing timer
  tickBuffs(dt); statusTick(dt);
  const bl = player.buffs.berkah;
  if (bl) { bl.t -= dt; if (bl.t <= 0) { bl.fx.stop(); delete player.buffs.berkah; log("Berkah habis. (Blessing ended.)", "sys"); updateHud(); } }
  fx.update(dt);

  // ---------- regeneration ----------
  if (!player.dead) {
    const toughness = P.skills.regen || 0;
    if (player.immortal) { const mh = derived().maxHp; if (P.hp < mh) P.hp = mh; }           // /immortal: nothing wears it down
    player.regenT += dt * (player.sitting ? 2 : 1);
    if (player.regenT >= (moving ? 99 : 4) && P.hp < D.maxHp) {
      player.regenT = 0;
      P.hp = Math.min(D.maxHp, P.hp + Math.max(1, Math.floor(D.maxHp / 200 + P.vit / 5)) + toughness * 2);
      updateHud();
    }
    // Napas Pendekar / Semedi Batin / Doa Hening: extra recovery every 10 s while standing still
    const hpLv = learnedLv("napas_pendekar"), spLv = Math.max(learnedLv("semedi_batin"), learnedLv("doa_hening"));
    if ((hpLv || spLv) && !moving && !player.action) {
      player.passRegenT = (player.passRegenT || 0) + dt * (player.sitting ? 2 : 1);
      if (player.passRegenT >= 10) {
        player.passRegenT = 0;
        if (hpLv && P.hp < D.maxHp) { const a = hpLv * 5 + Math.floor(D.maxHp * hpLv * 0.002); P.hp = Math.min(D.maxHp, P.hp + a); floatText(headPos(player), "+" + a, "heal"); }
        if (spLv && P.sp < D.maxSp) { const a = spLv * 3 + Math.floor(D.maxSp * spLv * 0.002); P.sp = Math.min(D.maxSp, P.sp + a); floatText(headPos(player).add(new THREE.Vector3(0, 0.3, 0)), "+" + a + " SP", "heal"); }
        updateHud();
      }
    }
    player.spRegenT += dt * (player.sitting ? 2 : 1);
    if (player.spRegenT >= 6 && P.sp < D.maxSp) {
      player.spRegenT = 0;
      P.sp = Math.min(D.maxSp, P.sp + 1 + Math.floor(D.maxSp / 100 + P.int / 6));
      updateHud();
    }
  }

  // ---------- monsters ----------
  for (const m of entities) {
    if (m.type === "monster") updateMonster(m, dt);
    if (m.type === "portal") {
      m.obj.userData.spin.rotation.z += dt * 1.5;
      // walking onto the warp circle takes you through; you must step off first after arriving or using it
      const pd = Math.hypot(me.position.x - m.obj.position.x, me.position.z - m.obj.position.z);
      if (m.waitLeave === undefined) m.waitLeave = pd < 2.8;
      if (pd > 2.2) m.waitLeave = false;
      else if (pd < 1.15 && !m.waitLeave && !player.dead && !dialogOpen) { m.waitLeave = true; player.dest = null; player.target = null; usePortal(m); break; }
    }
    if (m.type === "loot") { m.life -= dt; m.obj.rotation.y += dt; if (m.life <= 0 && !m.netId) removeEntity(m); }
    if (m.type === "pc") updateRemote(m, dt);
  }
  respawnQueue = respawnQueue.filter(r => { r.t -= dt; if (r.t <= 0) { spawnMonster(r.kind, r.xr, r.zr); return false; } return true; });
  envT += dt;
  if (seaMesh) { seaMesh.material.map.offset.set(envT * 0.01, envT * 0.025); seaMesh.userData.foam.position.z = seaMesh.position.z - 25 + Math.sin(envT * 0.8) * 0.6; }
  if (world.userData.ghoib) world.userData.ghoib.forEach((o, i) => { if (o.geometry.type === "TorusGeometry") o.rotation.z += dt * 0.8; else o.material.opacity = 0.35 + Math.sin(performance.now() / 500 + i) * 0.12; });
  if (world.userData.smoke) world.userData.smoke.children.forEach(p => { p.position.y += dt * 2; p.rotation.y += dt * 0.1; if (p.position.y > 90) p.position.y = 32; });
  if (P.run) { P.run.t += realDt; runHudT -= realDt; if (runHudT <= 0) { runHudT = 0.5; renderRunHud(); } }
  updateBossBar();
  if (NET.on) netTick(realDt);

  // ---------- camera follows player ----------
  const target = me.position;
  if (cam.dist < camMin()) cam.dist += (camMin() - cam.dist) * Math.min(1, realDt * 10);
  camera.position.set(
    target.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
    target.y + Math.sin(cam.pitch) * cam.dist,
    target.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
  camera.lookAt(target.x, target.y + 1, target.z);
  if (shakeT > 0) { shakeT -= realDt; camera.position.x += rand(-0.15, 0.15); camera.position.y += rand(-0.15, 0.15); }
  sun.position.set(target.x + 18, 35, target.z + 12);
  sun.target.position.copy(target);

  // ---------- hover cursor ----------
  // the cursor shape under the mouse: not while the mouse is over a window, and 10 times a second is plenty
  if (lastMouse && !rightDrag && mouseOnView && (hoverT -= realDt) <= 0) {
    hoverT = 0.1;
    const p = pick(lastMouse);
    const e = p.entity;
    canvas.className = player.cast ? "cast" : !e ? "" : e.type === "monster" ? "attack" : e.type === "loot" ? "pick" : "talk";
  }

  renderer.render(scene, camera);
  if (STATS.on) statsFrame(dt);
  updateLabels();
  drawMinimap(realDt);
  phoneButtonsTick();
  systemsTick(dt);
  coordT -= dt;
  if (coordT <= 0) { coordT = 0.3; $("mapCoord").textContent = `${Math.round(me.position.x + 100)}, ${Math.round(me.position.z + 100)}`; }
}

function updateMonster(m, dt) {
  const d = m.def, o = m.obj, me = player.obj;
  if (m.state === "dead") {
    m.deadT -= dt;
    const fall = Math.min(1, (1.3 - m.deadT) / 0.35);        // tip over first...
    o.rotation.z = m.fallDir * (Math.PI / 2) * (1 - Math.pow(1 - fall, 3));
    if (m.deadT < 0.75) {                                    // ...then sink and fade away
      o.position.y -= dt * 0.8;
      o.scale.setScalar(Math.max(0.01, m.deadT / 0.75));
    }
    if (m.deadT <= 0) removeEntity(m);
    return;
  }
  m.atkTimer -= dt * (m.cursed > 0 ? 0.6 : 1);
  if (m.cursed > 0) m.cursed -= dt;
  if (m.weak > 0) m.weak -= dt;
  if (m.provoked > 0) m.provoked -= dt;
  let moving = false;
  if (m.stun > 0 && !m.netId) {                                 // stunned / frozen: stand still
    m.stun -= dt;
    if (m.stunFx) m.stunFx.rotation.y += dt * 4;
    if (m.stun <= 0 && m.stunFx) { m.obj.remove(m.stunFx); m.stunFx = null; }
    animateExtras(o, m.anim, false);
    return;
  }
  if (m.netId) {                                             // online: glide to where the server says
    const dx = m.tx - o.position.x, dz = m.tz - o.position.z, dd = Math.hypot(dx, dz);
    if (dd > 6) { o.position.x = m.tx; o.position.z = m.tz; }
    else if (dd > 0.02) { const k = Math.min(1, dt * 10); o.position.x += dx * k; o.position.z += dz * k; }
    let dr = m.try - o.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.rotation.y += dr * Math.min(1, dt * 12);
    moving = m.mv || dd > 0.15;
    m.target = m.combat ? "player" : null;
  } else {
  // aggressive monsters notice the player
  if (!m.target && d.aggressive && !player.dead && !(player.safeT > 0) && distTo(o, me) < d.sight) { m.target = "player"; m.state = "chase"; }
  const scared = d.coward && m.hp < m.maxHp * 0.3;            // cowards run away when hurt
  if (m.target === "player" && scared) {
    const ax = o.position.x - me.position.x, az = o.position.z - me.position.z, al = Math.hypot(ax, az) || 1;
    moveToward(o, o.position.x + ax / al * 3, o.position.z + az / al * 3, d.speed * 0.5, dt, 0.4); moving = true;   // fleeing while hurt: half speed
    if (distTo(o, me) > 16) { m.target = null; m.state = "idle"; }
  } else if (m.target === "player") {
    if (player.dead || distTo(o, me) > 22) { m.target = null; m.state = "idle"; }
    else if (distTo(o, me) > d.range) { moveToward(o, me.position.x, me.position.z, d.speed * (m.cursed > 0 ? 0.45 : 1), dt, 0.4); moving = true; }
    else {
      o.rotation.y = Math.atan2(me.position.x - o.position.x, me.position.z - o.position.z);
      if (m.atkTimer <= 0) { monsterAttack(m); m.atkTimer = d.delay; }
    }
  } else {
    // looters go for items lying on the ground and keep them until they die
    const loot = d.looter && entities.find(e => e.type === "loot" && distTo(e.obj, o) < 7);
    if (loot) {
      if (moveToward(o, loot.obj.position.x, loot.obj.position.z, d.speed * 0.7, dt, 0.4)) { (m.looted ||= []).push(loot.id); removeEntity(loot); }
      moving = true;
    } else
    // wander
    if (m.dest) {
      moving = !moveToward(o, m.dest.x, m.dest.z, d.speed * 0.45, dt, 0.4);
      if (!moving) { m.dest = null; m.wait = rand(2, 6); }
    } else if ((m.wait -= dt) <= 0) {
      m.dest = { x: clamp(m.home.x + rand(-6, 6), -bounds.x + 1, bounds.x - 1), z: clamp(m.home.z + rand(-6, 6), -bounds.z + 1, bounds.z - 1) };
    }
  }
  }
  if (m.flinch > 0) m.flinch -= dt;
  if (!o.visible && !m.action && m.target !== "player") { m.anim += dt; o.position.y = d.float || 0; return; }   // out of sight: don't animate
  if (o.userData.rig) {
    let act = null;
    if (m.action) { m.action.t += dt; act = { name: m.action.name, k: Math.min(1, m.action.t / m.action.dur) }; if (m.action.t >= m.action.dur) m.action = null; }
    animateRig(o, dt, { moving, speed: d.speed / 3.2, combat: m.target === "player", style: d.style || (d.model.startsWith("tuyul") ? "twin" : "brawler"),
                        action: act, flinch: Math.max(0, m.flinch || 0) / 0.22 });
  } else {
    resetPose(o.userData.parts);
    animate(o, moving, dt, d.speed / 3);
    if (m.flinch > 0) { o.userData.parts.body.rotation.x = -0.45 * (m.flinch / 0.22); o.userData.parts.body.position.z = -0.15 * (m.flinch / 0.22); }
  }
  m.anim += dt;
  animateExtras(o, m.anim, moving);
  if (d.slam && m.target === "player" && !player.dead && !m.netId) bossSlam(m, dt);
  o.position.y = d.float ? d.float + Math.sin(m.anim * 2.2) * 0.15 : 0;
}

const v3 = new THREE.Vector3();
function updateLabels() {
  const all = entities.concat([{ obj: player.obj, label: player.label, height: player.height }]);
  for (const e of all) {
    v3.copy(e.obj.position); v3.y += (e.height || 2) + 0.25;
    v3.project(camera);
    // things far away are not shown: monsters fade out of sight, names only show up close
    const far = e.type && player.obj ? Math.hypot(e.obj.position.x - player.obj.position.x, e.obj.position.z - player.obj.position.z) : 0;
    if (e.type === "monster" || e.type === "pc" || e.type === "pet") e.obj.visible = far < G.far || e === player.target || e === player.selected;
    const near = far < (e.type === "npc" || e.type === "portal" ? 30 : 20) || e === player.target || e === player.selected;
    const vis = near && v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && !(e.type === "monster" && e.hp <= 0) && !(e.type === "npc" && !e.obj.visible);
    e.label.style.display = vis ? "block" : "none";
    if (!vis) continue;
    e.label.style.left = ((v3.x + 1) / 2) * innerWidth + "px";
    e.label.style.top = ((1 - v3.y) / 2) * innerHeight + "px";
    if (e.type === "monster") {
      const onMe = NET.on && e.netId ? !!e.combat && e.combat === NET.id : e.target === "player";   // this monster is after you
      if (onMe !== !!e.aggroMe) { e.aggroMe = onMe; e.label.classList.toggle("aggro", onMe); }
      const bar = e.label.querySelector(".mhp");
      bar.style.visibility = e.hp < e.maxHp ? "visible" : "hidden";
      bar.firstChild.style.width = (e.hp / e.maxHp) * 100 + "%";
    }
  }
}

// =====================================================================
// town people
// =====================================================================
// town life: storytellers who walk their own routes (in and out of buildings) and the kids' daily games
// =====================================================================
const LIFE_TOWNS = ["kota", ...CITY_ORDER.filter(c => c !== "kota")];
const TOWN_PEOPLE = {   // [adult man, adult woman, kid] who tell stories; [game leader, two friends] and the game they play
  kota: { tell: [["Pak Darmaji", "m"], ["Bu Lastri", "f"], ["Tono", "m", 1]], game: "hide", kids: [["Dimas", "m"], ["Sinta", "f"], ["Rio", "m"]] },
  bandar: { tell: [["Daeng Sore", "m"], ["Bu Hasnah", "f"], ["Ical", "m", 1]], game: "tag", kids: [["Andi", "m"], ["Nur", "f"], ["Baso", "m"]] },
  kotaraja: { tell: [["Ki Sastro", "m"], ["Nyai Sekar", "f"], ["Wulan", "f", 1]], game: "hide", kids: [["Bagas", "m"], ["Ayu", "f"], ["Joko", "m"]] },
  barisan: { tell: [["Pak Datuk", "m"], ["Amai Rosna", "f"], ["Buyung", "m", 1]], game: "tag", kids: [["Rani", "f"], ["Upik", "f"], ["Malin", "m"]] },
  betang: { tell: [["Pak Lawai", "m"], ["Indu Imang", "f"], ["Utuh", "m", 1]], game: "hide", kids: [["Juan", "m"], ["Lina", "f"], ["Ayus", "m"]] },
  puri: { tell: [["Pan Wayan", "m"], ["Men Kadek", "f"], ["Putu", "f", 1]], game: "tag", kids: [["Komang", "m"], ["Ketut", "f"], ["Nyoman", "m"]] },
  sumba: { tell: [["Ama Lede", "m"], ["Ina Rambu", "f"], ["Umbu Kecil", "m", 1]], game: "hide", kids: [["Rambu", "f"], ["Umbu", "m"], ["Lede", "m"]] },
};
const FOLK_SHIRTS = ["#b8322a", "#2f62b8", "#3c8a4a", "#e0b04a", "#7a46b4", "#e8e0d0", "#c4407e", "#24a0a0", "#8a5a2a", "#4a6a8a"];
const FOLK_SKIN = ["#8f5d3a", "#a8724a", "#b07a52", "#c98f62", "#d8a47a"];
function folkLook(g, kid, k) {          // everyday clothes: a shirt, trousers or a sarong skirt, sometimes a hat
  const r = () => rng(), sh = FOLK_SHIRTS[(k * 3 + Math.floor(r() * 4)) % FOLK_SHIRTS.length];
  return { shirt: sh, pants: g === "f" ? "#e8dcc4" : ["#2a3a6a", "#3a2a1f", "#4a4a4a"][k % 3], robe: g === "f" && !kid ? ["#6a4a8a", "#8a3a2a", "#2a5a4a"][k % 3] : g === "f" ? sh : null,
    skin: FOLK_SKIN[(k * 2 + Math.floor(r() * 3)) % FOLK_SKIN.length], hat: !kid && g === "m" && k % 2 ? ["peci", "caping", "blangkon"][k % 3] : null, hatColor: "#2a2a2a", kid: !!kid,
    look: { gender: g, hair: g === "f" ? [5, 3, 6, 12][k % 4] : [1, 2, 0, 4][k % 4], hairColor: kid ? [0, 1, 0, 2][k % 4] : [0, 0, 5, 1][k % 4], face: (k + 1) % 5 } };
}

// ---------- a walking grid for the town, and paths around houses, trees and walls ----------
let NAV = null;
function navGrid() {
  const S = 0.5, bx = Math.min(bounds.x - 1.5, 34), bz = Math.min(bounds.z - 1.5, 34);
  const W = Math.floor(2 * bx / S) + 1, H = Math.floor(2 * bz / S) + 1, g = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = moveBlocked(-bx + i * S, -bz + j * S, 0.42) ? 1 : 0;
  const N = { S, bx, bz, W, H, g, ci: x => Math.round((x + bx) / S), cj: z => Math.round((z + bz) / S), x: i => -bx + i * S, z: j => -bz + j * S };
  N.ok = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !g[j * W + i];
  N.free = (x, z) => N.ok(N.ci(x), N.cj(z));
  N.snap = (x, z) => {                         // the nearest walkable cell
    const i0 = N.ci(x), j0 = N.cj(z);
    for (let r = 0; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.max(Math.abs(di), Math.abs(dj)) === r && N.ok(i0 + di, j0 + dj)) return [i0 + di, j0 + dj];
    return null;
  };
  N.los = (ax, az, bx2, bz2) => { const d = Math.hypot(bx2 - ax, bz2 - az), n = Math.ceil(d / (S * 0.5)); for (let k = 1; k < n; k++) { const t = k / n; if (!N.free(ax + (bx2 - ax) * t, az + (bz2 - az) * t)) return false; } return true; };
  return N;
}
function navPath(N, ax, az, tx, tz) {
  const s = N.snap(ax, az), t = N.snap(tx, tz);
  if (!s || !t) return null;
  const W = N.W, start = s[1] * W + s[0], goal = t[1] * W + t[0];
  const gs = new Float32Array(W * N.H).fill(Infinity), came = new Int32Array(W * N.H).fill(-1), closed = new Uint8Array(W * N.H);
  const heap = [[0, start]]; gs[start] = 0;
  const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const h = c => Math.hypot((c % W) - t[0], Math.floor(c / W) - t[1]);
  let it = 0;
  while (heap.length && it++ < 40000) {
    const [, c] = pop();
    if (c === goal) break;
    if (closed[c]) continue; closed[c] = 1;
    const ci = c % W, cj = Math.floor(c / W);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = ci + di, nj = cj + dj;
      if (!N.ok(ni, nj) || (di && dj && (!N.ok(ci + di, cj) || !N.ok(ci, cj + dj)))) continue;   // no cutting corners
      const n = nj * W + ni, ng = gs[c] + (di && dj ? 1.414 : 1);
      if (ng < gs[n]) { gs[n] = ng; came[n] = c; push([ng + h(n), n]); }
    }
  }
  if (came[goal] < 0 && goal !== start) return null;
  const cells = []; for (let c = goal; c >= 0 && c !== start; c = came[c]) cells.push(c); cells.push(start); cells.reverse();
  const pts = cells.map(c => ({ x: N.x(c % W), z: N.z(Math.floor(c / W)) }));
  const out = [pts[0]];                                // keep only the corners: straight lines wherever nothing is in the way
  for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !N.los(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--; out.push(pts[j]); i = j; }
  return out;
}
function navSpot(N, cx, cz, r0, r1, tries = 60) {     // a random walkable spot r0..r1 from (cx, cz)
  for (let k = 0; k < tries; k++) { const a = rng() * Math.PI * 2, r = r0 + rng() * (r1 - r0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (N.free(x, z) && N.free(x + 0.6, z) && N.free(x - 0.6, z) && N.free(x, z + 0.6) && N.free(x, z - 0.6)) return [x, z]; }
  return null;
}
// a closed loop through some spots of the town, going in and out of a shop door now and then
function navLoop(N, sx, sz, doors) {
  const stops = [];
  const n = 4 + Math.floor(rng() * 2);
  for (let k = 0; k < n; k++) { const p = navSpot(N, 0, 0, 4, 24); if (p) stops.push({ x: p[0], z: p[1], wait: 2 + rng() * 5 }); }
  if (doors.length) { const d = doors[Math.floor(rng() * doors.length)]; stops.splice(1 + Math.floor(rng() * (stops.length - 1)), 0, { x: d[0], z: d[1], door: true }); }
  const pts = []; let px = sx, pz = sz;
  for (const s of [...stops, { x: sx, z: sz, wait: 4 }]) {
    const p = navPath(N, px, pz, s.x, s.z);
    if (!p) continue;
    p.slice(1).forEach((q, i, a) => pts.push(i === a.length - 1 ? { ...q, wait: s.wait, door: s.door } : q));
    px = s.x; pz = s.z;
  }
  return pts.length > 2 ? pts : null;
}
function stepTo(obj, x, z, speed, dt) {              // walk a path point (the path is already clear)
  const dx = x - obj.position.x, dz = z - obj.position.z, d = Math.hypot(dx, dz);
  if (d < 0.06) return true;
  const s = Math.min(d, speed * dt);
  obj.position.x += dx / d * s; obj.position.z += dz / d * s;
  const want = Math.atan2(dx, dz); let dr = want - obj.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); obj.rotation.y += dr * Math.min(1, dt * 10);
  return d - s < 0.06;
}
const facePlayer = e => { if (player.obj) e.obj.rotation.y = Math.atan2(player.obj.position.x - e.obj.position.x, player.obj.position.z - e.obj.position.z); };

let STORIES = null;
function townLife(town) {
  const T = TOWN_PEOPLE[town];
  if (!T) return;
  NAV = navGrid();
  STORIES ||= buildStories(MONSTERS, ITEMS, MAPS, DUNGEONS);
  const doors = entities.filter(e => e.type === "portal" && /^(in_|toko$)/.test(e.to)).map(e => [e.obj.position.x, e.obj.position.z]);
  const ti = LIFE_TOWNS.indexOf(town);
  T.tell.forEach(([name, g, kid], k) => {
    const S = STORIES[Math.min(STORIES.length - 1, Math.floor((ti * 3 + k) * STORIES.length / (LIFE_TOWNS.length * 3)))];
    const at = navSpot(NAV, 0, 0, 5, 16) || [k * 2 - 2, 3];
    const e = addNPC(`story_${town}_${k}`, name, kid ? "Anak Kampung · Town Kid" : "Warga · Townsperson", at[0], at[1], folkLook(g, kid, ti + k * 3), null, rng() * 6);
    obstacles.pop();                                   // walkers don't keep a spot of their own
    e.onTalk = () => { if (e.route) e.route.hold = 14; facePlayer(e); tellStory(name, S, STORIES, { dialog, MONSTERS, ITEMS, log, kid: !!kid }); };
    const pts = navLoop(NAV, at[0], at[1], doors);
    if (pts) e.route = { pts, i: 0, speed: kid ? 2.3 : 1.5, hold: rng() * 3, inside: 0 };
  });
  kidsGame(town, T);
}
function routeTick(e, dt) {                           // returns true while walking
  const R = e.route;
  if (R.hold > 0) { R.hold -= dt; return false; }
  if (R.inside > 0) {                                  // inside the building
    if ((R.inside -= dt) <= 0) e.obj.visible = true;
    return false;
  }
  if (R.done) return false;
  const p = R.pts[R.i];
  if (!stepTo(e.obj, p.x, p.z, R.speed, dt)) return true;
  if (R.once && R.i >= R.pts.length - 1) { R.done = true; return false; }   // a one-way run (the games): stop at the end
  R.i = (R.i + 1) % R.pts.length;
  if (p.door) { e.obj.visible = false; R.inside = 6 + rng() * 10; if (player.target === e) player.target = null; }
  else if (p.wait) R.hold = p.wait;
  return false;
}

// ---------- the kids' games: hide and seek (Petak Umpet) or tag (Kejar-kejaran) ----------
// played privately: the kids who run and hide exist only for this player. Winning gives 5 Glass Marbles (5,000 r),
// once a day; the day turns at 07:00 Jakarta time (00:00 UTC).
const dayKey = () => Math.floor(Date.now() / 86400000);
let GAME = null;
function kidsGame(town, T) {
  const base = navSpot(NAV, 0, 0, 6, 14) || [3, 6];
  const [lname, lg] = T.kids[0];
  const leader = addNPC(`game_${town}`, lname, T.game === "hide" ? "Petak Umpet · Hide and Seek" : "Kejar-kejaran · Tag", base[0], base[1], folkLook(lg, 1, 7), null, rng() * 6);
  leader.onTalk = () => talkGameKid(town, T, leader);
}
function talkGameKid(town, T, leader) {
  facePlayer(leader);
  const name = leader.name, hide = T.game === "hide";
  if (GAME) return say(name, "Ayo, lagi main nih! (We're playing right now!)");
  if ((P.games || {})[town] === dayKey()) return say(name, "Hari ini sudah main, Kak! Besok lagi ya, jam 7 pagi.\nWe already played today! Come back tomorrow after 7 AM.");
  const rules = hide
    ? "Main petak umpet yuk! Kakak tutup mata, kami sembunyi. Temukan kami bertiga dalam 2 menit!\nLet's play hide and seek! Close your eyes, we hide. Find all three of us within 2 minutes!"
    : "Main kejar-kejaran yuk! Tangkap aku 3 kali dalam 1 menit, aku larinya cepat lho!\nLet's play tag! Catch me 3 times within 1 minute. I run fast!";
  dialog(name, rules + "\nHadiah: 5 Kelereng Kaca (Prize: 5 Glass Marbles).", [[hide ? "Ayo main! (Let's play!)" : "Siap! (Ready!)", () => (hide ? startHide(town, T, leader) : startTag(town, T, leader))], ["Nanti saja (Later)", null]]);
}
function gameHud(text) {
  let el = $("gameHud");
  if (!el) { el = document.createElement("div"); el.id = "gameHud"; document.body.appendChild(el); }
  el.style.display = text ? "block" : "none"; el.textContent = text || "";
}
function gameKid(id, name, g, x, z, k) {             // a kid who exists only for this player while the game runs
  const e = addNPC(id, name, "Teman main · Playmate", x, z, folkLook(g, 1, 7 + k), null, 0);
  obstacles.pop(); e.temp = true;
  return e;
}
function endGame(win) {
  const G = GAME; if (!G) return;
  GAME = null; gameHud(null);
  G.kids.forEach(k => removeEntity(k)); G.leader.obj.visible = true;
  $("blindOverlay")?.remove();
  if (win) {
    (P.games ||= {})[G.town] = dayKey();
    addItem("kelereng_kaca", 5); renderOpenWindows(); save();
    say(G.leader.name, `Kakak hebat! Ini hadiahnya: 5 Kelereng Kaca.\nYou win! Here's your prize: 5 Glass Marbles.`);
    log("Hadiah: 5 Kelereng Kaca. (Prize: 5 Glass Marbles, 1,000 r each at shops.)", "loot"); sfx("coin");
  } else say(G.leader.name, "Yah, waktu habis! Main lagi yuk, kapan saja. (Time's up! Play again whenever you like.)");
}
// hide and seek: the kids run (on the path grid) to hiding places close to walls, trees and houses, away from you
function startHide(town, T, leader) {
  const N = NAV, bx = leader.obj.position.x, bz = leader.obj.position.z;
  const spots = [];
  for (let k = 0; k < 400 && spots.length < 3; k++) {
    const p = navSpot(N, bx, bz, 9, 26, 1); if (!p) continue;
    const hidden = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !N.free(p[0] + dx * 0.9, p[1] + dz * 0.9));   // tucked against something
    if (!hidden || spots.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < 7)) continue;
    const path = navPath(N, bx, bz, p[0], p[1]); if (!path) continue;
    spots.push([p[0], p[1], path]);
  }
  if (spots.length < 3) return say(leader.name, "Wah, tempatnya kurang seru. Nanti saja ya. (Not a good place to hide today.)");
  leader.obj.visible = false;
  const kids = spots.map(([x, z, path], k) => {
    const [n, g] = T.kids[k];
    const e = gameKid(`hide_${k}`, n, g, bx + (k - 1) * 0.6, bz, k);
    e.route = { pts: path, i: 1, speed: 3.6, hold: 0, inside: 0, once: true };
    e.onTalk = () => found(e);
    return e;
  });
  GAME = { town, leader, kids, kind: "hide", t: 120, found: 0, giggle: 6, blind: 6 };
  const ov = document.createElement("div"); ov.id = "blindOverlay"; ov.textContent = "Tutup mata... 10 (Eyes closed...)"; document.body.appendChild(ov);
  function found(e) {
    if (!GAME || e.found || GAME.blind > 0) return;
    e.found = true; GAME.found++; facePlayer(e);
    floatText(headPos(e), "Ketemu!", "lvl"); sfx("talk", { gap: 0.2 });
    const back = navPath(NAV, e.obj.position.x, e.obj.position.z, bx + (GAME.found - 2) * 0.8, bz + 0.8);
    e.route = back ? { pts: back, i: 1, speed: 2.2, hold: 1, inside: 0, once: true } : null;
    if (GAME.found >= 3) setTimeout(() => endGame(true), 900);
  }
}
// tag: the kid runs from you along the path grid to spots away from you; touch it 3 times
function startTag(town, T, leader) {
  leader.obj.visible = false;
  const [n, g] = T.kids[0];
  const e = gameKid("tag_0", n, g, leader.obj.position.x, leader.obj.position.z, 0);
  e.onTalk = () => {};
  GAME = { town, leader, kids: [e], kind: "tag", t: 60, caught: 0, cool: 1 };
  fleeFrom(e);
}
function fleeFrom(e) {
  const N = NAV, px = player.obj.position.x, pz = player.obj.position.z, ex = e.obj.position.x, ez = e.obj.position.z;
  let best = null, bd = -1;
  for (let k = 0; k < 14; k++) { const p = navSpot(N, ex, ez, 5, 12, 6); if (!p) continue; const d = Math.hypot(p[0] - px, p[1] - pz) - 0.5 * Math.hypot(p[0] - ex, p[1] - ez); if (d > bd) { bd = d; best = p; } }
  const path = best && navPath(N, ex, ez, best[0], best[1]);
  e.route = path ? { pts: path, i: 1, speed: 0, hold: 0, inside: 0, once: true } : null;
  if (e.route) e.route.speed = derived().speed * 0.82;            // a little slower than you
}
function gameTick(dt) {
  const G = GAME; if (!G) return;
  if (mapId !== G.town) { GAME = null; gameHud(null); return; }
  if (G.blind > 0) {
    G.blind -= dt;
    const ov = $("blindOverlay"); if (ov) ov.textContent = `Tutup mata... ${Math.max(1, Math.ceil(G.blind / 0.6))} (Eyes closed...)`;
    if (G.blind <= 0) { ov?.remove(); sfx("talk", { gap: 0.2 }); log("Siap atau tidak, aku datang! (Ready or not, here I come!)", "npc"); }
    return;
  }
  G.t -= dt;
  if (G.kind === "hide") {
    gameHud(`Petak Umpet: ${G.found}/3 ketemu (found) · ${Math.ceil(G.t)}s`);
    if ((G.giggle -= dt) <= 0) { G.giggle = 9 + rng() * 6; const k = G.kids.filter(k => !k.found)[Math.floor(rng() * 3)]; if (k) floatText(headPos(k), "hihi...", "miss"); }
  } else {
    const e = G.kids[0];
    gameHud(`Kejar-kejaran: ${G.caught}/3 tertangkap (caught) · ${Math.ceil(G.t)}s`);
    G.cool -= dt;
    if (G.cool <= 0 && distTo(e.obj, player.obj) < 1.3) {
      G.caught++; G.cool = 1.2; floatText(headPos(e), G.caught >= 3 ? "Aduh, kena!" : "Kena!", "lvl"); sfx("talk", { gap: 0.2 });
      if (G.caught >= 3) { e.route = null; return endGame(true); }
      fleeFrom(e);
    } else if (!e.route || e.route.done || (distTo(e.obj, player.obj) < 4 && e.route.i >= e.route.pts.length - 1)) fleeFrom(e);
  }
  if (G.t <= 0) endGame(false);
}

// =====================================================================
function townNPCs() {
  addNPC("kades", "Pak Kades", "Village Head", 4, -6, { shirt: "#3a5a3a", pants: "#2a2a2a", hat: "peci", skin: "#b07a52", sash: "#6b4a2a", look: { gender: "m", hair: 0, hairColor: 5, face: 0 } }, talkKades);
  addNPC("gudang_kota", CITY_FOLK.kota.gudang, "Penjaga Gudang · Warehouse Keeper", -6.5, -11, { outfit: "merchant", shirt: "#6a5236", pants: "#2a2a2a", skin: "#a8724a", hat: "peci", look: { gender: "m", hair: 0, hairColor: 0, face: 1 } }, () => talkGudang(CITY_FOLK.kota.gudang), 0.4);
  addNPC("penjaga", "Mbak Sari", "Town Keeper", -4, -6, { shirt: "#3f6390", pants: "#2b3550", robe: "#2b3550", skin: "#cf9b70", look: { gender: "f", hair: 3, hairColor: 0, face: 2 } }, talkKeeper);
  addNPC("guru", "Guru Silat", "Pencak Silat Master", 6, 12, { outfit: "swordsman", shirt: "#1d1d1d", pants: "#1d1d1d", skin: "#a8724a", look: { gender: "m", hair: 4, hairColor: 5, face: 4 } }, talkGuru, Math.PI);
  addNPC("kusir", "Pak Kusir", "Cart Driver · Travel", 7, -10, { shirt: "#5a7a9a", pants: "#2a2a2a", hat: "caping", skin: "#a8724a", look: { gender: "m", hair: 0, hairColor: 0, face: 0 } }, talkKusir, -0.6);
  addNPC("pengepul", "Koh Ahong", "Collector", 14, 11, { outfit: "merchant", shirt: "#9a5a2a", pants: "#3a2a1f", skin: "#e0b48a", look: { gender: "m", hair: 8, hairColor: 0, face: 3 } }, talkCollector, -2.2);
  addNPC("polisi", "Pak Polisi", "Town Guard", 4, -33, { shirt: "#5a4a2a", pants: "#4a3a22", hat: "peci", skin: "#9a6440", sash: "#1c1c1e", weapon: "stick", look: { gender: "m", hair: 0, hairColor: 0, face: 1 } }, talkGuard, 0);
  addNPC("pakTua", "Mbah Karto", "Old Storyteller", 27.5, -6, { shirt: "#e8e0d0", pants: "#6a5a4a", hat: "blangkon", hatColor: "#5a3a22", skin: "#a8724a", look: { gender: "m", hair: 0, hairColor: 5, face: 2 } }, talkElder, -1.6);
  addNPC("pemain", "Mas Gendhing", "Gamelan Player", -22, 17.5, { shirt: "#2a2a2a", pants: "#2a2a2a", hat: "blangkon", hatColor: "#6b4a2a", skin: "#b07a52", sash: "#b8322a", look: { gender: "m", hair: 0, hairColor: 0, face: 3 } }, talkGamelan, 0);
  addNPC("budi", "Budi", "Village Kid", -6, 18, { shirt: "#e8443a", pants: "#2a3a6a", skin: "#c98f62", kid: true, look: { gender: "m", hair: 1, hairColor: 0, face: 3 } }, talkKid, 0, 5);
  addNPC("ani", "Ani", "Village Kid", 18, -4.5, { shirt: "#f2c230", pants: "#e8e0d0", robe: "#f2c230", skin: "#d8a47a", kid: true, look: { gender: "f", hair: 6, hairColor: 1, face: 3 } }, talkKid, 0, 4);
  addNPC("ibu", "Bu Siti", "Shopper", -26, 3.5, { shirt: "#3f6390", pants: "#2b3550", robe: "#6a4a8a", skin: "#cf9b70", look: { gender: "f", hair: 3, hairColor: 0, face: 2 } }, talkShopper, 0, 6);
}

// =====================================================================
// cities: save points, the Warehouse Keeper, the Ghoib Gate Master and each city's people
// =====================================================================
function setSavePoint(map, pos) { P.savePoint = { map, pos: [+pos[0].toFixed(1), +pos[1].toFixed(1)] }; }
function goHome() { const sp = P.savePoint && MAPS[P.savePoint.map] ? P.savePoint : { map: "kota", pos: [0, 6] }; loadMap(sp.map, sp.pos); }
// the Ghoib Gate: a dark stone gate with a glowing veil, and its master beside it
function ghoibGate(city, x, z, rot) {
  const g = B.ghoibGate(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
  const c = Math.cos(rot), sn = Math.sin(rot);
  for (const s2 of [-1, 1]) obstacles.push({ x: x + s2 * 2.4 * c, z: z - s2 * 2.4 * sn, r: 0.9 });
  obstacles.push({ x, z, r: 1.2 });
  world.userData.ghoib = []; g.traverse(o => { if (o.userData.ghoib) world.userData.ghoib.push(o); });
  const F = CITY_FOLK[city], fx2 = x + 3.4 * c + 1.6 * sn, fz2 = z - 3.4 * sn + 1.6 * c;
  addNPC("kuncen", F.kuncen, "Kuncen Gerbang Ghoib · Ghoib Gate Master", fx2, fz2,
    { shirt: "#2a2430", pants: "#1c1a20", robe: "#3a2a4a", sash: "#c88aff", hat: "blangkon", hatColor: "#2a2430", skin: "#9a6a4a", look: { gender: "m", hair: 0, hairColor: 5, face: 4 } },
    () => talkKuncen(city), rot);
}
function talkKuncen(city) {
  const F = CITY_FOLK[city];
  const dests = CITY_ORDER.filter(c => c !== city && MAPS[c]);
  dialog(F.kuncen, "Gerbang ghoib ini menembus ke kota-kota lain. Untuk sekarang, gratis.\nThis spirit gate opens onto the other cities. Free for now.",
    dests.map(c => [`${CITIES[c].name} (${CITIES[c].en}) · ${CITIES[c].region}`, () => {
      if (P.run) return say(F.kuncen, "Selesaikan dulu run-mu. (Finish your run first.)");
      sfx("portal"); loadMap(c, CITIES[c].gate); log(`Gerbang ghoib membawamu ke ${CITIES[c].name}. (The spirit gate takes you to ${CITIES[c].en}.)`, "sys");
    }]).concat([["Tidak jadi (Never mind)", null]]));
}
function talkGudang(name) {
  const n = Object.keys(P.storage || {}).length;
  dialog(name, `Titipkan barangmu di gudang, aman dan tidak ada batasnya. Untuk sekarang, gratis.\nStore your items here, safe and without limit. Free for now.\n(${n} jenis barang tersimpan · ${n} kinds stored)`,
    [["Buka gudang (Open storage)", () => { storeQ = ""; openWin("storeWin"); }], ["Tutup (Close)", null]]);
}
function talkInn(city, name) {
  dialog(name, `Selamat datang di ${CITIES[city].name}. Mau istirahat atau menyimpan titik pulang?\nWelcome! Rest here, or make this your save point.`, [
    ["Sembuhkan (Heal, free)", () => { const D = derived(); P.hp = D.maxHp; P.sp = D.maxSp; updateHud(); floatText(headPos(player), "Healed", "heal"); }],
    ["Simpan titik di sini (Save point here)", () => { setSavePoint(city, [player.obj.position.x, player.obj.position.z + 2]); save(); log(`Titik simpan: ${CITIES[city].name}. (Save point set.)`, "sys"); }],
    ["Tutup (Close)", null]]);
}
const shopTalk = (name, text, shop) => () => dialog(name, text, [["Beli / Jual (Buy / Sell)", () => openShop(shop)], ["Tutup (Close)", null]]);
const CITY_LOOK = {   // regional clothes for each city's people: shirt, pants, robe/sash, hat
  bandar:   ["#2f6a8a", "#2a3a4a", "#d6a23a", "bandana"], kotaraja: ["#2e5a3a", "#2a2420", "#d9b25a", "blangkon"], barisan: ["#8a2a2a", "#1c1c1e", "#d9b25a", "peci"],
  betang:   ["#1c1c1e", "#5a3a22", "#b8322a", "ikat_kepala"], puri: ["#f4efe2", "#3a2a22", "#d9b25a", "udeng_bali"], sumba: ["#6a3a22", "#3a2a1e", "#c9a868", "ikat_kepala"],
};
// shopkeepers who work inside their own building (maps.js buildRoom): Kota Nusa's, then every city's
const KOTA_KEEPERS = {
  smith: (x, z) => addNPC("pandai", "Pak Pandai Besi", "Blacksmith", x, z, { shirt: "#5a4636", pants: "#2c2c2c", skin: "#9a6440", hat: "bandana", hatColor: "#3a3a3a", look: { gender: "m", hair: 1, hairColor: 0, face: 1 } }, talkSmith, 0),
  alat: (x, z) => addNPC("jamu", "Mbok Jamu", "Herbal Seller", x, z, { shirt: "#c98a3a", pants: "#5a3a2a", robe: "#6b3f2a", skin: "#c49067", look: { gender: "f", hair: 5, hairColor: 1, face: 3 } }, talkJamu, 0),
  kue: (x, z) => addNPC("kue", "Nenek Kue", "Cake Seller", x, z, { shirt: "#8a4a6a", pants: "#4a2a3a", robe: "#6a3a5a", skin: "#c49067", look: { gender: "f", hair: 5, hairColor: 5, face: 2 } }, talkKue, 0),
  salon: (x, z) => addNPC("salon", "Mbak Ayu", "Hair Stylist", x, z, { shirt: "#d6679a", pants: "#3b2a4a", robe: "#b24f7e", skin: "#e3b38b", look: { gender: "f", hair: 6, hairColor: 9, face: 3 } }, () => talkSalon(), 0),
  tailor: (x, z) => addNPC("penjahit", "Bu Penjahit", "Tailor", x, z, { shirt: "#3f7f6a", pants: "#2a3a3a", robe: "#2f6a5a", skin: "#d8a47a", look: { gender: "f", hair: 4, hairColor: 2, face: 3 } }, talkTailor, 0),
};
function roomNPCs(kind, town, x, z) {
  if (town === "kota") return KOTA_KEEPERS[kind]?.(x, z);
  const F = CITY_FOLK[town], [shirt, pants, trim, hat] = CITY_LOOK[town];
  const i = { smith: 0, alat: 1, salon: 2, tailor: 3 }[kind], g = kind === "smith" ? "m" : "f";
  const look = { shirt, pants, robe: g === "f" ? trim : null, sash: g === "m" ? trim : null, hat: g === "m" ? hat : null, hatColor: trim,
    skin: ["#8f5d3a", "#a8724a", "#c98f62", "#b07a52"][i], look: { gender: g, hair: g === "f" ? [5, 3, 6, 12][i] : 1, hairColor: [0, 5, 1, 0][i], face: (i + 2) % 5 } };
  if (kind === "smith") { look.shirt = "#5a3a22"; look.hat = "bandana"; look.hatColor = "#3a3a3a"; return addNPC("pande_" + town, F.pande, "Pandai Besi · Blacksmith (Refine)", x, z, look, () => talkRefiner(F.pande), 0); }
  if (kind === "salon") return addNPC("salon_" + town, F.salon, "Penata Rambut · Hair Stylist", x, z, look, () => talkSalon(F.salon), 0);
  if (kind === "tailor") return addNPC("tailor_" + town, F.tailor, "Penjahit · Tailor", x, z, look, () => talkCityTailor(F.tailor, "tailor_" + town), 0);
  return addNPC("alat_" + town, F.alat, "Toko Alat · Tool Shop", x, z, look, shopTalk(F.alat, "Jamu, makanan, dan perlengkapan jalan.\nPotions, food and travel supplies.", "alat_" + town), 0);
}
function cityNPCs(id) {
  const F = CITY_FOLK[id], [shirt, pants, trim, hat] = CITY_LOOK[id];
  const folk = (gender, i) => ({ shirt, pants, robe: gender === "f" ? trim : null, sash: gender === "m" ? trim : null, hat: gender === "m" && i % 2 ? hat : null, hatColor: trim,
    skin: ["#8f5d3a", "#a8724a", "#c98f62", "#b07a52"][i % 4], look: { gender, hair: gender === "f" ? [5, 3, 6, 12][i % 4] : [0, 1, 4, 10][i % 4], hairColor: [0, 5, 1, 0][i % 4], face: i % 5 } });
  const shops = [["senjata_" + id, F.senjata, "Penjual Senjata · Weapon Seller", 7, 7, "Senjata tajam untuk pendekar kuat.\nFine weapons for strong fighters.", "m"],
                 ["baju_" + id, F.baju, "Penjual Zirah · Armour Seller", 11, 3.5, "Zirah, tameng, jubah dan sepatu.\nArmour, shields, cloaks and shoes.", "m"]];
  addNPC("inn_" + id, F.inn, "Penginapan · Inn (heal, save point)", 6, -7, folk("f", 1), () => talkInn(id, F.inn), 0);
  addNPC("gudang_" + id, F.gudang, "Penjaga Gudang · Warehouse Keeper", -6, -7, folk("m", 2), () => talkGudang(F.gudang), 0);
  ghoibGate(id, -15, -15, Math.PI / 4);
  shops.forEach(([shop, name, role, x, z, text, g], i) => {
    if (!name || !SHOPS[shop]?.length) return;
    const talk = shop.startsWith("tailor_") ? () => talkCityTailor(name, shop) : shopTalk(name, text, shop);
    addNPC(shop, name, role, x, z, folk(g, i), talk, Math.atan2(-x, -z));
  });
  if (F.extra) addNPC("extra_" + id, F.extra[0], F.extra[1], 12, -11, folk("m", 3), () => say(F.extra[0], F.extra[2]), -2.4, 4);
}
function talkCityTailor(name, shop) {
  dialog(name, `Topi, aksesori, atau celup warna baju?\nHeadgear, accessories, or a new colour for your job clothes (${fmt(DYE_PRICE)} r).`, [...(SHOPS[shop]?.length ? [["Beli / Jual (Buy / Sell)", () => openShop(shop)]] : []),
    ["Celup warna baju (Dye clothes)", () => { dyeMode = "job"; dyeBackup = P.dye || 0; openWin("dyeWin"); }],
    [`Celup warna kostum, ${fmt(COSTUME_DYE_PRICE)} r (Dye costume, ${fmt(COSTUME_DYE_PRICE)} r)`, () => { if (!P.costume?.body) return say(name, "Pakai kostum badan dulu, baru bisa dicelup.\n(Wear a body costume first, then I can dye it.)"); dyeMode = "costume"; dyeBackup = P.cdye || 0; openWin("dyeWin"); }],
    ["Tutup (Close)", null]]);
}
// storage: unlimited, free, with a search box; equipped items stay in the bag
let storeQ = "";
function renderStore() {
  const w = $("storeWin"); P.storage ||= {};
  const match = id => { const it = ITEMS[id]; const q = storeQ.trim().toLowerCase(); return !q || it.name.toLowerCase().includes(q) || (it.en || "").toLowerCase().includes(q) || id.includes(q); };
  const worn = id => [...Object.values(P.equip), ...Object.values(P.costume || {})].filter(e => e === id).length;
  const free = id => (P.inv[id] || 0) - worn(id);
  const sorted = ids => sortInv(ids.filter(id => ITEMS[id]));
  const stored = sorted(Object.keys(P.storage).filter(id => P.storage[id] > 0)), bag = sorted(Object.keys(P.inv).filter(id => free(id) > 0));
  const row = (id, n, act, lbl) => `<div class="list-row store-row" data-name="${(ITEMS[id].name + " " + (ITEMS[id].en || "") + " " + id).toLowerCase().replace(/"/g, "")}" ${match(id) ? "" : 'style="display:none"'}><span class="ic">${icI(id)}</span><span class="nm">${ITEMS[id].name} x${n}<small>${ITEMS[id].en || ""}</small></span><button data-${act}="${id}">${lbl}</button>${n > 1 ? `<button data-${act}all="${id}">All</button>` : ""}</div>`;
  w.innerHTML = `<button class="x" data-close>✕</button><input id="storeSearch" class="store-search" placeholder="Cari barang... (Search items)" value="${storeQ.replace(/"/g, "&quot;")}" autocomplete="off">
    <div class="store-cols"><div><b class="store-h">Gudang (Storage) · ${stored.length}</b><div class="store-list">${stored.map(id => row(id, P.storage[id], "take", "Ambil")).join("") || `<p class="muted small">Gudang masih kosong. (Storage is empty.)</p>`}</div></div>
    <div><b class="store-h">${getLang() === "en" ? "Bag" : getLang() === "id" ? "Tas" : "Tas (Bag)"} · ${bag.length}</b><div class="store-list">${bag.map(id => row(id, free(id), "put", getLang() === "en" ? "Store" : "Simpan")).join("") || `<p class="muted small">Tas kosong. (Bag is empty.)</p>`}</div></div></div>`;
  const move = (id, n, into) => {
    if (into) { n = Math.min(n, free(id)); if (n < 1) return; removeItem(id, n); P.storage[id] = (P.storage[id] || 0) + n; }
    else { n = Math.min(n, P.storage[id] || 0); if (n < 1) return; P.storage[id] -= n; if (P.storage[id] <= 0) delete P.storage[id]; addItem(id, n); }
    sfx("open"); renderStore(); renderOpenWindows(); renderHotbar(); save();
  };
  const ask = (id, into) => { const max = into ? free(id) : P.storage[id]; if (max <= 1) return move(id, 1, into);
    askQty({ id, title: `${into ? "Simpan" : "Ambil"} ${ITEMS[id].name} (${into ? "Store" : "Take"})`, max, start: max, ok: n => move(id, n, into) }); };
  w.querySelectorAll("[data-take]").forEach(b => b.onclick = () => ask(b.dataset.take, false));
  w.querySelectorAll("[data-put]").forEach(b => b.onclick = () => ask(b.dataset.put, true));
  w.querySelectorAll("[data-takeall]").forEach(b => b.onclick = () => move(b.dataset.takeall, P.storage[b.dataset.takeall], false));
  w.querySelectorAll("[data-putall]").forEach(b => b.onclick = () => move(b.dataset.putall, free(b.dataset.putall), true));
  const inp = $("storeSearch");
  inp.oninput = () => { storeQ = inp.value; const q = storeQ.trim().toLowerCase(); w.querySelectorAll(".store-row").forEach(r => r.style.display = !q || r.dataset.name.includes(q) ? "" : "none"); };
  inp.onkeydown = e => e.stopPropagation();
  bindClose(w);
}
const say = (name, text) => dialog(name, text, [["Tutup (Close)", null]]);
const WARPS = [["sawah1", [0, 0], 100], ["sawah3", [0, 0], 300], ["pasar1", [0, 0], 200], ["pasar3", [0, 0], 600], ["hutan1", [0, 0], 400],
  ["hutan3", [0, 0], 900], ["pantai1", [0, 0], 600], ["rawa1", [0, 0], 1000], ["hujan1", [0, 0], 1500], ["savana1", [0, 0], 2000], ["merapi1", [0, 0], 2600]];
function talkKusir() {
  dialog("Pak Kusir", "Mau ke mana? Delman siap berangkat!\nWhere to? My cart is ready.",
    WARPS.map(([id, pos, cost]) => [`${MAPS[id].name} (${MAPS[id].en}) · Lv ${MAPS[id].lv} · ${fmt(cost)} r`, () => {
      if (P.zeny < cost) return say("Pak Kusir", "Uangnya kurang, Nak. (Not enough money.)");
      P.zeny -= cost; updateHud(); loadMap(id, pos);
    }]).concat([["Tidak jadi (Never mind)", null]]));
}
function talkKue() { dialog("Nenek Kue", "Kue lapis, pisang, es dawet... semua buatan Nenek!\nCakes and drinks, all homemade.", [["Beli / Jual (Buy / Sell)", () => openShop("kue")], ["Tutup (Close)", null]]); }
function talkTailor() { dialog("Bu Penjahit", `Topi, aksesori, atau celup warna baju?\nHeadgear, accessories, or a new colour for your job clothes (${fmt(DYE_PRICE)} r).`, [["Beli / Jual (Buy / Sell)", () => openShop("tailor")], ["Celup warna baju (Dye clothes)", () => { dyeMode = "job"; dyeBackup = P.dye || 0; openWin("dyeWin"); }], [`Celup warna kostum, ${fmt(COSTUME_DYE_PRICE)} r (Dye costume, ${fmt(COSTUME_DYE_PRICE)} r)`, () => { if (!P.costume?.body) return say("Bu Penjahit", "Pakai kostum badan dulu, baru bisa dicelup.\n(Wear a body costume first, then I can dye it.)"); dyeMode = "costume"; dyeBackup = P.cdye || 0; openWin("dyeWin"); }], ["Tutup (Close)", null]]); }
function talkCollector() {
  const etc = Object.keys(P.inv).filter(id => ITEMS[id].type === "etc");
  const total = etc.reduce((t, id) => t + ITEMS[id].sell * P.inv[id], 0);
  dialog("Koh Ahong", etc.length ? `Saya beli semua barang bekasmu: ${etc.length} jenis, ${fmt(total)} r.\nI'll buy all your loot (etc items) at once.` : "Bawa taring, sisik, capit... saya beli semua!\nBring me tusks, scales, claws... I buy them all.",
    (etc.length ? [[`Jual semua (Sell all) +${fmt(total)} r`, () => { etc.forEach(id => removeItem(id, P.inv[id])); P.zeny += total; log(`Menjual semua barang: +${fmt(total)} r`, "loot"); updateHud(); renderOpenWindows(); save(); }]] : [])
      .concat([["Beli / Jual satu-satu (Shop)", () => openShop("pengepul")], ["Tutup (Close)", null]]));
}
function talkGuard() {
  dialog("Pak Polisi", "Barat: Sawah Pinggir (Lv 1-5), lalu Hutan Jawa di utaranya dan Rawa di selatannya.\nTimur: Gang Pasar (Lv 10-16), Pasar Raya, lalu Kotaraja. Pantai di selatan pasar, dan Bandar Segara di ujungnya.\nSelatan: Rumah Kosong, jangan masuk kalau belum kuat.\nUtara: Gerbang Ghoib, Mbah Seno bisa mengantarmu ke kota lain.\nBalai Kota (selatan-timur) tempat para guru job kedua.\n(West: the easy paddies, forest and swamp. East: the market, the capital and the coast. South: the Empty House. North: the Ghoib Gate to other cities. Job masters live in the Town Hall.)", [["Info bos lapangan (Field boss info)", fieldBossInfo], ["Tutup (Close)", null]]);
}
function talkElder() {
  say("Mbah Karto", "Dulu kala, Garuda turun dari langit dan bersarang di Kawah Gunung, di puncak Merapi.\nHanya pendekar terkuat yang boleh naik.\n(Long ago the Garuda nested in the crater atop Merapi. Only the strongest may climb.)");
}
function talkGamelan() { say("Mas Gendhing", "Dengar gamelan ini... Gong! Kalau capek, duduk saja di pendopo.\n(Listen to the gamelan. Rest here if you're tired.)"); }
function talkKid() {
  const lines = ["Kak, aku mau jadi Pendekar kalau besar!\n(I want to be a Pendekar when I grow up!)", "Di pantai ada kepiting segede meja!\n(There are crabs as big as tables at the beach!)",
    "Jangan masuk Rumah Kosong malam-malam ya, Kak...\n(Don't go into the Empty House at night...)", "Main petak umpet yuk!\n(Let's play hide and seek!)"];
  say("Anak", lines[Math.floor(Math.random() * lines.length)]);
}
function talkShopper() { say("Bu Siti", "Harga cabai naik lagi... Eh, Koh Ahong mau beli barang bekasmu tuh.\n(Koh Ahong buys your loot, you know.)"); }

// =====================================================================
// dungeon runs: three floors, clear each floor to open the way down, boss at the bottom
// =====================================================================
function talkDungeon(kind) {
  const D = DUNGEONS[kind];
  const best = P.best?.[kind];
  const info = `${D.name} (${D.en}) · minimal Base Lv ${D.minLv}\n${D.floors.map((f, i) => `${i + 1}. ${f.name} (Lv ${f.lv})`).join(" · ")}\nRun party: ${D.floors.length} lantai. Bersihkan tiap lantai untuk turun. Bos menunggu di bawah.\n(Open floors are always free to explore. A party run is a timed instance: clear each floor to go on, a chest waits at the end.)` +
               (best ? `\nRekor terbaik (best time): ${fmtTime(best)}` : "");
  if (P.baseLv < D.minLv) return dialog(D.keeper, `${info}\n\nHati-hati, Nak. Run party baru boleh di Base Lv ${D.minLv}, tapi lantai terbuka boleh kamu jelajahi.\n(Runs need Base Lv ${D.minLv}; the open floors are yours to risk.)`,
    [["Masuk lantai terbuka (Enter the open floors)", () => loadMap(kind + "1", [0, D.half - 7])], ["Nanti (Later)", null]]);
  dialog(D.keeper, info, [["Masuk lantai terbuka (Enter the open floors)", () => loadMap(kind + "1", [0, D.half - 7])],
    [NET.on && partyMembers.length ? "Run party (Start or join your party's run)" : "Run berwaktu (Start a timed run)",
    () => NET.on ? NET.send({ t: "run", kind }) : startRun(kind)], ["Nanti (Later)", null]]);
}
function startRun(kind) {
  P.run = { kind, floor: 0, t: 0, kills: 0 };
  log(`Memulai ${DUNGEONS[kind].name}! Semoga selamat. (Run started.)`, "sys");
  loadMap(DUNGEONS[kind].runFloors[0], [0, DUNGEONS[kind].half - 7]);
}
function nextFloor() {
  if (NET.on) return NET.send({ t: "floor", run: P.run.runId });
  const D = DUNGEONS[P.run.kind];
  P.run.floor++;
  loadMap(D.runFloors[P.run.floor], [0, D.half - 7]);
  log(`Lantai ${P.run.floor + 1}/${D.floors.length}`, "sys");
}
function checkFloorClear() {
  const m = MAPS[mapId];
  if (!m.dungeon || floorCleared || !P.run || NET.on) return;
  if (entities.some(e => e.type === "monster" && e.hp > 0)) return;
  onFloorClear();
}
function onFloorClear() {
  const m = MAPS[mapId];
  if (floorCleared || !P.run) return;
  floorCleared = true;
  if (!m.last) {
    log("Lantai bersih! Portal ke lantai berikutnya terbuka. (Floor clear! The way down is open.)", "sys");
    floatText(headPos(player), "FLOOR CLEAR!", "lvl");
    addPortal(0, 0, "#next", null, `Turun ke lantai ${m.floor + 1}`, `Floor ${m.floor + 1}`, "#ffcf6a");
  } else {
    const t = P.run.t;
    P.best = P.best || {};
    const record = !P.best[P.run.kind] || t < P.best[P.run.kind];
    if (record) P.best[P.run.kind] = t;
    log(`${DUNGEONS[P.run.kind].name} selesai dalam ${fmtTime(t)}${record ? " · REKOR BARU!" : ""} (Run complete.)`, "sys");
    floatText(headPos(player), record ? "NEW RECORD!" : "RUN COMPLETE!", "lvl");
    shake(0.3);
    const ch = B.chest(); ch.position.set(0, 0, -4); world.add(ch);
    const e = { type: "chest", obj: ch, height: 1.2, kind: P.run.kind, label: makeLabel("item", "Peti Harta · Treasure Chest") };
    ch.traverse(o => (o.userData.entity = e)); entities.push(e);
    addPortal(0, 6, "#exit", null, "Keluar", "Exit", "#8fe0ff");
    renderRunHud();
  }
}
function openChest(e) {
  sfx("chest");
  const R = DUNGEONS[e.kind].reward;
  P.zeny += R.zeny;
  R.items.forEach(([id, n]) => addItem(id, n));
  const got = R.rare.filter(([, ch]) => Math.random() < ch).map(([id]) => { addItem(id); return ITEMS[id].name; });
  log(`Peti harta: +${fmt(R.zeny)} r, ${R.items.map(([id, n]) => `${ITEMS[id].name} x${n}`).join(", ")}${got.length ? ", " + got.join(", ") : ""}`, "loot");
  fx.sparkles(e.obj, "#ffd86b", 30, 1.4);
  removeEntity(e);
  const open = B.chest(true); open.position.copy(e.obj.position); world.add(open);
  updateHud(); renderOpenWindows(); renderHotbar();
}
function finishRun(done) {
  const D = DUNGEONS[P.run.kind];
  if (NET.on) NET.send({ t: "leaveRun" });
  P.run = null;
  loadMap(D.exit[0], D.exit[1]);
  renderRunHud();
  if (!done) log("Kamu keluar dari dungeon. (You left the dungeon.)", "sys");
}
const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
function renderRunHud() {
  const box = $("runHud");
  const m = MAPS[mapId];
  if (!P?.run || !m?.dungeon) { box.style.display = "none"; return; }
  const left = entities.filter(e => e.type === "monster" && e.hp > 0).length;
  box.style.display = "block";
  box.innerHTML = `<b>${DUNGEONS[P.run.kind].name}</b> · Lantai ${m.floor}/${DUNGEONS[P.run.kind].floors.length} · ⏱ ${fmtTime(P.run.t)}<br>` +
    (floorCleared ? (!m.last ? "Lantai bersih! Masuk portal. (Floor clear!)" : "Selesai! Buka peti, lalu keluar. (Done! Open the chest.)") : `Monster tersisa: ${left} (left)`) +
    ` <button id="leaveRun">Keluar (Leave)</button>`;
  $("leaveRun").onclick = () => dialog("Keluar?", "Tinggalkan dungeon? Progres run ini hilang.\n(Leave the dungeon? This run's progress is lost.)",
    [["Ya, keluar (Leave)", () => finishRun(false)], ["Tidak (Stay)", null]]);
}
function updateBossBar() {
  const bar = $("bossBar");
  if (!bossEntity || bossEntity.hp <= 0 || !entities.includes(bossEntity) || distTo(bossEntity.obj, player.obj) > 30) { bar.style.display = "none"; return; }
  bar.style.display = "block";
  bar.querySelector("b").textContent = `${bossEntity.def.name} · ${bossEntity.def.en}`;
  bar.querySelector("i").style.width = (bossEntity.hp / bossEntity.maxHp) * 100 + "%";
  bar.querySelector("em").textContent = `${fmt(bossEntity.hp)} / ${fmt(bossEntity.maxHp)}`;
}
// boss area attack: a red ring warns, then everyone inside is hit hard
function bossSlam(m, dt) {
  const S = m.def.slam;
  m.slamT = (m.slamT ?? S.every) - dt;
  if (m.slamT <= 1.2 && !m.slamRing) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(S.radius - 0.35, S.radius, 40), new THREE.MeshBasicMaterial({ color: "#ff3a2a", transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(m.obj.position.x, 0.06, m.obj.position.z);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(S.radius, 40), new THREE.MeshBasicMaterial({ color: "#ff3a2a", transparent: true, opacity: 0.15 }));
    fill.rotation.x = -Math.PI / 2; fill.position.copy(ring.position); fill.position.y = 0.05;
    world.add(ring, fill); m.slamRing = [ring, fill];
    log(`${m.def.name}: ${S.name}! (Get out of the red circle!)`, "dmg");
    m.action = { name: "overhead", t: 0, dur: 1.2 };
  }
  if (m.slamRing) {
    const k = 1 - Math.max(0, m.slamT) / 1.2;
    m.slamRing[1].scale.setScalar(Math.max(0.01, k));
  }
  if (m.slamT <= 0) {
    const [ring, fill] = m.slamRing; world.remove(ring, fill); m.slamRing = null;
    m.slamT = S.every;
    shake(0.35); sfx("slam");
    fx.burst?.(ring.position.clone().setY(0.4), "#ffb03a", 30);
    if (!player.dead && Math.hypot(player.obj.position.x - ring.position.x, player.obj.position.z - ring.position.z) < S.radius) {
      const D = derived();
      const dmg = Math.max(1, Math.round(randi(m.def.atk[0], m.def.atk[1]) * S.mult - D.def));
      if (player.immortal) { floatText(headPos(player), "0", "miss"); return; }
      P.hp -= dmg; player.flinch = 0.3; hitFlash(player.obj);
      floatText(headPos(player), String(dmg), "taken");
      if (P.hp <= 0) die();
      updateHud();
    }
  }
}

// =====================================================================
// online play: everything that talks to the server on your laptop
// =====================================================================
let partyMembers = [], netPosT = 0, netHpT = 0, lastSent = "", lastHp = "";
const byNet = id => entities.find(e => e.netId === id);
let netSit = false;
function netTick(dt) {
  if (!player.obj) return;
  netPosT -= dt; netHpT -= dt;
  const me = player.obj;
  if (netPosT <= 0) {
    netPosT = 0.12;
    const mv = !!(player.dest || player.target || player.support) ? 1 : 0;
    const msg = `${me.position.x.toFixed(2)},${me.position.z.toFixed(2)},${me.rotation.y.toFixed(2)},${mv}`;
    if (msg !== lastSent) { lastSent = msg; NET.send({ t: "pos", x: +me.position.x.toFixed(2), z: +me.position.z.toFixed(2), ry: +me.rotation.y.toFixed(2), mv }); }
  }
  if (!!player.sitting !== netSit) { netSit = !!player.sitting; NET.send({ t: "sit", on: netSit }); }
  if (netHpT <= 0) {
    netHpT = 0.5;
    const D = derived(), exp = +(100 * P.bexp / baseExpNeed(P.baseLv)).toFixed(1);
    const h = `${Math.max(0, Math.round(P.hp))}/${D.maxHp}/${Math.round(P.sp)}/${D.maxSp}/${P.baseLv}/${exp}/${P.job}`;
    if (h !== lastHp && partyMembers.length) renderParty();
    if (h !== lastHp) { lastHp = h; NET.send({ t: "hp", hp: Math.max(0, Math.round(P.hp)), max: D.maxHp, sp: Math.round(P.sp), maxSp: D.maxSp, lv: P.baseLv, exp, job: P.job }); }
  }
}

// other players are entities of type "pc"
function addRemote(p) {
  if (byNet(p.id)) removeRemote(p.id);
  const obj = charFromApp(p.app || { look: defaultLook("m"), job: "novice", equip: {} }, true);
  obj.position.set(p.x, 0, p.z); obj.rotation.y = p.ry || 0;
  if (!G.outlines) setOutlines(obj);
  world.add(obj);
  const party = partyMembers.some(m => m.name === p.name);
  const e = { type: "pc", netId: p.id, name: p.name, obj, app: p.app, tx: p.x, tz: p.z, try: p.ry || 0, mv: 0, party, dead: !!p.dead, sit: !!p.sit, partyId: p.party || null,
              height: obj.userData.height + 0.2, label: makeLabel(party ? "pc party" : "pc", p.name), combatT: 0, action: null };
  obj.traverse(o => (o.userData.entity = e));
  entities.push(e);
  return e;
}
function removeRemote(id) { const e = byNet(id); if (e) removeEntity(e); }
function updateRemote(e, dt) {
  const o = e.obj, dx = e.tx - o.position.x, dz = e.tz - o.position.z, dd = Math.hypot(dx, dz);
  if (dd > 8) { o.position.x = e.tx; o.position.z = e.tz; }
  else if (dd > 0.02) { const k = Math.min(1, dt * 8); o.position.x += dx * k; o.position.z += dz * k; }
  let dr = e.try - o.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.rotation.y += dr * Math.min(1, dt * 12);
  let act = null;
  if (e.action) { e.action.t += dt; act = { name: e.action.name, k: Math.min(1, e.action.t / e.action.dur) }; if (e.action.t >= e.action.dur) e.action = null; }
  e.combatT = Math.max(0, e.combatT - dt);
  const sitting = e.sit && dd < 0.3 && !e.dead;
  animateRig(o, dt, { moving: !e.dead && !sitting && (dd > 0.08 || e.mv), speed: 1.1, action: act, dead: !!e.dead, sit: sitting, sitStyle: e.app?.job, combat: e.combatT > 0 && !e.dead, style: styleOf(e.app?.job || "novice", e.app?.equip?.weapon) });
}
function pcMenu(e) {
  const opts = [];
  if (!e.partyId && !e.party) opts.push(["Ajak party (Invite to party)", () => NET.send({ t: "pinvite", name: e.name })]);
  opts.push(["Tukar barang (Trade)", () => requestTrade(e.name)]);
  opts.push(["Bisik (Whisper)", () => { chatInput.value = `/w ${e.name} `; chatInput.focus(); }]);
  opts.push(["Tutup (Close)", null]);
  dialog(e.name, `${e.name} · ${JOBS[e.app?.job]?.name || "Pengangguran"}`, opts);
}
function bubble(label, text) {
  if (!label) return;
  label.querySelector(".bubble")?.remove();
  const b = document.createElement("div");
  b.className = "bubble"; b.textContent = text;
  label.prepend(b);
  setTimeout(() => b.remove(), 6000);
}
function netChat(text) {
  const m = text.match(/^\/(\w+)\s*(.*)$/);
  if (!m) return NET.send({ t: "chat", text, ch: "map" });
  const [, cmd, rest] = m;
  if (cmd === "p") return NET.send({ t: "chat", text: rest, ch: "party" });
  if (cmd === "a" || cmd === "all") return NET.send({ t: "chat", text: rest, ch: "all" });
  if (cmd === "w") { const [, to, msg] = rest.match(/^(\S+)\s+(.*)$/) || []; if (to) NET.send({ t: "chat", ch: "whisper", to, text: msg }); return; }
  if (cmd === "invite") return NET.send({ t: "pinvite", name: rest.trim() });
  if (cmd === "leave") return NET.send({ t: "pleave" });
  if (cmd === "kick") return NET.send({ t: "pkick", name: rest.trim() });
  if (cmd === "trade") return requestTrade(rest.trim());
  if (cmd === "who") return NET.send({ t: "who" });
  log("Perintah: /p party chat · /a all chat · /w nama pesan · /invite nama · /trade nama · /leave · /who", "sys");
}
let partySel = null;                                    // party member picked in the party box (skills land on them)
function partyTargetOf(name) {
  if (!name) return null;
  if (name === NET.name) return SELF;
  return entities.find(e => e.type === "pc" && e.name === name) || null;
}
function renderParty() {
  const box = $("partyBox");
  if (!partyMembers.length) { box.style.display = "none"; partySel = null; return; }
  if (partySel && !partyMembers.some(m => m.name === partySel)) partySel = null;
  box.style.display = "block";
  const hidden = partyHidden();
  box.classList.toggle("folded", hidden);
  const html = hidden
    ? `<button class="pb-tab" data-pshow title="Party">👥 ${partyMembers.length}</button>`
    : `<div class="pb-head"><b>Party</b><button class="pb-gear" data-pgear title="Party">⚙</button></div>` +
      (partyMenuOpen ? `<div class="pb-menu"><div class="pb-lab">${bi("Pembagian barang", "Loot sharing")}${partyInfo.leader === NET.name ? "" : ` <small>(${bi("diatur ketua", "set by the leader")})</small>`}</div>` +
        [["single", bi("Sendiri", "Each own", " (", ")")], ["leader", bi("Ke ketua", "To leader", " (", ")")], ["even", bi("Rata", "Even", " (", ")")]].map(([v, t]) =>
          `<button data-ploot="${v}" class="${partyInfo.loot === v ? "on" : ""}" ${partyInfo.leader === NET.name ? "" : "disabled"}>${partyInfo.loot === v ? "● " : "○ "}${t}</button>`).join("") +
        `<div class="sep"></div><button data-phide>◀ ${bi("Sembunyikan", "Hide", " (", ")")}</button><button data-pleave>⏻ ${bi("Keluar party", "Leave party", " (", ")")}</button></div>` : "") +
      partyMembers.map(m0 => {
        // your own row always shows your live stats (the server's copy of them can be a step behind)
        const D = m0.name === NET.name ? derived() : null;
        const m = D ? { ...m0, online: true, dead: !!player.dead, lv: P.baseLv, exp: 100 * P.bexp / baseExpNeed(P.baseLv), hp: Math.max(0, P.hp), max: D.maxHp, sp: P.sp, maxSp: D.maxSp, job: P.job, map: mapId } : m0;
        return `<div class="pm ${m.online ? "" : "off"} ${partySel === m.name ? "sel" : ""} ${m.dead ? "dead" : ""}" data-pm="${m.name}">` +
        `<div class="pm-top"><span class="pm-n">${m.dead ? "💀" : ""}${m.name === partyInfo.leader ? "👑" : ""}${m.name}${m.name === NET.name ? " ★" : ""}</span><em>Lv ${m.lv || 1} · ${Math.floor(m.exp || 0)}%</em></div>` +
        (partySel === m.name ? `<small>${m.online ? (JOBS[m.job]?.name || "") + " · " + (MAPS[m.map]?.name || "") : "offline"}</small>` +
          (partyInfo.leader === NET.name && m.name !== NET.name ? `<button class="pm-kick" data-pkick="${m.name}">✖ ${bi("Keluarkan", "Kick", " (", ")")}</button>` : "") : "") +
        `<div class="bar hp"><i style="width:${Math.round(100 * m.hp / m.max)}%"></i></div>` +
        `<div class="bar sp"><i style="width:${Math.round(100 * (m.sp || 0) / (m.maxSp || 1))}%"></i></div></div>`; }).join("");
  if (box._html === html) return;                    // nothing changed: keep the DOM so taps aren't lost
  box._html = html; box.innerHTML = html;
  if (box._wired) return;
  box._wired = true;
  box.addEventListener("click", ev => {
    ev.stopPropagation();
    if (ev.target.closest("[data-pshow]")) { setPartyHidden(false); return renderParty(); }
    if (ev.target.closest("[data-pgear]")) { partyMenuOpen = !partyMenuOpen; return renderParty(); }
    const pl = ev.target.closest("[data-ploot]");
    if (pl) { if (!pl.disabled) NET.send({ t: "ploot", mode: pl.dataset.ploot }); return; }
    if (ev.target.closest("[data-phide]")) { partyMenuOpen = false; setPartyHidden(true); return renderParty(); }
    const kb = ev.target.closest("[data-pkick]");
    if (kb) {
      const who = kb.dataset.pkick;
      return dialog("Party", `Keluarkan ${who} dari party?\n(Remove ${who} from the party?)`, [[`Ya, keluarkan (Kick)`, () => NET.send({ t: "pkick", name: who })], ["Batal (Cancel)", null]]);
    }
    if (ev.target.closest("[data-pleave]")) {
      partyMenuOpen = false; renderParty();
      return dialog("Party", "Keluar dari party?\n(Leave the party?)", [["Ya, keluar (Leave)", () => NET.send({ t: "pleave" })], ["Batal (Cancel)", null]]);
    }
    const d = ev.target.closest("[data-pm]"); if (!d) return;
    const name = d.dataset.pm, m = partyMembers.find(x => x.name === name);
    if (player.cast && SKILLS[player.cast].target === "ally") {          // a heal is armed: cast it on this member
      const t = partyTargetOf(name), id = player.cast;
      player.cast = null; renderHotbar();
      if (!t || !m?.online) return log(`${name} tidak ada di dekatmu. (${name} is not nearby.)`, "sys");
      return supportOn(id, t);
    }
    partySel = partySel === name ? null : name;
    renderParty();
  });
}
let partyMenuOpen = false, partyInfo = { leader: "", loot: "single" };
const partyHidden = () => { try { return localStorage.getItem("ln-party-hide") === "1"; } catch { return false; } };
const setPartyHidden = v => { try { localStorage.setItem("ln-party-hide", v ? "1" : "0"); } catch {} };
// boss slams arrive from the server: show the red circle, then check if we were inside
function telegraphSlam(m, x, z, delay) {
  const S = m.def.slam;
  const ring = new THREE.Mesh(new THREE.RingGeometry(S.radius - 0.35, S.radius, 40), new THREE.MeshBasicMaterial({ color: "#ff3a2a", transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.06, z);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(S.radius, 40), new THREE.MeshBasicMaterial({ color: "#ff3a2a", transparent: true, opacity: 0.15 }));
  fill.rotation.x = -Math.PI / 2; fill.position.set(x, 0.05, z);
  const w = world;
  w.add(ring, fill);
  log(`${m.def.name}: ${S.name}! (Get out of the red circle!)`, "dmg");
  m.action = { name: "overhead", t: 0, dur: Math.max(0.5, delay) };
  const t0 = performance.now();
  const grow = () => { const k = Math.min(1, (performance.now() - t0) / (delay * 1000)); fill.scale.setScalar(Math.max(0.01, k)); if (k < 1 && w === world) requestAnimationFrame(grow); };
  grow();
  setTimeout(() => {
    w.remove(ring, fill);
    if (w !== world) return;
    shake(0.35); fx.burst(ring.position.clone().setY(0.4), "#ffb03a", 30);
    if (!player.dead && Math.hypot(player.obj.position.x - x, player.obj.position.z - z) < S.radius) {
      const D = derived();
      const dmg = Math.max(1, Math.round(randi(m.def.atk[0], m.def.atk[1]) * S.mult - D.def));
      if (player.immortal) { floatText(headPos(player), "0", "miss"); return; }
      P.hp -= dmg; player.flinch = 0.3; hitFlash(player.obj);
      floatText(headPos(player), String(dmg), "taken");
      if (P.hp <= 0) die();
      updateHud();
    }
  }, delay * 1000);
}
function rewardFrom(msg) {
  const d = MONSTERS[msg.kind];
  log(`${d.name} dikalahkan${msg.share ? " (party)" : ""}! +${msg.exp} Base EXP, +${msg.jexp} Job EXP`, "dmg");
  gainExp(msg.exp, msg.jexp);
  if (msg.zeny) { P.zeny += msg.zeny; log(`+${msg.zeny} r`, "loot"); }
  if (msg.killer) P.kills++;
  if (P.run) P.run.kills++;
  trialProgress("kill", msg.kind);
  Object.entries(P.quests).forEach(([qid, q]) => {
    if (!q.done && QUESTS[qid].target === msg.kind && q.kills < QUESTS[qid].count) {
      q.kills++;
      log(`Misi "${QUESTS[qid].name}": ${q.kills}/${QUESTS[qid].count}`, "sys");
      if (q.kills >= QUESTS[qid].count) log(`Misi selesai! Lapor ke ${QUESTS[qid].giver}. (Quest complete, report back.)`, "sys");
    }
  });
  updateHud(); renderOpenWindows();
}
function netMonster(v) {
  const m = spawnMonster(v.kind, [0, 0], [0, 0], { x: v.x, z: v.z });
  m.netId = v.id; m.hp = v.hp; m.maxHp = v.maxHp; m.tx = v.x; m.tz = v.z; m.try = v.ry || 0; m.obj.rotation.y = v.ry || 0;
  if (m.def.boss) bossEntity = m;
  return m;
}
function netLoot(l) {
  dropLoot(l.x, l.z, l.item);
  const e = entities[entities.length - 1];
  e.netId = l.id; e.obj.position.set(l.x, 0, l.z);
}

Object.assign(NET.handlers, {
  map(msg) {
    if (msg.map !== mapId) return;
    msg.players.forEach(addRemote);
    msg.monsters.forEach(netMonster);
    msg.loot.forEach(netLoot);
    if (msg.cleared) onFloorClear();
    renderRunHud();
  },
  needinfo(msg) { if (msg.map === mapId) loadMap(mapId, [player.obj.position.x, player.obj.position.z]); },
  pj(msg) { addRemote(msg.p); },
  pl(msg) { removeRemote(msg.id); },
  ps(msg) { for (const [id, x, z, ry, mv] of msg.l) { const e = byNet(id); if (e) { e.tx = x; e.tz = z; e.try = ry; e.mv = mv; } } },
  papp(msg) { const e = byNet(msg.id); if (e) { const p = { id: e.netId, name: e.name, app: msg.app, x: e.obj.position.x, z: e.obj.position.z, ry: e.obj.rotation.y, dead: e.dead, sit: e.sit, party: e.partyId }; removeEntity(e); addRemote(p); } },
  pdead(msg) { const e = byNet(msg.id); if (e) e.dead = msg.dead; },
  psit(msg) { const e = byNet(msg.id); if (e) e.sit = msg.on; },
  ppty(msg) { const e = byNet(msg.id); if (e) e.partyId = msg.party; },
  pa(msg) { const e = byNet(msg.id); if (e) { e.action = { name: msg.name, t: 0, dur: 0.6 }; e.combatT = 5; } },
  ms(msg) {
    for (const [id, x, z, ry, mv, c] of msg.l) {
      const m = byNet(id);
      if (m && m.state !== "dead") { m.tx = x; m.tz = z; m.try = ry; m.mv = mv; m.combat = c; }
    }
  },
  mspawn(msg) { netMonster(msg.m); },
  mhit(msg) {
    const m = byNet(msg.id);
    if (!m || m.state === "dead") return;
    m.hp = msg.hp;
    if (msg.by !== NET.id && msg.dmg) { m.flinch = 0.22; hitFlash(m.obj); floatText(headPos(m), String(msg.dmg), "other"); }
  },
  mdie(msg) {
    const m = byNet(msg.id);
    if (!m) return;
    m.hp = 0; m.state = "dead"; m.deadT = 1.3; m.fallDir = Math.random() < 0.5 ? 1 : -1; sfx(m.def.boss || m.def.mini ? "bossdie" : "die");
    if (player.target === m) player.target = null;
    renderRunHud();
  },
  matk(msg) {
    const m = byNet(msg.id);
    if (!m || m.state === "dead") return;
    if (msg.to === NET.id && !player.dead) monsterAttack(m);
    else { monsterAnim(m); const pc = byNet(msg.to); if (pc) pc.combatT = 5; }
  },
  slam(msg) { const m = byNet(msg.id); if (m) telegraphSlam(m, msg.x, msg.z, Math.max(0.3, msg.delay)); },
  reward: rewardFrom,
  loot: msg => netLoot(msg.l),
  unloot(msg) { const e = byNet(msg.id); if (e && e.type === "loot") removeEntity(e); },
  got(msg) { addItem(msg.item); log(`Mengambil ${ITEMS[msg.item].name}.`, "loot"); renderOpenWindows(); renderHotbar(); save(); },
  chat(msg) {
    const tag = msg.ch === "party" ? "[Party] " : msg.ch === "whisper" ? "[Bisik] " : msg.ch === "all" ? "[Semua] " : "";
    log(`${tag}${msg.from} : ${msg.text}`, msg.ch === "party" ? "party" : msg.ch === "whisper" ? "whisper" : "say");
    if (msg.ch === "map") bubble(msg.id === NET.id ? player.label : byNet(msg.id)?.label, msg.text);
  },
  bossinfo(msg) {
    const cb = NET._bossCb; NET._bossCb = null;
    cb && cb(msg.list.map(b => `· ${MONSTERS[b.kind].name} (Lv ${MONSTERS[b.kind].lv}) · ${MAPS[b.map]?.name || "?"}: ${!b.seen ? "belum ada yang ke sana (nobody went yet)" : b.mins ? `muncul lagi ${b.mins} menit lagi` : "ADA (up)"}`));
  },
  sys(msg) {
    log(msg.text, "sys");
    if (msg.kick && msg.reason === "dupe") {            // the same account logged in on another device
      NET.kicked = true; NET.on = false; setSession(null);
      const o = document.createElement("div"); o.id = "kickOverlay";
      o.innerHTML = `<div class="kick-box"><b>Legenda Nusa</b><p>Akun ini baru saja login di perangkat lain, jadi kamu diputus.</p><p class="muted">This account just logged in on another device, so you were disconnected.</p><button>Kembali ke awal (Back to title)</button></div>`;
      o.querySelector("button").onclick = () => location.reload();
      document.body.appendChild(o);
      return;
    }
    if (msg.kick) {
      NET.kicked = true;
      if (P?.run) { P.run = null; loadMap("kota", [0, 6]); }
      else if (!P) dialog("Server", msg.text, [["OK", () => location.reload()]]);
    }
  },
  aid(msg) {
    if (msg.kind === "revive") {                        // someone used a Daun Kehidupan on you
      if (!player.dead) return;
      stopRevive(); closeDialog(); reviveHere();
      const D = derived(); P.hp = Math.max(1, Math.ceil(D.maxHp * 0.3)); P.sp = Math.max(P.sp, Math.ceil(D.maxSp * 0.3));
      log(`${msg.from} menghidupkanmu dengan Daun Kehidupan! (${msg.from} revived you with a Leaf of Life!)`, "party");
      fx.sparkles(player.obj, "#9aff8a", 30, 1.5); updateHud(); save();
      return;
    }
    if (msg.kind === "warp") { if (msg.map === mapId && MAPS[msg.to]) openWarp(msg.x, msg.z, msg.to, msg.pos, msg.from); return; }
    if (msg.kind === "heal" && !msg.amt) return;
    if (msg.kind === "buff" && SKILLS[msg.skill]) { applyBuff(msg.skill, msg.lv, false); log(`${msg.from}: ${SKILLS[msg.skill].name} untukmu!`, "party"); return; }
    if (player.dead) return;
    if (msg.kind === "heal") { P.hp = Math.min(derived().maxHp, P.hp + msg.amt); floatText(headPos(player), "+" + msg.amt, "heal"); fx.sparkles(player.obj, "#6dff8a"); }
    if (msg.kind === "bless") {
      if (player.buffs.berkah) player.buffs.berkah.fx.stop();
      player.buffs.berkah = { lv: msg.lv, t: msg.dur, fx: fx.aura(() => player.obj) };
      fx.sparkles(player.obj, "#ffd86b", 22, 1.3);
    }
    log(`${msg.from}: ${msg.kind === "heal" ? "Penyembuhan" : "Berkah"} untukmu! (${msg.kind === "heal" ? "healed" : "blessed"} you)`, "party");
    updateHud(); renderOpenWindows();
  },
  pinv(msg) {
    dialog("Party", `${msg.from} mengajakmu bergabung ke party.\n(${msg.from} invites you to a party.)`, [
      ["Terima (Accept)", () => NET.send({ t: "paccept" })], ["Tolak (Decline)", null]]);
  },
  lootnote(msg) { log(`${msg.who} mendapat ${ITEMS[msg.item]?.name || msg.item}. (party loot)`, "party"); },
  party(msg) {
    partyMembers = msg.members || [];
    partyInfo = { leader: msg.leaderName || "", loot: msg.loot || "single" };
    entities.forEach(e => { if (e.type === "pc") { e.party = partyMembers.some(m => m.name === e.name); e.label.className = "lbl " + (e.party ? "pc party" : "pc"); } });
    renderParty();
  },
  runGo(msg) {
    const D = DUNGEONS[msg.kind];
    if (!P.run || P.run.runId !== msg.run) { P.run = { kind: msg.kind, floor: msg.floor, t: msg.elapsed || 0, kills: 0, runId: msg.run }; log(`Memulai ${D.name}! (Run started.)`, "sys"); }
    P.run.floor = msg.floor;
    if (msg.floor > 0) log(`Lantai ${msg.floor + 1}/${D.floors.length}`, "sys");
    loadMap(D.runFloors[msg.floor], [0, D.half - 7]);
  },
  clear() { onFloorClear(); renderRunHud(); },
  _closed() {
    if (NET.leaving || NET.kicked) return;
    autoReconnect();
  },
});


// =====================================================================
// Help → Find: look up any monster or item
// =====================================================================
const SHOP_WHO = Object.fromEntries(Object.entries(SHOP_DEF).map(([k, v]) => [k, `${v.who} · ${v.where}`]));
const monEn = id => LOOKS[id]?.[0] || MONSTERS[id]?.en || id;
const pct = c => c >= 0.01 ? `${+(c * 100).toFixed(2)}%` : `${+(c * 100).toFixed(3)}%`;
let findQ = "", findSel = null;
function whereMonster(id) {
  const out = [];
  for (const [mid, m] of Object.entries(MAPS)) if (!/\(Run\)/.test(m.name) && (m.spawns || []).some(sp => sp[0] === id)) out.push(`${m.name}${m.lv ? ` (Lv ${m.lv})` : ""}`);
  return [...new Set(out)];
}
function renderFind() {
  const box = $("findBox"); if (!box) return;
  const q = findQ.trim().toLowerCase();
  let body = "";
  if (findSel) body = findSel[0] === "m" ? monsterCard(findSel[1]) : itemCard(findSel[1]);
  else if (q.length >= 2) {
    const mons = Object.entries(MONSTERS).filter(([id, m]) => !m.dummy && !m.sparring && (m.name.toLowerCase().includes(q) || monEn(id).toLowerCase().includes(q) || id.includes(q))).slice(0, 15);
    const items = Object.entries(BASE_ITEMS).filter(([id, it]) => (it.name || "").toLowerCase().includes(q) || (it.en || "").toLowerCase().includes(q) || id.includes(q)).slice(0, 25);
    body = (mons.length ? `<div class="fd-h">👾 ${bi("Monster", "Monsters")}</div>` + mons.map(([id, m]) => `<div class="list-row fd-r" data-fm="${id}"><span class="ic fd-mi">${m.boss ? "★" : "👾"}</span><span class="nm">${m.name} <b>Lv ${m.lv}</b><small>${monEn(id)} · ${m.race} · ${m.element}</small></span></div>`).join("") : "") +
           (items.length ? `<div class="fd-h">🎒 ${bi("Barang", "Items")}</div>` + items.map(([id, it]) => `<div class="list-row fd-r" data-fi="${id}"><span class="ic">${icI(id)}</span><span class="nm">${it.name}<small>${it.en || ""}</small></span></div>`).join("") : "") ||
           `<p class="muted small">${bi("Tidak ditemukan.", "Nothing found.")}</p>`;
  } else body = `<p class="muted small">${bi("Ketik minimal 2 huruf nama monster atau barang.", "Type at least 2 letters of a monster or item name.")}</p>`;
  box.innerHTML = `<div class="fd-bar"><span>🔍</span><input id="findIn" type="search" placeholder="Cari monster / barang (Find monster / item)" value="${findQ.replace(/"/g, "&quot;")}">${findSel ? `<button id="findBack">◀ ${bi("Kembali", "Back", " (", ")")}</button>` : ""}</div><div class="fd-body">${body}</div><div class="sep"></div>`;
  const inp = $("findIn");
  inp.oninput = () => { findQ = inp.value; findSel = null; const pos = inp.selectionStart; renderFind(); const i2 = $("findIn"); i2.focus(); i2.setSelectionRange(pos, pos); };
  inp.onkeydown = ev => ev.stopPropagation();
  if ($("findBack")) $("findBack").onclick = () => { findSel = null; renderFind(); };
  box.querySelectorAll("[data-fm]").forEach(d => d.onclick = () => { findSel = ["m", d.dataset.fm]; renderFind(); });
  box.querySelectorAll("[data-fi]").forEach(d => d.onclick = () => { findSel = ["i", d.dataset.fi]; renderFind(); });
}
const fdRow = (k, v) => `<div class="fd-kv"><span>${k}</span><b>${v}</b></div>`;
function monsterCard(id) {
  const m = MONSTERS[id], where = whereMonster(id);
  const beh = m.behaviour || (m.aggressive ? "Aggressive" : "Passive");
  return `<div class="fd-title">${m.boss ? "★ " : ""}${m.name} <small>${monEn(id)}</small></div>` +
    `<div class="fd-grid">` + [
      ["Level", m.lv], ["HP", fmt(m.hp)], ["ATK", `${m.atk[0]} - ${m.atk[1]}`], ["DEF / MDEF", `${m.def} / ${m.mdef}`],
      ["STR AGI VIT", `${m.str} · ${m.agi} · ${m.vit}`], ["INT DEX LUK", `${m.int} · ${m.dex} · ${m.luk}`], ["HIT / FLEE", `${m.hit} / ${m.flee}`],
      [bi("Ras", "Race"), m.race], [bi("Elemen", "Element"), m.element], [bi("Ukuran", "Size"), m.size],
      [bi("Sifat", "Behaviour"), beh + (m.assist ? " · assist" : "")], [bi("Serangan", "Attack"), m.ranged ? bi("jarak jauh", "ranged") : bi("jarak dekat", "melee")],
      ["Base EXP", fmt(m.exp)], ["Job EXP", fmt(m.jexp)], ["Ruple", `${fmt(m.zeny?.[0] ?? 0)} - ${fmt(m.zeny?.[1] ?? 0)} r`],
      [bi("Muncul lagi", "Respawn"), m.fieldBoss ? bi("1 jam", "1 hour") : `${m.respawn?.[0] ?? 12} s`],
    ].map(([k, v]) => fdRow(k, v)).join("") + `</div>` +
    `<div class="fd-h">📍 ${bi("Tempat", "Where")}</div><p class="small">${where.length ? where.join(" · ") : m.area || "-"}</p>` +
    `<div class="fd-h">🎁 ${bi("Jatuhan", "Drops")}</div>` +
    (m.drops || []).map(([it, c]) => `<div class="list-row fd-r" data-fi="${it}"><span class="ic">${icI(it)}</span><span class="nm">${ITEMS[it]?.name || it}</span><b class="fd-pct">${pct(c)}</b></div>`).join("");
}
function itemCard(id) {
  const it = BASE_ITEMS[id];
  const shops = Object.entries(SHOPS).filter(([, list]) => list.includes(id)).map(([sid]) => SHOP_WHO[sid] || sid);
  const droppers = Object.entries(MONSTERS).flatMap(([mid, m]) => (m.drops || []).filter(([d]) => d === id).map(([, c]) => [mid, m, c])).sort((a, b) => b[2] - a[2]);
  const rows = [
    [bi("Jenis", "Type"), it.wtype || it.type],
    it.atk && ["ATK", it.atk], it.matk && ["MATK", it.matk], it.def && ["DEF", it.def],
    it.wlv && [bi("Level senjata", "Weapon Lv"), it.wlv], it.slots != null && it.slots > 0 && ["Slot", it.slots],
    it.reqLv && [bi("Butuh Base Lv", "Required Lv"), it.reqLv],
    it.hp && ["HP +", it.hp], it.sp && ["SP +", it.sp],
    it.w != null && [bi("Berat", "Weight"), it.w],
    [bi("Harga beli", "Buy price"), it.price && shops.length ? `${fmt(it.price)} r` : "-"],
    [bi("Harga jual", "Sell price"), `${fmt(it.sell || 0)} r`],
    it.jobs && [bi("Job", "Jobs"), it.jobs.map(j => JOBS[j]?.name || j).join(", ")],
  ].filter(Boolean);
  return `<div class="fd-title"><span class="ic">${icI(id)}</span> ${it.name} <small>${it.en || ""}</small></div>` +
    (it.desc && it.desc !== it.en ? `<p class="small">${it.desc}</p>` : "") +
    `<div class="fd-grid">${rows.map(([k, v]) => fdRow(k, v)).join("")}</div>` +
    `<div class="fd-h">🏪 ${bi("Dijual di", "Sold by")}</div><p class="small">${shops.length ? shops.join("<br>") : bi("Tidak dijual di toko.", "Not sold in shops.")}</p>` +
    `<div class="fd-h">👾 ${bi("Dijatuhkan oleh", "Dropped by")}</div>` +
    (droppers.length ? droppers.map(([mid, m, c]) => `<div class="list-row fd-r" data-fm="${mid}"><span class="ic fd-mi">${m.boss ? "★" : "👾"}</span><span class="nm">${m.name} <b>Lv ${m.lv}</b><small>${whereMonster(mid).slice(0, 2).join(" · ") || m.area || ""}</small></span><b class="fd-pct">${pct(c)}</b></div>`).join("")
      : `<p class="small muted">${bi("Tidak dijatuhkan monster.", "Not dropped by monsters.")}</p>`);
}

// =====================================================================
// quantity picker (shops, trades)
// =====================================================================
function askQty(o) {
  const box = $("qtyBox"), max = Math.max(1, o.max | 0);
  let n = Math.min(max, Math.max(1, o.start || 1));
  const draw = () => {
    box.innerHTML = `<div class="qty-title">${o.id ? `<span class="ic">${icI(o.id)}</span>` : ""}<b>${o.title}</b></div>
      <div class="qty-row"><button data-q="-10">-10</button><button data-q="-1">−</button><input id="qtyIn" type="number" inputmode="numeric" min="1" max="${max}" value="${n}">
      <button data-q="1">+</button><button data-q="10">+10</button><button data-q="max">Max</button></div>
      <div class="qty-sub">${o.price != null ? `Total: <b>${fmt(o.price * n)}</b> r · ` : ""}maks ${fmt(max)} (max)</div>
      <div class="qty-btns"><button id="qtyOk">OK</button><button id="qtyNo">Batal (Cancel)</button></div>`;
    box.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { const q = b.dataset.q; n = q === "max" ? max : Math.min(max, Math.max(1, n + +q)); draw(); });
    const inp = $("qtyIn");
    inp.oninput = () => { n = Math.min(max, Math.max(1, Math.floor(+inp.value || 1))); box.querySelector(".qty-sub b") && (box.querySelector(".qty-sub b").textContent = fmt(o.price * n)); };
    inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") $("qtyOk").click(); if (ev.key === "Escape") $("qtyNo").click(); };
    $("qtyOk").onclick = () => { box.classList.remove("open"); n = Math.min(max, Math.max(1, Math.floor(+inp.value || n))); o.ok(n); };
    $("qtyNo").onclick = () => box.classList.remove("open");
  };
  draw(); box.classList.add("open");
}

// =====================================================================
// trading with another player (online)
// =====================================================================
let TR = null;
function requestTrade(name) {
  if (!NET.on) return log("Tukar barang hanya saat online. (Trading needs online play.)", "sys");
  NET.send({ t: "treq", name });
}
const tradeAvail = id => (P.inv[id] || 0) - (Object.values(P.equip).includes(id) ? 1 : 0) - (TR?.mine.items.find(([k]) => k === id)?.[1] || 0);
function sendOffer() { NET.send({ t: "toffer", items: TR.mine.items, zeny: TR.mine.zeny }); }
function renderTrade() {
  const w = $("tradeWin");
  if (!TR) { w.classList.remove("open"); return; }
  const list = (o, mine) => (o.items.length ? o.items.map(([id, n]) => `<div class="tr-it" ${mine && !TR.lockMine ? `data-unoffer="${id}"` : ""}><span class="ic">${icI(id)}</span>${ITEMS[id]?.name || id} x${n}</div>`).join("")
    : `<p class="muted small">(kosong · empty)</p>`) + `<div class="tr-z">${BAG_IC} ${fmt(o.zeny)} r</div>`;
  const tag = (lock, ok) => ok ? `<span class="tr-tag ok">✔ Siap (Ready)</span>` : lock ? `<span class="tr-tag lock">🔒 Kunci (Locked)</span>` : "";
  const inv = Object.keys(P.inv).filter(id => tradeAvail(id) > 0);
  w.innerHTML = `<button class="x" data-tclose>✕</button>
    <div class="tr-cols"><div class="tr-col"><b>Tawaranmu</b><small> (You)</small> ${tag(TR.lockMine, TR.okMine)}${list(TR.mine, true)}</div>
    <div class="tr-col"><b>${TR.with}</b> ${tag(TR.lockTheirs, TR.okTheirs)}${list(TR.theirs, false)}</div></div>
    ${TR.lockMine ? "" : `<div class="sep"></div><div class="small muted">Ketuk barang untuk ditawarkan (Tap an item to offer it):</div>
      <div class="tr-inv">${inv.map(id => `<button class="tr-pick" data-offer="${id}" title="${nm(ITEMS[id])}">${icI(id)}<i>${tradeAvail(id)}</i></button>`).join("") || `<span class="muted small">(tidak ada · nothing)</span>`}</div>
      <div class="tr-zrow">Ruple: <input id="trZeny" type="number" inputmode="numeric" min="0" max="${P.zeny}" value="${TR.mine.zeny}"><button id="trZset">Set</button></div>`}
    <div class="sep"></div><div class="tr-btns">
      <button id="trLock" ${TR.lockMine ? "disabled" : ""}>🔒 Kunci (OK)</button>
      <button id="trGo" ${TR.lockMine && TR.lockTheirs && !TR.okMine ? "" : "disabled"}>🤝 Tukar (Trade)</button>
      <button id="trCancel">Batal (Cancel)</button></div>`;
  w.querySelectorAll("[data-offer]").forEach(b => b.onclick = () => {
    const id = b.dataset.offer, max = tradeAvail(id);
    const add = n => { const e = TR.mine.items.find(([k]) => k === id); if (e) e[1] += n; else if (TR.mine.items.length < 10) TR.mine.items.push([id, n]); else return log("Maksimal 10 jenis barang. (Up to 10 kinds of items.)", "sys"); sendOffer(); renderTrade(); };
    if (max <= 1) add(1); else askQty({ id, title: `Tawarkan ${ITEMS[id].name} (Offer)`, max, ok: n => add(Math.min(n, tradeAvail(id))) });
  });
  w.querySelectorAll("[data-unoffer]").forEach(d => d.onclick = () => { TR.mine.items = TR.mine.items.filter(([k]) => k !== d.dataset.unoffer); sendOffer(); renderTrade(); });
  const zs = $("trZset"); if (zs) { const zi = $("trZeny"); zi.onkeydown = ev => ev.stopPropagation(); zs.onclick = () => { TR.mine.zeny = Math.min(P.zeny, Math.max(0, Math.floor(+zi.value || 0))); sendOffer(); renderTrade(); }; }
  $("trLock").onclick = () => NET.send({ t: "tlock" });
  $("trGo").onclick = () => NET.send({ t: "tok" });
  $("trCancel").onclick = w.querySelector("[data-tclose]").onclick = () => NET.send({ t: "tcancel" });
}
Object.assign(NET.handlers, {
  treq(msg) {
    dialog("Tukar Barang", `${msg.from} ingin bertukar barang denganmu.\n(${msg.from} wants to trade with you.)`, [
      ["Terima (Accept)", () => NET.send({ t: "tacc" })], ["Tolak (Decline)", () => NET.send({ t: "tdecline" })]]);
  },
  topen(msg) {
    TR = { with: msg.with, mine: { items: [], zeny: 0 }, theirs: { items: [], zeny: 0 }, lockMine: false, lockTheirs: false, okMine: false, okTheirs: false };
    const w = $("tradeWin"); w.classList.add("open"); renderTrade(); placeWin(w);
    log(`Tukar barang dengan ${msg.with}. (Trading with ${msg.with}.)`, "sys");
  },
  tstate(msg) { if (!TR) return; Object.assign(TR, { mine: msg.mine, theirs: msg.theirs, lockMine: msg.lockMine, lockTheirs: msg.lockTheirs, okMine: msg.okMine, okTheirs: msg.okTheirs }); renderTrade(); },
  tclose(msg) { TR = null; $("tradeWin").classList.remove("open"); log(msg.text || "Tukar batal. (Trade cancelled.)", "sys"); },
  tdone(msg) {
    for (const [id, n] of msg.give.items) if ((P.inv[id] || 0) >= n) removeItem(id, n);
    P.zeny = Math.max(0, P.zeny - msg.give.zeny);
    for (const [id, n] of msg.get.items) if (ITEMS[id]) addItem(id, n);
    P.zeny += msg.get.zeny;
    TR = null; $("tradeWin").classList.remove("open");
    log(`Tukar barang dengan ${msg.with} selesai! (Trade complete.)`, "sys"); sfx("coin");
    updateHud(); renderOpenWindows(); renderHotbar(); save();
  },
});

// ---------- login screen ----------
// remember this device: a token from the server lets a reload (or a server restart) log straight back in
const SESSION_KEY = "ln-session";
const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
const setSession = v => { try { v ? localStorage.setItem(SESSION_KEY, JSON.stringify(v)) : localStorage.removeItem(SESSION_KEY); } catch {} };
function setupLogin() {
  const box = $("loginBox");
  const fromServer = servedByServer();
  $("serverRow").style.display = fromServer ? "none" : "";
  $("serverInput").value = defaultServer();
  const status = t => ($("loginStatus").textContent = t);
  const host = () => fromServer ? location.host : $("serverInput").value;
  const onAuth = (msg, user) => {
    if (!msg.ok) { if (msg.resume) setSession(null); box.style.display = ""; return status(msg.msg); }
    NET.on = true; NET.id = msg.id; NET.name = msg.name;
    if (msg.token) setSession({ user: msg.name, token: msg.token, host: host() });
    box.style.display = "none";
    if (msg.save && msg.save.name) {
      msg.save.name = msg.name; msg.save.run = null;
      if (!msg.vrm || !vrmWanted()) return begin(msg.save);
      // VRoid characters: download them first (with a progress bar), so the world opens with everyone already on their VRoid body
      vrmCover("Memuat karakter · Loading characters", 0);
      vrmConfigure({ host: host(), token: msg.token, allowed: true, sameOrigin: fromServer })
        .then(ok => ok ? vrmPreload({ job: msg.save.job, look: msg.save.look }, k => vrmCover("Memuat karakter · Loading characters", k)) : null)
        .catch(() => null).then(() => begin(msg.save));
      return;
    }
    if (msg.vrm && vrmWanted()) vrmConfigure({ host: host(), token: msg.token, allowed: true, sameOrigin: fromServer }).then(ok => { if (ok) vrmReady(); });
    // new account: make the character (the name is the username)
    onlineNew = true;
    $("offlineBox").style.display = "block";
    $("nameInput").value = msg.name; $("nameInput").disabled = true;
    $("newBtn").style.display = "none";
    $("startBtn").style.display = ""; $("startBtn").textContent = "Mulai petualangan (Start)";
    creatingNew = true; previewLook = defaultLook("m");
    $("creator").style.display = "block";
    renderCreator($("creator"), previewLook, buildPreview); buildPreview();
  };
  const go = async kind => {
    const user = $("userInput").value.trim(), pass = $("passInput").value;
    if (!user || !pass) return status("Isi username dan password. (Enter a username and password.)");
    status("Menghubungkan... (Connecting...)");
    try {
      if (!NET.ws || NET.ws.readyState !== 1) await connect(host());
    } catch (e) { return status(e.message); }
    NET.handlers.auth = msg => onAuth(msg, user);
    NET.send({ t: kind, user, pass });
  };
  $("loginBtn").onclick = () => go("login");
  $("registerBtn").onclick = () => go("register");
  $("passInput").addEventListener("keydown", e => { if (e.key === "Enter") go("login"); });
  $("offlineLink").onclick = ev => { ev.preventDefault(); box.style.display = "none"; $("offlineBox").style.display = "block"; };
  // saved session on this device: log in without the password
  const ses = getSession();
  if (ses?.token && !location.search.includes("nologin")) {
    $("userInput").value = ses.user;
    status(`Masuk sebagai ${ses.user}... (Logging in as ${ses.user}...)`);
    (async () => {
      try { await connect(fromServer ? location.host : ses.host || host()); }
      catch (e) { return status(e.message); }
      NET.handlers.auth = msg => onAuth(msg, ses.user);
      NET.send({ t: "resume", user: ses.user, token: ses.token });
    })();
  }
}
// the server went away (restart, shutdown, network): keep playing the same character and reconnect quietly
let reconnecting = false;
async function autoReconnect() {
  if (reconnecting) return;
  const ses = getSession();
  if (!ses?.token) {
    return dialog("Server", "Koneksi ke server terputus.\n(Disconnected from the server.)", [["Muat ulang (Reload)", () => location.reload()]]);
  }
  reconnecting = true;
  const bar = document.createElement("div"); bar.id = "netBar"; bar.textContent = "Menyambung ulang ke server... (Reconnecting...)";
  document.body.appendChild(bar);
  for (let i = 0; ; i++) {
    await new Promise(r => setTimeout(r, Math.min(10000, 1500 + i * 1000)));
    if (NET.kicked) break;
    try {
      await connect(servedByServer() ? location.host : ses.host || defaultServer());
      const ok = await new Promise(res => { NET.handlers.auth = msg => res(msg); NET.send({ t: "resume", user: ses.user, token: ses.token }); setTimeout(() => res(null), 6000); });
      if (!ok) continue;
      if (!ok.ok) { setSession(null); bar.remove(); reconnecting = false; return dialog("Server", ok.msg, [["Muat ulang (Reload)", () => location.reload()]]); }
      NET.on = true; NET.id = ok.id; NET.name = ok.name;
      if (P) { loadMap(mapId, MAPS[mapId]?.dungeon ? null : [player.obj.position.x, player.obj.position.z]); save(); }
      log("Tersambung lagi ke server. (Reconnected.)", "sys");
      break;
    } catch { /* try again */ }
  }
  bar.remove(); reconnecting = false;
}
let onlineNew = false;
// the VRM list arrived after login: show the VRoid characters on everyone already on screen
// a screen over the game while VRoid characters download or put their bodies on
let coverEl = null, coverWait = 0;
function vrmCover(text, k) {
  if (!coverEl) {
    coverEl = document.createElement("div"); coverEl.id = "vrmCover";
    coverEl.innerHTML = '<img class="lc-logo" src="art/brand/logo-560.png" alt="Legenda Nusa">' +
      '<div class="lc-box"><div class="lc-t">Loading<span class="lc-dots"><i>.</i><i>.</i><i>.</i></span></div>' +
      '<div class="lc-track"><div class="lc-bar"><div class="b"></div></div><div class="lc-run"></div></div>' +
      '<div class="lc-sub"><span class="s"></span><b class="p"></b></div></div>' +
      `<div style="position:absolute;bottom:8px;right:12px;font:11px sans-serif;opacity:.55;color:#fff">build ${window.LN_BUILD || "dev"}${isTouchDevice ? " · phone mode" : ""}${lowMemDevice ? " · low memory" : ""}</div>`;
    document.body.appendChild(coverEl);
  }
  coverEl.style.display = "flex"; coverEl.style.opacity = "1";
  const pct = Math.round((k || 0) * 100);
  coverEl.querySelector(".s").textContent = text;
  coverEl.querySelector(".p").textContent = pct + "%";
  coverEl.querySelector(".b").style.width = pct + "%";
  coverEl.querySelector(".lc-run").style.left = pct + "%";
}
function vrmUncover() { if (!coverEl) return; coverEl.style.opacity = "0"; setTimeout(() => { if (coverEl.style.opacity === "0") coverEl.style.display = "none"; }, 450); }
// after a map loads: keep the screen covered until the nearby characters wear their VRoid bodies (at most 45 s)
function coverUntilVrm(maxS = 45) {
  if (!VRMX.on) return vrmUncover();
  const my = ++coverWait, t0 = performance.now();
  const check = () => {
    if (my !== coverWait) return;
    const dt = (performance.now() - t0) / 1000;
    if ((dt > 0.9 && vrmSettled(player.obj)) || dt > maxS) return vrmUncover();
    if (dt > 0.25) vrmCover("Menyiapkan karakter · Dressing the characters", Math.min(0.95, dt / 12));
    setTimeout(check, 200);
  };
  check();
}
function vrmReady() {
  if (P && player.obj && !document.body.classList.contains("titling")) rebuildPlayerKeepPos();
  for (const e of entities) if (e.type === "pc" && e.obj) attachVrm(e.obj, e.app || {}, true);
  if ($("creator")?.style.display === "block") { renderCreator($("creator"), previewLook, buildPreview); buildPreview(); }
}

// =====================================================================
// character customisation (title screen and Salon Mbak Ayu)
// =====================================================================
const cName = i => { const [a, b] = COLOR_NAMES[i] || ["", ""]; return getLang() === "en" ? b : getLang() === "id" ? a : `${a} (${b})`; };
function renderCreator(box, look, onChange) {
  if (look.eye == null) look.eye = 0;
  migrateEye(look);
  if (look.eyeColor == null) { look.eyeColor = 2; look.eyePal = 2; }
  const row = (label, inner) => `<div class="cr-row"><span>${label}</span>${inner}</div>`;
  // VRoid characters: their own hairstyles (hair_m_* / hair_f_*), kept in look.vhair; the modelled hair stays for everyone else
  const vh = VRMX.on ? vrmHairs(look.gender === "f" ? "f" : "m") : [];
  if (vh.length && !vh.includes(look.vhair)) look.vhair = vrmDefaultHair(look.gender === "f" ? "f" : "m");
  const pick = (key, list, en) => `<div class="cr-pick"><button data-prev="${key}">‹</button><b>${getLang() === "en" ? en[look[key]] : getLang() === "id" ? list[look[key]] : `${list[look[key]]}<br><small class="muted">${en[look[key]]}</small>`}</b><button data-next="${key}">›</button></div>`;
  box.innerHTML =
    row("Jenis kelamin (Gender)", `<div class="cr-pick cr-seg"><button data-g="m" class="${look.gender === "m" ? "on" : ""}">Laki-laki (Male)</button><button data-g="f" class="${look.gender === "f" ? "on" : ""}">Perempuan (Female)</button></div>`) +
    (vh.length ? row("Gaya rambut<br><small class='muted'>Hairstyle</small>", `<div class="cr-pick"><button data-vh="-1">‹</button><b>${String(vh.indexOf(look.vhair) + 1).padStart(2, "0")} · ${vrmHairName(look.vhair)}</b><button data-vh="1">›</button></div>`)
      : row("Rambut<br><small class='muted'>Hair</small>", pick("hair", HAIR_STYLES, HAIR_STYLES_EN))) +
    row("Warna rambut<br><small class='muted'>Hair color</small>", `<div class="swatches sw18">${HAIR_COLORS.map((c, i) => `<button class="sw ${look.hairColor === i ? "on" : ""}" data-hc="${i}" title="${cName(i)}" style="background:linear-gradient(160deg, ${c} 0 55%, #0004)"></button>`).join("")}</div>`) +
    row("Wajah<br><small class='muted'>Face</small>", pick("face", FACES, FACES_EN)) +
    row("Mata<br><small class='muted'>Eyes</small>", `<div class="cr-pick"><button data-prev="eye">‹</button><b>${String(look.eye + 1).padStart(2, "0")} · ${EYE_NAMES[look.gender === "f" ? "f" : "m"][look.eye]}</b><button data-next="eye">›</button></div>`) +
    row("Warna mata<br><small class='muted'>Eye colour</small>", `<div class="swatches sw18">${EYE_COLORS.map((c, i) => `<button class="sw ${look.eyeColor === i ? "on" : ""}" data-ec="${i}" title="${cName(i)}" style="background:radial-gradient(circle at 40% 35%, #fff8 0 12%, ${c} 30%, #0006 100%)"></button>`).join("")}</div>`) +
    row("Kulit<br><small class='muted'>Skin</small>", `<div class="swatches">${SKINS.map((c, i) => `<button class="sw ${look.skin === i ? "on" : ""}" data-sk="${i}" style="background:${c}"></button>`).join("")}</div>`);
  const counts = { hair: HAIR_STYLES.length, face: FACES.length, eye: 10 };
  const changed = () => { renderCreator(box, look, onChange); onChange(look); };
  box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { if (look.gender !== b.dataset.g) { look.gender = b.dataset.g; changed(); } });
  box.querySelectorAll("[data-prev]").forEach(b => b.onclick = () => { const k = b.dataset.prev; look[k] = (look[k] - 1 + counts[k]) % counts[k]; changed(); });
  box.querySelectorAll("[data-next]").forEach(b => b.onclick = () => { const k = b.dataset.next; look[k] = (look[k] + 1) % counts[k]; changed(); });
  box.querySelectorAll("[data-hc]").forEach(b => b.onclick = () => { look.hairColor = +b.dataset.hc; changed(); });
  box.querySelectorAll("[data-vh]").forEach(b => b.onclick = () => { look.vhair = vh[(vh.indexOf(look.vhair) + +b.dataset.vh + vh.length) % vh.length]; changed(); });
  box.querySelectorAll("[data-sk]").forEach(b => b.onclick = () => { look.skin = +b.dataset.sk; changed(); });
  box.querySelectorAll("[data-ec]").forEach(b => b.onclick = () => { look.eyeColor = +b.dataset.ec; look.eyePal = 2; changed(); });
}

const SALON_PRICE = 500;
let salonBackup = null;
function talkSalon(name = "Mbak Ayu") {
  dialog(name, `Mau ganti gaya? Rambut, warna, wajah, semua bisa!\nNew look for ${SALON_PRICE} r.`, [
    ["Ganti gaya (Change style)", () => { salonBackup = { ...P.look }; openWin("salonWin"); }], ["Tutup (Close)", null]]);
}
function renderSalon() {
  const w = $("salonWin");
  w.innerHTML = `<button class="x" data-close>✕</button><div id="salonCreator"></div><div class="sep"></div>
    <div class="dlg-btns" style="flex-direction:row"><button id="salonOk" ${P.zeny < SALON_PRICE ? "disabled" : ""}>${getLang() === "en" ? "Save" : "Simpan"} (${SALON_PRICE} r)</button><button id="salonCancel">Batal</button></div>`;
  const look = P.look;
  renderCreator($("salonCreator"), look, () => rebuildPlayerKeepPos());
  const restore = () => { if (salonBackup) { P.look = salonBackup; salonBackup = null; rebuildPlayerKeepPos(); } w.classList.remove("open"); };
  $("salonOk").onclick = () => {
    if (P.zeny < SALON_PRICE) return;
    P.zeny -= SALON_PRICE; salonBackup = null; w.classList.remove("open");
    log("Gaya baru! (New look saved.)", "sys"); fx.sparkles(player.obj, "#ff9bd2", 20, 1.2); updateHud(); save();
  };
  $("salonCancel").onclick = restore;
  w.querySelector("[data-close]").onclick = restore;
}
// ---- tailor: dye the job clothes, like RO's cloth dyes. Colourway #0 is the job line's own theme.
const DYE_PRICE = 20000, COSTUME_DYE_PRICE = 150000;
let dyeBackup = null, dyeMode = "job";
const LINE_NAME = { swordsman: "Swordsman · Hero · Knight", thief: "Thief · Assassin · Rogue", archer: "Archer · Hunter · Bard",
  mage: "Mage · Wizard · Seer", acolyte: "Acolyte · Priest · Monk", merchant: "Merchant · Blacksmith · Alchemist" };
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let dyeGroup = "all";
function renderDye() {
  const cos = dyeMode === "costume", key = cos ? "cdye" : "dye", price = cos ? COSTUME_DYE_PRICE : DYE_PRICE;
  const w = $("dyeWin"), job = cos ? ITEMS[P.costume?.body]?.outfit || P.job : P.job, line = LINE_OF[job], n = DYES.length;
  const cur = P[key] || 0, D = DYES[cur], q = line ? palette(job, cur) : null;
  const chip = i => { const pq = palette(line ? job : "swordsman", i); return `<button class="dye-chip ${i === cur ? "on" : ""}" data-dye="${i}" title="#${i} ${DYES[i].en}"><i style="background:${pq.main}"></i><i style="background:${pq.accent}"></i><i style="background:${pq.light}"></i><b>${i}</b></button>`; };
  w.innerHTML = `<button class="x" data-close>✕</button>
    ${line ? `<div class="muted" style="margin-bottom:6px">${cos ? bi("Kostum badan", "Body costume", " · ") + ": " + esc(ITEMS[P.costume.body].name) : LINE_NAME[line]}</div>` : `<div class="muted" style="margin-bottom:6px">Novice belum punya warna baju. (Novice clothes can't be dyed.)</div>`}
    <div class="cr-row"><span>${bi("Warna", "Colour", " · ")}</span>
      <div class="cr-pick"><button data-dprev>‹</button><b>#${cur} ${bi(D.name, D.en, " · ")}</b><button data-dnext>›</button></div></div>
    <div class="cr-row"><span>${bi("Kode", "Code", " · ")}</span>
      <div class="cr-pick"><input id="dyeCode" type="number" min="0" max="${n - 1}" value="${cur}" style="width:56px"><button id="dyeGo">Go</button></div></div>
    <div class="tabs dye-tabs">${DYE_GROUPS.map(([g, a, b]) => `<button data-dgrp="${g}" class="${dyeGroup === g ? "on" : ""}">${bi(a, b, " · ")}</button>`).join("")}</div>
    <div class="dye-grid">${DYES.map((d, i) => [d, i]).filter(([d]) => dyeGroup === "all" || (d.g || "classic") === dyeGroup).map(([, i]) => chip(i)).join("")}</div>
    ${line && !RO_JOBS.has(job) ? `<div class="muted" style="margin-top:6px">Baju 2nd job versi baru menyusul; warna tersimpan. (New 2nd-job clothes are coming; your colour is kept.)</div>` : ""}
    <div class="sep"></div>
    <div class="dlg-btns" style="flex-direction:row"><button id="dyeOk" ${P.zeny < price || cur === dyeBackup || !line ? "disabled" : ""}>${bi("Simpan", "Save", " · ")} ${fmt(price)} r</button><button id="dyeCancel">${bi("Batal", "Cancel", " · ")}</button></div>`;
  const set = i => { P[key] = ((i % n) + n) % n; rebuildPlayerKeepPos(); renderDye(); };
  w.querySelector("[data-dprev]").onclick = () => set(cur - 1);
  w.querySelector("[data-dnext]").onclick = () => set(cur + 1);
  w.querySelectorAll("[data-dye]").forEach(b => b.onclick = () => set(+b.dataset.dye));
  w.querySelectorAll("[data-dgrp]").forEach(b => b.onclick = () => { dyeGroup = b.dataset.dgrp; renderDye(); });
  w.querySelector(".dye-chip.on")?.scrollIntoView({ block: "nearest" });
  $("dyeGo").onclick = () => { const v = parseInt($("dyeCode").value, 10); if (!isNaN(v)) set(Math.max(0, Math.min(n - 1, v))); };
  $("dyeCode").onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") $("dyeGo").click(); };
  const restore = () => { if (dyeBackup !== null) { P[key] = dyeBackup; dyeBackup = null; rebuildPlayerKeepPos(); } w.classList.remove("open"); };
  $("dyeOk").onclick = () => {
    if (P.zeny < price || !line) return;
    P.zeny -= price; dyeBackup = null; w.classList.remove("open");
    log(`${cos ? "Kostum" : "Baju"} dicelup: #${P[key]} ${DYES[P[key]].name}. (${cos ? "Costume" : "Clothes"} dyed: ${DYES[P[key]].en}.)`, "sys"); fx.sparkles(player.obj, q?.trim || "#e0b04a", 20, 1.2); updateHud(); save();
  };
  $("dyeCancel").onclick = restore;
  w.querySelector("[data-close]").onclick = restore;
}
function wearCostume(id) {
  const it = ITEMS[id]; if (!it || it.type !== "costume") return;
  P.costume = P.costume || {};
  const slot = it.cslot || "body";
  if (P.costume[slot] === id) delete P.costume[slot]; else P.costume[slot] = id;
  rebuildPlayerKeepPos(); renderOpenWindows(); save();
}
function rebuildPlayerKeepPos() {
  const pos = player.obj.position.clone(), rot = player.obj.rotation.y;
  buildPlayerModel();
  player.obj.position.copy(pos); player.obj.rotation.y = rot;
}

// =====================================================================
// start
// =====================================================================
const existing = loadSave();
setupLogin();
if (existing) {
  $("nameInput").value = existing.name;
  $("startBtn").textContent = `Lanjutkan sebagai ${existing.name} (Continue)`;
} else $("newBtn").style.display = "none";

function begin(data) {
  P = migrateSave(data);
  if (["testchar", "testchar2", "testchar3"].includes(String(P.name || "").toLowerCase()) && !P.wpnOff1) { P.equip.weapon = null; P.wpnOff1 = true; }
  P.job = P.job || "novice";
  if (preview) { scene.remove(preview); preview = null; }
  document.body.classList.remove("titling");
  player.obj.visible = true;
  $("title").style.display = "none";
  buildPlayerModel();
  const D = derived();
  if (P.hp <= 1) { P.hp = D.maxHp; P.sp = D.maxSp; }
  loadMap(P.map || "kota", P.pos || [0, 6]);
  updateHud();
  renderHotbar();
  if (NET.on) log(`Online sebagai ${NET.name}. Ketik di chat untuk bicara · /p party · /w nama · /invite nama · /who`, "sys");
  if (!existing || data !== existing) {
    log(`Selamat datang di Legenda Nusa, ${P.name}!`, "sys");
    log("Kamu punya 48 status points. Buka Status (C) untuk membaginya. (Open Status with C to spend them.)", "sys");
    log("Bicara dengan Pak Kades (berpeci) untuk misi pertama.", "npc");
    openWin("helpWin");
  } else log(`Selamat datang kembali, ${P.name}!`, "sys");
}
$("startBtn").onclick = () => {
  if (onlineNew) { const np = newPlayer(NET.name); np.look = { ...previewLook }; begin(np); return save(); }
  if (existing) return begin(existing);
  const name = $("nameInput").value.trim() || "Pengembara";
  const np = newPlayer(name); np.look = { ...previewLook };
  begin(np);
};
$("newBtn").onclick = () => {
  if (!creatingNew) {
    // first click: show the creator for a new character
    creatingNew = true;
    previewLook = defaultLook("m");
    $("creator").style.display = "block";
    renderCreator($("creator"), previewLook, buildPreview);
    buildPreview();
    $("newBtn").textContent = "Buat karakter baru (Create)";
    $("startBtn").style.display = "none";
    $("nameInput").value = "";
    return;
  }
  if (existing && !confirm("Start a new character? Your current progress will be replaced.")) return;
  const name = $("nameInput").value.trim() || "Pengembara";
  localStorage.removeItem(SAVE_KEY);
  const np = newPlayer(name); np.look = { ...previewLook };
  begin(np);
};
$("nameInput").addEventListener("keydown", e => { if (e.key === "Enter") $("startBtn").click(); });

// title screen: the town in the background and a live preview of your character
let preview = null, previewLook = existing?.look ? { ...existing.look } : defaultLook("m"), previewDrag = null;
function buildPreview() {
  if (preview) scene.remove(preview);
  const job = existing && !creatingNew ? existing.job || "novice" : "novice";
  const L = JOBS[job].look;
  const w = existing && !creatingNew ? existing.equip?.weapon : "pisau_dapur";
  preview = character({ outfit: job, look: previewLook, shirt: L.shirt, pants: L.pants, hat: L.hat, hatColor: L.hatColor, robe: L.robe, sash: L.sash,
                        mask: L.mask, weapon: w, hand: w ? ITEMS[w].hand || "right" : "right" });
  attachVrm(preview, { job, look: previewLook });
  preview.position.set(0, 0, 18);
  preview.rotation.y = previewRot;
  scene.add(preview);
}
let previewRot = 0.4, creatingNew = !existing;
(function titleBackdrop() {
  document.body.classList.add("titling");
  P = newPlayer("x");
  buildPlayerModel();
  player.obj.visible = false;
  player.label.style.display = "none";
  mapId = "kota";
  pieceQueue = []; MAPS.kota.build(); flushPieces();
  entities.forEach(e => (e.label.style.display = "none"));
  P = null;
  buildPreview();
  if (existing) $("creator").style.display = "none";
  else renderCreator($("creator"), previewLook, buildPreview);
})();
canvas.addEventListener("pointerdown", ev => { if (!P) previewDrag = { x: ev.clientX, r: previewRot }; });
addEventListener("pointermove", ev => { if (!P && previewDrag) previewRot = previewDrag.r + (ev.clientX - previewDrag.x) * 0.01; });
addEventListener("pointerup", () => (previewDrag = null));
function titleFrame(dt) {
  if (!preview) return;
  if (!previewDrag) previewRot += dt * 0.25;
  preview.rotation.y = previewRot;
  animateRig(preview, dt, {});
  const wide = innerWidth / innerHeight > 1.2;
  const off = wide ? -1.35 : 0;                                   // character sits to the right of the menu
  preview.position.x = 0;
  camera.position.set(off * 1.6, 1.3, 23.6);
  camera.lookAt(off * 1.6, 1.0, 18);
}
requestAnimationFrame(frame);


// =====================================================================
// generic skill engine (second jobs and the extra first-job skills)
// =====================================================================
const fnv = (v, lv, m) => (typeof v === "function" ? v(lv, m) : v);
function spendSp(sk, lv) {
  const c = sk.sp(lv), z = sk.zeny ? sk.zeny(lv) : 0;
  if (P.sp < c) { log("SP tidak cukup. (Not enough SP.)", "sys"); return false; }
  if (P.zeny < z) { log(`Ruple tidak cukup: butuh ${fmt(z)} r. (Not enough Ruple.)`, "sys"); return false; }
  if (!sk.hide) breakHide();
  P.sp -= c; P.zeny -= z; updateHud();
  floatText(headPos(player).add(new THREE.Vector3(0, 0.4, 0)), sk.name + "!", "lvl");
  player.combatT = Math.max(player.combatT || 0, 4);
  return true;
}
const skillOpts = (sk, lv, m) => ({ magic: !!sk.magic, element: sk.element, skill: true, stun: fnv(sk.stun, lv, m) || 0, slow: fnv(sk.slow, lv, m) || 0,
                                    neverMiss: sk.neverMiss, ignoreDef: sk.ignoreDef, noCrit: !!sk.magic });
function stunMonster(m, sec) {
  if (!sec || m.hp <= 0) return;
  if (m.def.boss || m.def.mini) sec *= 0.3;
  m.stun = Math.max(m.stun || 0, sec);
  if (NET.on && m.netId) NET.send({ t: "stun", id: m.netId, sec });
  if (!m.stunFx) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: "#ffe066" })); st.position.set(Math.cos(i * 2.1) * 0.35, 0, Math.sin(i * 2.1) * 0.35); g.add(st); }
    g.position.y = (m.height || 2) / (m.obj.scale.x || 1) + 0.1; m.obj.add(g); m.stunFx = g;
    if (m.netId) setTimeout(() => { if (m.stunFx) { m.obj.remove(m.stunFx); m.stunFx = null; } }, sec * 1000);
  }
}
function slowMonster(m, sec) {
  if (!sec || m.hp <= 0) return;
  m.cursed = Math.max(m.cursed || 0, sec);
  if (NET.on && m.netId) NET.send({ t: "curse", id: m.netId, sec });
}
// targeted skills: hit / bolt / area
function genericTarget(id, lv, m) {
  const sk = SKILLS[id];
  if (!spendSp(sk, lv)) return;
  if (sk.kind === "area") return genericArea(id, lv, m);
  if (sk.kind === "provoke") {                     // Provokasi: the monster turns on you, weaker defence, stronger attacks
    player.target = null;
    startAction(sk.anim, 0.45, [[0.35, () => {
      if (m.hp <= 0) return;
      m.provoked = 30; m.provokeLv = lv;
      m.target = "player"; m.state = "chase";
      if (m.netId) NET.send({ t: "provoke", id: m.netId });
      floatText(headPos(m), "Provokasi!", "lvl"); fx.sparkles(m.obj, sk.color, 14, 0.9); sfx("buff");
    }]]);
    return;
  }
  const me = player.obj, mult = fnv(sk.mult, lv), hits = fnv(sk.hits, lv, m) || 1, opts = skillOpts(sk, lv, m);
  if (sk.kind === "bolt") {
    const cast = sk.cast ?? (sk.magic ? 0.6 : 0);
    const fire = () => {
      for (let i = 0; i < hits; i++) setTimeout(() => {
        if (m.hp <= 0) return;
        sfx(sk.proj === "lightning" ? "thunder" : sk.proj === "ice" ? "ice" : sk.proj === "spear" || sk.proj === "potion" || sk.proj === "card" ? "throw" : sk.proj === "note" ? "note" : "cast", { gap: 0.1 });
        if (sk.proj === "lightning") { fx.lightning(m, sk.color); playerHit(m, mult, { ...opts, slow: i ? 0 : opts.slow }); }
        else fx.projectile(handPos(), m, sk.proj || "orb", sk.proj === "spear" ? 26 : 18, () => playerHit(m, mult, { ...opts, slow: i ? 0 : opts.slow }), sk.color);
      }, i * 160);
    };
    if (cast) { fx.runeCircle(me, cast + 0.2, sk.color); startAction("cast", cast, [], { after: fire }); }
    else startAction(sk.anim || "thrust", 0.5, [[0.4, fire]]);
    return;
  }
  if (sk.throwItem) {                              // Lempar Barang: any unequipped item becomes ammo
    const worn = Object.values(P.equip);
    const pool = Object.keys(P.inv).filter(k => !worn.includes(k) || P.inv[k] > 1).filter(k => ITEMS[k]?.type !== "egg");
    if (!pool.length) { P.sp += sk.sp(lv); updateHud(); return log("Tidak ada barang untuk dilempar. (Nothing to throw.)", "sys"); }
    const key = pool[Math.floor(Math.random() * pool.length)], it = ITEMS[key], w = it.w || 3;
    removeItem(key, 1); renderOpenWindows(); renderHotbar();
    log(`Melempar ${it.name}! (Threw ${it.name}!)`, "sys");
    const D = derived(), m2 = mult * (1 + (w * 10) / Math.max(1, D.atk));
    startAction("throw", 0.55, [[0.4, () => { sfx("throw"); fx.projectile(handPos(), m, "potion", 18, () => playerHit(m, m2, { ...opts, neverMiss: true }), "#c9b892"); }]]);
    return;
  }
  // kind "hit": weapon (or holy) strikes on one target
  const dur = Math.max(0.55, Math.min(1.2, 0.18 * hits + 0.4));
  const impacts = [], bow = sk.anim === "draw";                 // bow skills: the arrow leaves at full draw and flies to the target
  for (let i = 0; i < hits; i++) impacts.push([bow ? Math.min(0.95, 0.72 + 0.06 * i) : 0.3 + (0.6 * i) / Math.max(1, hits), () => {
    if (bow) { if (m.hp > 0) fx.projectile(handPos(), m, "arrow", 26, () => strike()); return; }
    strike();
    function strike() {
    if (m.hp <= 0) return;
    if (sk.banish && (m.def.spirit || m.def.race === "Undead") && !m.def.boss && !m.def.mini && Math.random() * 100 < fnv(sk.banish, lv)) {
      floatText(headPos(m), "Usir!", "crit"); fx.sparkles(m.obj, "#fff6a8", 24, 1); hurtMonster(m, m.hp, true); return;
    }
    const ok = playerHit(m, mult, { ...opts, stun: i === hits - 1 ? opts.stun : 0 });
    if (ok && i === 0) {
      if (sk.fx === "holy") fx.sparkles(m.obj, "#fff6a8", 14, 0.7);
      else if (sk.fx === "roots") fx.burst(m.obj.position.clone().setY(0.2), "#4a9a3a", 12, 2, 0.08, 0.3);
      else if (!bow) fx.slashArc(me, i % 2 ? -1 : 1, sk.color || "#ffffff");
    }
    if (ok && sk.weaken && i === 0) { m.weak = 20; floatText(headPos(m), "Lucuti!", "miss"); }
    if (ok && sk.steal === "zeny" && i === 0) mug(m, lv);
    }
  }]);
  const extra = {};
  if (sk.dash) {
    const from = me.position.clone(), dir = m.obj.position.clone().sub(from); dir.y = 0;
    extra.move = { from, to: from.clone().add(dir.clone().setLength(Math.max(0, dir.length() - 0.9))), height: 0, until: 0.3 };
  }
  startAction(sk.anim || "swing", bow ? Math.max(dur, 0.8) : dur, impacts, extra);
}
function mug(m, lv) {
  if (m.mugged) return floatText(headPos(m), "Kosong!", "miss");
  if (Math.random() * 100 > lv * 10) return floatText(headPos(m), "Gagal", "miss");
  m.mugged = true;
  const z = Math.round(lv * 10 * m.def.lv * rand(0.6, 1.2));
  P.zeny += z; floatText(headPos(m), "+" + fmt(z) + " r", "heal"); log(`Jambret Koin: +${fmt(z)} r!`, "loot"); updateHud();
}
// area skills: at the target, or around you
function genericArea(id, lv, m, free = false) {
  const sk = SKILLS[id];
  const me = player.obj;
  const center = () => (sk.at === "self" || !m ? me.position.clone() : m.obj.position.clone());
  const mult = fnv(sk.mult, lv), hits = fnv(sk.hits, lv) || 1, opts = skillOpts(sk, lv, m);
  const tick = sk.tick || (sk.fx === "meteor" || sk.fx === "falcon" ? 0.3 : 0.25);
  const blast = (c, i) => {
    const near = entities.filter(e => e.type === "monster" && e.hp > 0 && Math.hypot(e.obj.position.x - c.x, e.obj.position.z - c.z) < sk.radius);
    near.forEach(e => playerHit(e, mult, { ...opts, noCrit: true, stun: i === hits - 1 ? opts.stun : 0, slow: i ? 0 : opts.slow }));
    if (near.length) shake(0.08);
  };
  const play = () => {
    const c0 = center();
    for (let i = 0; i < hits; i++) setTimeout(() => {
      const c = sk.at === "self" ? me.position.clone() : c0;
      const jit = hits > 1 && sk.fx !== "falcon" ? new THREE.Vector3(rand(-1, 1) * sk.radius * 0.4, 0, rand(-1, 1) * sk.radius * 0.4) : new THREE.Vector3();
      const p = c.clone().add(jit);
      sfx(sk.fx === "meteor" || sk.fx === "fireburst" ? "fire" : sk.fx === "ice" || sk.fx === "blizzard" ? "ice" : sk.fx === "holy" ? "heal" : sk.fx === "notes" ? "note" : "boom", { gap: 0.12 });
      if (sk.fx === "meteor") fx.fall(p, sk.color, 0.45, 0, () => blast(c, i), "meteor");
      else if (sk.fx === "falcon") fx.fall(p, "#8a5a2a", 0.25, 0, () => blast(c, i), "falcon");
      else if (sk.fx === "ice" || sk.fx === "blizzard") { fx.fall(p, "#bfefff", 0.3, 0, null, "ice"); fx.groundBlast(c, sk.radius, sk.color, 0.6); blast(c, i); }
      else if (sk.fx === "spikes") { fx.spikes(c, sk.radius, sk.color); blast(c, i); }
      else if (sk.fx === "arrows") { for (let k = 0; k < 6; k++) fx.fall(c.clone().add(new THREE.Vector3(rand(-1, 1) * sk.radius, 0, rand(-1, 1) * sk.radius)), "#c9a35a", 0.08, k * 0.04, null, "ice"); fx.groundBlast(c, sk.radius, sk.color, 0.4); blast(c, i); }
      else if (sk.fx === "holy") { fx.groundBlast(c, sk.radius, sk.color, 0.6); fx.sparkles({ position: c }, "#fff6a8", 20, 0.8); blast(c, i); }
      else if (sk.fx === "notes") { fx.groundBlast(c, sk.radius, sk.color, 0.5); fx.burst(c.clone().setY(1), sk.color, 10, 3, 0.07); blast(c, i); }
      else if (sk.fx === "whirl") { fx.whirl(me); fx.groundBlast(c, sk.radius, sk.color, 0.4); blast(c, i); }
      else if (sk.fx === "quake" || sk.fx === "mine") { fx.dust(c); fx.groundBlast(c, sk.radius, sk.color, 0.45); blast(c, i); }
      else { fx.groundBlast(c, sk.radius, sk.color || "#ff8a3d", 0.45); fx.burst(c.clone().setY(0.5), sk.color || "#ff8a3d", 14, 4, 0.09); blast(c, i); }
    }, ((sk.delay || 0) + i * tick) * 1000);
  };
  if (free) return play();
  if (sk.cast) { fx.runeCircle(me, sk.cast + 0.2, sk.color); startAction("cast", sk.cast, [], { after: play }); }
  else startAction(sk.anim || "swing", 0.6, [[0.5, play]], sk.at === "self" && sk.anim === "heavy" ? {} : {});
}
// skills without a target: buffs (self / party), area heals, area attacks around you
// Teleport: a random spot on this map (Lv 2: or your save point)
function castTeleport(id, lv) {
  const sk = SKILLS[id], m = MAPS[mapId];
  const random = () => {
    if (MAPS[mapId].town) return log("Tidak bisa di kota. (Not in town.)", "sys");
    if (!spendSp(sk, lv)) return;
    startAction("pray", 0.5, [[0.3, () => {
      const [x, z] = freeSpot({ x: bounds.x - 2, z: bounds.z - 2 }, () => true, 1);
      fx.sparkles(player.obj, sk.color, 20, 1.2);
      player.dest = null; player.target = null; player.obj.position.set(x, 0, z);
      fx.sparkles(player.obj, sk.color, 20, 1.2);
    }]]);
  };
  if (lv < 2) return random();
  dialog(sk.name, "Ke mana? (Where to?)", [
    ...(m.town ? [] : [["Tempat acak di peta ini (Random spot on this map)", random]]),
    ["Kembali ke titik simpan (Back to your save point)", () => {
      if (!spendSp(sk, lv)) return;
      startAction("pray", 0.5, [[0.3, () => { fx.sparkles(player.obj, sk.color, 20, 1.2); if (P.run) { P.run = null; renderRunHud(); } goHome(); }]]);
    }], ["Batal (Cancel)", null]]);
}
// Warp Portal: a portal for 20s to the save point or a remembered place (/memo); party members nearby are told and can step in
function castWarp(id, lv) {
  const sk = SKILLS[id];
  if (P.run || MAPS[mapId].dungeon) return log("Tidak bisa membuka pintu di dalam dungeon. (No portals inside a dungeon run.)", "sys");
  const dests = [];
  if (P.savePoint && MAPS[P.savePoint.map]) dests.push(P.savePoint); else dests.push({ map: "kota", pos: [0, 6] });
  (P.memo || []).slice(0, lv - 1).forEach(d => MAPS[d.map] && dests.push(d));
  const open = d => {
    if (!spendSp(sk, lv)) return;
    const f = player.obj.rotation.y, x = player.obj.position.x + Math.sin(f) * 1.8, z = player.obj.position.z + Math.cos(f) * 1.8;
    startAction("pray", 0.8, [[0.45, () => openWarp(x, z, d.map, d.pos, P.name)]]);
    if (NET.on) partyNear(12).forEach(pc => NET.send({ t: "aid", to: pc.netId, kind: "warp", map: mapId, x: +x.toFixed(2), z: +z.toFixed(2), to: d.map, pos: d.pos }));
  };
  dialog(sk.name, `Buka pintu ke mana? (Open a portal to where?)${lv > 1 && !(P.memo || []).length ? "\nKetik /memo di suatu tempat untuk mengingatnya. (Type /memo somewhere to remember it.)" : ""}`,
    [...dests.map((d, i) => [`${i ? "" : "Titik simpan: "}${MAPS[d.map].name} (${i ? "" : "Save point: "}${MAPS[d.map].en})`, () => open(d)]), ["Batal (Cancel)", null]]);
}
function openWarp(x, z, to, pos, who) {
  const before = entities.length;
  addPortal(x, z, to, pos, `Pintu Gaib → ${MAPS[to].name}`, `Warp Portal → ${MAPS[to].en}`, "#7ad0ff");
  const e = entities[before], map = mapId;
  if (!e) return;
  e.waitLeave = false;
  fx.groundBlast(e.obj.position, 1.6, "#7ad0ff", 0.8);
  if (who && who !== P.name) log(`${who} membuka Pintu Gaib ke ${MAPS[to].name}. (${who} opened a Warp Portal to ${MAPS[to].en}.)`, "sys");
  setTimeout(() => { if (mapId === map && entities.includes(e)) removeEntity(e); }, 20000);
}
function genericSelf(id, lv) {
  const sk = SKILLS[id];
  if (player.action) return;
  if (sk.kind === "area") { if (!spendSp(sk, lv)) return; return genericArea(id, lv, null); }
  if (sk.kind === "mount") return toggleMount(sk.mount);
  if (sk.kind === "teleport") return castTeleport(id, lv);
  if (sk.kind === "warp") return castWarp(id, lv);
  if (!spendSp(sk, lv)) return;
  if (sk.kind === "buff") {
    startAction(sk.anim || "pray", 0.8, [[0.45, () => {
      applyBuff(id, lv, true);
      if (sk.party && NET.on) partyNear().forEach(pc => NET.send({ t: "aid", to: pc.netId, kind: "buff", skill: id, lv }));
    }]]);
  } else if (sk.kind === "heal") {
    const amt = Math.round(fnv(sk.amount, lv) * (1 + derived().matk / 400));
    startAction(sk.anim || "pray", 0.8, [[0.45, () => {
      fx.groundBlast(player.obj.position, sk.radius || 4, sk.color || "#6dff8a", 0.8);
      healSelf(amt);
      if (NET.on) partyNear(sk.radius || 5).forEach(pc => { NET.send({ t: "aid", to: pc.netId, kind: "heal", amt }); fx.sparkles(pc.obj, "#6dff8a"); });
      entities.filter(e => e.type === "monster" && e.hp > 0 && e.def.spirit && distTo(e.obj, player.obj) < (sk.radius || 5)).forEach(e => spiritDamage(e, Math.floor(amt / 2)));
    }]]);
  }
}
// skills aimed at an ally (you, a player, an NPC)
function genericAlly(id, lv, t) {
  const sk = SKILLS[id];
  if (!spendSp(sk, lv)) return;
  startAction(sk.anim || "bless", 0.8, [[0.45, () => {
    if (sk.kind === "heal") {
      const amt = Math.round(fnv(sk.amount, lv) * (1 + derived().matk / 400));
      if (sk.anim === "throw" && t.type !== "self") fx.projectile(handPos(), t, "potion", 18, () => {}, sk.color);
      if (t.type === "self") healSelf(amt);
      else if (t.type === "pc") { NET.send({ t: "aid", to: t.netId, kind: "heal", amt }); floatText(headPos(t), "+" + amt, "heal"); fx.sparkles(t.obj, "#6dff8a"); }
      else if (t.type === "npc") { floatText(headPos(t), "+" + amt, "heal"); fx.sparkles(t.obj, "#6dff8a"); if (t.sick) trialHealNpc(t); }
      else if (t.type === "monster") floatText(headPos(t), "Tidak berpengaruh", "miss");
    } else if (sk.kind === "buff") {
      if (t.type === "self") applyBuff(id, lv, true);
      else if (t.type === "pc") { NET.send({ t: "aid", to: t.netId, kind: "buff", skill: id, lv }); fx.sparkles(t.obj, sk.color || "#ffd86b", 22, 1.2); }
      else { fx.sparkles(t.obj, sk.color || "#ffd86b", 22, 1.2); if (t.type === "npc") log(`${t.name}: Wah, terima kasih! (Thanks!)`, "npc"); }
    }
  }]]);
}
// Ksatria rides Kuda Sembrani, Jawara rides Macan Siliwangi
function toggleMount(kind) {
  if (player.dead) return;
  standUp();
  P.riding = P.riding ? null : kind;
  log(P.riding ? "Tunggang Arwah: kamu melayang di udara. (Spirit Ride: you float in the air, moving faster.)" : "Kamu turun ke tanah. (You land.)", "sys");
  fx.sparkles(player.obj, "#9fe8ff", 22, 1.3); sfx("buff");
  rebuildPlayerKeepPos(); updateHud(); renderOpenWindows(); save();
}
function healSelf(amt) {
  const D = derived();
  P.hp = Math.min(D.maxHp, P.hp + amt); floatText(headPos(player), "+" + amt, "heal"); fx.sparkles(player.obj, "#6dff8a"); updateHud();
}
const partyNear = (r = 14) => entities.filter(e => e.type === "pc" && e.party && distTo(e.obj, player.obj) < r);
function applyBuff(id, lv, announce, dur, bonus) {
  const sk = SKILLS[id] || {};
  endBuff(id, true);
  const b = { lv, t: dur || fnv(sk.dur, lv) || 60, bonus: bonus || (sk.buff ? sk.buff(lv) : {}), name: sk.name || id };
  if (sk.hide) {                                   // Sembunyi / Selubung Gelap: monsters lose track of you
    player.safeT = Math.max(player.safeT || 0, b.t); b.hide = true;
    entities.forEach(e => { if (e.type === "monster" && e.target === "player") { e.target = null; e.state = "idle"; e.provoked = 0; } });
  }
  b.fx = glowFor(id) ? fx.aura(() => player.obj, sk.color || "#ffd86b") : null; sfx("buff");
  player.buffs[id] = b;
  fx.sparkles(player.obj, sk.color || "#ffd86b", 18, 1.1);
  if (announce) log(`${b.name} aktif (${Math.round(b.t)}s).`, "sys");
  P.hp = Math.min(P.hp, derived().maxHp);
  updateHud(); renderOpenWindows();
}
// which buffs make the body glow: on a Hero only Two-Hand Quicken (red); other jobs keep their buffs' glows
const glowFor = id => P?.job !== "hero" || id === "amukan_golok";
function breakHide() { for (const [id, b] of Object.entries(player.buffs || {})) if (b.hide) { endBuff(id); player.safeT = 0; } }
function endBuff(id, quiet) {
  const b = player.buffs[id];
  if (!b) return;
  b.fx?.stop?.();
  delete player.buffs[id];
  if (!quiet) { log(`${b.name || id} habis. (Ended.)`, "sys"); P.hp = Math.min(P.hp, derived().maxHp); updateHud(); renderOpenWindows(); }
}
let regenT = 0;
function tickBuffs(dt) {
  if (player.safeT > 0) player.safeT -= dt;
  for (const [id, b] of Object.entries(player.buffs)) {
    if (id === "berkah") continue;
    b.t -= dt;
    if (b.t <= 0) endBuff(id);
  }
  regenT += dt;
  if (regenT >= 10) { regenT = 0; const D = derived(); if (D.regenPct && P.hp > 0 && !player.dead) { P.hp = Math.min(D.maxHp, P.hp + Math.round(D.maxHp * D.regenPct / 100)); updateHud(); } }
}

// =====================================================================
// job changes and trials
// =====================================================================
const jobName = j => `${JOBS[j].name} (${JOBS[j].en})`;
const itemList = list => list.map(([id, n]) => `${n} ${ITEMS[id]?.name || id}`).join(", ");
const hasItems = list => list.every(([id, n]) => (P.inv[id] || 0) >= n);
function taskText(T) {
  switch (T.kind) {
    case "kill": return `Kalahkan ${T.n} ${MONSTERS[T.mon].name}${T.min ? ` dalam ${T.min} menit` : ""} (Defeat ${T.n} ${MONSTERS[T.mon].en}${T.min ? ` within ${T.min} min` : ""})`;
    case "steal": return `Rampas ${T.n} barang dari monster Kota & Pasar (Steal ${T.n} items from City Market monsters)`;
    case "sneak": return "Lewati gang yang dijaga tanpa ketahuan (Cross the guarded alley unseen)";
    case "spots": return `Berdiri di ${T.n} tanda bercahaya di Kota Nusa, ${T.sec} detik masing-masing (Stand on ${T.n} glowing marks in town, ${T.sec}s each)`;
    case "quiz": return `Jawab ${T.n} pertanyaan (Answer ${T.n} questions)`;
    case "dummies": return `Pukul boneka latihan dengan api, es dan petir, ${T.n} kali masing-masing (Hit the dummies with fire, ice and lightning, ${T.n} each)`;
    case "heal": return `Sembuhkan ${T.n} warga sakit di Kota Nusa (Heal ${T.n} sick villagers in town)`;
    case "spar": return "Menangkan tanding 1 lawan 1 dengan Pak Harimau (Win a sparring match against Pak Harimau)";
    case "sell": return `Jual barang senilai ${fmt(T.value)} r ke toko (Sell ${fmt(T.value)} r of items to shops)`;
  }
  return "";
}
const taskGoal = T => (T.kind === "kill" || T.kind === "steal" || T.kind === "heal" ? T.n : T.kind === "spots" ? T.n : T.kind === "sell" ? T.value : T.kind === "dummies" ? T.n * 3 : 1);
function trialDef() { const t = P.trial; return t && (t.tier === 1 ? TRIALS1[t.job] : TRIALS2[t.job]); }
function trialTasksDone() { const D = trialDef(); return D && D.tasks.every((T, i) => (P.trial.prog[i] || 0) >= taskGoal(T)); }
function trialStatus() {
  const D = trialDef(); if (!D) return "";
  return D.tasks.map((T, i) => `· ${taskText(T)}: ${Math.min(taskGoal(T), Math.floor(P.trial.prog[i] || 0))}/${taskGoal(T)}`).join("\n") +
         (D.bring.length ? `\n· Bawa (Bring): ${itemList(D.bring)}${hasItems(D.bring) ? " ✓" : ""}` : "");
}
function startTrial(job, tier) {
  P.trial = { job, tier, prog: [], t0: Date.now() };
  log(`Ujian ${JOBS[job].name} dimulai! (Job trial started.) Lihat jendela Quest (Q).`, "sys");
  if (trialDef().tasks.some(T => T.kind === "heal")) spawnSickVillagers();
  renderOpenWindows(); save();
}
// progress hooks called from the rest of the game
function trialProgress(kind, arg, amt = 1) {
  const D = trialDef(); if (!D) return;
  D.tasks.forEach((T, i) => {
    if (T.kind !== kind) return;
    if (kind === "kill" && T.mon !== arg) return;
    if (kind === "steal" && mapId !== T.map) return;
    const before = P.trial.prog[i] || 0;
    if (before >= taskGoal(T)) return;
    if (kind === "kill" && T.min) {
      if (!P.trial.timer) P.trial.timer = Date.now();
      if (Date.now() - P.trial.timer > T.min * 60000) { P.trial.timer = Date.now(); P.trial.prog[i] = 0; log(`Waktu habis! Ulangi dari awal. (Time's up, starting over.)`, "sys"); }
    }
    P.trial.prog[i] = (P.trial.prog[i] || 0) + amt;
    const now = Math.min(taskGoal(T), Math.floor(P.trial.prog[i]));
    if (Math.floor(before) !== now) log(`Ujian ${JOBS[P.trial.job].name}: ${now}/${taskGoal(T)}`, "sys");
    if (now >= taskGoal(T)) log(`Tugas ujian selesai! (Trial task done.) ${trialTasksDone() ? "Kembali ke gurumu. (Go back to your master.)" : ""}`, "sys");
  });
  renderOpenWindows();
}
function trialDummyHit(elem, opts) {
  if (!opts.skill) return;
  const D = trialDef(); if (!D || !D.tasks.some(T => T.kind === "dummies")) return;
  const key = { Fire: "fire", Water: "ice", Wind: "bolt" }[elem]; if (!key) return;
  P.trial.dum = P.trial.dum || { fire: 0, ice: 0, bolt: 0 };
  const T = D.tasks.find(T => T.kind === "dummies");
  if (P.trial.dum[key] >= T.n) return;
  P.trial.dum[key]++;
  const i = D.tasks.indexOf(T);
  P.trial.prog[i] = P.trial.dum.fire + P.trial.dum.ice + P.trial.dum.bolt;
  log(`Boneka: api ${P.trial.dum.fire}/${T.n} · es ${P.trial.dum.ice}/${T.n} · petir ${P.trial.dum.bolt}/${T.n}`, "sys");
  if (P.trial.prog[i] >= T.n * 3) log("Tugas ujian selesai! Kembali ke Ki Geni. (Done! Go back to Ki Geni.)", "sys");
  renderOpenWindows();
}
function quiz(master, set, n, onPass) {
  let qs;
  if (set === "herb") qs = [...HERB_QUIZ].sort(() => Math.random() - 0.5).slice(0, n);
  else {
    const els = ["Fire", "Water", "Earth", "Wind", "Holy", "Dark", "Ghost", "Undead", "Poison"];
    const ID = { Fire: "Api", Water: "Air", Earth: "Tanah", Wind: "Angin", Holy: "Suci", Dark: "Gelap", Ghost: "Hantu", Undead: "Mayat Hidup", Poison: "Racun", Neutral: "Netral" };
    qs = [];
    while (qs.length < n) {
      const target = els[Math.floor(Math.random() * els.length)];
      const best = Object.keys(ELEMENTS).filter(a => ELEMENTS[a][target] >= 1.5);
      const weak = Object.keys(ELEMENTS).filter(a => ELEMENTS[a][target] <= 0.75);
      if (!best.length || weak.length < 2) continue;
      const right = best[Math.floor(Math.random() * best.length)];
      const opts = [right, ...weak.sort(() => Math.random() - 0.5).slice(0, 2)].sort(() => Math.random() - 0.5);
      qs.push([`Unsur apa yang paling kuat melawan monster ${ID[target]}?\n(Which element is strongest against a ${target} monster?)`, opts.map(o => `${ID[o] || o} (${o})`), opts.indexOf(right)]);
    }
  }
  let i = 0;
  const ask = () => {
    if (i >= qs.length) return onPass();
    const [q, opts, right] = qs[i];
    dialog(master, `Pertanyaan ${i + 1}/${qs.length}\n${q}`, opts.map((o, k) => [o, () => {
      if (k !== right) return dialog(master, "Salah! Belajar lagi, lalu coba lagi.\n(Wrong! Study and try again.)", [["Coba lagi (Retry)", () => quiz(master, set, n, onPass)], ["Nanti (Later)", null]]);
      i++; ask();
    }]));
  };
  ask();
}
// ---------- first jobs (Guru Silat) ----------
function talkGuru() {
  if (P.job !== "novice") {
    const nexts = Object.entries(JOBS).filter(([, J]) => J.from === P.job).map(([id]) => jobName(id)).join(" atau ");
    return dialog("Guru Silat", `${JOBS[P.job].name} ${P.name}! Terus berlatih.\n${JOBS[P.job].tier === 1 ? `Saat Job Lv 40, temui para guru di Balai Kota untuk menjadi ${nexts}.\n(At Job Lv 40, visit the masters in the Town Hall.)` : "Kamu sudah mencapai job kedua. (You reached your second job.)"}`);
  }
  if (P.trial?.tier === 1) {
    const D = TRIALS1[P.trial.job];
    if (trialTasksDone() && hasItems(D.bring)) {
      D.bring.forEach(([id, n]) => removeItem(id, n));
      const job = P.trial.job; P.trial = null;
      return dialog("Guru Silat", `Luar biasa! Kamu lulus ujian ${JOBS[job].name}.\n(Well done, you passed!)`, [[`Jadi ${JOBS[job].name}!`, () => changeJob(job)]]);
    }
    const D2 = TRIALS1[P.trial.job];
    const quizTask = D2.tasks.findIndex(T => T.kind === "quiz");
    const opts = [];
    if (quizTask >= 0 && (P.trial.prog[quizTask] || 0) < 1) opts.push(["Jawab pertanyaan (Take the quiz)", () => quiz("Guru Silat", D2.tasks[quizTask].set, D2.tasks[quizTask].n, () => { P.trial.prog[quizTask] = 1; say("Guru Silat", "Benar semua! (All correct!) Bicara lagi denganku."); renderOpenWindows(); })]);
    opts.push(["Ganti pilihan job (Choose another job)", () => { P.trial = null; talkGuru(); }], ["Tutup (Close)", null]);
    return dialog("Guru Silat", `Ujian ${jobName(P.trial.job)}:\n${D2.text}\n\n${trialStatus()}`, opts);
  }
  if (P.jobLv < JOB_MAX)
    return dialog("Guru Silat", `Seorang Pengangguran harus berlatih dulu.\nCapai Job Level ${JOB_MAX}, lalu kembali ke sini.\n(Reach Job Level ${JOB_MAX}, then come back.)`);
  dialog("Guru Silat", "Kamu sudah siap. Pilih jalanmu, lalu lulus ujiannya!\nYou are ready. Choose your path and pass its trial:",
    Object.entries(JOBS).filter(([, J]) => J.tier === 1).map(([id, J]) =>
      [`${J.name} (${J.en}) · ${J.desc}`, () => confirmJob(id)]).concat([["Nanti dulu (Later)", null]]));
}
function confirmJob(id) {
  const J = JOBS[id], T = TRIALS1[id];
  dialog("Guru Silat", `${J.name} (${J.en})\n${J.desc}\n\nUjian (Trial): ${T.text}`, [
    ["Terima ujian (Accept the trial)", () => startTrial(id, 1)], ["Pilih lagi (Back)", talkGuru]]);
}
// ---------- second jobs (masters in the Balai Kota) ----------
function talkMaster(job) {
  const J = JOBS[job], T = TRIALS2[job], m = T.master;
  if (P.job === job) return say(m, `${J.name} ${P.name}! Banggakan gurumu.\n(Make your master proud.)`);
  if (P.job !== J.from) return say(m, `Aku guru ${J.name} (${J.en}). Aku hanya melatih ${JOBS[J.from].name}.\n(I only train ${JOBS[J.from].en}s.)\n\n${J.desc}`);
  if (P.trial?.tier === 2 && P.trial.job !== job) return say(m, `Kamu sedang ujian ${JOBS[P.trial.job].name}. Selesaikan dulu, atau batalkan di gurumu itu.\n(Finish or cancel your other trial first.)`);
  if (P.jobLv < 40) return say(m, `${J.name}: ${J.desc}\nKembali saat Job Lv 40. (Come back at Job Lv 40.)\nKamu masih Job Lv ${P.jobLv}.`);
  if (P.trial?.job !== job) {
    return dialog(m, `Mau menjadi ${jobName(job)}?\n${J.desc}\n\nBawa (Bring): ${T.bring.length ? itemList(T.bring) : "-"}\nTugas (Task):\n${T.tasks.map(t => "· " + taskText(t)).join("\n")}\nHadiah (Reward): ${itemList(T.reward)}`,
      [["Terima ujian (Accept)", () => startTrial(job, 2)], ["Nanti (Later)", null]]);
  }
  if (trialTasksDone()) {
    if (!hasItems(T.bring)) return say(m, `Tugasmu selesai! Sekarang bawa: ${itemList(T.bring)}.\n(Task done! Now bring the items.)`);
    return dialog(m, `Kamu lulus! Siap menjadi ${jobName(job)}?\nSisa skill point dibawa. Job Lv mulai dari 1.\n(You passed! Leftover skill points carry over.)`, [
      [`Ya, jadi ${J.name}!`, () => { T.bring.forEach(([id, n]) => removeItem(id, n)); T.reward.forEach(([id, n]) => addItem(id, n)); P.trial = null; changeJob(job); }],
      ["Nanti (Later)", null]]);
  }
  const opts = [];
  T.tasks.forEach((t, i) => {
    if ((P.trial.prog[i] || 0) >= taskGoal(t)) return;
    if (t.kind === "quiz") opts.push(["Jawab pertanyaan (Take the quiz)", () => quiz(m, t.set, t.n, () => { P.trial.prog[i] = 1; say(m, "Benar semua! (All correct!)"); renderOpenWindows(); })]);
    if (t.kind === "spar") opts.push(["Mulai tanding (Start the match)", () => startSpar(i)]);
    if (t.kind === "sneak") opts.push(["Masuk gang (Enter the alley)", () => loadMap("gang", [0, 26])]);
  });
  opts.push(["Batalkan ujian (Cancel trial)", () => { P.trial = null; say(m, "Baiklah. Kapan-kapan coba lagi. (Come back anytime.)"); renderOpenWindows(); }], ["Tutup (Close)", null]);
  dialog(m, `Ujian ${jobName(job)}:\n${trialStatus()}`, opts);
}
function changeJob(id) {
  const J = JOBS[id];
  const second = J.tier === 2;
  if (second) P.job1 = P.job;
  else if (P.job !== "novice") P.job1 = null;
  P.job = id;
  P.jobLv = 1; P.jexp = 0;
  if (!second) {
    if (J.weapon) { addItem(J.weapon); P.equip.weapon = J.weapon; }
  } else if (J.weapon && ITEMS[J.weapon]) {
    addItem(J.weapon);
    const cur = P.equip.weapon && ITEMS[P.equip.weapon];
    if (!cur || (cur.jobs && !cur.jobs.includes(id))) P.equip.weapon = J.weapon;
  }
  // gear the new job cannot use comes off
  for (const [k] of EQUIP_SLOTS) { const it = P.equip[k] && ITEMS[P.equip[k]]; if (it?.jobs && !it.jobs.includes(id)) P.equip[k] = null; }
  if (second) {
    if (!P.skills[J.skill]) P.skills[J.skill] = 1;
  } else P.skills[J.skill] = 1;                       // first job skill comes free
  const pos = player.obj.position.clone(), rot = player.obj.rotation.y;
  buildPlayerModel();
  player.obj.position.copy(pos); player.obj.rotation.y = rot;
  const D = derived(); P.hp = D.maxHp; P.sp = D.maxSp;
  fx.sparkles(player.obj, "#ffd86b", 30, 1.6);
  floatText(headPos(player), J.name.toUpperCase() + "!", "lvl");
  if (!P.hotbar.some(s => s && s.id === J.skill)) {
    const i = P.hotbar.findIndex(s => !s); if (i >= 0) P.hotbar[i] = { t: "skill", id: J.skill };
  }
  log(`Selamat! Kamu sekarang ${J.name} (${J.en}). Skill baru: ${SKILLS[J.skill].name}.`, "sys");
  updateHud(); renderHotbar(); renderOpenWindows(); save();
}
// trial helpers in town: glowing spots, sick villagers
const TRIAL_SPOTS = [[18, 1.6], [-18, -1.6], [1.6, -18]];
let spotEnts = [], spotT = 0;
function trialTownSetup() {
  spotEnts = [];
  const D = trialDef(); if (!D || mapId !== "kota") return;
  const sp = D.tasks.findIndex(T => T.kind === "spots");
  if (sp >= 0 && (P.trial.prog[sp] || 0) < D.tasks[sp].n) {
    TRIAL_SPOTS.forEach(([x, z], k) => {
      if ((P.trial.spots || []).includes(k)) return;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.3, 32), new THREE.MeshBasicMaterial({ color: "#ffd86b", transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.08, z); ring.userData.noFlash = true; world.add(ring);
      spotEnts.push({ k, x, z, ring, t: 0 });
    });
  }
  if (D.tasks.some(T => T.kind === "heal")) spawnSickVillagers();
}
function spawnSickVillagers() {
  if (mapId !== "kota") return;
  const D = trialDef(), i = D.tasks.findIndex(T => T.kind === "heal");
  const left = D.tasks[i].n - (P.trial.prog[i] || 0);
  for (let k = 0; k < left; k++) {
    const [x, z] = freeSpot({ x: 32, z: 32 }, (x, z) => Math.hypot(x, z) > 6, 1.2);
    const e = addNPC("sick" + k, "Warga Sakit", "Sick Villager", x, z, { shirt: "#c9b892", pants: "#6a5a4a", skin: "#c9a07a", look: { gender: k % 2 ? "f" : "m", hair: k % 9, hairColor: 5, face: 5 } },
      () => say("Warga Sakit", "Aduh... badanku lemas... Tolong sembuhkan aku dengan Penyembuhan.\n(I feel weak... please heal me with Heal.)"), rand(0, 6));
    e.sick = true; e.obj.rotation.x = -1.25; e.obj.position.y = 0.25;
  }
}
function trialHealNpc(t) {
  t.sick = false; t.obj.rotation.x = 0; t.obj.position.y = 0;
  log(`${t.name}: Terima kasih! Aku sudah sehat. (Thank you!)`, "npc");
  trialProgress("heal");
  setTimeout(() => removeEntity(t), 2500);
}
function trialsTick(dt) {
  if (!spotEnts.length) return;
  const D = trialDef(); if (!D) { spotEnts.forEach(s => world.remove(s.ring)); spotEnts = []; return; }
  const T = D.tasks.find(T => T.kind === "spots"), i = D.tasks.indexOf(T);
  for (const s of [...spotEnts]) {
    s.ring.rotation.z += dt;
    const on = Math.hypot(player.obj.position.x - s.x, player.obj.position.z - s.z) < 1.4 && !player.dead;
    s.t = on ? s.t + dt : 0;
    s.ring.material.color.set(on ? "#7dff7a" : "#ffd86b");
    if (on && Math.floor(s.t) !== Math.floor(s.t - dt)) floatText(headPos(player), `${Math.floor(s.t)}/${T.sec}`, "lvl");
    if (s.t >= T.sec) {
      world.remove(s.ring); spotEnts.splice(spotEnts.indexOf(s), 1);
      (P.trial.spots ||= []).push(s.k);
      fx.sparkles(player.obj, "#ffd86b", 24, 1.2);
      trialProgress("spots");
    }
  }
}
// Pesilat sparring: beat Pak Harimau without fainting
function startSpar(i) {
  if (mapId !== "balai") return say("Pak Harimau", "Kita tanding di Balai Kota. (We spar in the Town Hall.)");
  if (entities.some(e => e.type === "monster" && e.def.sparring)) return;
  const m = spawnMonster("pak_harimau_tanding", null, null, { x: 0, z: -6 });
  m.target = "player"; m.state = "chase"; m.sparIdx = i;
  P.hp = derived().maxHp; updateHud();
  log("Tanding dimulai! Jangan sampai pingsan. (Fight! Don't faint.)", "sys");
}
function sparLost(m) {
  P.hp = 1; updateHud();
  removeEntity(m);
  dialog("Pak Harimau", "Hahaha! Kamu masih harus banyak belajar. Istirahat, lalu coba lagi.\n(You still have much to learn. Rest and try again.)");
}
function sparWon(m) {
  const D = trialDef(); if (!D) return;
  const i = D.tasks.findIndex(T => T.kind === "spar");
  if (i >= 0) { P.trial.prog[i] = 1; renderOpenWindows(); }
  dialog("Pak Harimau", "Hebat! Jurusmu sudah matang. Bicara lagi denganku.\n(Great! Your style has matured. Talk to me again.)");
}
// Penyamun alley: guards patrol, their lanterns light a circle. Reach the end without being seen.
let guards = [];
function gangSetup() {
  guards = [];
  if (mapId !== "gang") return;
  const paths = [[[-5, 18], [5, 18]], [[5, 8], [-5, 8]], [[-5, -2], [5, -2]], [[0, -10], [0, -16]], [[5, -22], [-5, -22]]];
  paths.forEach((pts, k) => {
    const e = addNPC("guard" + k, "Penjaga Gang", "Alley Guard", pts[0][0], pts[0][1],
      { shirt: "#2a3a5a", pants: "#1d1d1d", skin: "#a8724a", hat: "bandana", hatColor: "#1d1d1d", look: { gender: "m", hair: 0, hairColor: 5, face: 1 } },
      () => say("Penjaga Gang", "Mau ke mana kamu?! (Where do you think you're going?!)"), 0, 1);
    e.wander = null;
    obstacles.pop();
    const ring = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0.28 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.userData.noFlash = true; world.add(ring);
    guards.push({ e, pts, i: 1, ring, speed: 2.2 + k * 0.35 });
  });
}
function gangTick(dt) {
  if (mapId !== "gang" || !guards.length) return;
  const me = player.obj.position;
  for (const g of guards) {
    const o = g.e.obj, [tx, tz] = g.pts[g.i];
    const dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz);
    if (d < 0.2) g.i = (g.i + 1) % g.pts.length;
    else { o.position.x += dx / d * g.speed * dt; o.position.z += dz / d * g.speed * dt; o.rotation.y = Math.atan2(dx, dz); }
    animateRig(o, dt, { moving: true, speed: 0.8 });
    g.ring.position.x = o.position.x; g.ring.position.z = o.position.z;
    if (Math.hypot(me.x - o.position.x, me.z - o.position.z) < 3.2 && !player.dead) {
      log("Ketahuan! Kembali ke awal. (Spotted! Back to the start.)", "dmg");
      floatText(headPos(g.e), "Hei!", "crit");
      player.dest = null; player.target = null; me.set(0, 0, 26);
    }
  }
  if (me.z < -28) {
    const D = trialDef(), i = D ? D.tasks.findIndex(T => T.kind === "sneak") : -1;
    if (i >= 0 && !(P.trial.prog[i] >= 1)) { P.trial.prog[i] = 1; log("Berhasil lewat tanpa ketahuan! (You made it unseen!)", "sys"); renderOpenWindows(); }
    loadMap("balai", [0, 8]);
  }
}

// =====================================================================
// blacksmith: refining and smelting (Refining sheet), Jimat cards
// =====================================================================
const RATE = { 1: [1, 1, 1, 1, 1, 1, 1, 0.6, 0.4, 0.2], 2: [1, 1, 1, 1, 1, 1, 0.6, 0.4, 0.2, 0.2], 3: [1, 1, 1, 1, 1, 0.6, 0.5, 0.2, 0.2, 0.2],
               4: [1, 1, 1, 1, 0.6, 0.4, 0.4, 0.2, 0.2, 0.1], armor: [1, 1, 1, 1, 0.6, 0.4, 0.4, 0.2, 0.2, 0.1] };
const FEE = { 1: 50, 2: 200, 3: 5000, 4: 20000, armor: 2000 };
const MAT = { 1: "batu_asah_kecil", 2: "batu_asah_besar", 3: "besi_pamor", 4: "besi_pamor", armor: "lempeng_baja" };
const REFINABLE = ["weapon", "armor", "shield", "garment", "shoes", "head"];
function refineInfo(key) {
  const it = ITEMS[key], { r } = parseKey(key);
  const cls = it.type === "weapon" ? it.wlv || 1 : "armor";
  const juragan = P.job === "blacksmith";
  const rate = Math.min(1, (RATE[cls][r] ?? 0) + (juragan ? (P.skills.penguasaan_palu || 0) / 100 : 0));
  return { cls, r, rate, fee: juragan ? 0 : FEE[cls], mat: MAT[cls], safe: (RATE[cls][r] ?? 0) >= 1 };
}
function talkRefiner(name) {
  dialog(name, "Mau diperkuat? Bawa bahan dan sedikit uang. Senjata dan baju dijual di toko sebelah.\nWant your gear refined? Bring the material and a fee. Weapons and clothes are sold in the shop next door.\n\nBatu Asah Kecil: senjata Lv 1 · Batu Asah Besar: Lv 2 · Besi Pamor: Lv 3-4 · Lempeng Baja: semua pelindung.\n(Small Whetstone: Weapon Lv 1 · Large Whetstone: Lv 2 · Pamor Steel: Lv 3-4 · Steel Plate: all armor.)", [
    ["Perkuat barang (Refine)", () => openSmithy("refine", name)],
    ["Lebur bijih (Smelt ore)", () => smeltMenu(name)],
    ["Beli bahan tempa (Buy refine materials)", () => openShop("smith")], ["Tutup (Close)", null]]);
}
function talkWeaponSeller() { dialog("Bang Ucok", "Senjata untuk semua job, dari pisau dapur sampai tombak!\nWeapons for every job.\nMau diperkuat? Ke Pak Pandai Besi di alun-alun.", [["Beli / Jual (Buy / Sell)", () => openShop("senjata")], ["Tutup (Close)", null]]); }
function talkClothSeller() { dialog("Kak Lilis", "Baju ringan, zirah berat, jubah, tameng, selendang dan sepatu.\nLight and heavy armor, robes, shields, garments and shoes.", [["Beli / Jual (Buy / Sell)", () => openShop("baju")], ["Tutup (Close)", null]]); }
function smeltMenu(name) {
  const opts = [];
  if ((P.inv.bijih_besi || 0) >= 5) opts.push(["5 Bijih Besi → 1 Lempeng Baja (500 r)", () => smelt("bijih_besi", "lempeng_baja", 500, name)]);
  if ((P.inv.bijih_pamor || 0) >= 5) opts.push(["5 Bijih Pamor → 1 Besi Pamor (2,000 r)", () => smelt("bijih_pamor", "besi_pamor", 2000, name)]);
  if (!opts.length) return say(name, "Bawa 5 Bijih Besi atau 5 Bijih Pamor dulu.\n(Bring 5 Iron Ore or 5 Pamor Ore.)\nBijih Pamor jatuh di Gunung & Kawah dan dungeon.");
  dialog(name, "Mau melebur apa? (Smelt what?)", opts.concat([["Tutup (Close)", null]]));
}
function smelt(ore, out, fee, name) {
  const cost = P.job === "blacksmith" ? 0 : fee;
  if (P.zeny < cost) return say(name, "Uangnya kurang. (Not enough money.)");
  P.zeny -= cost; removeItem(ore, 5); addItem(out);
  log(`Melebur: +1 ${ITEMS[out].name}.`, "loot"); updateHud(); renderOpenWindows(); smeltMenu(name);
}
let smithyMode = "refine", smithyName = "";
function openSmithy(mode, name) { smithyMode = mode; smithyName = name; openWin("smithWin"); }
function renderSmithy() {
  const w = $("smithWin");
  let html = `<button class="x" data-close>✕</button>`;
  if (smithyMode === "refine") {
    w.dataset.title = `Tempa (Refine) · ${smithyName}`;
    const keys = Object.keys(P.inv).filter(k => REFINABLE.includes(ITEMS[k]?.type));
    html += keys.length ? keys.map(k => {
      const it = ITEMS[k], R = refineInfo(k), worn = Object.values(P.equip).includes(k);
      const can = R.r < 10 && (P.inv[R.mat] || 0) > 0 && P.zeny >= R.fee;
      return `<div class="list-row"><span class="ic">${icI(k)}</span><span class="nm">${it.name}${worn ? " (E)" : ""}<small>` +
        (R.r >= 10 ? "Sudah +10 (max)" : `+${R.r + 1}: ${Math.round(R.rate * 100)}% · ${ITEMS[R.mat].name} (${P.inv[R.mat] || 0}) · ${fmt(R.fee)} r${R.safe ? " · aman (safe)" : " · BISA HANCUR (may break)"}`) +
        `</small></span><button data-ref="${k}" ${can ? "" : "disabled"}>Tempa</button></div>`;
    }).join("") : `<p class="muted">Tidak ada senjata atau pelindung. (No gear to refine.)</p>`;
  } else {
    const card = smithyMode.slice(5);
    const C = ITEMS[card];
    w.dataset.title = `Pasang ${C.name}`;
    const keys = Object.keys(P.inv).filter(k => {
      const it = ITEMS[k]; if (!it) return false;
      const slot = { head: ["head", "mid", "low"] }[C.cslot] || [C.cslot];
      return slot.includes(it.type) && (it.slots || 0) > parseKey(k).cards.length;
    });
    html += `<p class="muted">${C.desc}</p>` + (keys.length ? keys.map(k => `<div class="list-row"><span class="ic">${icI(k)}</span><span class="nm">${ITEMS[k].name}<small>Slot: ${parseKey(k).cards.length}/${ITEMS[k].slots}</small></span><button data-card="${k}">Pasang</button></div>`).join("")
      : `<p class="muted">Tidak ada barang dengan slot kosong untuk jimat ini. (No item with a free slot.)</p>`);
  }
  w.innerHTML = html;
  w.querySelectorAll("[data-ref]").forEach(b => b.onclick = () => tryRefine(b.dataset.ref));
  w.querySelectorAll("[data-card]").forEach(b => b.onclick = () => insertCard(smithyMode.slice(5), b.dataset.card));
  bindClose(w);
}
function swapKey(oldKey, newKey) {
  removeItem(oldKey, 1); if (newKey) addItem(newKey, 1);
  for (const [k] of EQUIP_SLOTS) if (P.equip[k] === oldKey && !P.inv[oldKey]) { P.equip[k] = newKey || null; }
  P.hotbar.forEach((s, i) => { if (s?.id === oldKey && !P.inv[oldKey]) P.hotbar[i] = newKey ? { t: "item", id: newKey } : null; });
}
function tryRefine(key) {
  const R = refineInfo(key), it = ITEMS[key];
  const go = () => {
    if ((P.inv[R.mat] || 0) < 1 || P.zeny < R.fee) return;
    removeItem(R.mat, 1); P.zeny -= R.fee;
    const { id, r, cards } = parseKey(key);
    if (Math.random() < R.rate) {
      const nk = makeKey(id, r + 1, cards);
      swapKey(key, nk);
      log(`Tempa berhasil! ${ITEMS[nk].name}`, "loot"); sfx("success"); fx.sparkles(player.obj, "#ffd86b", 26, 1.2); floatText(headPos(player), "BERHASIL!", "lvl");
    } else {
      swapKey(key, null);
      log(`Tempa gagal... ${it.name} hancur. (The item broke.)`, "dmg"); sfx("break"); floatText(headPos(player), "HANCUR...", "taken"); shake(0.2);
    }
    rebuildPlayerKeepPos(); updateHud(); renderOpenWindows(); renderHotbar(); renderSmithy(); save();
  };
  if (R.safe) return go();
  dialog(smithyName, `Hati-hati! Peluang ${Math.round(R.rate * 100)}%. Kalau gagal, ${it.name} HANCUR bersama jimatnya.\n(Careful! ${Math.round(R.rate * 100)}% chance. On failure the item and its cards are destroyed.)`,
    [["Tetap tempa (Refine anyway)", go], ["Batal (Cancel)", null]]);
}
function insertCard(card, key) {
  const { id, r, cards } = parseKey(key);
  if (!P.inv[card]) return;
  dialog("Jimat", `Pasang ${ITEMS[card].name} ke ${ITEMS[key].name}? Jimat tidak bisa dilepas lagi.\n(Insert the card? It can't be removed.)`, [
    ["Pasang (Insert)", () => {
      removeItem(card, 1);
      const nk = makeKey(id, r, [...cards, card]);
      swapKey(key, nk);
      log(`${ITEMS[card].name} terpasang di ${ITEMS[nk].name}.`, "loot"); fx.sparkles(player.obj, "#e8c25a", 20, 1);
      rebuildPlayerKeepPos(); closeWin("smithWin"); updateHud(); renderOpenWindows(); renderHotbar(); save();
    }], ["Batal (Cancel)", null]]);
}
const closeWin = id => $(id).classList.remove("open");
// one text in both languages: the chosen language shows alone, Mixed shows both
const bi = (id, en, a = " · ", b = "") => `<span data-id="${id}" data-en="${en}">${id}${a}${en}${b}</span>`;
// display size: scales every window, button and text (tablets want bigger, small phones smaller); saved per device
const UI_SIZES = [[75, "Kecil", "Small"], [100, "Normal", "Normal"], [125, "Besar", "Large"], [150, "Sangat besar", "Extra large"]];
try { uiScale = Math.max(0.6, Math.min(1.6, +localStorage.getItem("ln-ui") || 1)); } catch {}
function setUiScale(v) {
  uiScale = Math.max(0.6, Math.min(1.6, v));
  document.documentElement.style.setProperty("--ui", uiScale);
  try { localStorage.setItem("ln-ui", uiScale); } catch {}
  document.querySelectorAll(".panel.open").forEach(w => { w.style.left = ""; w.style.top = ""; placeWin(w); });
  if (typeof applyAtkBtn === "function") applyAtkBtn();
}
document.documentElement.style.setProperty("--ui", uiScale);
function renderSettings() {
  const w = $("setWin"), L = getLang();
  const opt = (v, t, sub) => `<label class="list-row nolang" style="cursor:pointer"><input type="radio" name="lang" value="${v}" ${L === v ? "checked" : ""}><span class="nm">${t}<small>${sub}</small></span></label>`;
  w.innerHTML = `<button class="x" data-close>✕</button><p class="nolang"><b>Bahasa · Language</b></p>` +
    opt("en", "English", "Every name and text in English (default)") +
    opt("id", "Bahasa Indonesia", "Semua nama dan teks dalam Bahasa Indonesia") +
    opt("mix", "Campur (Mixed)", "Bahasa Indonesia dengan English") +
    `<div class="sep"></div><p><b>${bi("Suara", "Sound")}</b></p>` +
    `<label class="list-row"><span class="nm">Musik (Music)</span><input type="range" id="volMusic" min="0" max="100" value="${Math.round(getVolume().music * 100)}"></label>` +
    `<label class="list-row"><span class="nm">Efek suara (Sound effects)</span><input type="range" id="volSfx" min="0" max="100" value="${Math.round(getVolume().sfx * 100)}"></label>` +
    `<div class="sep"></div><p><b>${bi("Ukuran tampilan", "Display size", " · ")}</b> <small class="muted">${bi("besarnya jendela, tombol dan tulisan", "size of windows, buttons and text")}</small></p>` +
    `<div class="ui-sizes">${UI_SIZES.map(([v, a, b]) => `<button data-ui="${v}" class="${Math.round(uiScale * 100) === v ? "on" : ""}">${bi(a, b, " · ")}<small>${v}%</small></button>`).join("")}</div>` +
    `<label class="list-row"><span class="nm">${bi("Atur sendiri", "Custom", " · ")} <small id="uiSizeV">${Math.round(uiScale * 100)}%</small></span><input type="range" id="uiSize" min="60" max="160" step="5" value="${Math.round(uiScale * 100)}"></label>` +
    `<div class="sep"></div><p><b>${bi("Grafis", "Graphics")}</b></p>` +
    [["auto", bi("Otomatis", "Auto", " (", ")"), bi(`menyesuaikan perangkat · sekarang: ${({ high: "Tinggi", med: "Sedang", low: "Ringan", vlow: "Sangat Ringan" })[gfxLevel()]}`, `fits your device · now: ${({ high: "High", med: "Medium", low: "Low", vlow: "Very Low" })[gfxLevel()]}`)],
     ["high", bi("Tinggi", "High", " (", ")"), bi("bayangan dan layar paling tajam, untuk komputer", "sharpest shadows and screen, for computers")],
     ["med", bi("Sedang", "Medium", " (", ")"), bi("untuk tablet dan HP baru", "for tablets and newer phones")],
     ["low", bi("Ringan", "Low", " (", ")"), bi("lancar, tanpa bayangan", "smooth, no shadows")],
     ["vlow", bi("Sangat Ringan", "Very Low", " (", ")"), bi("untuk HP/tablet yang memorinya kecil: karakter 3D hanya kamu + 2 pemain terdekat", "for phones and tablets with little memory: 3D characters only for you and the 2 nearest players")]].map(([v, t, sub]) =>
      `<label class="list-row" style="cursor:pointer"><input type="radio" name="gfx" value="${v}" ${gfxChoice === v ? "checked" : ""}><span class="nm">${t}<small>${sub}</small></span></label>`).join("") +
    `<div class="sep"></div><p><b>${bi("Detail peta", "Map details")}</b> <small class="muted">${bi("hal yang bisa dilewati; matikan supaya lebih ringan", "things you walk through; switch off for a lighter, faster game")}</small></p>` +
    [["cover", bi("Rumput, bunga dan kerikil", "Grass, flowers and pebbles"), bi("ribuan helai rumput, paling berat", "thousands of grass tufts, the heaviest")],
     ["props", bi("Semak, batu, tunggul, lumut, lampu", "Bushes, rocks, stumps, moss, lamps"), bi("hiasan kecil di tanah", "small things standing on the ground")]].map(([k, t, sub]) =>
      `<label class="list-row" style="cursor:pointer"><input type="checkbox" data-detail="${k}" ${DETAIL[k] ? "checked" : ""}><span class="nm">${t}<small>${sub}</small></span></label>`).join("") +
    `<label class="list-row" style="cursor:pointer"><input type="checkbox" id="pieceTog" ${PIECES_ON ? "checked" : ""}><span class="nm">${bi("Model pohon & batu bersama", "Shared tree & rock models")}<small>${bi("lebih cepat; matikan untuk membandingkan", "faster; switch off to compare")}</small></span></label>` +
    `<label class="list-row" style="cursor:pointer"><input type="checkbox" id="vrmTog" ${vrmWanted() ? "checked" : ""}><span class="nm">${bi("Karakter 3D (VRoid)", "3D characters (VRoid)")}<small>${bi("matikan kalau game masih sering restart di HP (coba grafis Sangat Ringan dulu)", "switch off if the game still keeps restarting on a phone (try Very Low graphics first)")}</small></span></label>` +
    `<label class="list-row" style="cursor:pointer"><input type="checkbox" id="statsTog" ${STATS.on ? "checked" : ""}><span class="nm">${bi("Tampilkan FPS", "Show FPS")}<small>${bi("FPS dan jumlah draw call di pojok kiri bawah", "FPS and draw calls, bottom left")}</small></span></label>` +
    `<div class="sep"></div><p><b>${bi("Tombol Serang & Ganti", "Attack & Switch buttons")}</b> <small class="muted">${bi("untuk HP dan tablet", "for phones and tablets")}</small></p>` +
    `<label class="list-row"><span class="nm">${bi("Ukuran tombol Serang", "Attack button size", " (", ")")} <small id="atkSizeV">${atkCfg.size || 100}%</small></span><input type="range" id="atkSize" min="60" max="160" step="5" value="${atkCfg.size || 100}"></label>` +
    `<label class="list-row"><span class="nm">${bi("Ukuran tombol Ganti target", "Switch target button size", " (", ")")} <small id="tgtSizeV">${BTN.tgt.cfg.size || 100}%</small></span><input type="range" id="tgtSize" min="60" max="180" step="5" value="${BTN.tgt.cfg.size || 100}"></label>` +
    `<div class="list-row" style="gap:6px"><button id="atkMove">✥ ${bi("Atur posisi", "Move", " (", ")")}</button><button id="atkReset">↺ ${bi("Kembalikan", "Reset", " (", ")")}</button></div>` +
    `<div class="sep"></div><button id="logoutBtn2">⏻ Keluar akun · Log out</button>`;
  w.querySelectorAll("input[name=lang]").forEach(r => r.onchange = () => { setLang(r.value); renderOpenWindows(); renderHotbar(); });
  $("pieceTog").onchange = e => { PIECES_ON = e.target.checked; try { localStorage.setItem(PIECE_KEY, PIECES_ON ? "on" : "off"); } catch {}
    if (P && player.obj) { const p = player.obj.position; loadMap(mapId, MAPS[mapId]?.dungeon ? null : [p.x, p.z]); } };
  $("vrmTog").onchange = e => { vrm3d = e.target.checked ? "on" : "off"; try { localStorage.setItem(VRM3D_KEY, vrm3d); } catch {}
    dialog("Karakter 3D · 3D characters", "Muat ulang untuk menerapkan. (Reload to apply.)", [["Muat ulang (Reload)", () => { try { save(); } catch {} location.reload(); }], ["Nanti (Later)", () => {}]]); };
  $("statsTog").onchange = e => { STATS.on = e.target.checked; try { localStorage.setItem(STATS_KEY, STATS.on ? "on" : "off"); } catch {} if (!STATS.on && STATS.el) { STATS.el.remove(); STATS.el = null; } };
  w.querySelectorAll("[data-detail]").forEach(c => c.onchange = () => { DETAIL[c.dataset.detail] = c.checked; try { localStorage.setItem(DETAIL_KEY, JSON.stringify(DETAIL)); } catch {} applyDetail(); });
  w.querySelectorAll("input[name=gfx]").forEach(r => r.onchange = () => {
    gfxChoice = r.value; try { localStorage.setItem(GFX_KEY, r.value); localStorage.removeItem(GFX_KEY + "-auto"); } catch {}
    gfxAuto = null; fpsChecks = 0;
    const needReload = applyGfx(gfxLevel());
    log(needReload ? "Grafis diubah. Muat ulang halaman untuk tepi yang halus. (Graphics changed. Reload for smooth edges.)" : "Grafis diubah. (Graphics changed.)", "sys");
    renderSettings();
  });
  $("atkSize").oninput = e => { atkCfg = BTN.atk.cfg; atkCfg.size = +e.target.value; $("atkSizeV").textContent = atkCfg.size + "%"; applyAtkBtn(); saveAtk(); };
  $("atkMove").onclick = startAtkEdit;
  $("tgtSize").oninput = e => { BTN.tgt.cfg.size = +e.target.value; $("tgtSizeV").textContent = BTN.tgt.cfg.size + "%"; applyAtkBtn(); saveAtk(); };
  $("atkReset").onclick = () => { BTN.atk.cfg = atkCfg = {}; BTN.tgt.cfg = {}; saveAtk(); applyAtkBtn(); renderSettings(); };
  $("logoutBtn2").onclick = logout;
  w.querySelectorAll("[data-ui]").forEach(b => b.onclick = () => { setUiScale(+b.dataset.ui / 100); renderSettings(); });
  $("uiSize").oninput = e => { $("uiSizeV").textContent = e.target.value + "%"; };
  $("uiSize").onchange = e => { setUiScale(+e.target.value / 100); renderSettings(); };
  $("volMusic").oninput = e => setVolume("music", e.target.value / 100);
  $("volSfx").oninput = e => { setVolume("sfx", e.target.value / 100); sfx("pickup"); };
  bindClose(w);
}
function logout() {
  dialog("Keluar", "Simpan dan keluar dari permainan?\n(Save and log out?)", [["Ya, keluar (Log out)", () => {
    save();
    NET.leaving = true;
    const ses = getSession(); if (ses && NET.on) NET.send({ t: "logout", token: ses.token }); setSession(null);
    setTimeout(() => location.reload(), 400);
  }], ["Batal (Cancel)", null]]);
}

// =====================================================================
// pets
// =====================================================================
const intimacyName = v => { let r = INTIMACY[0]; for (const x of INTIMACY) if (v >= x[0]) r = x; return `${r[1]} (${r[2]})`; };
const petActive = () => (P.pets?.[P.petOut]?.int || 0) >= 600;
let petEnt = null, petHungerT = 0;
function talkPetNpc() {
  dialog("Mbak Rina", "Halo! Aku penjinak hewan. Pakai barang penjinak di dekat monster yang cocok, lalu rawat peliharaanmu dengan makanan.\n(I'm a tamer. Use a taming item near the right monster, then feed your pet.)\n\nYang bisa dijinakkan (Can be tamed):\n" +
    Object.entries(PETS).map(([k, p]) => `· ${MONSTERS[k].name} ← ${ITEMS[p.tame].name} · makan ${ITEMS[p.food].name} · ${p.txt}`).join("\n"),
    [["Beli / Jual (Buy / Sell)", () => openShop("pet")], ["Tutup (Close)", null]]);
}
function tameWith(itemId) {
  const pet = Object.entries(PETS).find(([, p]) => p.tame === itemId);
  if (!pet) return;
  const [kind] = pet;
  const m = entities.filter(e => e.type === "monster" && e.hp > 0 && e.kind === kind).sort((a, b) => distTo(a.obj, player.obj) - distTo(b.obj, player.obj))[0];
  if (!m || distTo(m.obj, player.obj) > 6) return log(`Tidak ada ${MONSTERS[kind].name} di dekatmu (dalam 6 langkah). (No ${MONSTERS[kind].en} nearby.)`, "sys");
  if (P.pets?.[kind]) return log(`Kamu sudah punya ${MONSTERS[kind].name}. (You already have this pet.)`, "sys");
  removeItem(itemId, 1);
  const chance = 0.2 + 0.55 * (1 - m.hp / m.maxHp);
  fx.sparkles(m.obj, "#ff9ad8", 20, 1.2);
  if (Math.random() < chance) {
    P.pets = P.pets || {};
    P.pets[kind] = { name: MONSTERS[kind].name, int: 250, hunger: 80 };
    addItem("telur_" + kind);
    log(`Berhasil menjinakkan ${MONSTERS[kind].name}! Dapat telurnya. (Tamed! You got its egg.)`, "loot");
    floatText(headPos(m), "Jinak!", "heal");
    if (NET.on && m.netId) NET.send({ t: "tame", id: m.netId }); else removeEntity(m);
  } else {
    log(`Gagal menjinakkan ${MONSTERS[kind].name}. (Taming failed.) Lemahkan dulu supaya lebih mudah.`, "sys");
    floatText(headPos(m), "Gagal", "miss");
    m.target = "player"; m.state = "chase";
  }
  updateHud(); renderOpenWindows(); renderHotbar(); save();
}
function hatchEgg(kind) {
  if (!P.pets?.[kind]) P.pets = { ...(P.pets || {}), [kind]: { name: MONSTERS[kind].name, int: 250, hunger: 80 } };
  if (P.petOut) storePet(true);
  removeItem("telur_" + kind, 1);
  P.petOut = kind;
  spawnPet();
  log(`${P.pets[kind].name} keluar dari telur! Ketuk peliharaanmu untuk merawatnya. (Tap your pet to care for it.)`, "sys");
  if (NET.on) NET.send({ t: "app", app: appearance() });
  updateHud(); renderOpenWindows(); renderHotbar(); save();
}
function storePet(quiet) {
  if (!P.petOut) return;
  addItem("telur_" + P.petOut);
  if (!quiet) log(`${P.pets[P.petOut].name} kembali ke telur. (Back in its egg.)`, "sys");
  P.petOut = null;
  if (petEnt) { removeEntity(petEnt); petEnt = null; }
  if (NET.on) NET.send({ t: "app", app: appearance() });
  updateHud(); renderOpenWindows(); renderHotbar(); save();
}
function makePetEntity(kind, name, owner) {
  const obj = rosterBody(kind, MONSTERS[kind]);
  obj.scale.multiplyScalar(0.55);
  const e = { type: "pet", kind, owner, obj, height: (obj.userData.height || 1.2) * 0.6 + 0.3, label: makeLabel("pet", `${name}<span class="en">${owner === "me" ? "peliharaanmu" : owner}</span>`), anim: 0 };
  obj.traverse(o => (o.userData.entity = e));
  world.add(obj);
  entities.push(e);
  return e;
}
function spawnPet() {
  if (petEnt) { removeEntity(petEnt); petEnt = null; }
  if (!P.petOut || !P.pets?.[P.petOut]) return;
  petEnt = makePetEntity(P.petOut, P.pets[P.petOut].name, "me");
  petEnt.obj.position.copy(player.obj.position).add(new THREE.Vector3(1, 0, 1));
}
function petMenu() {
  const p = P.pets[P.petOut], PD = PETS[P.petOut];
  dialog(p.name, `Keakraban (Intimacy): ${intimacyName(p.int)} · ${p.int}/1000\nKenyang (Fullness): ${Math.round(p.hunger)}/100\nBonus saat Akrab: ${PD.txt}${petActive() ? " ✓ aktif" : " (belum aktif)"}\nMakanan: ${ITEMS[PD.food].name} (${P.inv[PD.food] || 0})`, [
    [`Beri makan (Feed ${ITEMS[PD.food].name})`, () => feedPet()],
    ["Ganti nama (Rename)", () => { const n = prompt("Nama baru peliharaan (new name):", p.name); if (n && n.trim()) { p.name = n.trim().slice(0, 16); spawnPet(); if (NET.on) NET.send({ t: "app", app: appearance() }); save(); } }],
    ["Kembalikan ke telur (Return to egg)", () => storePet()], ["Tutup (Close)", null]]);
}
function feedPet() {
  const p = P.pets[P.petOut], PD = PETS[P.petOut];
  if (!P.inv[PD.food]) return say(p.name, `Tidak ada ${ITEMS[PD.food].name}. Beli di Mbak Rina. (No food: buy it from Mbak Rina.)`);
  removeItem(PD.food, 1);
  const wasHungry = p.hunger < 75;
  p.hunger = Math.min(100, p.hunger + 25);
  p.int = Math.max(0, Math.min(1000, p.int + (wasHungry ? 40 : -15)));
  fx.sparkles(petEnt.obj, wasHungry ? "#ff9ad8" : "#9aa3ad", 14, 0.8); sfx("pet");
  floatText(headPos(petEnt), wasHungry ? "♥" : "Kenyang!", wasHungry ? "heal" : "miss");
  log(wasHungry ? `${p.name} senang! Keakraban naik. (Happy! Intimacy up.)` : `${p.name} sudah kenyang... keakraban turun sedikit. (Too full, intimacy down.)`, "sys");
  updateHud(); renderOpenWindows(); renderHotbar(); save();
}
function petsTick(dt) {
  if (!P.petOut || !P.pets?.[P.petOut]) return;
  if (!petEnt || !entities.includes(petEnt)) spawnPet();
  const p = P.pets[P.petOut];
  petHungerT += dt;
  if (petHungerT > 45) {
    petHungerT = 0;
    p.hunger = Math.max(0, p.hunger - 2);
    if (p.hunger < 20) { p.int = Math.max(0, p.int - 10); if (p.hunger <= 0 && Math.random() < 0.3) log(`${p.name} kelaparan! Beri makan. (Your pet is starving!)`, "dmg"); }
    if (p.int <= 0) {
      log(`${p.name} kabur karena tidak dirawat... (Your pet ran away.)`, "dmg");
      delete P.pets[P.petOut]; P.petOut = null; removeEntity(petEnt); petEnt = null; save(); return;
    }
  }
  followTick(petEnt, player.obj, dt);
}
function followTick(e, owner, dt) {
  const o = e.obj, me = owner.position;
  const back = new THREE.Vector3(-Math.sin(owner.rotation.y), 0, -Math.cos(owner.rotation.y)).multiplyScalar(1.4).add(new THREE.Vector3(Math.cos(owner.rotation.y) * 0.9, 0, -Math.sin(owner.rotation.y) * 0.9));
  const tx = me.x + back.x, tz = me.z + back.z, dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz);
  let moving = false;
  if (d > 8) { o.position.set(tx, 0, tz); }
  else if (d > 0.35) { const sp = Math.min(d * 3, 6) * dt; o.position.x += dx / d * sp; o.position.z += dz / d * sp; o.rotation.y = Math.atan2(dx, dz); moving = true; }
  e.anim += dt;
  if (o.userData.rig) animateRig(o, dt, { moving, speed: 1 });
  else if (o.userData.parts) { resetPose(o.userData.parts); animate(o, moving, dt, 1); }
  animateExtras(o, e.anim, moving);
  o.position.y = (MONSTERS[e.kind].float || 0) * 0.6;
}
// other players' pets
function remotePetTick(pc, dt) {
  const want = pc.app?.pet;
  if (!want && pc.pet) { removeEntity(pc.pet); pc.pet = null; }
  if (want && (!pc.pet || pc.pet.kind !== want.k || pc.pet.pname !== want.n)) {
    if (pc.pet) removeEntity(pc.pet);
    if (!MONSTERS[want.k]) return;
    pc.pet = makePetEntity(want.k, want.n || MONSTERS[want.k].name, pc.name); pc.pet.pname = want.n;
    pc.pet.obj.position.copy(pc.obj.position);
  }
  if (pc.pet) followTick(pc.pet, pc.obj, dt);
}

// =====================================================================
// field bosses: one per field, back one hour after it falls
// =====================================================================
const FIELD_BOSS_MS = 3600 * 1000;
function fieldBossOf(map) { const m = MAPS[map]; return m?.spawns?.find(([k]) => MONSTERS[k]?.fieldBoss)?.[0]; }
function fieldBossReady(kind) { return !(P.fieldBoss?.[kind] > Date.now()); }
let fbCheckT = 0;
function fieldBossTick(dt) {
  if (NET.on) return;                     // online the server keeps the timers
  if ((fbCheckT -= dt) > 0) return;
  fbCheckT = 2;
  const kind = fieldBossOf(mapId);
  if (!kind || !fieldBossReady(kind)) return;
  if (entities.some(e => e.type === "monster" && e.kind === kind && e.hp > 0)) return;
  if (!P.fieldBoss?.[kind]) return;       // never killed yet: it is spawned with the map
  const sp = MAPS[mapId].spawns.find(([k]) => k === kind);
  delete P.fieldBoss[kind];
  const m = spawnMonster(kind, sp[2], sp[3]);
  bossEntity = m;
  announceBoss(kind, mapId);
}
function announceBoss(kind, map) {
  const msg = `⚠ ${MONSTERS[kind].name} muncul di ${MAPS[map]?.name || map}! (${MONSTERS[kind].en} appeared!)`;
  log(msg, "crit"); floatText(headPos(player).add(new THREE.Vector3(0, 0.8, 0)), "FIELD BOSS!", "crit"); sfx("boss");
}
function fieldBossInfo() {
  const rows = Object.keys(MAPS).map(id => [id, fieldBossOf(id)]).filter(([, k]) => k);
  const finish = list => say("Pak Polisi", "Bos lapangan (Field bosses) · kembali 1 jam setelah kalah:\n" + list.join("\n"));
  if (NET.on) { NET.send({ t: "bossinfo" }); NET._bossCb = finish; return; }
  finish(rows.map(([id, k]) => {
    const t = P.fieldBoss?.[k];
    return `· ${MONSTERS[k].name} (Lv ${MONSTERS[k].lv}) · ${MAPS[id].name}: ${!t || t <= Date.now() ? "ADA (up)" : `muncul lagi ${Math.ceil((t - Date.now()) / 60000)} menit lagi`}`;
  }));
}

// =====================================================================
// per-frame hook for these systems
// =====================================================================
function systemsTick(dt) {
  trialsTick(dt);
  gangTick(dt);
  petsTick(dt);
  fieldBossTick(dt);
  for (const e of entities) if (e.type === "pc") remotePetTick(e, dt);
}

// test hooks (only with ?debug in the address)
if (location.search.includes("debug")) window.__ln = { applyBuff: (...a) => applyBuff(...a), pick, ray, get obstacles() { return obstacles; }, moveToward, moveBlocked, character, shopIds: () => Object.keys(SHOPS), charFromApp, world, animateRig, derived, die, requestTrade, useSkill, getTR: () => TR, openShopTest: id => openShop(id), startTrial, trialProgress, talkMaster, genericTarget, tryRefine, feedPet, useItem, drop: (x, z, id, q) => dropLoot(x, z, id, q), near: nearestOnScreen, spawn: (k, x, z) => spawnMonster(k, null, null, { x, z }), MONSTERS, get P() { return P; }, player, get entities() { return entities; }, loadMap, talkKades, talkGuru, useHotbar, changeJob, useSkill, supportOn, openWin, cam, scene, camera, startRun, nextFloor, MAPS, kill: killMonster, hurt: hurtMonster, rebuild: rebuildPlayerKeepPos, net: m => NET.send(m), netChat, get mapId() { return mapId; }, get SELF() { return SELF; }, renderer, setPieces: v => (PIECES_ON = v), pieceCache: PIECE_VARIANTS };

// ---------- new version notice: GitHub Pages carries version.json; 2 minutes after an update is uploaded, a button at the top offers a reload
(() => {
  const mine = window.LN_BUILD;
  if (!mine) return;                                   // the unbundled dev page has no build number
  let shown = false;
  const check = async () => {
    if (shown) return;
    try {
      const r = await fetch(`https://bebuildbee.github.io/legenda-nusa/version.json?_=${Date.now()}`, { cache: "no-store" });
      const v = await r.json();
      if (!(v.build > mine) || Date.now() / 1000 < (v.t || v.build) + 120) return;
      let done = 0; try { done = +localStorage.getItem("ln_update_done") || 0; } catch {}
      if (done >= v.build) return;                       // already pressed Update for this version (an old cached page came back): don't ask again
      shown = true;
      const b = document.createElement("button");
      b.id = "updateBtn";
      b.innerHTML = `<span data-id="Update baru tersedia! Ketuk untuk memuat ulang" data-en="New update available! Tap to reload">Update baru tersedia! Ketuk untuk memuat ulang</span>`;
      b.onclick = () => {
        try { save(); } catch {}
        try { localStorage.setItem("ln_update_done", String(v.build)); } catch {}
        b.remove();
        const u = new URL(location.href); u.searchParams.set("v", v.build);   // a new address skips any cached copy of the old page
        location.replace(u.toString());
      };
      document.body.appendChild(b);
    } catch {}
  };
  setTimeout(check, 20000);
  setInterval(check, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
