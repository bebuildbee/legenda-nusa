// Orangutans (and their folklore kin): a real ape body, never a person in a costume.
// Hunched pear-shaped body under long shaggy red hair, arms far longer than the legs reaching the ground,
// short bowed legs, a dark bare face with cheek pads (flanges) on the big males, a throat sac and a wide muzzle.
// userData.parts drives the walk like the other animals: the long arms swing like a knuckle-walk.
import * as THREE from "./lib/three.min.js";
import { paint } from "./paint.js";
import { part, grp, ell, tube, jointLeg, loft2, curve } from "./mounts.js";

export function orangutan(o = {}) {
  const HAIR = o.hair || "#c0601a", DEEP = o.deep || "#8a3a12", FACE = o.face || "#4a3a34";
  const hair = paint(HAIR, { kind: "hair" }), deep = paint(DEEP, { kind: "hair" }), skin = paint(FACE, { kind: "skin" }), skinL = paint(o.faceLight || "#6a564c", { kind: "skin" });
  const eyeW = paint("#e8dcc4"), eyeD = paint("#2a1a10"), lip = paint("#3a2a26");
  const root = new THREE.Group(), body = grp(0, 0, 0); root.add(body);
  // a hunched torso leaning forward: big round belly, chest, and a hump of hair over the shoulders
  const torso = grp(0, 0.5, 0); torso.rotation.x = 0.5; body.add(torso);
  torso.add(part(ell(0.27, 0.27, 0.26), hair, 0, 0.18, 0.03));                        // belly
  torso.add(part(ell(0.29, 0.26, 0.22), hair, 0, 0.42, 0));                           // chest
  torso.add(part(ell(0.34, 0.15, 0.21), deep, 0, 0.6, -0.03));                        // shoulder hump
  torso.add(part(ell(0.22, 0.2, 0.06), skinL, 0, 0.3, 0.2, 0.005));                    // bare chest and belly skin
  const back = part(ell(0.3, 0.34, 0.07), deep, 0, 0.3, -0.21); back.rotation.x = 0.2; torso.add(back);   // long hair down the back
  // head: sits low in front of the shoulders
  const headG = grp(0, 0.7, 0.14); headG.rotation.x = -0.45; torso.add(headG);
  const k = o.flanges ? 1 : 0;
  headG.add(part(ell(0.15, 0.16, 0.14), deep, 0, 0.06, -0.03));                       // skull with hair
  headG.add(part(ell(0.12, 0.13, 0.08), skin, 0, 0.0, 0.08));                         // bare face
  headG.add(part(ell(0.1, 0.07, 0.09), skinL, 0, -0.07, 0.13));                       // muzzle
  headG.add(part(ell(0.08, 0.012, 0.02), lip, 0, -0.1, 0.205, 0));                   // wide mouth line
  for (const s of [-1, 1]) {
    headG.add(part(ell(0.016, 0.01, 0.01), eyeD, s * 0.022, -0.035, 0.205, 0));       // nostrils
    const eye = part(ell(0.026, 0.02, 0.012), eyeW, s * 0.045, 0.05, 0.15, 0); headG.add(eye);
    eye.add(part(ell(0.014, 0.016, 0.006), eyeD, 0, 0, 0.008, 0));
    headG.add(part(ell(0.035, 0.012, 0.02), skin, s * 0.045, 0.078, 0.15, 0));       // heavy brow
    if (k) { const f = part(ell(0.08, 0.15, 0.035), skinL, s * 0.15, 0.0, 0.07); f.rotation.y = s * 0.55; headG.add(f); }   // the big male's cheek pads framing the face
    headG.add(part(ell(0.02, 0.03, 0.015), skin, s * 0.13, 0.04, 0.0, 0));           // small ears
  }
  headG.add(part(ell(0.15, 0.11, 0.1), skinL, 0, -0.2, 0.04));                        // throat sac
  for (let i = 0; i < 5; i++) { const t = part(ell(0.03, 0.07, 0.03), hair, (i - 2) * 0.045, 0.2, -0.05 + Math.abs(i - 2) * -0.01, 0.004); t.rotation.z = (i - 2) * 0.35; headG.add(t); }   // messy tuft on top
  if (o.crown) headG.add(o.crown());
  // arms: very long, from the shoulders down to the knuckles on the ground
  const hand = f => { f.add(part(ell(0.07, 0.05, 0.1), skin, 0, 0.02, 0.03)); for (let i = -1; i <= 1; i++) f.add(part(ell(0.022, 0.02, 0.04), skin, i * 0.035, 0.0, 0.11, 0)); };
  const hairyArm = x => jointLeg(x, 0.96, 0.3, [[0.5, -0.2, 0.07, 0.058, hair], [0.5, 0.12, 0.058, 0.048, hair]], hair, skin, hand);
  const armL = hairyArm(0.31), armR = hairyArm(-0.31);
  for (const a of [armL, armR]) {                                                     // the long hair hanging off the arms, like a curtain
    const c = part(ell(0.035, 0.34, 0.13), deep, Math.sign(a.position.x) * 0.02, -0.34, -0.09, 0.005); c.rotation.x = 0.25; a.add(c);
  }
  // short bowed legs and hand-like feet
  const foot = f => { f.add(part(ell(0.07, 0.04, 0.12), skin, 0, 0.0, 0.05)); };
  const legL = jointLeg(0.15, 0.5, -0.12, [[0.26, -0.55, 0.085, 0.065, hair], [0.25, 0.65, 0.065, 0.055, hair]], hair, skin, foot);
  const legR = jointLeg(-0.15, 0.5, -0.12, [[0.26, -0.55, 0.085, 0.065, hair], [0.25, 0.65, 0.065, 0.055, hair]], hair, skin, foot);
  legL.rotation.z = -0.25; legR.rotation.z = 0.25;
  [armL, armR, legL, legR].forEach(g => body.add(g));
  root.userData.parts = { body, headG, legL, legR, armL, armR };
  root.userData.kind = "beast"; root.userData.height = 1.25;
  return root;
}
