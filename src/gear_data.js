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
  "mage:m": {
    "add": [
      {
        "type": "band",
        "joint": "spine",
        "mirror": false,
        "pos": [
          0,
          0.484,
          0
        ],
        "rot": [
          0,
          0,
          0
        ],
        "scale": [
          1,
          1,
          1
        ],
        "color": "#cec7bf",
        "kind": "metal",
        "p": {
          "rt": 0.13,
          "rb": 0.214,
          "h": 0.12,
          "depth": 0.75
        }
      },
      {
        "type": "plate",
        "joint": "hips",
        "mirror": false,
        "pos": [
          0,
          0.54,
          0.22
        ],
        "rot": [
          9,
          0,
          0
        ],
        "scale": [
          1,
          1,
          2.5
        ],
        "color": "#cec7bf",
        "kind": "metal",
        "p": {}
      }
    ],
    "builtin": {
      "spine#4": {
        "hide": true
      },
      "spine#3": {
        "hide": true
      },
      "spine#5": {
        "hide": true
      },
      "spine#8": {
        "pos": [
          0,
          -0.066,
          0
        ]
      },
      "spine#7": {
        "pos": [
          0,
          -0.068,
          0
        ]
      },
      "hips#0": {
        "scale": [
          0.76,
          1,
          0.76
        ],
        "pos": [
          0,
          0,
          0.018
        ]
      },
      "spine#0": {
        "pos": [
          0,
          0,
          0.018
        ],
        "scale": [
          1,
          1,
          1.08
        ]
      }
    }
  }
};
