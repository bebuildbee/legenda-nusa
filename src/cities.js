// The cities of Legenda Nusa and what their shops sell. Used by the game and by the wiki, so both always agree.
// Gear (weapons, armour, headgear, accessories) is sold by level band: each city stocks the gear that fits the
// monsters around it, so stronger gear means travelling further. Consumables are the same in every city.

// tier: [lowest, highest] required level of the gear its shops sell (null = no gear shops)
// gate: where you arrive when the Ghoib Gate Master sends you there
export const CITIES = {
  kota:     { name: "Kota Nusa", en: "Nusa Town", region: "Jawa", tier: [0, 20], gate: [3, -25] },
  bandar:   { name: "Bandar Segara", en: "Sea Harbour", region: "Pesisir Jawa", tier: [21, 40], gate: [-9, -9] },
  kotaraja: { name: "Kotaraja", en: "Royal Capital", region: "Kerajaan Jawa", tier: [41, 55], gate: [-9, -9] },
  barisan:  { name: "Desa Barisan", en: "Highland Village", region: "Tanah Sumatera", tier: [56, 70], gate: [-9, -9] },
  betang:   { name: "Kampung Betang", en: "Longhouse Village", region: "Rimba Kalimantan", tier: [56, 70], gate: [-9, -9] },
  puri:     { name: "Puri Dewata", en: "Temple Town", region: "Tanah Bali", tier: [56, 70], gate: [-9, -9] },
  sumba:    { name: "Kampung Savana", en: "Savanna Outpost", region: "Pulau Timur", tier: null, gate: [-9, -9] },
};
export const CITY_ORDER = ["kota", "bandar", "kotaraja", "barisan", "betang", "puri", "sumba"];

// the people of each new city: [id suffix, name] for each role (Kota Nusa keeps its own townsfolk)
export const CITY_FOLK = {
  kota:     { gudang: "Mas Darto", kuncen: "Mbah Seno" },
  bandar:   { gudang: "Daeng Tahir", kuncen: "Mbah Karang", inn: "Mak Ijah", alat: "Wak Usman", senjata: "Daeng Rasyid", baju: "Bang Somad", tailor: "Ci Lian", pande: "Daeng Basse", salon: "Andi Rara", extra: ["Pak Nelayan Tua", "Old Fisherman", "Kapal ke Bali dan Pulau Timur berangkat dari dermaga timur dan selatan.\n(Boats to Bali and the eastern islands leave from the east and south piers.)"] },
  kotaraja: { gudang: "Pak Joyo", kuncen: "Ki Wiryo", inn: "Bu Lastri", alat: "Mbok Darmi", senjata: "Empu Sura", baju: "Raden Bagus", tailor: "Nyai Sekar", pande: "Mbah Gandring", salon: "Mbak Ningsih", extra: ["Abdi Dalem", "Palace Servant", "Sugeng rawuh di Kotaraja. Utara ke Lereng Merapi, selatan ke Bandar Segara.\n(Welcome to the royal capital. North: Merapi Slopes. South: the harbour.)"] },
  barisan:  { gudang: "Mak Uniang", kuncen: "Datuak Kuncen", inn: "Uni Rosna", alat: "Mak Etek", senjata: "Mamak Rajo Bilah", baju: "Sutan Malenggang", tailor: "Bundo Kanduang", pande: "Mamak Pandai Basi", salon: "Uni Fitri", extra: ["Si Bujang", "Village Lad", "Lembah Sumatra di barat desa. Hati-hati, Begu Ganjang suka mengintip dari kabut.\n(The Sumatra Valley is west of the village. Mind the Begu in the mist.)"] },
  betang:   { gudang: "Apai Unggang", kuncen: "Bliant Tuha", inn: "Indai Lenta", alat: "Inai Rumpun", senjata: "Apai Mandau", baju: "Apai Bujang", tailor: "Indu Sulam", pande: "Apai Besi", salon: "Inai Sayu", extra: ["Pak Dayak Muda", "Young Hunter", "Rimba Kalimantan ada di timur. Kalau mendengar tawa kuyang di malam hari, jangan menoleh.\n(The Kalimantan Wilds lie east. If you hear a kuyang laugh at night, don't look back.)"] },
  puri:     { gudang: "Pan Wayan", kuncen: "Jero Kuncen", inn: "Men Sari", alat: "Mbok Ketut", senjata: "Pande Keris Nyoman", baju: "Pande Made", tailor: "Luh Ayu", pande: "Pande Besi Ketut", salon: "Luh Sekar", extra: ["Pemangku", "Temple Keeper", "Pura Leak ada di utara. Bawa banyak jamu, Rangda tidak kenal ampun.\n(Pura Leak is north. Bring plenty of jamu, Rangda shows no mercy.)"] },
  sumba:    { gudang: "Ama Bili", kuncen: "Rato Kuncen", inn: "Ina Rambu", alat: "Umbu Lika", senjata: "Umbu Parang", pande: "Umbu Besi", salon: "Rambu Ana", tailor: "Rambu Kahi", extra: ["Umbu Ndilu", "Horse Rider", "Padang Sumba di timur, Lembah Komodo di selatannya. Komodo itu cepat, jangan lari lurus!\n(Sumba Grassland is east, Komodo Valley below it. Don't run in a straight line!)"] },
};

