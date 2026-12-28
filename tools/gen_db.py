# Builds game/db.js from the Legenda Nusa Monster Database sheet (exported as db.json).
import json, re

d = json.load(open('/home/claude/ln/tools/db.json'))

def slug(name):
    s = name.lower().replace("&", "dan")
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return s

# names whose item ids already exist in the web game: keep those ids
SAME_ID = {"Bulu Ayam": "bulu_ayam", "Kaos Oblong": "kaos_oblong", "Rompi Kulit": "rompi_kulit", "Baju Lurik": "baju_lurik",
           "Pisau Dapur": "pisau_dapur", "Blangkon": "blangkon", "Ikat Kepala": "ikat_kepala"}
def item_id(name): return SAME_ID.get(name, slug(name))

JOBMAP = {"Pengangguran": "novice", "Maling": "maling", "Pendekar": "pendekar", "Pemanah": "pemburu", "Makelar": "saudagar",
          "Pawang": "dukun", "Pertapa": "tabib"}
def jobs_of(text):
    if not text or text.startswith("All"): return None
    js = []
    for part in text.split(","):
        j = JOBMAP.get(part.strip().split(" (")[0])
        if j and j not in js: js.append(j)
    return js

items = {}
# ---------- consumables ----------
for r in d["Consumables"][1:]:
    name, typ, eff, price, weight, source = r[:6]
    iid = item_id(name)
    it = {"name": name, "en": eff, "price": int(price or 0), "sell": max(1, int((price or 0) / 2)), "w": weight}
    m = re.search(r"Restore (\d+) HP", eff or ""); m2 = re.search(r"Restore (\d+) SP", eff or ""); m3 = re.search(r"(\d+) SP and (\d+) HP", eff or "")
    if typ == "Healing":
        it["type"] = "heal"
        if m: it["hp"] = int(m.group(1))
        if "20% HP" in eff: it["hpPct"] = 0.2
    elif typ == "SP":
        it["type"] = "heal"
        if m3: it["sp"] = int(m3.group(1)); it["hp"] = int(m3.group(2))
        elif m2: it["sp"] = int(m2.group(1))
    elif name in ("Kertas Pindah", "Tiket Pulang", "Tali Rafia"):
        it["type"] = "use"; it["use"] = {"Kertas Pindah": "teleport", "Tiket Pulang": "home", "Tali Rafia": "escape"}[name]
    elif typ == "Junk / material":
        it["type"] = "etc"; it["price"] = 0; it["sell"] = int(price or 1)
    else:
        continue                                   # cures and buffs need status effects the web game doesn't have yet
    it["desc"] = eff
    it["shop"] = "Shop" in (source or "") and it["type"] != "etc"
    items[iid] = it

# ---------- weapons (first jobs only) ----------
MESH = {"Belati": "pisau_dapur", "Pedang": "pedang", "Golok Besar": "golok", "Tombak": "tombak", "Busur": "busur", "Kapak": "kapak",
        "Gada": "gada", "Tongkat": "tongkat_kayu"}
for r in d["Weapons"][1:]:
    name, typ, req, atk, wlv, slots, matk, special, price, weight, jobs, tier = r[:12]
    if typ not in MESH: continue
    js = jobs_of(jobs)
    if not js: continue
    iid = item_id(name)
    mesh = MESH[typ]
    if typ == "Belati" and req >= 55: mesh = "keris"
    if typ == "Tongkat" and req >= 40: mesh = "tongkat_sihir"
    it = {"name": name, "en": typ, "type": "weapon", "atk": int(atk), "reqLv": int(req), "price": int(price or 0),
          "sell": max(1, int((price or (atk * 400)) / 2)), "jobs": js, "mesh": mesh, "wtype": typ,
          "desc": f"{typ} · ATK {int(atk)}" + (f", MATK {int(matk)}" if matk else "") + f" · Lv {int(req)}+" + (f" · {special}" if special else "")}
    if matk: it["matk"] = int(matk)
    if typ == "Busur": it["hand"] = "left"
    if special and "crit" in special:
        mm = re.search(r"\+(\d+)% crit", special)
        if mm: it["crit"] = int(mm.group(1))
    it["shop"] = (tier or "").startswith("Shop")
    items[iid] = it

# ---------- armor ----------
SLOT = {"Baju": "armor", "Jubah": "armor", "Tameng": "shield", "Selendang": "garment", "Alas Kaki": "shoes",
        "Kepala Atas": "head", "Kepala Tengah": "mid", "Kepala Bawah": "low", "Aksesoris": "acc"}
