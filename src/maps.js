// World maps: town, the eight fields and the seven dungeons of the Monster Database.
// A = helpers from main.js. Monsters for each map come from their "Area" in the database.
import * as THREE from "./lib/three.min.js";
import * as E from "./env.js";
import * as B from "./buildings.js";
import * as M from "./models.js";
import { MONSTERS } from "./data.js";
import { CITIES, CITY_ORDER } from "./cities.js";

// how many of each monster a map holds: normal monsters share ~44 spots, mini-bosses and bosses come alone
function areaSpawns(area, xr, zr, normal = 44) {
  const list = Object.entries(MONSTERS).filter(([, m]) => m.area === area);
  const normals = list.filter(([, m]) => !m.mini && !m.boss);
  const each = Math.max(3, Math.round(normal / Math.max(1, normals.length)));
  return list.map(([id, m]) => [id, m.mini || m.boss ? 1 : each, xr, zr]);
}
const pick = (ids, n, xr, zr) => ids.map(id => [id, MONSTERS[id]?.boss || MONSTERS[id]?.mini ? 1 : n, xr, zr]);

export function createMaps(A) {
  const rand = (a, b) => A.rand(a, b);
  const R = Math.PI;
  // shared models (main.js addPiece): trees, palms, rocks and bamboo drawn from a few variants, in batches.
  // Each helper calls rand() exactly like the E./B. call it replaces, so the rest of the map stays where it was.
  const TP = (a, b, o = {}) => { const base = (a + b) / 2, s = rand(a, b); return { key: "tree:" + JSON.stringify(o) + ":" + base.toFixed(2), s: s / base, build: lo => E.tree(base, { ...o, lo }) }; };
  const PP = (a, b) => { const base = (a + b) / 2, s = rand(a, b); return { key: "palm:" + base.toFixed(2), s: s / base, build: lo => E.palm(base, lo) }; };
  const RP = (a, b, moss = true) => { const base = (a + b) / 2, s = rand(a, b); return { key: "rock:" + moss + ":" + base.toFixed(2), s: s / base, build: () => E.rock(base, moss) }; };
  const BP = (n, a, b) => { const base = (a + b) / 2, s = rand(a, b); return { key: "bamboo:" + n + ":" + base.toFixed(2), s: s / base, build: () => B.bambooClump(n, base) }; };
  const scatter = (n, free, r, make, rad = 0.9, area = A.area()) => { for (let i = 0; i < n; i++) { const [x, z] = A.freeSpot(area, free, r); A.obstacle(make(), x, z, rad); } };

  // ---------------------------------------------------------------- town
  const townFree = (x, z) => Math.hypot(x, z) > 15 && Math.abs(x) > 3.6 && Math.abs(z) > 3.6;
  function buildTown() {
    E.reseed(7);
    A.setBounds(44, 44);
    A.ground(100, 100, "grass", 7);
    A.patch(E.texturedPatch(28, 28, "cobble", 3.2, 0.025, "circle"));
    A.patch(E.texturedPatch(96, 5.5, "dirt", 5, 0.02), 0, 0);
    A.patch(E.texturedPatch(5.5, 96, "dirt", 5, 0.021), 0, 0, R / 2, true);
    A.obstacle(M.tugu(), 0, 0, 3.4);
    // gates on the three roads that lead out of town
    A.gate(0, -37, 0);
    // north-east: shops and joglo houses
    A.solid(B.toko("#2f7fbf"), 9.5, -19, 5, 4, -R / 2);
    A.solid(B.toko("#d6453a", "#f4ead8"), 9.5, -27, 5, 4, -R / 2);
    A.solid(B.joglo(6, 5, "#efe2c4", "#9c4a2a"), 22, -18, 6, 5, 0);
    A.solid(B.joglo(6, 5, "#f3e6cf", "#7a3c22"), 33, -20, 6, 5, 0);
    A.solid(B.lumbung(), 24, -31, 2.6, 2.2, 0.3);
    A.solid(B.sumur(), 17, -9.5, 1.6, 1.6, 0);
    A.solid(B.benchTree(), 30, -8, 2.6, 2.6, 0);
    // north-west: rumah gadang, limasan
    A.solid(B.rumahGadang(8, 4.6), -22, -20, 8.5, 5, 0);
    A.solid(B.limasan(6, 4.6, "#e8d8b8", "#7a3c22"), -10, -27, 5, 6.5, R / 2);
    A.solid(B.limasan(6, 4.6, "#f2e2c2", "#8a3f26"), -34, -18, 6, 6.5, 0);
    A.solid(B.joglo(5, 4.5, "#e8dcc0", "#9c4a2a"), -33, -31, 5, 4.5, 0.1);
    // south-west: pendopo with gamelan, rice barns, a well, the night-watch hut
    A.solid(B.pendopo(7), -22, 21, 7.5, 7.5, 0);
    A.solid(B.lumbung(), -34, 18, 2.6, 2.2, 0.2);
    A.solid(B.lumbung(), -33, 26, 2.6, 2.2, -0.1);
    A.solid(B.sumur(), -11, 21, 1.6, 1.6, 0);
    A.solid(B.posRonda(), -32, 6, 2.2, 1.8, 0);
    A.solid(B.rumahGadang(7, 4.4, "#2a221e"), -12, 33, 7.5, 5, R);
    // south-east: market street
    A.obstacle(M.warung("#d6453a"), -12, 8, 1.7, 0.3);
    A.obstacle(M.warung("#2f7fbf"), -15, 3.8, 1.7, 1.2);
    A.obstacle(M.warung("#3b9a4f"), 11, 9, 1.7, -0.3);
    A.solid(B.toko("#3b9a4f"), 9.5, 20, 5, 4, -R / 2);
    A.solid(B.toko("#f2a23a", "#efe0c8"), 9.5, 28, 5, 4, -R / 2);
    A.solid(B.toko("#c4407e", "#f4e4ec"), -9.5, -19, 5, 4, R / 2);         // the salon
    A.solid(B.toko("#2f8a8a", "#e8efe8"), -9.5, 27, 5, 4, R / 2);          // the tailor
    A.solid(B.joglo(6, 5, "#f1e4c8", "#8a3f26"), 24, 20, 6, 5, R);
    A.solid(B.limasan(6, 4.6, "#e8dcc0", "#9c4a2a"), 35, 24, 6, 6.5, R);
    A.solid(B.gerobak(), 17, 5, 1.7, 1.1, 0.2);
    A.solid(B.gerobak(), -20, -5, 1.7, 1.1, -0.4);
    A.solid(B.posRonda(), 32, 6, 2.2, 1.8, R);
    // street lamps along the roads
    for (const d of [17, 26, 34]) for (const s of [-1, 1]) { A.obstacle(B.lamp(), d * s, 3.6, 0.2); A.obstacle(B.lamp(), 3.6, d * s, 0.2); }
    // a ring of trees around town (roads left open)
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * R * 2, rr = 41 + Math.sin(i * 3.1) * 1.5, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (Math.abs(z) < 6 || Math.abs(x) < 6) continue;
      A.obstacle(i % 3 ? PP(4.5, 6) : TP(1.1, 1.4), x, z, 0.8);
    }
    A.fence(-27, -11, 8, 0); A.fence(27, -11.5, 6, 0); A.fence(-27, 12, 9, 0); A.fence(40, 15, 9, R / 2);
    for (let i = 0; i < 6; i++) A.obstacle(RP(0.6, 1.1), ...A.freeSpot({ x: 40, z: 40 }, townFree, 1.2), 0.7);
    A.townNPCs();
    townExits("kota");
    // the north road ends at the Ghoib Gate, whose master sends you to the other cities
    A.ghoibGate("kota", 0, -30, 0);
    // the Balai Kota (Town Hall): masters of the second jobs
    A.solid(B.pendopo(5), 22, 33, 5.5, 5.5, 0);
    A.portal(22, 28.5, "balai", [0, 10], "Balai Kota", "Town Hall · job masters", "#ffcf6a");
    A.petNpc(-11, -12);
    // the blue shop on the north road is the weapon and clothing store
    A.portal(6.2, -19, "toko", [0, 4], "Toko Senjata & Baju", "Weapon & Clothing Shop", "#ffcf6a");
    // the smith, herbalist, cake shop, salon and tailor each work inside their own building
    door("kota", "smith", 9.5, -27, -R / 2); door("kota", "alat", 9.5, 20, -R / 2); door("kota", "kue", 9.5, 28, -R / 2);
    door("kota", "salon", -9.5, -19, R / 2); door("kota", "tailor", -9.5, 27, R / 2);
    // more houses in the gaps between the old ones (never on the roads)
    const KH = [() => B.joglo(5.4, 4.6, "#efe2c4", "#9c4a2a"), () => B.limasan(5, 4.2, "#e8d8b8", "#7a3c22"), () => B.joglo(5, 4.4, "#f3e6cf", "#7a3c22"), () => B.lumbung()];
    for (let i = 0, n = 0; i < 160 && n < 10; i++) {
      const a = rand(0, R * 2), rr = rand(19, 36), x = Math.cos(a) * rr, z = Math.sin(a) * rr, big = n % 4 !== 3, rad = big ? 4.3 : 2;
      if (Math.abs(x) < 7 || Math.abs(z) < 7 || A.blocked(x, z, rad)) continue;
      A.solid(KH[n % 4](), x, z, big ? 6 : 2.6, big ? 6 : 2.2, Math.abs(x) > Math.abs(z) ? (x > 0 ? -R / 2 : R / 2) : (z > 0 ? R : 0)); n++;
    }
    A.decorate({ x: 42, z: 42 }, townFree, { bush: 22, stump: 3, moss: 12, grass: 3000 });
  }

  // ================================================================ field maps
  // Each database area is split into 2-3 maps by monster level, Ragnarok style: the weakest, passive monsters
  // sit next to town, stronger and aggressive ones further out. Maps connect edge to edge.
  const BX = 46, BZ = 34;
  const SIDE = { E: [BX - 3, 0], W: [-BX + 3, 0], N: [0, -BZ + 3], S: [0, BZ - 3] };
  const ARRIVE = { E: [BX - 9, 0], W: [-BX + 9, 0], N: [0, -BZ + 9], S: [0, BZ - 9] };
  const TOWN_ARRIVE = { E: [37, 0], W: [-37, 0], N: [0, -37], S: [0, 37] };
  const OPP = { E: "W", W: "E", N: "S", S: "N" };
  // the parts of each area, in level order (sizes add up to the area's monster count)
  const AREAS = [
    ["sawah", "Sawah & Desa", "sawah", [4, 4, 4], [["Sawah Pinggir", "Outskirt Paddies"], ["Pematang Sawah", "Paddy Dikes"], ["Desa Ujung", "Far Village"]]],
    ["pasar", "Kota & Pasar", "pasar", [5, 5, 5], [["Gang Pasar", "Market Alleys"], ["Pasar Raya", "Grand Market"], ["Terminal Bus", "Bus Terminal"]]],
    ["hutan", "Hutan Jawa", "hutan", [4, 4, 4], [["Tepi Hutan Jawa", "Java Forest Edge"], ["Hutan Jati", "Teak Forest"], ["Hutan Dalam", "Deep Forest"]]],
    ["pantai", "Pantai & Pesisir", "pantai", [4, 5], [["Pantai Pasir Putih", "White Sand Beach"], ["Karang Selatan", "Southern Reef"]]],
    ["rawa", "Rawa & Sungai", "rawa", [4, 4], [["Tepi Sungai", "Riverside"], ["Rawa Bakau", "Mangrove Swamp"]]],
    ["hujan", "Hutan Hujan Kalimantan & Sumatra", "hujan", [4, 4], [["Rimba Tepian", "Jungle Edge"], ["Rimba Raya", "Great Jungle"]]],
    ["savana", "Savana & Pulau Timur", "savana", [5, 4], [["Padang Sumba", "Sumba Grassland"], ["Lembah Komodo", "Komodo Valley"]]],
    ["merapi", "Gunung & Kawah", "merapi", [4, 3], [["Lereng Merapi", "Merapi Slopes"], ["Puncak Merapi", "Merapi Summit"]]],
  ];
  // The world grid (see the world map): which map lies on which side of which. [a, side of a, b, side of b, ferry]
  // b's side defaults to the opposite one. Ferries join maps across the sea.
  const LINKS = [
    ["sawah3", "E", "sawah2"], ["sawah2", "E", "sawah1"], ["sawah1", "E", "kota"], ["kota", "E", "pasar1"], ["pasar1", "E", "pasar2"], ["pasar2", "E", "kotaraja"],
    ["hutan3", "E", "hutan2"], ["hutan2", "E", "hutan1"], ["hutan1", "S", "sawah1"], ["pasar3", "S", "pasar1"], ["merapi2", "S", "merapi1"], ["merapi1", "S", "kotaraja"],
    ["sawah1", "S", "rawa1"], ["rawa2", "E", "rawa1"], ["pasar1", "S", "pantai1"], ["pantai1", "E", "pantai2"], ["pantai2", "E", "bandar"], ["kotaraja", "S", "bandar"],
    ["barisan", "S", "hujan1"], ["hujan2", "E", "betang"], ["sumba", "E", "savana1"], ["savana1", "S", "savana2"],
    ["hutan2", "N", "hujan1", "S", true], ["pasar3", "N", "betang", "S", true], ["bandar", "E", "puri", "S", true], ["bandar", "S", "sumba", "W", true],
  ];
  // dungeon entrances: the map, the side of it the dungeon lies on, and the entrance look
  const ENTR = { kubur: ["kota", "S", "house"], candi: ["pasar3", "E", "temple"], kawah: ["merapi2", "E", "crater"], segara: ["pantai2", "S", "seacave"],
                 lembah: ["barisan", "W", "valley"], rimba: ["betang", "E", "jungle"], pura: ["puri", "N", "pura"] };
  const isTown = id => !!CITIES[id];
  const UNIT = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
  const entrPos = (map, side) => { const d = isTown(map) ? 38 : (side === "E" || side === "W" ? BX : BZ) - 7; return [UNIT[side][0] * d, UNIT[side][1] * d]; };
  for (const [kind, [map, side]] of Object.entries(ENTR)) {
    const [x, z] = entrPos(map, side);
    DUNGEONS[kind].exit = [map, [x - UNIT[side][0] * 6, z - UNIT[side][1] * 6]];
  }
  const exitsOf = id => {
    const ex = {}, arrive = (map, side) => (isTown(map) ? TOWN_ARRIVE : ARRIVE)[side];
    for (const [a, sa, b, sb0, ferry] of LINKS) {
      const sb = sb0 || OPP[sa];
      if (a === id) ex[sa] = { to: b, pos: arrive(b, sb), ferry };
      if (b === id) ex[sb] = { to: a, pos: arrive(a, sa), ferry };
    }
    return ex;
  };
  const mapLabel = (to, ferry) => {
    const M2 = CITIES[to] || META[to];
    return ferry ? [`Kapal ke ${M2.name}`, `Boat to ${M2.en}`] : [`Ke ${M2.name}`, `To ${M2.en}${FIELDS[to] ? " · Lv " + FIELDS[to].lv : ""}`];
  };
  // a town's gates and portals, one per linked side; a ferry side gets a pier and a boat instead of a gate
  function townExits(id) {
    for (const [sd, ex] of Object.entries(exitsOf(id))) {
      const [ux, uz] = UNIT[sd], rot = ux ? R / 2 : 0;
      const [nm, en] = mapLabel(ex.to, ex.ferry);
      if (ex.ferry) {
        A.solid(B.pier(12), ux * 40, uz * 40, ux ? 12 : 2.6, ux ? 2.6 : 12, rot);
        A.solid(B.boat(), ux * 40 + (uz ? 4 : 0), uz * 40 + (ux ? 4 : 0), ux ? 1.2 : 4.6, ux ? 4.6 : 1.2, rot + R / 2);
        A.portal(ux * 42, uz * 42, ex.to, ex.pos, nm, en, "#5ac8ff");
      } else {
        A.gate(ux * 37, uz * 37, ux ? R / 2 : 0);
        A.portal(ux * 42, uz * 42, ex.to, ex.pos, nm, en);
      }
    }
    for (const [kind, [map, side, style]] of Object.entries(ENTR)) if (map === id) A.entrance(kind, ...entrPos(map, side), style);
  }
  const townSides = id => [...Object.keys(exitsOf(id)), ...Object.values(ENTR).filter(e => e[0] === id).map(e => e[1])];

  // themes: ground, decoration, border, light
  const THEME = {
    sawah:  { ground: "grass", path: "dirt", sky: "#a7dcf2", border: "trees", light: { fog: [34, 82] },
              decor(free, k) {
                for (let i = 0; i < 26; i++) { const [x, z] = A.freeSpot({ x: BX - 6, z: BZ - 6 }, free, 5); A.patch(E.texturedPatch(8, 8, "paddy", 4, 0.022), x, z); }
                scatter(16, free, 1.5, () => (A.rand(0, 1) < 0.6 ? PP(4.5, 6.5) : TP(1, 1.4)), 0.8);
                scatter(8, free, 1.2, () => RP(0.7, 1.3), 0.7);
                scatter(2, free, 2.5, () => M.gubuk(), 1.8);
                if (k === 2) {                                   // the far village
                  A.solid(B.joglo(6, 5, "#efe2c4", "#9c4a2a"), 16, -16, 6, 5, 0); A.solid(B.limasan(6, 4.6, "#e8d8b8", "#7a3c22"), -16, 16, 6, 6.5, R);
                  A.solid(B.lumbung(), 24, 14, 2.6, 2.2, 0.3); A.solid(B.sumur(), -10, -12, 1.6, 1.6, 0); A.solid(B.posRonda(), 28, -6, 2.2, 1.8, 0);
                }
                A.fence(-20, 10, 14, 0); A.fence(14, -24, 12, 0.2);
              }, cover: { bush: 18, stump: 5, moss: 10, grass: 3000 } },
    pasar:  { ground: "asphalt", path: "cobble", sky: "#b8c8d8", border: "buildings", light: { fog: [32, 78] },
              decor(free, k) {
                const colors = ["#2f7fbf", "#d6453a", "#3b9a4f", "#f2a23a", "#7a3fa0"];
                for (let i = 0; i < 9; i++) { const [x, z] = A.freeSpot({ x: BX - 8, z: BZ - 8 }, free, 2.5); A.obstacle(M.warung(colors[i % 5]), x, z, 1.7, rand(0, 6)); }
                for (let i = 0; i < 4; i++) { const [x, z] = A.freeSpot({ x: BX - 8, z: BZ - 8 }, free, 2); A.solid(B.gerobak(), x, z, 1.7, 1.1, rand(-0.3, 0.3)); }
                for (let i = 0; i < 10; i++) { const [x, z] = A.freeSpot({ x: BX - 5, z: BZ - 5 }, free, 1); A.obstacle(B.lamp(), x, z, 0.2); }
                if (k === 0) { A.solid(B.toko("#6a4a2a", "#e8dcc8"), 12, -10, 5, 4, 0); A.refiner(12, -6.5); }
                if (k === 2) { for (let i = 0; i < 4; i++) A.solid(B.gerobak(), -20 + i * 12, 18, 1.7, 1.1, 0); A.solid(B.pendopo(6), 22, 20, 6.5, 6.5, 0); }
                else for (let i = 0; i < 3; i++) { const [x, z] = A.freeSpot({ x: BX - 12, z: BZ - 10 }, free, 4); A.solid(B.toko(colors[(i + k) % 5]), x, z, 5, 4, 0); }
              }, cover: { bush: 10, stump: 0, moss: 0, grass: 400 } },
    hutan:  { ground: "forest", path: "dirt", sky: "#b8dcc8", border: "forest", light: { hemi: 1.0, sun: 1.6, fog: [28, 70] },
              decor(free, k) {
                scatter(k === 2 ? 24 : 34, free, 1.6, () => BP(5 + Math.floor(rand(0, 5)), 6, 9), 1.0);
                scatter(k === 2 ? 22 : 12, free, 1.8, () => TP(1.1, 1.6, k === 2 ? { greens: ["#2a5a2e", "#2f6a34", "#245028"] } : {}));
                scatter(10, free, 1.2, () => RP(0.7, 1.4), 0.8);
              }, cover: { bush: 28, stump: 10, moss: 26, grass: 2400 } },
    pantai: { ground: "sand", path: "dirt", sky: "#9fd8f4", border: "coast", light: { fog: [38, 90] },
              decor(free, k) {
                A.patch(E.texturedPatch(BX * 2 + 40, 26, "grass", 7, 0.018), 0, -BZ - 4);
                scatter(22, free, 1.5, () => PP(5, 7), 0.8);
                scatter(k ? 18 : 8, free, 1.4, () => RP(0.8, 1.8, false), 0.9);
                if (!k) { A.solid(B.boat(), 10, 26, 4.6, 1.2, 0.3); A.solid(B.boat(), 24, 24, 4.6, 1.2, -0.2); A.obstacle(M.gubuk(), -12, 10, 1.8, 0.2); }
              }, cover: { bush: 10, stump: 2, moss: 4, grass: 900 } },
    rawa:   { ground: "mud", path: "dirt", sky: "#a8c0a8", border: "mangrove", light: { hemi: 0.95, sun: 1.5, fog: [28, 72] },
              decor(free, k) {
                const river = []; for (let x = -BX - 20; x <= BX + 20; x += 2) river.push([x, 12 + Math.sin(x * 0.08) * 5]);
                A.add(E.pathRibbon(river, 8, "water", 6, 0.03));
                scatter(22, free, 1.8, () => TP(1.0, 1.4, { stilts: true, greens: ["#2f6a34", "#3a7a3a", "#4a8a40"], bark: "#5a4a3a" }), 1.0);
                scatter(28, free, 0.8, () => B.reeds(), 0.4);
                scatter(6, free, 1.2, () => RP(0.6, 1.2), 0.7);
              }, free: (x, z) => Math.abs(z - (12 + Math.sin(x * 0.08) * 5)) > 5.5, cover: { bush: 20, stump: 6, moss: 26, grass: 2000 } },
    hujan:  { ground: "forest", path: "dirt", sky: "#98b8a0", border: "jungle", light: { hemi: 0.9, sun: 1.3, fog: [24, 64] },
              decor(free, k) {
                scatter(18, free, 2.4, () => TP(1.4, 1.8, { tall: 1.3, greens: ["#1f5a2a", "#2a6a30", "#2f7a34", "#1a4a24"] }), 1.5);
                scatter(14, free, 1.6, () => TP(1.0, 1.3, { greens: ["#2a6a30", "#3a7a3a"] }), 0.9);
                scatter(28, free, 1.0, () => B.fern(), 0.5);
              }, cover: { bush: 36, stump: 8, moss: 36, grass: 2200 } },
    savana: { ground: "savanna", path: "dirt", sky: "#c8dcf0", border: "cliff", light: { hemi: 1.2, sun: 2.3, fog: [40, 95] },
              decor(free, k) {
                scatter(16, free, 2.0, () => TP(1.1, 1.5, { flat: true, greens: ["#6a8a3a", "#7a9a40", "#5a7a34"] }), 0.9);
                scatter(14, free, 1.4, () => RP(0.8, 1.8, false), 0.9);
                if (!k) for (const [x, z] of [[20, -20], [28, -14]]) A.solid(B.lumbung(), x, z, 2.6, 2.2, rand(0, 3));
              }, cover: { bush: 10, stump: 4, moss: 0, grass: 1400 } },
    merapi: { ground: "ash", path: "dirt", sky: "#c9b8a8", border: "lava", light: { hemi: 0.95, sun: 1.7, fog: [32, 80] },
              decor(free, k) {
                if (k) { const v = B.volcano(); v.position.set(10, -2, -110); A.add(v); A.smoke(10, 32, -110); }
                scatter(22, free, 1.6, () => B.lavaRock(rand(0.8, 1.8)), 1.0);
                scatter(12, free, 1.6, () => TP(0.9, 1.2, A.rand(0, 1) < 0.5 ? { dead: true, bark: "#3a3028" } : {}), 0.8);
              }, cover: { bush: 6, stump: 4, moss: 4, grass: 700 } },
  };

  // what is around the edge of a field, so it never looks like a square cut out of the world
  function border(style, gaps) {
    // The border is drawn from a few shared variants of each kind, repeated (A.borderPiece -> one batched draw
    // per material in main.js), instead of hundreds of unique models. The far rings use a lighter version.
    // rand() is still called exactly as before, so everything placed after the border stays where it was.
    const gapAt = (x, z) => gaps.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 6.5);
    const ring = (off, step, make, lo = false) => {
      const pts = [];
      for (let x = -BX - off; x <= BX + off; x += step) pts.push([x, -BZ - off], [x, BZ + off]);
      for (let z = -BZ - off + step; z < BZ + off; z += step) pts.push([-BX - off, z], [BX + off, z]);
      pts.forEach(([x, z]) => {
        const jx = x + rand(-1, 1), jz = z + rand(-1, 1);
        const ex = Math.sign(jx) * Math.min(Math.abs(jx), BX + off), ez = Math.sign(jz) * Math.min(Math.abs(jz), BZ + off);
        if (gapAt(Math.max(-BX, Math.min(BX, ex)), Math.max(-BZ, Math.min(BZ, ez)))) return;
        const piece = make();
        A.borderPiece(piece, jx, jz, rand(0, 6), lo);
      });
    };
    // pieces: which shared model (key, how to build it at its base size) and how much to scale this copy
    const P = (key, base, s, build, sy = 1) => ({ key, s: s / base, sy, build });
    const cliff = () => () => { const s = rand(2.6, 4.2), sy = rand(1.4, 2.2); return P("rock", 3.4, s, lo => E.rock(3.4, false), sy); };
    const lavaP = (a, b, c, d) => () => { const s = rand(a, b), sy = rand(c, d); return P("lava", 3, s, lo => B.lavaRock(3), sy); };
    if (style === "trees" || style === "forest" || style === "jungle" || style === "mangrove") {
      const big = style === "jungle" ? 1.7 : style === "forest" ? 1.4 : 1.25;
      const opt = style === "jungle" ? { tall: 1.3, greens: ["#1f5a2a", "#2a6a30", "#1a4a24"] } : style === "mangrove" ? { stilts: true, greens: ["#2f6a34", "#3a7a3a"], bark: "#5a4a3a" } : {};
      const treeP = (a, b) => { const base = (a + b) / 2, s = rand(a, b); return P("tree:" + style + ":" + base.toFixed(2), base, s, lo => E.tree(base, { ...opt, lo })); };
      ring(2.5, 3.2, () => (style === "trees" && A.rand(0, 1) < 0.35 ? P("palm:6", 6, rand(5, 7), lo => E.palm(6, lo)) : treeP(big, big + 0.4)));
      ring(6.5, 4.2, () => (style === "forest" && A.rand(0, 1) < 0.5 ? P("bamboo", 9.5, rand(8, 11), lo => B.bambooClump(8, 9.5)) : treeP(big + 0.2, big + 0.6)), true);
      ring(11, 5, () => treeP(big + 0.3, big + 0.8), true);
      if (style === "mangrove") for (const [x, z, w, d] of [[0, -BZ - 14, BX * 2 + 60, 24], [0, BZ + 14, BX * 2 + 60, 24], [-BX - 14, 0, 24, BZ * 2 + 4], [BX + 14, 0, 24, BZ * 2 + 4]])
        A.patch(E.texturedPatch(w, d, "water", 6, 0.03), x, z);
    } else if (style === "buildings") {
      const colors = ["#2f7fbf", "#d6453a", "#3b9a4f", "#f2a23a", "#7a3fa0", "#8a8a8a"];
      const shop = c => P("toko:" + c, 1, 1, lo => B.toko(c));
      for (let x = -BX - 2; x <= BX + 2; x += 6.5) for (const sz of [-1, 1]) if (!gapAt(x, sz * BZ)) A.solidPiece(shop(colors[Math.abs(Math.round(x)) % 6]), x, sz * (BZ + 3.5), 5, 4, sz > 0 ? R : 0);
      for (let z = -BZ + 4; z <= BZ - 4; z += 6.5) for (const sx of [-1, 1]) if (!gapAt(sx * BX, z)) A.solidPiece(shop(colors[Math.abs(Math.round(z)) % 6]), sx * (BX + 3.5), z, 5, 4, sx > 0 ? -R / 2 : R / 2);
      ring(9, 6, () => { const s = rand(1.2, 1.5); return P("tree:town:1.35", 1.35, s, lo => E.tree(1.35, { lo })); }, true);
    } else if (style === "coast") {
      A.sea(0, BZ + 30, BX * 2 + 120, 64);                              // the open sea to the south
      ring(3, 3.4, () => (A.rand(0, 1) < 0.5 ? P("palm:6.5", 6.5, rand(5.5, 7.5), lo => E.palm(6.5, lo)) : cliff()()));
      ring(8, 4.5, cliff(), true);
    } else {                                                            // rock cliffs (savanna, volcano)
      ring(3, 3.2, style === "lava" ? lavaP(2.2, 3.4, 1.5, 2.4) : cliff());
      ring(7.5, 4, style === "lava" ? lavaP(2.8, 4, 2, 3) : cliff(), true);
      ring(12, 5, cliff(), true);
    }
  }

  function fieldBuilder(theme, k, seed, exits, entrances) {
    const T = THEME[theme];
    return () => {
      E.reseed(seed);
      A.setBounds(BX, BZ);
      A.ground(BX * 2 + 60, BZ * 2 + 60, T.ground, 7);
      // roads from every exit and dungeon entrance to the middle
      const segs = [...new Set([...Object.keys(exits), ...entrances.map(e => e[4])])].map(sd => SIDE[sd]);
      segs.forEach(([x, z]) => {
        const pts = []; for (let t = 0; t <= 1.001; t += 0.05) pts.push([x * (1 - t) + Math.sin(t * 6 + seed) * 3 * (1 - Math.abs(t - 0.5) * 2) * (z ? 1 : 0), z * (1 - t) + Math.sin(t * 6 + seed) * 3 * (1 - Math.abs(t - 0.5) * 2) * (x ? 1 : 0)]);
        A.add(E.pathRibbon(pts, 4.5, T.path, 5));
      });
      const onRoad = (x, z) => segs.some(([sx, sz]) => {
        const l2 = sx * sx + sz * sz, t = Math.max(0, Math.min(1, (x * sx + z * sz) / l2));
        return Math.hypot(x - sx * t, z - sz * t) < 5;
      });
      const nearGate = (x, z) => entrances.some(([, ex, ez]) => Math.hypot(x - ex, z - ez) < 9);
      const free = (x, z) => !onRoad(x, z) && !nearGate(x, z) && (!T.free || T.free(x, z)) && Math.hypot(x, z) > 4 && !(theme === "pasar" && k === 0 && Math.hypot(x - 12, z - 8) < 6);
      T.decor(free, k);
      border(T.border, segs);
      for (const [sd, ex] of Object.entries(exits)) {
        const [nm, en] = mapLabel(ex.to, ex.ferry), [x, z] = SIDE[sd], [ux, uz] = UNIT[sd];
        if (ex.ferry) {                                   // a little landing with water beyond the edge
          A.patch(E.texturedPatch(ux ? 30 : BX * 2 + 60, ux ? BZ * 2 + 60 : 30, "water", 6, 0.03), x + ux * 16, z + uz * 16);
          A.solid(B.boat(), x - ux * 2 + (uz ? 5 : 0), z - uz * 2 + (ux ? 5 : 0), ux ? 1.2 : 4.6, ux ? 4.6 : 1.2, ux ? 0 : R / 2);
        }
        A.portal(x, z, ex.to, ex.pos, nm, en, ex.ferry ? "#5ac8ff" : undefined);
      }
      entrances.forEach(([kind, x, z, style]) => A.entrance(kind, x, z, style));
      A.decorate({ x: BX - 1, z: BZ - 1 }, free, T.cover);
    };
  }

  // the field maps, with their monsters sorted by level
  const META = {}, FIELDS = {};
  for (const [base, area, theme, sizes, names] of AREAS) {
    const mons = Object.entries(MONSTERS).filter(([, m]) => m.area === area && !m.fieldBoss).sort((a, b) => a[1].lv - b[1].lv);
    const fboss = Object.entries(MONSTERS).filter(([, m]) => m.area === area && m.fieldBoss && !(base === "pasar" && false));
    let at = 0;
    sizes.forEach((n, k) => {
      const id = base + (k + 1);
      const list = mons.slice(at, at + n); at += n;
      if (k === sizes.length - 1) fboss.forEach(f => { if (!list.some(([i]) => i === f[0])) list.push(f); });
      const normals = list.filter(([, m]) => !m.mini && !m.boss);
      const each = Math.max(6, Math.round(46 / Math.max(1, normals.length)));
      const lvs = list.map(([, m]) => m.lv);
      META[id] = { name: names[k][0], en: names[k][1] };
      FIELDS[id] = { name: names[k][0], en: names[k][1], area, lv: `${Math.min(...lvs)}-${Math.max(...lvs)}`, theme, k,
        spawns: list.map(([mid, m]) => [mid, m.mini || m.boss ? 1 : each, [-BX + 5, BX - 5], [-BZ + 5, BZ - 5]]) };
    });
  }
  for (const [id, F] of Object.entries(FIELDS)) {
    const T = THEME[F.theme];
    const entr = Object.entries(ENTR).filter(([, e]) => e[0] === id).map(([kind, [map, side, style]]) => [kind, ...entrPos(map, side), style, side]);
    F.build = fieldBuilder(F.theme, F.k, 11 + id.length * 7 + F.k * 13 + F.theme.length, exitsOf(id), entr);
    F.sky = T.sky; F.light = T.light;
  }

  // ---------------------------------------------------------------- Balai Kota (job masters) and the trial alley
  function buildBalai() {
    E.reseed(91);
    A.setBounds(20, 14);
    A.ground(60, 50, "wood", 4);
    for (const s of [-1, 1]) { const w = A.templeWall(46, "#8a6a4a"); w.position.set(0, 0, s * 16); A.add(w); const w2 = A.templeWall(34, "#8a6a4a"); w2.position.set(s * 22, 0, 0); w2.rotation.y = R / 2; A.add(w2); }
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) A.obstacle(B.templePillar(4.5), -15 + i * 6, s * 12, 0.6);
    A.patch(E.texturedPatch(30, 4, "cobble", 3, 0.02), 0, 0);
    A.torchLights([[-12, 0], [12, 0], [0, -10]], "#ffcf8a");
    A.masters();
    A.portal(0, 13, "kota", [22, 25], "Keluar ke Kota Nusa", "Exit to town", "#8fe0ff");
  }
  function buildShop() {                 // inside the weapon and clothing store
    E.reseed(95);
    A.setBounds(9, 6.5);
    A.ground(40, 30, "wood", 3);
    const wall = (x, z, len, rot) => { const w = B.innerWall(len, 4); w.position.set(x, 0, z); w.rotation.y = rot; A.add(w); };
    wall(0, -7.5, 20, 0); wall(-10, 0, 15, R / 2); wall(10, 0, 15, R / 2); wall(-6.5, 7.5, 7, 0); wall(6.5, 7.5, 7, 0);
    // counters, weapon racks on the left, clothes and shelves on the right
    A.solid(B.furniture(0), -4.5, -5, 2, 1.2, 0); A.solid(B.furniture(0), 4.5, -5, 2, 1.2, 0);
    for (let i = 0; i < 4; i++) {
      const w = M.weaponMesh(["pedang", "tombak", "kapak", "busur"][i]); w.rotation.set(-Math.PI / 2, 0, 0); w.position.set(-9.2, 1.6, -4 + i * 2.2); A.add(w);
      const w2 = M.weaponMesh(["golok", "gada", "keris", "palu"][i]); w2.rotation.set(-Math.PI / 2, 0, 0.3); w2.position.set(-9.2, 0.9, -3 + i * 2.2); A.add(w2);
    }
    for (let i = 0; i < 3; i++) A.solid(B.furniture(1), 9, -4 + i * 3, 0.7, 1.3, -R / 2);
    A.solid(B.furniture(3), -8, 5.2, 1.2, 1.2, 0);
    A.torchLights([[-5, 0], [5, 0]], "#ffe0a8");
    A.shopNPCs();
    A.portal(0, 6.3, "kota", [5, -19], "Keluar ke Kota Nusa", "Exit to town", "#8fe0ff");
  }
  function buildGang() {
    E.reseed(93);
    A.setBounds(7, 32);
    A.ground(40, 90, "asphalt", 5);
    const colors = ["#6a6a72", "#5a4a42", "#4a5a62"];
    for (let z = -32; z <= 32; z += 6) for (const s of [-1, 1]) A.solid(B.toko(colors[Math.abs(z) % 3], "#a8a090"), s * 10.5, z, 5, 4, s > 0 ? -R / 2 : R / 2);
    for (let i = 0; i < 8; i++) A.obstacle(B.lamp(), (i % 2 ? 6 : -6), -28 + i * 8, 0.2);
    A.portal(0, -31, "balai", [0, 8], "Ujung gang", "End of the alley", "#7dff7a");
    A.portal(0, 31.5, "balai", [0, 8], "Menyerah (Give up)", "Back to the Town Hall", "#8fe0ff");
  }

  // ---------------------------------------------------------------- dungeon floors (open, Payon style)
  // theme: house, grave, temple, pura, seacave, jungle, valley, crater
  function dungeonFloor(theme, seed, half, links) {
    return () => {
      E.reseed(seed);
      A.setBounds(half, half);
      const ground = { house: "wood", grave: "darkgrass", temple: "temple", pura: "temple", seacave: "rock", jungle: "forest", valley: "darkgrass", crater: "ash" }[theme];
      A.ground(half * 2 + 30, half * 2 + 30, ground, 6);
      const keep = (x, z) => Math.hypot(x, z) > 5 && !(Math.abs(x) < 5 && Math.abs(z) > half - 9);
      // walls all around
      for (const s of [-1, 1]) for (const rot of [0, R / 2]) {
        const w = A.wall(theme, half * 2 + 6);
        if (rot) w.position.set(s * (half + 2), 0, 0); else w.position.set(0, 0, s * (half + 2));
        w.rotation.y = rot; A.add(w);
      }
      const torches = [];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * R * 2 + 0.4, x = Math.cos(a) * (half - 1.5), z = Math.sin(a) * (half - 1.5); A.obstacle(B.torch(), x, z, 0.3); torches.push([x, z]); }
      A.torchLights(torches.slice(0, 5), theme === "seacave" ? "#7ad0ff" : theme === "crater" ? "#ff6a2a" : "#ffa34a");
      const area = { x: half - 2, z: half - 2 };
      if (theme === "house") {
        for (let i = 0; i < 6; i++) { const z = -half + 8 + i * ((half * 2 - 16) / 5); for (const s of [-1, 1]) if ((i + (s > 0)) % 2) A.solid(B.innerWall(10), s * (half / 2), z, 10, 0.4, 0); }
        scatter(14, keep, 1.2, () => B.furniture(Math.floor(rand(0, 4))), 0.7, area);
      } else if (theme === "grave") {
        scatter(40, keep, 0.9, () => B.nisan(Math.floor(rand(0, 3))), 0.5, area);
        scatter(8, keep, 2, () => TP(1.0, 1.3, { flowers: "#f4f1ea", greens: ["#3a5a2e", "#2e4a26"], bark: "#4a3a2e" }), 0.9, area);
        scatter(6, keep, 1.5, () => TP(1.0, 1.3, { dead: true, bark: "#2e2a26" }), 0.7, area);
      } else if (theme === "temple") {
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) A.obstacle(B.templePillar(rand(4, 5.5)), s * 8, -half + 6 + i * ((half * 2 - 12) / 3), 0.8);
        scatter(6, (x, z) => keep(x, z) && Math.abs(x) > 11, 1.6, () => (A.rand(0, 1) < 0.5 ? B.stupa(rand(0.9, 1.3)) : B.brokenStatue()), 1.1, area);
      } else if (theme === "pura") {
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) A.solid(B.meru(3 + i), s * 12, -half + 8 + i * 10, 2.4, 2.4, 0);
        A.solid(B.gapura(5), 0, -half / 3, 8, 1.6, 0);
        scatter(6, keep, 1.4, () => B.brokenStatue(), 0.8, area);
      } else if (theme === "seacave") {
        for (let i = 0; i < 4; i++) { const [x, z] = A.freeSpot(area, keep, 4); A.add(A.pool(x, z, rand(3, 5), "#2a7fa0")); A.obstacleCircle(x, z, 2.5); }
        scatter(20, keep, 1.5, () => B.stalagmite(rand(0.8, 1.6)), 0.9, area);
      } else if (theme === "jungle") {
        scatter(16, keep, 2.6, () => TP(1.3, 1.6, { tall: 1.2, greens: ["#1a3a1e", "#1f4a24", "#24502a"] }), 1.4, area);
        scatter(24, keep, 1.0, () => B.fern(), 0.5, area);
      } else if (theme === "valley") {
        scatter(18, keep, 1.6, () => RP(1.0, 2.0), 1.0, area);
        scatter(10, keep, 1.8, () => TP(1.0, 1.4, { greens: ["#2e4a36", "#3a5a40"] }), 0.9, area);
      } else if (theme === "crater") {
        for (let i = 0; i < 5; i++) { const [x, z] = A.freeSpot(area, keep, 4); A.add(A.pool(x, z, rand(2.5, 4.5), null, "lava")); A.obstacleCircle(x, z, 2.2); }
        scatter(20, keep, 1.5, () => B.lavaRock(rand(0.8, 1.6)), 1.0, area);
      }
      if (["grave", "jungle", "valley", "pura"].includes(theme)) A.decorate(area, keep, { bush: 10, stump: 2, moss: 8, grass: 900 });
      // stairs: up near the top edge, down near the bottom edge
      const [up, down] = links;
      if (up) A.portal(0, half - 3, up.to, up.pos, up.name, up.en, "#8fe0ff");
      if (down) A.portal(0, -half + 3, down.to, down.pos, down.name, down.en, "#ff6a5a");
    };
  }


  // ================================================================ the other cities
  // ---------- shop buildings you walk into: the door outside leads to a room with the shopkeeper behind the counter ----------
  const ROOM = {
    smith:  { name: "Bengkel Pandai Besi", en: "Blacksmith's Forge", color: "#ff9a4a", torch: "#ffb070" },
    alat:   { name: "Toko Alat", en: "Tool Shop", color: "#7ad07a", torch: "#ffe0a8" },
    jamu:   { name: "Warung Jamu", en: "Herbal Shop", color: "#7ad07a", torch: "#ffe0a8" },
    kue:    { name: "Toko Kue", en: "Cake Shop", color: "#ff9ac0", torch: "#ffe6c0" },
    salon:  { name: "Salon Rambut", en: "Hair Salon", color: "#f08ad8", torch: "#ffe8f0" },
    tailor: { name: "Rumah Jahit", en: "Tailor's House", color: "#8ab8ff", torch: "#fff0d0" },
  };
  const roomDef = (kind, town) => ROOM[kind === "alat" && town === "kota" ? "jamu" : kind];
  const DOORS = {};                                   // town -> kind -> where you come out
  function door(town, kind, x, z, rot, d = 4) {
    const fx = Math.sin(rot), fz = Math.cos(rot), D = roomDef(kind, town);
    (DOORS[town] ||= {})[kind] = [+(x + fx * (d / 2 + 2.9)).toFixed(2), +(z + fz * (d / 2 + 2.9)).toFixed(2)];
    A.portal(x + fx * (d / 2 + 1.3), z + fz * (d / 2 + 1.3), `in_${kind}_${town}`, [0, 4.4], D.name, D.en, D.color);
  }
  function buildRoom(kind, town) {
    const D = roomDef(kind, town);
    E.reseed(120 + kind.length * 7 + town.length);
    A.setBounds(9, 6.5);
    A.ground(40, 30, kind === "smith" ? "cobble" : "wood", 3);
    const wall = (x, z, len, rot) => { const w = B.innerWall(len, 4); w.position.set(x, 0, z); w.rotation.y = rot; A.add(w); };
    wall(0, -7.5, 20, 0); wall(-10, 0, 15, R / 2); wall(10, 0, 15, R / 2); wall(-6.5, 7.5, 7, 0); wall(6.5, 7.5, 7, 0);
    A.solid(B.shopProp("counter"), 0, -3, 3.6, 1, 0);
    const P2 = (k, x, z, w, d, rot = 0, tint) => A.solid(B.shopProp(k, tint), x, z, w, d, rot);
    if (kind === "smith") {
      P2("forge", -5.5, -5.6, 2.1, 1.5); P2("anvil", -5.5, -2.6, 1, 0.8, 0.4); P2("anvil", 4.8, -5.4, 1, 0.8, -0.3);
      P2("rack", 9.3, -2.5, 2.4, 0.4, -R / 2); P2("rack", 9.3, 2.5, 2.4, 0.4, -R / 2);
      ["pedang", "kapak", "golok", "tombak", "gada", "keris"].forEach((m, i) => {
        const w = M.weaponMesh(m); w.rotation.set(-Math.PI / 2, 0, 0); w.position.set(9.0, 1.3 + (i % 2) * 0.9, -3.4 + Math.floor(i / 2) * 2.4 + (i > 3 ? 0.8 : 0)); A.add(w);
      });
      A.solid(B.furniture(3), -8, 4.8, 1.2, 1.2, 0.3);
    } else if (kind === "alat" || kind === "kue") {
      P2("jarShelf", -4.6, -6.9, 2.4, 0.6); P2("jarShelf", 4.6, -6.9, 2.4, 0.6);
      P2("sacks", -7.6, 3.6, 2, 1.4, 0.4); P2("sacks", 7.4, -1.5, 2, 1.4, -0.6);
      if (kind === "kue") { P2("cakes", -5.5, 1.2, 2, 1, 0); P2("cakes", 5, 3.2, 2, 1, 0.2); }
      else { P2("cakes", 5.5, 3.4, 2, 1, 0.1); A.solid(B.furniture(3), -8, -1.5, 1.2, 1.2, 0); }
    } else if (kind === "salon") {
      const tints = ["#b24f7e", "#7a46b4", "#2f8a8a", "#c9a24a"];
      [-3.2, 1.6].forEach((z, i) => { P2("mirror", -9.2, z, 1.6, 1.3, R / 2, tints[i]); P2("mirror", 9.2, z, 1.6, 1.3, -R / 2, tints[i + 2]); });
      P2("jarShelf", -4.8, -6.9, 2.4, 0.6); A.solid(B.furniture(1), 5, -6.9, 1.2, 0.6, 0);
    } else {                                             // tailor
      P2("fabric", -4.6, -6.9, 2.4, 0.6); P2("fabric", 4.6, -6.9, 2.4, 0.6);
      P2("mannequin", -6.5, 0.5, 0.9, 0.9, 0.4, "#b8322a"); P2("mannequin", -6.5, 3.8, 0.9, 0.9, 0.2, "#2f62b8");
      P2("mannequin", 6.8, 0.2, 0.9, 0.9, -0.4, "#e0b04a"); P2("fabric", 9.3, 3.5, 2.4, 0.6, -R / 2);
      A.solid(B.furniture(0), 4.5, 3.6, 2, 1.2, 0.1);
    }
    A.torchLights([[-5, 0], [5, 0]], D.torch);
    A.roomNPCs(kind, town, 0, -4.6);
    const T = CITIES[town] || { name: "Kota Nusa", en: "Nusa Town" };
    A.portal(0, 6.3, town, DOORS[town]?.[kind] || (town === "kota" ? null : CITIES[town].gate), `Keluar ke ${T.name}`, `Exit to ${T.en}`, "#8fe0ff");
  }
  const ROOM_MAPS = {};
  for (const town of ["kota", ...CITY_ORDER.filter(c => c !== "kota")]) for (const kind of ["smith", "alat", ...(town === "kota" ? ["kue"] : []), "salon", "tailor"]) {
    const D = roomDef(kind, town);
    ROOM_MAPS[`in_${kind}_${town}`] = { name: D.name, en: D.en, build: () => buildRoom(kind, town), sky: "#3a2a20", light: { hemi: 1.1, sun: 0.8, fog: [30, 60] }, spawns: [], town: true, room: town };
  }
  // Every city: a plaza with the inn, warehouse, Ghoib Gate and shops (A.cityNPCs). Unlike Kota Nusa's straight cross,
  // the roads wind in from the gates, side lanes branch off between the houses, and some cities have canals or
  // streams with bridges (Izlude, Payon and Alberta rather than Prontera). Houses line the roads and lanes.
  const segDist = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const polyDist = (x, z, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(x, z, pts[i - 1], pts[i])); return m; };
  // a smooth line through control points (Catmull-Rom), about one point per 1.5 units
  function smooth(cp) {
    const out = [];
    for (let i = 0; i < cp.length - 1; i++) {
      const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(cp[cp.length - 1]);
    return out;
  }
  // the road in from a gate: straight through the gate, then an S-bend before it reaches the plaza
  function gateRoad(sd, amp) {
    const [ux, uz] = UNIT[sd], px = -uz, pz = ux, pts = [];
    for (let i = 0; i <= 32; i++) {
      const s = i / 32, r = 45 - s * 32, u = Math.max(0, (s - 0.3) / 0.7);
      const off = amp * (Math.sin(u * Math.PI * 2) * 0.8 + Math.sin(u * Math.PI) * 0.25);
      pts.push([ux * r + px * off, uz * r + pz * off]);
    }
    return pts;
  }
  function cityBuilder(id, cfg) {
    return () => {
      E.reseed(cfg.seed);
      A.setBounds(44, 44);
      A.ground(100, 100, cfg.ground, 7);
      if (cfg.under) cfg.under();
      A.patch(E.texturedPatch(30, 30, cfg.plaza, 3.2, 0.025, "circle"));
      // roads, lanes and water
      const sides = townSides(id);
      const roads = sides.map((sd, i) => ({ pts: gateRoad(sd, cfg.wiggle * (i % 2 ? -1 : 1) * (cfg.flip?.[sd] ?? 1)), w: 5, tex: cfg.road, main: true }));
      const lanes = (cfg.lanes || []).map(cp => ({ pts: smooth(cp), w: cfg.laneW || 3.4, tex: cfg.lane || cfg.road }));
      const water = (cfg.canals || []).map(cp => ({ pts: smooth(cp), w: cfg.canalW || 4 }));
      const ways = [...roads, ...lanes];
      for (const c of water) { A.add(E.pathRibbon(c.pts, c.w + 1.6, cfg.bank || "cobble", 4, 0.019)); A.add(E.pathRibbon(c.pts, c.w, "water", 6, 0.03)); }
      for (const r of ways) A.add(E.pathRibbon(r.pts, r.w, r.tex, 5, r.main ? 0.023 : 0.021));
      const clearOf = (x, z, r) => ways.every(p => polyDist(x, z, p.pts) > p.w / 2 + r) && water.every(c => polyDist(x, z, c.pts) > c.w / 2 + 0.8 + r);
      const free = (x, z) => Math.hypot(x, z) > 16.5 && clearOf(x, z, 0.6);
      // water you cannot walk through, except where a road or lane crosses it on a bridge
      for (const c of water) {
        const cross = [];
        c.pts.forEach(([x, z], i) => {
          const way = ways.find(p => polyDist(x, z, p.pts) < p.w / 2 + 0.4);
          if (!way) { if (Math.abs(x) < 46 && Math.abs(z) < 46) A.obstacleCircle(x, z, c.w / 2 + 0.2); return; }
          cross.push([i, way]);
        });
        const done = [];
        for (const [i, way] of cross) {                     // one bridge per crossing, along the way that crosses
          const [x, z] = c.pts[i];
          if (done.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 6)) continue;
          done.push([x, z]);
          let best = 0, bd = 1e9; way.pts.forEach(([wx, wz], k) => { const d = Math.hypot(wx - x, wz - z); if (d < bd) { bd = d; best = k; } });
          const a = way.pts[Math.max(0, best - 1)], b = way.pts[Math.min(way.pts.length - 1, best + 1)];
          const br = B.bridge(c.w + 3, way.w + 0.6); br.position.set(x, 0, z); br.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); A.add(br);
        }
      }
      cfg.center();
      townExits(id);
      // landmarks: put each on the nearest spot clear of roads, water and other buildings
      const site = (x, z, rad) => {
        for (let r = 0; r < 14; r += 1.5) for (let a = 0; a < Math.PI * 2; a += r ? 0.5 / Math.max(1, r / 3) : 7) {
          const sx = x + Math.cos(a) * r, sz = z + Math.sin(a) * r;
          if (Math.abs(sx) < 40 - rad * 0.5 && Math.abs(sz) < 40 - rad * 0.5 && Math.hypot(sx, sz) > 16 + rad && clearOf(sx, sz, rad) && !A.blocked(sx, sz, rad)) return [sx, sz];
        }
        return null;
      };
      const facing = (x, z) => {                             // turn a building to the nearest road
        let best = null, bd = 1e9;
        for (const p of ways) for (const q of p.pts) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } }
        return best ? Math.atan2(best[0] - x, best[1] - z) : 0;
      };
      const land = (make, x, z, w, d, rot) => { const at = site(x, z, Math.max(w, d) / 2 + 0.4); if (at) A.solid(make(), at[0], at[1], w, d, rot ?? facing(...at)); return at; };
      cfg.landmarks(land, site, facing);
      // the smith, tool shop, salon and tailor: each in its own building near the plaza, door to the road
      const SHOP_COL = { smith: "#6a3a22", alat: "#3b9a4f", salon: "#c4407e", tailor: "#2f6ab8" };
      ["smith", "alat", "salon", "tailor"].forEach((kind, i) => {
        for (let k = 0; k < 8; k++) {
          const a = R / 4 + i * R / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22, r = 21 + (k > 3 ? 3 : 0);
          const at = site(Math.cos(a) * r, Math.sin(a) * r, 3.4);
          if (!at || Math.hypot(at[0] + 15, at[1] + 15) < 7.5 || Math.hypot(at[0] - 12, at[1] + 11) < 5) continue;   // keep the Ghoib Gate and the local's spot clear
          const rot = facing(...at);
          A.solid(B.toko(SHOP_COL[kind], cfg.shopWall), at[0], at[1], 5, 4, rot);
          door(id, kind, at[0], at[1], rot);
          break;
        }
      });
      // houses along every road and lane, facing it
      let n = 0;
      for (const p of [...lanes, ...roads]) {
        const P2 = p.pts;
        for (let i = 2; i < P2.length - 2; i += cfg.every || 6) {
          const [x, z] = P2[i], [ax, az] = P2[i - 2], [bx, bz] = P2[i + 2];
          const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
          for (const sgn of [-1, 1]) {
            if (A.rand(0, 1) > (cfg.density || 0.7)) continue;
            const [mk, w, d] = cfg.house(n++);
            const off = p.w / 2 + d / 2 + 1.2, hx = x + nx * sgn * off, hz = z + nz * sgn * off, rad = Math.max(w, d) / 2;
            if (Math.abs(hx) > 39 - rad || Math.abs(hz) > 39 - rad || Math.hypot(hx, hz) < 17 + rad) continue;
            if (!clearOf(hx, hz, Math.min(w, d) / 2 + 0.3) || A.blocked(hx, hz, rad + 0.2)) continue;
            A.solid(mk(), hx, hz, w, d, Math.atan2(x - hx, z - hz));
          }
        }
      }
      // lamps and props along the ways
      for (const p of ways) for (let i = 4; i < p.pts.length - 2; i += p.main ? 7 : 9) {
        const [x, z] = p.pts[i], [bx, bz] = p.pts[i + 1], l = Math.hypot(bx - x, bz - z) || 1, s2 = i % 2 ? 1 : -1;
        const lx = x - (bz - z) / l * s2 * (p.w / 2 + 0.7), lz = z + (bx - x) / l * s2 * (p.w / 2 + 0.7);
        if (Math.hypot(lx, lz) > 15 && !A.blocked(lx, lz, 0.6)) A.obstacle(cfg.prop && i % 3 === 1 ? cfg.prop() : (cfg.lamp ? cfg.lamp() : B.lamp()), lx, lz, 0.25, Math.atan2(x - lx, z - lz));
      }
      for (let i = 0; i < 44; i++) {                      // a ring of the region's trees, gates left open
        const a = (i / 44) * R * 2, rr = 41 + Math.sin(i * 3.1) * 1.5, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        if (Math.abs(z) < 6 || Math.abs(x) < 6 || !clearOf(x, z, 1) || A.blocked(x, z, 1)) continue;
        A.obstacle(cfg.tree(i), x, z, 0.9);
      }
      for (let i = 0; i < (cfg.trees || 10); i++) { const [x, z] = A.freeSpot({ x: 38, z: 38 }, free, 1.6); if (Math.hypot(x, z) > 18) A.obstacle(cfg.tree(i), x, z, 0.9); }
      A.cityNPCs(id);
      A.decorate({ x: 42, z: 42 }, free, cfg.cover);
    };
  }
  const H = (mk, w, d) => [mk, w, d];
  const CITY_CFG = {
    // the capital: gentle curves, a ring road round the plaza, the palace court
    kotaraja: { seed: 21, ground: "grass", plaza: "cobble", road: "cobble", lane: "cobble", sky: "#a8d4ee", wiggle: 4, every: 5, density: 0.8,
      cover: { bush: 18, stump: 2, moss: 6, grass: 2400 }, trees: 6,
      lanes: [Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * R * 2 + 0.4) * 25, Math.sin(i / 16 * R * 2 + 0.4) * 25]),
              [[-25, 6], [-33, 10], [-36, 24]], [[25, -6], [34, -12], [37, -26]], [[8, 25], [14, 33], [26, 36]]],
      tree: i => (i % 4 ? TP(1.2, 1.5) : PP(5, 6.5)),
      house: i => [H(() => B.joglo(6, 5, "#f4efe2", "#5a3a2e"), 6.6, 5.6), H(() => B.limasan(5.6, 4.4, "#efe6d2", "#6a3a26"), 6, 6.6), H(() => B.toko("#2e5a3a", "#f4efe2"), 5.4, 4.4), H(() => B.joglo(5, 4.4, "#e8dcc0", "#7a3c22"), 5.6, 5)][i % 4],
      center: () => A.obstacle(B.benchTree(), 0, 0, 2.6),
      landmarks: (land, site) => {
        const k = land(() => B.keraton(12, 9), -29, -29, 14, 11, R / 4);
        if (k) for (const [dx, dz, r] of [[-7, 8, R / 4], [8, -7, R / 4]]) A.solid(B.brickWall(6), k[0] + dx, k[1] + dz, 6, 0.8, r);
        land(() => B.pendopo(8), 29, -29, 8.5, 8.5);
        for (const [x, z] of [[-17, 17], [17, 17], [17, -17]]) { const at = site(x, z, 2.4); if (at) A.obstacle(B.benchTree(), at[0], at[1], 2.4); }
      } },
    // the harbour (Alberta / Izlude): a canal through town, a boardwalk along the shore, lanes up to the houses
    bandar: { seed: 23, ground: "sand", plaza: "cobble", road: "dirt", lane: "dirt", sky: "#9fd8f4", wiggle: 9, every: 5, density: 0.8, bank: "wood",
      cover: { bush: 8, stump: 2, moss: 2, grass: 700 }, trees: 10, flip: { E: -1 },
      under: () => { A.sea(0, 66, 200, 44); A.patch(E.texturedPatch(26, 100, "water", 6, 0.03), 58, 0); },
      canals: [[[-46, -20], [-30, -25], [-14, -21], [4, -27], [22, -22], [46, -27]]],
      lanes: [[[-38, 33], [-20, 30], [-6, 34]], [[6, 34], [20, 30], [38, 33]],
              [[-15, -9], [-27, -5], [-35, -14], [-33, -36]], [[15, 9], [27, 15], [33, 27]], [[12, -14], [20, -32], [34, -36]], [[-14, 14], [-28, 18], [-30, 28]]],
      tree: i => (i % 5 ? PP(5, 7.5) : RP(1.2, 1.8, false)),
      house: i => [H(() => B.rumahPanggung(6, 4.4), 7.2, 6.2), H(() => B.rumahPanggung(5.4, 4.2, "#c9a26a", "#5a3a2e"), 6.6, 6), H(() => B.toko("#2f7fbf"), 5.4, 4.4), H(() => B.rumahPanggung(6, 4.4, "#d8c8a0", "#2f6a8a"), 7.2, 6.2)][i % 4],
      prop: () => B.fishRack(),
      center: () => A.obstacle(M.tugu(), 0, 0, 3.4),
      landmarks: (land, site) => {
        for (const [x, z, r] of [[-30, 38, 0.3], [-14, 39, -0.2], [30, 38, 0.2]]) A.solid(B.boat(), x, z, 4.6, 1.2, r);
        land(() => B.pendopo(6), 30, -8, 6.5, 6.5);
        for (let i = 0; i < 3; i++) { const at = site(-20 + i * 6, 14, 1.8); if (at) A.obstacle(M.warung(["#d6453a", "#2f7fbf", "#3b9a4f"][i]), at[0], at[1], 1.7, 0); }
      } },
    // the highland village (Payon): paths that twist between the houses, a stream from the lake
    barisan: { seed: 25, ground: "grass", plaza: "dirt", road: "dirt", lane: "dirt", sky: "#b4c8d0", light: { hemi: 1.05, sun: 1.7, fog: [26, 70] }, wiggle: 12, every: 6, density: 0.75,
      cover: { bush: 26, stump: 6, moss: 16, grass: 3000 }, trees: 18, laneW: 3,
      canals: [[[22, -15], [30, -4], [22, 8], [33, 20], [46, 27]]], canalW: 3,
      lanes: [[[-15, -12], [-24, -5], [-34, -12], [-30, -27], [-17, -34], [-5, -30]], [[12, 14], [22, 9], [32, 17], [29, 32], [15, 34]], [[-12, 16], [-23, 22], [-17, 35]], [[10, -15], [14, -30], [4, -38]]],
      tree: i => TP(1.3, 1.7, { tall: 1.15, greens: ["#2f6a34", "#3a7a3a", "#2a5a2e"] }),
      house: i => [H(() => B.rumahGadang(7, 4.4), 7.6, 5), H(() => B.rumahGadang(6, 4.2, "#2a221e"), 6.6, 4.8), H(() => B.lumbung(), 2.8, 2.4), H(() => B.rumahGadang(8, 4.6), 8.6, 5.2)][i % 4],
      center: () => A.obstacle(M.tugu(), 0, 0, 3.4),
      landmarks: () => {
        A.add(A.pool(26, -25, 8, "#3a7f9a")); A.obstacleCircle(26, -25, 7.5);
        for (let i = 0; i < 9; i++) { const a = i * 0.7; A.obstacle(B.reeds(), 26 + Math.cos(a) * 8.6, -25 + Math.sin(a) * 8.6, 0.3); }
      } },
    // the longhouse village (Payon in the jungle): forest trails, a river with log bridges along the west
    betang: { seed: 27, ground: "forest", plaza: "dirt", road: "dirt", lane: "dirt", sky: "#a0c0a8", light: { hemi: 0.95, sun: 1.4, fog: [24, 66] }, wiggle: 13, every: 7, density: 0.7,
      cover: { bush: 32, stump: 8, moss: 30, grass: 2400 }, trees: 24, laneW: 3, bank: "dirt",
      canals: [[[-30, -46], [-34, -30], [-27, -14], [-35, 4], [-26, 22], [-36, 40], [-30, 46]]],
      lanes: [[[-13, -14], [-18, -24], [-6, -33], [10, -31], [19, -21], [14, -13]], [[-14, 14], [-22, 18], [-22, 32]], [[16, 15], [26, 28], [12, 36]], [[17, -8], [30, -16], [34, -30]]],
      tree: i => TP(1.5, 1.9, { tall: 1.3, greens: ["#1f5a2a", "#2a6a30", "#1a4a24"] }),
      house: i => [H(() => B.betang(10, 4.4), 11, 7), H(() => B.rumahPanggung(5, 4, "#8a6a44", "#5a4632"), 6.2, 5.8), H(() => B.lumbung(), 2.8, 2.4), H(() => B.betang(8, 4.2), 9, 6.8)][i % 4],
      prop: () => B.totem(rand(3, 4.2)),
      center: () => A.obstacle(B.totem(5), 0, 0, 0.8),
      landmarks: land => { land(() => B.betang(22, 5), -4, -38, 23, 8, 0); land(() => B.betang(18, 5), 20, 36, 19, 8, R); } },
    // the temple town: a straight holy road north to the pura, garden paths and subak channels either side
    puri: { seed: 29, ground: "grass", plaza: "temple", road: "cobble", lane: "dirt", sky: "#a8d8ee", wiggle: 0, every: 6, density: 0.75, laneW: 3,
      cover: { bush: 22, stump: 2, moss: 10, grass: 2600 }, trees: 10, canalW: 2.6,
      under: () => { A.patch(E.texturedPatch(100, 26, "water", 6, 0.03), 0, 58); },
      canals: [[[-46, 14], [-32, 12], [-19, 16]], [[19, -14], [32, -10], [46, -13]], [[-46, -30], [-30, -34], [-12, -38]]],
      lanes: [[[-14, -16], [-24, -10], [-34, -2], [-36, 26]], [[14, 16], [26, 22], [34, 32], [22, 38]], [[14, -16], [22, -30], [36, -34]], [[-14, 16], [-20, 30], [-8, 36]], [[-14, -16], [-20, -26], [-34, -26]]],
      tree: i => (i % 3 ? PP(5, 6.5) : TP(1.1, 1.3, { flowers: "#f8f0e0", greens: ["#3f7f34", "#4c8f3c"] })),
      house: i => [H(() => B.bale(4), 4.8, 4.8), H(() => B.limasan(5, 4.2, "#d8c0a0", "#2e2620"), 5.6, 6.2), H(() => B.meru(3), 2.4, 2.4), H(() => B.bale(4.5), 5.3, 5.3)][i % 4],
      prop: () => B.penjor(6),
      center: () => A.obstacle(B.meru(5), 0, 0, 1.6),
      landmarks: (land, site) => {
        for (const [x, z, t] of [[-26, -24, 7], [-20, -36, 5], [-36, -16, 3], [26, -24, 5]]) { const at = site(x, z, 1.6); if (at) A.solid(B.meru(t), at[0], at[1], 2.4, 2.4, 0); }
        for (let i = 0; i < 10; i++) { const at = site(-28 + (i % 4) * 7, 22 + Math.floor(i / 4) * 7, 3.6); if (at) A.patch(E.texturedPatch(7, 7, "paddy", 4, 0.022), at[0], at[1]); }
      } },
    // the savanna outpost: dirt trails between the tall houses and the stone graves
    sumba: { seed: 31, ground: "savanna", plaza: "dirt", road: "dirt", lane: "dirt", sky: "#c8dcf0", light: { hemi: 1.2, sun: 2.3, fog: [40, 95] }, wiggle: 11, every: 7, density: 0.7, laneW: 3,
      cover: { bush: 8, stump: 4, moss: 0, grass: 1600 }, trees: 14,
      under: () => { A.patch(E.texturedPatch(26, 100, "water", 6, 0.03), -58, 0); },
      lanes: [[[-14, -14], [-26, -10], [-32, -26], [-20, -36]], [[14, 14], [30, 10], [36, 26]], [[-14, 14], [-30, 24], [-26, 36]], [[14, -14], [24, -28], [12, -36]]],
      tree: i => (i % 3 ? TP(1.1, 1.5, { flat: true, greens: ["#6a8a3a", "#7a9a40", "#5a7a34"] }) : RP(1.4, 2.2, false)),
      house: i => [H(() => B.umaSumba(5), 6, 6), H(() => B.megalith(), 3, 2), H(() => B.umaSumba(4.4), 5.4, 5.4), H(() => B.lumbung(), 2.8, 2.4)][i % 4],
      center: () => A.obstacle(B.megalith(), 0, 0, 1.8),
      landmarks: () => { for (let i = 0; i < 6; i++) A.obstacle(RP(0.8, 1.5, false), ...A.freeSpot({ x: 38, z: 38 }, (x, z) => Math.hypot(x, z) > 18, 1.4), 0.8); } },
  };
  const CITY_MAPS = {};
  for (const [id, cfg] of Object.entries(CITY_CFG))
    CITY_MAPS[id] = { name: CITIES[id].name, en: CITIES[id].en, build: cityBuilder(id, cfg), sky: cfg.sky, light: cfg.light, spawns: [], town: true, city: true };

  const MAPS = {
    kota: { name: "Kota Nusa", en: "Nusa Town", build: buildTown, sky: "#9fd3f0", spawns: [], town: true, city: true },
    ...FIELDS,
    ...CITY_MAPS,
    ...ROOM_MAPS,
    balai: { name: "Balai Kota", en: "Town Hall", build: buildBalai, sky: "#2a2420", light: { hemi: 1.0, sun: 0.9, fog: [30, 70] }, spawns: [], town: true,
             localSpawns: [["boneka_latihan", -14, -8], ["boneka_latihan", -14, -2], ["boneka_latihan", -14, 4]] },
    toko: { name: "Toko Senjata & Baju", en: "Weapon & Clothing Shop", build: buildShop, sky: "#3a2a20", light: { hemi: 1.1, sun: 0.8, fog: [30, 60] }, spawns: [], town: true },
    gang: { name: "Gang Gelap", en: "Guarded Alley (trial)", build: buildGang, sky: "#141018", light: { hemi: 0.55, sun: 0.4, fog: [14, 40] }, spawns: [], local: true },
  };

  // dungeons: open floors that everyone shares, plus a timed party run of the same floors (DUNGEONS below)
  const dark = { hemi: 0.55, sun: 0.5, fog: [18, 55] };
  for (const [kind, D] of Object.entries(DUNGEONS)) {
    D.floors.forEach((f, i) => {
      const id = `${kind}${i + 1}`;
      const up = i === 0 ? { to: D.exit[0], pos: D.exit[1], name: `Keluar ke ${MAPS[D.exit[0]].name}`, en: "Exit" }
                         : { to: `${kind}${i}`, pos: [0, -D.half + 7], name: `Naik ke ${D.floors[i - 1].name}`, en: "Up" };
      const down = i < D.floors.length - 1 ? { to: `${kind}${i + 2}`, pos: [0, D.half - 7], name: `Turun ke ${D.floors[i + 1].name}`, en: "Down" } : null;
      const range = [[-D.half + 3, D.half - 3], [-D.half + 3, D.half - 9]];
      const spawns = pick(f.mobs, f.n || 7, ...range);
      const base = { name: f.name, en: f.en, lv: f.lv, sky: D.sky, light: f.light || D.light || dark, spawns, exit: D.exit };
      MAPS[id] = { ...base, build: dungeonFloor(f.theme, 100 + i * 7 + kind.length * 31, D.half, [up, down]), cave: true };
      MAPS["run_" + id] = { ...base, name: `${f.name} (Run)`, build: dungeonFloor(f.theme, 100 + i * 7 + kind.length * 31, D.half, [null, null]), dungeon: kind, floor: i + 1, last: i === D.floors.length - 1 };
    });
    D.runFloors = D.floors.map((f, i) => `run_${kind}${i + 1}`);
  }
  return MAPS;
}

