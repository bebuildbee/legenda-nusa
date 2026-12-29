// Square item and skill icons, drawn as SVG so they look the same on every device
// (emoji like 🪶 🫳 🪄 show as blank boxes on many PCs and phones)

let gid = 0;
const frame = (bg1, bg2, body, id = "ig" + gid++) =>
  `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">` +
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>` +
  `<rect x="1.5" y="1.5" width="61" height="61" rx="9" fill="url(#${id})" stroke="#493022" stroke-width="3"/>` +
  `<rect x="5" y="5" width="54" height="54" rx="6" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.5"/>` +
  `<g stroke="#1e2330" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

// item frames: warm parchment tints from the brand palette (muted; the painting stays the hero)
const PARCH = ["#f6ecd6", "#dcc59a"];
const BG = {
  heal: ["#eef0dc", "#b9c48e"], etc: PARCH, weapon: ["#efe9dc", "#c0b29a"],
  head: PARCH, armor: PARCH, empty: ["#f1e7d2", "#d9c7a2"], use: ["#eee6d8", "#c4b08c"],
  shield: PARCH, garment: PARCH, shoes: PARCH, mid: PARCH, low: PARCH, acc: ["#f6ecd2", "#d9bf82"],
  novice: ["#eef2f8", "#b8c4d8"], swordsman: ["#fbe3d8", "#e08a6a"], mage: ["#ece0fb", "#a487d6"],
  archer: ["#e6f4dc", "#93c27a"], thief: ["#e3e6ee", "#8890a6"], acolyte: ["#fdf6dc", "#e8cf7a"], merchant: ["#f7ead8", "#cfa36e"],
  card: ["#fdf3d0", "#e8c25a"], egg: ["#fbeee0", "#e2b98e"],
  assassin: ["#ead8f2", "#9a6ab8"], rogue: ["#ece2d6", "#a8865e"], hero: ["#f6e0c8", "#d0905a"], knight: ["#e4ecfa", "#8aa6d8"],
  hunter: ["#e2efd2", "#86b064"], bard: ["#f8e0ee", "#d68ab4"], blacksmith: ["#f0e2d2", "#b8875a"], alchemist: ["#dcf2ea", "#6ab89a"],
  wizard: ["#dfe2fb", "#7a84d6"], seer: ["#f4dcec", "#b86aa0"], priest: ["#fffbe6", "#efd98a"], monk: ["#fbe4d8", "#d8805a"],
};
// ---------- second-job skill glyphs: one picture per effect ----------
const SG = {
  slash: c => `<path d="M12 50 Q30 40 52 12" fill="none" stroke="${c}" stroke-width="6"/><path d="M16 54 Q34 44 54 18" fill="none" stroke="#ffffff" stroke-width="2"/>`,
  multi: c => [0, 9, 18].map(o => `<path d="M${10 + o} 50 L${30 + o} 14" stroke="${c}" stroke-width="4"/>`).join(""),
  bolt: c => `<path d="M36 6 L18 34 H30 L24 58 L46 26 H34 Z" fill="${c}"/>`,
  ice: c => `<path d="M32 8 V56 M12 20 L52 44 M12 44 L52 20" stroke="${c}" stroke-width="5"/><circle cx="32" cy="32" r="6" fill="#ffffff"/>`,
  fire: c => `<path d="M32 56 Q14 50 18 34 Q22 24 28 18 Q28 30 34 30 Q32 18 40 8 Q50 26 48 40 Q46 54 32 56 Z" fill="${c}"/><path d="M32 52 Q24 48 27 40 Q30 44 34 42 Q34 36 38 32 Q42 44 32 52 Z" fill="#ffe066"/>`,
  meteor: c => `<circle cx="40" cy="40" r="11" fill="${c}"/><path d="M10 10 L32 32 M16 6 L36 26 M6 18 L28 36" stroke="#ffb347" stroke-width="4"/>`,
  arrows: c => [14, 28, 42].map(x => `<path d="M${x} 10 V44" stroke="#8a6a45" stroke-width="3"/><path d="M${x - 5} 42 L${x} 54 L${x + 5} 42 Z" fill="${c}"/>`).join(""),
  shield: c => `<path d="M32 8 L52 16 Q52 42 32 56 Q12 42 12 16 Z" fill="${c}"/><path d="M32 18 V46 M22 28 H42" stroke="#ffffff" stroke-width="4"/>`,
  cross: c => `<path d="M26 8 H38 V24 H54 V36 H38 V56 H26 V36 H10 V24 H26 Z" fill="${c}"/>`,
  note: c => `<path d="M24 46 V14 L48 8 V40" fill="none" stroke="#1e2330" stroke-width="4"/><circle cx="19" cy="46" r="7" fill="${c}"/><circle cx="43" cy="40" r="7" fill="${c}"/>`,
  hammer: c => `<path d="M30 30 L12 52" stroke="#6a4a2a" stroke-width="6"/><rect x="24" y="8" width="30" height="18" rx="3" fill="${c}" transform="rotate(40 39 17)"/>`,
  potion: c => `<path d="M26 8 h12 v10 l8 10 v22 a5 5 0 0 1 -5 5 h-18 a5 5 0 0 1 -5 -5 v-22 l8 -10 z" fill="#eef3f5"/><path d="M20 34 h24 v16 a4 4 0 0 1 -4 4 h-16 a4 4 0 0 1 -4 -4 z" fill="${c}" stroke="none"/>`,
  card: c => `<rect x="14" y="12" width="24" height="34" rx="3" fill="#ffffff" transform="rotate(-14 26 29)"/><rect x="26" y="16" width="24" height="34" rx="3" fill="${c}" transform="rotate(10 38 33)"/><circle cx="38" cy="33" r="5" fill="#ffffff"/>`,
  fist: c => `<path d="M16 26 Q16 16 26 16 H42 Q50 16 50 26 V40 Q50 52 38 52 H28 Q16 52 16 40 Z" fill="${c}"/><path d="M26 16 V30 M34 16 V30 M42 18 V30" stroke="#1e2330" stroke-width="2"/>`,
  hawk: c => `<path d="M6 30 Q20 18 32 30 Q44 18 58 30 Q46 30 40 38 L32 50 L24 38 Q18 30 6 30 Z" fill="${c}"/><circle cx="32" cy="30" r="4" fill="#ffe066"/>`,
  heal: c => `<circle cx="32" cy="32" r="20" fill="none" stroke="${c}" stroke-width="5"/><path d="M28 20 H36 V28 H44 V36 H36 V44 H28 V36 H20 V28 H28 Z" fill="${c}"/>`,
  up: c => `<path d="M32 8 L52 30 H40 V54 H24 V30 H12 Z" fill="${c}"/>`,
  skull: c => `<path d="M14 30 Q14 10 32 10 Q50 10 50 30 Q50 40 44 42 V52 H20 V42 Q14 40 14 30 Z" fill="${c}"/><circle cx="25" cy="30" r="5" fill="#1e2330"/><circle cx="39" cy="30" r="5" fill="#1e2330"/>`,
  coin: c => `<circle cx="32" cy="32" r="20" fill="${c}"/><circle cx="32" cy="32" r="13" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M32 22 V42" stroke="#1e2330" stroke-width="3"/>`,
  spear: c => `<path d="M10 54 L46 18" stroke="#8a6a3a" stroke-width="4"/><path d="M44 12 L56 8 L52 20 L46 22 Z" fill="${c}"/>`,
  orb: c => `<circle cx="32" cy="32" r="16" fill="${c}"/><circle cx="26" cy="26" r="5" fill="#ffffff" fill-opacity=".7"/>`,
  spikes: c => `<path d="M6 54 L14 26 L22 54 L30 14 L38 54 L46 22 L54 54 Z" fill="${c}"/>`,
  mine: c => `<circle cx="32" cy="38" r="14" fill="${c}"/><path d="M32 24 V12 M20 28 L12 20 M44 28 L52 20" stroke="#1e2330" stroke-width="3"/><circle cx="32" cy="10" r="3" fill="#ff5a1f"/>`,
  roots: c => `<path d="M32 8 V40 M32 40 Q20 44 12 56 M32 40 Q44 44 52 56 M32 40 V56 M32 22 Q22 20 16 12 M32 28 Q42 26 50 18" fill="none" stroke="${c}" stroke-width="5"/>`,
  whirl: c => `<path d="M32 32 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a16 16 0 1 1 32 0 a22 22 0 1 1 -44 0" fill="none" stroke="${c}" stroke-width="4"/>`,
  eye: c => `<path d="M6 32 Q32 8 58 32 Q32 56 6 32 Z" fill="#ffffff"/><circle cx="32" cy="32" r="10" fill="${c}"/><circle cx="32" cy="32" r="4" fill="#1e2330"/>`,
};
const SKILL_G = {
  penguasaan_pedang: ["slash", "#cfd6dd"], penguasaan_golok: ["multi", "#e0b04a"], provokasi: ["eye", "#ff6a3a"], kuda_kuda: ["shield", "#ffb03a"],
  napas_pendekar: ["heal", "#ff5a6a"], semedi_batin: ["heal", "#4a8ae8"], doa_hening: ["heal", "#6aa8ff"],
  panah_es: ["ice", "#7fd6ff"], panah_petir: ["bolt", "#ffe14d"], hujan_panah: ["arrows", "#cfd6dd"], pisau_racun: ["skull", "#8aff6a"],
  ledakan_tenaga: ["fire", "#ff6a2a"], akar_penjerat: ["roots", "#4a9a3a"], tebasan_senyap: ["multi", "#b06bff"], racun_pekat: ["skull", "#6adf4a"],
  naluri_pembunuh: ["eye", "#b8322a"], tusuk_punggung: ["slash", "#9aa3ad"], jambret_koin: ["coin", "#f2c230"], lucuti_senjata: ["slash", "#e8443a"],
  tusukan_tombak: ["spear", "#cfd6dd"], tebasan_badai: ["whirl", "#6aa8ff"], lemparan_tombak: ["spear", "#e0b04a"], amukan_golok: ["up", "#ff6a3d"],
  hantaman_tameng: ["shield", "#6a8ab8"], tombak_cahaya: ["cross", "#f2d24a"], iman_teguh: ["heal", "#f2d24a"], tameng_baja: ["shield", "#9aa3ad"],
  serangan_elang: ["hawk", "#8a5a2a"], ranjau_darat: ["mine", "#6a5a3a"], jebakan_beku: ["ice", "#9fe6ff"], petikan_senar: ["note", "#ff7ac4"],
  lagu_semangat: ["note", "#ffd23a"], lagu_mujur: ["note", "#5ad85a"], lagu_tabah: ["note", "#ff5a7a"], senandung_sumbang: ["note", "#b06bff"],
  pukulan_gempa: ["hammer", "#9aa3ad"], tenaga_penuh: ["up", "#ff8a3d"], penguasaan_palu: ["hammer", "#c9a35a"], lempar_botol_asam: ["potion", "#9aff4a"],
  botol_api: ["potion", "#ff6a2a"], lempar_ramuan: ["potion", "#ff5a5a"], penguasaan_kapak: ["up", "#a8865e"], hujan_meteor: ["meteor", "#ff6a2a"],
  badai_salju: ["ice", "#bfefff"], petir_berantai: ["bolt", "#fff27a"], duri_bumi: ["spikes", "#b8925a"], berkah_api: ["fire", "#ff8a3d"],
  berkah_air: ["ice", "#6ac8ff"], berkah_angin: ["bolt", "#c8ff7a"], berkah_tanah: ["spikes", "#b8925a"], penguasaan_kartu: ["card", "#d83a6a"],
  lingkar_penyembuh: ["heal", "#4ad86a"], selubung_cahaya: ["shield", "#fff6a8"], usir_arwah: ["cross", "#fff6a8"], penguasaan_gada: ["up", "#c9a35a"],
  jurus_berantai: ["fist", "#e0a070"], sentilan_tenaga: ["orb", "#ffe066"], pukulan_tiga_rangkai: ["fist", "#d8805a"], langkah_silat: ["up", "#5ab8d8"],
};

