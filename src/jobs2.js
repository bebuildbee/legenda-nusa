// Second jobs, the extra first-job skills, the generic skill table, pets and job trials.
// Skills here are data: main.js runs them through one engine (kind = hit / bolt / area / buff / heal / passive).

const R = (a, b) => lv => a + b * lv;

// ---------------------------------------------------------------------
// second jobs. from = first job, styleBy = attack style per weapon type
// ---------------------------------------------------------------------
export const JOBS2 = {
  assassin:     { name: "Jagal", en: "Assassin", from: "thief", hpMul: 1.35, spMul: 1.1, range: 1.5, style: "claw", weapon: "cakar_besi",
               styleBy: { Belati: "twin" }, skill: "tebasan_senyap", bonus: { agi: 9, str: 6, dex: 5, luk: 3 },
               look: { shirt: "#2a1f33", pants: "#1a1420", sash: "#7a1f2a", mask: true },
               desc: "Burst assassin with claws or twin daggers. Poison and blinding speed." },
  rogue:  { name: "Penyamun", en: "Rogue", from: "thief", hpMul: 1.35, spMul: 1.1, range: 1.5, style: "twin", weapon: null,
               styleBy: { Pedang: "melee", Busur: "bow" }, skill: "tusuk_punggung", bonus: { agi: 6, dex: 7, str: 5, int: 2 },
               look: { shirt: "#3a2a1a", pants: "#2a2a2e", sash: "#b8322a" },
               desc: "Sly rogue: backstabs, steals coins and strips enemy gear." },
  hero:    { name: "Jawara", en: "Hero", from: "swordsman", hpMul: 1.85, spMul: 1.0, range: 1.9, style: "spear", weapon: null,
               styleBy: { "Golok Besar": "great" }, skill: "tusukan_tombak", bonus: { str: 9, vit: 5, agi: 5, dex: 3 },
               look: { shirt: "#1d1d1d", pants: "#2a2a2a", sash: "#e0b04a" },
               desc: "Village champion with spear or big golok. Huge area hits." },
  knight:   { name: "Ksatria", en: "Knight", from: "swordsman", hpMul: 1.9, spMul: 1.1, range: 1.7, style: "knight", weapon: null,
               styleBy: { Tombak: "spear" }, skill: "hantaman_tameng", bonus: { vit: 9, str: 5, int: 4, dex: 2 },
               look: { shirt: "#e8e4d8", pants: "#3a4a6a", sash: "#2f5aa0" },
               desc: "Holy shield-bearer. Stuns with the shield, smites with light." },
  hunter:  { name: "Pemburu", en: "Hunter", from: "archer", hpMul: 1.3, spMul: 1.1, range: 10, style: "bow", weapon: null,
               skill: "serangan_elang", bonus: { dex: 10, agi: 6, luk: 4 },
               look: { shirt: "#4a5a2a", pants: "#4a3a26" },
               desc: "Hunter with a hawk companion, traps and long range." },
  bard: { name: "Pengelana", en: "Bard", from: "archer", hpMul: 1.3, spMul: 1.3, range: 8, style: "lute", weapon: "kecapi_bambu",
               styleBy: { Busur: "bow" }, skill: "petikan_senar", bonus: { dex: 7, int: 5, agi: 5, vit: 3 },
               look: { shirt: "#7a2a5a", pants: "#3a2a4a", sash: "#e0b04a" },
               desc: "Wandering minstrel. Songs boost the whole party." },
  blacksmith:   { name: "Juragan", en: "Blacksmith", from: "merchant", hpMul: 1.6, spMul: 1.1, range: 1.8, style: "hammer", weapon: "palu_tukang",
               styleBy: { Kapak: "heavy", Gada: "heavy" }, skill: "pukulan_gempa", bonus: { str: 8, dex: 7, luk: 5 },
               look: { shirt: "#5a3a22", pants: "#2a2420", cart: true },
               desc: "Master smith. Refines gear better, smashes the ground." },
  alchemist:  { name: "Apoteker", en: "Alchemist", from: "merchant", hpMul: 1.55, spMul: 1.3, range: 1.8, style: "heavy", weapon: null,
               skill: "lempar_botol_asam", bonus: { int: 6, dex: 7, vit: 5, str: 2 },
               look: { shirt: "#2a5a4a", pants: "#2a3a30", cart: true },
               desc: "Potion brewer. Acid bottles, fire flasks and healing throws." },
  wizard:  { name: "Penyihir", en: "Wizard", from: "mage", hpMul: 0.95, spMul: 2.6, range: 7, style: "magic", weapon: null,
               skill: "hujan_meteor", bonus: { int: 10, dex: 7, agi: 3 },
               look: { shirt: "#2a2a6b", pants: "#1e1e52", sash: "#d8b04a", robe: "#1e1e52" },
               desc: "Master of the elements: meteors, blizzards and chain lightning." },
  seer:   { name: "Peramal", en: "Seer", from: "mage", hpMul: 1.0, spMul: 2.4, range: 6, style: "cards", weapon: "kantong_kain",
               styleBy: { Tongkat: "magic" }, skill: "berkah_api", bonus: { int: 8, dex: 6, vit: 4, agi: 2 },
               look: { shirt: "#5a2a4a", pants: "#3a1a30", sash: "#e0b04a", robe: "#3a1a30" },
               desc: "Fortune teller who throws cards and blesses weapons with elements." },
  priest:    { name: "Tabib", en: "Priest", from: "acolyte", hpMul: 1.45, spMul: 2.2, range: 1.7, style: "staff", weapon: null,
               skill: "lingkar_penyembuh", bonus: { int: 8, vit: 6, dex: 6 },
               look: { shirt: "#fbf8f0", pants: "#e0dacb", sash: "#d9b25a", robe: "#f4f0e4" },
               desc: "Main healer: healing circles, light shields, banishes spirits." },
  monk:   { name: "Pesilat", en: "Monk", from: "acolyte", hpMul: 1.6, spMul: 1.2, range: 1.5, style: "fist", weapon: "lilitan_kain",
               styleBy: { Gada: "staff" }, skill: "jurus_berantai", bonus: { str: 7, agi: 6, vit: 4, dex: 3 },
               look: { shirt: "#e8e0cc", pants: "#1d1d1d", sash: "#b8322a" },
               desc: "Silat fighter with fists. Chain combos and inner-power strikes." },
};
// job bonus stats of the first jobs, reached at max Job Lv (from the database)
export const JOB1_BONUS = {
  thief: { agi: 7, dex: 5, str: 3 }, swordsman: { str: 7, vit: 5, dex: 3 }, archer: { dex: 8, agi: 4, luk: 3 },
  merchant: { str: 5, dex: 5, luk: 5 }, mage: { int: 8, dex: 5, agi: 2 }, acolyte: { int: 6, vit: 5, dex: 4 },
};
export const STYLE_BY_1 = { swordsman: { Tombak: "spear", "Golok Besar": "great" }, thief: { Busur: "bow" }, merchant: { Gada: "heavy" } };

