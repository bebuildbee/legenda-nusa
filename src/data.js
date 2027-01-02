// Legenda Nusa - game data (Indonesian name first, English alongside)

export const ITEMS = {
  jamu_kunyit:  { name: "Jamu Kunyit", en: "Turmeric Tonic", icon: "🍵", type: "heal", hp: 45, price: 50, sell: 25,
                  desc: "Restores 45 HP." },
  jamu_kencur:  { name: "Jamu Beras Kencur", en: "Rice-Ginger Tonic", icon: "🧉", type: "heal", hp: 110, price: 180, sell: 90,
                  desc: "Restores 110 HP." },
  air_kelapa:   { name: "Air Kelapa", en: "Coconut Water", icon: "🥥", type: "heal", sp: 25, price: 150, sell: 75,
                  desc: "Restores 25 SP." },
  telur_ayam:   { name: "Telur Ayam", en: "Chicken Egg", icon: "🥚", type: "heal", hp: 20, price: 0, sell: 6,
                  desc: "Restores 20 HP." },
  bulu_ayam:    { name: "Bulu Ayam", en: "Chicken Feather", icon: "🪶", type: "etc", sell: 4,
                  desc: "Soft feather. Sell it at the warung." },
  koin_kuno:    { name: "Koin Kuno", en: "Old Coin", icon: "🪙", type: "etc", sell: 45,
                  desc: "An old coin a Tuyul was carrying." },
  gesper_besi:  { name: "Gesper Besi", en: "Iron Buckle", icon: "🔩", type: "etc", sell: 30,
                  desc: "Belt buckle from a Preman." },
  rantai_besi:  { name: "Rantai Besi", en: "Iron Chain", icon: "⛓️", type: "etc", sell: 70,
                  desc: "Heavy chain swung by terminal thugs." },
  pisau_dapur:  { name: "Pisau Dapur", en: "Kitchen Knife", icon: "🔪", type: "weapon", atk: 12, price: 0, sell: 10,
                  jobs: ["novice", "swordsman", "mage", "thief", "merchant"],
                  desc: "Weapon · ATK 12" },
  golok:        { name: "Golok", en: "Machete", icon: "🗡️", type: "weapon", atk: 30, price: 600, sell: 300,
                  jobs: ["novice", "swordsman", "thief", "merchant"],
                  desc: "Weapon · ATK 30" },
  keris:        { name: "Keris Pusaka", en: "Heirloom Keris", icon: "⚔️", type: "weapon", atk: 48, price: 0, sell: 900,
                  jobs: ["novice", "swordsman", "thief"],
                  desc: "Weapon · ATK 48. Rare drop." },
  pedang:       { name: "Pedang Silat", en: "Silat Sword", icon: "🗡️", type: "weapon", atk: 42, price: 1200, sell: 600,
                  jobs: ["swordsman"], desc: "Weapon · ATK 42 · Pendekar" },
  tongkat_sihir:{ name: "Tongkat Sihir", en: "Spirit Rod", icon: "🪄", type: "weapon", atk: 15, matk: 15, price: 1000, sell: 500,
                  jobs: ["mage"], desc: "Weapon · ATK 15, MATK +15 · Dukun" },
  busur:        { name: "Busur Bambu", en: "Bamboo Bow", icon: "🏹", type: "weapon", atk: 34, price: 1100, sell: 550, hand: "left",
                  jobs: ["archer"], desc: "Weapon · ATK 34 · Pemburu" },
  pisau_kembar: { name: "Pisau Kembar", en: "Twin Knives", icon: "🔪", type: "weapon", atk: 28, price: 1000, sell: 500, hand: "both",
                  jobs: ["thief", "assassin", "rogue"], wtypeEn: "Twin Knives", desc: "Weapon · ATK 28, two blades · Thief, Assassin, Rogue" },
  tongkat_kayu: { name: "Tongkat Kayu", en: "Wooden Staff", icon: "🦯", type: "weapon", atk: 26, matk: 8, price: 900, sell: 450,
                  jobs: ["acolyte"], desc: "Weapon · ATK 26, MATK +8 · Tabib" },
  kapak:        { name: "Kapak", en: "Axe", icon: "🪓", type: "weapon", atk: 48, price: 1300, sell: 650,
                  jobs: ["merchant"], desc: "Weapon · ATK 48 · Saudagar" },
  ikat_kepala:  { name: "Ikat Kepala Merah", en: "Red Bandana", icon: "🎗️", type: "head", def: 2, price: 0, sell: 120,
                  desc: "Headgear · DEF 2" },
  caping:       { name: "Caping", en: "Farmer's Hat", icon: "👒", type: "head", def: 1, price: 250, sell: 125,
                  desc: "Headgear · DEF 1" },
  kaos_oblong:  { name: "Kaos Oblong", en: "Cotton Shirt", icon: "👕", type: "armor", def: 2, price: 0, sell: 10,
                  desc: "Armor · DEF 2" },
  rompi_kulit:  { name: "Rompi Kulit", en: "Leather Vest", icon: "🦺", type: "armor", def: 6, price: 800, sell: 400,
                  desc: "Armor · DEF 6" },
  pisang:       { name: "Pisang Raja", en: "King Banana", icon: "", type: "heal", hp: 75, price: 90, sell: 30, desc: "Restores 75 HP." },
  kue_lapis:    { name: "Kue Lapis", en: "Layer Cake", icon: "", type: "heal", hp: 180, sp: 15, price: 320, sell: 120, desc: "Restores 180 HP and 15 SP." },
  es_dawet:     { name: "Es Dawet", en: "Dawet Drink", icon: "", type: "heal", sp: 60, price: 420, sell: 150, desc: "Restores 60 SP." },
  taring_babi:  { name: "Taring Babi", en: "Boar Tusk", icon: "", type: "etc", sell: 60, desc: "Curved tusk of a wild boar." },
  sisik_ular:   { name: "Sisik Ular", en: "Snake Scale", icon: "", type: "etc", sell: 75, desc: "Shiny green-gold scale." },
  capit:        { name: "Capit Kepiting", en: "Crab Claw", icon: "", type: "etc", sell: 90, desc: "A big, hard claw." },
  mutiara:      { name: "Mutiara", en: "Pearl", icon: "", type: "etc", sell: 1500, desc: "A perfect pearl from the South Sea. Very valuable." },
  kain_kafan:   { name: "Kain Kafan", en: "Shroud Cloth", icon: "", type: "etc", sell: 110, desc: "Old white cloth. Smells of earth." },
  rambut_kunti: { name: "Rambut Panjang", en: "Long Black Hair", icon: "", type: "etc", sell: 140, desc: "Strangely cold to the touch." },
  batu_lava:    { name: "Batu Lava", en: "Lava Stone", icon: "", type: "etc", sell: 160, desc: "Still warm from Merapi." },
  pecahan_arca: { name: "Pecahan Arca", en: "Statue Shard", icon: "", type: "etc", sell: 220, desc: "Carved andesite from the old temple." },
  sisik_naga:   { name: "Sisik Naga", en: "Naga Scale", icon: "", type: "etc", sell: 380, desc: "Glows faintly green-gold." },
  bulu_garuda:  { name: "Bulu Garuda", en: "Garuda Feather", icon: "", type: "etc", sell: 5000, desc: "A golden feather of the king of birds." },
  blangkon:     { name: "Blangkon", en: "Javanese Headcloth", icon: "", type: "head", def: 3, price: 900, sell: 450, desc: "Headgear · DEF 3" },
  topeng_kayu:  { name: "Topeng Kayu", en: "Wooden Mask", icon: "", type: "head", def: 6, price: 0, sell: 1800, desc: "Headgear · DEF 6. Dropped by Leak." },
  mahkota_buto: { name: "Mahkota Buto", en: "Ogre Crown", icon: "", type: "head", def: 9, price: 0, sell: 6000, desc: "Headgear · DEF 9. Buto Ijo's crown." },
  baju_lurik:   { name: "Baju Lurik", en: "Striped Lurik Shirt", icon: "", type: "armor", def: 9, price: 2400, sell: 1200, desc: "Armor · DEF 9" },
  baju_rantai:  { name: "Baju Rantai", en: "Chain Vest", icon: "", type: "armor", def: 13, price: 0, sell: 3200, desc: "Armor · DEF 13. Pirate loot." },
  zirah_garuda: { name: "Zirah Garuda", en: "Garuda Mail", icon: "", type: "armor", def: 18, price: 0, sell: 12000, desc: "Armor · DEF 18. From the Garuda." },
  golok_lava:   { name: "Golok Lava", en: "Lava Machete", icon: "", type: "weapon", atk: 70, price: 0, sell: 3500,
                  jobs: ["novice", "swordsman", "thief", "merchant"], desc: "Weapon · ATK 70. Forged in Merapi." },
};

