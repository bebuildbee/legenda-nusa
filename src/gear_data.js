// Outfit pieces made in the Character Studio, per job and gender ("job:m" / "job:f").
// add: extra pieces (collars, mufflers, mantles, shoulder pads, plates, tabards, faulds, tassets, studs...).
// builtin: changes to the job's own pieces, by id "joint#n": { hide, pos: [dx,dy,dz], rot: [deg x,y,z], scale: [x,y,z] }.
export const GEAR = {
  "novice:f": {
    "add": [],
    "builtin": {
      "spine#0": {
        "scale": [
          1.13,
          1,
          1
        ]
      }
    }
  },
  "swordsman:m": {"add": [], "builtin": {"hips#0": {"scale": [0.8, 1, 0.7], "pos": [0, 0.074, 0], "pattern": "batik_jawa"}, "lEl#0": {"pos": [0, -0.04, 0]}, "rEl#0": {"pos": [0, -0.04, 0]}, "lEl#1": {"pos": [0, -0.04, 0]}, "rEl#1": {"pos": [0, -0.04, 0]}, "lKn#1": {"scale": [1, 0.45, 1]}, "rKn#1": {"scale": [1, 0.45, 1]}, "lKn#0": {"scale": [1, 0.65, 0.75], "pos": [0, 0, 0.032]}, "rKn#0": {"scale": [1, 0.65, 0.75], "pos": [0, 0, 0.032]}, "lKn#2": {"rot": [-90, 0, 0], "pos": [0, 0, -0.084], "scale": [1.4, 1.4, 1]}, "rKn#2": {"pos": [0, 0, -0.084], "rot": [-90, 0, 0], "scale": [1.4, 1.4, 1]}, "base:boot shafts": {"scale": [1, 1.58, 1], "color": "#b8c0c8", "kind": "metal"}, "base:boot toes": {"scale": [1, 1.54, 1.1], "color": "#b8c0c8", "kind": "metal"}, "spine#0": {"pattern": "batik_jawa"}, "base:shirt": {"color": "#46566c", "pattern": "batik_jawa"}, "base:sleeves": {"color": "#000000"}, "base:trousers": {"color": "#000000"}}, "bare": {}},
  "swordsman:f": {"add": [], "builtin": {"spine#0": {"pattern": "batik_jawa"}, "hips#0": {"scale": [0.76, 1, 0.68], "pos": [0, 0.104, 0], "pattern": "batik_jawa"}, "base:trousers": {"color": "#a76f49", "kind": "skin"}, "base:boot shafts": {"scale": [1, 0.83, 1], "color": "#b8c0c8", "kind": "metal"}, "base:boot toes": {"scale": [1, 1.36, 1], "color": "#b8c0c8", "kind": "metal"}, "lKn#0": {"color": "#b8c0c8"}, "lEl#0": {"pos": [0, -0.04, 0]}, "rEl#0": {"pos": [0, -0.04, 0]}, "lEl#1": {"pos": [0, -0.04, 0]}, "rEl#1": {"pos": [0, -0.04, 0]}}},
  "mage:f": {"add": [{"type": "band", "joint": "spine", "mirror": false, "pos": [0, 0.44, 0], "rot": [0, 0, 0], "scale": [1, 1, 1], "color": "#8a6a40", "kind": "cloth", "p": {"rt": 0.152, "rb": 0.3, "h": 0.12, "depth": 0.75}, "pattern": "ungu_kilau", "prep": 1}], "builtin": {"spine#4": {"pattern": "ungu_kilau", "hide": true}, "spine#3": {"pattern": "ungu_kilau", "hide": true}, "lEl#0": {"pos": [0, -0.04, 0]}, "rEl#0": {"pos": [0, -0.04, 0]}, "lEl#1": {"pos": [0, -0.04, 0]}, "rEl#1": {"pos": [0, -0.04, 0]}, "hips#0": {"scale": [0.7, 1, 0.65], "pos": [0, 0.05, 0]}, "spine#5": {"hide": true}, "base:shirt": {"pattern": "ungu_kilau"}}},
  "archer:m": {"add": [], "builtin": {"spine#11": {"hide": true}, "spine#12": {"hide": true}, "lEl#0": {"pos": [0, -0.04, 0]}, "hips#0": {"pos": [0, 0.012, 0], "scale": [0.76, 1, 0.69]}}},
  "archer:f": {"add": [], "builtin": {"spine#11": {"hide": true}, "base:trousers": {"color": "#b57c54", "kind": "skin"}, "hips#0": {"color": "#6b5543", "kind": "leather", "scale": [0.82, 1, 0.68], "pattern": "kulit_coklat", "prep": 1}, "lEl#0": {"pos": [0, -0.04, 0], "pattern": "kulit_coklat", "prep": 1}, "spine#12": {"hide": true}, "base:boot toes": {"color": "#563b24", "kind": "leather", "pattern": "kulit_coklat", "prep": 1}, "base:boot shafts": {"pattern": "kulit_coklat", "kind": "leather", "prep": 1}, "base:gloves": {"pattern": "kulit_coklat", "kind": "leather", "prep": 1}, "spine#0": {"pattern": "kulit_coklat", "prep": 1}}},
  "mage:m": {"add": [{"type": "band", "joint": "spine", "mirror": false, "pos": [0, 0.484, 0], "rot": [0, 0, 0], "scale": [1, 1, 1], "color": "#cec7bf", "kind": "metal", "p": {"rt": 0.13, "rb": 0.214, "h": 0.12, "depth": 0.75}}, {"type": "plate", "joint": "hips", "mirror": false, "pos": [0, 0.54, 0.22], "rot": [9, 0, 0], "scale": [1, 1, 2.5], "color": "#cec7bf", "kind": "metal", "p": {}, "pattern": "ungu_kilau", "prep": 1}], "builtin": {"spine#4": {"hide": true}, "spine#3": {"hide": true}, "spine#5": {"hide": true}, "spine#8": {"pos": [0, -0.066, 0]}, "spine#7": {"pos": [0, -0.068, 0]}, "hips#0": {"scale": [0.76, 1, 0.76], "pos": [0, 0, 0.018]}, "spine#0": {"pos": [0, 0, 0.018], "scale": [1, 1, 1.08]}, "base:shirt": {"pattern": "ungu_kilau", "scale": [1, 1, 1.1]}, "base:sleeves": {"pattern": "ungu_kilau"}, "lEl#0": {"pos": [0, -0.04, 0]}, "rEl#0": {"pos": [0, -0.04, 0]}, "lEl#1": {"pos": [0, -0.04, 0]}, "rEl#1": {"pos": [0, -0.04, 0]}, "base:boot shafts": {"pattern": "ungu_kilau"}}}
};