// ---------------------------------------------------------------------
// skills run by the generic engine
// kind: hit (single target, weapon), bolt (magic projectiles), area (at target or around you), buff, heal, passive
// ---------------------------------------------------------------------
const sk = (job, name, en, icon, max, o) => ({ job, name, en, icon, max, ...o });
export const SKILLS2 = {
  // ---- Pendekar basics (like RO's Swordsman) ----
  penguasaan_pedang: sk("swordsman", "Penguasaan Pedang", "Sword Mastery", "🗡️", 10, { kind: "passive", passive: true, weapon: ["Pedang", "Belati"],
                  bonus: lv => ({ atk: 4 * lv }), desc: lv => `With a one-handed sword or dagger: +${4 * lv} ATK.` }),
  penguasaan_golok: sk("swordsman", "Penguasaan Golok Besar", "Two-Handed Sword Mastery", "⚔️", 10, { kind: "passive", passive: true, weapon: ["Golok Besar"],
                  bonus: lv => ({ atk: 4 * lv }), desc: lv => `With a great golok (two-handed sword): +${4 * lv} ATK.` }),
  provokasi:    sk("swordsman", "Provokasi", "Provoke", "😤", 10, { kind: "provoke", target: true, range: 9, sp: lv => 3 + lv, anim: "thrust", color: "#ff6a3a",
                  desc: lv => `Taunt a monster for 30 s: it comes for you, takes +${3 * lv}% damage but hits ${2 + 3 * lv}% harder. SP ${3 + lv}.` }),
  kuda_kuda:    sk("swordsman", "Kuda-kuda Teguh", "Endure", "🧍", 10, { kind: "buff", target: false, sp: () => 10, dur: lv => 10 + 3 * lv,
                  buff: lv => ({ mdef: lv }), endure: true, anim: "pray", color: "#ffb03a",
                  desc: lv => `For ${10 + 3 * lv} s: hits don't stagger you and +${lv} MDEF. SP 10.` }),
  // ---- recovery passives (like RO's Increase HP / SP Recovery) ----
  napas_pendekar: sk("swordsman", "Napas Pendekar", "Increase HP Recovery", "❤️", 10, { kind: "passive", passive: true, regenHp: lv => lv,
                  desc: lv => `Standing still: +${lv * 5} HP + ${(lv * 0.2).toFixed(1)}% Max HP every 10 s (double when sitting). HP potions +${lv * 10}%.` }),
  semedi_batin:   sk("mage", "Semedi Batin", "Increase SP Recovery", "💙", 10, { kind: "passive", passive: true, regenSp: lv => lv,
                  desc: lv => `Standing still: +${lv * 3} SP + ${(lv * 0.2).toFixed(1)}% Max SP every 10 s (double when sitting). SP potions +${lv * 2}%.` }),
  doa_hening:     sk("acolyte", "Doa Hening", "Increase SP Recovery", "💙", 10, { kind: "passive", passive: true, regenSp: lv => lv,
                  desc: lv => `Standing still: +${lv * 3} SP + ${(lv * 0.2).toFixed(1)}% Max SP every 10 s (double when sitting). SP potions +${lv * 2}%.` }),
  // ---- extra first-job skills ----
  panah_es:     sk("mage", "Panah Es", "Cold Bolt", "❄️", 10, { kind: "bolt", target: true, range: 8, sp: R(10, 2), magic: true, element: "Water",
                  hits: lv => Math.min(5, Math.ceil(lv / 2)), mult: () => 1.0, color: "#9fe6ff", proj: "ice", slow: 3,
                  desc: lv => `${Math.min(5, Math.ceil(lv / 2))} ice bolts, each 100% MATK (Water). May slow the target.` }),
  panah_petir:  sk("mage", "Panah Petir", "Lightning Bolt", "⚡", 10, { kind: "bolt", target: true, range: 8, sp: R(10, 2), magic: true, element: "Wind",
                  hits: lv => Math.min(5, Math.ceil(lv / 2)), mult: () => 1.0, color: "#fff27a", proj: "lightning",
                  desc: lv => `${Math.min(5, Math.ceil(lv / 2))} lightning strikes, each 100% MATK (Wind).` }),
  hujan_panah:  sk("archer", "Hujan Panah", "Arrow Shower", "🌧️", 10, { kind: "area", at: "target", target: true, range: 9, radius: 2.6, sp: () => 15,
                  mult: R(0.8, 0.05), anim: "draw", fx: "arrows", color: "#e0d0a0", desc: lv => `Arrows rain on a 3x3 area: ${80 + 5 * lv}% damage each.` }),
  pisau_racun:  sk("thief", "Pisau Racun", "Envenom", "🧪", 10, { kind: "hit", target: true, range: 1.7, sp: () => 12, mult: R(1.0, 0.15), element: "Poison",
                  anim: "doublestab", color: "#8aff6a", slow: 4, desc: lv => `Poisoned stab: ${100 + 15 * lv}% damage (Poison). The target is slowed.` }),
  ledakan_tenaga: sk("swordsman", "Ledakan Tenaga", "Magnum Break", "💥", 10, { kind: "area", at: "self", target: false, radius: 3.2, sp: () => 30,
                  mult: R(1.0, 0.2), element: "Fire", anim: "heavy", fx: "fireburst", color: "#ff8a3d", desc: lv => `Fire burst around you: ${100 + 20 * lv}% damage (Fire).` }),
  akar_penjerat: sk("acolyte", "Akar Penjerat", "Entangling Roots", "🌿", 10, { kind: "hit", target: true, range: 7, sp: R(13, 2), magic: true, mult: () => 0.4,
                  element: "Earth", anim: "thrust", color: "#6dbf4a", slow: lv => 3 + lv, fx: "roots", desc: lv => `Roots grab the target: slowed for ${3 + lv}s.` }),

  lempar_barang: sk("merchant", "Lempar Barang", "Item Toss", "🎒", 5, { kind: "hit", target: true, range: 7, sp: R(2, 1), throwItem: true, mult: R(0.6, 0.2),
                  desc: lv => `Throw a completely random unequipped item from your inventory at the target: junk or valuables alike, it is gone. Every item is ammo: damage = (item weight x 10 + ATK) x ${(60 + 20 * lv)}%. Equipped gear and pet eggs are never thrown.` }),
  // ---- Jagal ----
  tebasan_senyap: sk("assassin", "Tebasan Senyap", "Sonic Blow", "🌀", 10, { kind: "hit", target: true, range: 1.8, sp: R(14, 2), hits: () => 8,
                  mult: R(0.32, 0.05), anim: "clawflurry", color: "#d070ff", stun: lv => (lv >= 5 ? 1.5 : 0),
                  desc: lv => `8 blinding hits, each ${32 + 5 * lv}% damage.${lv >= 5 ? " Stuns." : ""}` }),
  racun_pekat:  sk("assassin", "Racun Pekat", "Enchant Poison", "☠️", 10, { kind: "buff", target: false, sp: () => 20, dur: R(30, 15),
                  buff: lv => ({ weaponElem: "Poison", atkPct: 5 + lv }), anim: "pray", color: "#8aff6a",
                  desc: lv => `Weapon becomes Poison, +${5 + lv}% ATK for ${30 + 15 * lv}s.` }),
  naluri_pembunuh: sk("assassin", "Naluri Pembunuh", "Katar Mastery", "🗡️", 10, { kind: "passive", passive: true,
                  bonus: lv => ({ crit: lv, atk: 3 * lv }), weapon: ["Cakar"], desc: lv => `With claws: +${lv}% crit, +${3 * lv} ATK.` }),
  // ---- Penyamun ----
  tusuk_punggung: sk("rogue", "Tusuk Punggung", "Back Stab", "🔪", 10, { kind: "hit", target: true, range: 1.7, sp: () => 16, mult: R(3.0, 0.4),
                  neverMiss: true, anim: "dash", dash: true, color: "#ffffff", desc: lv => `Slip behind and stab: ${300 + 40 * lv}% damage. Never misses.` }),
  jambret_koin: sk("rogue", "Jambret Koin", "Mug", "💰", 10, { kind: "hit", target: true, range: 1.7, sp: () => 15, mult: () => 0.6,
                  anim: "dash", dash: true, steal: "zeny", color: "#ffd86b", desc: lv => `Snatch coins: ${lv * 10}% chance to steal Ruple (Lv x 10 x monster level).` }),
  lucuti_senjata: sk("rogue", "Lucuti Senjata", "Strip Weapon", "🚫", 5, { kind: "hit", target: true, range: 1.7, sp: R(15, 2), mult: () => 0.3,
                  anim: "doublestab", weaken: lv => 15 + 5 * lv, color: "#c0c6ce", desc: lv => `Knock the weapon away: target ATK -${15 + 5 * lv}% for 20s.` }),
  // ---- Jawara ----
  tusukan_tombak: sk("hero", "Tusukan Tombak", "Pierce", "🔱", 10, { kind: "hit", target: true, range: 2.4, sp: () => 7, mult: R(1.1, 0.1),
                  hits: (lv, m) => (m?.def.size === "Large" ? 3 : m?.def.size === "Medium" ? 2 : 1), anim: "spearthrust", color: "#ffffff",
                  desc: lv => `Spear thrust: ${110 + 10 * lv}% damage, 2 hits on Medium and 3 on Large monsters.` }),
  tebasan_badai: sk("hero", "Tebasan Badai", "Bowling Bash", "🌪️", 10, { kind: "area", at: "target", target: true, range: 2.4, radius: 3.0, sp: R(12, 1),
                  mult: R(1.4, 0.4), anim: "heavy", fx: "whirl", color: "#cfe6ff", desc: lv => `Storm swing: ${140 + 40 * lv}% damage to everything around the target.` }),
  lemparan_tombak: sk("hero", "Lemparan Tombak", "Spear Boomerang", "🎯", 5, { kind: "bolt", target: true, range: 9, sp: () => 10, mult: R(1.5, 0.5),
                  hits: () => 1, proj: "spear", color: "#cfd6dd", anim: "spearthrust", desc: lv => `Throw your spear: ${150 + 50 * lv}% damage at range.` }),
  amukan_golok: sk("hero", "Amukan Golok", "Two-Hand Quicken", "⚔️", 10, { kind: "buff", target: false, sp: R(13, 1), dur: R(30, 30),
                  buff: lv => ({ aspd: 10 + 2 * lv, crit: 2 }), anim: "pray", color: "#ff6a3d", desc: lv => `Attack speed +${10 + 2 * lv}% for ${30 + 30 * lv}s.` }),
  // ---- Ksatria ----
  hantaman_tameng: sk("knight", "Hantaman Tameng", "Shield Charge", "🛡️", 5, { kind: "hit", target: true, range: 1.8, sp: () => 10, mult: R(1.2, 0.2),
                  stun: lv => 1 + lv * 0.4, anim: "shieldbash", color: "#ffe9a0", desc: lv => `Bash with your shield: ${120 + 20 * lv}% damage, stun ${(1 + lv * 0.4).toFixed(1)}s.` }),
  tombak_cahaya: sk("knight", "Tombak Cahaya", "Holy Cross", "✝️", 10, { kind: "area", at: "target", target: true, range: 2.2, radius: 2.2, sp: R(10, 1),
                  mult: R(1.4, 0.35), element: "Holy", anim: "slash1", fx: "holy", color: "#fff2a0", desc: lv => `Holy cross: ${140 + 35 * lv}% damage (Holy) around the target.` }),
  iman_teguh:   sk("knight", "Iman Teguh", "Faith", "🙏", 10, { kind: "passive", passive: true, bonus: lv => ({ hp: 120 * lv, resist: { Holy: 5 * lv } }),
                  desc: lv => `+${120 * lv} max HP and Holy resistance.` }),
  tameng_baja:  sk("knight", "Tameng Baja", "Auto Guard", "🧱", 10, { kind: "buff", target: false, sp: R(10, 2), dur: () => 300,
                  buff: lv => ({ def: 2 * lv, block: 4 + 3 * lv }), anim: "pray", color: "#bcd0ff", desc: lv => `For 5 min: +${2 * lv} DEF, ${4 + 3 * lv}% chance to block a hit.` }),
  // ---- Pemburu (Hunter) ----
  serangan_elang: sk("hunter", "Serangan Elang", "Blitz Beat", "🦅", 5, { kind: "area", at: "target", target: true, range: 10, radius: 1.8, sp: R(7, 3),
                  mult: R(0.8, 0.3), magic: false, hits: lv => lv, fx: "falcon", anim: "draw", color: "#c9a35a", proc: lv => 1 + lv,
                  desc: lv => `Your hawk dives ${lv} times: ${80 + 30 * lv}% damage each around the target. Also strikes on its own on ${1 + lv}% of your shots.` }),
  ranjau_darat: sk("hunter", "Ranjau Darat", "Land Mine", "💣", 5, { kind: "area", at: "target", target: true, range: 8, radius: 2.0, sp: () => 10,
                  mult: R(1.2, 0.4), element: "Earth", delay: 0.9, fx: "mine", stun: () => 2, anim: "draw", color: "#c9a35a",
                  desc: lv => `A mine bursts under the target: ${120 + 40 * lv}% damage (Earth), stun 2s.` }),
  jebakan_beku: sk("hunter", "Jebakan Beku", "Freezing Trap", "🧊", 5, { kind: "area", at: "target", target: true, range: 8, radius: 2.0, sp: () => 10,
                  mult: R(0.8, 0.3), element: "Water", delay: 0.9, fx: "ice", stun: lv => 2 + lv * 0.5, anim: "draw", color: "#9fe6ff",
                  desc: lv => `A trap freezes everything near the target for ${(2 + lv * 0.5).toFixed(1)}s.` }),
  // ---- Pengelana ----
  petikan_senar: sk("bard", "Petikan Senar", "Melody Strike", "🎵", 5, { kind: "bolt", target: true, range: 8, sp: R(1, 1), mult: R(1.5, 0.5),
                  hits: () => 1, proj: "note", color: "#ff9ad8", anim: "strum", desc: lv => `A sharp note: ${150 + 50 * lv}% damage at range.` }),
  lagu_semangat: sk("bard", "Lagu Semangat", "Song of Haste", "🎶", 10, { kind: "buff", party: true, target: false, sp: R(32, 3), dur: () => 120,
                  buff: lv => ({ aspd: 5 + 2 * lv }), anim: "strum", color: "#ffd86b", desc: lv => `Party attack speed +${5 + 2 * lv}% for 2 min.` }),
  lagu_mujur:   sk("bard", "Lagu Mujur", "Song of Luck", "🍀", 10, { kind: "buff", party: true, target: false, sp: R(38, 2), dur: () => 120,
                  buff: lv => ({ crit: 2 + lv, luk: Math.ceil(lv / 2) }), anim: "strum", color: "#7dff7a", desc: lv => `Party crit +${2 + lv}%, LUK +${Math.ceil(lv / 2)} for 2 min.` }),
  lagu_tabah:   sk("bard", "Lagu Tabah", "Song of Vigor", "💗", 10, { kind: "buff", party: true, target: false, sp: R(38, 2), dur: () => 120,
                  buff: lv => ({ hpPct: 5 + 2 * lv }), anim: "strum", color: "#ff6a8a", desc: lv => `Party max HP +${5 + 2 * lv}% for 2 min.` }),
  senandung_sumbang: sk("bard", "Senandung Sumbang", "Dissonance", "📢", 5, { kind: "area", at: "self", target: false, radius: 4, sp: R(16, 2),
                  mult: R(0.6, 0.25), magic: true, hits: () => 3, anim: "strum", fx: "notes", color: "#ff9ad8", desc: lv => `Off-key song: 3 waves of ${60 + 25 * lv}% MATK to everything near you.` }),
  // ---- Juragan ----
  pukulan_gempa: sk("blacksmith", "Pukulan Gempa", "Hammerfall", "🔨", 5, { kind: "area", at: "target", target: true, range: 2.2, radius: 3.0, sp: () => 10,
                  mult: R(0.8, 0.2), stun: lv => 1.5 + lv * 0.3, anim: "hammer", fx: "quake", color: "#d8c7a2", desc: lv => `Smash the ground: ${80 + 20 * lv}% damage and stun around the target.` }),
  tenaga_penuh: sk("blacksmith", "Tenaga Penuh", "Power Thrust", "💪", 5, { kind: "buff", party: true, target: false, sp: R(16, 2), dur: () => 180,
                  buff: lv => ({ atkPct: 5 * lv }), anim: "pray", color: "#ff8a3d", desc: lv => `Party ATK +${5 * lv}% for 3 min.` }),
  penguasaan_palu: sk("blacksmith", "Penguasaan Palu", "Hammer Mastery", "⚒️", 5, { kind: "passive", passive: true, bonus: lv => ({ atk: 4 * lv }),
                  weapon: ["Palu", "Kapak", "Gada"], desc: lv => `+${4 * lv} ATK with hammers, axes and clubs. +${lv}% refine success when you refine.` }),
  // ---- Apoteker ----
  lempar_botol_asam: sk("alchemist", "Lempar Botol Asam", "Acid Terror", "🧴", 5, { kind: "bolt", target: true, range: 7, sp: () => 15, mult: R(1.6, 0.5),
                  hits: () => 1, proj: "potion", color: "#9aff4a", ignoreDef: true, anim: "throw", desc: lv => `Acid bottle: ${160 + 50 * lv}% damage, ignores DEF.` }),
  botol_api:    sk("alchemist", "Botol Api", "Demonstration", "🔥", 5, { kind: "area", at: "target", target: true, range: 7, radius: 2.2, sp: () => 10,
                  mult: R(0.5, 0.15), hits: () => 4, element: "Fire", fx: "fireburst", anim: "throw", color: "#ff8a3d", tick: 0.6,
                  desc: lv => `Burning ground: 4 ticks of ${50 + 15 * lv}% damage (Fire).` }),
  lempar_ramuan: sk("alchemist", "Lempar Ramuan", "Potion Pitcher", "🍶", 5, { kind: "heal", target: "ally", range: 8, sp: () => 1, amount: lv => 80 + 70 * lv,
                  anim: "throw", color: "#ff6a6a", desc: lv => `Throw a potion to heal a target for ${80 + 70 * lv} HP.` }),
  penguasaan_kapak: sk("alchemist", "Penguasaan Kapak", "Axe Mastery", "🪓", 10, { kind: "passive", passive: true, bonus: lv => ({ atk: 3 * lv }),
                  weapon: ["Kapak"], desc: lv => `+${3 * lv} ATK with axes.` }),
  // ---- Penyihir ----
  hujan_meteor: sk("wizard", "Hujan Meteor", "Meteor Storm", "☄️", 10, { kind: "area", at: "target", target: true, range: 9, radius: 3.0, sp: R(18, 4),
                  mult: R(1.0, 0.15), magic: true, element: "Fire", hits: lv => 2 + Math.floor(lv / 3), fx: "meteor", cast: 1.2, color: "#ff8a3d",
                  stun: lv => (lv >= 5 ? 1 : 0), desc: lv => `${2 + Math.floor(lv / 3)} meteors fall: ${100 + 15 * lv}% MATK each (Fire).` }),
  badai_salju:  sk("wizard", "Badai Salju", "Storm Gust", "🌨️", 10, { kind: "area", at: "target", target: true, range: 9, radius: 3.6, sp: () => 60,
                  mult: R(0.8, 0.12), magic: true, element: "Water", hits: () => 4, tick: 0.45, fx: "blizzard", cast: 1.4, color: "#bfefff", slow: () => 5,
                  desc: lv => `Blizzard: 4 waves of ${80 + 12 * lv}% MATK (Water) and slow.` }),
  petir_berantai: sk("wizard", "Petir Berantai", "Jupitel Thunder", "🌩️", 10, { kind: "bolt", target: true, range: 8, sp: R(18, 3), magic: true,
                  element: "Wind", hits: lv => 2 + Math.ceil(lv / 2), mult: () => 0.9, proj: "lightning", color: "#fff27a",
                  desc: lv => `${2 + Math.ceil(lv / 2)} lightning balls, each 90% MATK (Wind).` }),
  duri_bumi:    sk("wizard", "Duri Bumi", "Heaven's Drive", "⛰️", 5, { kind: "area", at: "target", target: true, range: 9, radius: 2.8, sp: R(24, 4),
                  mult: R(1.0, 0.25), magic: true, element: "Earth", fx: "spikes", cast: 0.8, color: "#b8925a", desc: lv => `Earth spikes: ${100 + 25 * lv}% MATK (Earth) in an area.` }),
  // ---- Peramal ----
  berkah_api:   sk("seer", "Berkah Api", "Flame Launcher", "🔥", 5, { kind: "buff", target: "ally", range: 7, sp: () => 40, dur: R(60, 60),
                  buff: lv => ({ weaponElem: "Fire", atkPct: 2 * lv }), anim: "bless", color: "#ff8a3d", desc: lv => `Target's weapon becomes Fire for ${60 + 60 * lv}s.` }),
  berkah_air:   sk("seer", "Berkah Air", "Frost Weapon", "💧", 5, { kind: "buff", target: "ally", range: 7, sp: () => 40, dur: R(60, 60),
                  buff: lv => ({ weaponElem: "Water", atkPct: 2 * lv }), anim: "bless", color: "#6ac8ff", desc: lv => `Target's weapon becomes Water for ${60 + 60 * lv}s.` }),
  berkah_angin: sk("seer", "Berkah Angin", "Lightning Loader", "🌬️", 5, { kind: "buff", target: "ally", range: 7, sp: () => 40, dur: R(60, 60),
                  buff: lv => ({ weaponElem: "Wind", atkPct: 2 * lv }), anim: "bless", color: "#fff27a", desc: lv => `Target's weapon becomes Wind for ${60 + 60 * lv}s.` }),
  berkah_tanah: sk("seer", "Berkah Tanah", "Seismic Weapon", "🪨", 5, { kind: "buff", target: "ally", range: 7, sp: () => 40, dur: R(60, 60),
                  buff: lv => ({ weaponElem: "Earth", atkPct: 2 * lv }), anim: "bless", color: "#b8925a", desc: lv => `Target's weapon becomes Earth for ${60 + 60 * lv}s.` }),
  penguasaan_kartu: sk("seer", "Penguasaan Kartu", "Card Mastery", "🃏", 10, { kind: "passive", passive: true, bonus: lv => ({ atk: 3 * lv, matk: 2 * lv }),
                  weapon: ["Kantong Kartu"], desc: lv => `+${3 * lv} ATK and +${2 * lv} MATK with a card pouch. Normal attacks throw cards.` }),
  // ---- Tabib (Priest) ----
  lingkar_penyembuh: sk("priest", "Lingkar Penyembuh", "Sanctuary", "⭕", 10, { kind: "heal", target: false, area: true, radius: 5, sp: R(13, 3),
                  amount: lv => 60 + 40 * lv, anim: "pray", color: "#6dff8a", desc: lv => `Heal yourself and your party nearby for ${60 + 40 * lv} HP. Burns spirits.` }),
  selubung_cahaya: sk("priest", "Selubung Cahaya", "Kyrie Eleison", "🔆", 10, { kind: "buff", target: "ally", range: 7, sp: R(18, 2), dur: () => 120,
                  buff: lv => ({ shield: 100 + 60 * lv }), anim: "bless", color: "#fff6a8", desc: lv => `A light shield that absorbs ${100 + 60 * lv} damage (2 min).` }),
  usir_arwah:   sk("priest", "Usir Arwah", "Turn Undead", "👻", 10, { kind: "hit", target: true, range: 7, sp: () => 20, magic: true, element: "Holy",
                  mult: R(1.0, 0.2), banish: lv => 2 * lv, anim: "bless", fx: "holy", color: "#fff6a8",
                  desc: lv => `Holy light: ${100 + 20 * lv}% MATK (Holy). ${2 * lv}% chance to banish a spirit or undead at once (not bosses).` }),
  penguasaan_gada: sk("priest", "Penguasaan Gada", "Mace Mastery", "🏏", 10, { kind: "passive", passive: true, bonus: lv => ({ atk: 3 * lv }),
                  weapon: ["Gada"], desc: lv => `+${3 * lv} ATK with clubs.` }),
  // ---- Pesilat ----
  jurus_berantai: sk("monk", "Jurus Berantai", "Chain Combo", "👊", 5, { kind: "hit", target: true, range: 1.6, sp: R(10, 1), hits: () => 4,
                  mult: R(0.6, 0.15), anim: "punch3", color: "#ffe066", desc: lv => `4-hit combo, each ${60 + 15 * lv}% damage.` }),
  sentilan_tenaga: sk("monk", "Sentilan Tenaga Dalam", "Finger Offensive", "✨", 5, { kind: "bolt", target: true, range: 7, sp: () => 10, mult: R(1.0, 0.3),
                  hits: lv => lv, proj: "orb", color: "#ffe066", anim: "thrust", desc: lv => `Flick ${lv} inner-power orbs, each ${100 + 30 * lv}% damage.` }),
  pukulan_tiga_rangkai: sk("monk", "Pukulan Tiga Rangkai", "Triple Attack", "🥋", 10, { kind: "passive", passive: true, proc: lv => 3 + lv * 1.5,
                  bonus: () => ({}), desc: lv => `${(3 + lv * 1.5).toFixed(1)}% chance a normal attack becomes a 3-hit combo.` }),
  langkah_silat: sk("monk", "Langkah Silat", "Dodge", "🦶", 10, { kind: "passive", passive: true, bonus: lv => ({ flee: lv + Math.floor(lv / 2) }),
                  desc: lv => `+${lv + Math.floor(lv / 2)} FLEE.` }),
};