// aggressive: attacks on sight. stats follow the Legenda Nusa monster sheet fields.
// monsters come from the Legenda Nusa Monster Database (see db.js / tools/gen_db.py)
import { MONSTER_DB, ITEM_DB, ELEMENTS } from "./db.js";
import { LOOKS } from "./monster_looks.js";
export { ELEMENTS };
import { SKILLS3 } from "./skills3.js";
import { JOBS2, SKILLS2, JOB1_BONUS, STYLE_BY_1, PETS, INTIMACY, TRIALS1, TRIALS2, HERB_QUIZ } from "./jobs2.js";
const FLOAT = { ghost: 0.35, mermaid: 0.35, jelly: 0.4, head: 0.2, fire: 0.3, bade: 0.5, jelangkung: 0.3, fish: 0.35, garuda: 0.6 };
export const MONSTERS = {};
for (const [id, m] of Object.entries(MONSTER_DB)) {
  const [en, spec] = LOOKS[id] || [m.name, {}];
  const fl = spec.fly ?? FLOAT[spec.k] ?? 0;
  MONSTERS[id] = { ...m, en, float: fl, style: spec.k === "human" || spec.k === "hairy" || spec.k === "ape" ? "brawler" : spec.k === "ghost" ? "magic" : spec.k === "statue" || spec.k === "golem" ? "heavy" : spec.k === "tuyul" ? "twin" : undefined };
}
// the old web-game weapons named their job in the description; the shop already lists the jobs
for (const it of Object.values(ITEMS)) if (it.desc) it.desc = it.desc.replace(/ · (Pendekar|Dukun|Pemburu|Maling|Tabib|Saudagar)$/, "");
// database items join the original web-game items (same id = the database version wins, keeping its icon)
for (const [id, it] of Object.entries(ITEM_DB)) ITEMS[id] = { ...(ITEMS[id] || {}), ...it };