// knife-like blade pointing up-right
const blade = (len, w, col = "#dfe6ee") =>
  `<path d="M18 46 L${18 + len * 0.7} ${46 - len * 0.7} L${18 + len * 0.7 + w} ${46 - len * 0.7 + w * 1.6} L${22 + w} ${50 - 0} Z" fill="${col}"/>`;

const GLYPH = {
  // ---------- items ----------
  jamu_kunyit: `<path d="M18 22 h28 l-4 28 a4 4 0 0 1 -4 3 h-12 a4 4 0 0 1 -4 -3 z" fill="#f2f6f8"/>
    <path d="M20 30 h24 l-2.8 19 a3 3 0 0 1 -3 2.4 h-12.4 a3 3 0 0 1 -3 -2.4 z" fill="#f0b323" stroke="none"/>
    <path d="M18 22 h28 l-4 28 a4 4 0 0 1 -4 3 h-12 a4 4 0 0 1 -4 -3 z" fill="none"/>
    <path d="M26 15 q3 -4 0 -7 M34 15 q3 -4 0 -7" fill="none" stroke="#7a8a96"/>`,
  jamu_kencur: `<path d="M27 9 h10 v8 l6 7 v24 a5 5 0 0 1 -5 5 h-12 a5 5 0 0 1 -5 -5 v-24 l6 -7 z" fill="#eef3f5"/>
    <path d="M23 32 h18 v16 a3 3 0 0 1 -3 3 h-12 a3 3 0 0 1 -3 -3 z" fill="#f3e3b5" stroke="none"/>
    <path d="M27 9 h10 v8 l6 7 v24 a5 5 0 0 1 -5 5 h-12 a5 5 0 0 1 -5 -5 v-24 l6 -7 z" fill="none"/>
    <rect x="26" y="6" width="12" height="5" rx="1.5" fill="#9a6b3c"/>`,
  air_kelapa: `<ellipse cx="31" cy="39" rx="17" ry="15" fill="#7a4e2a"/>
    <ellipse cx="31" cy="30" rx="13" ry="4.5" fill="#f4f1e6"/>
    <path d="M36 30 L46 8" stroke-width="3.4"/><path d="M36 30 L46 8" stroke="#e8445a" stroke-width="2"/>
    <path d="M22 44 q5 4 12 2" fill="none" stroke="#5a361a"/>`,
  telur_ayam: `<path d="M32 9 c11 0 17 18 17 28 c0 11 -8 18 -17 18 c-9 0 -17 -7 -17 -18 c0 -10 6 -28 17 -28 z" fill="#f6ead2"/>
    <path d="M24 22 q3 -6 7 -7" fill="none" stroke="#ffffff" stroke-width="3"/>`,
  bulu_ayam: `<path d="M16 50 C22 30 34 14 50 10 C48 26 36 42 16 50 Z" fill="#f3e2c0"/>
    <path d="M14 54 L44 18" fill="none"/><path d="M28 34 l-6 -2 M33 28 l-6 -3 M38 22 l-5 -3 M30 37 l2 6 M35 31 l3 6 M40 25 l3 5" fill="none" stroke="#b48c58" stroke-width="1.6"/>`,
  koin_kuno: `<circle cx="32" cy="32" r="21" fill="#e2b33c"/><circle cx="32" cy="32" r="16" fill="none" stroke="#a5781a" stroke-width="2"/>
    <rect x="27" y="27" width="10" height="10" fill="#6d4e14"/>
    <path d="M32 13 v6 M32 45 v6 M13 32 h6 M45 32 h6" stroke="#a5781a" stroke-width="2"/>`,
  gesper_besi: `<rect x="12" y="18" width="40" height="28" rx="5" fill="#b4bcc6"/><rect x="20" y="25" width="24" height="14" rx="2" fill="#5d6673"/>
    <path d="M32 25 v14" stroke="#e5e9ee" stroke-width="3"/><path d="M4 29 h8 M52 29 h8 M4 35 h8 M52 35 h8" stroke="#6b4a2a" stroke-width="3"/>`,
  rantai_besi: `<rect x="8" y="34" width="20" height="11" rx="5.5" fill="none" stroke="#3b4350" stroke-width="5" transform="rotate(-35 18 40)"/>
    <rect x="22" y="26" width="20" height="11" rx="5.5" fill="none" stroke="#5d6673" stroke-width="5" transform="rotate(-35 32 31)"/>
    <rect x="36" y="17" width="20" height="11" rx="5.5" fill="none" stroke="#3b4350" stroke-width="5" transform="rotate(-35 46 22)"/>
    <rect x="22" y="26" width="20" height="11" rx="5.5" fill="none" stroke="#b4bcc6" stroke-width="2" transform="rotate(-35 32 31)"/>`,
  pisau_dapur: `<path d="M24 40 L50 12 Q54 16 50 22 L30 46 Z" fill="#e3e9ef"/><rect x="11" y="40" width="18" height="8" rx="3" fill="#6b4226" transform="rotate(-45 20 44)"/>`,
  golok: `<path d="M22 42 L44 14 Q56 10 52 22 L30 48 Z" fill="#cfd8e0"/><path d="M44 14 Q52 14 52 22" fill="none" stroke="#ffffff" stroke-width="1.5"/>
    <rect x="9" y="42" width="20" height="8" rx="3" fill="#5a3a22" transform="rotate(-45 19 46)"/>`,
  keris: `<path d="M24 42 Q30 38 30 34 Q30 30 35 28 Q38 26 38 22 Q38 18 43 16 L50 10 L46 18 Q42 22 42 26 Q42 30 37 32 Q34 34 34 38 Q34 42 28 46 Z" fill="#a9b3be"/>
    <path d="M18 40 L28 50" stroke="#c9a35a" stroke-width="5"/><rect x="9" y="47" width="12" height="8" rx="3" fill="#7a4a1f" transform="rotate(-45 15 51)"/>`,
  pedang: `<path d="M27 37 L52 10 L54 12 L31 41 Z" fill="#eef2f6"/><path d="M20 32 L36 48" stroke="#c9a35a" stroke-width="5"/>
    <path d="M12 52 L25 39" stroke="#3b2416" stroke-width="6"/><circle cx="11" cy="53" r="3" fill="#c9a35a"/>`,
  tongkat_sihir: `<path d="M14 54 L40 22" stroke="#3a2414" stroke-width="6"/><path d="M14 54 L40 22" stroke="#7a5230" stroke-width="2.5"/>
    <path d="M46 8 L54 18 L46 30 L38 18 Z" fill="#b06bff"/><path d="M46 8 L46 30 M38 18 L54 18" stroke="#ead6ff" stroke-width="1.2"/>
    <circle cx="20" cy="18" r="2" fill="#e0c3ff" stroke="none"/><circle cx="54" cy="40" r="2" fill="#e0c3ff" stroke="none"/>`,
  busur: `<path d="M16 8 Q54 14 54 56" fill="none" stroke="#7a5a2c" stroke-width="5"/><path d="M16 8 Q54 14 54 56" fill="none" stroke="#c9a35a" stroke-width="2"/>
    <path d="M16 8 L54 56" stroke="#eeeeee" stroke-width="1.4"/><path d="M12 40 L40 22" stroke="#8a6a45" stroke-width="2.4"/>
    <path d="M40 22 l-7 0 l3 -5 z" fill="#c8ccd2"/>`,
  pisau_kembar: `<path d="M14 48 L42 14 Q47 16 44 22 L20 52 Z" fill="#e3e9ef"/><path d="M50 48 L22 14 Q17 16 20 22 L44 52 Z" fill="#e3e9ef"/>
    <rect x="8" y="47" width="14" height="7" rx="3" fill="#222" transform="rotate(-50 15 50)"/><rect x="42" y="47" width="14" height="7" rx="3" fill="#222" transform="rotate(50 49 50)"/>`,
  tongkat_kayu: `<path d="M18 56 L44 14" stroke="#5a3a22" stroke-width="6"/><path d="M18 56 L44 14" stroke="#a0744a" stroke-width="2.5"/>
    <circle cx="45" cy="12" r="6" fill="#a0744a"/><path d="M36 26 q8 -2 10 4" fill="none" stroke="#2f8f5a" stroke-width="3"/>`,
  kapak: `<path d="M14 56 L42 16" stroke="#5a3a22" stroke-width="5.5"/>
    <path d="M36 14 Q40 6 52 8 Q58 22 50 32 Q44 28 38 26 Z" fill="#c7cfd8"/><path d="M52 8 Q58 22 50 32" fill="none" stroke="#ffffff" stroke-width="1.5"/>`,
  ikat_kepala: `<ellipse cx="30" cy="34" rx="20" ry="10" fill="none" stroke="#7a1d18" stroke-width="9"/>
    <ellipse cx="30" cy="34" rx="20" ry="10" fill="none" stroke="#d8382c" stroke-width="5"/>
    <path d="M46 38 L56 50 L50 52 Z M46 38 L58 42 L56 47 Z" fill="#d8382c"/>`,
  caping: `<path d="M6 42 L32 12 L58 42 Q32 50 6 42 Z" fill="#e2bd72"/><path d="M32 12 L22 45 M32 12 L42 45 M32 12 L32 47" fill="none" stroke="#b08a44" stroke-width="1.5"/>
    <path d="M6 42 Q32 50 58 42" fill="none"/>`,
  kaos_oblong: `<path d="M22 10 L14 14 L6 26 L14 32 L18 26 L18 54 L46 54 L46 26 L50 32 L58 26 L50 14 L42 10 Q32 18 22 10 Z" fill="#f2f2ee"/>
    <path d="M24 11 Q32 18 40 11" fill="none" stroke="#9aa3ad"/>`,
  rompi_kulit: `<path d="M20 9 L10 16 L12 54 L30 54 L30 26 Z M44 9 L54 16 L52 54 L34 54 L34 26 Z" fill="#9a6034"/>
    <path d="M16 22 v26 M48 22 v26" stroke="#d3a76f" stroke-width="1.5" stroke-dasharray="3 3"/>
    <circle cx="27" cy="36" r="2" fill="#e2c48a"/><circle cx="37" cy="36" r="2" fill="#e2c48a"/>`,

  pisang: `<path d="M14 18 Q12 44 34 52 Q50 56 54 46 Q36 46 28 36 Q20 26 22 14 Z" fill="#f6d33c"/><path d="M22 14 l-4 -6 l-4 4 z" fill="#6b4a2a"/>
    <path d="M22 22 Q22 38 40 48" fill="none" stroke="#c9a020" stroke-width="1.6"/>`,
  kue_lapis: `<path d="M10 28 L32 18 L54 28 L54 44 L32 54 L10 44 Z" fill="#7a3a22"/><path d="M10 28 L32 38 L54 28" fill="none"/>
    <path d="M10 33 L32 43 L54 33 M10 38 L32 48 L54 38" fill="none" stroke="#f2c230" stroke-width="2.4"/><path d="M32 38 V54" fill="none"/>
    <path d="M10 28 L32 18 L54 28 L32 38 Z" fill="#e8b86a"/>`,
  es_dawet: `<path d="M18 16 h28 l-4 36 a4 4 0 0 1 -4 3 h-12 a4 4 0 0 1 -4 -3 z" fill="#f4efe6"/>
    <path d="M20 26 h24 l-3 26 a3 3 0 0 1 -3 2 h-12 a3 3 0 0 1 -3 -2 z" fill="#c98a4a" stroke="none"/>
    <path d="M22 26 h20 l-1 8 h-18 z" fill="#f2efe6" stroke="none"/>
    <g stroke="none" fill="#4fb84a"><circle cx="27" cy="40" r="2.2"/><circle cx="33" cy="44" r="2.2"/><circle cx="37" cy="38" r="2.2"/><circle cx="29" cy="48" r="2.2"/></g>
    <path d="M18 16 h28 l-4 36 a4 4 0 0 1 -4 3 h-12 a4 4 0 0 1 -4 -3 z" fill="none"/><path d="M38 16 L44 6" stroke-width="3"/>`,
  taring_babi: `<path d="M16 50 Q18 22 46 12 Q34 26 30 50 Z" fill="#f4efe0"/><path d="M16 50 h14" stroke-width="3"/><path d="M22 40 Q26 28 38 20" fill="none" stroke="#c9bfa0"/>`,
  sisik_ular: `<path d="M32 10 Q52 22 46 42 Q40 56 32 56 Q24 56 18 42 Q12 22 32 10 Z" fill="#6a9a3a"/>
    <path d="M32 18 Q44 26 40 40 Q36 48 32 48 Q28 48 24 40 Q20 26 32 18 Z" fill="#d8c24a"/><path d="M32 20 V46" stroke="#8a7a20" stroke-width="1.5"/>`,
  capit: `<path d="M12 50 Q14 34 28 30 L40 14 Q54 14 54 26 L44 30 L52 36 Q48 46 36 44 Q26 52 12 50 Z" fill="#e05a2a"/>
    <path d="M40 30 L44 30" /><circle cx="22" cy="44" r="2" fill="#f6a07a" stroke="none"/><circle cx="30" cy="40" r="2" fill="#f6a07a" stroke="none"/>`,
  mutiara: `<path d="M8 40 Q32 60 56 40 Q32 30 8 40 Z" fill="#b8a0c8"/><circle cx="32" cy="32" r="13" fill="#f6f2ff"/>
    <circle cx="27" cy="27" r="4" fill="#ffffff" stroke="none"/><path d="M8 40 Q32 22 56 40" fill="none" stroke="#8a6ab0"/>`,
  kain_kafan: `<path d="M14 14 h34 l4 8 l-4 8 l4 8 l-4 8 l4 8 h-38 z" fill="#f4f1ea"/><path d="M20 22 h22 M20 30 h26 M20 38 h22 M20 46 h26" stroke="#c9c2b0" stroke-width="1.6"/>`,
  rambut_kunti: `<path d="M22 8 Q14 30 22 56 M30 8 Q24 32 32 56 M38 8 Q34 30 42 56 M46 10 Q42 32 50 54" fill="none" stroke="#1a1414" stroke-width="5"/>
    <path d="M18 10 Q32 4 48 10" fill="none" stroke="#3a3a3a" stroke-width="3"/>`,
  batu_lava: `<path d="M12 40 L18 20 L34 12 L50 20 L54 38 L40 52 L22 52 Z" fill="#3a3330"/>
    <path d="M22 28 L30 34 L26 44 M34 20 L36 32 L46 36 M30 34 L38 42" fill="none" stroke="#ff7a1a" stroke-width="3"/>`,
  pecahan_arca: `<path d="M14 46 L20 18 L36 10 L50 22 L46 42 L30 54 Z" fill="#9a9488"/><path d="M24 26 q8 -6 16 0 M26 34 h12 M30 40 q2 4 4 0" fill="none" stroke="#6a6458" stroke-width="2"/>
    <path d="M44 22 l6 6" stroke="#5a7a40" stroke-width="3"/>`,
  sisik_naga: `<path d="M32 8 L50 22 L46 46 L32 56 L18 46 L14 22 Z" fill="#2f7f6a"/><path d="M32 16 L42 24 L40 42 L32 48 L24 42 L22 24 Z" fill="#d9b25a"/>
    <path d="M32 18 V46" stroke="#8a6a20" stroke-width="1.5"/><circle cx="32" cy="30" r="3" fill="#ff3a2a" stroke="none"/>`,
  bulu_garuda: `<path d="M14 54 C18 30 34 12 52 8 C50 28 38 44 14 54 Z" fill="#f2c230"/><path d="M30 36 C34 26 42 18 50 12" fill="none" stroke="#e8443a" stroke-width="4"/>
    <path d="M12 56 L44 20" fill="none"/>`,
  blangkon: `<path d="M10 38 Q10 18 32 16 Q54 18 54 38 Q32 44 10 38 Z" fill="#6b4a2a"/><path d="M12 32 Q32 38 52 32" fill="none" stroke="#d9b25a" stroke-width="2"/>
    <path d="M18 26 l6 -4 l6 4 l6 -4 l6 4 l6 -4" fill="none" stroke="#3a2414" stroke-width="1.6"/><ellipse cx="44" cy="44" rx="9" ry="6" fill="#6b4a2a"/>`,
  topeng_kayu: `<path d="M14 18 Q32 4 50 18 Q54 40 32 56 Q10 40 14 18 Z" fill="#c9302a"/>
    <path d="M18 26 q6 -6 12 0 q-6 6 -12 0 z M34 26 q6 -6 12 0 q-6 6 -12 0 z" fill="#ffffff"/><circle cx="24" cy="26" r="2" fill="#111" stroke="none"/><circle cx="40" cy="26" r="2" fill="#111" stroke="none"/>
    <path d="M22 42 Q32 48 42 42" fill="#ffffff"/><path d="M26 42 v4 M38 42 v4" stroke="#111" stroke-width="1.4"/><path d="M18 18 Q32 10 46 18" fill="none" stroke="#f2c230" stroke-width="3"/>`,
  mahkota_buto: `<path d="M10 46 L12 22 L22 34 L32 14 L42 34 L52 22 L54 46 Z" fill="#e0b04a"/><path d="M10 46 h44 v6 h-44 z" fill="#b88a2a"/>
    <circle cx="32" cy="38" r="4" fill="#3fbf6a"/><circle cx="20" cy="40" r="2.6" fill="#e8443a"/><circle cx="44" cy="40" r="2.6" fill="#e8443a"/>`,
  baju_lurik: `<path d="M22 10 L14 14 L6 26 L14 32 L18 26 L18 54 L46 54 L46 26 L50 32 L58 26 L50 14 L42 10 Q32 18 22 10 Z" fill="#8a6a4a"/>
    <path d="M22 14 V54 M28 16 V54 M36 16 V54 M42 14 V54" stroke="#3a2a1a" stroke-width="2"/><path d="M24 11 Q32 18 40 11" fill="none"/>`,
  baju_rantai: `<path d="M22 10 L14 14 L8 30 L16 34 L18 28 L18 54 L46 54 L46 28 L48 34 L56 30 L50 14 L42 10 Q32 18 22 10 Z" fill="#9aa3ad"/>
    <g fill="none" stroke="#5d6673" stroke-width="1.3"><circle cx="26" cy="28" r="3"/><circle cx="32" cy="28" r="3"/><circle cx="38" cy="28" r="3"/><circle cx="29" cy="34" r="3"/><circle cx="35" cy="34" r="3"/><circle cx="26" cy="40" r="3"/><circle cx="32" cy="40" r="3"/><circle cx="38" cy="40" r="3"/><circle cx="29" cy="46" r="3"/><circle cx="35" cy="46" r="3"/></g>`,
  zirah_garuda: `<path d="M22 10 L10 16 L6 32 L16 34 L18 54 L46 54 L48 34 L58 32 L54 16 L42 10 L32 20 Z" fill="#d9b25a"/>
    <path d="M32 24 L42 30 L40 44 L32 50 L24 44 L22 30 Z" fill="#b8322a"/><path d="M10 18 L4 10 M54 18 L60 10" stroke="#e8443a" stroke-width="3"/>
    <path d="M26 34 L32 38 L38 34" fill="none" stroke="#f2c230" stroke-width="2"/>`,
  golok_lava: `<path d="M22 42 L44 14 Q56 10 52 22 L30 48 Z" fill="#3a3330"/><path d="M28 40 L44 20 Q50 18 48 24 L32 44 Z" fill="#ff7a1a" stroke="none"/>
    <rect x="9" y="42" width="20" height="8" rx="3" fill="#5a3a22" transform="rotate(-45 19 46)"/>`,
  // ---------- skills ----------
  bash: `<path d="M18 30 q0 -8 7 -8 h16 q7 0 7 7 v10 q0 12 -14 12 h-6 q-10 0 -10 -10 z" fill="#e7b38c"/>
    <path d="M25 22 v9 M32 22 v9 M39 23 v8" fill="none"/><path d="M18 34 q8 2 12 -2" fill="none"/>
    <path d="M50 12 l4 -6 M54 20 l7 -2 M44 10 l-1 -6" stroke="#e8443a" stroke-width="3"/>`,
  aid: `<rect x="10" y="22" width="44" height="20" rx="10" fill="#f0d2b0" transform="rotate(-35 32 32)"/>
    <rect x="24" y="24" width="16" height="16" rx="3" fill="#fbf3e6" transform="rotate(-35 32 32)"/>
    <path d="M32 26 v12 M26 32 h12" stroke="#e0443a" stroke-width="3.4"/>`,
  regen: `<path d="M32 54 L12 34 a11 11 0 0 1 20 -14 a11 11 0 0 1 20 14 Z" fill="#e8584e"/>
    <path d="M20 36 h8 l3 -7 l4 13 l3 -6 h7" fill="none" stroke="#ffffff" stroke-width="3"/>`,
  tebasan_kilat: `<path d="M14 50 L44 14 L48 18 L18 54 Z" fill="#eef2f6"/><path d="M9 45 L23 59" stroke="#c9a35a" stroke-width="4"/>
    <path d="M42 30 L52 30 L44 42 L56 42 L38 60 L44 46 L34 46 Z" fill="#ffd23a"/>`,
  bola_api: `<path d="M30 56 C14 56 10 42 16 32 C18 40 22 40 24 38 C20 28 26 16 36 8 C34 18 42 22 44 30 C46 26 46 22 46 20 C54 30 54 56 30 56 Z" fill="#ff7a1a"/>
    <path d="M31 52 C22 52 20 44 24 38 C26 42 28 42 30 40 C30 34 34 30 36 28 C38 36 44 38 40 48 C38 51 35 52 31 52 Z" fill="#ffd23a" stroke="none"/>`,
  panah_ganda: `<path d="M8 46 L46 18 M14 56 L52 28" stroke="#8a6a45" stroke-width="3"/>
    <path d="M46 18 l-9 0 l4 -7 z M52 28 l-9 0 l4 -7 z" fill="#c8ccd2" transform="rotate(10 46 18)"/>
    <path d="M8 46 l-2 -6 M8 46 l6 -1 M14 56 l-2 -6 M14 56 l6 -1" stroke="#e8443a" stroke-width="3"/>`,
  rampas: `<path d="M12 22 q8 -6 20 -2 l14 6 q4 2 2 6 l-10 -3 l8 10 q2 4 -2 5 l-10 -8 l4 10 q0 4 -4 3 l-8 -10 q-10 -4 -14 -10 z" fill="#e7b38c"/>
    <circle cx="44" cy="46" r="10" fill="#e2b33c"/><rect x="41" y="43" width="6" height="6" fill="#6d4e14"/>`,
  penyembuhan: `<circle cx="32" cy="32" r="22" fill="#d8ffd8" stroke="none" opacity=".8"/>
    <path d="M26 12 h12 v14 h14 v12 h-14 v14 h-12 v-14 h-14 v-12 h14 z" fill="#3fbf6a"/>
    <path d="M29 15 v14" stroke="#c8ffd6" stroke-width="2.5"/>`,
  berkah: `<ellipse cx="32" cy="16" rx="14" ry="5" fill="none" stroke="#e8b21a" stroke-width="4"/>
    <path d="M32 26 l4 10 l11 1 l-8 7 l3 11 l-10 -6 l-10 6 l3 -11 l-8 -7 l11 -1 z" fill="#ffd94d"/>
    <path d="M12 30 l2 4 M52 30 l-2 4 M10 46 l4 0 M54 46 l-4 0" stroke="#e8b21a" stroke-width="2.5"/>`,
  lemparan_gerobak: `<path d="M14 24 h34 l-4 18 h-26 z" fill="#b07a42"/><path d="M8 18 h6 l4 6" fill="none" stroke-width="3"/>
    <circle cx="24" cy="48" r="5" fill="#3a3a3a"/><circle cx="40" cy="48" r="5" fill="#3a3a3a"/>
    <path d="M6 36 a26 26 0 0 0 52 0" fill="none" stroke="#ffb02e" stroke-width="3" stroke-dasharray="6 4"/>`,
  _empty: `<rect x="18" y="18" width="28" height="28" rx="4" fill="none" stroke="#9aa3ad" stroke-dasharray="4 4"/>`,
};

