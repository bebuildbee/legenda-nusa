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

JOBMAP = {"Pengangguran": "novice", "Maling": "thief", "Pendekar": "swordsman", "Pemanah": "archer", "Makelar": "merchant",
          "Pawang": "mage", "Pertapa": "acolyte",
          "Jagal": "assassin", "Penyamun": "rogue", "Jawara": "hero", "Ksatria": "knight", "Pemburu": "hunter", "Pengelana": "bard",
          "Juragan": "blacksmith", "Apoteker": "alchemist", "Penyihir": "wizard", "Peramal": "seer", "Tabib": "priest", "Pesilat": "monk"}
def jobs_of(text):
    if not text or text.startswith("All"): return None
    js = []
    for part in text.split(","):
        j = JOBMAP.get(part.strip().split(" (")[0])
        if j and j not in js: js.append(j)
    return js

BUFFS = {"Kerupuk": {"bonus": {"str": 1}, "t": 300}, "Wedang Jahe": {"bonus": {"hpPct": 10}, "t": 600},
         "Daun Sirih Ajaib": {"bonus": {"flee": 5}, "t": 600}, "Bunga Melati": {"bonus": {"raceRes": {"Undead": 10}}, "t": 600},
         "Jamu Tenaga Kuda": {"bonus": {"aspd": 25}, "t": 300}}
items = {}
# ---------- consumables ----------
for r in d["Consumables"][1:]:
    name, typ, eff, price, weight, source = r[:6]
    iid = item_id(name)
    eff = re.sub(r";\s*Lempar Barang ammo \(damage = weight\)", "", eff or "")      # that detail belongs to the skill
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
    elif typ == "Cure":
        it["type"] = "use"; it["use"] = "cure"
    elif typ == "Buff" and name in BUFFS:
        it["type"] = "use"; it["use"] = "buff"; it["buff"] = BUFFS[name]
    elif typ == "Pet food":
        it["type"] = "etc"; it["petfood"] = True
    else:
        continue
    it["desc"] = eff
    it["shop"] = "Shop" in (source or "") and it["type"] != "etc"
    items[iid] = it

# ---------- weapons (first jobs only) ----------
MESH = {"Belati": "pisau_dapur", "Pedang": "pedang", "Golok Besar": "golok", "Tombak": "tombak", "Busur": "busur", "Kapak": "kapak",
        "Gada": "gada", "Tongkat": "tongkat_kayu", "Cakar": "cakar", "Kecapi": "kecapi", "Palu": "palu", "Kantong Kartu": "kantong", "Knuckle": "knuckle"}
for r in d["Weapons"][1:]:
    name, typ, req, atk, wlv, slots, matk, special, price, weight, jobs, tier = r[:12]
    if typ not in MESH: continue
    js = jobs_of(jobs)
    if not js: continue
    iid = item_id(name)
    mesh = MESH[typ]
    if typ == "Belati" and req >= 55: mesh = "keris"
    if name == "Pisau Lipat": mesh = "pisau_lipat"
    if typ == "Tongkat" and req >= 40: mesh = "tongkat_sihir"
    it = {"name": name, "en": typ, "type": "weapon", "atk": int(atk), "reqLv": int(req), "price": int(price or 0),
          "sell": max(1, int((price or (atk * 400)) / 2)), "jobs": js, "mesh": mesh, "wtype": typ, "w": weight,
          "desc": f"{typ} · ATK {int(atk)}" + (f", MATK {int(matk)}" if matk else "") + f" · Lv {int(req)}+" + (f" · {special}" if special else "")}
    if matk: it["matk"] = int(matk)
    if typ == "Busur": it["hand"] = "left"
    if typ in ("Cakar", "Knuckle"): it["hand"] = "both"
    if typ == "Kecapi": it["hand"] = "left"
    if typ == "Pedang" and req >= 40: it["mesh"] = "pedang_besar" if req >= 70 else "pedang"
    it["wlv"] = int(wlv); it["slots"] = int(slots or 0)
    if "Legendary" in (tier or "") or "Drop" in (tier or ""): it["dropOnly"] = True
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
    it["slots"] = int(slots or 0)
    if mdef: it["mdef"] = int(mdef)
    if "Drop" in (source or ""): it["dropOnly"] = True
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

