// Legenda Nusa game server.
// Runs on your laptop: serves the game page, keeps accounts and saves, and runs the shared world
// (monsters, loot, other players, chat, parties and dungeon instances).
//   node server.js        (or double-click start-server.bat on Windows)
import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { MONSTERS } from "./data.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = { port: 8080, host: "0.0.0.0", ...readJSON(path.join(DIR, "config.json"), {}) };
const DATA = path.join(DIR, "data");
const SAVES = path.join(DATA, "saves");
fs.mkdirSync(SAVES, { recursive: true });
const GAME_PAGE = [path.join(DIR, "..", "index.html"), path.join(DIR, "index.html")].find(f => fs.existsSync(f));

function readJSON(file, fallback) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; } }
function writeJSON(file, obj) { const tmp = file + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(obj)); fs.renameSync(tmp, file); }
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);

// ------------------------------------------------------------------ accounts
const ACC_FILE = path.join(DATA, "accounts.json");
const accounts = readJSON(ACC_FILE, {});
const saveAccounts = () => writeJSON(ACC_FILE, accounts);
const hashPass = (pass, salt) => crypto.scryptSync(pass, salt, 64).toString("hex");
const validName = u => typeof u === "string" && /^[A-Za-z0-9_]{3,16}$/.test(u);
const key = u => u.toLowerCase();
const saveFile = u => path.join(SAVES, key(u) + ".json");

// ------------------------------------------------------------------ the game page, fetched from GitHub Pages (kept for a minute)
const PAGES_URL = "https://bebuildbee.github.io/legenda-nusa/index.html";
let pageCache = { at: 0, html: null };
function latestPage(done) {
  if (pageCache.html && Date.now() - pageCache.at < 60000) return done(pageCache.html);
  let finished = false;
  const finish = html => { if (finished) return; finished = true; if (html) pageCache = { at: Date.now(), html }; done(html || pageCache.html); };
  const req = https.get(PAGES_URL + "?t=" + Date.now(), { headers: { "Cache-Control": "no-cache" } }, r => {
    if (r.statusCode !== 200) { r.resume(); return finish(null); }
    const parts = []; r.on("data", d => parts.push(d)); r.on("end", () => { const html = Buffer.concat(parts).toString("utf8"); finish(html.includes("<canvas") ? html : null); });
  });
  req.on("error", () => finish(null)); req.setTimeout(6000, () => { req.destroy(); finish(null); });
}

// ------------------------------------------------------------------ private VRM characters
// The .vrm files live only on this laptop, in server/private/vrm (never in the public GitHub repo).
// Only logged-in accounts listed in server/private/vrm-players.txt get them (one username per line, or * for everyone).
const PRIVATE = path.join(DIR, "private"), VRM_DIR = path.join(PRIVATE, "vrm"), VRM_PLAYERS = path.join(PRIVATE, "vrm-players.txt");
fs.mkdirSync(VRM_DIR, { recursive: true });
if (!fs.existsSync(VRM_PLAYERS)) fs.writeFileSync(VRM_PLAYERS, "# Usernames that see the VRM characters, one per line. Put * on a line to show them to everyone.\n");
function vrmAllowed(name) {
  let lines = [];
  try { lines = fs.readFileSync(VRM_PLAYERS, "utf8").split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith("#")); } catch {}
  return lines.includes("*") || lines.map(key).includes(key(name || ""));
}
function vrmList() {
  let names = [];
  try { names = fs.readdirSync(VRM_DIR).filter(f => /^[a-z0-9_]+\.vrm$/.test(f)); } catch {}
  return names.map(f => { const st = fs.statSync(path.join(VRM_DIR, f)); return { name: f.slice(0, -4), size: st.size, v: Math.round(st.mtimeMs) }; });
}
function accountByToken(t) {
  if (!t || t.length < 20) return null;
  for (const a of Object.values(accounts)) if (a.tokens?.includes(t)) return a;
  return null;
}
const ALLOW_ORIGIN = o => (o === "https://bebuildbee.github.io" || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || "")) ? o : null;
function serveVrm(req, res, url) {
  const origin = ALLOW_ORIGIN(req.headers.origin), cors = origin ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {};
  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...cors, "Access-Control-Allow-Headers": "Authorization, ngrok-skip-browser-warning", "Access-Control-Allow-Methods": "GET", "Access-Control-Max-Age": "86400" });
    return res.end();
  }
  const a = accountByToken(String(req.headers.authorization || "").replace(/^Bearer /, ""));
  if (!a || !vrmAllowed(a.name)) { res.writeHead(403, cors); return res.end("Not allowed"); }
  if (url === "/vrm/list") { res.writeHead(200, { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }); return res.end(JSON.stringify(vrmList())); }
  const m = url.match(/^\/vrm\/([a-z0-9_]+)\.vrm$/);
  const f = m && path.join(VRM_DIR, m[1] + ".vrm");
  if (!f || !fs.existsSync(f)) { res.writeHead(404, cors); return res.end("Not found"); }
  res.writeHead(200, { ...cors, "Content-Type": "application/octet-stream", "Content-Length": fs.statSync(f).size, "Cache-Control": "private, no-store" });
  fs.createReadStream(f).pipe(res);
}

