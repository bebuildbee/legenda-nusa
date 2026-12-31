// Outfits painted from images (ChatGPT): the shirt body is projected from a front and a back painting,
// and sleeves, trousers, boots, gloves and skirt wear repeating fabric tiles.
import * as THREE from "./lib/three.min.js";
import { SOFT, paintShader } from "./paint.js";
import { mainColour } from "./art_weapons.js";
import { fitTune } from "./char_tune.js";
// backCloth: the back of the shirt wears the sleeve cloth instead of a back painting
export const OUTFIT_ART = { novice: { torso: true, backCloth: true, tiles: ["sleeve", "pants", "boots", "gloves", "female_skirt"] } };
const BUILT = JSON.parse(JSON.stringify(OUTFIT_ART));
// the laptop server doesn't carry these files: load them from GitHub Pages there
const BASE = /github\.io$|^localhost$|^127\./.test(location.hostname) ? "" : "https://bebuildbee.github.io/legenda-nusa/";
const loader = new THREE.TextureLoader(), texCache = new Map(), matCache = new Map();
// Character Studio: pictures loaded from the player's own computer to try out (name -> object URL)
export const OVERRIDES = {};
export const SLOTS = ["male_torso_front", "male_torso_back", "female_torso_front", "female_torso_back", "sleeve", "pants", "boots", "gloves", "female_skirt"];
export function setOverride(job, slot, url) {
  const name = `${job}_${slot}`;
  if (url) OVERRIDES[name] = url; else delete OVERRIDES[name];
  texCache.clear(); matCache.clear();
  // a job being tried out gets a painted outfit made from whatever pictures it has
  const has = sl => !!OVERRIDES[`${job}_${sl}`];
  const base = BUILT[job];
  if (!base) {
    const tiles = ["sleeve", "pants", "boots", "gloves", "female_skirt"].filter(has);
    if (tiles.length || has("male_torso_front") || has("female_torso_front")) OUTFIT_ART[job] = { torso: has("male_torso_front") || has("female_torso_front"), tiles, trial: true };
    else delete OUTFIT_ART[job];
  } else OUTFIT_ART[job] = { ...base, tiles: [...new Set([...base.tiles, ...["sleeve", "pants", "boots", "gloves", "female_skirt"].filter(has)])] };
}
function tex(name, tile) {
  const ck = name + (tile || "");
  if (!texCache.has(ck)) {
    const t = loader.load(OVERRIDES[name] || BASE + `art/outfits/${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (tile) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...tile); }
    texCache.set(ck, t);
  }
  return texCache.get(ck);
}
function tileMat(name, kind, side, rep = [2, 1]) {
  const key = name + side + rep;
  if (!matCache.has(key)) {
    const m = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: SOFT, map: tex(name, rep), side });
    m.userData.kind = kind; m.onBeforeCompile = paintShader; m.customProgramCacheKey = () => "paint";
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const WHITE = new THREE.DataTexture(new Uint8Array([216, 200, 176, 255]), 1, 1); WHITE.needsUpdate = true; WHITE.colorSpace = THREE.SRGBColorSpace;
// the shirt body: front painting seen from the front, back painting from behind, blended round the sides
function torsoMat(job, gender, box, xf = new THREE.Matrix4()) {
  // the back of the shirt: the back painting, or the sleeve cloth (set per outfit, or in the Character Studio)
  const hasBack = !OUTFIT_ART[job].trial || !!OVERRIDES[`${job}_${gender}_torso_back`];
  const backCloth = fitTune(job, "backCloth", OUTFIT_ART[job].backCloth ? 1 : 0) > 0.5 || !hasBack;
  const key = backCloth + fitTune(job, "collar", 1.45) + job + gender + box.min.toArray() + box.max.toArray() + xf.elements.map(v => v.toFixed(4));
  if (matCache.has(key)) return matCache.get(key);
  const main = new THREE.Color("#d8c8b0");
  const U = { tF: { value: tex(`${job}_${gender}_torso_front`) }, tB: { value: hasBack ? tex(`${job}_${gender}_torso_back`) : WHITE }, uMin: { value: box.min.clone() }, uSize: { value: box.getSize(new THREE.Vector3()) }, uMain: { value: main }, tS: { value: OUTFIT_ART[job].trial && !OVERRIDES[`${job}_sleeve`] ? WHITE : tex(`${job}_sleeve`, [2, 1]) }, uXf: { value: xf.clone() } };
  const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => mainColour(img, main); img.src = OVERRIDES[`${job}_${gender}_torso_front`] || BASE + `art/outfits/${job}_${gender}_torso_front.webp`;
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: SOFT });
  m.userData.kind = "cloth";
  m.onBeforeCompile = sh => {
    paintShader.call(m, sh);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying vec3 vLP; varying vec3 vLN; uniform mat4 uXf;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLP = (uXf * vec4(position, 1.0)).xyz; vLN = mat3(uXf) * normal;");
    sh.fragmentShader = "varying vec3 vLP; varying vec3 vLN; uniform sampler2D tF, tB, tS; uniform vec3 uMin, uSize, uMain;\n" +
      sh.fragmentShader.replace("#include <map_fragment>", `
        vec2 q = (vLP.xy - uMin.xy) / uSize.xy; q.x = 1.0 - q.x;   // the body is mirrored (see rig.js): flip back so the painting reads the right way
        vec3 cloth = texture2D(tS, vec2(vLP.x * 4.0 + vLP.z * 2.0, vLP.y * 4.0)).rgb;   // past the painting's edge (shoulder tops): the shirt cloth
        // the body curves away near the neck and shoulders, so the top of the painting (collar, neckerchief) is
        // stretched further down the front, where it can be seen, instead of being squeezed onto the shoulder slope
        q.y = 1.0 - pow(clamp(1.0 - q.y, 0.0, 1.0), ${fitTune(job, "collar", 1.45).toFixed(3)});
        vec4 cF = texture2D(tF, vec2(q.x, q.y)), cB = texture2D(tB, vec2(1.0 - q.x, q.y));
        float wF = smoothstep(-0.35, 0.35, normalize(vLN).z);
        vec3 f = mix(cloth, cF.rgb, smoothstep(0.2, 0.8, cF.a)), b = ${backCloth ? "cloth" : "mix(cloth, cB.rgb, smoothstep(0.2, 0.8, cB.a))"};
        diffuseColor.rgb *= mix(b, f, wF);`);
  };
  m.customProgramCacheKey = () => "paint-torso" + backCloth + fitTune(job, "collar", 1.45);
  matCache.set(key, m); return m;
}
// swap the outfit's plain materials for painted ones. C: the plain colours used for each part
export function applyOutfitArt(root, torso, job, female, C) {
  const A = OUTFIT_ART[job]; if (!A) return;
  const gnd = female ? "female" : "male";
  if (A.torso && torso && (!A.trial || OVERRIDES[`${job}_${gnd}_torso_front`])) {
    torso.geometry.computeBoundingBox(); const g = gnd, bb = torso.geometry.boundingBox;
    torso.material = torsoMat(job, g, bb);
    // the shoulder slope sits over the top of the shirt: it takes the same painting, seen from the torso's own space
    root.traverse(o => { if (o.userData.part === "yoke") { torso.updateMatrix(); o.updateMatrix(); o.material = torsoMat(job, g, bb, torso.matrix.clone().invert().multiply(o.matrix)); o.userData.painted = true; } });
  }
  const hex = c => c && new THREE.Color(c).getHex();
  const swap = [[hex(C.shirt), "sleeve", "cloth"], [hex(C.pants), "pants", "cloth"], [hex(C.shoes), "boots", "leather"], [hex(C.glove), "gloves", C.gloveKind || "leather"]];
  if (female && C.skirt) swap.push([hex(C.skirt), "female_skirt", "cloth"]);
  root.traverse(o => {
    if (!o.isMesh || o === torso || o.userData.painted || !o.material?.color || o.material.type !== "MeshToonMaterial" || o.userData.mountPart) return;
    const h = o.material.color.getHex(), s = swap.find(([c]) => c === h);
    if (s && A.tiles.includes(s[1])) {
      const base = s[1] === "female_skirt" ? [3, 1] : s[1] === "gloves" ? [5, 3] : [2, 1], f = fitTune(job, s[1] + "Tile");   // gloves are small: a finer grain
      o.material = tileMat(`${job}_${s[1]}`, s[2], o.material.side, [base[0] * f, base[1] * f]);
    }
  });
}
