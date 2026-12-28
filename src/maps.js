// World maps: town, fields and dungeon floors. A = helpers from main.js.
import * as THREE from "./lib/three.min.js";
import * as E from "./env.js";
import * as B from "./buildings.js";
import * as M from "./models.js";

export function createMaps(A) {
  const rand = (a, b) => A.rand(a, b);
  const R = Math.PI;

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
    A.portal(42, 0, "sawah", [-52, 0], "Ke Sawah Pinggiran", "To Outskirt Paddies");
    A.portal(-42, 0, "pantai", [44, 0], "Ke Pantai Selatan", "To South Beach");
    A.portal(0, -42, "hutan", [0, 32], "Ke Hutan Bambu", "To Bamboo Forest");
    A.decorate({ x: 42, z: 42 }, townFree, { bush: 22, stump: 3, moss: 12, grass: 3000 });
  }

  // ---------------------------------------------------------------- Sawah Pinggiran
  const fieldFree = (x, z) => Math.abs(z) > 3 && !(x > 42 && Math.abs(z) < 35);
  function buildField() {
    E.reseed(13);
    A.setBounds(60, 36);
    A.ground(140, 90, "grass", 7);
    for (let ix = -4; ix <= 4; ix++) for (let iz = -2; iz <= 2; iz++) {
      if ((ix + iz) % 3 === 0) continue;
      A.patch(E.texturedPatch(8.5, 8.5, "paddy", 4.25, 0.022), ix * 11 - 6, iz * 13);
    }
    A.patch(E.texturedPatch(130, 4.5, "dirt", 5, 0.03), 0, 0);
    A.patch(E.texturedPatch(18, 70, "ash", 8, 0.026), 51, 0);           // the rough terminal lot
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

  // ---------------------------------------------------------------- Hutan Bambu
  const path = z => Math.sin(z * 0.08) * 8;                             // the winding forest path
  const forestFree = (x, z) => Math.abs(x - path(z)) > 4 && !(x > 30 && z < -2 && z > -20);
  function buildForest() {
    E.reseed(21);
    A.setBounds(50, 40);
    A.ground(120, 100, "forest", 7);
    const pts = []; for (let z = 46; z >= -46; z -= 1.5) pts.push([path(z), z]);
    A.add(E.pathRibbon(pts, 5, "dirt", 5));
    for (let i = 0; i < 55; i++) {
      const [x, z] = A.freeSpot({ x: 50, z: 40 }, forestFree, 1.6);
      A.obstacle(B.bambooClump(5 + Math.floor(A.rand(0, 1) * 5), rand(6, 9)), x, z, 1.0);
    }
    for (let i = 0; i < 12; i++) { const [x, z] = A.freeSpot({ x: 50, z: 40 }, forestFree, 1.8); A.obstacle(E.tree(rand(1.1, 1.5)), x, z, 0.9); }
    for (let i = 0; i < 14; i++) { const [x, z] = A.freeSpot({ x: 50, z: 40 }, forestFree, 1.2); A.obstacle(E.rock(rand(0.7, 1.4)), x, z, 0.8); }
    // the Haunted Cave entrance: a rocky mound with a dark mouth, torches and the keeper
    A.caveMouth(40, -11);
    A.caveKeeper(36, -6);
    A.portal(path(38), 38, "kota", [0, -36], "Ke Kota Nusa", "To Nusa Town");
    A.portal(path(-38), -38, "merapi", [0, 34], "Ke Kaki Merapi", "To Merapi Foothills");
    A.decorate({ x: 50, z: 40 }, forestFree, { bush: 30, stump: 10, moss: 30, grass: 2600 });
  }

  // ---------------------------------------------------------------- Pantai Selatan
  const beachFree = (x, z) => Math.abs(z) > 3.2 && z < 24;
  function buildBeach() {
    E.reseed(31);
    A.setBounds(52, 30);
    A.ground(130, 100, "grass", 7);
    A.patch(E.texturedPatch(130, 40, "sand", 6, 0.02), 0, 18);         // the beach
    A.patch(E.texturedPatch(110, 4.5, "dirt", 5, 0.025), 10, 0);
    A.sea(0, 46, 160, 50);
    for (let i = 0; i < 30; i++) {
      const x = rand(-50, 50), z = rand(-28, 20);
      if (Math.abs(z) < 4) continue;
      A.obstacle(E.palm(rand(5, 7)), x, z, 0.8);
    }
    for (let i = 0; i < 14; i++) A.obstacle(E.rock(rand(0.8, 1.8), false), rand(-50, 50), rand(16, 28), 0.9);
    A.solid(B.boat(), -34, 24, 4.6, 1.2, 0.3);
    A.solid(B.boat(), -26, 27, 4.6, 1.2, -0.2);
    A.solid(B.boat(), 22, 26, 4.6, 1.2, 0.1);
    A.obstacle(M.gubuk(), -18, 12, 1.8, 0.2);
    A.obstacle(M.gubuk(), 8, 14, 1.8, -0.3);
    A.solid(B.limasan(5, 4, "#e8d8b8", "#8a5a2a"), 30, -16, 5, 5.5, 0);
    A.fence(30, -9, 8, 0);
    A.portal(48, 0, "kota", [-38, 0], "Ke Kota Nusa", "To Nusa Town");
    A.decorate({ x: 50, z: 28 }, (x, z) => beachFree(x, z) && z < 6, { bush: 20, stump: 4, moss: 6, grass: 2000 });
  }

  // ---------------------------------------------------------------- Kaki Merapi
  const merapiFree = (x, z) => Math.abs(x) > 3.6 && !(x < -20 && z < -18);
  function buildMerapi() {
    E.reseed(41);
    A.setBounds(50, 40);
    A.ground(140, 110, "ash", 7);
    A.patch(E.texturedPatch(5, 86, "dirt", 5, 0.02), 0, 0, 0);
    const v = B.volcano(); v.position.set(10, -2, -120); A.add(v);
    A.smoke(10, 32, -120);
    for (let i = 0; i < 26; i++) { const [x, z] = A.freeSpot({ x: 50, z: 40 }, merapiFree, 1.6); A.obstacle(B.lavaRock(rand(0.8, 1.8)), x, z, 1.0); }
    for (let i = 0; i < 16; i++) { const [x, z] = A.freeSpot({ x: 50, z: 40 }, merapiFree, 1.6); A.obstacle(E.tree(rand(0.9, 1.2)), x, z, 0.8); }
    for (let i = 0; i < 10; i++) { const [x, z] = A.freeSpot({ x: 50, z: 40 }, merapiFree, 1); A.obstacle(E.stump(rand(0.9, 1.3)), x, z, 0.5); }
    // the Ancient Temple gate: stupas and guardian statues
    A.solid(B.gapura(5), -32, -26, 8, 1.6, 0.3);
    for (const [x, z] of [[-40, -22], [-24, -32], [-42, -32], [-28, -20]]) A.obstacle(B.stupa(1.2), x, z, 1.2);
    A.obstacle(B.brokenStatue(), -36, -18, 0.8);
    A.dungeonKeeper("candi", -26, -22);
    A.portal(-33, -30, "@candi", null, "Candi Kuno", "Ancient Temple", "#ffcf6a");
    A.portal(0, 38, "hutan", [path(-34), -34], "Ke Hutan Bambu", "To Bamboo Forest");
    A.decorate({ x: 50, z: 40 }, merapiFree, { bush: 8, stump: 0, moss: 4, grass: 900 });
  }

  // ---------------------------------------------------------------- dungeon floors
  function dungeonFloor(kind, floor, size) {
    return () => {
      E.reseed(100 + floor * 7 + (kind === "gua" ? 0 : 50));
      const half = size || (floor === 3 ? 20 : 26);
      A.setBounds(half, half);
      A.ground(half * 2 + 30, half * 2 + 30, kind === "gua" ? "rock" : "temple", kind === "gua" ? 6 : 8);
      // walls all around
      for (const s of [-1, 1]) {
        const w1 = kind === "gua" ? B.caveWall(half * 2 + 6, 6) : A.templeWall(half * 2 + 6);
        w1.position.set(0, 0, s * (half + 2)); A.add(w1);
        const w2 = kind === "gua" ? B.caveWall(half * 2 + 6, 6) : A.templeWall(half * 2 + 6);
        w2.position.set(s * (half + 2), 0, 0); w2.rotation.y = R / 2; A.add(w2);
      }
      const torches = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * R * 2 + 0.4;
        const x = Math.cos(a) * (half - 1.5), z = Math.sin(a) * (half - 1.5);
        A.obstacle(B.torch(), x, z, 0.3); torches.push([x, z]);
      }
      A.torchLights(torches.slice(0, 5));
      if (kind === "gua") {
        for (let i = 0; i < 20; i++) { const [x, z] = A.freeSpot({ x: half - 2, z: half - 2 }, (x, z) => Math.hypot(x, z) > 6 && !(Math.abs(x) < 5 && Math.abs(z) > 17), 1.5); A.obstacle(B.stalagmite(rand(0.8, 1.6)), x, z, 0.9); }
        for (let i = 0; i < 10; i++) { const [x, z] = A.freeSpot({ x: half - 2, z: half - 2 }, (x, z) => Math.hypot(x, z) > 6 && !(Math.abs(x) < 5 && Math.abs(z) > 17), 1.2); A.obstacle(E.rock(rand(0.8, 1.6)), x, z, 0.8); }
        for (let i = 0; i < 16; i++) { const [x, z] = A.freeSpot({ x: half - 2, z: half - 2 }, (x, z) => Math.hypot(x, z) > 5 && !(Math.abs(x) < 5 && Math.abs(z) > 17), 0.6); A.obstacle(E.rock(rand(0.3, 0.6), false), x, z, 0.4); }
      } else {
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) A.obstacle(B.templePillar(rand(4, 5.5)), s * 8, -half + 6 + i * ((half * 2 - 12) / 3), 0.8);
        for (let i = 0; i < 6; i++) { const [x, z] = A.freeSpot({ x: half - 2, z: half - 2 }, (x, z) => Math.abs(x) > 11, 1.6); A.obstacle(i % 2 ? B.stupa(rand(0.9, 1.3)) : B.brokenStatue(), x, z, 1.1); }
        A.decorate({ x: half - 1, z: half - 1 }, (x, z) => Math.abs(x) > 10, { bush: 6, stump: 0, moss: 10, grass: 500 });
      }
    };
  }

  // open cave floors: portal up near the top edge, down near the bottom
  function caveFloor(floor) {
    const build = dungeonFloor("gua", floor, 27);
    return () => {
      build();
      if (floor === 1) A.portal(0, 25, "hutan", [37, -6], "Keluar ke Hutan Bambu", "Exit to Bamboo Forest", "#8fe0ff");
      else A.portal(0, 25, "gua" + (floor - 1), [0, -22], `Naik ke B${floor - 1}`, `Up to Floor ${floor - 1}`, "#8fe0ff");
      if (floor < 3) A.portal(0, -25, "gua" + (floor + 1), [0, 22], `Turun ke B${floor + 1}`, `Down to Floor ${floor + 1}`, "#ff6a5a");
    };
  }
  const dark = { hemi: 0.55, sun: 0.5, fog: [18, 55] };
  const MAPS = {
    kota: { name: "Kota Nusa", en: "Nusa Town", build: buildTown, sky: "#9fd3f0", spawns: [], town: true },
    sawah: { name: "Sawah Pinggiran", en: "Outskirt Paddies", lv: "1-9", build: buildField, sky: "#a7dcf2",
             spawns: [["ayam", 18, [-46, 10], [-30, 34]],
                      ["preman_pasar", 9, [18, 46], [-32, 32]], ["preman_terminal", 3, [44, 56], [-30, 30]]] },
    hutan: { name: "Hutan Bambu", en: "Bamboo Forest", lv: "8-15", build: buildForest, sky: "#b8dcc8", light: { hemi: 1.0, sun: 1.6, fog: [40, 100] },
             spawns: [["monyet", 14, [-46, 46], [8, 36]], ["babi_hutan", 10, [-46, 46], [-30, 20]], ["ular_sawah", 9, [-46, 20], [-36, -4]]] },
    pantai: { name: "Pantai Selatan", en: "South Beach", lv: "14-22", build: buildBeach, sky: "#9fd8f4",
              spawns: [["kepiting", 14, [-48, 30], [8, 24]], ["ubur_ubur", 9, [-48, 48], [18, 28]], ["bajak_laut", 9, [-48, -10], [-26, 26]]] },
    merapi: { name: "Kaki Merapi", en: "Merapi Foothills", lv: "22-32", build: buildMerapi, sky: "#c9b8a8", light: { hemi: 0.95, sun: 1.7, fog: [45, 120] },
              spawns: [["komodo", 16, [-46, 46], [-36, 36]], ["arca", 5, [-46, -14], [-36, -8]]] },
    // Gua Hantu: an open, Payon-style dungeon where every ghost and spirit lives. Monsters respawn.
    gua1: { name: "Gua Hantu B1", en: "Haunted Cave, Floor 1", lv: "3-16", build: caveFloor(1), sky: "#141018", light: dark, cave: true,
            spawns: [["tuyul", 16, [-24, 24], [-24, 14]], ["tuyul_hitam", 6, [-24, 24], [-24, -8]]] },
    gua2: { name: "Gua Hantu B2", en: "Haunted Cave, Floor 2", lv: "16-27", build: caveFloor(2), sky: "#100c14", light: dark, cave: true,
            spawns: [["pocong", 10, [-24, 24], [-24, 14]], ["kuntilanak", 7, [-24, 24], [-24, 14]], ["banaspati", 6, [-24, 24], [-24, 14]]] },
    gua3: { name: "Gua Hantu B3", en: "Haunted Cave, Floor 3 · Lair of Buto Ijo", lv: "24-32", build: caveFloor(3), sky: "#0c0a10", light: dark, cave: true,
            spawns: [["leak", 7, [-24, 24], [-24, 14]], ["genderuwo", 7, [-24, 24], [-24, 14]], ["kuntilanak", 4, [-24, 24], [-24, 14]], ["buto_ijo", 1, [-4, 4], [-20, -16]]] },
    candi1: { name: "Candi Kuno I", en: "Ancient Temple, Court 1", build: dungeonFloor("candi", 1), sky: "#2a2420", light: { hemi: 0.7, sun: 0.8, fog: [22, 65] }, dungeon: "candi", floor: 1,
              spawns: [["arca", 7, [-22, 22], [-22, 22]], ["banaspati", 5, [-22, 22], [-22, 22]]] },
    candi2: { name: "Candi Kuno II", en: "Ancient Temple, Court 2", build: dungeonFloor("candi", 2), sky: "#241e1a", light: { hemi: 0.65, sun: 0.75, fog: [22, 65] }, dungeon: "candi", floor: 2,
              spawns: [["arca", 5, [-22, 22], [-22, 22]], ["naga", 6, [-22, 22], [-22, 22]]] },
    candi3: { name: "Puncak Candi", en: "Temple Summit", build: dungeonFloor("candi", 3), sky: "#3a2a22", light: { hemi: 0.8, sun: 1.0, fog: [25, 70] }, dungeon: "candi", floor: 3,
              spawns: [["garuda", 1, [-3, 3], [-12, -8]], ["naga", 3, [-16, 16], [-16, 0]]] },
  };
  return MAPS;
}

export const DUNGEONS = {
  candi: { name: "Candi Kuno", en: "Ancient Temple", minLv: 28, floors: ["candi1", "candi2", "candi3"], exit: ["merapi", [-26, -18]],
           keeper: "Resi Wiku", keeperEn: "Temple Sage",
           reward: { zeny: 9000, items: [["kue_lapis", 5], ["es_dawet", 4]], rare: [["sisik_naga", 0.6], ["golok_lava", 0.2], ["zirah_garuda", 0.08]] } },
};
