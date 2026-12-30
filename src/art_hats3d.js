// Headgear built from four straight-on paintings (front, left side, back, top): the shape was carved from their
// outlines (tools/hat3d.py) and the paintings are projected back onto it, each from its own side.
import * as THREE from "./lib/three.min.js";
import { SOFT } from "./paint.js";
import { mainColour } from "./art_weapons.js";
import { ITEMS } from "./data.js";
// per item: width on the head (in head radii), height of its bottom edge, how far forward, and a tilt (radians, + leans back)
// per item, in head radii (tuned in hatstudio.html): w = width, x = sideways, ry = turn, y = height of its bottom edge (face items: of its middle), z = forward shift
// (face items: where its front sits), t = tilt (+ leans back), sy = vertical stretch, face = worn on the face
const H = (w, y, z = 0, t = 0, sy = 1) => ({ w, y, z, t, sy }), FC = (w, y, z, sy = 1) => ({ w, y, z, t: 0, sy, face: true });
export const HAT3D = {
  blangkon: H(2.25, -0.05, -0.05), hat_alchemist: H(2.3, 0.0), hat_bard: H(2.6, 0.05, -0.05, 0.1), hat_hero: H(2.3, -0.12, 0.02),
  hat_hunter: H(2.45, -0.3, -0.02), hat_monk: H(2.3, -0.75), hat_rogue: H(2.55, -0.95, -0.05), hat_wizard: H(3.1, 0.12, -0.05, 0.1),
  hat_knight: H(2.6, -1.15, 0.03), helm_prajurit: H(2.5, -0.75), helm_proyek: H(2.5, 0.28, 0.02), ikat_kepala_ninja: H(2.3, -0.7),
  ikat_kepala: H(2.3, -0.25), kacamata_bundar: FC(2.0, -0.16, 1.08), kacamata_hati: FC(2.1, -0.16, 1.08), mahkota_bunga: H(2.4, 0.35, 0, 0.1, 0.45),
  masker_kain: FC(1.5, -0.55, 1.1), masker_rubah: FC(2.6, 0.2, 1.12), peci: H(2.15, 0.42, -0.02, 0.05, 0.7), hat_blacksmith: H(2.2, 0.4, -0.02, 0.05, 0.75),
  permen_lolipop: FC(0.6, -0.85, 1.15), topi_bajak_laut: H(2.6, -0.75, 0, 0.05), topi_fedora: H(2.7, 0.15, 0, 0.05), topi_koboi_pasar: H(2.8, 0.22, 0, 0.05),
  topi_koki: H(2.3, 0.4, -0.05, 0.08), topi_penyihir: H(3.1, 0.35, -0.05, 0.08), topi_tinggi_begu: H(1.9, 0.3, -0.05, 0.05), tusuk_gigi: FC(1.15, -0.52, 1.3),
  tusuk_sate: FC(1.3, -0.5, 1.4), udeng_bali: H(2.3, 0.12, -0.05),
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
  m.castShadow = true; g.add(m); head.add(g); g.rotation.set(-F.t, F.ry || 0, 0); g.position.x = (F.x || 0) * r;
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
