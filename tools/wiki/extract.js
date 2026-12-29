// Pull every fact the wiki needs straight from the game's own data, so the wiki always matches the game.
import { ITEMS, MONSTERS, SKILLS, QUESTS, JOBS, ELEMENTS, PETS, TRIALS1, TRIALS2, baseExpNeed, jobExpNeed, JOB_MAX, JOB1_MAX } from "../../game/data.js";
import { createMaps, DUNGEONS } from "../../game/maps.js";
import { DYES, LINE_OF } from "../../game/ro_outfits.js";
import { buildShops, CITIES, CITY_FOLK } from "../../game/cities.js";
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
const shops = buildShops(ITEMS, PETS);
// every way an item enters the game, from the game's own code paths
const sources = {};
const add = (id, src) => { if (ITEMS[id]) (sources[id] ||= []).push(src); };
for (const [sid, sh] of Object.entries(shops)) for (const i of sh.items) add(i, { k: "shop", who: sh.who, where: sh.where });
for (const [mid, m] of Object.entries(MONSTERS)) for (const [i, ch] of m.drops || []) add(i, { k: "drop", mon: mid, ch });
for (const [qid, q] of Object.entries(QUESTS)) for (const [i, n] of q.reward?.items || []) add(i, { k: "quest", quest: qid, n });
for (const [job, t] of [...Object.entries(TRIALS1 || {}), ...Object.entries(TRIALS2 || {})]) for (const [i, n] of t.reward || []) add(i, { k: "trial", job, n });
for (const [job, J] of Object.entries(JOBS)) if (J.weapon) add(J.weapon, { k: "jobstart", job });
for (const [dk, d] of Object.entries(DUNGEONS || {})) { for (const [i, n] of d.reward?.items || []) add(i, { k: "chest", dungeon: dk, n }); for (const [i, ch] of d.reward?.rare || []) add(i, { k: "chest", dungeon: dk, ch }); }
add("besi_pamor", { k: "smelt", from: "bijih_pamor" }); add("lempeng_baja", { k: "smelt", from: "bijih_besi" });
for (const i of ["jamu_merah", "pisau_dapur", "kaos_oblong", "sandal_jepit"]) add(i, { k: "starter" });
const orphans = Object.entries(ITEMS).filter(([id, it]) => !id.includes("@") && it.type !== "egg" && !sources[id]).map(([id, it]) => [id, it.name, it.type, it.wtype || "", it.reqLv || 0, it.desc || ""]);
const out = { sources, orphans, shops, CITIES, CITY_FOLK, ITEMS, itemSvg, MONSTERS, SKILLS: skills, QUESTS, JOBS, ELEMENTS, PETS, maps, DUNGEONS: Object.fromEntries(Object.entries(DUNGEONS || {}).map(([k, d]) => [k, { name: d.name, en: d.en, floors: d.floors.map(f => ({ name: f.name, en: f.en, monsters: f.monsters || f.spawns || null })), exit: d.exit }])),
  DYES, LINE_OF, icons: ART_ICONS, weapons3d: Object.keys(ART_WEAPONS), exp: { base: Array.from({ length: 99 }, (_, i) => baseExpNeed(i + 1)), job: Array.from({ length: 50 }, (_, i) => jobExpNeed(i + 1)), JOB_MAX, JOB1_MAX } };
process.stdout.write(JSON.stringify(out));