// ---------------------------------------------------------------------
// pets: which monsters can be tamed, with what, what they eat, what they give
// ---------------------------------------------------------------------
export const PETS = {
  anak_ayam:     { tame: "jagung_pipil", food: "pakan_biji", bonus: { luk: 1 }, txt: "+1 LUK" },
  katak_sawah:   { tame: "jangkrik_kering", food: "pakan_biji", bonus: { hpPct: 3 }, txt: "+3% max HP" },
  bebek_sawah:   { tame: "keong_rebus", food: "pakan_biji", bonus: { vit: 1 }, txt: "+1 VIT" },
  kambing_ngamuk:{ tame: "rumput_gajah", food: "sayur_segar", bonus: { vit: 1, hpPct: 2 }, txt: "+1 VIT, +2% max HP" },
  merpati_kota:  { tame: "remah_roti", food: "pakan_biji", bonus: { dex: 1 }, txt: "+1 DEX" },
  kucing_garong: { tame: "ikan_pindang", food: "ikan_asin", bonus: { agi: 1, flee: 2 }, txt: "+1 AGI, +2 FLEE" },
  anjing_liar:   { tame: "tulang_sapi", food: "daging_segar", bonus: { str: 1, atk: 3 }, txt: "+1 STR, +3 ATK" },
  musang:        { tame: "kopi_ceri", food: "pakan_buah", bonus: { luk: 1, agi: 1 }, txt: "+1 LUK, +1 AGI" },
  kancil:        { tame: "timun_suri", food: "sayur_segar", bonus: { agi: 2 }, txt: "+2 AGI" },
  lutung:        { tame: "pisang_raja", food: "pakan_buah", bonus: { dex: 1, agi: 1 }, txt: "+1 DEX, +1 AGI" },
  burung_hantu:  { tame: "tikus_mainan", food: "daging_segar", bonus: { int: 2 }, txt: "+2 INT" },
  penyu:         { tame: "rumput_laut", food: "sayur_segar", bonus: { vit: 1, hpPct: 4 }, txt: "+1 VIT, +4% max HP" },
  tuyul:         { tame: "kelereng", food: "sesajen", bonus: { luk: 2, dropPct: 3 }, txt: "+2 LUK, +3% drop rate" },
  bekantan:      { tame: "buah_kedondong", food: "pakan_buah", bonus: { str: 1, vit: 1 }, txt: "+1 STR, +1 VIT" },
  kuskus:        { tame: "daun_eukaliptus", food: "pakan_buah", bonus: { int: 1, sp: 20 }, txt: "+1 INT, +20 max SP" },
  kasuari:       { tame: "buah_merah", food: "pakan_buah", bonus: { agi: 2, str: 1 }, txt: "+2 AGI, +1 STR" },
};
export const INTIMACY = [[0, "Liar", "Wild"], [100, "Asing", "Shy"], [300, "Kenal", "Neutral"], [600, "Akrab", "Cordial"], [900, "Setia", "Loyal"]];

