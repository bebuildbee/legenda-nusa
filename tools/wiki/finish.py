# add the town NPCs (read from main.js) and write wiki/data.js
import json, re, sys, os
d = json.load(open(sys.argv[1]))
src = open(os.path.join(os.path.dirname(__file__), "..", "..", "game", "main.js")).read()
npcs = []
for m in re.finditer(r'addNPC\("([a-z_]+)", "([^"]+)", "([^"]+)"', src):
    if m.group(1) not in [n["id"] for n in npcs]: npcs.append({"id": m.group(1), "name": m.group(2), "role": m.group(3)})
d["npcs"] = npcs
open(sys.argv[2], "w").write("window.LN = " + json.dumps(d, separators=(",", ":")) + ";\n")
print("wiki data:", len(d["ITEMS"]), "items,", len(d["MONSTERS"]), "monsters,", len(npcs), "npcs ->", sys.argv[2])