// ---------- glyphs made from the item's kind, for the many database items ----------
const potion = c => `<path d="M26 9 h12 v9 l7 8 v22 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 v-22 l7 -8 z" fill="#eef3f5"/>
  <path d="M21 32 h22 v16 a5 5 0 0 1 -5 4 h-12 a5 5 0 0 1 -5 -4 z" fill="${c}" stroke="none"/>
  <path d="M26 9 h12 v9 l7 8 v22 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 v-22 l7 -8 z" fill="none"/><rect x="25" y="6" width="14" height="5" rx="2" fill="#9a6b3c"/>
  <path d="M25 36 q3 -2 4 2" fill="none" stroke="#ffffff" stroke-width="2"/>`;
const sack = (c, mark) => `<path d="M18 22 q14 -10 28 0 l6 24 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 z" fill="${c}"/><path d="M24 20 l4 -8 h8 l4 8" fill="none"/>${mark || ""}`;
const glyphs2 = {
  spear: c => `<path d="M12 54 L46 18" stroke="#8a6a3a" stroke-width="4"/><path d="M44 12 L54 10 L52 20 L46 22 Z" fill="${c}"/><circle cx="42" cy="24" r="3" fill="#b8322a"/>`,
  club: c => `<path d="M14 54 L36 30" stroke="#6a4a2a" stroke-width="6"/><circle cx="42" cy="22" r="11" fill="${c}"/><path d="M42 8 v5 M56 22 h-5 M42 36 v-5 M30 14 l4 4 M52 32 l-4 -4" stroke="#3a3a3a" stroke-width="3"/>`,
  shield: c => `<path d="M32 8 L52 16 Q52 42 32 56 Q12 42 12 16 Z" fill="${c}"/><path d="M32 16 L44 20 Q44 38 32 48 Q20 38 20 20 Z" fill="none" stroke="#f2e2c2" stroke-width="2"/>`,
  garment: c => `<path d="M14 12 Q32 20 50 12 L54 50 Q32 58 10 50 Z" fill="${c}"/><path d="M14 22 Q32 30 50 22 M12 36 Q32 44 52 36" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="2"/>`,
  shoes: c => `<path d="M10 40 Q10 30 20 30 L30 30 L34 38 L54 42 Q56 50 48 50 L12 50 Z" fill="${c}"/><path d="M10 50 h40" stroke-width="4"/>`,
  hat: c => `<path d="M8 42 Q32 50 56 42 Q50 36 44 36 Q44 16 32 16 Q20 16 20 36 Q14 36 8 42 Z" fill="${c}"/><path d="M20 34 Q32 38 44 34" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/>`,
  mid: c => `<path d="M8 28 Q8 22 16 22 h10 l6 6 l6 -6 h10 Q56 22 56 28 Q56 40 46 40 Q38 40 34 32 h-4 Q26 40 18 40 Q8 40 8 28 Z" fill="${c}"/>`,
  low: c => `<path d="M14 36 Q32 50 50 36" fill="none" stroke="${c}" stroke-width="7"/><path d="M14 36 Q32 50 50 36" fill="none" stroke="#1e2330" stroke-width="2"/>`,
  ring: c => `<circle cx="32" cy="38" r="14" fill="none" stroke="#d9b25a" stroke-width="6"/><circle cx="32" cy="38" r="14" fill="none" stroke="#1e2330" stroke-width="1.5"/><path d="M24 18 L32 10 L40 18 L32 26 Z" fill="${c}"/>`,
  tunic: c => `<path d="M22 10 L14 14 L6 26 L14 32 L18 26 L18 54 L46 54 L46 26 L50 32 L58 26 L50 14 L42 10 Q32 18 22 10 Z" fill="${c}"/><path d="M24 11 Q32 18 40 11" fill="none"/>`,
  robe: c => `<path d="M22 8 L12 14 L10 56 L54 56 L52 14 L42 8 Q32 16 22 8 Z" fill="${c}"/><path d="M32 16 V56" stroke="#d9b25a" stroke-width="2"/><path d="M10 50 h44" stroke="#d9b25a" stroke-width="2"/>`,
  scroll: c => `<rect x="14" y="14" width="36" height="36" rx="4" fill="#f4ead2"/><path d="M14 14 h36 M14 50 h36" stroke="${c}" stroke-width="5"/><path d="M22 26 h20 M22 32 h16 M22 38 h20" stroke="#8a6a3a" stroke-width="2"/>`,
  rope: c => `<circle cx="32" cy="32" r="18" fill="none" stroke="${c}" stroke-width="7"/><circle cx="32" cy="32" r="9" fill="none" stroke="${c}" stroke-width="5"/>`,
};
const POTION = { jamu_merah: "#e8443a", jamu_oranye: "#f2903a", jamu_kuning: "#f2d23a", jamu_putih: "#f4f4f4", jamu_putih_pekat: "#e0e4ea",
  jamu_ajaib: "#3a7fe8", jamu_ajaib_pekat: "#2a4ab8", bandrek: "#8a4a2a", rendang_sakti: "#7a2a10" };