// ------------------------------------------------------------------ http: the game page + health check
const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url.startsWith("/vrm/")) return serveVrm(req, res, url);
  if (url === "/" || url === "/index.html") {
    // the newest game page from GitHub Pages (so game updates reach players without updating this laptop); this folder's copy if GitHub can't be reached
    return latestPage(page => {
      if (page) { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }); return res.end(page); }
      if (!GAME_PAGE) { res.writeHead(404); return res.end("index.html not found next to the server folder"); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      fs.createReadStream(GAME_PAGE).pipe(res);
    });
  }
  const files = { "/manifest.webmanifest": "application/manifest+json", "/icon-180.png": "image/png", "/icon-192.png": "image/png", "/icon-512.png": "image/png" };
  if (files[url]) {
    const f = path.join(path.dirname(GAME_PAGE || DIR), url.slice(1));
    if (fs.existsSync(f)) { res.writeHead(200, { "Content-Type": files[url], "Cache-Control": "max-age=3600" }); return fs.createReadStream(f).pipe(res); }
  }
  // painted art (weapon textures and later icons): only plain file names inside the art folder
  // a picture missing from this laptop's copy (not updated yet) is loaded from the GitHub Pages copy instead
  if (/^\/art\/(hats|music)\/[a-z0-9_-]+\.(webp|json|mp3)$/.test(url)) { res.writeHead(302, { Location: "https://bebuildbee.github.io/legenda-nusa" + url }); return res.end(); }
  const art = url.match(/^\/art\/(weapons|icons|brand|skills|heads)\/([a-z0-9_-]+)\.png$/);
  if (art) {
    const f = path.join(path.dirname(GAME_PAGE || DIR), "art", art[1], art[2] + ".png");
    if (fs.existsSync(f)) { res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "max-age=86400" }); return fs.createReadStream(f).pipe(res); }
    res.writeHead(302, { Location: "https://bebuildbee.github.io/legenda-nusa" + url }); return res.end();
  }
  // the wiki (static files next to the game)
  const wk = url.match(/^\/wiki\/(?:(index\.html|wiki\.css|wiki\.js|data\.js)|img\/jobs\/([a-z0-9_]+)\.png)?$/);
  if (wk) {
    const rel = wk[2] ? path.join("img", "jobs", wk[2] + ".png") : (wk[1] || "index.html");
    const f = path.join(path.dirname(GAME_PAGE || DIR), "wiki", rel);
    const type = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "application/javascript", ".png": "image/png" }[path.extname(f)];
    if (fs.existsSync(f)) { res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" }); return fs.createReadStream(f).pipe(res); }
  }
  if (url === "/wiki") { res.writeHead(301, { Location: "/wiki/" }); return res.end(); }
  if (url === "/status") {
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    return res.end(JSON.stringify({ name: "Legenda Nusa", online: clients.size }));
  }
  res.writeHead(404); res.end("Not found");
});

// ------------------------------------------------------------------ world state
const clients = new Map();            // id -> client
const byName = new Map();             // lower username -> client
const instances = new Map();          // key -> instance
const mapInfoCache = new Map();       // map id -> { bounds, obstacles, spawns, dungeon, avoid }
const PARTY_MAX = 4;                   // players per party
const parties = new Map();            // party id -> { id, leader, members: Set<lower name>, loot }
const PARTY_FILE = path.join(DATA, "parties.json");
for (const p of readJSON(PARTY_FILE, [])) parties.set(p.id, { id: p.id, leader: p.leader, members: new Set(p.members), loot: p.loot || "single", rr: 0 });
const saveParties = () => writeJSON(PARTY_FILE, [...parties.values()].map(p => ({ id: p.id, leader: p.leader, members: [...p.members], loot: p.loot })));
const newPartyId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const runs = new Map();               // run id -> { id, kind, floor, partyId, owner }
let nextId = 1;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function send(c, msg) { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(msg)); }
function toInst(inst, msg, except) { const s = JSON.stringify(msg); for (const c of inst.players) if (c !== except && c.ws.readyState === 1) c.ws.send(s); }

function blocked(inst, x, z, r) {
  const b = inst.info.bounds;
  if (Math.abs(x) > b.x || Math.abs(z) > b.z) return true;
  for (const o of inst.info.obstacles) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) return true;
  return false;
}
function moveToward(inst, m, tx, tz, speed, dt, r = 0.4) {
  const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const step = Math.min(d, speed * dt);
  const nx = m.x + (dx / d) * step, nz = m.z + (dz / d) * step;
  m.ry = Math.atan2(dx, dz);
  if (!blocked(inst, nx, nz, r)) { m.x = nx; m.z = nz; }
  else if (!blocked(inst, nx, m.z, r)) m.x = nx;
  else if (!blocked(inst, m.x, nz, r)) m.z = nz;
  else return true;
  return d - step < 0.05;
}

function getInstance(map, runId) {
  const k = runId ? `${map}#${runId}` : map;
  let inst = instances.get(k);
  if (!inst) {
    const info = mapInfoCache.get(map);
    if (!info) return null;
    inst = { key: k, map, runId, info, players: new Set(), monsters: new Map(), loot: new Map(), respawn: [], idleT: 0, cleared: false };
    instances.set(k, inst);
    for (const [kind, count, xr, zr] of info.spawns) for (let i = 0; i < count; i++) spawn(inst, kind, xr, zr, true);
  }
  return inst;
}
function spawn(inst, kind, xr, zr, quiet = false) {
  const def = MONSTERS[kind];
  if (!def) return;
  let x, z, tries = 0;
  const avoid = inst.info.dungeon ? inst.info.avoid : null;
  do { x = rand(xr[0], xr[1]); z = rand(zr[0], zr[1]); tries++; }
  while ((blocked(inst, x, z, 0.6) || (avoid && !def.boss && Math.hypot(x - avoid[0], z - avoid[1]) < 11)) && tries < 40);
  const m = { id: nextId++, kind, def, x, z, ry: rand(0, 6.28), hp: def.hp, maxHp: def.hp, home: { x, z }, range: [xr, zr],
              target: null, dest: null, wait: rand(1, 4), atkT: 0, mv: false, dmgBy: new Map(), hate: new Map(), tauntT: 0, cursed: 0, slamT: def.slam?.every, dirty: true };
  inst.monsters.set(m.id, m);
  if (!quiet) toInst(inst, { t: "mspawn", m: monsterView(m) });
  if (def.fieldBoss && !inst.runId) {
    fieldBoss.set(kind, { map: inst.map, at: 0 });
    if (!quiet) for (const c of clients.values()) send(c, { t: "sys", text: `⚠ ${def.name} muncul di peta ${inst.map}! (A field boss appeared!)` });
  }
  return m;
}
const fieldBoss = new Map();          // kind -> { map, at: time it comes back (0 = it is up) }
const monsterView = m => ({ id: m.id, kind: m.kind, x: +m.x.toFixed(2), z: +m.z.toFixed(2), ry: +m.ry.toFixed(2), hp: m.hp, maxHp: m.maxHp });

