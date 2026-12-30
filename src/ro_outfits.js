// Ragnarok-style outfits for the six 1st jobs: classic fantasy pieces built from smooth shapes with painted
// cloth, leather and metal. Each job layers several garments (under-tunic, armour or coat, collar, belt, skirt,
// cuffs, greaves) so the silhouette reads at a glance, like the RO sprites.
import * as THREE from "./lib/three.min.js";
import { limb, smoothLathe, band, bustK } from "./paint.js";

export const RO_JOBS = new Set(["swordsman", "mage", "acolyte", "thief", "archer", "merchant",
  "hero", "knight", "assassin", "rogue", "hunter", "bard", "wizard", "seer", "priest", "monk", "blacksmith", "alchemist"]);
// job lines share one colour theme: 1st job and both 2nd jobs
export const LINE_OF = { swordsman: "swordsman", hero: "swordsman", knight: "swordsman", thief: "thief", assassin: "thief", rogue: "thief",
  archer: "archer", hunter: "archer", bard: "archer", mage: "mage", wizard: "mage", seer: "mage", acolyte: "acolyte", priest: "acolyte", monk: "acolyte",
  merchant: "merchant", blacksmith: "merchant", alchemist: "merchant" };
// default theme per line: muted, grown-up tones (main garment, accent, light under-garment, metal trim, leather)
const THEMES = {
  swordsman: { main: "#46566c", accent: "#6a4e3a", light: "#d8d0bc", trim: "#b39a62", leather: "#5e4430" },
  thief:     { main: "#343a34", accent: "#6e3030", light: "#cfc6b4", trim: "#8e9298", leather: "#3a2e28" },
  archer:    { main: "#56663e", accent: "#7a6040", light: "#d8cfb8", trim: "#a8904e", leather: "#6e4e30" },
  mage:      { main: "#3a3352", accent: "#6a5a7a", light: "#d8cfb8", trim: "#b39a62", leather: "#4a3a30" },
  acolyte:   { main: "#6e2e36", accent: "#d8ccb0", light: "#e8e2d4", trim: "#c0a466", leather: "#5a3a2a" },
  merchant:  { main: "#8a6440", accent: "#a86a36", light: "#e0d4b4", trim: "#b39a62", leather: "#5e4430" },
};
// the dye colourways the tailor offers (#1 onwards; #0 is the line's own theme)
// groups for the tailor's tabs; the first 12 (Classic) keep their old numbers so saved colours never change
export const DYE_GROUPS = [["all", "Semua", "All"], ["classic", "Klasik", "Classic"], ["pastel", "Pastel", "Pastel"], ["candy", "Permen", "Candy"], ["neon", "Neon", "Neon"],
  ["hippie", "Hippie", "Hippie"], ["jewel", "Permata", "Jewel"], ["nusantara", "Nusantara", "Nusantara"], ["fantasy", "Fantasi", "Fantasy"]];