export const SKILLS = {
  bash: { name: "Pukulan Keras", en: "Bash", icon: "👊", max: 5, target: true, job: "novice", range: 1.6,
          sp: lv => 8, desc: lv => `Hit hard: ${100 + 30 * lv}% damage, +${5 * lv} HIT. SP 8.` },
  aid:  { name: "Pertolongan Pertama", en: "First Aid", icon: "🩹", max: 1, target: false, job: "novice",
          sp: () => 3, desc: () => "Heal 5 HP. SP 3." },
  regen:{ name: "Tahan Banting", en: "Toughness", icon: "💪", max: 5, passive: true, job: "novice",
          desc: lv => `Passive: +${lv * 4}% Max HP and faster HP recovery.` },
  tebasan_kilat: { name: "Tebasan Kilat", en: "Lightning Slash", icon: "⚡", max: 10, target: true, job: "swordsman", range: 4,
          sp: lv => 8 + lv, desc: lv => `Leap in with an overhead slash: ${150 + 30 * lv}% damage.` },
  bola_api: { name: "Bola Api", en: "Fire Bolt", icon: "🔥", max: 10, target: true, job: "mage", range: 8,
          sp: lv => 10 + lv * 2, desc: lv => `Cast ${Math.min(3, lv)} fireball${lv > 1 ? "s" : ""}, each ${100 + 20 * lv}% MATK. Always hits.` },
  panah_ganda: { name: "Panah Ganda", en: "Double Strafe", icon: "🏹", max: 10, target: true, job: "archer", range: 9,
          sp: () => 12, desc: lv => `Two quick arrows, each ${100 + 10 * lv}% damage.` },
  rampas: { name: "Rampas", en: "Steal", icon: "🫳", max: 10, target: true, job: "thief", range: 3,
          sp: () => 10, desc: lv => `Dash in and snatch an item (${10 + lv * 6}% + DEX chance). Once per monster.` },
  penyembuhan: { name: "Penyembuhan", en: "Heal", icon: "💚", max: 10, target: "ally", job: "acolyte", range: 7,
          sp: lv => 10 + lv * 3, desc: lv => `Heal a target (you, a friend, anyone) for about ${4 + 8 * lv} x (Lv+INT)/8 HP. Hurts spirits like Tuyul.` },
  berkah: { name: "Berkah", en: "Blessing", icon: "✨", max: 10, target: "ally", job: "acolyte", range: 7,
          sp: lv => 24 + lv * 4, desc: lv => `Bless a target: STR, DEX and INT +${lv} for ${60 + lv * 20}s. Curses spirits (slower).` },
  lemparan_gerobak: { name: "Lemparan Gerobak", en: "Cart Revolution", icon: "🛒", max: 10, target: false, job: "merchant",
          sp: () => 12, desc: lv => `Spin with your cart: ${150 + 50 * lv}% damage to every monster nearby.` },
};