// ------------------------------------------------------------------ monster AI (10 ticks per second)
const TICK = 0.1;
setInterval(() => {
  for (const inst of instances.values()) {
    if (!inst.players.size) {
      inst.idleT += TICK;
      if (inst.runId && inst.idleT > 180) instances.delete(inst.key);       // empty dungeon floors are cleaned up
      continue;
    }
    inst.idleT = 0;
    const alive = [...inst.players].filter(c => !c.dead);
    for (const m of inst.monsters.values()) tickMonster(inst, m, alive);
    inst.respawn = inst.respawn.filter(r => { r.t -= TICK; if (r.t <= 0) { spawn(inst, r.kind, r.xr, r.zr); return false; } return true; });
    const list = [];
    for (const m of inst.monsters.values()) if (m.dirty) { m.dirty = false; list.push([m.id, +m.x.toFixed(2), +m.z.toFixed(2), +m.ry.toFixed(2), m.mv ? 1 : 0, m.target || 0]); }
    if (list.length) toInst(inst, { t: "ms", l: list });
    const pl = [...inst.players].filter(c => c.moved).map(c => { c.moved = false; return [c.id, c.x, c.z, c.ry, c.mv]; });
    if (pl.length) toInst(inst, { t: "ps", l: pl });
  }
}, TICK * 1000);

function addHate(m, cid, amt) { if (!m.def.dummy) m.hate.set(cid, (m.hate.get(cid) || 0) + amt); }
// a heal or buff on a player angers every monster fighting that player at the one who cast it
function supportHate(inst, from, to, amt) {
  for (const m of inst.monsters.values()) if (m.target === to.id && dist(m, from) < 15) addHate(m, from.id, amt);
}
function tickMonster(inst, m, alive) {
  const d = m.def;
  if (m.stun > 0) { m.stun -= TICK; if (m.mv) { m.mv = false; m.dirty = true; } return; }
  const speedK = m.cursed > 0 ? 0.45 : 1;
  if (m.cursed > 0) m.cursed -= TICK;
  m.atkT -= TICK * (m.cursed > 0 ? 0.6 : 1);
  // aggro: every player builds hate on this monster (damage, provoking, healing or buffing whoever it fights);
  // it goes after the one with the most hate, and only switches when someone passes its current target by 20%
  if (m.tauntT > 0) m.tauntT -= TICK;
  for (const [cid, h] of m.hate) {
    const c = clients.get(cid);
    if (!c || c.dead || c.inst !== inst || dist(m, c) > 22) { m.hate.delete(cid); continue; }
    m.hate.set(cid, h * (1 - 0.02 * TICK));                            // slowly forgets
  }
  let target = m.target && clients.get(m.target);
  if (target && !m.hate.has(target.id) && (target.dead || target.inst !== inst || dist(m, target) > 22)) target = null;
  if (!(m.tauntT > 0) || !target) {
    let best = null, bh = 0;
    for (const [cid, h] of m.hate) if (h > bh) { bh = h; best = clients.get(cid); }
    const cur = target ? m.hate.get(target.id) || 0 : 0;
    if (best && (!target || (best !== target && bh > cur * 1.2))) target = best;
  }
  if (!target && d.aggressive) {
    let best = null, bd = d.sight || 6;
    for (const c of alive) { const dd = dist(m, c); if (dd < bd) { bd = dd; best = c; } }
    if (best) { target = best; addHate(m, best.id, 1); }
  }
  if ((target?.id || null) !== m.target) { m.target = target?.id || null; m.dirty = true; }
  const wasMv = m.mv;
  m.mv = false;
  if (target && d.coward && m.hp < m.maxHp * 0.3) {
    // cowards run away when badly hurt
    const dx = m.x - target.x, dz = m.z - target.z, l = Math.hypot(dx, dz) || 1;
    m.mv = !moveToward(inst, m, m.x + dx / l * 4, m.z + dz / l * 4, d.speed * speedK * 0.5, TICK); m.dirty = true;   // fleeing: half speed
  } else if (target) {
    if (dist(m, target) > d.range) { m.mv = !moveToward(inst, m, target.x, target.z, d.speed * speedK, TICK); m.dirty = true; }
    else {
      const ry = Math.atan2(target.x - m.x, target.z - m.z);
      if (Math.abs(ry - m.ry) > 0.05) { m.ry = ry; m.dirty = true; }
      if (m.atkT <= 0) { m.atkT = d.delay; toInst(inst, { t: "matk", id: m.id, to: target.id }); }
    }
    if (d.slam) {
      m.slamT -= TICK;
      if (m.slamT <= 1.2 && !m.slamming) { m.slamming = true; toInst(inst, { t: "slam", id: m.id, x: m.x, z: m.z, delay: m.slamT }); }
      if (m.slamT <= 0) { m.slamT = d.slam.every; m.slamming = false; }
    }
  } else {
    if (m.dest) {
      m.mv = !moveToward(inst, m, m.dest.x, m.dest.z, d.speed * 0.45 * speedK, TICK);
      m.dirty = true;
      if (!m.mv) { m.dest = null; m.wait = rand(2, 6); }
    } else if ((m.wait -= TICK) <= 0) {
      const b = inst.info.bounds;
      m.dest = { x: clamp(m.home.x + rand(-6, 6), -b.x + 1, b.x - 1), z: clamp(m.home.z + rand(-6, 6), -b.z + 1, b.z - 1) };
    }
    if (d.slam) { m.slamT = d.slam.every; m.slamming = false; }
  }
  if (wasMv !== m.mv) m.dirty = true;
}