const JUNK = { botol_plastik: "#9ad0f2", kaleng_bekas: "#b4bcc6", sandal_jepit_putus: "#3fbf6a", kulit_kerang: "#f2d8c0", gigi_taring: "#f4efe0",
  daun_kering: "#c9a35a", kain_kafan_sobek: "#f4f1ea", batu_bata: "#b8582a", ban_bekas: "#2a2a2a", galon_kosong: "#7ab8e8", panci_penyok: "#9aa3ad",
  arang: "#2a2a2a", tulang_belulang: "#f2ead8", kayu_bakar: "#8a5a2a", bijih_besi: "#6a6a72", batu_belerang: "#e8d84a", sisik_ikan: "#7ab8c8",
  bulu_elang: "#8a5a2a", ekor_tuyul: "#a9b8a0" };
function derivedGlyph(id, it) {
  if (POTION[id]) return potion(POTION[id]);
  if (SKILL_G[id]) { const [g, c] = SKILL_G[id]; return SG[g](c); }
  if (!it) return null;
  if (it.type === "card") return `<rect x="16" y="8" width="32" height="48" rx="4" fill="#fff6dc"/><path d="M22 16 h20 M22 22 h20 M22 46 h20" stroke="#b8322a" stroke-width="2"/><circle cx="32" cy="34" r="8" fill="#d8322a" stroke="none"/><path d="M28 34 h8 M32 30 v8" stroke="#ffffff" stroke-width="2"/>`;
  if (it.type === "egg") return `<ellipse cx="32" cy="34" rx="16" ry="21" fill="#fbf3e4"/><path d="M18 32 Q25 26 32 32 Q39 38 46 32" fill="none" stroke="${it.eggColor || "#c98f62"}" stroke-width="4"/><circle cx="26" cy="22" r="3" fill="${it.eggColor || "#c98f62"}" stroke="none"/>`;
  if (it.use === "tame") return `<path d="M10 30 Q32 40 54 30 L48 54 H16 Z" fill="#c9a35a"/><path d="M12 30 Q32 20 52 30" fill="none" stroke="#8a5a2a" stroke-width="3"/><circle cx="26" cy="26" r="6" fill="#f2c230"/><circle cx="38" cy="24" r="6" fill="#e8443a"/><path d="M46 10 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="#ffe066"/>`;
  if (it.petfood) return `<ellipse cx="32" cy="44" rx="22" ry="9" fill="#8a5a2a"/><ellipse cx="32" cy="40" rx="18" ry="7" fill="#e0b04a"/><circle cx="26" cy="38" r="3" fill="#a8651e"/><circle cx="36" cy="39" r="3" fill="#a8651e"/>`;
  if (it.refineMat) return `<path d="M10 40 L22 22 H44 L54 40 L32 52 Z" fill="${it.refineMat === 9 ? "#9aa8b8" : it.refineMat === 3 ? "#5a6a7a" : "#c9c2b0"}"/><path d="M22 22 L32 40 L44 22 M10 40 H54" fill="none" stroke="#ffffff" stroke-opacity=".6"/>`;
  const tierC = it.reqLv >= 80 ? "#e0b04a" : it.reqLv >= 55 ? "#7a5ab8" : it.reqLv >= 40 ? "#4a8ab8" : it.reqLv >= 20 ? "#9aa3ad" : "#c9a878";
  if (it.type === "heal") return potion(it.sp && !it.hp ? "#3a7fe8" : "#e8443a");
  if (it.type === "use") return it.use === "escape" ? glyphs2.rope("#c9a35a") : glyphs2.scroll(it.use === "home" ? "#3a7fe8" : "#b06bff");
  if (it.type === "etc") return sack(JUNK[id] || "#c9b892", `<circle cx="32" cy="38" r="7" fill="#ffffff" fill-opacity=".5" stroke="none"/>`);
  if (it.type === "weapon") {
    const base = { Belati: it.reqLv >= 55 ? "keris" : "pisau_dapur", Pedang: "pedang", "Golok Besar": "golok", Busur: "busur", Kapak: "kapak", Tongkat: it.reqLv >= 40 ? "tongkat_sihir" : "tongkat_kayu" }[it.wtype];
    if (base) return GLYPH[base];
    if (it.wtype === "Tombak") return glyphs2.spear(tierC === "#c9a878" ? "#cfd8e0" : tierC);
    if (it.wtype === "Gada") return glyphs2.club(tierC === "#c9a878" ? "#7a5a3a" : tierC);
    if (it.wtype === "Cakar") return `<path d="M18 50 Q22 30 20 12 M30 52 Q34 30 32 10 M42 50 Q46 30 44 12" fill="none" stroke="${tierC}" stroke-width="5"/><rect x="14" y="46" width="34" height="10" rx="3" fill="#4a3a2a"/>`;
    if (it.wtype === "Knuckle") return SG.fist(tierC === "#c9a878" ? "#c9a878" : tierC);
    if (it.wtype === "Kecapi") return `<ellipse cx="26" cy="40" rx="14" ry="12" fill="#a8651e"/><circle cx="26" cy="40" r="4" fill="#3a2414"/><path d="M34 32 L54 10" stroke="#6a4a2a" stroke-width="5"/><path d="M20 44 L52 12 M24 46 L54 14" stroke="#f2e2c2" stroke-width="1"/>`;
    if (it.wtype === "Palu") return SG.hammer(tierC === "#c9a878" ? "#9aa3ad" : tierC);
    if (it.wtype === "Kantong Kartu") return `<path d="M14 26 Q32 18 50 26 L46 54 H18 Z" fill="#7a2a5a"/><rect x="22" y="8" width="12" height="18" rx="2" fill="#ffffff" transform="rotate(-12 28 17)"/><rect x="32" y="8" width="12" height="18" rx="2" fill="${tierC}" transform="rotate(10 38 17)"/>`;
  }
  if (it.type === "armor") return it.jobs ? glyphs2.robe(tierC === "#c9a878" ? "#6a8ab8" : tierC) : glyphs2.tunic(tierC);
  if (it.type === "shield") return glyphs2.shield(tierC);
  if (it.type === "garment") return glyphs2.garment(tierC === "#c9a878" ? "#b8705a" : tierC);
  if (it.type === "shoes") return glyphs2.shoes(tierC === "#c9a878" ? "#8a5a2a" : tierC);
  if (it.type === "head") return glyphs2.hat(tierC);
  if (it.type === "mid") return glyphs2.mid(id.includes("kacamata") ? "#1c1c1e" : "#c9302a");
  if (it.type === "low") return glyphs2.low(tierC);
  if (it.type === "acc") return glyphs2.ring(tierC === "#c9a878" ? "#e8443a" : tierC);
  return null;
}

