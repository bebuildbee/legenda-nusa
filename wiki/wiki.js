// Legenda Nusa Wiki: a small single-page wiki rendered from window.LN (generated from the game's own data).
(() => {
const D = window.LN, I = D.ITEMS, M = D.MONSTERS, S = D.SKILLS, J = D.JOBS, MAPS = D.maps;
const $ = s => document.querySelector(s), page = $("#page");
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = n => (n ?? 0).toLocaleString("en-US");
const pct = c => c >= 0.01 ? `${+(c * 100).toFixed(2)}%` : `${+(c * 100).toFixed(3)}%`;
const PAINTED = new Set(D.icons);

// ---------------------------------------------------------------- derived lookups
const SRC = D.sources || {};
const BASE = Object.fromEntries(Object.entries(I).filter(([id, it]) => !id.includes("@") && it.type !== "egg" && SRC[id]));
const droppedBy = {};
for (const [mid, m] of Object.entries(M)) for (const [iid, ch] of m.drops || []) (droppedBy[iid] ||= []).push([mid, ch]);
Object.values(droppedBy).forEach(l => l.sort((a, b) => b[1] - a[1]));
const livesIn = {};
for (const [mapId, mp] of Object.entries(MAPS)) for (const [mid, n] of mp.spawns || []) (livesIn[mid] ||= []).push([mapId, n]);
const soldBy = {};
for (const [sid, sh] of Object.entries(D.shops)) for (const iid of sh.items) (soldBy[iid] ||= []).push(sh);
const cardOf = {}; for (const [id, it] of Object.entries(BASE)) if (it.type === "card" && it.monster) cardOf[it.monster] = id;
function rarity(it) {
  if (!it || it.type === "card") return "common";
  if (/boss|Boss/.test(it.desc || "") || (it.dropOnly && !it.price && it.sell >= 20000)) return "legendary";
  const lv = Math.max(it.reqLv || 0, Math.max(0, (it.wlv || 1) - 1) * 20);
  return lv >= 70 ? "epic" : lv >= 40 ? "rare" : lv >= 20 ? "uncommon" : "common";
}
const RAR = { common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic", legendary: "Legendary" };
const CATS = [
  ["weapons", "Weapons", it => it.type === "weapon"],
  ["armour", "Armour", it => ["armor", "shield", "garment", "shoes"].includes(it.type)],
  ["headgear", "Headgear", it => ["head", "mid", "low"].includes(it.type)],
  ["accessories", "Accessories", it => it.type === "acc"],
  ["consumables", "Consumables", it => it.type === "heal" || it.type === "use"],
  ["materials", "Materials", it => it.type === "etc"],
  ["cards", "Jimat Cards", it => it.type === "card"],
];
const TYPE_NAME = { weapon: "Weapon", armor: "Armour", shield: "Shield", garment: "Garment", shoes: "Footgear", head: "Upper headgear", mid: "Middle headgear", low: "Lower headgear",
  acc: "Accessory", heal: "Restorative", use: "Usable", etc: "Material", card: "Jimat card" };
const jobName = id => J[id] ? `${J[id].en}` : id;

// ---------------------------------------------------------------- small renderers
function icon(id, cls = "") {
  const it = BASE[id]; const r = rarity(it);
  const inner = PAINTED.has(id) && it?.type !== "card" ? `<img src="../art/icons/${id}.png" alt="" loading="lazy">` : (D.itemSvg[id] || "");
  return `<span class="ic ${cls} r-${r}">${inner}</span>`;
}
const itemLink = id => BASE[id] ? `<a href="#/item/${id}">${esc(BASE[id].name)}</a>` : esc(id);
const monName = id => M[id] ? M[id].en || M[id].name : id;
const monLink = id => M[id] ? `<a href="#/monster/${id}">${esc(monName(id))}</a>` : esc(id);
const mapLink = id => MAPS[id] ? `<a href="#/map/${id}">${esc(MAPS[id].en || MAPS[id].name)}</a>` : esc(id);
const skillIcon = id => `<span class="ic">${(S[id]?.svg || "").replace('href="art/', 'href="../art/')}</span>`;
const el = e => `<span class="badge el-${esc(e)}">${esc(e)}</span>`;
function table(cols, rows, id) {
  return `<div class="tbl-wrap"><table ${id ? `id="${id}"` : ""}><thead><tr>${cols.map((c, i) => `<th data-i="${i}" class="${c.num ? "num" : ""}">${c.t}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map((v, i) => `<td class="${cols[i].num ? "num" : ""}" data-s="${esc(typeof v === "object" ? v.s : "")}">${typeof v === "object" ? v.h : v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function sortable(tbl) {
  if (!tbl) return;
  tbl.querySelectorAll("th").forEach(th => th.onclick = () => {
    const i = +th.dataset.i, rows = [...tbl.tBodies[0].rows], dir = th.dataset.dir === "asc" ? -1 : 1;
    tbl.querySelectorAll("th").forEach(t => delete t.dataset.dir); th.dataset.dir = dir === 1 ? "asc" : "desc";
    const val = r => { const c = r.cells[i]; const s = c.dataset.s; return s !== "" ? (isNaN(+s) ? s : +s) : c.textContent.trim().toLowerCase(); };
    rows.sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * dir; });
    rows.forEach(r => tbl.tBodies[0].appendChild(r));
  });
}
const set = (html, title) => { page.innerHTML = html; document.title = (title ? title + " · " : "") + "Legenda Nusa Wiki"; window.scrollTo(0, 0); page.querySelectorAll("table").forEach(sortable); };

// ---------------------------------------------------------------- pages
const P = {};
P[""] = () => {
  const n = { items: Object.values(BASE).length, mon: Object.keys(M).length, jobs: Object.keys(J).length, maps: Object.keys(MAPS).length, skills: Object.keys(S).length, quests: Object.keys(D.QUESTS).length };
  set(`<section class="hero">
      <img src="../art/brand/logo-960.png" alt="Legenda Nusa" width="960" height="532">
      <p class="tagline">Jelajahi Legenda. Ukir Takdirmu.</p>
      <p class="lore">Di balik kabut gunung dan lautan luas, tersembunyi legenda yang menunggu untuk ditemukan.</p>
      <a class="cta" href="../">Play now</a><a class="cta alt" href="#/start">Getting started</a>
    </section>
    <p class="lore" style="text-align:center">Selamat datang, Petualang. Tanah Nusa menantikan kisahmu.</p>
    <p>Legenda Nusa is a fantasy MMORPG built from the folklore, mythology and traditional objects of the Indonesian archipelago, in the spirit of classic hand-painted online RPGs. This wiki is generated from the game's own data, so every number here is the one in the game.</p>
    <div class="stat-row">
      <div class="stat"><b>${n.jobs}</b><span>Jobs</span></div><div class="stat"><b>${n.skills}</b><span>Skills</span></div><div class="stat"><b>${n.mon}</b><span>Monsters</span></div>
      <div class="stat"><b>${fmt(n.items)}</b><span>Items</span></div><div class="stat"><b>${n.maps}</b><span>Maps</span></div><div class="stat"><b>${n.quests}</b><span>Quests</span></div>
    </div>
    <h2>Explore</h2>
    <div class="cards">
      <a class="card" href="#/start"><h3>Getting Started</h3><p>Controls on PC and phone, your first steps, dying and getting back up.</p></a>
      <a class="card" href="#/jobs"><h3>Jobs &amp; Skills</h3><p>Novice, six 1st jobs and twelve 2nd jobs, with every skill level.</p></a>
      <a class="card" href="#/monsters"><h3>Monster Book</h3><p>Stats, elements, where they live and everything they drop.</p></a>
      <a class="card" href="#/items"><h3>Items</h3><p>Weapons, armour, headgear, potions, materials and Jimat cards.</p></a>
      <a class="card" href="#/maps"><h3>The World</h3><p>Towns, fields and dungeons of the Nusa lands.</p></a>
      <a class="card" href="#/quests"><h3>Quests</h3><p>Hunting quests, givers and rewards.</p></a>
      <a class="card" href="#/pets"><h3>Pets</h3><p>Which monsters can be tamed, with what, and their bonus.</p></a>
      <a class="card" href="#/systems"><h3>Game Systems</h3><p>Refining, Jimat cards, dyeing, parties, trading, rarity and EXP.</p></a>
    </div>`);
};

P.start = () => set(`<h1>Getting Started</h1><p class="lore">Every legend begins with a single step.</p>
  <h2>Your first steps</h2>
  <ol>
    <li>Create a character (gender, hairstyle, hair colour, face and skin) and enter <b>Kota Nusa</b>, the starting town.</li>
    <li>Talk to <b>Pak Kades</b> (Village Head) for your first hunting quests, then head into the rice fields outside town.</li>
    <li>As a <b>Novice</b>, reach <b>Job Level ${D.exp.JOB_MAX}</b>, then visit the <b>Guru Silat</b> to choose one of the six 1st jobs and pass its trial.</li>
    <li>At <b>Job Level 40</b> of your 1st job, the job masters in the <b>Balai Kota</b> (Town Hall) offer the trials for the two 2nd jobs of your line.</li>
  </ol>
  <h2>Controls on PC</h2>
  <div class="tbl-wrap"><table><tbody>
    <tr><td>Move / attack / talk / pick up</td><td>Click the ground, a monster, an NPC or an item</td></tr>
    <tr><td><span class="kbd">A</span></td><td>Attack the selected monster, or the nearest one on screen</td></tr>
    <tr><td><span class="kbd">X</span></td><td>Switch to the next monster on screen</td></tr>
    <tr><td><span class="kbd">D</span></td><td>Pick up items nearby</td></tr>
    <tr><td><span class="kbd">S</span> or <span class="kbd">Insert</span></td><td>Sit down / stand up (recover HP and SP faster)</td></tr>
    <tr><td><span class="kbd">F1</span> to <span class="kbd">F9</span></td><td>Hotbar: potions and skills</td></tr>
    <tr><td><span class="kbd">Alt</span>+<span class="kbd">A</span> / <span class="kbd">E</span> / <span class="kbd">Q</span> / <span class="kbd">S</span> / <span class="kbd">U</span> / <span class="kbd">H</span></td><td>Status / Items / Equipment / Skills / Quests / Help</td></tr>
    <tr><td><span class="kbd">PageUp</span> / <span class="kbd">PageDown</span>, mouse wheel</td><td>Tilt and zoom the camera</td></tr>
    <tr><td><span class="kbd">Esc</span></td><td>Close windows and dialogs</td></tr>
  </tbody></table></div>
  <h2>Controls on phone and tablet</h2>
  <p>Play in landscape. Drag the joystick on the left to walk, tap a monster to select it (a ring appears under it) and tap it again or press <b>Attack</b> to fight. <b>Switch</b> moves the ring to the next monster. Skills that need a target go straight to the selected monster. Tap NPCs and items to use them. Their size and position can be changed in <b>Settings</b>. Low graphics in Settings helps older tablets run smoothly.</p>
  <h2>Chat commands</h2>
  <div class="tbl-wrap"><table><tbody>
    <tr><td><code>/a message</code> or <code>/all message</code></td><td>Talk to everyone online</td></tr>
    <tr><td><code>/p message</code></td><td>Talk to your party</td></tr>
    <tr><td><code>/w name message</code></td><td>Whisper to one player</td></tr>
    <tr><td><code>/invite name</code>, <code>/leave</code></td><td>Invite a player to your party, leave your party</td></tr>
    <tr><td><code>/trade name</code></td><td>Ask a player to trade</td></tr>
    <tr><td><code>/who</code></td><td>Who is online</td></tr>
    <tr><td><code>/town</code></td><td>Go back to your save point</td></tr>
  </tbody></table></div>
  <h2>Fainting and getting back up</h2>
  <p>When your HP reaches zero you faint. Every job except the Novice loses <b>1% of the Base EXP</b> needed for the next level. You then choose:</p>
  <ul><li><b>Return to town</b>: wake up at your save point with half HP and SP (this also ends a dungeon run). Set your save point at any city inn, or with Mbak Sari in Kota Nusa.</li>
      <li><b>Get up here</b>: wait <b>90 seconds</b> and stand up on the same spot with half HP and SP. Monsters leave you alone for a few seconds after you get up.</li></ul>`, "Getting Started");

P.jobs = () => {
  const card = id => `<a class="card job-card" href="#/job/${id}"><img src="img/jobs/${id}.png" alt="" loading="lazy"><h3>${esc(J[id].en)}</h3><small>${esc(J[id].name)}</small></a>`;
  const t1 = Object.keys(J).filter(k => J[k].tier === 1);
  set(`<h1>Jobs</h1><p class="lore">Choose your path, then carve your destiny.</p>
    <p>Everyone starts as a <a href="#/job/novice">Novice</a>. At Job Level ${D.exp.JOB_MAX} you pick one of six 1st jobs; at Job Level 40 each 1st job branches into two 2nd jobs. Your first-job skills stay with you.</p>
    ${t1.map(f => `<h2>${esc(J[f].en)} line</h2><div class="tree">${card(f).replace('class="card', 'style="width:200px" class="card')}<span class="arrow">➜</span>${Object.keys(J).filter(k => J[k].from === f).map(k => card(k).replace('class="card', 'style="width:200px" class="card')).join("")}</div>`).join("")}
    <h2>Novice</h2><div class="cards" style="max-width:240px">${card("novice")}</div>`, "Jobs");
};
P.job = id => {
  const j = J[id]; if (!j) return P.notfound();
  const sk = Object.entries(S).filter(([, s]) => s.job === id);
  const next = Object.keys(J).filter(k => J[k].from === id), from = j.from || (j.tier === 1 ? "novice" : null);
  const lvl = l => `Lv ${l.lv}: ${esc(l.desc || "")}${l.sp != null ? ` <small>(SP ${l.sp})</small>` : ""}`;
  set(`<div class="crumbs"><a href="#/jobs">Jobs</a> › ${esc(j.en)}</div>
    <div class="detail"><img class="portrait" src="img/jobs/${id}.png" alt="${esc(j.en)}">
      <div><h1>${esc(j.en)}</h1><p class="sub">${esc(j.name)}</p>
        <p>${esc((j.desc || "").replace(/^[^(]*\(|\)$/g, "") || (id === "novice" ? "Every adventurer starts here. Novices lose no EXP when they faint." : ""))}</p>
        <dl class="kv"><dt>Tier</dt><dd>${["Novice", "1st job", "2nd job"][j.tier || 0]}</dd>
          ${from ? `<dt>Comes from</dt><dd><a href="#/job/${from}">${jobName(from)}</a></dd>` : ""}
          ${next.length ? `<dt>Leads to</dt><dd>${next.map(k => `<a href="#/job/${k}">${jobName(k)}</a>`).join(" · ")}</dd>` : ""}
          <dt>HP / SP growth</dt><dd>×${j.hpMul ?? 1} / ×${j.spMul ?? 1}</dd>
          ${j.tier ? `<dt>Max Job Level</dt><dd>${D.exp.JOB1_MAX}</dd>` : `<dt>Max Job Level</dt><dd>${D.exp.JOB_MAX}</dd>`}
          ${D.LINE_OF[id] ? `<dt>Colour theme</dt><dd>${esc(D.LINE_OF[id])} line · dye at Bu Penjahit (<a href="#/systems">see Dyes</a>)</dd>` : ""}
        </dl></div></div>
    <h2>Skills</h2>${sk.length ? sk.map(([sid, s]) => `<div class="skill">${skillIcon(sid)}<div><b>${esc(s.en)}</b> <small>${esc(s.name)} · max Lv ${s.max}${s.passive ? " · passive" : ""}</small>
        <div>${esc(s.levels?.[0]?.desc || "")}</div>
        ${s.max > 1 ? `<details><summary>All ${s.max} levels</summary><div class="lvls">${s.levels.map(lvl).join("<br>")}</div></details>` : ""}</div></div>`).join("") : "<p class='muted'>No skills listed.</p>"}
    ${j.tier ? `<h2>Weapons</h2><div class="pill-list">${Object.entries(BASE).filter(([, it]) => it.type === "weapon" && (it.jobs || []).includes(id)).sort((a, b) => (a[1].reqLv || 0) - (b[1].reqLv || 0)).map(([iid]) => `<span class="name-cell" style="display:inline-flex;margin:0 10px 8px 0">${icon(iid, "sm")}${itemLink(iid)}</span>`).join("")}</div>` : ""}`, j.en);
};

P.monsters = () => {
  const areas = [...new Set(Object.values(M).map(m => m.area).filter(Boolean))].sort(), els = [...new Set(Object.values(M).map(m => m.element))].sort(), races = [...new Set(Object.values(M).map(m => m.race))].sort();
  set(`<h1>Monster Book</h1><p class="lore">Legenda yang kau cari kini berdiri di hadapanmu.</p>
    <div class="filters"><input id="mq" placeholder="Filter by name" type="search">
      <select id="ma"><option value="">All areas</option>${areas.map(a => `<option>${esc(a)}</option>`).join("")}</select>
      <select id="me"><option value="">All elements</option>${els.map(a => `<option>${esc(a)}</option>`).join("")}</select>
      <select id="mr"><option value="">All races</option>${races.map(a => `<option>${esc(a)}</option>`).join("")}</select>
      <label><input type="checkbox" id="mag"> Aggressive only</label></div>
    ${table([{ t: "Monster" }, { t: "Lv", num: 1 }, { t: "HP", num: 1 }, { t: "Element" }, { t: "Race" }, { t: "Size" }, { t: "Area" }, { t: "Base EXP", num: 1 }, { t: "Job EXP", num: 1 }],
      Object.entries(M).sort((a, b) => a[1].lv - b[1].lv).map(([id, m]) => [
        { h: `<span class="name-cell"><a href="#/monster/${id}">${esc(monName(id))}</a>${m.aggressive ? ' <span class="badge aggr">Aggressive</span>' : ""}${m.boss ? ' <span class="badge el-Holy">Boss</span>' : ""}</span>`, s: monName(id).toLowerCase() },
        { h: m.lv, s: m.lv }, { h: fmt(m.hp), s: m.hp }, { h: el(m.element), s: m.element }, m.race, m.size, esc(m.area || ""), { h: fmt(m.exp), s: m.exp }, { h: fmt(m.jexp), s: m.jexp }]), "mt")}`, "Monsters");
  const t = $("#mt"), f = () => { const q = $("#mq").value.toLowerCase(), a = $("#ma").value, e = $("#me").value, r = $("#mr").value, ag = $("#mag").checked;
    [...t.tBodies[0].rows].forEach(row => { const c = row.cells; row.style.display = (!q || c[0].textContent.toLowerCase().includes(q)) && (!a || c[6].textContent === a) && (!e || c[3].textContent === e) && (!r || c[4].textContent === r) && (!ag || /Aggressive/.test(c[0].textContent)) ? "" : "none"; }); };
  ["#mq", "#ma", "#me", "#mr", "#mag"].forEach(s => $(s).oninput = f);
};
P.monster = id => {
  const m = M[id]; if (!m) return P.notfound();
  const drops = m.drops || [], card = cardOf[id];
  set(`<div class="crumbs"><a href="#/monsters">Monster Book</a> › ${esc(monName(id))}</div>
    <div class="detail"><div class="ic big" style="font-size:52px;background:linear-gradient(#22405a,#172b3a);border-color:#a8752b;color:#f0d28a">${esc((monName(id)[0] || "?"))}</div>
      <div><h1>${esc(monName(id))}</h1><p class="sub">${esc(m.name)}</p>
        <div>${el(m.element)}<span class="badge">${esc(m.race)}</span><span class="badge">${esc(m.size)}</span>${m.aggressive ? '<span class="badge aggr">Aggressive</span>' : '<span class="badge">Passive</span>'}${m.ranged ? '<span class="badge">Ranged</span>' : ""}${m.boss ? '<span class="badge el-Holy">Boss</span>' : ""}</div>
        ${m.motion ? `<p class="muted">${esc(m.motion)}</p>` : ""}
        <div class="stat-row"><div class="stat"><b>${m.lv}</b><span>Level</span></div><div class="stat"><b>${fmt(m.hp)}</b><span>HP</span></div>
          <div class="stat"><b>${fmt(m.exp)}</b><span>Base EXP</span></div><div class="stat"><b>${fmt(m.jexp)}</b><span>Job EXP</span></div>
          <div class="stat"><b>${(m.zeny || [0, 0]).join(" - ")}</b><span>Ruple</span></div></div>
        <dl class="kv"><dt>ATK</dt><dd>${(m.atk || []).join(" - ")}</dd><dt>DEF / MDEF</dt><dd>${m.def} / ${m.mdef}</dd>
          <dt>STR AGI VIT INT DEX LUK</dt><dd>${[m.str, m.agi, m.vit, m.int, m.dex, m.luk].join(" · ")}</dd><dt>HIT / FLEE</dt><dd>${m.hit} / ${m.flee}</dd>
          <dt>Behaviour</dt><dd>${esc(m.behaviour || "")}</dd><dt>Respawn</dt><dd>${m.respawn ? m.respawn.join(" - ") + " s" : "-"}</dd>
          <dt>Area</dt><dd>${esc(m.area || "-")}</dd></dl></div></div>
    <h2>Where to find it</h2>${(livesIn[id] || []).length ? `<p>${livesIn[id].map(([mp, n]) => `${mapLink(mp)} <small>(${n})</small>`).join(" · ")}</p>` : "<p class='muted'>Not found in the open fields (dungeon, trial or event monster).</p>"}
    <h2>Drops</h2>${table([{ t: "Item" }, { t: "Chance", num: 1 }], drops.map(([iid, ch]) => [{ h: `<span class="name-cell">${icon(iid, "sm")}${itemLink(iid)}</span>`, s: BASE[iid]?.name }, { h: pct(ch), s: ch }]))}
    ${card ? `<p>Its Jimat card: ${itemLink(card)}</p>` : ""}`, monName(id));
};

P.items = (cat = "weapons") => {
  const C = CATS.find(c => c[0] === cat) || CATS[0];
  const list = Object.entries(BASE).filter(([, it]) => C[2](it)).sort((a, b) => (a[1].reqLv || 0) - (b[1].reqLv || 0) || (a[1].price || 0) - (b[1].price || 0));
  const isW = C[0] === "weapons", isA = ["armour", "headgear"].includes(C[0]);
  const cols = [{ t: "Item" }, { t: "Type" }, ...(isW ? [{ t: "ATK", num: 1 }, { t: "Lv", num: 1 }] : isA ? [{ t: "DEF", num: 1 }, { t: "Lv", num: 1 }] : []), { t: "Rarity" }, { t: "Buy", num: 1 }, { t: "Sell", num: 1 }];
  set(`<h1>Items</h1><p class="lore">Warisan para raja. Kekuatan yang tertidur selama berabad-abad.</p>
    <div class="tabs">${CATS.map(c => `<a href="#/items/${c[0]}" class="${c[0] === C[0] ? "on" : ""}">${c[1]}</a>`).join("")}</div>
    <div class="filters"><input id="iq" placeholder="Filter ${esc(C[1].toLowerCase())}" type="search"> <small>${list.length} items · click a column to sort</small></div>
    ${table(cols, list.map(([id, it]) => { const r = rarity(it); return [
      { h: `<span class="name-cell">${icon(id, "sm")}<span><a href="#/item/${id}">${esc(it.name)}</a><small>${esc(it.type === "card" ? (it.desc || "") : (it.en || ""))}</small></span></span>`, s: it.name.toLowerCase() },
      esc(it.wtypeEn || it.wtype || TYPE_NAME[it.type] || it.type),
      ...(isW ? [{ h: it.atk ?? "", s: it.atk || 0 }, { h: it.reqLv || 1, s: it.reqLv || 1 }] : isA ? [{ h: it.def ?? "", s: it.def || 0 }, { h: it.reqLv || 1, s: it.reqLv || 1 }] : []),
      { h: `<span class="rar ${r}">${RAR[r]}</span>`, s: ["common", "uncommon", "rare", "epic", "legendary"].indexOf(r) },
      { h: it.shop && it.price ? fmt(it.price) : "-", s: it.shop ? it.price : 0 }, { h: fmt(it.sell), s: it.sell || 0 }]; }), "it")}`, C[1]);
  const t = $("#it"); $("#iq").oninput = () => { const q = $("#iq").value.toLowerCase(); [...t.tBodies[0].rows].forEach(r => r.style.display = !q || r.cells[0].textContent.toLowerCase().includes(q) ? "" : "none"); };
};
P.item = id => {
  const it = BASE[id]; if (!it) return P.notfound();
  const r = rarity(it), cat = CATS.find(c => c[2](it));
  const by = droppedBy[id] || [], shops = soldBy[id] || [];
  const B = it.bonus ? Object.entries(it.bonus).map(([k, v]) => typeof v === "object" ? `${k} ${JSON.stringify(v)}` : `${k.toUpperCase()} ${v > 0 ? "+" : ""}${v}`).join(", ") : "";
  set(`<div class="crumbs"><a href="#/items">Items</a> › ${cat ? `<a href="#/items/${cat[0]}">${cat[1]}</a> › ` : ""}${esc(it.name)}</div>
    <div class="detail">${icon(id, "big")}<div><h1>${esc(it.name)}</h1><p class="sub">${esc(it.type === "card" ? "Jimat card" : it.en || "")}</p>
      <span class="rar ${r}">${RAR[r]}</span>
      <p>${esc(it.desc || "")}</p>
      <dl class="kv"><dt>Type</dt><dd>${esc(TYPE_NAME[it.type] || it.type)}${it.wtype ? " · " + esc(it.wtypeEn || it.wtype) : ""}${it.hand === "two" ? " · two-handed" : ""}</dd>
        ${it.atk != null ? `<dt>ATK</dt><dd>${it.atk}</dd>` : ""}${it.matk != null ? `<dt>MATK</dt><dd>${it.matk}</dd>` : ""}${it.def != null ? `<dt>DEF</dt><dd>${it.def}</dd>` : ""}
        ${it.reqLv ? `<dt>Required level</dt><dd>${it.reqLv}</dd>` : ""}${it.wlv ? `<dt>Weapon level</dt><dd>${it.wlv}</dd>` : ""}${it.slots != null ? `<dt>Card slots</dt><dd>${it.slots}</dd>` : ""}
        ${it.jobs ? `<dt>Jobs</dt><dd>${it.jobs.map(j => `<a href="#/job/${j}">${jobName(j)}</a>`).join(" · ")}</dd>` : ""}
        ${B ? `<dt>Bonus</dt><dd>${esc(B)}</dd>` : ""}${it.cslot ? `<dt>Goes in</dt><dd>${esc(it.cslot)} slot</dd>` : ""}
        ${it.w != null ? `<dt>Weight</dt><dd>${it.w}</dd>` : ""}<dt>Buy / sell</dt><dd>${it.shop && it.price ? fmt(it.price) + " Ruple" : "Not sold"} / ${fmt(it.sell)} Ruple</dd>
        </dl></div></div>
    <h2>How to get it</h2>${sourcesHtml(id)}`, it.name);
};

function sourcesHtml(id) {
  const L = SRC[id] || [], by = k => L.filter(x => x.k === k), out = [];
  const shops = by("shop"); if (shops.length) out.push(`<p><b>Buy from</b> ${[...new Map(shops.map(s => [s.who, s])).values()].map(s => `${esc(s.who)} <small>(${esc(s.where)})</small>`).join(" · ")}</p>`);
  const st = by("starter"); if (st.length) out.push(`<p><b>Starting item</b> for every new character.</p>`);
  const js = by("jobstart"); if (js.length) out.push(`<p><b>Given when you become</b> ${js.map(x => `<a href="#/job/${x.job}">${jobName(x.job)}</a>`).join(" · ")}.</p>`);
  const tr = by("trial"); if (tr.length) out.push(`<p><b>Reward for passing the job trial</b> of ${tr.map(x => `<a href="#/job/${x.job}">${jobName(x.job)}</a>`).join(" · ")}.</p>`);
  const qs = by("quest"); if (qs.length) out.push(`<p><b>Quest reward:</b> ${qs.map(x => `${esc(D.QUESTS[x.quest]?.en || x.quest)} <small>(${x.n}×, from ${esc(D.QUESTS[x.quest]?.giver || "")})</small>`).join(" · ")}</p>`);
  const ch = by("chest"); if (ch.length) out.push(`<p><b>Dungeon treasure chest:</b> ${ch.map(x => `${esc(D.DUNGEONS[x.dungeon]?.en || x.dungeon)} <small>(${x.ch ? pct(x.ch) + " chance" : x.n + "× every run"})</small>`).join(" · ")}</p>`);
  const sm = by("smelt"); if (sm.length) out.push(`<p><b>Smelted</b> by Pak Pandai Besi from 5× ${sm.map(x => itemLink(x.from)).join(", ")}.</p>`);
  const dr = by("drop").sort((a, b) => b.ch - a.ch);
  if (dr.length) out.push(table([{ t: "Dropped by" }, { t: "Lv", num: 1 }, { t: "Chance", num: 1 }], dr.map(x => [{ h: monLink(x.mon), s: monName(x.mon) }, { h: M[x.mon].lv, s: M[x.mon].lv }, { h: pct(x.ch), s: x.ch }])) +
    `<p class="muted">Thieves and Rogues can also steal it from these monsters.</p>`);
  return out.join("") || "<p class='muted'>Not available yet.</p>";
}
P.maps = () => {
  const groups = [["Towns", ([, m]) => m.town], ["Fields", ([, m]) => !m.town && !m.local && !m.dungeon && (m.spawns || []).length], ["Trials and special areas", ([, m]) => m.local]];
  const card = ([id, m]) => `<a class="card" href="#/map/${id}"><h3>${esc(m.en || m.name)}</h3><small>${esc(m.name)}</small>${(m.spawns || []).length ? `<p>${m.spawns.slice(0, 4).map(s => esc(monName(s[0]))).join(", ")}${m.spawns.length > 4 ? "..." : ""}</p>` : ""}</a>`;
  const E = Object.entries(MAPS), dg = Object.entries(D.DUNGEONS);
  set(`<h1>The World</h1><p class="lore">Every mountain, forest, temple and ocean carries a story.</p>
    ${groups.map(([t, f]) => { const l = E.filter(f).filter(([id]) => !/\d$/.test(id) || !dg.some(([k]) => id.startsWith(k))); return l.length ? `<h2>${t}</h2><div class="cards">${l.map(card).join("")}</div>` : ""; }).join("")}
    <h2>Dungeons</h2><div class="cards">${dg.map(([k, d]) => `<div class="card"><h3>${esc(d.en || d.name)}</h3><small>${esc(d.name)}</small><p>${d.floors.map((f, i) => mapLink(k + (i + 1))).join(" › ")}</p><p class="muted">Entrance: ${mapLink(d.exit?.[0])}</p></div>`).join("")}</div>`, "World");
};
P.map = id => {
  const m = MAPS[id]; if (!m) return P.notfound();
  set(`<div class="crumbs"><a href="#/maps">World</a> › ${esc(m.en || m.name)}</div><h1>${esc(m.en || m.name)}</h1><p class="sub lore">${esc(m.name)}</p>
    ${m.town ? "<p>A safe town: no monsters, shops and NPCs.</p>" + cityInfo(id) : ""}
    ${(m.spawns || []).length ? `<h2>Monsters</h2>${table([{ t: "Monster" }, { t: "Lv", num: 1 }, { t: "Element" }, { t: "Count", num: 1 }],
      m.spawns.map(([mid, n]) => [{ h: monLink(mid) + (M[mid]?.aggressive ? ' <span class="badge aggr">Aggressive</span>' : ""), s: monName(mid) }, { h: M[mid]?.lv ?? "", s: M[mid]?.lv || 0 }, M[mid] ? el(M[mid].element) : "", { h: n, s: n }]))}` : ""}`, m.en || m.name);
};

function cityInfo(id) {
  const C = D.CITIES?.[id], F = D.CITY_FOLK?.[id]; if (!C) return "";
  const sh = Object.values(D.shops).filter(x => x.where === C.name && x.items.length);
  return `<p>Region: <b>${esc(C.region)}</b>. ${C.tier ? `Its shops sell gear for <b>Lv ${C.tier[0]}-${C.tier[1]}</b>.` : "No gear shops: a rest stop with an inn, storage and the Ghoib Gate."}</p>
    <p><b>${esc(F.gudang)}</b> (Warehouse Keeper) stores your items for free. <b>${esc(F.kuncen)}</b> (Ghoib Gate Master) sends you to any other city for free.${F.inn ? ` <b>${esc(F.inn)}</b> runs the inn: heal and set your save point.` : ""}</p>
    ${sh.map(x => `<h2>${esc(x.who)}</h2><div class="cards">${x.items.map(i => `<span class="name-cell">${icon(i, "sm")}${itemLink(i)}</span>`).join(" ")}</div>`).join("")}`;
}
P.quests = () => set(`<h1>Quests</h1>${table([{ t: "Quest" }, { t: "Giver" }, { t: "Task" }, { t: "Reward" }],
  Object.entries(D.QUESTS).map(([id, q]) => [`<b>${esc(q.en || q.name)}</b><small>${esc(q.name)}</small>`, esc(q.giver || ""),
    q.target ? `Defeat ${q.count} ${monLink(q.target)}` : esc((q.text || "").split("\n").pop()),
    `${fmt(q.reward?.zeny)} Ruple · ${fmt(q.reward?.exp)} Base · ${fmt(q.reward?.jexp)} Job${(q.reward?.items || []).map(([i, n]) => ` · ${n}× ${itemLink(i)}`).join("")}`]))}`, "Quests");

P.pets = () => set(`<h1>Pets</h1><p>Use the taming item within 6 steps of the monster. The chance starts at 20% and rises to 75% the weaker the monster is; on success you get its egg. Feed your pet to keep it happy; a happy pet gives its bonus. Taming items and pet food are sold by <b>Mbak Rina</b> in Kota Nusa.</p>
  ${table([{ t: "Pet" }, { t: "Taming item" }, { t: "Food" }, { t: "Bonus" }], Object.entries(D.PETS).map(([mid, p]) => [{ h: monLink(mid), s: monName(mid) },
    `<span class="name-cell">${icon(p.tame, "sm")}${itemLink(p.tame)}</span>`, `<span class="name-cell">${icon(p.food, "sm")}${itemLink(p.food)}</span>`, esc(p.txt || "")]))}`, "Pets");

P.systems = () => set(`<h1>Game Systems</h1>
  <h2 id="refine">Refining</h2><p>Bring a weapon or armour to <b>Pak Pandai Besi</b> (or Mbah Pande) with the right material and fee. Each refine level adds ATK (weapons) or 1 DEF (armour). Up to the safe level a refine always succeeds; after that it can fail, and a failed refine destroys the item together with its cards.</p>
  ${table([{ t: "Gear" }, { t: "Material" }, { t: "Fee", num: 1 }, { t: "Safe up to" }], [
    ["Weapon Lv 1", itemLink("batu_asah_kecil"), fmt(50), "+7"], ["Weapon Lv 2", itemLink("batu_asah_besar"), fmt(200), "+6"], ["Weapon Lv 3", itemLink("besi_pamor"), fmt(5000), "+5"],
    ["Weapon Lv 4", itemLink("besi_pamor"), fmt(20000), "+4"], ["Armour", itemLink("lempeng_baja"), fmt(2000), "+4"]])}
  <p class="note">Blacksmiths refine without a fee and with a better chance thanks to their hammer mastery.</p>
  <h2 id="cards">Jimat cards</h2><p>Every monster has a rare <a href="#/items/cards">Jimat card</a>. Put it into an item with a free card slot to add its bonus. Cards can only go into the slot type they are made for (weapon, armour, shield, garment, shoes, headgear or accessory).</p>
  <h2 id="dye">Dyes</h2><p>Every job line shares one colour theme. <b>Bu Penjahit</b> (Tailor) in Kota Nusa can dye your job clothes into one of ${D.DYES.length} colourways for <b>20,000 Ruple</b>. Step through them or type a colour code; your character previews it live.</p>
  <div class="swatches">${D.DYES.map((d, i) => `<div class="sw"><i style="background:${d.main || "#46566c"}"></i><i style="background:${d.accent || "#6a4e3a"}"></i><i style="background:${d.light || "#d8d0bc"}"></i><b>#${i}</b> ${esc(d.en)}</div>`).join("")}</div>
  <p class="muted">#0 is each line's own theme (shown here for the Swordsman line).</p>
  <h2 id="inventory">Inventory</h2><p>The Items window (<span class="kbd">Alt</span>+<span class="kbd">E</span>) has three tabs: <b>Consumables</b> (potions, food, scrolls), <b>Equipment</b> (weapons, armour, headgear, accessories, costumes) and <b>Misc</b> (materials, Jimat cards, pet eggs). Sort each tab <b>as picked up</b>, by <b>type</b> or by <b>rarity</b>; your choice is remembered.</p>
  <h2 id="costumes">Costumes</h2><p>The Equipment window (<span class="kbd">Alt</span>+<span class="kbd">Q</span>) has an <b>Equipment</b> tab and a <b>Costumes</b> tab. Costumes only change how you look: <b>Top</b>, <b>Mid</b> and <b>Low</b> cover the headgear you wear, and <b>Body</b> covers your job outfit. Your stats always come from your real equipment.</p>
  <p>Bu Penjahit can dye a body costume for <b>150,000 Ruple</b>, separately from your job clothes. <span class="muted">Costumes are coming soon.</span></p>
  <h2 id="cities">Cities</h2><p>Every city has an inn (heal, set your save point), a <b>Warehouse Keeper</b> (Penjaga Gudang) and a <b>Ghoib Gate Master</b> (Kuncen Gerbang Ghoib). Both are free for now. The warehouse has no limit and a search box; items you are wearing stay in your bag. The Ghoib Gate sends you to any other city. Consumables are the same in every city, but gear is sold by level band, so stronger gear means travelling further.</p>
  ${table([{ t: "City" }, { t: "Region" }, { t: "Gear sold" }], Object.entries(D.CITIES || {}).map(([id, c]) => [`<a href="#/map/${id}">${esc(c.en)}</a><small>${esc(c.name)}</small>`, esc(c.region), c.tier ? `Lv ${c.tier[0]}-${c.tier[1]}` : "none"]))}
  <h2 id="salon">Hair salon</h2><p><b>Mbak Ayu</b> changes your hairstyle, hair colour and face for 500 Ruple.</p>
  <h2 id="party">Parties</h2><p>Invite players with <code>/invite name</code> or from their menu. The party box shows each member's level, EXP, HP and SP; tap a member to heal or buff them. The leader chooses how loot is shared: <b>single</b> (whoever picks it up), <b>leader</b> (all to the leader) or <b>even</b> (spread across the party).</p>
  <h2 id="trade">Trading</h2><p>Use <code>/trade name</code> or the player's menu. Both sides add items and Ruple, lock the offer, then confirm.</p>
  <h2 id="rarity">Rarity</h2><p>Rarity is shown by the colour of an item's frame, never by changing its painting.</p>
  <p>${Object.entries(RAR).map(([k, v]) => `<span class="rar ${k}">${v}</span>`).join(" ")}</p>
  <ul><li><b>Legendary</b>: boss drops and legendary relics.</li><li><b>Epic</b>: level 70+ gear.</li><li><b>Rare</b>: level 40+ gear.</li><li><b>Uncommon</b>: level 20+ gear.</li><li><b>Common</b>: everything else.</li></ul>
  <h2 id="exp">Experience table</h2>${table([{ t: "Base Lv", num: 1 }, { t: "EXP to next", num: 1 }, { t: "Base Lv", num: 1 }, { t: "EXP to next", num: 1 }],
    Array.from({ length: 25 }, (_, i) => [i * 2 + 1, fmt(D.exp.base[i * 2]), i * 2 + 2, fmt(D.exp.base[i * 2 + 1])]))}
  <h2 id="npcs">People of Kota Nusa</h2>${table([{ t: "Name" }, { t: "Role" }], D.npcs.map(n => [esc(n.name), esc(n.role)]))}`, "Systems");

P.notfound = () => set(`<h1>Not found</h1><p>That page does not exist. Try the search above.</p>`);

// ---------------------------------------------------------------- search
const INDEX = [
  ...Object.entries(BASE).map(([id, it]) => ({ k: "Item", t: it.name, s: it.type === "card" ? "" : it.en, h: `#/item/${id}`, ic: icon(id, "sm") })),
  ...Object.entries(M).map(([id, m]) => ({ k: "Monster", t: monName(id), s: m.name, h: `#/monster/${id}` })),
  ...Object.entries(J).map(([id, j]) => ({ k: "Job", t: j.en, s: j.name, h: `#/job/${id}` })),
  ...Object.entries(S).map(([id, s]) => ({ k: "Skill", t: s.en, s: s.name, h: `#/job/${s.job}`, ic: skillIcon(id).replace('class="ic"', 'class="ic sm"') })),
  ...Object.entries(MAPS).map(([id, m]) => ({ k: "Map", t: m.en || m.name, s: m.name, h: `#/map/${id}` })),
];
const q = $("#q"), res = $("#results");
let sel = -1;
function search() {
  const v = q.value.trim().toLowerCase(); sel = -1;
  if (!v) { res.classList.remove("open"); return; }
  const hits = INDEX.map(e => { const a = (e.t || "").toLowerCase(), b = (e.s || "").toLowerCase(); const sc = a === v ? 0 : a.startsWith(v) ? 1 : b.startsWith(v) ? 2 : a.includes(v) ? 3 : b.includes(v) ? 4 : 9; return [sc, e]; })
    .filter(([s]) => s < 9).sort((x, y) => x[0] - y[0] || x[1].t.localeCompare(y[1].t)).slice(0, 30);
  res.innerHTML = hits.length ? hits.map(([, e]) => `<a href="${e.h}">${e.ic || ""}<span>${esc(e.t)}${e.s && e.s !== e.t ? `<small>${esc(e.s)}</small>` : ""}</span><span class="kind">${e.k}</span></a>`).join("") : `<a>No results</a>`;
  res.classList.add("open");
}
q.oninput = search;
q.onkeydown = e => {
  const links = [...res.querySelectorAll("a[href]")];
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(links.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); links.forEach((l, i) => l.classList.toggle("sel", i === sel)); }
  if (e.key === "Enter" && links.length) { location.hash = links[Math.max(0, sel)].getAttribute("href"); q.value = ""; res.classList.remove("open"); q.blur(); }
  if (e.key === "Escape") { res.classList.remove("open"); q.blur(); }
};
res.onclick = () => { q.value = ""; res.classList.remove("open"); };
document.addEventListener("click", e => { if (!e.target.closest(".search")) res.classList.remove("open"); });
document.addEventListener("keydown", e => { if (e.key === "/" && document.activeElement !== q) { e.preventDefault(); q.focus(); } });
$("#menuBtn").onclick = () => $("#nav").classList.toggle("open");

// ---------------------------------------------------------------- router
function route() {
  const [, a = "", b] = (location.hash || "#/").replace(/^#/, "").split("/");
  document.querySelectorAll("nav.main a").forEach(l => l.classList.toggle("on", l.getAttribute("href") === "#/" + a || (a === "job" && l.getAttribute("href") === "#/jobs") || (a === "monster" && l.getAttribute("href") === "#/monsters") || (a === "item" && l.getAttribute("href") === "#/items") || (a === "map" && l.getAttribute("href") === "#/maps")));
  $("#nav").classList.remove("open");
  (P[a] || P.notfound)(b && decodeURIComponent(b));
}
addEventListener("hashchange", route);
route();
})();