function killMonster(inst, m) {
  inst.monsters.delete(m.id);
  // credit: whoever did the most damage; their party members in this instance share the EXP
  let killer = null, top = -1;
  for (const [cid, dmg] of m.dmgBy) { const c = clients.get(cid); if (c && c.inst === inst && dmg > top) { top = dmg; killer = c; } }
  toInst(inst, { t: "mdie", id: m.id, by: killer?.name || null });
  if (killer) {
    const party = killer.partyId && parties.get(killer.partyId);
    const sharers = party ? [...inst.players].filter(c => c.partyId === killer.partyId && !c.dead) : [killer];
    const bonus = 1 + (sharers.length - 1) * 0.15;
    for (const c of sharers) {
      send(c, { t: "reward", kind: m.kind, exp: Math.ceil(m.def.exp * bonus / sharers.length), jexp: Math.ceil(m.def.jexp * bonus / sharers.length),
                zeny: c === killer ? randi(m.def.zeny[0], m.def.zeny[1]) : 0, share: sharers.length > 1, killer: c === killer });
    }
    const mode = party ? party.loot || "single" : "single";
    for (const [id, ch] of m.def.drops) if (Math.random() < ch) {
      if (mode !== "single") {             // party share: the item goes straight into someone's bag
        const here = [...inst.players].filter(c => c.partyId === killer.partyId && !c.dead);
        let to = killer;
        if (mode === "leader") { const L = byName.get(party.leader); if (L && L.inst === inst) to = L; }
        else if (here.length) { party.rr = ((party.rr || 0) + 1) % here.length; to = here[party.rr]; }
        send(to, { t: "got", item: id, share: true });
        for (const o of here) if (o !== to) send(o, { t: "lootnote", who: to.name, item: id });
        continue;
      }
      const l = { id: nextId++, item: id, x: m.x + rand(-0.7, 0.7), z: m.z + rand(-0.7, 0.7), owner: killer.id, party: null, t: Date.now(), life: 60 };
      inst.loot.set(l.id, l);
      toInst(inst, { t: "loot", l: { id: l.id, item: l.item, x: l.x, z: l.z } });
      setTimeout(() => { if (inst.loot.delete(l.id)) toInst(inst, { t: "unloot", id: l.id }); }, 60000);
    }
  }
  if (inst.runId) {
    if (!inst.monsters.size && !inst.cleared) {
      inst.cleared = true;
      const run = runs.get(inst.runId);
      const last = !!inst.info.last;
      toInst(inst, { t: "clear", floor: inst.info.floor, last });
      if (run && last) run.done = true;
    }
  } else {
    const t = rand(m.def.respawn?.[0] || 12, m.def.respawn?.[1] || 22);
    if (m.def.fieldBoss) {
      fieldBoss.set(m.kind, { map: inst.map, at: Date.now() + t * 1000 });
      for (const c of clients.values()) send(c, { t: "sys", text: `${m.def.name} dikalahkan${killer ? " oleh " + killer.name : ""}! Muncul lagi dalam ${Math.round(t / 60)} menit. (Field boss down.)` });
    }
    inst.respawn.push({ kind: m.kind, xr: m.range[0], zr: m.range[1], t });
  }
}

// ------------------------------------------------------------------ players
function playerView(c) { return { id: c.id, name: c.name, app: c.app, x: c.x, z: c.z, ry: c.ry, party: c.partyId || null, dead: !!c.dead, sit: !!c.sit }; }
function leaveInstance(c) {
  if (c.trade) cancelTrade(c, "Tukar batal: pindah peta. (Trade cancelled: changed map.)");
  const inst = c.inst;
  if (!inst) return;
  inst.players.delete(c);
  toInst(inst, { t: "pl", id: c.id });
  for (const m of inst.monsters.values()) if (m.target === c.id) m.target = null;
  c.inst = null;
}
function enter(c, msg) {
  leaveInstance(c);
  // keep the newest map info from the game (what blocks walking can change with an update), also for maps already running
  if (msg.info) {
    const i = msg.info;
    if (Array.isArray(i.obstacles) && i.bounds && Array.isArray(i.spawns)) {
      const old = mapInfoCache.get(msg.map);
      const fresh = { bounds: i.bounds, obstacles: i.obstacles.slice(0, 20000), spawns: i.spawns, dungeon: i.dungeon || null, floor: i.floor || 0, last: !!i.last, avoid: i.avoid || null };
      if (old) { Object.assign(old, { bounds: fresh.bounds, obstacles: fresh.obstacles, avoid: fresh.avoid }); }   // running maps share this object: they pick it up at once
      else mapInfoCache.set(msg.map, fresh);
    }
  }
  let runId = null;
  if (mapInfoCache.get(msg.map)?.dungeon) {
    const run = runs.get(msg.run);
    if (!run || !canUseRun(c, run)) return send(c, { t: "sys", text: "Run tidak ditemukan. (That dungeon run no longer exists.)", kick: true });
    runId = run.id;
  }
  const inst = getInstance(msg.map, runId);
  if (!inst) return send(c, { t: "needinfo", map: msg.map });
  c.inst = inst; c.map = msg.map; c.x = +msg.x || 0; c.z = +msg.z || 0; c.ry = 0; c.mv = 0; c.dead = false; c.sit = false;
  if (msg.app) c.app = msg.app;
  inst.players.add(c);
  send(c, { t: "map", map: msg.map, players: [...inst.players].filter(o => o !== c).map(playerView),
            monsters: [...inst.monsters.values()].map(monsterView), loot: [...inst.loot.values()].map(l => ({ id: l.id, item: l.item, x: l.x, z: l.z })),
            cleared: inst.cleared, last: !!inst.info.last });
  toInst(inst, { t: "pj", p: playerView(c) }, c);
  partyUpdate(c.partyId);
}
const canUseRun = (c, run) => run.owner === c.key || (run.partyId && run.partyId === c.partyId) || run.members.has(c.key);