// base / job EXP needed to reach the next level
export const baseExpNeed = lv => Math.round(12 * Math.pow(lv, 1.95));
export const jobExpNeed = lv => Math.round(10 * Math.pow(lv, 1.85));
export const JOB_MAX = 10;     // Pengangguran (Novice)
export const JOB1_MAX = 50;    // first jobs

// first jobs, chosen at Guru Silat at Job Lv 10
export const JOBS = {
  novice:   { name: "Pengangguran", en: "Novice", hpMul: 1, spMul: 1, range: 1.5, style: "novice",
              look: { shirt: "#e9e4d8", pants: "#4a5a78", hat: null } },
  swordsman: { name: "Pendekar", en: "Swordsman", hpMul: 1.5, spMul: 0.8, range: 1.6, style: "melee", weapon: "pedang", skill: "tebasan_kilat",
              look: { shirt: "#1d1d1d", pants: "#1d1d1d", sash: "#b8322a" },
              desc: "Silat sword fighter. High HP, 3-hit sword combo." },
  mage:    { name: "Pawang", en: "Mage", hpMul: 0.8, spMul: 2, range: 6, style: "magic", weapon: "tongkat_sihir", skill: "bola_api",
              look: { shirt: "#4b2a6b", pants: "#3a2052", sash: "#d8b04a", robe: "#3a2052" },
              desc: "Spirit caster. Fires orbs from range, big magic damage." },
  archer:  { name: "Pemanah", en: "Archer", hpMul: 1.1, spMul: 1, range: 9, style: "bow", weapon: "busur", skill: "panah_ganda",
              look: { shirt: "#3f6b35", pants: "#5a4632" },
              desc: "Bamboo-bow hunter. Shoots from far away." },
  thief:   { name: "Maling", en: "Thief", hpMul: 1.15, spMul: 0.9, range: 1.5, style: "twin", weapon: "pisau_kembar", skill: "rampas",
              look: { shirt: "#263247", pants: "#1b2333" },
              desc: "Fast twin-blade thief. Hits twice, dodges a lot." },
  acolyte:    { name: "Pertapa", en: "Acolyte", hpMul: 1.1, spMul: 1.6, range: 1.7, style: "staff", weapon: "tongkat_kayu", skill: "penyembuhan",
              look: { shirt: "#f2efe6", pants: "#d9d3c2", hat: null, sash: "#2f8f5a", robe: "#e9e3d2" },
              desc: "Healer with a staff. Heals and blesses." },
  merchant: { name: "Makelar", en: "Merchant", hpMul: 1.3, spMul: 1, range: 1.7, style: "heavy", weapon: "kapak", skill: "lemparan_gerobak",
              look: { shirt: "#9a5a2a", pants: "#3a2a1f", cart: true },
              desc: "Trader with an axe and a cart. Heavy hits, area spin." },
};

// second jobs join the table (tier 2), with their skills
for (const [id, J] of Object.entries(JOBS2)) JOBS[id] = { ...J, tier: 2 };
// a 2nd job can use everything its 1st job can (the old starter gear, e.g. the Archer's Bamboo Bow for the Hunter)
for (const it of Object.values(ITEMS)) if (Array.isArray(it.jobs))
  for (const [id, J] of Object.entries(JOBS2)) if (it.jobs.includes(J.from) && !it.jobs.includes(id)) it.jobs.push(id);