# ---------- Jimat cards ----------
CSLOT = {"Weapon": "weapon", "Armor": "armor", "Shield": "shield", "Garment": "garment", "Shoes": "shoes", "Headgear": "head", "Accessory": "acc"}
def card_bonus(eff):
    b = {}
    def add(k, v): b[k] = b.get(k, 0) + v
    for mm in re.finditer(r"\+(\d+) (STR|AGI|VIT|INT|DEX|LUK|FLEE|ATK)\b", eff): add(mm.group(2).lower(), int(mm.group(1)))
    mm = re.search(r"\+(\d+) all stats", eff)
    if mm:
        for st in STATS: add(st.lower(), int(mm.group(1)))
    for k, pat in (("hpPct", r"([+-]\d+)% max HP"), ("spPct", r"\+(\d+)% max SP"), ("crit", r"\+(\d+)% crit"), ("speedPct", r"\+(\d+)% move speed"),
                   ("dropPct", r"\+(\d+)% drop rate"), ("magicPct", r"magic skills deal \+(\d+)%"), ("reflect", r"Reflect (\d+)%"),
                   ("sellPct", r"\+(\d+)% Koin from selling")):
        mm = re.search(pat, eff)
        if mm: add(k, int(mm.group(1)))
    for mm in re.finditer(r"\+(\d+)% damage vs (\w+)", eff): b.setdefault("raceDmg", {})[mm.group(2)] = int(mm.group(1))
    mm = re.search(r"monsters of type (\w+) take \+(\d+)% damage", eff)
    if mm: b.setdefault("raceDmg", {})[mm.group(1)] = int(mm.group(2))
    for mm in re.finditer(r"\+(\d+)% (\w+) skill damage", eff): b.setdefault("elemDmg", {})[mm.group(2)] = int(mm.group(1))
    for mm in re.finditer(r"(\w+) skills \+(\d+)%", eff): b.setdefault("elemDmg", {})[mm.group(1)] = int(mm.group(2))
    for mm in re.finditer(r"-(\d+)% damage from (\w+) element", eff): b.setdefault("resist", {})[mm.group(2)] = int(mm.group(1))
    for mm in re.finditer(r"(\w+) resistance \+(\d+)%", eff): b.setdefault("resist", {})[mm.group(1)] = int(mm.group(2))
    for mm in re.finditer(r"-(\d+)% damage from (Formless|Undead|Demon|Human|Animal|Plant|Insect|Fish|Bird|Spirit|Brute)\b", eff):
        b.setdefault("raceRes", {})[mm.group(2)] = int(mm.group(1))
    mm = re.search(r"[Aa]rmor becomes (\w+)", eff)
    if mm: b["armorElem"] = mm.group(1)
    mm = re.search(r"Restore (\d+)% HP every 10 seconds", eff)
    if mm: b["regenPct"] = int(mm.group(1))
    mm = re.search(r"(\d+)% chance to poison", eff)
    if mm: b["poisonPct"] = int(mm.group(1))
    return b
for r in d["Jimat Cards"][1:]:
    name, cslot, eff, mon, rate = r[:5]
    eff = eff.replace("Koin", "Ruple")
    iid = slug(name)
    items[iid] = {"name": name, "en": "Jimat card · " + cslot, "type": "card", "cslot": CSLOT[cslot], "bonus": card_bonus(eff),
                  "price": 0, "sell": 10, "desc": f"Jimat card ({cslot}): {eff}", "monster": slug(mon)}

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

exec(open('/home/claude/ln/tools/extras.py').read())
# two-handed weapons: held with both hands; great swords get the giant blade
for it in items.values():
    if it.get("type") == "weapon" and it.get("wtype") in ("Golok Besar", "Palu", "Tombak"):
        it["hand"] = "two"
        if it["wtype"] == "Golok Besar": it["mesh"] = "golok_besar"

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