// ------------------------------------------------------------------ parties
function partyUpdate(pid) {
  const p = pid && parties.get(pid);
  if (!p) return;
  const members = [...p.members].map(k => { const c = byName.get(k); return { name: c?.name || k, id: c?.id || null, online: !!c, map: c?.map || "", hp: c?.hp || 0, max: c?.maxHp || 1, sp: c?.sp || 0, maxSp: c?.maxSp || 1, lv: c?.lv || 1, exp: c?.exp || 0, job: c?.job || "novice", dead: !!c?.dead }; });
  const leaderName = byName.get(p.leader)?.name || accounts[p.leader]?.name || p.leader;
  for (const k of p.members) { const c = byName.get(k); if (c) send(c, { t: "party", leader: p.leader, leaderName, loot: p.loot || "single", members }); }
}
function pptyNotify(c) { if (c?.inst) toInst(c.inst, { t: "ppty", id: c.id, party: c.partyId || null }, c); }
function leaveParty(c, quiet) {
  const p = c.partyId && parties.get(c.partyId);
  if (!p) return;
  p.members.delete(c.key);
  c.partyId = null; pptyNotify(c);
  if (!quiet) send(c, { t: "party", members: [] });
  for (const k of p.members) { const o = byName.get(k); if (o) send(o, { t: "sys", text: `${c.name} keluar dari party. (left the party)` }); }
  if (p.members.size <= 1) {
    for (const k of p.members) { const o = byName.get(k); if (o) { o.partyId = null; pptyNotify(o); send(o, { t: "party", members: [] }); } }
    parties.delete(p.id);
  } else {
    if (p.leader === c.key) p.leader = [...p.members][0];
    partyUpdate(p.id);
  }
  saveParties();
}
setInterval(() => { for (const id of parties.keys()) partyUpdate(id); }, 2000);

// ------------------------------------------------------------------ trades
function tradeState(tr) {
  for (const [me, other] of [[tr.a, tr.b], [tr.b, tr.a]])
    send(me, { t: "tstate", mine: tr.offer.get(me.id), theirs: tr.offer.get(other.id), lockMine: tr.lock.has(me.id), lockTheirs: tr.lock.has(other.id),
               okMine: tr.ok.has(me.id), okTheirs: tr.ok.has(other.id) });
}
function cancelTrade(c, text) {
  const tr = c.trade; if (!tr) return;
  tr.a.trade = tr.b.trade = null;
  for (const o of [tr.a, tr.b]) send(o, { t: "tclose", text });
}

// ------------------------------------------------------------------ messages
const CLOSE_WHY = { 1000: "normal", 1001: "page closed or reloaded", 1005: "no reason", 1006: "connection dropped (network, or the browser tab crashed)", 1009: "message too big", 1011: "server error" };
// keep connections warm through home routers, and drop ones that stopped answering
setInterval(() => { for (const c of clients.values()) { if (!c.alive) { log(`${c.name || "?"} stopped answering, closing`); try { c.ws.terminate(); } catch {} continue; } c.alive = false; try { c.ws.ping(); } catch {} } }, 25000);
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 2 * 1024 * 1024 });
wss.on("connection", (ws, req) => {
  const c = { id: nextId++, ws, name: null, key: null, inst: null, x: 0, z: 0, ry: 0, mv: 0, app: null, dead: false, hp: 1, maxHp: 1, ip: req.socket.remoteAddress, tries: 0 };
  clients.set(c.id, c);
  ws.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    try { handle(c, msg); } catch (e) { log("error handling", msg?.t, e.message); }
  });
  c.born = Date.now(); c.alive = true;
  ws.on("pong", () => { c.alive = true; });
  ws.on("error", e => log(`connection error (${c.name || "?"}): ${e.message}`));
  ws.on("close", (code, why) => {
    if (c.name) log(`${c.name} connection closed: code ${code}${why?.length ? " " + why : ""} after ${Math.round((Date.now() - c.born) / 1000)}s (${CLOSE_WHY[code] || "?"})`);
    cancelTrade(c, `${c.name || "?"} keluar. (left)`);
    clients.delete(c.id);
    if (c.key && byName.get(c.key) === c) {
      byName.delete(c.key);
      log(`${c.name} logged out (${byName.size} online)`);
      if (c.partyId) { const pid = c.partyId; partyUpdate(pid); }
    }
    leaveInstance(c);
  });
});