for (const [id, J] of Object.entries(JOBS)) { if (!J.tier) J.tier = id === "novice" ? 0 : 1; if (JOB1_BONUS[id]) J.bonus = JOB1_BONUS[id]; if (STYLE_BY_1[id]) J.styleBy = STYLE_BY_1[id]; }
Object.assign(SKILLS, SKILLS2, SKILLS3);
const DESC_ID = {
  swordsman: "Petarung pedang silat. HP tinggi, kombo pedang 3 pukulan", mage: "Pemanggil roh. Menembak bola sihir dari jauh, kerusakan sihir besar",
  archer: "Pemburu busur bambu. Menembak dari jauh", thief: "Pencuri pisau kembar yang cepat. Menyerang dua kali, sering menghindar",
  acolyte: "Penyembuh bertongkat. Menyembuhkan dan memberi berkah", merchant: "Pedagang dengan kapak dan gerobak. Pukulan berat, putaran area",
  assassin: "Pembunuh yang meledak-ledak dengan cakar atau pisau kembar. Racun dan kecepatan kilat", rogue: "Penyamun licik: tikam dari belakang, curi koin, lucuti senjata musuh",
  hero: "Jagoan kampung dengan tombak atau golok besar. Serangan area besar", knight: "Pembawa perisai suci. Membuat pingsan dengan perisai, menyerang dengan cahaya",
  hunter: "Pemburu dengan elang, jebakan dan jangkauan jauh", bard: "Pengelana pemusik. Lagunya memperkuat seluruh party",
  blacksmith: "Pandai besi ulung. Menempa lebih baik, menghantam tanah", alchemist: "Peracik ramuan. Botol asam, botol api dan lemparan penyembuh",
  wizard: "Penguasa unsur: hujan meteor, badai salju dan petir berantai", seer: "Peramal yang melempar kartu dan memberkati senjata dengan unsur",
  priest: "Penyembuh utama: lingkar penyembuh, perisai cahaya, mengusir roh", monk: "Petarung silat tangan kosong. Kombo berantai dan pukulan tenaga dalam",
};
for (const [id, d] of Object.entries(DESC_ID)) if (JOBS[id]?.desc) JOBS[id].desc = `${d}. (${JOBS[id].desc})`;
export { PETS, INTIMACY, TRIALS1, TRIALS2, HERB_QUIZ };

// Pak Kades's quest chain, area by area. [id, monster, count, needs]
const QUEST_CHAIN = [
  ["ayam", "anak_ayam", 8, null], ["katak", "katak_sawah", 8, "ayam"], ["tikus", "tikus_sawah", 10, "katak"],
  ["kambing", "kambing_ngamuk", 8, "tikus"], ["kerbau", "kerbau", 5, "kambing"],
  ["copet", "copet", 10, "kerbau"], ["preman", "preman_pasar", 12, "copet"], ["bos_terminal", "bos_preman_terminal", 1, "preman"],
  ["tuyul", "tuyul", 15, "preman"], ["babi", "babi_hutan", 10, "preman"], ["kepiting", "kepiting_pantai", 12, "preman"],
  ["kuntilanak", "kuntilanak", 12, "tuyul"], ["ratu_kunti", "ratu_kuntilanak", 1, "kuntilanak"],
  ["buaya", "buaya_muara", 8, "kepiting"], ["orangutan", "orangutan", 10, "buaya"], ["kasuari", "kasuari", 8, "orangutan"],
  ["golem", "golem_batu_belerang", 6, "kasuari"], ["garuda", "garuda", 1, "golem"], ["antaboga", "naga_antaboga", 1, "garuda"],
];
const potion = lv => (lv < 15 ? "jamu_merah" : lv < 35 ? "jamu_oranye" : lv < 60 ? "jamu_kuning" : "jamu_putih");
const where = m => (m.area.startsWith("Dgn: ") ? `dungeon ${m.area.slice(5)}` : m.area);
export const QUESTS = {};
for (const [id, mon, count, needs] of QUEST_CHAIN) {
  const m = MONSTERS[mon];
  if (!m) continue;
  const boss = m.boss || m.mini;
  QUESTS[id] = {
    name: boss ? `Tantangan: ${m.name}` : `Buru ${m.name}`, en: boss ? `Challenge: ${m.en}` : `Hunt: ${m.en}`, giver: "Pak Kades", needs,
    target: mon, count,
    reward: { zeny: Math.round(m.lv * count * (boss ? 60 : 12) + 100), exp: Math.round(m.exp * count * (boss ? 0.5 : 1.3)),
              jexp: Math.round(m.jexp * count * (boss ? 0.5 : 1.3)), items: [[potion(m.lv), boss ? 10 : 5]] },
    text: `Kalahkan ${count} ${m.name} (Lv ${m.lv}) di ${where(m)}.\n(Defeat ${count} ${m.en} in ${where(m)}.)`,
  };
}