export const DYES = [
  { g: "classic", name: "Asli", en: "Original" },
  { name: "Abu", en: "Ash", main: "#5c6064", accent: "#8a8478", light: "#d6d2c8", trim: "#b8bcc0" },
  { name: "Merah Tua", en: "Crimson", main: "#6a2c30", accent: "#b8a07a", light: "#e0d6c2", trim: "#b39a62" },
  { name: "Hutan", en: "Forest", main: "#3e5236", accent: "#8a7a52", light: "#dcd4bc", trim: "#a8904e" },
  { name: "Malam", en: "Midnight", main: "#262c40", accent: "#5e6a88", light: "#d0d4dc", trim: "#a8b0c0" },
  { name: "Pasir", en: "Sand", main: "#9a8664", accent: "#5a4632", light: "#ece2cc", trim: "#8a6a3a" },
  { name: "Ungu Tua", en: "Plum", main: "#4e3248", accent: "#a89878", light: "#e2d8cc", trim: "#b39a62" },
  { name: "Hijau Laut", en: "Teal", main: "#2e5052", accent: "#c0b494", light: "#dcd8cc", trim: "#b39a62" },
  { name: "Bara", en: "Ember", main: "#7a4a2c", accent: "#2e2622", light: "#e4d6bc", trim: "#c09a50" },
  { name: "Gading", en: "Ivory", main: "#d4ccb8", accent: "#5a4a3e", light: "#f2eee4", trim: "#b39a62" },
  { name: "Arang", en: "Onyx", main: "#232326", accent: "#6a2c30", light: "#cfcbc4", trim: "#a8a8b0" },
  { name: "Biru Raja", en: "Royal", main: "#2c3a66", accent: "#8a6a3a", light: "#e4dcc8", trim: "#c0a060" },
  // ---- fun colours for everyone (Dec 2026): pastel, candy, neon, hippie, jewel, Nusantara and fantasy ----
  { g: "pastel", name: "Susu Stroberi", en: "Strawberry Milk", main: "#f4a6b8", accent: "#ffffff", light: "#fff0f3", trim: "#e8c46a" },
  { g: "pastel", name: "Permen Karet", en: "Bubblegum", main: "#ff8fc8", accent: "#8fd8ff", light: "#fff0f8", trim: "#ffd86b" },
  { g: "pastel", name: "Lavender", en: "Lavender", main: "#b9a2e8", accent: "#fff3a8", light: "#f6f0ff", trim: "#d8c0ff" },
  { g: "pastel", name: "Mint", en: "Mint", main: "#8fe0c0", accent: "#ffffff", light: "#effff8", trim: "#f2c4d8" },
  { g: "pastel", name: "Biru Bayi", en: "Baby Blue", main: "#9ccaf2", accent: "#ffe08a", light: "#f0f8ff", trim: "#ffffff" },
  { g: "pastel", name: "Persik", en: "Peach", main: "#ffb894", accent: "#8fd0b8", light: "#fff3ea", trim: "#e8c46a" },
  { g: "pastel", name: "Krim Lemon", en: "Lemon Cream", main: "#f8e88a", accent: "#a8d8f0", light: "#fffbe8", trim: "#ffffff" },
  { g: "pastel", name: "Ungu Muda", en: "Lilac", main: "#d4a8e8", accent: "#a8e8d0", light: "#faf0ff", trim: "#e8c46a" },
  { g: "pastel", name: "Gulali", en: "Cotton Candy", main: "#ffb6e0", accent: "#a8d8ff", light: "#ffffff", trim: "#ffe8a8" },
  { g: "pastel", name: "Buih Laut", en: "Seafoam", main: "#a8e8dc", accent: "#f4a6b8", light: "#f0fffb", trim: "#ffffff" },
  { g: "pastel", name: "Aprikot", en: "Apricot", main: "#f8c08a", accent: "#b8a2e8", light: "#fff6ea", trim: "#e8c46a" },
  { g: "pastel", name: "Kuarsa Mawar", en: "Rose Quartz", main: "#e8b4c4", accent: "#c0c8e8", light: "#fff4f6", trim: "#e0d0d8" },
  { g: "pastel", name: "Biru Lembut", en: "Periwinkle", main: "#a8b4f0", accent: "#ffd0e0", light: "#f4f6ff", trim: "#ffffff" },
  { g: "pastel", name: "Langit Vanila", en: "Vanilla Sky", main: "#f2e4c8", accent: "#9ccaf2", light: "#fffdf6", trim: "#f4a6b8" },
  { g: "candy", name: "Ceri", en: "Cherry Pop", main: "#e8304a", accent: "#ffffff", light: "#ffe4e8", trim: "#ffd23a" },
  { g: "candy", name: "Soda Anggur", en: "Grape Soda", main: "#8a3ad8", accent: "#7dff7a", light: "#f0e4ff", trim: "#ffd23a" },
  { g: "candy", name: "Jeruk Nipis", en: "Lime Pop", main: "#7ad83a", accent: "#ff5aa8", light: "#f0ffe4", trim: "#ffffff" },
  { g: "candy", name: "Blueberi", en: "Blueberry", main: "#3a5ae8", accent: "#ff8fc8", light: "#e4ecff", trim: "#ffd23a" },
  { g: "candy", name: "Jeruk", en: "Tangerine", main: "#ff8a1a", accent: "#3ab8e8", light: "#fff0e0", trim: "#ffffff" },
  { g: "candy", name: "Semangka", en: "Watermelon", main: "#ff4a6a", accent: "#3ab84a", light: "#fff0f0", trim: "#1c1c1e" },
  { g: "candy", name: "Raspberi", en: "Raspberry", main: "#d81a6a", accent: "#ffd0e4", light: "#fff0f6", trim: "#ffd23a" },
  { g: "candy", name: "Boba", en: "Bubble Tea", main: "#c49a6a", accent: "#3a2a22", light: "#f6ecdc", trim: "#f4a6b8" },
  { g: "candy", name: "Es Cendol", en: "Cendol Ice", main: "#4ac86a", accent: "#8a4a2a", light: "#fff8e8", trim: "#ffffff" },
  { g: "candy", name: "Lolipop", en: "Lollipop", main: "#ff3aa8", accent: "#3ae8e0", light: "#fff0fa", trim: "#ffd23a" },
  { g: "candy", name: "Kacang Jeli", en: "Jelly Bean", main: "#ffb02a", accent: "#a83ae8", light: "#fff6e0", trim: "#3ad86a" },
  { g: "candy", name: "Klepon", en: "Klepon", main: "#3aa84a", accent: "#f8f0d8", light: "#ffffff", trim: "#8a5a2a" },
  { g: "candy", name: "Es Krim Pelangi", en: "Rainbow Sherbet", main: "#ff7a8a", accent: "#ffd84a", light: "#fff6f0", trim: "#7ad8ff" },
  { g: "candy", name: "Coklat Susu", en: "Milk Chocolate", main: "#8a5a3a", accent: "#ffd0e0", light: "#f6e8dc", trim: "#e8c46a" },
  { g: "neon", name: "Pink Neon", en: "Neon Pink", main: "#ff2ab8", accent: "#1c1c2a", light: "#ffe4f6", trim: "#3affe0" },
  { g: "neon", name: "Hijau Neon", en: "Neon Green", main: "#39ff5a", accent: "#1c1c2a", light: "#eaffe8", trim: "#ff2ab8" },
  { g: "neon", name: "Biru Listrik", en: "Electric Blue", main: "#1a8aff", accent: "#ffe63a", light: "#e4f2ff", trim: "#ffffff" },
  { g: "neon", name: "Lemon Laser", en: "Laser Lemon", main: "#f2ff2a", accent: "#ff2a8a", light: "#ffffe4", trim: "#1c1c2a" },
  { g: "neon", name: "Magenta Panas", en: "Hot Magenta", main: "#ff1a9a", accent: "#ffd23a", light: "#ffe4f4", trim: "#ffffff" },
  { g: "neon", name: "Ungu Siber", en: "Cyber Purple", main: "#9a2aff", accent: "#2affd8", light: "#f0e4ff", trim: "#ffffff" },
  { g: "neon", name: "Hijau Racun", en: "Toxic Lime", main: "#b8ff1a", accent: "#7a1aff", light: "#f4ffe0", trim: "#1c1c2a" },
  { g: "neon", name: "Oranye Neon", en: "Neon Orange", main: "#ff6a1a", accent: "#1ae8ff", light: "#fff0e4", trim: "#ffffff" },
  { g: "neon", name: "Kilau Aqua", en: "Aqua Glow", main: "#1affe8", accent: "#ff3a8a", light: "#e4fffb", trim: "#ffffff" },
  { g: "neon", name: "Ultraviolet", en: "Ultraviolet", main: "#5a1aff", accent: "#ff2ab8", light: "#ece4ff", trim: "#e8f0ff" },
  { g: "neon", name: "Radioaktif", en: "Radioactive", main: "#d8ff1a", accent: "#1c1c1e", light: "#fbffe4", trim: "#3aff6a" },
  { g: "neon", name: "Disko", en: "Disco", main: "#c8c8d8", accent: "#ff2ab8", light: "#ffffff", trim: "#1affe8" },
  { g: "hippie", name: "Bunga Damai", en: "Flower Power", main: "#ff7a3a", accent: "#ffd23a", light: "#fff4e0", trim: "#d84aa8" },
  { g: "hippie", name: "Damai & Cinta", en: "Peace & Love", main: "#d84aa8", accent: "#7ad83a", light: "#fff0fa", trim: "#ffd23a" },
  { g: "hippie", name: "Senja Ikat Celup", en: "Tie-Dye Sunset", main: "#ff5a6a", accent: "#ffb02a", light: "#ffe8f0", trim: "#8a3ad8" },
  { g: "hippie", name: "Oranye Groovy", en: "Groovy Orange", main: "#e8802a", accent: "#3a9a8a", light: "#fff0dc", trim: "#ffd23a" },
  { g: "hippie", name: "Psikedelik", en: "Psychedelic", main: "#a83ae8", accent: "#3ae8a8", light: "#ffe8fa", trim: "#ff8a1a" },
  { g: "hippie", name: "Woodstock", en: "Woodstock", main: "#8a6a3a", accent: "#e8c43a", light: "#f6ecd8", trim: "#d8402a" },
  { g: "hippie", name: "Lampu Lava", en: "Lava Lamp", main: "#ff3a6a", accent: "#8a2ad8", light: "#ffe4ec", trim: "#ffb02a" },
  { g: "hippie", name: "Mustard Retro", en: "Retro Mustard", main: "#d8a82a", accent: "#8a4a2a", light: "#fff4d8", trim: "#3a8a7a" },
  { g: "hippie", name: "Alpukat 70an", en: "70s Avocado", main: "#7a8a2a", accent: "#c87a2a", light: "#f2eed8", trim: "#e8c46a" },
  { g: "hippie", name: "Pelangi", en: "Rainbow", main: "#ff3a3a", accent: "#3a8aff", light: "#fffbe4", trim: "#ffd23a" },
  { g: "hippie", name: "Bunga Matahari", en: "Sunflower", main: "#ffc81a", accent: "#6a3a1a", light: "#fff8dc", trim: "#3a9a3a" },
  { g: "hippie", name: "Nilam", en: "Patchouli", main: "#6a4a5a", accent: "#c89a3a", light: "#ece0dc", trim: "#7a8a4a" },
  { g: "hippie", name: "Boho", en: "Boho", main: "#b86a4a", accent: "#3a8a8a", light: "#f6e4d4", trim: "#e8c46a" },
  { g: "hippie", name: "Bintang Kejora", en: "Cosmic Hippie", main: "#3a2a8a", accent: "#ff8ac8", light: "#efe8ff", trim: "#ffd23a" },
  { g: "jewel", name: "Delima", en: "Ruby", main: "#b0102a", accent: "#e8c46a", light: "#f6e0e4", trim: "#ffd86b" },
  { g: "jewel", name: "Safir", en: "Sapphire", main: "#1a3aa8", accent: "#e8e8f0", light: "#e4eaff", trim: "#c0c8d8" },
  { g: "jewel", name: "Zamrud", en: "Emerald", main: "#0a8a4a", accent: "#e8c46a", light: "#e0f6ea", trim: "#ffd86b" },
  { g: "jewel", name: "Kecubung", en: "Amethyst", main: "#7a3aa8", accent: "#e8d8ff", light: "#f2e8ff", trim: "#c0c8d8" },
  { g: "jewel", name: "Topas", en: "Topaz", main: "#e89a1a", accent: "#5a2a1a", light: "#fff2dc", trim: "#ffd86b" },
  { g: "jewel", name: "Opal", en: "Opal", main: "#c8e8f0", accent: "#f4a6d8", light: "#ffffff", trim: "#b8f0d8" },
  { g: "jewel", name: "Garnet", en: "Garnet", main: "#7a1a2a", accent: "#d8a85a", light: "#f2e0e0", trim: "#e8c46a" },
  { g: "jewel", name: "Pirus", en: "Turquoise", main: "#1ab8b0", accent: "#d8402a", light: "#e4fbf8", trim: "#e8c46a" },
  { g: "jewel", name: "Giok", en: "Jade", main: "#4a9a6a", accent: "#e8e0c8", light: "#ecf8f0", trim: "#d8c48a" },
  { g: "jewel", name: "Emas Mawar", en: "Rose Gold", main: "#e0a090", accent: "#8a5a5a", light: "#fff0ea", trim: "#f0c8a0" },
  { g: "nusantara", name: "Senja Bali", en: "Bali Sunset", main: "#ff7a4a", accent: "#5a2a6a", light: "#fff0e4", trim: "#ffd23a" },
  { g: "nusantara", name: "Terumbu Karang", en: "Coral Reef", main: "#ff6a7a", accent: "#1ab8c8", light: "#fff0f0", trim: "#ffd86b" },
  { g: "nusantara", name: "Rafflesia", en: "Rafflesia", main: "#c8302a", accent: "#f8e8d8", light: "#fff4ec", trim: "#8a4a2a" },
  { g: "nusantara", name: "Komodo", en: "Komodo", main: "#6a7a4a", accent: "#c89a5a", light: "#ece8d8", trim: "#b8a06a" },
  { g: "nusantara", name: "Lahar Merapi", en: "Merapi Lava", main: "#2a2224", accent: "#ff5a1a", light: "#e8dcd8", trim: "#ffb02a" },
  { g: "nusantara", name: "Sawah Hijau", en: "Rice Field", main: "#6ab83a", accent: "#f2d84a", light: "#f4ffe4", trim: "#8a6a3a" },
  { g: "nusantara", name: "Laut Dalam", en: "Deep Ocean", main: "#0a3a6a", accent: "#1ae8d8", light: "#e0eef8", trim: "#e8f0ff" },
  { g: "nusantara", name: "Bakau", en: "Mangrove", main: "#3a5a3a", accent: "#8a6a4a", light: "#e4ecdc", trim: "#b8a06a" },
  { g: "nusantara", name: "Durian", en: "Durian", main: "#c8b83a", accent: "#5a7a2a", light: "#fbf8e0", trim: "#8a6a3a" },
  { g: "nusantara", name: "Mangga", en: "Mango", main: "#ffb01a", accent: "#4aa83a", light: "#fff6dc", trim: "#e8402a" },
  { g: "nusantara", name: "Kelapa Muda", en: "Young Coconut", main: "#8ac85a", accent: "#f8f4e8", light: "#ffffff", trim: "#8a6a3a" },
  { g: "nusantara", name: "Cendrawasih", en: "Bird of Paradise", main: "#ffc81a", accent: "#1a8a6a", light: "#fff8e0", trim: "#c8302a" },
  { g: "fantasy", name: "Galaksi", en: "Galaxy", main: "#1a1240", accent: "#c83aff", light: "#e8e0ff", trim: "#3ae8ff" },
  { g: "fantasy", name: "Aurora", en: "Aurora", main: "#1ad8a8", accent: "#a83aff", light: "#eafff8", trim: "#ff8ac8" },
  { g: "fantasy", name: "Naga", en: "Dragon", main: "#8a1a1a", accent: "#1c1c1e", light: "#f0dcd8", trim: "#ffb02a" },
  { g: "fantasy", name: "Vampir", en: "Vampire", main: "#1c1c22", accent: "#a8102a", light: "#e8e0e4", trim: "#c0c0d0" },
  { g: "fantasy", name: "Hantu Putih", en: "Ghost White", main: "#eef0f4", accent: "#a8b8d0", light: "#ffffff", trim: "#c0c8d8" },
  { g: "fantasy", name: "Labu", en: "Pumpkin", main: "#ff7a1a", accent: "#2a2a2a", light: "#fff0e0", trim: "#7a3ad8" },
  { g: "fantasy", name: "Es Abadi", en: "Eternal Frost", main: "#a8e0ff", accent: "#ffffff", light: "#f4fbff", trim: "#c0d8ff" },
  { g: "fantasy", name: "Kaisar Emas", en: "Golden Emperor", main: "#c8901a", accent: "#6a1a1a", light: "#fff4d8", trim: "#ffe07a" },
  { g: "fantasy", name: "Bayangan", en: "Shadow", main: "#2a2a3a", accent: "#5a5a7a", light: "#d0d0dc", trim: "#8a8aa8" },
  { g: "fantasy", name: "Phoenix", en: "Phoenix", main: "#ff4a1a", accent: "#ffd23a", light: "#fff0e0", trim: "#ffe07a" },
  { g: "fantasy", name: "Putri Duyung", en: "Mermaid", main: "#1ab8a8", accent: "#a83ad8", light: "#e4fbf8", trim: "#f4c8e8" },
  { g: "fantasy", name: "Unicorn", en: "Unicorn", main: "#f8f0ff", accent: "#ff9ad8", light: "#ffffff", trim: "#8ae8ff" },
];
const mix = (a, b, t) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const lighten = (a, l, sat = 0) => "#" + new THREE.Color(a).offsetHSL(0, sat, l).getHexString();
const shade = (a, k) => "#" + new THREE.Color(a).multiplyScalar(k).getHexString();
// the Hero has its own look in the default colourway: indigo cloth, bronze armour, a crimson sash
const JOB_THEME = { hero: { main: "#34292b", accent: "#a8302a", light: "#e8ddcc", trim: "#cfc8c2", leather: "#3e2a26" } };
export function palette(job, dye = 0) {
  const line = LINE_OF[job] || "swordsman", T = { ...THEMES[line], ...(JOB_THEME[job] || {}) }, D = DYES[dye] && dye > 0 ? DYES[dye] : {};
  const q = { ...T, ...Object.fromEntries(Object.entries(D).filter(([k]) => !["name", "en"].includes(k))) };
  q.dark = shade(q.main, 0.78); q.pants = mix(q.main, "#2a2624", 0.62); q.leatherDark = shade(q.leather, 0.65);
  return q;
}
// base colours handed to the body builder (shirt = torso + sleeves unless `sleeve` is given)
export const RO_BASE = {
  swordsman: (f, Q) => ({ shirt: Q.main, pants: f ? "#2a2630" : Q.pants, slimLegs: f, shoes: "#3a281c", robe: null, sash: null, noSkirt: true }),
  mage:      (f, Q) => ({ shirt: Q.light, sleeve: Q.main, pants: Q.pants, shoes: "#2a1c22", robe: null, sash: null }),
  acolyte:   (f, Q) => ({ shirt: Q.main, pants: Q.dark, shoes: "#2a1a16", robe: null, sash: null }),
  thief:     (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#2a2220", bareArms: true, robe: null, sash: null, noSkirt: true }),
  archer:    (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#4a3020", robe: null, sash: null, noSkirt: true }),
  merchant:  (f, Q) => ({ shirt: Q.light, pants: Q.pants, shoes: "#3a2818", robe: null, sash: null }),
  hero:       (f, Q) => ({ shirt: f ? Q.accent : Q.main, sleeve: f ? shade(Q.accent, 0.9) : Q.main, pants: shade(Q.main, f ? 0.8 : 0.85), slimLegs: true, thighHigh: f, shoes: mix(Q.main, "#8a8a90", 0.25), bootToe: shade(Q.accent, 0.85), robe: null, sash: null, noSkirt: true }),
  knight:     (f, Q) => ({ shirt: Q.main, pants: f ? "#2a2630" : Q.pants, slimLegs: f, shoes: "#2e2218", robe: null, sash: null, noSkirt: true }),
  assassin:   (f, Q) => ({ maskColor: shade(Q.main, 0.7), shirt: shade(Q.main, 0.8), pants: shade(Q.main, 0.7), shoes: "#201a18", bareArms: true, robe: null, sash: null, noSkirt: true }),
  rogue:      (f, Q) => ({ shirt: Q.light, sleeve: Q.main, pants: Q.pants, shoes: "#2a2220", robe: null, sash: null, noSkirt: true }),
  hunter:     (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#3a2818", robe: null, sash: null, noSkirt: true }),
  bard:       (f, Q) => ({ shirt: Q.light, sleeve: Q.main, pants: Q.pants, shoes: "#3a2818", robe: null, sash: null, noSkirt: true }),
  wizard:     (f, Q) => ({ shirt: Q.main, pants: Q.pants, shoes: "#22181e", robe: null, sash: null }),
  seer:       (f, Q) => ({ shirt: Q.light, sleeve: Q.dark, pants: Q.pants, shoes: "#22181e", robe: null, sash: null }),
  priest:     (f, Q) => ({ shirt: Q.light, pants: shade(Q.light, 0.85), shoes: "#3a2a20", robe: null, sash: null }),
  monk:       (f, Q) => ({ shirt: Q.main, pants: Q.light, shoes: "#2a1a16", bareArms: true, robe: null, sash: null, noSkirt: true }),
  blacksmith: (f, Q) => ({ shirt: Q.light, pants: Q.pants, shoes: "#2a1c12", bareArms: true, robe: null, sash: null, noSkirt: true }),
  alchemist:  (f, Q) => ({ shirt: Q.main, sleeve: Q.light, pants: Q.pants, shoes: "#2e2218", robe: null, sash: null }),
};

// gloves for every job: colour, material, a wrist cuff and whether the fingers show (fingerless)
// k: kind of material ("leather" | "cloth" | "metal"); cuff: [colour, kind]; fl: fingerless
export const GLOVES = {
  novice:     (f, Q) => ({ c: "#b89a6a", k: "cloth", cuff: ["#7a5a3a", "leather"] }),
  swordsman:  (f, Q) => ({ c: Q.leather, k: "leather", cuff: ["#b8c0c8", "metal"] }),
  knight:     (f, Q) => ({ c: "#c4ccd4", k: "metal", cuff: [Q.trim, "metal"] }),
  hero:       (f, Q) => ({ c: f ? shade(Q.accent, 0.95) : mix(Q.main, "#6a6a70", 0.35), k: "metal", cuff: [Q.trim, "metal"] }),
  mage:       (f, Q) => ({ c: Q.main, k: "cloth", cuff: [Q.trim, "metal"] }),
  wizard:     (f, Q) => ({ c: Q.dark, k: "cloth", cuff: [Q.accent, "cloth"] }),
  seer:       (f, Q) => ({ c: Q.light, k: "cloth", cuff: [Q.dark, "cloth"] }),
  acolyte:    (f, Q) => ({ c: "#ece6dc", k: "cloth", cuff: [Q.main, "cloth"] }),
  priest:     (f, Q) => ({ c: "#f2eee6", k: "cloth", cuff: [Q.trim, "metal"] }),
  monk:       (f, Q) => ({ c: Q.light, k: "cloth", cuff: [Q.main, "cloth"], fl: true }),
  thief:      (f, Q) => ({ c: Q.leatherDark, k: "leather", cuff: [Q.accent, "cloth"], fl: true }),
  assassin:   (f, Q) => ({ c: shade(Q.main, 0.6), k: "leather", cuff: ["#8e9298", "metal"], fl: true }),
  rogue:      (f, Q) => ({ c: Q.leather, k: "leather", cuff: [Q.accent, "leather"], fl: true }),
  archer:     (f, Q) => ({ c: Q.leather, k: "leather", cuff: [Q.main, "leather"] }),
  hunter:     (f, Q) => ({ c: Q.leatherDark, k: "leather", cuff: [Q.trim, "metal"] }),
  bard:       (f, Q) => ({ c: Q.accent, k: "cloth", cuff: [Q.trim, "metal"], fl: true }),
  merchant:   (f, Q) => ({ c: "#c8a06a", k: "leather", cuff: [Q.accent, "leather"] }),
  blacksmith: (f, Q) => ({ c: "#4a3424", k: "leather", cuff: ["#9aa0a8", "metal"] }),
  alchemist:  (f, Q) => ({ c: shade(Q.light, 0.92), k: "leather", cuff: [Q.main, "cloth"] }),
};
const TAU = Math.PI * 2;
// batik cloth painted on a canvas: kawung (four-petal ovals in a grid) or parang (diagonal waves), in the outfit's colours
const BATIK = new Map();
function batikTex(kind, bg, fg, ac) {
  const key = kind + bg + fg + ac;
  if (BATIK.has(key)) return BATIK.get(key);
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  if (kind === "kawung") {
    const n = 4, d = S / n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const cx = i * d, cy = j * d;
      for (let k = 0; k < 4; k++) {               // four ovals round each crossing
        x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4 + k * Math.PI / 2);
        x.beginPath(); x.ellipse(d * 0.36, 0, d * 0.3, d * 0.17, 0, 0, Math.PI * 2); x.fillStyle = fg; x.fill();
        x.lineWidth = 2; x.strokeStyle = ac; x.stroke();
        x.beginPath(); x.ellipse(d * 0.36, 0, d * 0.1, d * 0.05, 0, 0, Math.PI * 2); x.fillStyle = bg; x.fill();
        x.restore();
      }
      x.beginPath(); x.arc(cx + d / 2, cy + d / 2, d * 0.07, 0, Math.PI * 2); x.fillStyle = ac; x.fill();
    }
  } else {                                         // parang: rows of slanted S-waves
    x.lineCap = "round";
    for (let k = -S; k < S * 2; k += 42) {
      x.strokeStyle = fg; x.lineWidth = 13; x.beginPath();
      for (let t = 0; t <= S; t += 4) { const px = k + t * 0.9 + Math.sin(t / 14) * 9, py = t; t ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
      x.strokeStyle = ac; x.lineWidth = 3; x.beginPath();
      for (let t = 0; t <= S; t += 4) { const px = k + 21 + t * 0.9 + Math.sin(t / 14 + 2) * 6, py = t; t ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
      for (let t = 10; t < S; t += 28) { x.fillStyle = fg; x.beginPath(); x.arc(k + 21 + t * 0.9, t, 3.5, 0, Math.PI * 2); x.fill(); }
    }
  }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  BATIK.set(key, tx); return tx;
}
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

export function dressRO(job, J, h, c) {
  const { part, toon } = h;
  const cloth = (col, ds = true) => toon(col, ds ? { side: THREE.DoubleSide } : {});
  const leather = (col, ds = true) => toon(col, { kind: "leather", ...(ds ? { side: THREE.DoubleSide } : {}) });
  const metal = (col, ds = true) => toon(col, { kind: "metal", ...(ds ? { side: THREE.DoubleSide } : {}) });
  const Q = palette(job, c.o.dye || 0);
  // the lower body is wider in the RO proportions: skirts, flaps and belts hung on the hips widen with it
  const HIPS = new THREE.Group(); HIPS.scale.set(1.16, 1, 1.16); J.hips.add(HIPS);
  const GOLD = metal(Q.trim, false), STEEL = metal("#b8c0c8"), STEEL1 = metal("#b8c0c8", false);
  const P = c.prof, [sx, sy, sz] = c.tsc, F = c.female;
  // torso radius at height y (torso space, unscaled)
  const torsoR = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return P[P.length - 1][0]; };
  const onTorso = mesh => { const g = new THREE.Group(); g.scale.set(sx, sy, sz); g.add(mesh); J.spine.add(g); return mesh; };
  // a garment wrapped round the torso between heights y0..y1; gap = half-opening at the front (radians), top/bottom
  const shell = (y0, y1, push, mat, gapTop = 0, gapBot = gapTop, o = {}) => onTorso(part(band((u, v) => {
    const y = lerp(y1, y0, v), gap = lerp(gapTop, gapBot, v), phi = gap + u * (TAU - 2 * gap);
    const r = torsoR(y) + push + (o.flare || 0) * v * v;
    let x = Math.sin(phi) * r, z = Math.cos(phi) * r, yy = y;
    if (F && z > 0) { const k = bustK(x, y); z += 0.085 * k * (1 + push * 4); yy -= 0.01 * k; }
    return [x, yy, z];
  }, 48, 14), mat, 0, 0, 0, o.outline ?? 1.03));
  // a ring band (trim) round the torso at height y
  const torsoTrim = (y, push, mat, gap = 0, w = 0.014) => onTorso(part(band((u, v) => {
    const phi = gap + u * (TAU - 2 * gap), yy = y + (v - 0.5) * w * 2, r = torsoR(y) + push + Math.sin(v * Math.PI) * w * 0.6;
    let x = Math.sin(phi) * r, z = Math.cos(phi) * r;
    if (F && z > 0) z += 0.085 * bustK(x, y) * (1 + push * 4);
    return [x, yy, z];
  }, 48, 4), mat, 0, 0, 0, 0));
  // a skirt / coat tail hanging from the hips: radius r0 -> r1 over y0..y1, front gap, optional hem shape
  const skirt = (y0, y1, r0, r1, mat, gapTop = 0, gapBot = gapTop, hem = null, zs = 0.84) => {
    const m = part(band((u, v) => {
      const gap = lerp(gapTop, gapBot, v), phi = gap + u * (TAU - 2 * gap);
      const vv = hem ? v * (1 - hem(phi)) : v;
      const r = lerp(r0, r1, ease(vv)), y = lerp(y0, y1, vv);
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * zs];
    }, 56, 12), mat, 0, 0, 0, 1.03);
    HIPS.add(m); return m;
  };
  const hipTrim = (y, r, mat, gap = 0, zs = 0.84, w = 0.013) => {
    const m = part(band((u, v) => { const phi = gap + u * (TAU - 2 * gap), rr = r + Math.sin(v * Math.PI) * w * 0.6; return [Math.sin(phi) * rr, y + (v - 0.5) * w * 2, Math.cos(phi) * rr * zs]; }, 56, 4), mat, 0, 0, 0, 0);
    HIPS.add(m); return m;
  };
  const belt = (y, mat, buckle = GOLD, w = 0.03) => {
    torsoTrim(y, 0.012, mat, 0, w);
    const b = onTorso(part(new THREE.SphereGeometry(0.035, 16, 12), buckle, 0, y, torsoR(y) + 0.03, 1.03)); b.scale.set(1.25, 1, 0.45);
  };
  // shoulder dome(s) riding on the arm
  const pauldron = (mat, rim, r = 0.12, layers = 2) => [[J.lSh, -1], [J.rSh, 1]].forEach(([sh, s]) => {
    for (let k = 0; k < layers; k++) {
      const rr = r - k * 0.014, g = new THREE.Group();
      g.position.copy(sh.position).add(new THREE.Vector3(s * (0.01 + k * 0.03), 0.04 - k * 0.055, 0)); g.rotation.z = -s * (0.35 + k * 0.25); g.scale.set(1.12, 0.72, 1.05);
      g.add(part(new THREE.SphereGeometry(rr, 28, 16, 0, TAU, 0, Math.PI * 0.52), mat, 0, 0, 0, 1.03));
      if (rim) { const t = part(new THREE.TorusGeometry(rr * Math.sin(Math.PI * 0.52), 0.014, 8, 36), rim, 0, rr * Math.cos(Math.PI * 0.52), 0, 0); t.rotation.x = Math.PI / 2; g.add(t); }
      J.spine.add(g);
    }
  });
  // flared cuff over the forearm (gauntlet / sleeve cuff)
  const cuffs = (mat, rTop = 0.088, rBot = 0.064, y0 = -0.06, y1 = -0.2, trim = null, which = [J.lEl, J.rEl]) => which.forEach(e => {
    e.add(part(smoothLathe([[rTop, y0], [rTop * 0.92, y0 - 0.025], [lerp(rTop, rBot, 0.6), lerp(y0, y1, 0.6)], [rBot, y1]], 22, 10), mat, 0, 0, 0, 1.03));
    if (trim) { const t = part(new THREE.TorusGeometry(rTop, 0.01, 8, 24), trim, 0, y0, 0, 0); t.rotation.x = Math.PI / 2; e.add(t); }
  });
  const greaves = (mat, rim) => [J.lKn, J.rKn].forEach(k => {
    k.add(part(smoothLathe([[0.118, -0.03], [0.116, -0.1], [0.108, -0.2], [0.104, -0.24]], 22, 10, -1.25, 2.5), mat, 0, 0, 0, 1.03));
    const cop = part(new THREE.SphereGeometry(0.07, 22, 14, 0, TAU, 0, Math.PI * 0.55), STEEL1, 0, 0.01, 0.07, 1.03); cop.rotation.x = Math.PI / 2; cop.scale.set(1, 1, 0.7); k.add(cop);
    if (rim) { const t = part(new THREE.TorusGeometry(0.068, 0.009, 8, 24), rim, 0, 0.01, 0.075, 0); k.add(t); }
  });
  const collar = (mat, h = 0.12, r0 = 0.11, r1 = 0.17, rim = null, span = 0.95) => {
    const ph0 = Math.PI * (1 - span / 2) * 1, len = Math.PI * span;
    const cl = part(smoothLathe([[r1, c.top + h], [lerp(r0, r1, 0.5), c.top + h * 0.5], [r0, c.top - 0.01]], 26, 10, ph0, len), mat, 0, 0, -0.01, 1.03);
    cl.scale.z = 0.92; J.spine.add(cl);
    if (rim) { const t = part(new THREE.TorusGeometry(r1, 0.01, 8, 28, len), rim, 0, c.top + h, -0.01, 0); t.rotation.set(Math.PI / 2, 0, -ph0 + Math.PI / 2 - len); t.rotation.z = Math.PI / 2 - ph0 - len; t.scale.y = 0.92; J.spine.add(t); }
  };
  const capelet = (mat, rim, len = 0.2, r1 = 0.31, gap = 0) => {
    const m = part(band((u, v) => {
      const phi = gap + u * (TAU - 2 * gap), r = lerp(0.085, r1, Math.sin(Math.min(1, v * 1.7) * Math.PI / 2)), y = c.top + 0.03 - len * v - 0.04 * v * v;
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82];
    }, 56, 12), mat, 0, 0, 0, 1.03);
    J.spine.add(m);
    if (rim) { const t = part(band((u, v) => { const phi = gap + u * (TAU - 2 * gap), r = r1 + 0.004 + Math.sin(v * Math.PI) * 0.008; return [Math.sin(phi) * r, c.top + 0.03 - len - 0.04 + (v - 0.5) * 0.03, Math.cos(phi) * r * 0.82]; }, 56, 4), rim, 0, 0, 0, 0); J.spine.add(t); }
    return m;
  };
  const pouch = (x, z, mat, flap) => {
    const p = part(new THREE.SphereGeometry(0.055, 18, 14), mat, x, -0.05, z, 1.04); p.scale.set(0.9, 1.05, 0.6);
    const f = part(new THREE.SphereGeometry(0.057, 18, 10, 0, TAU, 0, Math.PI * 0.45), flap, 0, 0.012, 0, 0); p.add(f);
    HIPS.add(p); return p;
  };
  const scarf = (mat, tails = true) => {
    const s = part(new THREE.TorusGeometry(0.088, 0.04, 14, 28), mat, 0, 0.0, 0.005, 1.03); s.rotation.x = Math.PI / 2 - 0.2; s.scale.set(1, 1, 0.8); J.neck.add(s);
    if (tails) [[0.05, 0.1], [-0.03, -0.12]].forEach(([x, rz], i) => {
      const t = part(limb(0.034, 0.02, 0.32 - i * 0.06, 0.15, 0.4, 14), mat, x, -0.03, -0.1, 1.03);
      t.rotation.set(0.45, 0, rz); t.scale.set(1.5, 1, 0.5); J.neck.add(t);
    });
  };

  // a long cape from the shoulders, open at the front
  const cape = (mat, len = 0.85, rim = null, width = 1.05) => {
    const m = part(band((u, v) => {
      const phi = Math.PI + (u - 0.5) * 2 * width * (1 + 0.15 * v), r = lerp(0.2, 0.34, Math.sqrt(v)), y = c.top - 0.03 - len * v;
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82 - 0.02 - 0.05 * v];
    }, 36, 16), mat, 0, 0, 0, 1.03);
    J.spine.add(m);
    if (rim) J.spine.add(part(band((u, v) => { const phi = Math.PI + (u - 0.5) * 2 * width * 1.15, r = 0.343, y = c.top - 0.03 - len + (v - 0.5) * 0.028; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82 - 0.07]; }, 36, 2), rim, 0, 0, 0, 0));
    return m;
  };
  // a panel round part of the torso: centre angle phiC (0 = front, PI = back), half width hw
  const panel = (y0, y1, push, mat, phiC = 0, hw = 0.5, outline = 1.03) => onTorso(part(band((u, v) => {
    const y = lerp(y1, y0, v), phi = phiC + (u - 0.5) * 2 * hw, r = torsoR(y) + push;
    let x = Math.sin(phi) * r, z = Math.cos(phi) * r, yy = y;
    if (F && z > 0) { const k = bustK(x, y); z += 0.085 * k * (1 + push * 4); yy -= 0.01 * k; }
    return [x, yy, z];
  }, 16, 12), mat, 0, 0, 0, outline));
  // a cloth panel hanging from the hips (tabard, loincloth, coat tail)
  const hipPanel = (y0, y1, r0, r1, mat, phiC = 0, hw = 0.45, point = 0) => {
    const m = part(band((u, v) => { const phi = phiC + (u - 0.5) * 2 * hw, k = 1 - point * Math.abs(u - 0.5) * 2, vv = v * (0.75 + 0.25 * k), r = lerp(r0, r1, vv) + 0.004, y = lerp(y0, y1, vv); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 12, 12), mat, 0, 0, 0, 1.03);
    HIPS.add(m); return m;
  };
  const furRing = (parent, y, r, mat, n = 40, k = 0.022) => {
    const g = new THREE.TorusGeometry(r, k, 10, n), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x); v.multiplyScalar(1 + 0.04 * Math.sin(a * 23) * Math.cos(a * 7)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const m = part(g, mat, 0, y, 0, 1.03); m.rotation.x = Math.PI / 2; parent.add(m); return m;
  };
  const crossMark = (y, z, mat, s = 1) => {
    const v = onTorso(part(limb(0.016 * s, 0.016 * s, 0.14 * s, 0, 0.5, 12), mat, 0, y + 0.07 * s, z, 0));
    const h2 = onTorso(part(limb(0.015 * s, 0.015 * s, 0.1 * s, 0, 0.5, 12), mat, -0.05 * s, y + 0.025 * s, z, 0)); h2.rotation.z = Math.PI / 2;
    return [v, h2];
  };
  const medallion = (y, z, mat, k = 1) => {
    const g = new THREE.Group(); g.position.set(0, y, z); onTorso(g);
    g.add(part(new THREE.CylinderGeometry(0.04 * k, 0.04 * k, 0.014, 22).rotateX(Math.PI / 2), mat, 0, 0, 0, 1.03));
    const d = part(new THREE.OctahedronGeometry(0.022 * k, 0), mat, 0, 0, 0.01, 0); d.scale.set(0.8, 1.2, 0.5); g.add(d);
    return g;
  };
  const chestZ = y => torsoR(y) + (F ? 0.085 * bustK(0, y) * 1.1 : 0);

  switch (job) {
    case "swordsman": {
      // steel cuirass over a blue tunic, layered pauldrons, gorget, leather-and-steel tassets, gauntlets, greaves
      const cuirassY0 = 0.17;
      shell(cuirassY0, 0.5, 0.024, STEEL);
      torsoTrim(0.5, 0.03, GOLD); torsoTrim(cuirassY0, 0.03, GOLD);
      onTorso(part(new THREE.SphereGeometry(0.03, 14, 10), GOLD, 0, 0.38, torsoR(0.38) + 0.03 + (F ? 0.05 : 0), 0)).scale.set(1, 1, 0.5);
      J.neck.add(part(smoothLathe([[0.115, 0.0], [0.1, 0.04], [0.09, 0.07]], 24, 8), STEEL, 0, -0.02, 0, 1.03));   // gorget
      pauldron(STEEL1, GOLD, 0.125, 2);
      belt(0.1, leather(Q.leatherDark, false));
      if (F) skirt(0.03, -0.46, 0.215, 0.34, cloth(Q.main), 0, 0, phi => 0.06 * Math.max(0, Math.sin(phi * 10)) ** 2);   // girls: a flared skirt to the knee
      else skirt(0.03, -0.3, 0.215, 0.26, cloth(Q.dark));                                // tunic skirt
      // tassets: rounded steel-edged leather flaps over the skirt
      [-0.55, 0, 0.55, Math.PI - 0.5, Math.PI + 0.5].forEach((a, i) => {
        const w = i < 3 ? 0.42 : 0.5, fl = part(band((u, v) => {
          const phi = a + (u - 0.5) * w, round = 1 - 0.25 * ((u - 0.5) * 2) ** 2, r = lerp(0.225, 0.27, v) + 0.004, y = lerp(0.02, -0.2 * round, v);
          return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84];
        }, 12, 8), leather(Q.leather), 0, 0, 0, 1.03);
        HIPS.add(fl);
        const rim = part(band((u, v) => { const phi = a + (u - 0.5) * w, round = 1 - 0.25 * ((u - 0.5) * 2) ** 2, r = 0.275, y = -0.2 * round + (v - 0.5) * 0.026; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 12, 2), STEEL, 0, 0, 0, 0);
        HIPS.add(rim);
      });
      cuffs(STEEL, 0.088, 0.066, -0.05, -0.2, GOLD);
      greaves(STEEL, GOLD);
      break;
    }
    case "mage": {
      // long open coat with a high flared collar and gold trim over a cream tunic, shoulder capelet, gem sash
      const coat = cloth(Q.main), coatDark = cloth(Q.dark);
      shell(0.02, 0.53, 0.018, coat, 0.38, 0.62);
      skirt(0.04, -0.74, 0.215, 0.37, coat, 0.62, 0.95);
      // gold trim along both front edges of the coat
      [1, -1].forEach(sd => {
        HIPS.add(part(band((u, v) => { const phi = sd * (lerp(0.62, 0.95, v) + u * 0.06), r = lerp(0.218, 0.373, ease(v)), y = lerp(0.04, -0.74, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0));
        onTorso(part(band((u, v) => { const y = lerp(0.53, 0.02, v), phi = sd * (lerp(0.38, 0.62, v) + u * 0.07), r = torsoR(y) + 0.022; let x = Math.sin(phi) * r, z = Math.cos(phi) * r; if (F && z > 0) z += 0.085 * bustK(x, y) * 1.1; return [x, y, z]; }, 2, 14), GOLD, 0, 0, 0, 0));
      });
      hipTrim(-0.74, 0.373, GOLD, 0.95);
      collar(coatDark, 0.15, 0.11, 0.2, null, 1.05);
      capelet(coatDark, GOLD, 0.16, 0.315, 0.32);
      belt(0.07, cloth(Q.pants, false));
      onTorso(part(new THREE.OctahedronGeometry(0.03, 1), toon("#c070ff", { emissive: "#7a2cff", emissiveIntensity: 1.1 }), 0, 0.07, torsoR(0.07) + 0.045, 0));
      cuffs(coatDark, 0.09, 0.07, -0.13, -0.21, GOLD);
      break;
    }
    case "acolyte": {
      // crimson cassock to the ankles with a white front panel, white capelet with gold trim, gold medallion, rope belt
      const red = cloth(Q.main), white = cloth(Q.light);
      skirt(0.04, -0.78, 0.21, 0.33, red);
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 0.42, r = lerp(0.214, 0.335, ease(v)), y = lerp(0.03, -0.78, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 8, 14), white, 0, 0, 0, 0));
      [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (0.21 + u * 0.03), r = lerp(0.216, 0.337, ease(v)), y = lerp(0.03, -0.78, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0)));
      hipTrim(-0.78, 0.334, GOLD);
      capelet(white, GOLD, 0.21, 0.345);
      J.neck.add(part(smoothLathe([[0.1, 0.0], [0.088, 0.035], [0.082, 0.06]], 24, 8), white, 0, -0.02, 0, 1.03));   // white collar
      // gold medallion on the chest
      medallion(0.32, torsoR(0.3) + 0.03 + (F ? 0.08 : 0), GOLD);
      belt(0.05, cloth(Q.accent, false), cloth(Q.accent, false), 0.022);
      [0.06, 0.1].forEach((x, i) => { const t = part(limb(0.014, 0.01, 0.22 - i * 0.04, 0, 0.5, 10), cloth(Q.accent), x, 0.02, 0.17, 0); t.rotation.z = 0.08; HIPS.add(t); });
      cuffs(white, 0.09, 0.075, -0.12, -0.2, GOLD);
      break;
    }
    case "thief": {
      // bare arms with bandage wraps, dark sleeveless top under a short leather vest, big red scarf with long tails,
      // low slung belt with a dagger sheath and pouches, fingerless gloves, shin wraps
      const vest = leather(Q.leather);
      shell(0.17, 0.5, 0.02, vest, 0.5, 0.65);
      [1, -1].forEach(sd => onTorso(part(band((u, v) => { const y = lerp(0.5, 0.17, v), phi = sd * (lerp(0.5, 0.65, v) + u * 0.05), r = torsoR(y) + 0.024; let x = Math.sin(phi) * r, z = Math.cos(phi) * r; if (F && z > 0) z += 0.085 * bustK(x, y) * 1.1; return [x, y, z]; }, 2, 12), metal("#9aa0a8", false), 0, 0, 0, 0)));
      scarf(cloth(Q.accent));
      // slung belt, tilted, with a sheathed dagger at the back and two pouches
      const belt2 = part(new THREE.TorusGeometry(0.225, 0.02, 10, 40), leather("#2a1d17", false), 0, -0.02, 0, 0);
      belt2.rotation.set(Math.PI / 2 + 0.12, 0, 0.15); belt2.scale.set(1, 0.84, 1); HIPS.add(belt2);
      const sheath = part(limb(0.03, 0.016, 0.22, 0, 0.5, 12), leather("#1e1612", false), -0.12, -0.02, -0.17, 1.03); sheath.rotation.set(0.3, 0, 1.2); HIPS.add(sheath);
      pouch(0.2, 0.08, leather("#4a3424", false), leather("#2a1d17", false)); pouch(-0.2, 0.06, leather("#4a3424", false), leather("#2a1d17", false));
      // bandages on the forearms, a band on the upper arm, fingerless gloves
      const wrap = cloth("#d8cfbc");
      [J.lEl, J.rEl].forEach(e => {
        e.add(part(smoothLathe([[0.068, -0.03], [0.07, -0.08], [0.062, -0.15], [0.058, -0.19]], 20, 10), wrap, 0, 0, 0, 1.03));
        e.add(part(new THREE.TorusGeometry(0.056, 0.016, 10, 22), leather("#2a1d17", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2));
      });
      [J.lSh, J.rSh].forEach(s => s.add(part(new THREE.TorusGeometry(0.07, 0.012, 8, 22), leather("#2a1d17", false), 0, -0.12, 0, 0).rotateX(Math.PI / 2)));
      [J.lKn, J.rKn].forEach(k => k.add(part(smoothLathe([[0.108, -0.1], [0.104, -0.16], [0.098, -0.22], [0.094, -0.25]], 20, 10), wrap, 0, 0, 0, 1.03)));
      break;
    }
    case "archer": {
      // green tunic with a laced leather corset, short hooded capelet, tunic skirt with a notched hem,
      // bracer on the bow arm, quiver on the back
      const corset = leather(Q.leather);
      shell(0.06, 0.36, 0.02, corset);
      for (let i = 0; i < 4; i++) [1, -1].forEach(sd => {          // criss-cross lacing at the front
        const y = 0.1 + i * 0.065;
        const l = onTorso(part(limb(0.006, 0.006, 0.07, 0, 0.5, 6), cloth("#e8d8b0", false), 0, y + 0.03, torsoR(y) + 0.028 + (F ? 0.06 * bustK(0.04, y) : 0), 0)); l.rotation.z = sd * 0.9;
      });
      torsoTrim(0.36, 0.026, leather("#4a2e1a", false), 0, 0.01); torsoTrim(0.06, 0.026, leather("#4a2e1a", false), 0, 0.01);
      capelet(cloth(Q.dark), leather(Q.leatherDark, false), 0.2, 0.34);
      // hood resting behind the neck
      const hood = part(new THREE.SphereGeometry(0.14, 24, 16, 0, TAU, 0, Math.PI * 0.6), cloth(Q.dark), 0, c.top - 0.02, -0.12, 1.03);
      hood.rotation.x = -2.2; hood.scale.set(1.05, 0.8, 0.7); J.spine.add(hood);
      skirt(0.03, -0.28, 0.215, 0.27, cloth(Q.main), 0, 0, phi => 0.25 * Math.max(0, Math.cos(phi * 6)) ** 4);
      cuffs(leather("#5a3a22"), 0.084, 0.066, -0.06, -0.2, null, [J.lEl]);
      J.rEl.add(part(new THREE.TorusGeometry(0.058, 0.016, 10, 22), leather("#5a3a22", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2));
      // quiver with fletched arrows and a strap across the chest
      const q = new THREE.Group();
      q.add(part(limb(0.06, 0.05, 0.42, 0.04, 0.5, 18), leather("#6a4426", false), 0, 0.21, 0, 1.03));
      q.add(part(new THREE.TorusGeometry(0.062, 0.01, 8, 22), GOLD, 0, 0.2, 0, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 5; i++) {
        const ax = Math.cos(i * 1.3) * 0.025, az = Math.sin(i * 1.3) * 0.025;
        q.add(part(limb(0.005, 0.005, 0.2, 0, 0.5, 6), toon("#c9a35a"), ax, 0.42, az, 0));
        const f = part(new THREE.SphereGeometry(0.03, 10, 8), cloth(i % 2 ? "#e8443a" : "#f2efe6", false), ax, 0.4, az, 0); f.scale.set(0.15, 1.2, 1); f.rotation.y = i; q.add(f);
      }
      q.position.set(0.08, 0.15, -0.2); q.rotation.set(0.15, 0, -0.45); J.spine.add(q);
      { const s = onTorso(part(new THREE.TorusGeometry(0.23, 0.012, 8, 40), leather("#4a2e1a", false), 0, 0.3, 0, 0)); s.rotation.set(0.05, 0, -0.8); s.scale.set(1, 1, 0.95); }
      belt(0.02, leather("#4a2e1a", false));
      pouch(-0.2, 0.06, leather("#6a4426", false), leather("#4a2e1a", false));
      break;
    }
    case "merchant": {
      // cream shirt with rolled sleeves, open leather waistcoat, long work apron, kerchief, wide belt with coin pouches
      const vest = leather(Q.main);
      shell(0.1, 0.52, 0.02, vest, 0.42, 0.55);
      [0.18, 0.28, 0.38].forEach(y => [1, -1].forEach(sd => onTorso(part(new THREE.SphereGeometry(0.012, 10, 8), GOLD, Math.sin(sd * 0.58) * (torsoR(y) + 0.024), y, Math.cos(0.58) * (torsoR(y) + 0.024), 0))));
      // apron: a long front panel from the waist to the knees, with a pocket
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 1.6, r = lerp(0.222, 0.25, v) + 0.006, y = lerp(0.06, -0.5, v) - 0.04 * ((u - 0.5) * 2) ** 2 * v; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.86]; }, 20, 12), leather(Q.leather), 0, 0, 0, 1.03));
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 0.7, r = lerp(0.235, 0.245, v) + 0.016, y = lerp(-0.12, -0.26, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.86]; }, 10, 6), leather("#5a3c22"), 0, 0, 0, 1.02));
      scarf(cloth(Q.accent), false);
      { const knot = part(new THREE.ConeGeometry(0.05, 0.09, 16), cloth(Q.accent), 0, -0.06, 0.1, 1.03); knot.rotation.x = Math.PI; knot.scale.z = 0.4; J.neck.add(knot); }
      belt(0.04, leather("#3a2414", false), GOLD, 0.034);
      pouch(0.21, 0.04, toon("#c9a35a", { kind: "leather" }), leather("#7a1f1f", false)); pouch(-0.21, 0.04, toon("#c9a35a", { kind: "leather" }), leather("#7a1f1f", false));
      cuffs(cloth(shade(Q.light, 0.92)), 0.088, 0.08, 0.0, -0.05);                                    // rolled-up sleeves at the elbow
      [J.lEl, J.rEl].forEach(e => e.add(part(new THREE.TorusGeometry(0.06, 0.017, 10, 22), leather("#5a3c22", false), 0, -0.215, 0, 0).rotateX(Math.PI / 2)));
      break;
    }
    case "hero": {
      // Hero, after the player's own sprite sheets.
      // Male: a dark armoured long coat with red facings, open below the belt, a red standing collar, a round gem
      // buckle, layered shoulder plates, banded forearms, knee guards and a long red cape with a pale hem.
      // Female: a red bodice with pale shoulder trims, a dark laced waist with a gold clasp, a short dark skirt under
      // red coat tails, thigh-high stockings, and the red cape with a thick pale collar and a white emblem.
      const COAT = cloth(Q.main), COAT_D = cloth(shade(Q.main, 0.8)), RED = cloth(Q.accent), RED_D = cloth(shade(Q.accent, 0.75));
      const SILVER = metal(Q.trim), SILVER1 = metal(Q.trim, false), DARKM = metal(mix(Q.main, "#6a6a70", 0.35)), DARKM1 = metal(mix(Q.main, "#6a6a70", 0.35), false);
      const REDM = metal(shade(Q.accent, 1.05)), REDM1 = metal(shade(Q.accent, 1.05), false), PALE = cloth(Q.light), GEM = toon(shade(Q.accent, 1.25), { kind: "metal" });
      if (!F) {
        shell(0.02, 0.53, 0.02, COAT);                                                 // coat body
        panel(0.04, 0.5, 0.03, RED, 0, 0.2); panel(0.04, 0.5, 0.034, COAT_D, 0, 0.09);   // red facings either side of a dark centre placket
        [1, -1].forEach(sd => onTorso(part(band((u, v) => { const y = lerp(0.5, 0.04, v), phi = sd * (0.2 + u * 0.03), r = torsoR(y) + 0.036; return [Math.sin(phi) * r, y, Math.cos(phi) * r]; }, 2, 12), SILVER1, 0, 0, 0, 0)));
        torsoTrim(0.36, 0.03, SILVER1, 0.24, 0.008); torsoTrim(0.28, 0.03, SILVER1, 0.24, 0.008);   // banded chest plates on the sides
        collar(RED, 0.1, 0.1, 0.125, SILVER1, 1.9);                                    // red standing collar all round
        pauldron(DARKM1, SILVER1, 0.13, 2);
        [J.lSh, J.rSh].forEach(sh => [-0.1, -0.15].forEach(y => { const t = part(new THREE.TorusGeometry(0.075, 0.01, 8, 24), SILVER1, 0, y, 0, 0); t.rotation.x = Math.PI / 2; sh.add(t); }));
        cuffs(DARKM, 0.09, 0.07, -0.04, -0.2, SILVER1);
        [J.lEl, J.rEl].forEach(e => [-0.1, -0.15].forEach(y => { const t = part(new THREE.TorusGeometry(0.082 - (y + 0.1) * 0.2, 0.008, 8, 24), SILVER1, 0, y, 0, 0); t.rotation.x = Math.PI / 2; e.add(t); }));
        // gem belt
        torsoTrim(0.08, 0.03, leather(Q.leather, false), 0, 0.03);
        { const g = new THREE.Group(); g.position.set(0, 0.08, torsoR(0.08) + 0.05); onTorso(g);
          g.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.018, 24).rotateX(Math.PI / 2), SILVER1, 0, 0, 0, 1.03));
          g.add(part(new THREE.SphereGeometry(0.03, 16, 12), GEM, 0, 0, 0.008, 0)).scale.set(1, 1, 0.55); }
        // coat tails: open at the front from the belt, dark outside, red lining showing along the front edges
        skirt(0.04, -0.5, 0.215, 0.29, COAT, 0.32, 0.62, phi => 0.12 * Math.max(0, Math.cos(phi)) ** 2);
        [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (lerp(0.32, 0.62, v) + u * 0.14), r = lerp(0.212, 0.286, ease(v)), y = lerp(0.04, -0.5 + 0.06 * (1 - u), v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 4, 12), RED, 0, 0, 0, 1.03)));
        [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (lerp(0.32, 0.62, v) + u * 0.025), r = lerp(0.212, 0.29, ease(v)) + 0.002, y = lerp(0.04, -0.5, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 12), SILVER1, 0, 0, 0, 0)));
        hipTrim(-0.5, 0.292, SILVER1, 0.62, 0.84, 0.01);
        // knee guards with curved silver rims
        [J.lKn, J.rKn].forEach(k => {
          const cop = part(new THREE.SphereGeometry(0.075, 22, 14, 0, TAU, 0, Math.PI * 0.55), DARKM1, 0, 0.0, 0.055, 1.03); cop.rotation.x = Math.PI / 2; cop.scale.set(1.05, 1.15, 0.7); k.add(cop);
          const rim = part(new THREE.TorusGeometry(0.07, 0.009, 8, 24, Math.PI), SILVER1, 0, -0.01, 0.09, 0); rim.rotation.z = Math.PI; k.add(rim);
        });
        [J.lKn, J.rKn].forEach(k => { const t = part(new THREE.TorusGeometry(0.068, 0.01, 8, 24), SILVER1, 0, -0.33, 0, 0); t.rotation.x = Math.PI / 2; k.add(t); });   // band round the boot top
        cape(RED, 1.12, PALE, 1.08);
        collar(RED, 0.13, 0.11, 0.17, SILVER1, 0.95);                                 // high back of the cape round the neck
      } else {
        shell(0.15, 0.52, 0.018, REDM);                                                // red bodice
        torsoTrim(0.52, 0.024, SILVER1, 0, 0.01);
        shell(0.02, 0.17, 0.016, cloth(shade(Q.main, 0.9)));                           // dark laced waist
        [0.06, 0.1, 0.14].forEach(y => torsoTrim(y, 0.02, RED_D, 0, 0.005));
        { const g = new THREE.Group(); g.position.set(0, 0.09, torsoR(0.09) + 0.035); onTorso(g);
          g.add(part(new THREE.SphereGeometry(0.04, 16, 12), metal("#d8b25a", false), 0, 0, 0, 1.03)).scale.set(1.4, 0.8, 0.45); }
        collar(REDM, 0.07, 0.1, 0.12, SILVER1, 1.9);
        pauldron(REDM1, SILVER1, 0.12, 2);
        [J.lSh, J.rSh].forEach(sh => { const t = part(new THREE.TorusGeometry(0.07, 0.012, 8, 24), PALE, 0, 0.02, 0, 0); t.rotation.x = Math.PI / 2; sh.add(t); });   // pale shoulder trims
        cuffs(DARKM, 0.082, 0.064, -0.04, -0.2, SILVER1);
        [J.lEl, J.rEl].forEach(e => [-0.09, -0.14].forEach(y => { const t = part(new THREE.TorusGeometry(0.076, 0.008, 8, 24), SILVER1, 0, y, 0, 0); t.rotation.x = Math.PI / 2; e.add(t); }));
        skirt(0.03, -0.17, 0.212, 0.25, cloth(shade(Q.main, 0.85)), 0, 0);             // short dark skirt
        hipTrim(-0.17, 0.252, SILVER1, 0, 0.84, 0.008);
        // red coat tails at the sides and back, open at the front
        skirt(0.03, -0.27, 0.214, 0.27, RED, 0.75, 0.95, phi => 0.25 * Math.max(0, Math.cos(phi)) ** 2);
        hipTrim(-0.27, 0.272, SILVER1, 0.95, 0.84, 0.008);
        [J.lKn, J.rKn].forEach(k => { const cop = part(new THREE.SphereGeometry(0.068, 22, 14, 0, TAU, 0, Math.PI * 0.55), cloth(shade(Q.main, 0.7)), 0, 0.0, 0.05, 1.03); cop.rotation.x = Math.PI / 2; cop.scale.set(1.05, 1.15, 0.7); k.add(cop);
          [-0.27, -0.31].forEach(y => { const t = part(new THREE.TorusGeometry(0.066, 0.009, 8, 24), SILVER1, 0, y, 0, 0); t.rotation.x = Math.PI / 2; k.add(t); }); });
        cape(RED, 1.02, PALE, 1.05);
        furRing(J.neck, -0.03, 0.15, PALE, 48, 0.04);                                  // thick pale collar
        // white emblem on the back of the cape: a long diamond
        { const v = 0.42, rr = lerp(0.2, 0.34, Math.sqrt(v)), y = c.top - 0.03 - 1.02 * v, z = -(rr * 0.82 + 0.02 + 0.05 * v) - 0.012;
          const em = part(new THREE.OctahedronGeometry(0.06, 0), PALE, 0, y, z, 0); em.scale.set(0.45, 1.6, 0.12); J.spine.add(em);
          }
      }
      break;
    }
    case "knight": {
      // cuirass under a tabard with an emblem, two-layer pauldrons, cape, tabard flaps front and back
      shell(0.14, 0.52, 0.024, STEEL);
      torsoTrim(0.52, 0.03, GOLD);
      panel(0.06, 0.46, 0.034, cloth(Q.main), 0, 0.55); panel(0.06, 0.46, 0.034, cloth(Q.main), Math.PI, 0.6);
      medallion(0.26, chestZ(0.27) + 0.04, GOLD, 1.2);
      pauldron(STEEL1, GOLD, 0.13, 2);
      cape(cloth(Q.dark), 0.8, GOLD, 0.95);
      hipPanel(0.04, -0.52, 0.215, 0.27, cloth(Q.main), 0, 0.42, 0.35); hipPanel(0.04, -0.52, 0.215, 0.27, cloth(Q.main), Math.PI, 0.45, 0.35);
      [0, Math.PI].forEach(ph => HIPS.add(part(band((u, v) => { const phi = ph + (u - 0.5) * 0.84, k = 1 - 0.35 * Math.abs(u - 0.5) * 2, vv = 0.75 + 0.25 * k, r = lerp(0.215, 0.27, vv) + 0.008, y = lerp(0.04, -0.52, vv) + (v - 0.5) * 0.024; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 12, 2), GOLD, 0, 0, 0, 0)));
      if (F) skirt(0.03, -0.6, 0.212, 0.35, cloth(Q.dark), 0, 0, phi => 0.05 * Math.max(0, Math.sin(phi * 10)) ** 2);   // girls: a long skirt under the tabard
      else skirt(0.03, -0.22, 0.212, 0.25, cloth(Q.pants));
      belt(0.07, leather(Q.leatherDark, false));
      cuffs(STEEL, 0.09, 0.068, -0.05, -0.2, GOLD);
      greaves(STEEL, GOLD);
      break;
    }
    case "assassin": {
      // dark bodysuit, long cloth flaps hanging from the waist front and back, wrapped arms with blade guards,
      // spiked shoulder guards, a long scarf over the mouth (the mask)
      panel(0.12, 0.5, 0.02, leather(Q.leather), 0, 0.7);
      torsoTrim(0.12, 0.024, metal("#8e9298", false), 0, 0.012);
      scarf(cloth(Q.accent));
      [[J.lSh, -1], [J.rSh, 1]].forEach(([sh, sd]) => {
        const g = new THREE.Group(); g.position.copy(sh.position).add(new THREE.Vector3(sd * 0.01, 0.03, 0)); g.rotation.z = -sd * 0.4; g.scale.set(1.05, 0.65, 1); J.spine.add(g);
        g.add(part(new THREE.SphereGeometry(0.1, 24, 14, 0, TAU, 0, Math.PI * 0.5), leather(Q.leatherDark), 0, 0, 0, 1.03));
        for (let i = 0; i < 3; i++) { const sp = part(new THREE.ConeGeometry(0.018, 0.08, 10), metal("#9aa0a8", false), sd * (0.03 + i * 0.03), 0.07 - i * 0.012, -0.02 + i * 0.02, 1.03); sp.rotation.z = -sd * (0.5 + i * 0.25); g.add(sp); }
      });
      hipPanel(0.04, -0.62, 0.22, 0.25, cloth(Q.accent), 0, 0.3, 0.5); hipPanel(0.04, -0.66, 0.22, 0.26, cloth(Q.accent), Math.PI, 0.34, 0.5);
      hipPanel(0.04, -0.5, 0.222, 0.26, cloth(Q.dark), Math.PI * 0.5, 0.18, 0.6); hipPanel(0.04, -0.5, 0.222, 0.26, cloth(Q.dark), -Math.PI * 0.5, 0.18, 0.6);
      const sash = part(new THREE.TorusGeometry(0.225, 0.026, 10, 40), cloth(Q.accent, false), 0, 0.02, 0, 0); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.84, 1); HIPS.add(sash);
      const wrap = cloth(shade(Q.main, 1.4));
      [J.lEl, J.rEl].forEach(e => { e.add(part(smoothLathe([[0.07, -0.02], [0.072, -0.08], [0.064, -0.15], [0.06, -0.2]], 20, 10), wrap, 0, 0, 0, 1.03)); e.add(part(smoothLathe([[0.078, -0.06], [0.076, -0.12], [0.07, -0.18]], 20, 8, -0.9, 1.8), metal("#8e9298"), 0, 0, 0, 1.03)); });
      [J.lKn, J.rKn].forEach(k => k.add(part(smoothLathe([[0.108, -0.06], [0.104, -0.14], [0.098, -0.22], [0.094, -0.25]], 20, 10), wrap, 0, 0, 0, 1.03)));
      break;
    }
    case "rogue": {
      // long open leather coat to mid thigh with a turned-down collar, scarf, belts across the chest, lots of pouches
      const coat = leather(Q.main), coatD = leather(Q.dark);
      shell(0.02, 0.52, 0.02, coat, 0.45, 0.6);
      skirt(0.04, -0.46, 0.22, 0.3, coat, 0.6, 0.85, phi => 0.12 * Math.max(0, Math.cos((phi - Math.PI) * 3)) ** 6);
      collar(coatD, 0.07, 0.12, 0.2, null, 1.25);
      scarf(cloth(Q.accent));
      [1, -1].forEach(sd => { const st = onTorso(part(new THREE.TorusGeometry(0.23, 0.011, 8, 40), leather(Q.leatherDark, false), 0, 0.28, 0, 0)); st.rotation.set(0.05, 0, sd * 0.75); st.scale.set(1, 1, 0.97); });
      belt(0.06, leather(Q.leatherDark, false), metal("#9aa0a8", false));
      pouch(0.21, 0.05, leather(Q.leather, false), leather(Q.leatherDark, false)); pouch(-0.21, 0.05, leather(Q.leather, false), leather(Q.leatherDark, false)); pouch(0.12, -0.17, leather(Q.leather, false), leather(Q.leatherDark, false));
      cuffs(coatD, 0.09, 0.07, -0.1, -0.2);
      [J.lKn, J.rKn].forEach(k => k.add(part(new THREE.TorusGeometry(0.11, 0.014, 8, 26), leather(Q.leatherDark, false), 0, -0.14, 0, 0).rotateX(Math.PI / 2)));
      break;
    }
    case "hunter": {
      // leather chest armour over a tunic, fur-trimmed capelet with a hood, long belt flaps, big bracer and fur boots
      shell(0.08, 0.46, 0.022, leather(Q.leather));
      [0.16, 0.26, 0.36].forEach(y => torsoTrim(y, 0.026, leather(Q.leatherDark, false), 0, 0.006));
      capelet(cloth(Q.dark), null, 0.22, 0.34);
      furRing(J.spine, c.top - 0.24, 0.335, cloth("#d6c6a4", false), 48, 0.03).scale.set(1, 0.82, 1);
      const hood = part(new THREE.SphereGeometry(0.145, 24, 16, 0, TAU, 0, Math.PI * 0.6), cloth(Q.dark), 0, c.top - 0.02, -0.13, 1.03); hood.rotation.x = -2.2; hood.scale.set(1.05, 0.8, 0.7); J.spine.add(hood);
      skirt(0.03, -0.3, 0.215, 0.27, cloth(Q.main), 0, 0, phi => 0.25 * Math.max(0, Math.cos(phi * 6)) ** 4);
      hipPanel(0.04, -0.42, 0.225, 0.27, leather(Q.leather), 0, 0.2, 0.3);
      belt(0.03, leather(Q.leatherDark, false));
      cuffs(leather(Q.leather), 0.09, 0.07, -0.04, -0.2, null, [J.lEl]);
      J.rEl.add(part(new THREE.TorusGeometry(0.06, 0.017, 10, 22), leather(Q.leatherDark, false), 0, -0.215, 0, 0).rotateX(Math.PI / 2));
      [J.lKn, J.rKn].forEach(k => furRing(k, -0.17, 0.128, cloth("#d6c6a4", false), 32, 0.026));
      const q = new THREE.Group();
      q.add(part(limb(0.065, 0.055, 0.46, 0.04, 0.5, 18), leather(Q.leather, false), 0, 0.23, 0, 1.03));
      q.add(part(new THREE.TorusGeometry(0.067, 0.01, 8, 22), GOLD, 0, 0.22, 0, 0).rotateX(Math.PI / 2));
      for (let i = 0; i < 6; i++) { const ax = Math.cos(i * 1.1) * 0.028, az = Math.sin(i * 1.1) * 0.028; q.add(part(limb(0.005, 0.005, 0.2, 0, 0.5, 6), toon("#c9a35a"), ax, 0.44, az, 0)); const f = part(new THREE.SphereGeometry(0.03, 10, 8), cloth(i % 2 ? "#8a3a2a" : "#e8e0cc", false), ax, 0.42, az, 0); f.scale.set(0.15, 1.2, 1); f.rotation.y = i; q.add(f); }
      q.position.set(0.08, 0.13, -0.21); q.rotation.set(0.15, 0, -0.45); J.spine.add(q);
      break;
    }
    case "bard": {
      // flared long coat with wide cuffs over a light shirt, a ruffled collar, sash with a hanging tail, half cape
      const coat = cloth(Q.main);
      shell(0.02, 0.5, 0.02, coat, 0.5, 0.55);
      skirt(0.04, -0.5, 0.22, 0.36, coat, 0.55, 0.95);
      [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (lerp(0.55, 0.95, v) + u * 0.06), r = lerp(0.223, 0.363, ease(v)), y = lerp(0.04, -0.5, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0)));
      hipTrim(-0.5, 0.362, GOLD, 0.95);
      J.neck.add(part(smoothLathe([[0.13, 0.0], [0.11, 0.03], [0.09, 0.05]], 28, 6), cloth(Q.light), 0, -0.03, 0, 1.03));      // ruff
      { const half = part(band((u, v) => { const phi = Math.PI * 0.35 + u * Math.PI * 0.85, r = lerp(0.2, 0.33, Math.sqrt(v)), y = c.top - 0.03 - 0.5 * v; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82 - 0.02]; }, 24, 12), cloth(Q.accent), 0, 0, 0, 1.03); J.spine.add(half); }
      const sash = part(new THREE.TorusGeometry(0.2, 0.03, 10, 40), cloth(Q.accent, false), 0, 0.05, 0, 0); sash.rotation.set(Math.PI / 2 + 0.1, 0, 0); sash.scale.set(1, 0.84, 1); onTorso(sash);
      { const t = part(limb(0.03, 0.02, 0.3, 0.1, 0.4, 12), cloth(Q.accent), -0.12, 0.0, 0.17, 1.03); t.rotation.z = -0.15; t.scale.set(1.4, 1, 0.5); HIPS.add(t); }
      cuffs(cloth(Q.dark), 0.1, 0.075, -0.1, -0.2, GOLD);
      break;
    }
    case "wizard": {
      // long closed robe with a tall pointed collar, wide pointed shoulder mantle, gold trims, belt with a big gem
      const robe = cloth(Q.main), robeD = cloth(Q.dark);
      skirt(0.04, -0.8, 0.21, 0.38, robe);
      HIPS.add(part(band((u, v) => { const phi = (u - 0.5) * 0.3, r = lerp(0.212, 0.382, ease(v)) + 0.004, y = lerp(0.04, -0.8, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 4, 14), GOLD, 0, 0, 0, 0));
      hipTrim(-0.8, 0.383, GOLD);
      collar(robeD, 0.2, 0.11, 0.22, null, 1.15);
      { const m = part(band((u, v) => { const phi = u * TAU, pts = 0.5 + 0.5 * Math.cos(phi * 5), r = lerp(0.085, 0.34, Math.sin(Math.min(1, v * 1.6) * Math.PI / 2)), y = c.top + 0.03 - (0.2 + 0.08 * pts) * v - 0.04 * v * v; return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.82]; }, 70, 12), robeD, 0, 0, 0, 1.03); J.spine.add(m); }
      belt(0.06, cloth(Q.pants, false), toon("#5a7cff", { emissive: "#2a4aff", emissiveIntensity: 1.0 }));
      panel(0.08, 0.5, 0.012, GOLD, 0, 0.04, 0);
      cuffs(robeD, 0.11, 0.08, -0.12, -0.22, GOLD);
      break;
    }
    case "seer": {
      // layered sage robe: long open coat over a light under-robe, hood resting behind, tasselled shoulder mantle,
      // a book-pouch on the belt
      const coat = cloth(Q.dark);
      skirt(0.04, -0.78, 0.21, 0.33, cloth(Q.light));
      shell(0.02, 0.53, 0.02, coat, 0.3, 0.5);
      skirt(0.05, -0.7, 0.22, 0.37, coat, 0.5, 0.8);
      capelet(cloth(Q.main), GOLD, 0.2, 0.33);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3, t = part(limb(0.012, 0.018, 0.06, 0, 0.5, 8), GOLD, Math.sin(a) * 0.335, c.top - 0.2, Math.cos(a) * 0.335 * 0.82, 0); J.spine.add(t); }
      const hood = part(new THREE.SphereGeometry(0.15, 24, 16, 0, TAU, 0, Math.PI * 0.6), cloth(Q.main), 0, c.top - 0.02, -0.13, 1.03); hood.rotation.x = -2.2; hood.scale.set(1.05, 0.8, 0.7); J.spine.add(hood);
      belt(0.06, leather(Q.leatherDark, false));
      { const bk = part(new THREE.BoxGeometry(0.1, 0.13, 0.04, 2, 2, 2), leather(Q.accent, false), 0.21, -0.06, 0.06, 1.04); bk.rotation.y = 0.9; HIPS.add(bk); }
      cuffs(cloth(Q.main), 0.1, 0.075, -0.1, -0.2, GOLD);
      break;
    }
    case "priest": {
      // ivory robe to the ankles with a wine scapular front and back, gold-trimmed capelet with a tall collar and a big medallion
      const robe = cloth(Q.light), stole = cloth(Q.main);
      skirt(0.04, -0.8, 0.21, 0.35, robe);
      hipPanel(0.04, -0.8, 0.216, 0.356, stole, 0, 0.26, 0); hipPanel(0.04, -0.8, 0.216, 0.356, stole, Math.PI, 0.26, 0);
      [1, -1].forEach(sd => HIPS.add(part(band((u, v) => { const phi = sd * (0.26 + u * 0.03), r = lerp(0.222, 0.362, ease(v)), y = lerp(0.04, -0.8, v); return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.84]; }, 2, 14), GOLD, 0, 0, 0, 0)));
      hipTrim(-0.8, 0.354, GOLD);
      panel(0.04, 0.46, 0.022, stole, 0, 0.26); panel(0.04, 0.46, 0.022, stole, Math.PI, 0.3);
      capelet(robe, GOLD, 0.24, 0.35);
      collar(robe, 0.12, 0.1, 0.15, null, 1.2);
      medallion(0.25, chestZ(0.25) + 0.035, GOLD, 1.3);
      belt(0.05, cloth(Q.accent, false), GOLD, 0.02);
      cuffs(robe, 0.1, 0.08, -0.12, -0.21, GOLD);
      break;
    }
    case "monk": {
      // martial artist: sleeveless top, wide sash with long tails, big prayer beads, wrapped forearms and shins
      panel(0.1, 0.5, 0.018, cloth(Q.main), 0, 1.3);
      torsoTrim(0.5, 0.02, GOLD, 0, 0.01);
      const sash = part(new THREE.TorusGeometry(0.225, 0.04, 12, 40), cloth(Q.accent, false), 0, 0.03, 0, 1.03); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.84, 1); HIPS.add(sash);
      [[-0.13, 0.12], [-0.06, -0.1]].forEach(([x, rz], i) => { const t = part(limb(0.035, 0.024, 0.46 - i * 0.08, 0.1, 0.4, 12), cloth(Q.accent), x, 0.0, -0.17, 1.03); t.rotation.set(-0.15, 0, rz); t.scale.set(1.5, 1, 0.5); HIPS.add(t); });
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, b = part(new THREE.SphereGeometry(i === 0 ? 0.028 : 0.02, 12, 10), leather("#4a2e1a", false), Math.sin(a) * 0.15, c.top - 0.06 - Math.cos(a) * 0.05 - (1 - Math.cos(a)) * 0.04, Math.cos(a) * 0.12 + 0.02, 0); J.spine.add(b); }
      const wrap = cloth(shade(Q.light, 0.95));
      [J.lEl, J.rEl].forEach(e => e.add(part(smoothLathe([[0.07, -0.03], [0.07, -0.09], [0.062, -0.16], [0.058, -0.2]], 20, 10), wrap, 0, 0, 0, 1.03)));
      [J.lKn, J.rKn].forEach(k => k.add(part(smoothLathe([[0.108, -0.1], [0.104, -0.16], [0.098, -0.22], [0.094, -0.25]], 20, 10), wrap, 0, 0, 0, 1.03)));
      break;
    }
    case "blacksmith": {
      // bare strong arms, heavy leather apron to the knees, one steel shoulder plate, thick gloves, tool belt
      panel(0.08, 0.48, 0.022, leather(Q.main), 0, 0.85);
      hipPanel(0.06, -0.52, 0.228, 0.27, leather(Q.main), 0, 0.85, 0.1);
      { const s1 = onTorso(part(new THREE.TorusGeometry(0.23, 0.014, 8, 40), leather(Q.leatherDark, false), 0, 0.42, 0, 0)); s1.rotation.set(0.1, 0, 0.95); }
      { const g = new THREE.Group(); g.position.copy(J.lSh.position).add(new THREE.Vector3(-0.01, 0.04, 0)); g.rotation.z = 0.4; g.scale.set(1.12, 0.72, 1.05); J.spine.add(g); g.add(part(new THREE.SphereGeometry(0.12, 28, 16, 0, TAU, 0, Math.PI * 0.52), STEEL1, 0, 0, 0, 1.03)); g.add(part(new THREE.TorusGeometry(0.12, 0.012, 8, 36), GOLD, 0, -0.005, 0, 0).rotateX(Math.PI / 2)); }
      belt(0.04, leather(Q.leatherDark, false), metal("#9aa0a8", false), 0.036);
      [[0.2, 0.06], [-0.2, 0.06], [0.0, -0.21]].forEach(([x, z]) => pouch(x, z, leather(Q.leather, false), leather(Q.leatherDark, false)));
      { const hm = part(limb(0.012, 0.012, 0.16, 0, 0.5, 8), leather("#5a3c22", false), -0.17, -0.02, 0.12, 0); hm.rotation.z = 0.3; HIPS.add(hm); hm.add(part(new THREE.BoxGeometry(0.07, 0.035, 0.035), STEEL1, 0, -0.16, 0, 1.03)); }
      cuffs(leather(Q.leatherDark), 0.088, 0.07, -0.08, -0.2);
      break;
    }
    case "alchemist": {
      // long open lab coat in a light colour over a waistcoat, belt of potion vials, satchel, gloves, goggles-free
      const coat = cloth(Q.light);
      panel(0.08, 0.48, 0.02, leather(Q.main), 0, 0.55);
      shell(0.02, 0.53, 0.032, coat, 0.48, 0.62);
      skirt(0.04, -0.6, 0.23, 0.34, coat, 0.62, 0.85);
      collar(coat, 0.07, 0.12, 0.19, null, 1.25);
      belt(0.05, leather(Q.leatherDark, false));
      ["#8acb5a", "#d0605a", "#5aa0d8", "#e0c050", "#b07ad8"].forEach((col, i) => {
        const a = -0.9 + i * 0.45, v1 = part(limb(0.018, 0.022, 0.07, 0.3, 0.7, 10), toon(col, { transparent: true, opacity: 0.85 }), Math.sin(a) * 0.235, 0.02, Math.cos(a) * 0.235 * 0.84, 1.03);
        HIPS.add(v1); v1.add(part(limb(0.01, 0.01, 0.02, 0, 0.5, 6), leather("#7a5a3a", false), 0, 0.02, 0, 0));
      });
      { const sat = part(new THREE.SphereGeometry(0.075, 20, 14), leather(Q.leather, false), -0.21, -0.07, -0.02, 1.04); sat.scale.set(0.7, 1, 1.1); HIPS.add(sat); const st = onTorso(part(new THREE.TorusGeometry(0.23, 0.011, 8, 40), leather(Q.leatherDark, false), 0, 0.27, 0, 0)); st.rotation.set(0.05, 0, -0.8); }
      cuffs(leather(Q.leatherDark), 0.08, 0.066, -0.14, -0.21, null);
      break;
    }
  }
}
