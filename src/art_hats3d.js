// Headgear built from four straight-on paintings (front, left side, back, top): the shape was carved from their
// outlines (tools/hat3d.py) and the paintings are projected back onto it, each from its own side.
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import { mainColour } from "./art_weapons.js";
import { ITEMS } from "./data.js";
// per item: width on the head (in head radii), height of its bottom edge, how far forward, and a tilt (radians, + leans back)
// per item, in head radii (tuned in hatstudio.html): w = width, x = sideways, ry = turn, y = height of its bottom edge (face items: of its middle), z = forward shift
// (face items: where its front sits), t = tilt (+ leans back), sy = vertical stretch, face = worn on the face
export const HAT3D = {
  blangkon: { w: 2.25, y: -0.41, z: -0.05, sy: 1 },
  hat_alchemist: { w: 2.5, y: -0.75, z: -0.08, sy: 0.9 },
  hat_bard: { w: 2.75, y: -0.25, z: 0.01, t: 0.1, sy: 1 },
  hat_blacksmith: { w: 2.4, y: 0.03, z: -0.02, t: 0.16, sy: 0.83 },
  hat_hero: { w: 2.24, y: -0.86, z: 0.02, sy: 1 },
  hat_hunter: { w: 2.93, y: -0.58, z: -0.02, t: 0.12, ry: -0.07, sy: 0.69 },
  hat_knight: { w: 2.1, y: -0.83, z: 0.09, t: -0.23, sy: 0.71 },
  hat_monk: { w: 2.47, y: -0.97, z: 0, sy: 0.81 },
  hat_rogue: { w: 2.55, y: -1.5, z: -0.05, sy: 1.1 },
  hat_wizard: { w: 3.1, y: 0.07, z: -0.05, t: 0.08, sy: 1 },
  helm_prajurit: { w: 2.5, y: -1.17, z: 0, sy: 1 },
  helm_proyek: { w: 2.6, y: -0.47, z: 0.02, t: 0.45, sy: 0.83 },
  ikat_kepala: { w: 2.47, y: -1.04, z: 0.15, t: 0.39, sy: 1 },
  ikat_kepala_ninja: { w: 2.69, y: -1, z: 0, sy: 0.72 },
  kacamata_bundar: { w: 2, y: -0.05, z: 1.08, sy: 1, face: true },
  kacamata_hati: { w: 2.1, y: -0.05, z: 1.08, sy: 1, face: true },
  mahkota_bunga: { w: 2.4, y: 0, z: 0, t: 0.1, sy: 0.3 },
  masker_kain: { w: 1.78, y: -0.32, z: 1.09, t: -0.28, ry: -0.02, sy: 0.49, face: true },
  masker_rubah: { w: 2.15, y: 0.36, z: 1.33, t: -0.18, sy: 0.98, face: true },
  peci: { w: 2.4, y: -0.03, z: -0.02, t: 0.16, sy: 0.83 },
  permen_lolipop: { w: 0.6, y: -1.15, z: 0.6, t: 0.42, sy: 0.71, face: true },
  topi_bajak_laut: { w: 3.13, y: -1.13, z: -0.15, t: 0.05, sy: 0.84 },
  topi_fedora: { w: 2.7, y: -0.24, z: 0, t: 0.05, sy: 1 },
  topi_koboi_pasar: { w: 2.8, y: -0.26, z: 0, t: 0.05, sy: 1 },
  topi_koki: { w: 2.52, y: 0.39, z: -0.22, t: 0.08, sy: 1 },
  topi_penyihir: { w: 3.1, y: 0.07, z: -0.05, t: 0.08, sy: 1 },
  topi_tinggi_begu: { w: 1.9, y: 0.25, z: -0.05, t: 0.05, sy: 0.75 },
  tusuk_gigi: { w: 1.15, y: -0.52, z: 1.18, sy: 1, face: true },
  tusuk_sate: { w: 1.3, y: -0.5, z: 1.13, ry: 0.09, sy: 1, face: true },
  udeng_bali: { w: 2.3, y: 0.12, z: -0.05, sy: 0.49 },
};
// the rig is given a headgear kind (ITEMS[id].hat); this finds the item it was drawn for
const KBASE = { blangkon: "blangkon", peci: "peci", ikat_kepala: "bandana" };
export const HAT3D_OF_KIND = Object.fromEntries(Object.keys(HAT3D).map(id => [ITEMS[id]?.hat || KBASE[id] || id, id]));
// the laptop server doesn't carry these files: load them from GitHub Pages there
const BASE = /github\.io$|^localhost$|^127\./.test(location.hostname) ? "" : "https://bebuildbee.github.io/legenda-nusa/";
const cache = new Map(), loader = new THREE.TextureLoader();
const tex = (id, v) => { const t = loader.load(BASE + `art/hats/${id}_${v}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function build(id) {
  if (cache.has(id)) return cache.get(id);
  const geo = new THREE.BufferGeometry(), U = { uW: { value: 1 }, uH: { value: 1 }, uD: { value: 1 }, uMain: { value: new THREE.Color("#8a6a40") },
    tF: { value: tex(id, "front") }, tS: { value: tex(id, "side") }, tB: { value: tex(id, "back") }, tT: { value: tex(id, "top") } };
  const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => mainColour(img, U.uMain.value); img.src = BASE + `art/hats/${id}_front.webp`;
  fetchJ(id).then(J => {
    geo.setAttribute("position", new THREE.Float32BufferAttribute(J.p, 3)); geo.setIndex(J.i); geo.computeVertexNormals(); geo.computeBoundingSphere();
    U.uW.value = J.W; U.uH.value = J.H; U.uD.value = J.D;
  });
  const mat = new THREE.MeshToonMaterial({ gradientMap: SOFT });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying vec3 vLP; varying vec3 vLN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLP = position; vLN = normal;");
    sh.fragmentShader = "varying vec3 vLP; varying vec3 vLN; uniform sampler2D tF, tS, tB, tT; uniform float uW, uH, uD; uniform vec3 uMain;\n" +
      sh.fragmentShader.replace("#include <map_fragment>", `
        vec3 n = normalize(vLN);
        float wF = pow(max(n.z, 0.), 3.), wB = pow(max(-n.z, 0.), 3.), wS = pow(abs(n.x), 3.), wT = pow(max(n.y, 0.), 3.), wU = pow(max(-n.y, 0.), 3.);
        vec4 cF = texture2D(tF, vec2(vLP.x / uW + .5, vLP.y / uH)), cB = texture2D(tB, vec2(.5 - vLP.x / uW, vLP.y / uH));
        vec4 cS = texture2D(tS, vec2(.5 - vLP.z / uD, vLP.y / uH)), cT = texture2D(tT, vec2(vLP.x / uW + .5, .5 - vLP.z / uD));
        float aF = wF * cF.a, aB = wB * cB.a, aS = wS * cS.a, aT = wT * cT.a, tot = wF + wB + wS + wT + wU + 1e-4;
        vec3 col = (cF.rgb * aF + cB.rgb * aB + cS.rgb * aS + cT.rgb * aT + uMain * (tot - aF - aB - aS - aT) * 0.85) / tot;
        diffuseColor.rgb *= col;`);
  };
  const r = { geo, mat }; cache.set(id, r); return r;
}
export function artHat(head, id, r) {
  const F = HAT3D[id], { geo, mat } = build(id), m = new THREE.Mesh(geo, mat), g = new THREE.Group();
  m.castShadow = true; m.raycast = () => {};          // clicks go to the wearer's body, not the hat
  g.add(m); head.add(g); g.rotation.set(-F.t, F.ry || 0, 0); g.position.x = (F.x || 0) * r;
  const place = J => {                                       // the mesh is 1 tall, J.W wide and J.D deep, bottom at 0, centred in x and z
    const k = F.w * r / J.W; m.scale.set(k, k * F.sy, k);
    if (F.face) m.position.set(0, F.y * r - 0.5 * k * F.sy, F.z * r - J.D * k / 2); else m.position.set(0, F.y * r, F.z * r);
    m.visible = true;
  };
  if (Jknown[id]) place(Jknown[id]); else { m.visible = false; fetchJ(id).then(place); }
  return g;
}
const jCache = new Map(), Jknown = {};
function fetchJ(id) {
  if (!jCache.has(id)) jCache.set(id, fetch(BASE + `art/hats/${id}.json`).then(r => r.json()).then(J => (Jknown[id] = J)));
  return jCache.get(id);
}