// Job ids were renamed to English (Dec 2026). Old saves still carry the Indonesian ids.
export const OLD_JOB_IDS = { pemburu2: "hunter", tabib2: "priest", pendekar: "swordsman", maling: "thief", pemburu: "archer",
  saudagar: "merchant", dukun: "mage", tabib: "acolyte", jawara: "hero", ksatria: "knight", jagal: "assassin", penyamun: "rogue",
  pengelana: "bard", juragan: "blacksmith", apoteker: "alchemist", penyihir: "wizard", peramal: "seer", pesilat: "monk" };
export function migrateSave(s) {
  if (!s || typeof s !== "object") return s;
  let j = JSON.stringify(s);
  for (const [a, b] of Object.entries(OLD_JOB_IDS))
    j = j.replace(new RegExp(`"${a}"`, "g"), `"${b}"`).replace(new RegExp(`"hat_${a}(?=[@"])`, "g"), `"hat_${b}`);
  return JSON.parse(j);
}

// proper English names for items whose English field held their type or description (the shared list in item_en.js),
// a weapon type for the first weapons, and the English name of each weapon type
const EN_NAMES = {
  bulu_ayam: "Chicken Feather", jamu_merah: "Red Jamu", jamu_oranye: "Orange Jamu", jamu_kuning: "Yellow Jamu", jamu_putih: "White Jamu",
  jamu_putih_pekat: "Concentrated White Jamu", rendang_sakti: "Magic Rendang", jamu_ajaib: "Blue Jamu", jamu_ajaib_pekat: "Concentrated Blue Jamu",
  bandrek: "Bandrek (Ginger Drink)", jamu_pegal_linu: "Muscle Ache Jamu", jamu_hijau: "Green Jamu", balsem_macan: "Tiger Balm",
  jamu_tenaga_kuda: "Horse Power Jamu", kerupuk: "Crackers", wedang_jahe: "Hot Ginger Drink", daun_sirih_ajaib: "Magic Betel Leaf",
  bunga_melati: "Jasmine Flower", kertas_pindah: "Teleport Paper", tiket_pulang: "Return Ticket", tali_rafia: "Raffia Rope",
  ayam_panggang: "Roast Chicken", sandal_jepit_putus: "Broken Flip-Flop", botol_plastik: "Plastic Bottle", kaleng_bekas: "Empty Can",
  kulit_kerang: "Seashell", gigi_taring: "Fang", daun_kering: "Dry Leaf", kain_kafan_sobek: "Torn Shroud", batu_bata: "Brick",
  ban_bekas: "Old Tyre", galon_kosong: "Empty Water Jug", panci_penyok: "Dented Pot", arang: "Charcoal", tulang_belulang: "Old Bones",
  kayu_bakar: "Firewood", bijih_besi: "Iron Ore", batu_belerang: "Sulphur Stone", sisik_ikan: "Fish Scale", bulu_elang: "Eagle Feather",
  ekor_tuyul: "Tuyul Tail", zirah_baja_prajurit: "Soldier's Steel Armor", zirah_ksatria_majapahit: "Majapahit Knight Armor", zirah_sisik_buaya: "Crocodile Scale Armor",
};
for (const [id, en] of Object.entries(EN_NAMES)) if (ITEMS[id]) ITEMS[id].en = en;

import { ITEM_EN } from "./item_en.js";
const BASE_WTYPE = { keris: "Belati", pisau_kembar: "Belati", pedang: "Pedang", golok: "Pedang", golok_lava: "Pedang", busur: "Busur", tongkat_kayu: "Tongkat", tongkat_sihir: "Tongkat", kapak: "Kapak" };
const TYPE_WORDS = new Set(["armor", "shield", "garment", "shoes", "acc", "head", "weapon", "Belati", "Cakar", "Pedang", "Golok Besar", "Tombak", "Busur", "Kecapi", "Kapak", "Gada", "Palu", "Tongkat", "Kantong Kartu", "Knuckle"]);
for (const [id, it] of Object.entries(ITEMS)) {
  if (it.type === "weapon" && !it.wtype && BASE_WTYPE[id]) it.wtype = BASE_WTYPE[id];
  if (!it.en || TYPE_WORDS.has(it.en) || it.en === it.wtype) it.en = ITEM_EN[it.name] || it.name;   // names like Badik or Mandau stay as they are
  if (it.wtype) it.wtypeEn = ITEM_EN[it.wtype] || it.wtype;
}