// The seven dungeons of the database. floors: theme, monsters (by id), name. exit: map + where you come out.
export const DUNGEONS = {
  kubur: { name: "Rumah Kosong & Kuburan Tua", en: "Empty House & Old Graveyard", minLv: 28, half: 26, sky: "#141018", exit: ["hutan", [36, -11]],
    keeper: "Mbah Darmo", keeperEn: "Grave Keeper",
    floors: [{ theme: "house", name: "Rumah Kosong", en: "The Empty House", lv: "30-39", mobs: ["tuyul", "jelangkung", "pocong", "suster_ngesot"] },
             { theme: "grave", name: "Kuburan Tua", en: "The Old Graveyard", lv: "42-55", mobs: ["kolor_ijo", "wewe_gombel", "kuntilanak", "sundel_bolong", "genderuwo"], n: 6, light: { hemi: 0.5, sun: 0.45, fog: [14, 48] } },
             { theme: "grave", name: "Makam Ratu", en: "The Queen's Tomb", lv: "49-60", mobs: ["ratu_kuntilanak", "kuntilanak", "sundel_bolong"], n: 5, light: { hemi: 0.45, sun: 0.4, fog: [12, 44] } }],
    reward: { zeny: 6000, items: [["jamu_kuning", 5], ["jamu_ajaib", 3]], rare: [["liontin_mustika", 0.1], ["jubah_batik", 0.2]] } },
  candi: { name: "Candi Agung", en: "The Great Temple", minLv: 43, half: 26, sky: "#2a2420", light: { hemi: 0.7, sun: 0.8, fog: [22, 65] }, exit: ["hutan", [-36, 7]],
    keeper: "Resi Wiku", keeperEn: "Temple Sage",
    floors: [{ theme: "temple", name: "Pelataran Candi", en: "Temple Courtyard", lv: "45-53", mobs: ["kepala_kala", "penjaga_stupa", "relief_warrior"] },
             { theme: "temple", name: "Lorong Relief", en: "Relief Galleries", lv: "57-65", mobs: ["arca_hidup", "naga_candi", "dwarapala_guardian"] },
             { theme: "temple", name: "Puncak Candi", en: "Temple Summit", lv: "60-70", mobs: ["batara_kala", "dwarapala_guardian", "naga_candi"], n: 4 }],
    reward: { zeny: 12000, items: [["jamu_kuning", 8], ["jamu_ajaib", 5]], rare: [["mahkota_raja_jawa", 0.05], ["tombak_ombak", 0.1]] } },
  segara: { name: "Gua Segara", en: "Sea Cave", minLv: 48, half: 26, sky: "#0c1a24", exit: ["pantai", [-38, 14]], keeper: "Pak Nelayan", keeperEn: "Old Fisherman",
    floors: [{ theme: "seacave", name: "Gua Segara", en: "Sea Cave", lv: "50-60", mobs: ["ubur_ubur_racun", "kepiting_raksasa", "ikan_duyung"] },
             { theme: "seacave", name: "Istana Laut Kidul", en: "Palace of the South Sea", lv: "65-75", mobs: ["bajak_laut", "siluman_ular", "nyi_roro_kidul"], light: { hemi: 0.6, sun: 0.5, fog: [16, 52] } }],
    reward: { zeny: 14000, items: [["jamu_putih", 5]], rare: [["selendang_bidadari", 0.05], ["tombak_ombak", 0.1]] } },
  pura: { name: "Pura Leak", en: "Leak Temple", minLv: 53, half: 26, sky: "#2a141a", light: { hemi: 0.6, sun: 0.6, fog: [18, 58] }, exit: ["savana", [-38, 0]], keeper: "Jero Mangku", keeperEn: "Temple Priest",
    floors: [{ theme: "pura", name: "Jaba Pura", en: "Outer Court", lv: "55-64", mobs: ["bade_terbang", "celuluk", "babi_ngepet"] },
             { theme: "pura", name: "Jeroan Pura", en: "Inner Sanctum", lv: "68-78", mobs: ["barong_liar", "leak", "rangda"] }],
    reward: { zeny: 16000, items: [["jamu_putih", 6]], rare: [["topeng_barong", 0.15], ["tameng_garuda", 0.05]] } },
  rimba: { name: "Rimba Kalimantan", en: "Kalimantan Wilds", minLv: 58, half: 26, sky: "#0e1a10", light: { hemi: 0.55, sun: 0.6, fog: [16, 50] }, exit: ["hujan", [0, -26]], keeper: "Pak Dayak", keeperEn: "Forest Guide",
    floors: [{ theme: "jungle", name: "Rimba Kalimantan", en: "Kalimantan Wilds", lv: "60-69", mobs: ["orang_bunian", "kuyang", "mawas"] },
             { theme: "jungle", name: "Jantung Rimba", en: "Heart of the Wilds", lv: "74-82", mobs: ["hantu_pemburu", "buaya_putih", "raja_mawas"] }],
    reward: { zeny: 18000, items: [["jamu_putih", 8]], rare: [["kapak_raja_hutan", 0.05], ["terompah_sakti", 0.05]] } },
  lembah: { name: "Lembah Sumatra", en: "Sumatra Valley", minLv: 63, half: 26, sky: "#1a2026", light: { hemi: 0.6, sun: 0.6, fog: [14, 46] }, exit: ["hujan", [0, 26]], keeper: "Datuk Nan Tuo", keeperEn: "Village Elder",
    floors: [{ theme: "valley", name: "Lembah Berkabut", en: "Misty Valley", lv: "65-74", mobs: ["orang_pendek", "palasik", "cindaku"] },
             { theme: "valley", name: "Lembah Begu", en: "Valley of the Begu", lv: "78-86", mobs: ["harimau_jadi_jadian", "begu_ganjang", "begu_ganjang_raksasa"] }],
    reward: { zeny: 20000, items: [["jamu_putih", 8]], rare: [["batu_merah_delima", 0.03], ["jubah_pendekar", 0.1]] } },
  kawah: { name: "Kawah Gunung", en: "Volcano Crater", minLv: 76, half: 26, sky: "#2a140c", light: { hemi: 0.75, sun: 0.9, fog: [20, 60] }, exit: ["merapi", [0, -28]], keeper: "Mbah Maridjan", keeperEn: "Mountain Keeper",
    floors: [{ theme: "crater", name: "Bibir Kawah", en: "Crater Rim", lv: "78-84", mobs: ["jin_api", "buto_cakil"], n: 9 },
             { theme: "crater", name: "Perut Gunung", en: "Inside the Mountain", lv: "89-95", mobs: ["buto_ijo", "garuda_muda"], n: 8 },
             { theme: "crater", name: "Singgasana Api", en: "Throne of Fire", lv: "95-99", mobs: ["garuda", "naga_antaboga", "buto_cakil"], n: 4 }],
    reward: { zeny: 30000, items: [["jamu_putih_pekat", 5]], rare: [["baju_zirah_naga", 0.05], ["busur_cakrawala", 0.03]] } },
};
