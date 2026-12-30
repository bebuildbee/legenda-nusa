# Build 3D headgear from orthographic views (front, side = left profile, back, top):
# carve a voxel block with the front, side and top silhouettes, mesh it, smooth and simplify it,
# and save the mesh plus the four cropped paintings for the game to project onto it.
import sys, glob, os, json, numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure
import trimesh, fast_simplification
SRC, OUT = sys.argv[1], sys.argv[2]
RENAME = {"helm_ksatria": "hat_knight", "ikat_kepala_nusantara": "ikat_kepala", "peci_tambang": "hat_blacksmith"}
RINGS = {"hat_hero", "hat_monk", "mahkota_bunga", "ikat_kepala_nusantara", "ikat_kepala_ninja"}   # top view: the painted white middle is a hole
def load(path, hole=False):
    a = np.array(Image.open(path).convert("RGBA"))
    m = a[:, :, 3] > 100
    lab, n = ndimage.label(m)                                   # drop stray specks: keep pieces at least 4% of the biggest
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1)); keep = np.where(sz >= sz.max() * 0.04)[0] + 1
        m &= np.isin(lab, keep); a = a.copy(); a[~m] = 0
    if hole:
        wh = m & (a[:, :, :3].min(2) > 236)
        lab, n = ndimage.label(wh); c = lab[a.shape[0] // 2, a.shape[1] // 2]
        if c: m &= lab != c
    ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return a[y0:y1, x0:x1], m[y0:y1, x0:x1]
def sample(mask, u, v):          # u, v in 0..1 over the crop, nearest pixel
    h, w = mask.shape
    return mask[np.clip((v * h).astype(int), 0, h - 1), np.clip((u * w).astype(int), 0, w - 1)]
items = sorted({os.path.basename(f).rsplit("_", 1)[0] for f in glob.glob(SRC + "/*/*_front.png")})
meta = {}
for it in items:
    P = lambda v: glob.glob(f"{SRC}/*/{it}_{v}.png")[0]
    fa, fm = load(P("front")); sa, sm = load(P("side")); ba, bm = load(P("back")); ta, tm = load(P("top"), it in RINGS)
    H = 1.0; W = fm.shape[1] / fm.shape[0]
    D = (sm.shape[1] / sm.shape[0] + tm.shape[0] / tm.shape[1] * W) / 2       # depth: the side and the top views averaged
    N = 80; step = max(W, H, D) / N
    xs = (np.arange(int(W / step) + 1) + 0.5) * step - W / 2
    ys = (np.arange(int(H / step) + 1) + 0.5) * step
    zs = (np.arange(int(D / step) + 1) + 0.5) * step - D / 2
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij")
    F = sample(fm, X / W + 0.5, 1 - Y / H)
    S = sample(sm, 0.5 - Z / D, 1 - Y / H)
    T = sample(tm, X / W + 0.5, Z / D + 0.5)
    vol = (F & S & T).astype(np.float32)
    vol = ndimage.binary_opening(vol > 0.5, iterations=1).astype(np.float32) if vol.sum() > 2000 else vol
    vol = ndimage.gaussian_filter(np.pad(vol, 2), 0.8)
    v, f, _, _ = measure.marching_cubes(vol, 0.5)
    v = (v - 2) * step + [xs[0], ys[0], zs[0]]
    m = trimesh.Trimesh(v, f[:, ::-1], process=True)
    trimesh.smoothing.filter_taubin(m, iterations=8)
    target = 3500
    if len(m.faces) > target:
        vv, ff = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), 1 - target / len(m.faces))
        m = trimesh.Trimesh(vv, ff)
    gid = RENAME.get(it, it)
    for nm, arr in (("front", fa), ("side", sa), ("back", ba), ("top", ta)):
        im = Image.fromarray(arr); im.thumbnail((320, 320), Image.LANCZOS); im.save(f"{OUT}/{gid}_{nm}.webp", quality=82, method=6)
    json.dump({"W": round(W, 4), "H": H, "D": round(D, 4), "p": np.round(m.vertices, 4).ravel().tolist(), "i": m.faces.ravel().tolist()},
              open(f"{OUT}/{gid}.json", "w"), separators=(",", ":"))
    meta[gid] = [round(W, 3), round(D, 3)]
    print(gid, len(m.faces), "faces", "W", round(W, 2), "D", round(D, 2))
print(json.dumps(meta))
