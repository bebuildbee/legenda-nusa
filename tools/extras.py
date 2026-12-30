# Hand-made content on top of the Monster Database sheet: refine materials, shop gear (light and heavy armor,
# headgear), monster-only gear, job trial hats, pet items, field bosses and trial monsters.
# Run inside gen_db.py (shares items / monsters / slug).

LIGHT = ["novice", "thief", "assassin", "rogue", "archer", "hunter", "bard", "monk"]
HEAVY = ["swordsman", "hero", "knight", "merchant", "blacksmith", "alchemist"]
MAGE = ["mage", "wizard", "seer", "acolyte", "priest"]

def item(iid, **kw):
    kw.setdefault("price", 0)
    kw.setdefault("sell", max(1, kw["price"] // 2) if kw["price"] else 50)
    items[iid] = kw

# ---------- refining and crafting materials ----------
item("batu_asah_kecil", name="Batu Asah Kecil", en="Small Whetstone", type="etc", price=50, sell=10, shop=True, refineMat=1,
     desc="Refines Weapon Lv 1 at Mbah Pande.")
item("batu_asah_besar", name="Batu Asah Besar", en="Large Whetstone", type="etc", price=200, sell=40, shop=True, refineMat=2,
     desc="Refines Weapon Lv 2 at Mbah Pande.")
item("besi_pamor", name="Besi Pamor", en="Pamor Steel", type="etc", sell=500, refineMat=3,
     desc="Refines Weapon Lv 3 and 4. Smelt 5 Bijih Pamor at Mbah Pande.")
item("lempeng_baja", name="Lempeng Baja", en="Steel Plate", type="etc", sell=300, refineMat=9,
     desc="Refines all armor. Smelt 5 Bijih Besi at Mbah Pande.")
item("bijih_pamor", name="Bijih Pamor", en="Pamor Ore", type="etc", sell=120, desc="Raw ore. Mbah Pande smelts 5 into 1 Besi Pamor.")
item("kartu_polos", name="Kartu Polos", en="Blank Card", type="etc", price=8, sell=2, shop=True, desc="Blank cards. Peramal throw them; Nyai Kartika asks for 20.")

# ---------- prize from the town kids' games (once a day): 5 of them sell for 5,000 r ----------
item("kelereng_kaca", name="Kelereng Kaca", en="Glass Marbles", type="etc", price=0, sell=1000,
     desc="Shiny glass marbles won from the town kids' games. Shops pay 1,000 r each.")

# ---------- pets: taming items and food ----------
PET_ITEMS = [
    ("jagung_pipil", "Jagung Pipil", "Corn Kernels", 300), ("jangkrik_kering", "Jangkrik Kering", "Dried Crickets", 300),
    ("keong_rebus", "Keong Rebus", "Boiled Snails", 300), ("rumput_gajah", "Rumput Gajah", "Elephant Grass", 500),
    ("remah_roti", "Remah Roti", "Bread Crumbs", 400), ("ikan_pindang", "Ikan Pindang", "Salted Fish", 800),
    ("tulang_sapi", "Tulang Sapi", "Beef Bone", 900), ("kopi_ceri", "Kopi Ceri", "Coffee Cherries", 1200),
    ("timun_suri", "Timun Suri", "Sweet Melon", 1200), ("pisang_raja", "Pisang Raja", "King Banana", 1500),
    ("tikus_mainan", "Tikus Mainan", "Toy Mouse", 1800), ("rumput_laut", "Rumput Laut", "Seaweed", 2200),
    ("kelereng", "Kelereng Ajaib", "Magic Marble", 2500), ("buah_kedondong", "Buah Kedondong", "Ambarella Fruit", 2500),
    ("daun_eukaliptus", "Daun Kayu Putih", "Cajeput Leaves", 3500), ("buah_merah", "Buah Merah Papua", "Red Fruit", 5000),
]
for iid, n, en, pr in PET_ITEMS:
    item(iid, name=n, en=en + " (taming)", type="use", use="tame", price=pr, shop=False, desc=f"Taming item. Use it near the right monster to try to tame it.")
FOODS = [("pakan_biji", "Pakan Biji-bijian", "Seed Feed", 30), ("ikan_asin", "Ikan Asin", "Dried Fish", 40), ("pakan_buah", "Buah Segar", "Fresh Fruit", 40),
         ("daging_segar", "Daging Segar", "Fresh Meat", 60), ("sayur_segar", "Sayur Segar", "Fresh Greens", 30), ("sesajen", "Sesajen", "Offering", 80)]
for iid, n, en, pr in FOODS:
    item(iid, name=n, en=en + " (pet food)", type="etc", petfood=True, price=pr, desc="Pet food. Feed your pet from its menu (tap your pet).")

# ---------- light and heavy armor (NPC shop) ----------
def armor(iid, name, en, slot, lv, de, price, jobs=None, bonus=None, mdef=0, desc="", shop=True, drop=False, hat=None, slots=1):
    it = {"name": name, "en": en, "type": slot, "def": de, "reqLv": lv, "price": 0 if drop else price, "sell": max(1, price // 2),
          "shop": shop and not drop, "slots": slots}
    if jobs: it["jobs"] = jobs
    if bonus: it["bonus"] = bonus
    if mdef: it["mdef"] = mdef
    if hat: it["hat"] = hat
    if drop: it["dropOnly"] = True
    kind = {"armor": "Baju", "shield": "Tameng", "garment": "Selendang", "shoes": "Alas Kaki", "head": "Kepala Atas", "mid": "Kepala Tengah",
            "low": "Kepala Bawah", "acc": "Aksesoris"}[slot]
    it["desc"] = f"{kind} · DEF {de}" + (f" · Lv {lv}+" if lv > 1 else "") + (f" · {desc}" if desc else "")
    items[iid] = it

armor("baju_silat_hitam", "Baju Silat Hitam", "Black Silat Wear (light)", "armor", 15, 5, 1500, LIGHT, {"flee": 3}, desc="Light armor: +3 FLEE")
armor("rompi_pemburu", "Rompi Pemburu", "Hunter's Vest (light)", "armor", 30, 10, 6500, LIGHT, {"dex": 1, "flee": 5}, desc="Light armor: +1 DEX, +5 FLEE")
armor("baju_penyusup", "Baju Penyusup", "Infiltrator Garb (light)", "armor", 50, 15, 16000, LIGHT, {"agi": 2, "flee": 8}, desc="Light armor: +2 AGI, +8 FLEE")
armor("baju_bayangan", "Baju Bayangan", "Shadow Garb (light)", "armor", 70, 20, 42000, LIGHT, {"agi": 3, "flee": 10, "crit": 3}, desc="Light armor: +3 AGI, +10 FLEE, +3% crit")
armor("zirah_kuningan", "Zirah Kuningan", "Brass Armor (heavy)", "armor", 25, 14, 4800, HEAVY, {"hpPct": 5}, desc="Heavy armor: +5% max HP")
armor("zirah_baja_prajurit", "Zirah Baja Prajurit", "Soldier's Steel Armor (heavy)", "armor", 45, 22, 15500, HEAVY, {"hpPct": 8, "vit": 1}, desc="Heavy armor: +8% max HP, +1 VIT")
armor("zirah_ksatria_majapahit", "Zirah Ksatria Majapahit", "Majapahit Knight Armor (heavy)", "armor", 65, 30, 38000, HEAVY, {"hpPct": 12, "vit": 2}, desc="Heavy armor: +12% max HP, +2 VIT")
armor("jubah_bintang", "Jubah Bintang", "Starry Robe (mage)", "armor", 50, 9, 18000, MAGE, {"int": 2, "spPct": 8}, mdef=12, desc="Mage robe: +2 INT, +8% SP")
armor("tameng_ksatria", "Tameng Ksatria", "Knight's Shield", "shield", 50, 16, 17500, ["knight", "swordsman", "hero"], {"vit": 1}, desc="+1 VIT")
armor("sepatu_lari", "Sepatu Lari", "Running Shoes", "shoes", 25, 3, 5200, None, {"agi": 1, "speedPct": 8}, desc="+1 AGI, +8% move speed")

# ---------- headgear: cute and cool (Bu Penjahit) ----------
H = [("bando_kucing", "Bando Telinga Kucing", "Cat Ear Headband", 1, 1, 900, {"luk": 1}, "cat_ears"),
     ("bando_kelinci", "Bando Telinga Kelinci", "Bunny Ear Headband", 1, 1, 900, {"agi": 1}, "bunny_ears"),
     ("pita_besar", "Pita Besar", "Big Ribbon", 1, 1, 700, {"dex": 1}, "ribbon"),
     ("mahkota_bunga", "Mahkota Bunga", "Flower Crown", 10, 1, 1600, {"int": 1}, "flower_crown"),
     ("topi_anak_ayam", "Topi Anak Ayam", "Chick Hat", 5, 2, 1400, {"vit": 1}, "chick_hat"),
     ("kupluk_beruang", "Kupluk Beruang", "Bear Beanie", 15, 3, 2800, {"vit": 1, "hpPct": 3}, "bear_beanie"),
     ("tanduk_iblis_kecil", "Tanduk Iblis Kecil", "Little Devil Horns", 30, 2, 7800, {"str": 1, "int": 1}, "devil_horns"),
     ("topi_bajak_laut", "Topi Bajak Laut", "Pirate Hat", 25, 4, 6200, {"str": 2}, "pirate_hat"),
     ("topi_fedora", "Topi Fedora", "Fedora", 20, 3, 4500, {"luk": 1, "dex": 1}, "fedora"),
     ("ikat_kepala_ninja", "Ikat Kepala Ninja", "Ninja Headband", 20, 2, 4200, {"agi": 2}, "ninja_band"),
     ("helm_prajurit", "Helm Prajurit", "Soldier Helm", 35, 6, 9600, {"vit": 1}, "soldier_helm"),
     ("topi_penyihir", "Topi Penyihir", "Witch Hat", 30, 2, 8800, {"int": 2}, "witch_hat"),
     ("topi_koki", "Topi Koki", "Chef Hat", 10, 1, 1500, {"vit": 1}, "chef_hat")]
for iid, n, en, lv, de, pr, b, hat in H:
    armor(iid, n, en, "head", lv, de, pr, ["mage", "wizard", "seer"] if iid == "topi_penyihir" else None, b, hat=hat,
          desc=", ".join(f"+{v} {k.upper()}" if not k.endswith("Pct") else f"+{v}% max HP" for k, v in b.items()))
armor("kacamata_bundar", "Kacamata Bundar", "Round Glasses", "mid", 10, 0, 1200, None, {"int": 1}, hat="round_glasses", desc="+1 INT", slots=0)
armor("kacamata_hati", "Kacamata Hati", "Heart Sunglasses", "mid", 15, 0, 2600, None, {"luk": 2}, hat="heart_glasses", desc="+2 LUK", slots=0)
armor("masker_rubah", "Topeng Rubah", "Fox Mask", "mid", 35, 1, 9000, None, {"agi": 1, "flee": 3}, hat="fox_mask", desc="+1 AGI, +3 FLEE", slots=0)
armor("permen_lolipop", "Permen Lolipop", "Lollipop", "low", 5, 0, 600, None, {"luk": 1}, hat="lollipop", desc="+1 LUK", slots=0)

# headgear from the database get a visible mesh
for iid, hat in {"topi_caping": "caping", "peci": "peci", "ikat_kepala": "bandana", "blangkon": "blangkon", "udeng_bali": "udeng",
                 "helm_proyek": "hard_hat", "topi_koboi_pasar": "cowboy", "mahkota_raja_jawa": "crown", "topi_pawang_hujan": "rain_hat",
                 "kacamata_hitam": "sunglasses", "topeng_barong": "barong_mask", "topeng_panji": "panji_mask", "tusuk_sate": "sate",
                 "masker_kain": "cloth_mask", "tusuk_gigi": "toothpick", "kumis_palsu": "mustache"}.items():
    if iid in items: items[iid]["hat"] = hat

# ---------- job trial hats (rewards of the second job trials) ----------
TRIAL_HATS = {"assassin": ("Tudung Jagal", "Assassin Hood", {"agi": 2, "crit": 2}, "hood"),
              "rogue": ("Ikat Penyamun", "Rogue Bandana", {"dex": 2, "luk": 1}, "rogue_band"),
              "hero": ("Iket Jawara", "Hero Headband", {"str": 2, "vit": 1}, "iket"),
              "knight": ("Helm Ksatria", "Knight Helm", {"vit": 2}, "knight_helm"),
              "hunter": ("Topi Bulu Pemburu", "Feathered Hunter Hat", {"dex": 2, "agi": 1}, "feather_hat"),
              "bard": ("Topi Pengelana", "Wanderer's Hat", {"dex": 1, "int": 1, "agi": 1}, "wander_hat"),
              "blacksmith": ("Songkok Juragan", "Master Smith's Songkok", {"str": 1, "dex": 1, "luk": 1}, "songkok"),
              "alchemist": ("Kacamata Racik", "Alchemist Goggles", {"int": 1, "dex": 2}, "goggles"),
              "wizard": ("Topi Penyihir Agung", "Archmage Hat", {"int": 3}, "archmage_hat"),
              "seer": ("Cadar Peramal", "Seer's Veil", {"int": 2, "luk": 1}, "veil"),
              "priest": ("Lingkar Cahaya", "Circlet of Light", {"int": 2, "vit": 1}, "circlet"),
              "monk": ("Ikat Kepala Pesilat", "Monk Headband", {"str": 1, "agi": 2}, "silat_band")}
for job, (n, en, b, hat) in TRIAL_HATS.items():
    armor("hat_" + job, n, en, "head", 40, 4, 0, [job], b, hat=hat, shop=False,
          desc="Job trial reward · " + ", ".join(f"+{v}{'%' if k == 'crit' else ''} {k.upper()}" for k, v in b.items()))
    items["hat_" + job]["sell"] = 1

# ---------- monster-only gear (bosses and field bosses) ----------
def wpn(iid, name, en, wtype, mesh, lv, atk, jobs, desc, matk=0, hand=None, crit=0, wlv=4):
    it = {"name": name, "en": en, "type": "weapon", "atk": atk, "reqLv": lv, "price": 0, "sell": atk * 60, "jobs": jobs, "mesh": mesh,
          "wtype": wtype, "wlv": wlv, "slots": 1, "dropOnly": True, "desc": f"{wtype} · ATK {atk}" + (f", MATK {matk}" if matk else "") + f" · Lv {lv}+ · {desc}"}
    if matk: it["matk"] = matk
    if hand: it["hand"] = hand
    if crit: it["crit"] = crit
    items[iid] = it
ALL_BELATI = ["novice", "thief", "assassin", "rogue"]
# ---------- twin knives: a blade in each hand, for Thief, Assassin and Rogue (dagger skills count them as Belati) ----------
TWIN_JOBS = ["thief", "assassin", "rogue"]
def twin(iid, name, en, lv, atk, wlv, slots, price=0, desc="", crit=0):
    it = {"name": name, "en": en, "type": "weapon", "atk": atk, "reqLv": lv, "price": price, "sell": max(1, price // 2) if price else atk * 60,
          "jobs": TWIN_JOBS, "mesh": "pisau_kembar", "hand": "both", "wtype": "Belati", "wtypeEn": "Twin Knives", "twin": True, "wlv": wlv, "slots": slots,
          "shop": bool(price), "desc": f"Pisau Kembar · ATK {atk} · Lv {lv}+" + (f" · {desc}" if desc else "")}
    if not price: it["dropOnly"] = True
    if crit: it["crit"] = crit
    items[iid] = it
twin("pisau_kembar_besi", "Pisau Kembar Besi", "Iron Twin Knives", 12, 40, 1, 2, 2600)
twin("badik_kembar", "Badik Kembar", "Twin Badik", 30, 78, 2, 2, 12500)
twin("kerambit_kembar", "Kerambit Kembar", "Twin Kerambit", 45, 104, 3, 1, 27500, "+5% crit", crit=5)
twin("rencong_kembar", "Rencong Kembar", "Twin Rencong", 60, 130, 3, 1, 46000)
twin("kujang_kembar", "Kujang Kembar", "Twin Kujang", 75, 158, 4, 1, 0, "boss drop · +6% crit", crit=6)
twin("taring_naga_kembar", "Taring Naga Kembar", "Twin Dragon Fangs", 90, 190, 4, 1, 0, "boss drop · +10% crit", crit=10)
wpn("rantai_preman", "Rantai Preman", "Thug's Chain Club", "Gada", "gada", 30, 120, ["merchant", "blacksmith", "alchemist", "acolyte", "priest", "monk"], "boss drop", wlv=3)
wpn("taring_komodo", "Taring Komodo", "Komodo Fang", "Belati", "keris", 70, 160, ALL_BELATI, "boss drop · +8% crit", crit=8)
wpn("gada_gading", "Gada Gading", "Ivory Mace", "Gada", "gada", 62, 178, ["merchant", "blacksmith", "alchemist", "acolyte", "priest", "monk"], "boss drop")
wpn("cula_lava", "Cula Lava", "Lava Horn Spear", "Tombak", "tombak", 80, 250, ["swordsman", "hero", "knight"], "boss drop")
wpn("busur_rangkong", "Busur Rangkong", "Hornbill Bow", "Busur", "busur", 60, 140, ["archer", "hunter", "bard", "thief"], "boss drop", hand="left")
wpn("tongkat_lutung", "Tongkat Raja Lutung", "Langur King Staff", "Tongkat", "tongkat_sihir", 45, 55, ["mage", "wizard", "seer", "acolyte", "priest"], "boss drop", matk=120)
armor("tanduk_kerbau_bule", "Tanduk Kerbau Bule", "White Buffalo Horns", "head", 15, 4, 6000, None, {"str": 2, "vit": 1}, hat="buffalo_horns", drop=True, desc="Field boss drop: +2 STR, +1 VIT")
armor("jaket_preman", "Jaket Kulit Preman", "Thug's Leather Jacket", "armor", 30, 14, 9000, LIGHT + HEAVY, {"str": 2}, drop=True, desc="Boss drop: +2 STR")
armor("mahkota_daun", "Mahkota Daun Raja", "King's Leaf Crown", "head", 40, 3, 9000, None, {"dex": 2, "agi": 1}, hat="leaf_crown", drop=True, desc="Field boss drop: +2 DEX, +1 AGI")
armor("tameng_tempurung", "Tameng Tempurung", "Shell Shield", "shield", 48, 18, 12000, None, {"vit": 2, "hpPct": 5}, drop=True, desc="Field boss drop: +2 VIT, +5% max HP")
armor("zirah_sisik_buaya", "Zirah Sisik Buaya", "Crocodile Scale Armor (heavy)", "armor", 52, 26, 15000, HEAVY, {"vit": 3, "hpPct": 6}, drop=True, desc="Field boss drop · heavy: +3 VIT, +6% max HP")
armor("selendang_gajah", "Selendang Raja Gajah", "Elephant King Mantle", "garment", 64, 11, 16000, None, {"vit": 2, "flee": 6}, drop=True, desc="Field boss drop: +2 VIT, +6 FLEE")
armor("sepatu_komodo", "Sepatu Kulit Komodo", "Komodo Leather Boots", "shoes", 72, 10, 18000, None, {"agi": 2, "speedPct": 10}, drop=True, desc="Field boss drop: +2 AGI, +10% move speed")
armor("zirah_lava", "Zirah Lava", "Lava Armor (heavy)", "armor", 84, 34, 30000, HEAVY, {"str": 2, "vit": 2, "hpPct": 10}, drop=True, desc="Field boss drop · heavy: +2 STR, +2 VIT, +10% max HP")
armor("kerudung_kuntilanak", "Kerudung Kuntilanak", "Kuntilanak's Veil", "head", 55, 3, 20000, None, {"int": 3, "flee": 5}, hat="ghost_veil", drop=True, desc="Boss drop: +3 INT, +5 FLEE")
armor("topeng_kala", "Topeng Kala", "Kala Mask", "mid", 65, 3, 22000, None, {"str": 2, "int": 2}, hat="kala_mask", drop=True, desc="Boss drop: +2 STR, +2 INT")
armor("mahkota_laut_kidul", "Mahkota Laut Kidul", "Crown of the South Sea", "head", 70, 5, 26000, None, {"int": 3, "spPct": 10}, hat="sea_crown", drop=True, desc="Boss drop: +3 INT, +10% SP")
armor("rambut_rangda", "Rambut Rangda", "Rangda's Mane", "garment", 72, 12, 26000, None, {"int": 2, "str": 2}, drop=True, desc="Boss drop: +2 STR, +2 INT")
armor("bulu_raja_mawas", "Mantel Bulu Mawas", "Mawas Fur Mantle", "garment", 78, 14, 28000, None, {"str": 3, "vit": 2}, drop=True, desc="Boss drop: +3 STR, +2 VIT")
armor("topi_tinggi_begu", "Topi Tinggi Begu", "Begu's Tall Hat", "head", 80, 5, 28000, None, {"dex": 3, "agi": 2}, hat="tall_hat", drop=True, desc="Boss drop: +3 DEX, +2 AGI")
armor("sayap_garuda", "Sayap Garuda", "Garuda Wings", "garment", 90, 16, 50000, None, {"agi": 3, "dex": 3, "speedPct": 10}, drop=True, desc="Boss drop: +3 AGI, +3 DEX, +10% move speed")
armor("mahkota_naga", "Mahkota Naga", "Dragon Crown", "head", 95, 8, 60000, None, {"str": 3, "int": 3, "vit": 3}, hat="dragon_crown", drop=True, desc="Boss drop: +3 STR, +3 INT, +3 VIT")

# ---------- field bosses: one per field map, back one hour after it falls ----------
def boss_stats(lv):
    return {"lv": lv, "hp": int(2900 * lv), "atk": [int(7.7 * lv), int(11.5 * lv)], "def": int(lv * 0.45), "mdef": int(lv * 0.33),
            "str": int(lv * 1.25), "agi": int(lv * 0.9), "vit": int(lv * 0.65), "int": int(lv * 0.5), "dex": int(lv * 0.9), "luk": int(lv * 0.75),
            "exp": int(lv * lv * 18), "jexp": int(lv * lv * 13.5), "zeny": [lv * 60, lv * 140]}
FIELD_BOSSES = [
    ("kerbau_bule_raksasa", "Kerbau Bule Raksasa", "Giant White Buffalo", "Sawah & Desa", 20, "Brute", "Earth", [["tanduk_kerbau_bule", 0.25], ["kalung_taring", 0.1]]),
    ("raja_lutung", "Raja Lutung", "Langur King", "Hutan Jawa", 48, "Animal", "Wind", [["mahkota_daun", 0.2], ["tongkat_lutung", 0.12], ["busur_rangkong", 0.08]]),
    ("penyu_raksasa", "Penyu Raksasa", "Giant Sea Turtle", "Pantai & Pesisir", 52, "Fish", "Water", [["tameng_tempurung", 0.2], ["selendang_bidadari", 0.03]]),
    ("buaya_buntung", "Buaya Buntung", "Stub-tail Crocodile", "Rawa & Sungai", 56, "Animal", "Water", [["zirah_sisik_buaya", 0.2], ["badik", 0.1]]),
    ("gajah_raja", "Gajah Raja", "King Elephant", "Hutan Hujan Kalimantan & Sumatra", 68, "Animal", "Earth", [["gada_gading", 0.15], ["selendang_gajah", 0.15]]),
    ("komodo_raja", "Komodo Raja", "Komodo King", "Savana & Pulau Timur", 78, "Animal", "Poison", [["taring_komodo", 0.15], ["sepatu_komodo", 0.15]]),
    ("badak_lava", "Badak Lava", "Lava Rhino", "Gunung & Kawah", 88, "Brute", "Fire", [["cula_lava", 0.12], ["zirah_lava", 0.12]]),
]
POT = lambda lv: "jamu_oranye" if lv < 35 else "jamu_kuning" if lv < 60 else "jamu_putih"
for mid, n, en, area, lv, race, elem, drops in FIELD_BOSSES:
    m = {"name": n, "en": en, "area": area, **boss_stats(lv), "race": race, "element": elem, "size": "Large", "speed": 3.6, "delay": 1.4,
         "range": 2.6, "ranged": False, "aggressive": True, "behaviour": "Aggressive", "sight": 10, "motion": "stomp", "respawn": [3600, 3600],
         "boss": True, "fieldBoss": True, "slam": {"every": 8, "radius": 4.5, "mult": 1.6, "name": "Hentakan"}, "model": mid,
         "hit": lv + int(lv * 0.9) + 25, "flee": lv + int(lv * 0.9) + 25,
         "drops": drops + [[POT(lv), 1], ["jamu_ajaib", 0.5], ["bijih_pamor", 0.6 if lv > 40 else 0.2], ["lempeng_baja", 0.3]]}
    monsters[mid] = m
monsters["bos_preman_terminal"]["fieldBoss"] = True
monsters["bos_preman_terminal"]["respawn"] = [3600, 3600]
monsters["bos_preman_terminal"]["drops"] += [["rantai_preman", 0.15], ["jaket_preman", 0.15]]
for mid, extra in {"ratu_kuntilanak": [["kerudung_kuntilanak", 0.12]], "batara_kala": [["topeng_kala", 0.12], ["kujang_kembar", 0.08]],
                   "nyi_roro_kidul": [["mahkota_laut_kidul", 0.1]], "rangda": [["rambut_rangda", 0.12]], "raja_mawas": [["bulu_raja_mawas", 0.12]],
                   "begu_ganjang_raksasa": [["topi_tinggi_begu", 0.12]], "garuda": [["sayap_garuda", 0.08]], "naga_antaboga": [["mahkota_naga", 0.08], ["taring_naga_kembar", 0.06]]}.items():
    monsters[mid]["drops"] += extra + [["bijih_pamor", 0.8], ["besi_pamor", 0.2]]

# ---------- trial monsters (Balai Kota) ----------
monsters["boneka_latihan"] = {"name": "Boneka Latihan", "en": "Training Dummy", "area": "Balai Kota", "lv": 1, "hp": 99999999, "atk": [0, 0], "def": 0,
    "mdef": 0, "str": 1, "agi": 1, "vit": 1, "int": 1, "dex": 1, "luk": 1, "hit": 1, "flee": 1, "race": "Formless", "element": "Neutral", "size": "Medium",
    "speed": 0, "delay": 99, "exp": 0, "jexp": 0, "zeny": [0, 0], "range": 1, "ranged": False, "aggressive": False, "behaviour": "Passive", "sight": 0,
    "motion": "", "respawn": [5, 5], "drops": [], "model": "boneka_latihan", "dummy": True}
monsters["pak_harimau_tanding"] = {"name": "Pak Harimau", "en": "Sparring Master", "area": "Balai Kota", "lv": 45, "hp": 9000, "atk": [60, 95], "def": 10,
    "mdef": 5, "str": 40, "agi": 45, "vit": 30, "int": 10, "dex": 40, "luk": 20, "hit": 110, "flee": 115, "race": "Human", "element": "Neutral",
    "size": "Medium", "speed": 4.2, "delay": 1.1, "exp": 0, "jexp": 0, "zeny": [0, 0], "range": 1.6, "ranged": False, "aggressive": True,
    "behaviour": "Aggressive", "sight": 12, "motion": "", "respawn": [9999, 9999], "drops": [], "model": "pak_harimau_tanding", "sparring": True, "style": "brawler"}

# ---------- extra drops ----------
for mid in ["orang_orangan_sawah", "lutung", "monyet_pencuri", "babi_hutan", "banteng", "beruang_madu", "tapir", "bekantan"]:
    if mid in monsters: monsters[mid]["drops"].append(["kayu_bakar", 0.3])
for mid, m in monsters.items():
    if m["area"] in ("Gunung & Kawah",) or (m["area"].startswith("Dgn: ") and m["lv"] >= 55):
        if not any(d[0] == "bijih_pamor" for d in m["drops"]): m["drops"].append(["bijih_pamor", 0.03])
for mid in ["kerbau", "banteng", "kambing_gunung", "penambang_belerang_kesurupan", "golem_batu_belerang", "kuda_sumba"]:
    if mid in monsters: monsters[mid]["drops"].append(["bijih_besi", 0.15])

# ---------- sources for items that had none (Dec 2026, agreed with the designer; also add them to the sheet) ----------
SOURCE_DROPS = [
    ("ayam_jago", "telur_ayam", 0.10), ("anak_ayam", "telur_ayam", 0.05),
    ("tuyul", "koin_kuno", 0.30), ("preman_pasar", "gesper_besi", 0.20), ("bos_preman_terminal", "rantai_besi", 0.25),
    ("babi_hutan", "taring_babi", 0.30), ("ular_sanca", "sisik_ular", 0.30), ("kepiting_pantai", "capit", 0.30),
    ("kepiting_raksasa", "mutiara", 0.02), ("siluman_ular", "mutiara", 0.02),
    ("pocong", "kain_kafan", 0.30), ("kuntilanak", "kain_kafan", 0.10), ("kuntilanak", "rambut_kunti", 0.25), ("ratu_kuntilanak", "rambut_kunti", 0.40),
    ("badak_lava", "batu_lava", 0.30), ("arca_hidup", "pecahan_arca", 0.30),
    ("naga_candi", "sisik_naga", 0.20), ("naga_antaboga", "sisik_naga", 0.50), ("garuda_muda", "bulu_garuda", 0.20), ("garuda", "bulu_garuda", 0.50),
    ("leak", "topeng_kayu", 0.01), ("buto_ijo", "mahkota_buto", 0.01), ("bajak_laut", "baju_rantai", 0.01), ("garuda", "zirah_garuda", 0.01),
    ("badak_lava", "golok_lava", 0.005), ("bos_preman_terminal", "golok", 0.01), ("jelangkung", "keris", 0.005),
    ("kuntilanak", "bunga_melati", 0.08),
]
for mid, iid, ch in SOURCE_DROPS:
    if mid in monsters and not any(d[0] == iid for d in monsters[mid]["drops"]): monsters[mid]["drops"].append([iid, ch])
for iid, price in [("jamu_ajaib_pekat", 800), ("balsem_macan", 600), ("jamu_tenaga_kuda", 2000)]:   # now sold by Mbok Jamu
    if iid in items: items[iid]["shop"] = True; items[iid]["price"] = price; items[iid].pop("dropOnly", None)

# ---------- the ride animals (Dec 2026): Knight rides Kuda Sembrani, Hero rides Macan Siliwangi; both roam the fields ----------
def field_mon(mid, name, en, area, lv, hp, atk, d, md, st, elem, size, speed, delay, exp, jexp, aggressive, motion, drops, card):
    s = dict(zip(["str", "agi", "vit", "int", "dex", "luk"], st))
    monsters[mid] = {"name": name, "en": en, "area": area, "lv": lv, "hp": hp, "atk": atk, "def": d, "mdef": md, **s,
        "hit": lv + s["dex"] + 25, "flee": lv + s["agi"] + 25, "race": "Animal", "element": elem, "size": size, "speed": speed, "delay": delay,
        "exp": exp, "jexp": jexp, "zeny": [lv * 2, lv * 5], "range": 2.2, "ranged": False, "aggressive": aggressive,
        "behaviour": "Aggressive" if aggressive else "Passive", "sight": 9, "motion": motion, "respawn": [20, 20],
        "drops": drops + [[card[0], 0.0002]], "model": mid}
    items[card[0]] = {"name": card[1], "en": "Jimat card · " + card[2], "type": "card", "cslot": card[3], "bonus": card[4], "price": 0, "sell": 10,
                      "desc": f"Jimat card ({card[2]}): {card[5]}", "monster": mid}
field_mon("macan_siliwangi", "Macan Siliwangi", "Siliwangi White Tiger", "Hutan Jawa", 46, 4600, [175, 262], 16, 12, [44, 34, 22, 18, 32, 30], "Holy", "Large",
          3.75, 1.3, 1800, 1350, True, "Proud prowl, white fur glowing · pounce and maul",
          [["gigi_taring", 0.5], ["tulang_belulang", 0.2], ["jamu_kuning", 0.05], ["jamu_ajaib", 0.02], ["kuku_macan", 0.004], ["blangkon", 0.003]],
          ("jimat_macan_siliwangi", "Jimat Macan Siliwangi", "Armor", "armor", {"str": 2, "hp": 300}, "+2 STR, +300 max HP"))
field_mon("kuda_sembrani", "Kuda Sembrani", "Sembrani Winged Horse", "Savana & Pulau Timur", 57, 5600, [140, 210], 17, 22, [30, 60, 24, 32, 44, 50], "Holy", "Large",
          4.62, 1.1, 2900, 2170, False, "Gallops and glides on white wings · rear-up kick",
          [["bulu_elang", 0.5], ["bulu_ayam", 0.2], ["jamu_kuning", 0.05], ["jamu_ajaib", 0.02], ["selendang_bidadari", 0.002], ["bijih_besi", 0.1]],
          ("jimat_kuda_sembrani", "Jimat Kuda Sembrani", "Shoes", "shoes", {"agi": 2, "flee": 8}, "+2 AGI, +8 FLEE"))

# ---------- Daun Kehidupan (Leaf of Life): brings a fallen player back on the spot (Dec 2026) ----------
item("daun_kehidupan", name="Daun Kehidupan", en="Leaf of Life", type="use", use="revive", price=5000, sell=1000, shop=True, w=1,
     desc="Use it next to a fallen player to bring them back on the spot with 30% HP. Cannot be used on yourself.")
for mid, ch in [("orang_bunian", 0.02), ("cendrawasih", 0.015), ("kuda_sembrani", 0.02), ("macan_siliwangi", 0.01), ("arca_hidup", 0.01), ("ikan_duyung", 0.01)]:
    if mid in monsters: monsters[mid]["drops"].append(["daun_kehidupan", ch])
