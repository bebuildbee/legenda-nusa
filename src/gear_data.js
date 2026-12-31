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
  }
};