function handle(c, msg) {
  if (msg.t === "register" || msg.t === "login" || msg.t === "resume") return auth(c, msg);
  if (msg.t === "logout") { const a = c.key && accounts[c.key]; if (a?.tokens) { a.tokens = a.tokens.filter(t => t !== msg.token); saveAccounts(); } return; }
  if (!c.key) return;                                         // everything below needs a login
  switch (msg.t) {
    case "save":
      if (c.dupeKicked || byName.get(c.key) !== c) return;         // an older session of this account: never overwrite the new one
      if (msg.data && typeof msg.data === "object") writeJSON(saveFile(c.name), msg.data);
      return;
    case "enter": return enter(c, msg);
    case "pos":
      if (!c.inst) return;
      c.x = +msg.x || 0; c.z = +msg.z || 0; c.ry = +(+msg.ry || 0).toFixed(2); c.mv = msg.mv ? 1 : 0; c.moved = true;
      return;
    case "app": c.app = msg.app; if (c.inst) toInst(c.inst, { t: "papp", id: c.id, app: c.app }, c); return;
    case "sit": c.sit = !!msg.on; if (c.inst) toInst(c.inst, { t: "psit", id: c.id, on: c.sit }, c); return;
    case "act": if (c.inst) toInst(c.inst, { t: "pa", id: c.id, name: String(msg.name).slice(0, 20), to: msg.to || null }, c); return;
    case "hp": {
      c.hp = +msg.hp || 0; c.maxHp = +msg.max || 1;
      if (msg.lv) { c.lv = clamp(+msg.lv || 1, 1, 999); c.exp = clamp(+msg.exp || 0, 0, 100); c.job = String(msg.job || "").slice(0, 20); c.sp = +msg.sp || 0; c.maxSp = +msg.maxSp || 1; }
      const was = c.dead;
      if (c.hp <= 0 && !c.dead) { c.dead = true; if (c.inst) for (const m of c.inst.monsters.values()) if (m.target === c.id) { m.target = null; m.dirty = true; } }
      if (c.hp > 0) c.dead = false;
      if (was !== c.dead && c.inst) toInst(c.inst, { t: "pdead", id: c.id, dead: c.dead }, c);
      return;
    }
    case "hit": {
      const inst = c.inst, m = inst?.monsters.get(msg.id);
      if (!m) return;
      const dmg = clamp(Math.round(+msg.dmg || 0), 0, 999999);
      m.hp -= dmg;
      m.dmgBy.set(c.id, (m.dmgBy.get(c.id) || 0) + dmg);
      addHate(m, c.id, dmg + 5);
      m.dirty = true;
      // assist monsters of the same kind nearby join in
      for (const o of inst.monsters.values()) if (o !== m && o.kind === m.kind && o.def.assist && dist(o, m) < 10) addHate(o, c.id, o.target ? 2 : dmg + 5);
      toInst(inst, { t: "mhit", id: m.id, hp: Math.max(0, m.hp), dmg, by: c.id, crit: !!msg.crit });
      if (m.hp <= 0) killMonster(inst, m);
      return;
    }
    case "mheal": { const m = c.inst?.monsters.get(msg.id); if (m) { m.hp = Math.min(m.maxHp, m.hp + clamp(+msg.amt || 0, 0, 99999)); toInst(c.inst, { t: "mhit", id: m.id, hp: m.hp, dmg: 0, by: c.id }); } return; }
    case "stun": { const m = c.inst?.monsters.get(msg.id); if (m && !m.def.dummy) { m.stun = clamp(+msg.sec || 0, 0, 8); addHate(m, c.id, 20); } return; }
    case "tame": {
      const inst = c.inst, m = inst?.monsters.get(msg.id);
      if (!m || m.def.boss || m.def.mini) return;
      inst.monsters.delete(m.id);
      toInst(inst, { t: "mdie", id: m.id, by: null });
      inst.respawn.push({ kind: m.kind, xr: m.range[0], zr: m.range[1], t: rand(m.def.respawn?.[0] || 12, m.def.respawn?.[1] || 22) });
      return;
    }
    case "bossinfo": {
      const list = [];
      for (const [kind, def] of Object.entries(MONSTERS)) if (def.fieldBoss) {
        const f = fieldBoss.get(kind);
        list.push({ kind, map: f?.map || null, mins: f && f.at > Date.now() ? Math.ceil((f.at - Date.now()) / 60000) : 0, seen: !!f });
      }
      return send(c, { t: "bossinfo", list });
    }
    case "provoke": { const m = c.inst?.monsters.get(msg.id); if (m && !m.def.dummy) { const top = Math.max(0, ...m.hate.values()); m.hate.set(c.id, top * 1.5 + 50); m.target = c.id; m.tauntT = 6; m.dirty = true; } return; }
    case "curse": { const m = c.inst?.monsters.get(msg.id); if (m) { m.cursed = clamp(+msg.sec || 0, 0, 30); addHate(m, c.id, 30); } return; }
    case "pick": {
      const inst = c.inst, l = inst?.loot.get(msg.id);
      if (!l) return send(c, { t: "unloot", id: msg.id });
      const prio = Date.now() - l.t < 5000 && l.owner !== c.id && !(l.party && l.party === c.partyId);
      if (prio) return send(c, { t: "sys", text: "Barang ini milik pemain lain untuk sementara. (This loot belongs to someone else for a few seconds.)" });
      inst.loot.delete(l.id);
      send(c, { t: "got", item: l.item });
      toInst(inst, { t: "unloot", id: l.id });
      return;
    }
    case "chat": {
      const text = String(msg.text || "").slice(0, 200).trim();
      if (!text) return;
      if (msg.ch === "party") {
        const p = c.partyId && parties.get(c.partyId);
        if (!p) return send(c, { t: "sys", text: "Kamu tidak punya party. (You're not in a party.)" });
        for (const k of p.members) { const o = byName.get(k); if (o) send(o, { t: "chat", from: c.name, text, ch: "party" }); }
      } else if (msg.ch === "whisper") {
        const o = byName.get(key(String(msg.to || "")));
        if (!o) return send(c, { t: "sys", text: `${msg.to} tidak online. (not online)` });
        send(o, { t: "chat", from: c.name, text, ch: "whisper" });
        send(c, { t: "chat", from: `→ ${o.name}`, text, ch: "whisper" });
      } else if (msg.ch === "all") {
        for (const o of byName.values()) send(o, { t: "chat", from: c.name, text, ch: "all" });
      } else if (c.inst) toInst(c.inst, { t: "chat", from: c.name, id: c.id, text, ch: "map" });
      return;
    }
    case "who":
      return send(c, { t: "sys", text: `Online (${byName.size}): ` + [...byName.values()].map(o => o.name).join(", ") });
    case "pinvite": {
      const o = byName.get(key(String(msg.name || "")));
      if (!o || o === c) return send(c, { t: "sys", text: `${msg.name} tidak online. (not online)` });
      if (o.partyId) return send(c, { t: "sys", text: `${o.name} sudah punya party. (already in a party)` });
      const p = c.partyId && parties.get(c.partyId);
      if (p && p.members.size >= PARTY_MAX) return send(c, { t: "sys", text: `Party penuh (maks ${PARTY_MAX}). (Party is full, max ${PARTY_MAX}.)` });
      o.invite = c.key;
      send(o, { t: "pinv", from: c.name });
      return send(c, { t: "sys", text: `Undangan party dikirim ke ${o.name}. (Invite sent.)` });
    }
    case "paccept": {
      const from = c.invite && byName.get(c.invite);
      c.invite = null;
      if (!from) return send(c, { t: "sys", text: "Undangan sudah tidak berlaku. (Invite expired.)" });
      if (c.partyId) leaveParty(c, true);
      let p = from.partyId && parties.get(from.partyId);
      if (!p) { p = { id: newPartyId(), leader: from.key, members: new Set([from.key]), loot: "single", rr: 0 }; parties.set(p.id, p); from.partyId = p.id; }
      if (p.members.size >= PARTY_MAX) return send(c, { t: "sys", text: `Party penuh (maks ${PARTY_MAX}). (Party is full, max ${PARTY_MAX}.)` });
      p.members.add(c.key); c.partyId = p.id; pptyNotify(c); pptyNotify(from); saveParties();
      for (const k of p.members) { const o = byName.get(k); if (o) send(o, { t: "sys", text: `${c.name} bergabung ke party! (joined the party)` }); }
      return partyUpdate(p.id);
    }
    case "pleave": return leaveParty(c);
    case "pkick": {                       // the leader removes a member (online or not)
      const p = c.partyId && parties.get(c.partyId);
      if (!p) return;
      if (p.leader !== c.key) return send(c, { t: "sys", text: "Hanya ketua party yang bisa mengeluarkan anggota. (Only the party leader can remove members.)" });
      const k = key(String(msg.name || ""));
      if (k === c.key || !p.members.has(k)) return;
      const o = byName.get(k);
      if (o) { send(o, { t: "sys", text: "Kamu dikeluarkan dari party. (You were removed from the party.)" }); return leaveParty(o); }
      p.members.delete(k);
      for (const m of p.members) { const x = byName.get(m); if (x) send(x, { t: "sys", text: `${msg.name} dikeluarkan dari party. (was removed from the party)` }); }
      if (p.members.size <= 1) {
        for (const m of p.members) { const x = byName.get(m); if (x) { x.partyId = null; pptyNotify(x); send(x, { t: "party", members: [] }); } }
        parties.delete(p.id);
      } else partyUpdate(p.id);
      return saveParties();
    }
    case "ploot": {
      const p = c.partyId && parties.get(c.partyId);
      if (!p) return;
      if (p.leader !== c.key) return send(c, { t: "sys", text: "Hanya ketua party yang bisa mengubah. (Only the party leader can change this.)" });
      p.loot = ["single", "leader", "even"].includes(msg.mode) ? msg.mode : "single";
      saveParties(); partyUpdate(p.id);
      const label = { single: "Sendiri-sendiri (Each takes their own)", leader: "Semua ke ketua (All to the leader)", even: "Dibagi rata (Shared evenly)" }[p.loot];
      for (const k of p.members) { const o = byName.get(k); if (o) send(o, { t: "sys", text: `Pembagian barang: ${label}` }); }
      return;
    }
    // ---------------------------------------------------------------- trading between two players
    case "treq": {
      const o = byName.get(key(String(msg.name || "")));
      if (!o || o === c) return send(c, { t: "sys", text: `${msg.name} tidak online. (not online)` });
      if (o.inst !== c.inst) return send(c, { t: "sys", text: `${o.name} tidak di peta ini. (not on this map)` });
      if (o.trade || c.trade) return send(c, { t: "sys", text: "Sedang berdagang. (Already trading.)" });
      o.tradeInvite = c.key;
      send(o, { t: "treq", from: c.name });
      return send(c, { t: "sys", text: `Permintaan tukar dikirim ke ${o.name}. (Trade request sent.)` });
    }
    case "tacc": {
      const o = c.tradeInvite && byName.get(c.tradeInvite);
      c.tradeInvite = null;
      if (!o || o.trade || c.trade || o.inst !== c.inst) return send(c, { t: "sys", text: "Permintaan tukar tidak berlaku. (Trade request expired.)" });
      const tr = { a: o, b: c, offer: new Map([[o.id, { items: [], zeny: 0 }], [c.id, { items: [], zeny: 0 }]]), lock: new Set(), ok: new Set() };
      o.trade = c.trade = tr;
      send(o, { t: "topen", with: c.name }); send(c, { t: "topen", with: o.name });
      return;
    }
    case "tdecline": { const o = c.tradeInvite && byName.get(c.tradeInvite); c.tradeInvite = null; if (o) send(o, { t: "sys", text: `${c.name} menolak tukar. (declined the trade)` }); return; }
    case "toffer": {
      const tr = c.trade; if (!tr || tr.lock.has(c.id)) return;
      const items = (Array.isArray(msg.items) ? msg.items : []).slice(0, 10)
        .map(([k, n]) => [String(k).slice(0, 80), clamp(Math.floor(+n || 0), 1, 30000)]).filter(([k]) => k);
      tr.offer.set(c.id, { items, zeny: clamp(Math.floor(+msg.zeny || 0), 0, 999999999) });
      tr.ok.clear();
      return tradeState(tr);
    }
    case "tlock": { const tr = c.trade; if (!tr) return; tr.lock.add(c.id); return tradeState(tr); }
    case "tok": {
      const tr = c.trade; if (!tr || tr.lock.size < 2) return;
      tr.ok.add(c.id); tradeState(tr);
      if (tr.ok.size === 2) {
        const A = tr.offer.get(tr.a.id), B = tr.offer.get(tr.b.id);
        send(tr.a, { t: "tdone", give: A, get: B, with: tr.b.name }); send(tr.b, { t: "tdone", give: B, get: A, with: tr.a.name });
        log(`trade ${tr.a.name} <-> ${tr.b.name}: ${JSON.stringify(A)} / ${JSON.stringify(B)}`);
        tr.a.trade = tr.b.trade = null;
      }
      return;
    }
    case "tcancel": return cancelTrade(c, `${c.name} membatalkan tukar. (cancelled the trade)`);

    case "aid": {
      const o = clients.get(msg.to);
      if (o && o.inst === c.inst && msg.kind === "warp") {      // Pintu Gaib: tell a party member where the portal stands and where it leads
        const id = v => (/^[a-z_0-9]{1,40}$/.test(v || "") ? v : null);
        if (id(msg.map) && id(msg.to) && Array.isArray(msg.pos)) send(o, { t: "aid", from: c.name, kind: "warp", map: msg.map, to: msg.to, x: clamp(+msg.x || 0, -200, 200), z: clamp(+msg.z || 0, -200, 200), pos: [clamp(+msg.pos[0] || 0, -200, 200), clamp(+msg.pos[1] || 0, -200, 200)] });
        return;
      }
      if (o && o.inst === c.inst && o !== c && ["heal", "bless", "buff", "revive"].includes(msg.kind || "heal")) supportHate(c.inst, c, o, msg.kind === "heal" || !msg.kind ? clamp(+msg.amt || 0, 0, 99999) * 0.35 : msg.kind === "revive" ? 60 : 15);
      if (o && o.inst === c.inst) send(o, { t: "aid", from: c.name, kind: ["bless", "buff", "revive"].includes(msg.kind) ? msg.kind : "heal", skill: /^[a-z_0-9]{1,40}$/.test(msg.skill || "") ? msg.skill : null, amt: clamp(+msg.amt || 0, 0, 99999), lv: clamp(+msg.lv || 1, 1, 10), dur: clamp(+msg.dur || 60, 1, 300) });
      return;
    }
    case "run": {
      // start a dungeon run, or join the one your party is already in
      let run = [...runs.values()].find(r => !r.done && r.kind === msg.kind && ((c.partyId && r.partyId === c.partyId) || r.owner === c.key));
      if (!run) {
        run = { id: "r" + nextId++, kind: msg.kind, floor: 0, partyId: c.partyId || null, owner: c.key, members: new Set([c.key]), t: Date.now() };
        runs.set(run.id, run);
        log(`${c.name} started a ${msg.kind} run`);
      }
      run.members.add(c.key);
      return send(c, { t: "runGo", run: run.id, kind: run.kind, floor: run.floor, elapsed: (Date.now() - run.t) / 1000 });
    }
    case "floor": {
      const run = runs.get(msg.run);
      if (!run || !canUseRun(c, run)) return;
      const inst = c.inst;
      if (!inst?.cleared) return;
      const next = (inst.info.floor || 1);                     // floors are 1-based in map info, 0-based in runs
      if (run.floor < next) run.floor = next;
      return send(c, { t: "runGo", run: run.id, kind: run.kind, floor: next, elapsed: (Date.now() - run.t) / 1000 });
    }
    case "leaveRun": return;
  }
}