// consumables: potions first (HP, then SP), then food and drinks, cures, buffs and travel items
export function consumableRank(it, id = "") {
  if (it.type === "heal") return /^jamu_/.test(id) ? (it.sp && !it.hp ? 1 : 0) : 2;
  return { cure: 3, buff: 4, revive: 5, teleport: 6, home: 7, escape: 8 }[it.use] ?? 9;
}
const healAmount = it => (it.hp || 0) + (it.sp || 0) * 2 || it.price;

export function buildShops(ITEMS, PETS) {
  const has = id => !!ITEMS[id];
  const byLv = ids => ids.filter(has).sort((a, b) => (ITEMS[a].reqLv || 0) - (ITEMS[b].reqLv || 0) || ITEMS[a].price - ITEMS[b].price);
  const cons = ids => [...new Set(ids)].filter(has).sort((a, b) => consumableRank(ITEMS[a], a) - consumableRank(ITEMS[b], b) || healAmount(ITEMS[a]) - healAmount(ITEMS[b]) || ITEMS[a].price - ITEMS[b].price);
  const db = test => Object.keys(ITEMS).filter(id => ITEMS[id].shop && test(ITEMS[id]));
  const inTier = ([a, b]) => it => (it.reqLv || 0) >= a && (it.reqLv || 0) <= b;
  const WEAPON = it => it.type === "weapon", ARMOR = it => ["armor", "shield", "garment", "shoes"].includes(it.type), HEAD = it => ["head", "mid", "low", "acc"].includes(it.type);
  const POTIONS = ["jamu_kunyit", "jamu_kencur", "air_kelapa", ...db(it => it.type === "heal" || it.use === "cure" || it.use === "buff")];
  const SNACKS = ["pisang", "kue_lapis", "es_dawet", ...db(it => it.type === "use" && ["home", "teleport", "escape", "revive"].includes(it.use))];
  const S = {
    jamu:     { who: "Mbok Jamu", where: "Kota Nusa", items: cons(POTIONS) },
    kue:      { who: "Nenek Kue", where: "Kota Nusa", items: cons(SNACKS) },
    smith:    { who: "Pak Pandai Besi", where: "Kota Nusa", items: byLv(db(it => it.refineMat)) },
    senjata:  { who: "Bang Ucok", where: "Toko Senjata & Baju", items: byLv(["pedang", "tongkat_sihir", "busur", "pisau_kembar", "tongkat_kayu", "kapak", ...db(it => WEAPON(it) && inTier(CITIES.kota.tier)(it))]) },
    baju:     { who: "Kak Lilis", where: "Toko Senjata & Baju", items: byLv(db(it => ARMOR(it) && inTier(CITIES.kota.tier)(it))) },
    tailor:   { who: "Bu Penjahit", where: "Kota Nusa", items: byLv(db(it => HEAD(it) && inTier(CITIES.kota.tier)(it))) },
    pet:      { who: "Mbak Rina", where: "Kota Nusa", items: Object.values(PETS).map(p => p.tame).concat(["pakan_biji", "ikan_asin", "pakan_buah", "daging_segar", "sayur_segar", "sesajen", "ayam_panggang"]).filter(has) },
    kartu:    { who: "Nyai Kartika", where: "Balai Kota", items: ["kartu_polos"].filter(has) },
    pengepul: { who: "Koh Ahong", where: "Kota Nusa", items: [] },
  };
  for (const [cid, C] of Object.entries(CITIES)) {
    if (cid === "kota") continue;
    const F = CITY_FOLK[cid];
    S["alat_" + cid] = { who: F.alat, where: C.name, items: cons([...POTIONS, ...SNACKS]) };
    // every city has a weapon dealer: the strongest weapons sold anywhere that fit its level band (the Lv 70 ones only drop)
    const wTop = Math.max(...db(WEAPON).map(id => ITEMS[id].reqLv || 0).filter(l => l <= (C.tier || [0, 70])[1]));
    const w = byLv(db(it => WEAPON(it) && (C.tier && inTier(C.tier)(it) || (it.reqLv || 0) === wTop)));
    if (w.length && F.senjata) S["senjata_" + cid] = { who: F.senjata, where: C.name, items: w };
    if (!C.tier) continue;
    const a = byLv(db(it => ARMOR(it) && inTier(C.tier)(it))), h = byLv(db(it => HEAD(it) && inTier(C.tier)(it)));
    if (a.length) S["baju_" + cid] = { who: F.baju, where: C.name, items: a };
    if (h.length) S["tailor_" + cid] = { who: F.tailor, where: C.name, items: h };
  }
  return S;
}