const cache = new Map();
// kind: item type or job id; item: the item (for the many database items without a hand-drawn glyph)
// painted item icons (art/icons/<id>.png): shown inside the usual frame, and used as-is for items on the ground
import ART_ICONS from "./art_icons.json";
const PAINTED = new Set(ART_ICONS);
export const hasPainted = id => PAINTED.has(id);
// painted skill icons (art/skills/<id>.png): full square paintings, shown edge to edge with a rounded border
import ART_SKILLS from "./art_skills.json";
const SKILL_ART = new Set(ART_SKILLS);
let sid = 0;
const skillArt = id => { const c = "sc" + sid++; return `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${c}"><rect x="1.5" y="1.5" width="61" height="61" rx="9"/></clipPath></defs>` +
  `<image href="art/skills/${id}.png" x="1.5" y="1.5" width="61" height="61" clip-path="url(#${c})" preserveAspectRatio="xMidYMid slice"/>` +
  `<rect x="1.5" y="1.5" width="61" height="61" rx="9" fill="none" stroke="#493022" stroke-width="3"/></svg>`; };
export function iconSVG(id, kind, item) {
  const key = id + "|" + kind;
  if (!cache.has(key) && SKILL_ART.has(id)) cache.set(key, skillArt(id));
  if (!cache.has(key) && PAINTED.has(id) && kind !== "card") {
    const [a, b] = BG[kind] || BG.etc;
    cache.set(key, frame(a, b, `<image href="art/icons/${id}.png" x="4" y="4" width="56" height="56" preserveAspectRatio="xMidYMid meet"/>`));
  }
  if (!cache.has(key)) {
    const [a, b] = BG[kind] || BG.etc;
    cache.set(key, frame(a, b, GLYPH[id] || derivedGlyph(id, item) || GLYPH._empty));
  }
  return cache.get(key);
}
export const iconURL = (id, kind, item) => PAINTED.has(id) && kind !== "card" ? "art/icons/" + id + ".png" : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSVG(id, kind, item));
