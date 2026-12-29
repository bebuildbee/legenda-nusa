// Pull every fact the wiki needs straight from the game's own data, so the wiki always matches the game.
import { ITEMS, MONSTERS, SKILLS, QUESTS, JOBS, ELEMENTS, PETS, baseExpNeed, jobExpNeed, JOB_MAX, JOB1_MAX } from "../../game/data.js";
import { createMaps, DUNGEONS } from "../../game/maps.js";
import { DYES, LINE_OF } from "../../game/ro_outfits.js";
import ART_ICONS from "../../game/art_icons.json";
import ART_WEAPONS from "../../game/art_weapons.json";
import { iconSVG } from "../../game/icons.js";
const MA = new Proxy({}, { get: () => () => ({}) });
let MAPS = {};
try { MAPS = createMaps(MA); } catch (e) { console.error("maps:", e.message); }
const maps = Object.fromEntries(Object.entries(MAPS).map(([k, v]) => [k, { name: v.name, en: v.en, town: !!v.town, dungeon: !!v.dungeon, local: !!v.local,
  spawns: (v.spawns || []).map(s => [s[0], s[1]]), boss: v.boss || null }]));
const skills = Object.fromEntries(Object.entries(SKILLS).map(([id, k]) => {
  const lv = Array.from({ length: k.max || 1 }, (_, i) => i + 1);
  const safe = (f, l) => { try { return typeof f === "function" ? f(l) : f; } catch { return null; } };
  return [id, { ...k, levels: lv.map(l => ({ lv: l, desc: safe(k.desc, l), sp: safe(k.sp, l) })), svg: iconSVG(id, k.job) }];
}));
const itemSvg = Object.fromEntries(Object.entries(ITEMS).filter(([id, it]) => it.type === "card" || !ART_ICONS.includes(id)).map(([id, it]) => [id, iconSVG(id, it.type === "heal" ? "heal" : it.type, it)]));
const dbShop = test => Object.keys(ITEMS).filter(id => ITEMS[id].shop && test(ITEMS[id]));
const shops = {
  jamu: { who: "Mbok Jamu", where: "Kota Nusa", items: dbShop(it => it.type === "heal" || it.use === "cure" || it.use === "buff") },
  smith: { who: "Pak Pandai Besi", where: "Kota Nusa", items: dbShop(it => it.refineMat) },
  senjata: { who: "Bang Ucok", where: "Toko Senjata & Baju", items: dbShop(it => it.type === "weapon") },
  baju: { who: "Kak Lilis", where: "Toko Senjata & Baju", items: dbShop(it => ["armor", "shield", "garment", "shoes"].includes(it.type)) },
  kue: { who: "Nenek Kue", where: "Kota Nusa", items: dbShop(it => it.type === "use" && ["home", "teleport", "escape"].includes(it.use)) },
  tailor: { who: "Bu Penjahit", where: "Kota Nusa", items: dbShop(it => ["head", "mid", "low", "acc"].includes(it.type)) },
  pet: { who: "Mbak Rina", where: "Kota Nusa", items: Object.values(PETS).flatMap(p => [p.tame]).concat(["pakan_biji", "ikan_asin", "pakan_buah", "daging_segar", "sayur_segar", "sesajen"]).filter(i => ITEMS[i]) },
  kartu: { who: "Nyai Kartika", where: "Balai Kota", items: ["kartu_polos"].filter(i => ITEMS[i]) },
};
const out = { shops, ITEMS, itemSvg, MONSTERS, SKILLS: skills, QUESTS, JOBS, ELEMENTS, PETS, maps, DUNGEONS: Object.fromEntries(Object.entries(DUNGEONS || {}).map(([k, d]) => [k, { name: d.name, en: d.en, floors: d.floors.map(f => ({ name: f.name, en: f.en, monsters: f.monsters || f.spawns || null })), exit: d.exit }])),
  DYES, LINE_OF, icons: ART_ICONS, weapons3d: Object.keys(ART_WEAPONS), exp: { base: Array.from({ length: 99 }, (_, i) => baseExpNeed(i + 1)), job: Array.from({ length: 50 }, (_, i) => jobExpNeed(i + 1)), JOB_MAX, JOB1_MAX } };
process.stdout.write(JSON.stringify(out));