STATS = ["STR", "AGI", "VIT", "INT", "DEX", "LUK"]
for r in d["Armor"][1:]:
    name, slot, req, de, mdef, slots, special, price, weight, jobs, source = r[:11]
    key = next(k for k in SLOT if slot.startswith(k))
    iid = item_id(name)
    js = jobs_of(jobs) if jobs and not jobs.startswith("All") else None
    it = {"name": name, "en": slot.split(" (")[-1].rstrip(")") if "(" in slot else slot, "type": SLOT[key], "def": int(de or 0),
          "reqLv": int(req), "price": int(price or 0), "sell": max(1, int((price or 2000) / 2)), "shop": "Shop" in (source or ""),
          "desc": f"{slot} · DEF {int(de or 0)}" + (f" · Lv {int(req)}+" if req and req > 1 else "") + (f" · {special}" if special else "")}
    if js: it["jobs"] = js
    bonus = {}
    for mm in re.finditer(r"\+(\d+) (STR|AGI|VIT|INT|DEX|LUK|FLEE|SP)\b", special or ""):
        bonus[mm.group(2).lower()] = bonus.get(mm.group(2).lower(), 0) + int(mm.group(1))
    mm = re.search(r"\+(\d+) all stats", special or "")
    if mm:
        for s in STATS: bonus[s.lower()] = bonus.get(s.lower(), 0) + int(mm.group(1))
    mm = re.search(r"\+(\d+)% max HP", special or "")
    if mm: bonus["hpPct"] = int(mm.group(1))
    mm = re.search(r"\+(\d+)% crit", special or "")
    if mm: bonus["crit"] = int(mm.group(1))
    mm = re.search(r"\+(\d+)% SP", special or "")
    if mm: bonus["spPct"] = int(mm.group(1))
    if bonus: it["bonus"] = bonus
    items[iid] = it

# ---------- monsters ----------
RANGED = re.compile(r"spit|fireball|dart|beam|throw|breath|zap|glare|gust|blast|wave", re.I)
monsters = {}
for r in d["Monsters"][1:]:
    (num, name, area, tier, beh, lv, hp, amin, amax, de, mdef, st, ag, vi, in_, dx, lk, hit, flee, crit, race, elem, size, move, delay,
     bexp, jexp, motion, resp) = r[:29]
    mid = slug(name)
    if isinstance(resp, str):
        a, b = re.findall(r"\d+", resp)[:2]
        resp = [int(a) * 60, int(b) * 60]
    else:
        resp = [int(resp), int(resp)]
    atk_style = (motion or "").split("·")[-1].strip()
    ranged = bool(RANGED.search(atk_style))
    big = 1.0 + (0.35 if size == "Large" else 0) - (0.2 if size == "Small" else 0)
    m = {"name": name, "en": name, "area": area, "lv": int(lv), "hp": int(hp), "atk": [int(amin), int(amax)], "def": int(de), "mdef": int(mdef),
         "str": int(st), "agi": int(ag), "vit": int(vi), "int": int(in_), "dex": int(dx), "luk": int(lk),
         "hit": int(lv + dx + 25), "flee": int(lv + ag + 25), "race": race, "element": elem, "size": size,
         "speed": round(600 / move, 2), "delay": round(delay / 1000, 2), "exp": int(bexp), "jexp": int(jexp),
         "zeny": [int(lv * 2), int(lv * 5)], "range": 5.5 if ranged else (2.2 if size == "Large" else 1.5), "ranged": ranged,
         "aggressive": beh == "Aggressive", "behaviour": beh, "sight": 9, "motion": motion, "respawn": resp, "drops": [], "model": mid}
    if beh == "Assist": m["assist"] = True
    if beh == "Looter": m["looter"] = True
    if beh == "Coward": m["coward"] = True
    if tier == "Mini-boss": m["mini"] = True; m["slam"] = {"every": 9, "radius": 3.5, "mult": 1.4, "name": atk_style.capitalize()}
    if tier == "Boss": m["boss"] = True; m["slam"] = {"every": 7, "radius": 5.0, "mult": 1.7, "name": atk_style.capitalize()}
    if race == "Undead" or elem in ("Undead", "Ghost"): m["spirit"] = True
    monsters[mid] = m

for r in d["Drops"][1:]:
    mname, iname, itype, rate = r[:4]
    mid = slug(mname); iid = item_id(iname)
    if mid in monsters and iid in items:
        monsters[mid]["drops"].append([iid, float(rate)])

# elements table
el = d["Elements"]
heads = el[0][1:11]
ELEMENTS = {row[0]: dict(zip(heads, row[1:11])) for row in el[1:11]}

with open('/home/claude/ln/game/db.js', 'w') as f:
    f.write("// Generated from the Legenda Nusa Monster Database sheet by tools/gen_db.py. Do not edit by hand.\n")
    f.write("export const MONSTER_DB = " + json.dumps(monsters, ensure_ascii=False) + ";\n")
    f.write("export const ITEM_DB = " + json.dumps(items, ensure_ascii=False) + ";\n")
    f.write("export const ELEMENTS = " + json.dumps(ELEMENTS) + ";\n")
print(len(monsters), "monsters,", len(items), "items")
from collections import Counter
print(Counter(i["type"] for i in items.values()))
print("monsters with no drops:", [k for k, v in monsters.items() if not v["drops"]])
print(monsters["anak_ayam"])
