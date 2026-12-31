// Adjustments made in the Animation Studio (animstudio.html), added on top of the animations in rig.js.
// "action:<name>": keyframes over the action (k from 0 to 1); "stance:<style>": one pose added to that combat stance.
// Each key: { k, j: { joint: [x, y, z] rotation offsets in radians, y: hip height offset } }.
export const ANIM_TWEAKS = {
  "action:doublestab": [
    {"k": 0, "j": {"rEl": [1.09, 0, 0]}},
    {"k": 0.09, "j": {"head": [0.42, 0, 0]}},
    {"k": 0.31, "j": {"lKn": [0.98, 0.13, 0.3]}},
    {"k": 0.55, "j": {"lEl": [0.88, 0, 0], "rSh": [0.06, 0, 0], "rEl": [0.3, 0, 0], "lSh": [0.34, -0.64, -0.92]}},
    {"k": 0.65, "j": {"lHand": [-0.08, 0.11, 0.6]}},
    {"k": 0.8, "j": {"rSh": [1.83, 0.95, 0], "rKn": [0.47, 0, 0]}}
  ],
  "action:slash1": [
    {"k": 0, "j": {"rKn": [-0.97, 0.5, -0.19], "lKn": [0.5, -0.49, 0.19]}}
  ],
  "action:slash2": [
    {"k": 0, "j": {"rKn": [0, 0, -0.55], "rHip": [-0.55, 0.09, 0.14], "rEl": [-0.97, -0.49, 0], "lKn": [-0.72, -0.95, 0.13], "lHip": [0.22, 0.67, 0.21]}}
  ],
  "action:bless": [
    {"k": 0, "j": {"lSh": [-0.26, -0.33, -0.16]}},
    {"k": 0.51, "j": {"lSh": [2.21, 0.46, -0.21]}},
    {"k": 1, "j": {"lSh": [0.16, -1.28, 0]}}
  ],
  "action:cardthrow": [
    {"k": 0, "j": {"lSh": [-0.4, -0.5, -0.78]}},
    {"k": 0.5, "j": {"lSh": [1.72, -0.27, 0.46], "hips": [0.18, 0, 0], "lHip": [-0.41, 0, 0], "rHip": [0.35, 0, 0]}}
  ],
  "action:punch3": [
    {"k": 0.17, "j": {"lKn": [1.58, 0, 0], "lHip": [-1.12, -0.53, 0.18]}},
    {"k": 0.29, "j": {"hips": [0.21, 0, 0]}},
    {"k": 0.49, "j": {"spine": [-0.97, 0, 0], "hips": [0.17, 0, 0]}},
    {"k": 0.57, "j": {"lHip": [-1.41, 0, 0]}},
    {"k": 0.81, "j": {"rHip": [-0.42, -0.21, 0.85], "rKn": [1.55, -0.62, 0.56]}}
  ],
  "action:hook": [
    {"k": 0.11, "j": {"lSh": [-1.31, 1.46, 0]}},
    {"k": 0.23, "j": {"lSh": [0.23, 1.36, 0.31], "lEl": [2.15, -0.84, 0.56]}},
    {"k": 0.53, "j": {"rEl": [2.24, 0.11, 0.62], "rSh": [-3.14, -0.44, 0.1]}},
    {"k": 0.73, "j": {"rEl": [1.79, 0, 0], "rSh": [-0.67, 0, 0]}}
  ],
  "action:kick": [
    {"k": 0, "j": {"rSh": [-0.95, 0.08, -0.73], "lSh": [-0.08, 1.77, -0.4]}},
    {"k": 0.11, "j": {"rKn": [1.81, -0.49, -0.71], "rHip": [-1.34, -1.18, 1.29], "lSh": [-0.08, 1.77, -0.4]}},
    {"k": 0.19, "j": {"lHip": [0.62, 0, 0], "lSh": [0.08, 1.77, -0.4], "rSh": [-0.95, 0.08, -0.73]}},
    {"k": 0.59, "j": {"lHip": [-0.93, 0, 0], "lKn": [1.25, 0, 0]}},
    {"k": 0.66, "j": {"lSh": [-0.14, 1.53, -0.4], "rSh": [-0.95, 0.08, -0.73]}}
  ],
  "stance:bow": [
    {"k": 0, "j": {"rSh": [0.79, -0.51, 0.27], "lHand": [-1.63, 0, 0], "lEl": [-1.21, 3.14, -0.88], "rHip": [0.01, 2.59, -0.54], "rKn": [2.02, -1.08, 2.37], "hips": [0.06, 0, 0], "lHip": [0, 0.6, 0.29], "lSh": [-2.05, -1.84, -2.04], "rEl": [-0.11, -0.34, -0.18], "head": [-0.13, 0.03, 0.16]}}
  ],
  "stance:heavy": [
    {"k": 0, "j": {"rSh": [2.46, 1.1, 0.5], "rHand": [0.92, -0.44, 0.18], "rEl": [1.28, -0.65, 0], "lSh": [-0.53, 0.66, 0], "lEl": [-0.58, 0, 0], "lHip": [-0.83, -0.37, -0.39], "lKn": [0.76, 0.18, -0.19], "rHip": [-0.26, 0.71, 0.71], "rKn": [0.36, 0.36, -0.65]}}
  ],
};

// New animations made in the Animation Studio: { name: { start: "stance:<style>" | "action:<name>" | "idle", dur: seconds (studio preview) } }.
// Their keyframes live in ANIM_TWEAKS["action:<name>"], added on top of the starting pose.
export const CUSTOM_ANIMS = {};
// Which animation a job plays instead of a standard one: { "<job>" or "*": { "<standard animation>": "<new animation>" } }.
export const ANIM_ASSIGN = {};