function auth(c, msg) {
  const user = String(msg.user || "").trim(), pass = String(msg.pass || "");
  if (c.tries++ > 20) return send(c, { t: "auth", ok: false, msg: "Terlalu banyak percobaan. (Too many tries, reload the page.)" });
  if (!validName(user)) return send(c, { t: "auth", ok: false, msg: "Username 3-16 huruf/angka/_ (letters, numbers or _)." });
  if (msg.t !== "resume" && (pass.length < 4 || pass.length > 64)) return send(c, { t: "auth", ok: false, msg: "Password minimal 4 karakter. (At least 4 characters.)" });
  const k = key(user);
  if (msg.t === "resume") {                     // same device coming back: a saved token instead of the password
    const a = accounts[k];
    if (!a || !a.tokens?.includes(String(msg.token || ""))) return send(c, { t: "auth", ok: false, resume: true, msg: "Sesi berakhir, silakan login. (Session expired, please log in.)" });
  } else if (msg.t === "register") {
    if (accounts[k]) return send(c, { t: "auth", ok: false, msg: "Username sudah dipakai. (Username taken.)" });
    const salt = crypto.randomBytes(16).toString("hex");
    accounts[k] = { name: user, salt, hash: hashPass(pass, salt), created: new Date().toISOString() };
    saveAccounts();
    log(`new account: ${user}`);
  } else {
    const a = accounts[k];
    if (!a || !crypto.timingSafeEqual(Buffer.from(a.hash, "hex"), Buffer.from(hashPass(pass, a.salt), "hex")))
      return send(c, { t: "auth", ok: false, msg: "Username atau password salah. (Wrong username or password.)" });
  }
  // one character per account: a new login disconnects the older one, and that device must enter the password again
  const old = byName.get(k);
  if (old && old !== c) {
    if (old.token && msg.token !== old.token) accounts[k].tokens = (accounts[k].tokens || []).filter(t => t !== old.token);
    old.dupeKicked = true;
    send(old, { t: "sys", text: "Akun ini baru saja login di perangkat lain, jadi kamu diputus.\n(This account just logged in on another device, so you were disconnected.)", kick: true, reason: "dupe" });
    setTimeout(() => { try { old.ws.close(); } catch {} }, 150);
    log(`${accounts[k].name}: logged in on another device, older session disconnected`);
  }
  c.key = k; c.name = accounts[k].name;
  byName.set(k, c);
  for (const p of parties.values()) if (p.members.has(k)) c.partyId = p.id;
  log(`${c.name} logged in (${byName.size} online)`);
  let token = msg.t === "resume" ? String(msg.token) : crypto.randomBytes(24).toString("hex");
  if (msg.t !== "resume") { accounts[k].tokens = [...(accounts[k].tokens || []), token].slice(-5); saveAccounts(); }
  c.token = token;
  send(c, { t: "auth", ok: true, name: c.name, id: c.id, token, vrm: vrmAllowed(c.name), save: readJSON(saveFile(c.name), null) });
  if (c.partyId) partyUpdate(c.partyId);
}

server.listen(CONFIG.port, CONFIG.host, () => {
  log(`Legenda Nusa server running on port ${CONFIG.port}`);
  log(`Play on this laptop: http://localhost:${CONFIG.port}`);
  log(`For players on the internet, run start-ngrok.bat and share your ngrok address.`);
  if (!GAME_PAGE) log("WARNING: index.html (the game) was not found next to the server folder.");
});
