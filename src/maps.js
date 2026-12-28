// World maps: town, the eight fields and the seven dungeons of the Monster Database.
// A = helpers from main.js. Monsters for each map come from their "Area" in the database.
import * as THREE from "./lib/three.min.js";
import * as E from "./env.js";
import * as B from "./buildings.js";
import * as M from "./models.js";
import { MONSTERS } from "./data.js";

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
    A.gate(37, 0, R / 2); A.gate(-37, 0, R / 2); A.gate(0, -37, 0); A.gate(0, 37, 0);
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
    A.solid(B.toko("#3b9a4f"), 9.5, 20, 5, 4, R / 2);
    A.solid(B.toko("#f2a23a", "#efe0c8"), 9.5, 28, 5, 4, R / 2);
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
      A.obstacle(i % 3 ? E.palm(rand(4.5, 6)) : E.tree(rand(1.1, 1.4)), x, z, 0.8);
    }
    A.fence(-27, -11, 8, 0); A.fence(27, -11.5, 6, 0); A.fence(-27, 12, 9, 0); A.fence(40, 15, 9, R / 2);
    for (let i = 0; i < 6; i++) A.obstacle(E.rock(rand(0.6, 1.1)), ...A.freeSpot({ x: 40, z: 40 }, townFree, 1.2), 0.7);
    A.townNPCs();
    A.portal(42, 0, "sawah", [-52, 0], "Ke Sawah & Desa", "To Paddies & Village");
    A.portal(-42, 0, "pantai", [47, 0], "Ke Pantai & Pesisir", "To the Coast");
    A.portal(0, -42, "hutan", [0, 32], "Ke Hutan Jawa", "To Java Forest");
    A.portal(0, 42, "pasar", [0, -28], "Ke Kota & Pasar", "To the City Market");
    A.decorate({ x: 42, z: 42 }, townFree, { bush: 22, stump: 3, moss: 12, grass: 3000 });
  }

  // ---------------------------------------------------------------- Sawah & Desa
  const fieldFree = (x, z) => Math.abs(z) > 3 && !(x > 38 && Math.abs(z) < 30);
  function buildField() {
    E.reseed(13);
    A.setBounds(60, 36);
    A.ground(140, 90, "grass", 7);
    for (let ix = -4; ix <= 4; ix++) for (let iz = -2; iz <= 2; iz++) {
      if ((ix + iz) % 3 === 0) continue;
      A.patch(E.texturedPatch(8.5, 8.5, "paddy", 4.25, 0.022), ix * 11 - 6, iz * 13);
    }
    A.patch(E.texturedPatch(130, 4.5, "dirt", 5, 0.03), 0, 0);
    // the village (desa) on the east side
    A.solid(B.joglo(6, 5, "#efe2c4", "#9c4a2a"), 46, -14, 6, 5, R / 2);
    A.solid(B.limasan(6, 4.6, "#e8d8b8", "#7a3c22"), 46, 13, 6, 6.5, R / 2);
    A.solid(B.lumbung(), 52, -24, 2.6, 2.2, 0.3);
    A.solid(B.sumur(), 40, 6, 1.6, 1.6, 0);
    A.solid(B.posRonda(), 52, 24, 2.2, 1.8, 0);
    for (let i = 0; i < 34; i++) {
      const x = rand(-58, 58), z = (A.rand(0, 1) < 0.5 ? -1 : 1) * rand(6, 35);
      A.obstacle(A.rand(0, 1) < 0.65 ? E.palm(rand(4.5, 6.5)) : E.tree(rand(1, 1.4)), x, z, 0.8);
    }
    for (let i = 0; i < 16; i++) A.obstacle(E.rock(rand(0.8, 1.6)), rand(-56, 56), (A.rand(0, 1) < .5 ? -1 : 1) * rand(5, 34), 0.8);
    A.obstacle(M.gubuk(), -30, -10, 1.8, 0.4);
    A.obstacle(M.gubuk(), 8, 18, 1.8, -0.2);
    A.obstacle(M.gubuk(), 36, -16, 1.8, 0.9);
    A.solid(B.lumbung(), -44, -22, 2.6, 2.2, 0.4);
    A.fence(-36, 14, 20, 0); A.fence(-20, -24, 14, 0.15);
    A.portal(-56, 0, "kota", [38, 0], "Ke Kota Nusa", "To Nusa Town");
    A.decorate({ x: 58, z: 34 }, fieldFree, { bush: 26, stump: 6, moss: 18, grass: 4200 });
  }


  // ---------------------------------------------------------------- Hutan Jawa (bamboo and teak forest)
  const path = z => Math.sin(z * 0.08) * 8;
  const forestFree = (x, z) => Math.abs(x - path(z)) > 4 && !(x > 30 && z < 0 && z > -22) && !(x < -30 && z > -4 && z < 18);
  function buildForest() {
    E.reseed(21);
    A.setBounds(50, 40);
    A.ground(120, 100, "forest", 7);
    const pts = []; for (let z = 46; z >= -46; z -= 1.5) pts.push([path(z), z]);
    A.add(E.pathRibbon(pts, 5, "dirt", 5));
    scatter(50, forestFree, 1.6, () => B.bambooClump(5 + Math.floor(rand(0, 5)), rand(6, 9)), 1.0);
    scatter(14, forestFree, 1.8, () => E.tree(rand(1.1, 1.5)));
    scatter(14, forestFree, 1.2, () => E.rock(rand(0.7, 1.4)), 0.8);
    A.entrance("kubur", 40, -11, "house", -R / 2);
    A.entrance("candi", -40, 7, "temple", R / 2);
    A.portal(path(38), 38, "kota", [0, -36], "Ke Kota Nusa", "To Nusa Town");
    A.portal(path(-38), -38, "merapi", [0, 34], "Ke Gunung & Kawah", "To the Mountain");
    A.decorate({ x: 50, z: 40 }, forestFree, { bush: 30, stump: 10, moss: 30, grass: 2600 });
  }

  // ---------------------------------------------------------------- Kota & Pasar (the city market district)
  const pasarFree = (x, z) => Math.abs(x) > 4 && Math.abs(z) > 4;
  function buildPasar() {
    E.reseed(51);
    A.setBounds(48, 36);
    A.ground(120, 100, "asphalt", 6);
    A.patch(E.texturedPatch(100, 6, "cobble", 3.2, 0.022), 0, 0);
    A.patch(E.texturedPatch(6, 80, "cobble", 3.2, 0.023), 0, 0);
    const colors = ["#2f7fbf", "#d6453a", "#3b9a4f", "#f2a23a", "#7a3fa0"];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) A.solid(B.toko(colors[(i + (s > 0 ? 2 : 0)) % 5], i % 2 ? "#f0e6d2" : "#e8dcc8"), -42 + i * 9 + 4, s * 10, 5, 4, s > 0 ? R : 0);
    for (let i = 0; i < 10; i++) A.obstacle(M.warung(colors[i % 5]), rand(-40, 40), (i % 2 ? 1 : -1) * rand(17, 30), 1.7, rand(0, 6));
    for (let i = 0; i < 6; i++) A.solid(B.gerobak(), rand(-40, 40), (i % 2 ? 1 : -1) * rand(5, 7), 1.7, 1.1, rand(-0.3, 0.3));
    for (const d of [-36, -24, -12, 12, 24, 36]) { A.obstacle(B.lamp(), d, 4.6, 0.2); A.obstacle(B.lamp(), d, -4.6, 0.2); }
    A.solid(B.pendopo(6), -30, 28, 6.5, 6.5, 0);
    A.solid(B.posRonda(), 34, 28, 2.2, 1.8, 0);
    A.portal(0, -33, "kota", [0, 38], "Ke Kota Nusa", "To Nusa Town");
    A.decorate({ x: 46, z: 34 }, (x, z) => pasarFree(x, z) && Math.abs(z) > 14, { bush: 12, stump: 0, moss: 0, grass: 500 });
  }

  // ---------------------------------------------------------------- Pantai & Pesisir
  const beachFree = (x, z) => Math.abs(z) > 3.2 && z < 24 && !(x < -34 && z > 8);
  function buildBeach() {
    E.reseed(31);
    A.setBounds(56, 30);
    A.ground(140, 100, "grass", 7);
    A.patch(E.texturedPatch(140, 40, "sand", 6, 0.02), 0, 18);
    A.patch(E.texturedPatch(120, 4.5, "dirt", 5, 0.025), 0, 0);
    A.sea(0, 46, 170, 50);
    for (let i = 0; i < 30; i++) { const x = rand(-52, 52), z = rand(-28, 20); if (Math.abs(z) < 4 || (x < -34 && z > 8)) continue; A.obstacle(E.palm(rand(5, 7)), x, z, 0.8); }
    for (let i = 0; i < 14; i++) A.obstacle(E.rock(rand(0.8, 1.8), false), rand(-30, 52), rand(16, 28), 0.9);
    A.solid(B.boat(), 4, 24, 4.6, 1.2, 0.3); A.solid(B.boat(), 14, 27, 4.6, 1.2, -0.2); A.solid(B.boat(), 30, 26, 4.6, 1.2, 0.1);
    A.obstacle(M.gubuk(), -18, 12, 1.8, 0.2); A.obstacle(M.gubuk(), 8, 14, 1.8, -0.3);
    A.solid(B.limasan(5, 4, "#e8d8b8", "#8a5a2a"), 30, -16, 5, 5.5, 0);
    A.fence(30, -9, 8, 0);
    A.entrance("segara", -44, 18, "seacave", R);
    A.portal(52, 0, "kota", [-38, 0], "Ke Kota Nusa", "To Nusa Town");
    A.portal(-52, 0, "rawa", [40, 0], "Ke Rawa & Sungai", "To the Swamp");
    A.decorate({ x: 54, z: 28 }, (x, z) => beachFree(x, z) && z < 6, { bush: 20, stump: 4, moss: 6, grass: 2000 });
  }

  // ---------------------------------------------------------------- Rawa & Sungai (swamp and river)
  const rawaFree = (x, z) => Math.abs(z - Math.sin(x * 0.07) * 6) > 6 && Math.abs(z) < 34;
  function buildRawa() {
    E.reseed(61);
    A.setBounds(50, 36);
    A.ground(120, 100, "mud", 6);
    const river = []; for (let x = -60; x <= 60; x += 2) river.push([x, Math.sin(x * 0.07) * 6]);
    A.add(E.pathRibbon(river, 9, "water", 6, 0.03));
    scatter(26, rawaFree, 1.8, () => E.tree(rand(1.0, 1.4), { stilts: true, greens: ["#2f6a34", "#3a7a3a", "#4a8a40"], bark: "#5a4a3a" }), 1.0);
    scatter(30, rawaFree, 0.8, () => B.reeds(), 0.4);
    scatter(8, rawaFree, 1.2, () => E.rock(rand(0.6, 1.2)), 0.7);
    A.obstacle(M.gubuk(), 30, -24, 1.8, 0.4);
    A.portal(46, 0, "pantai", [-48, 0], "Ke Pantai & Pesisir", "To the Coast");
    A.portal(-46, 0, "hujan", [40, 0], "Ke Hutan Hujan", "To the Rainforest");
    A.decorate({ x: 48, z: 34 }, rawaFree, { bush: 24, stump: 6, moss: 30, grass: 2400 });
  }

  // ---------------------------------------------------------------- Hutan Hujan Kalimantan & Sumatra
  const hujanFree = (x, z) => Math.abs(z) > 4 && !(Math.abs(x) < 7 && Math.abs(z) > 26);
  function buildHujan() {
    E.reseed(71);
    A.setBounds(50, 38);
    A.ground(120, 100, "forest", 6);
    const pts = []; for (let x = 60; x >= -60; x -= 2) pts.push([x, Math.sin(x * 0.05) * 2]);
    A.add(E.pathRibbon(pts, 5, "dirt", 5));
    scatter(20, hujanFree, 2.4, () => E.tree(rand(1.4, 1.8), { tall: 1.3, greens: ["#1f5a2a", "#2a6a30", "#2f7a34", "#1a4a24"] }), 1.6);
    scatter(16, hujanFree, 1.6, () => E.tree(rand(1.0, 1.4), { greens: ["#2a6a30", "#3a7a3a"] }), 0.9);
    scatter(30, hujanFree, 1.0, () => B.fern(), 0.5);
    A.entrance("rimba", 0, -32, "jungle", 0);
    A.entrance("lembah", 0, 32, "valley", R);
    A.portal(46, 0, "rawa", [-42, 0], "Ke Rawa & Sungai", "To the Swamp");
    A.portal(-46, 0, "savana", [44, 0], "Ke Savana & Pulau Timur", "To the Eastern Isles");
    A.decorate({ x: 48, z: 36 }, hujanFree, { bush: 40, stump: 8, moss: 40, grass: 2600 });
  }

  // ---------------------------------------------------------------- Savana & Pulau Timur
  const savanaFree = (x, z) => Math.abs(z) > 3.5 && !(x < -32 && Math.abs(z) < 12);
  function buildSavana() {
    E.reseed(81);
    A.setBounds(52, 38);
    A.ground(130, 100, "savanna", 7);
    A.patch(E.texturedPatch(120, 4.5, "dirt", 5, 0.025), 0, 0);
    scatter(18, savanaFree, 2.0, () => E.tree(rand(1.1, 1.5), { flat: true, greens: ["#6a8a3a", "#7a9a40", "#5a7a34"] }), 0.9);
    scatter(16, savanaFree, 1.4, () => E.rock(rand(0.8, 1.8), false), 0.9);
    for (const [x, z] of [[20, -20], [28, -26], [14, 22]]) A.solid(B.lumbung(), x, z, 2.6, 2.2, rand(0, 3));
    A.entrance("pura", -44, 0, "pura", R / 2);
    A.portal(48, 0, "hujan", [-42, 0], "Ke Hutan Hujan", "To the Rainforest");
    A.decorate({ x: 50, z: 36 }, savanaFree, { bush: 12, stump: 4, moss: 0, grass: 1500 });
  }

  // ---------------------------------------------------------------- Gunung & Kawah
  const merapiFree = (x, z) => Math.abs(x) > 3.6 && !(Math.abs(x) < 9 && z < -26);
  function buildMerapi() {
    E.reseed(41);
    A.setBounds(50, 40);
    A.ground(140, 110, "ash", 7);
    A.patch(E.texturedPatch(5, 86, "dirt", 5, 0.02), 0, 0, 0);
    const v = B.volcano(); v.position.set(10, -2, -120); A.add(v);
    A.smoke(10, 32, -120);
    scatter(26, merapiFree, 1.6, () => B.lavaRock(rand(0.8, 1.8)), 1.0);
    scatter(16, merapiFree, 1.6, () => E.tree(rand(0.9, 1.2), A.rand(0, 1) < 0.4 ? { dead: true, bark: "#3a3028" } : {}), 0.8);
    scatter(10, merapiFree, 1, () => E.stump(rand(0.9, 1.3)), 0.5);
    A.entrance("kawah", 0, -34, "crater", 0);
    A.portal(0, 38, "hutan", [path(-34), -34], "Ke Hutan Jawa", "To Java Forest");
    A.decorate({ x: 50, z: 40 }, merapiFree, { bush: 8, stump: 0, moss: 4, grass: 900 });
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
        scatter(8, keep, 2, () => E.tree(rand(1.0, 1.3), { flowers: "#f4f1ea", greens: ["#3a5a2e", "#2e4a26"], bark: "#4a3a2e" }), 0.9, area);
        scatter(6, keep, 1.5, () => E.tree(rand(1.0, 1.3), { dead: true, bark: "#2e2a26" }), 0.7, area);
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
        scatter(16, keep, 2.6, () => E.tree(rand(1.3, 1.6), { tall: 1.2, greens: ["#1a3a1e", "#1f4a24", "#24502a"] }), 1.4, area);
        scatter(24, keep, 1.0, () => B.fern(), 0.5, area);
      } else if (theme === "valley") {
        scatter(18, keep, 1.6, () => E.rock(rand(1.0, 2.0)), 1.0, area);
        scatter(10, keep, 1.8, () => E.tree(rand(1.0, 1.4), { greens: ["#2e4a36", "#3a5a40"] }), 0.9, area);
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

  const MAPS = {
    kota: { name: "Kota Nusa", en: "Nusa Town", build: buildTown, sky: "#9fd3f0", spawns: [], town: true },
    sawah: { name: "Sawah & Desa", en: "Paddies & Village", lv: "1-15", build: buildField, sky: "#a7dcf2", spawns: areaSpawns("Sawah & Desa", [-54, 34], [-32, 32]) },
    pasar: { name: "Kota & Pasar", en: "City Market", lv: "10-35", build: buildPasar, sky: "#b8c8d8", spawns: areaSpawns("Kota & Pasar", [-44, 44], [-32, 32]) },
    hutan: { name: "Hutan Jawa", en: "Java Forest", lv: "20-43", build: buildForest, sky: "#b8dcc8", light: { hemi: 1.0, sun: 1.6, fog: [40, 100] }, spawns: areaSpawns("Hutan Jawa", [-46, 46], [-36, 36]) },
    pantai: { name: "Pantai & Pesisir", en: "The Coast", lv: "25-48", build: buildBeach, sky: "#9fd8f4", spawns: areaSpawns("Pantai & Pesisir", [-50, 50], [-26, 26]) },
    rawa: { name: "Rawa & Sungai", en: "Swamp & River", lv: "30-50", build: buildRawa, sky: "#a8c0a8", light: { hemi: 0.95, sun: 1.5, fog: [35, 95] }, spawns: areaSpawns("Rawa & Sungai", [-46, 46], [-32, 32]) },
    hujan: { name: "Hutan Hujan", en: "Kalimantan & Sumatra Rainforest", lv: "40-63", build: buildHujan, sky: "#98b8a0", light: { hemi: 0.9, sun: 1.3, fog: [30, 85] }, spawns: areaSpawns("Hutan Hujan Kalimantan & Sumatra", [-46, 46], [-34, 34]) },
    savana: { name: "Savana & Pulau Timur", en: "Savanna & Eastern Isles", lv: "50-73", build: buildSavana, sky: "#c8dcf0", light: { hemi: 1.2, sun: 2.3, fog: [60, 130] }, spawns: areaSpawns("Savana & Pulau Timur", [-48, 48], [-34, 34]) },
    merapi: { name: "Gunung & Kawah", en: "Mountain & Crater", lv: "60-83", build: buildMerapi, sky: "#c9b8a8", light: { hemi: 0.95, sun: 1.7, fog: [45, 120] }, spawns: areaSpawns("Gunung & Kawah", [-46, 46], [-36, 36]) },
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
