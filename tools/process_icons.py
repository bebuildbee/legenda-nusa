# Bring ChatGPT's item icons into the game:
#  1. clean each icon (drop stray specks), save it to art/icons/<id>.png  -> inventory, shops, drops on the ground
#  2. for every weapon, build its 3D data (outline, grip, direction)        -> art/weapons/<id>.png + game/art_weapons.json
# usage: python3 process_icons.py <folder with pngs (searched recursively)>
import sys, os, glob, json, cv2, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ICONS, WEAP = os.path.join(ROOT, "art", "icons"), os.path.join(ROOT, "art", "weapons")
os.makedirs(ICONS, exist_ok=True); os.makedirs(WEAP, exist_ok=True)
src = open(os.path.join(ROOT, "game", "db.js")).read()
i0 = src.index("export const ITEM_DB = ") + len("export const ITEM_DB = ")
ITEMS = json.JSONDecoder().raw_decode(src[i0:])[0]
# weapon type -> how it is held: length (m), grip position from the handle end (fraction), how to find the handle end
KIND = {"Belati": ("dagger", 0.55, 0.12, "colour"), "Cakar": ("claw", 0.42, 0.2, "width"), "Pedang": ("sword", 1.15, 0.08, "colour"),
        "Golok Besar": ("golok", 1.6, 0.11, "colour"), "Tombak": ("spear", 2.1, 0.22, "width"), "Busur": ("bow", 1.3, 0.5, "width"),
        "Kecapi": ("lute", 0.85, 0.3, "width"), "Kapak": ("axe", 1.05, 0.18, "width"), "Gada": ("mace", 0.95, 0.15, "width"),
        "Palu": ("hammer", 1.3, 0.2, "width"), "Tongkat": ("staff", 1.55, 0.3, "width"), "Kantong Kartu": ("pouch", 0.32, 0.15, "width"), "Knuckle": ("knuckle", 0.2, 0.5, "width")}
wdb_path = os.path.join(ROOT, "game", "art_weapons.json")
wdb = json.load(open(wdb_path)) if os.path.exists(wdb_path) else {}

def clean(rgba):
    a = rgba[:, :, 3]; fg = (a > 40).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n <= 2: return rgba
    areas = stats[1:, cv2.CC_STAT_AREA]; big = areas.max()
    keep = np.zeros_like(fg)
    for i, ar in enumerate(areas, 1):
        if ar >= big * 0.04: keep[lab == i] = 1                 # keep the item and its real parts (tassels, sparks), drop specks
    keep = cv2.dilate(keep, np.ones((3, 3), np.uint8))
    out = rgba.copy(); out[:, :, 3] = np.where(keep > 0, a, 0); return out

def weapon(rgba, wid, kind, L, gripF, rule):
    a = rgba[:, :, 3]; fg = (a > 40).astype(np.uint8) * 255
    cnts, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    big = max(cnts, key=cv2.contourArea)
    solid = np.zeros_like(fg); cv2.drawContours(solid, [big], -1, 255, -1); solid = np.minimum(solid, fg)
    x0, y0, bw, bh = cv2.boundingRect(big); pad = 3
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad); x1, y1 = min(fg.shape[1], x0 + bw + 2 * pad), min(fg.shape[0], y0 + bh + 2 * pad)
    crop = rgba[y0:y1, x0:x1].copy(); crop[:, :, 3] = np.minimum(crop[:, :, 3], solid[y0:y1, x0:x1])
    # upscale the texture so the 3D weapon is not blurry up close
    up = cv2.resize(crop, (crop.shape[1] * 3, crop.shape[0] * 3), interpolation=cv2.INTER_CUBIC)
    Image.fromarray(up).save(os.path.join(WEAP, wid + ".png"))
    hh, ww = crop.shape[:2]
    pts = cv2.approxPolyDP(big, 0.6, True).reshape(-1, 2).astype(float) - [x0, y0]
    S = solid[y0:y1, x0:x1]; ys, xs = np.nonzero(S); P = np.stack([xs, ys], 1).astype(float); m = P.mean(0)
    ev, evec = np.linalg.eigh(np.cov((P - m).T)); ax = evec[:, np.argmax(ev)]
    perp = np.array([-ax[1], ax[0]]); proj = (P - m) @ ax; lo, hi = proj.min(), proj.max(); span = hi - lo
    ends = [proj < lo + span * 0.22, proj > hi - span * 0.22]
    if rule == "width":       # the head (blade, spike ball, gem) is the wide end; the handle is the thin one
        wid_ = [np.ptp((P[e] - m) @ perp) if e.any() else 0 for e in ends]
        handle_lo = wid_[0] < wid_[1]
    else:                     # blades: the metal end is grey, the grip is brown / wrapped / gold
        rgb = crop[:, :, :3].astype(float)
        def metal(e):
            q = P[e].astype(int); c = rgb[q[:, 1], q[:, 0]]
            mx, mn = c.max(1), c.min(1); sat = (mx - mn) / (mx + 1); return float(((sat < 0.22) & (mx > 110)).mean())
        handle_lo = metal(ends[0]) < metal(ends[1])
    if not handle_lo: ax = -ax; perp = -perp; proj = -proj; lo, hi = proj.min(), proj.max()
    g = lo + span * gripF; grip = m + ax * g
    if kind == "bow":
        runs, cur = [], []
        for t in np.arange(-200, 200, 0.5):
            q = (grip + perp * t).astype(int)
            on = 0 <= q[0] < S.shape[1] and 0 <= q[1] < S.shape[0] and S[q[1], q[0]] > 0
            if on: cur.append(t)
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
        if runs: best = max(runs, key=len); grip = grip + perp * (best[0] + best[-1]) / 2
    wdb[wid] = {"kind": kind, "w": ww, "h": hh, "pts": [[round(p[0] / ww, 4), round(p[1] / hh, 4)] for p in pts],
                "grip": [round(grip[0] / ww, 4), round(grip[1] / hh, 4)], "axis": [round(float(ax[0]), 4), round(float(ax[1]), 4)],
                "span": [round(float(lo - g), 2), round(float(hi - g), 2)], "len": L}

files = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "**", "*.png"), recursive=True)): files.setdefault(os.path.basename(f)[:-4], f)
icons, weapons, skipped = 0, 0, []
for wid, f in files.items():
    if wid not in ITEMS: skipped.append(wid); continue
    rgba = clean(np.array(Image.open(f).convert("RGBA")))
    Image.fromarray(rgba).save(os.path.join(ICONS, wid + ".png")); icons += 1
    it = ITEMS[wid]
    if it.get("type") == "weapon" and it.get("wtype") in KIND:
        if wid in wdb and wdb[wid].get("sheet"): continue            # keep the sharper sheet version
        weapon(rgba, wid, *KIND[it["wtype"]]); weapons += 1
json.dump(wdb, open(wdb_path, "w"))
json.dump(sorted(f[:-4] for f in os.listdir(ICONS) if f.endswith(".png")), open(os.path.join(ROOT, "game", "art_icons.json"), "w"))
print("icons", icons, "weapons", weapons, "skipped", skipped)
