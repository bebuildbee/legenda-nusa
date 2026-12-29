# Turn a sheet of painted weapon icons (white background, grid) into game weapon art:
# one transparent PNG per weapon + its outline, grip point and tip direction (art_weapons.js).
# usage: python3 weapon_art.py sheet.png rows cols id1,id2,... [kinds]
import sys, json, os, cv2, numpy as np
from PIL import Image
sheet, rows, cols, ids = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(",")
OUT = os.path.join(os.path.dirname(__file__), "..", "art", "weapons")
os.makedirs(OUT, exist_ok=True)
KIND = {"golok": dict(len=1.6, grip=0.11, handle="top"), "spear": dict(len=2.1, grip=0.22, handle="bottom"),
        "bow": dict(len=1.3, grip=0.5, handle="bottom"), "sword": dict(len=1.25, grip=0.1, handle="top"),
        "dagger": dict(len=0.55, grip=0.12, handle="top"), "staff": dict(len=1.6, grip=0.35, handle="bottom"),
        "axe": dict(len=1.1, grip=0.25, handle="bottom"), "mace": dict(len=0.95, grip=0.2, handle="bottom")}
def kind_of(i):
    if "busur" in i: return "bow"
    if "tombak" in i or "trisula" in i: return "spear"
    if "golok" in i or "mandau" in i or "kelewang" in i: return "golok"
    if "tongkat" in i: return "staff"
    if "kapak" in i: return "axe"
    if "gada" in i or "palu" in i: return "mace"
    if "pedang" in i or "klewang" in i or "parang" in i: return "sword"
    return "dagger"
src = Image.open(sheet).convert("RGBA"); img4 = np.array(src); img = img4[:, :, :3]; A = img4[:, :, 3]
TRANSP = (A < 10).mean() > 0.2
H, W = img.shape[:2]; ch, cw = H / rows, W / cols
db_path = os.path.join(os.path.dirname(__file__), "..", "game", "art_weapons.json")
db = json.load(open(db_path)) if os.path.exists(db_path) else {}
for n, wid in enumerate(ids):
    if not wid or wid == "-": continue
    r, c = divmod(n, cols)
    cell = img[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)].copy()
    ca = A[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)]
    if TRANSP: fg = (ca > 40).astype(np.uint8) * 255
    else:
        # background = near-white pixels connected to the cell border
        near = (cell.min(axis=2) > 232).astype(np.uint8)
        ff = near.copy(); mask = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
        for x, y in [(0, 0), (ff.shape[1] - 1, 0), (0, ff.shape[0] - 1), (ff.shape[1] - 1, ff.shape[0] - 1)]:
            if ff[y, x] == 1: cv2.floodFill(ff, mask, (x, y), 2)
        fg = (ff != 2).astype(np.uint8) * 255
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cnts, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cnts = [k for k in cnts if cv2.contourArea(k) > 300]
    big = max(cnts, key=cv2.contourArea)
    solid = np.zeros_like(fg); cv2.drawContours(solid, [big], -1, 255, -1); solid = np.minimum(solid, fg)     # main piece only, holes stay open
    x0, y0, bw, bh = cv2.boundingRect(big); pad = 4
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad); x1, y1 = min(cell.shape[1], x0 + bw + 2 * pad), min(cell.shape[0], y0 + bh + 2 * pad)
    crop = cell[y0:y1, x0:x1]; alpha = cv2.GaussianBlur(solid[y0:y1, x0:x1], (3, 3), 0)
    if TRANSP: alpha = np.minimum(alpha, ca[y0:y1, x0:x1])
    rgba = np.dstack([crop, alpha]); Image.fromarray(rgba).save(os.path.join(OUT, wid + ".png"))
    hh, ww = crop.shape[:2]
    pts = cv2.approxPolyDP(big, 1.2, True).reshape(-1, 2).astype(float) - [x0, y0]
    # long axis by PCA of the solid pixels
    ys, xs = np.nonzero(solid[y0:y1, x0:x1]); P = np.stack([xs, ys], 1).astype(float); m = P.mean(0)
    ev, evec = np.linalg.eigh(np.cov((P - m).T)); ax = evec[:, np.argmax(ev)]
    k = KIND[kind_of(wid)]
    if (ax[1] > 0) != (k["handle"] == "top"): ax = -ax            # ax points from the handle end to the tip
    proj = (P - m) @ ax; lo, hi = proj.min(), proj.max()
    grip = m + ax * (lo + (hi - lo) * k["grip"])
    if kind_of(wid) == "bow":                                         # hold the bow by its thick wooden middle, not the string
        perp = np.array([-ax[1], ax[0]]); S = solid[y0:y1, x0:x1]; runs = []; cur = []
        for t in np.arange(-250, 250, 0.5):
            q = (grip + perp * t).astype(int)
            on = 0 <= q[0] < S.shape[1] and 0 <= q[1] < S.shape[0] and S[q[1], q[0]] > 0
            if on: cur.append(t)
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
        best = max(runs, key=len); grip = grip + perp * (best[0] + best[-1]) / 2
    db[wid] = {"kind": kind_of(wid), "w": ww, "h": hh, "pts": [[round(p[0] / ww, 4), round(p[1] / hh, 4)] for p in pts],
               "grip": [round(grip[0] / ww, 4), round(grip[1] / hh, 4)], "axis": [round(float(ax[0]), 4), round(float(ax[1]), 4)],
               "span": [round(float(lo - (lo + (hi - lo) * k["grip"])), 2), round(float(hi - (lo + (hi - lo) * k["grip"])), 2)], "len": k["len"]}
    print(wid, kind_of(wid), len(db[wid]["pts"]), "pts", ww, "x", hh)
json.dump(db, open(db_path, "w"))
