# outlines of the shield icons, for shields built from their painting (game/art_shields.json)
import cv2, json, numpy as np
from PIL import Image
IDS = ['tutup_panci', 'tameng_rotan', 'tameng_kayu_jati', 'tameng_besi', 'tameng_garuda', 'tameng_ksatria', 'tameng_tempurung', 'topeng_barong', 'topeng_panji', 'topeng_kala', 'masker_rubah', 'masker_kain']
db = {}
for i in IDS:
    im = np.array(Image.open(f'game/art/icons/{i}.png').convert('RGBA'))
    a = (im[:, :, 3] > 90).astype(np.uint8) * 255
    cnts, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    big = max(cnts, key=cv2.contourArea)
    x, y, w, h = cv2.boundingRect(big)
    pts = cv2.approxPolyDP(big, 0.8, True).reshape(-1, 2).astype(float)
    W, H = im.shape[1], im.shape[0]
    db[i] = {"box": [x / W, y / H, w / W, h / H], "pts": [[round(p[0] / W, 4), round(p[1] / H, 4)] for p in pts]}
    print(i, len(pts), w, h)
json.dump(db, open('game/art_shields.json', 'w'))