// ---------------------------------------------------------------------
// job change trials. first jobs: Guru Silat. second jobs: masters in the Balai Kota.
// task kinds: kill (monster, n, minutes?), steal (map, n), spots (n spots, seconds), quiz (set), dummies, heal (villagers), spar, sell (value), sneak
// ---------------------------------------------------------------------
export const TRIALS1 = {
  swordsman: { bring: [], tasks: [{ kind: "kill", mon: "kambing_ngamuk", n: 6 }], text: "Seorang Pendekar tidak gentar. Kalahkan 6 Kambing Ngamuk di sawah." },
  thief:   { bring: [], tasks: [{ kind: "kill", mon: "tikus_sawah", n: 12, min: 6 }], text: "Maling harus cepat. Kalahkan 12 Tikus Sawah dalam 6 menit." },
  archer:  { bring: [], tasks: [{ kind: "kill", mon: "capung", n: 10 }], text: "Pemanah membidik yang terbang. Jatuhkan 10 Capung di sawah." },
  merchant: { bring: [["bulu_ayam", 5], ["botol_plastik", 3]], tasks: [{ kind: "sell", value: 300 }], text: "Makelar paham harga. Bawa 5 Bulu Ayam dan 3 Botol Plastik, lalu jual barang senilai 300 Ruple ke toko." },
  mage:    { bring: [], tasks: [{ kind: "quiz", set: "element", n: 3 }], text: "Pawang membaca alam. Jawab 3 pertanyaan tentang unsur." },
  acolyte:    { bring: [["daun_kering", 3]], tasks: [{ kind: "spots", n: 3, sec: 10, map: "kota" }], text: "Pertapa berdoa di tempat suci. Bawa 3 Daun Kering, lalu semedi 10 detik di 3 tanda bercahaya di kota." },
};
export const TRIALS2 = {
  assassin:     { master: "Ki Bayang", bring: [["ekor_tuyul", 10], ["gigi_taring", 5]], tasks: [{ kind: "kill", mon: "copet", n: 15, min: 10 }], reward: [["hat_assassin", 1], ["jamu_oranye", 5]] },
  rogue:  { master: "Bang Licin", bring: [], tasks: [{ kind: "steal", map: "pasar", n: 5 }, { kind: "sneak" }], reward: [["hat_rogue", 1], ["jamu_oranye", 5]] },
  hero:    { master: "Abah Golok", bring: [["kayu_bakar", 20], ["bijih_besi", 10]], tasks: [{ kind: "kill", mon: "preman_pasar", n: 20 }], reward: [["hat_hero", 1], ["jamu_oranye", 5]] },
  knight:   { master: "Pak Panji", bring: [["batu_bata", 10], ["bijih_besi", 5]], tasks: [{ kind: "kill", mon: "mata_elang", n: 1 }], reward: [["hat_knight", 1], ["tameng_rotan", 1]] },
  hunter:  { master: "Pak Rimbo", bring: [["bulu_elang", 10], ["kayu_bakar", 10]], tasks: [{ kind: "kill", mon: "babi_hutan", n: 25 }], reward: [["hat_hunter", 1], ["jamu_oranye", 5]] },
  bard: { master: "Mbak Sinden", bring: [["botol_plastik", 5], ["kaleng_bekas", 5]], tasks: [{ kind: "spots", n: 3, sec: 30, map: "kota" }], reward: [["hat_bard", 1], ["jamu_oranye", 5]] },
  blacksmith:   { master: "Pak Saudagar", bring: [["bijih_besi", 30], ["arang", 10]], tasks: [{ kind: "sell", value: 10000 }], reward: [["hat_blacksmith", 1], ["jamu_oranye", 5]] },
  alchemist:  { master: "Bu Racik", bring: [["daun_kering", 10], ["botol_plastik", 5], ["jamu_hijau", 5]], tasks: [{ kind: "quiz", set: "herb", n: 5 }], reward: [["hat_alchemist", 1], ["jamu_oranye", 5]] },
  wizard:  { master: "Ki Geni", bring: [["batu_belerang", 5], ["arang", 5]], tasks: [{ kind: "dummies", n: 10 }], reward: [["hat_wizard", 1], ["jamu_ajaib", 5]] },
  seer:   { master: "Nyai Kartika", bring: [["kartu_polos", 20]], tasks: [{ kind: "quiz", set: "element", n: 5 }], reward: [["hat_seer", 1], ["kartu_polos", 20]] },
  priest:    { master: "Mbok Usada", bring: [["kain_kafan_sobek", 10], ["tulang_belulang", 10]], tasks: [{ kind: "heal", n: 10 }], reward: [["hat_priest", 1], ["jamu_ajaib", 5]] },
  monk:   { master: "Pak Harimau", bring: [["gigi_taring", 10]], tasks: [{ kind: "spar" }], reward: [["hat_monk", 1], ["jamu_oranye", 5]] },
};
export const HERB_QUIZ = [
  ["Jamu apa yang memulihkan HP paling sedikit?\n(Which jamu restores the least HP?)", ["Jamu Merah", "Jamu Kuning", "Jamu Putih"], 0],
  ["Jamu Hijau menyembuhkan apa?\n(What does Jamu Hijau cure?)", ["Racun, buta, bisu (poison, blind, silence)", "Patah tulang (broken bones)", "Lapar (hunger)"], 0],
  ["Jamu Ajaib memulihkan apa?\n(What does Jamu Ajaib restore?)", ["SP", "HP", "Ruple"], 0],
  ["Daun Sirih Ajaib menambah apa?\n(What does Daun Sirih Ajaib raise?)", ["FLEE", "ATK", "Berat (weight)"], 0],
  ["Wedang Jahe menambah apa?\n(What does Wedang Jahe raise?)", ["Max HP +10%", "Max SP +50%", "Kecepatan (speed)"], 0],
  ["Balsem Macan menyembuhkan apa?\n(What does Balsem Macan cure?)", ["Semua penyakit status (all ailments)", "Hanya pusing (only dizziness)", "Tidak ada (nothing)"], 0],
  ["Kerupuk menambah apa?\n(What does Kerupuk give?)", ["+1 STR selama 5 menit", "+1 INT selamanya", "+100 HP"], 0],
];
