// Drawn heads (like Ragnarok): the player's own head drawings, one view per direction, shown as a flat
// picture that always faces the camera and sits on the 3D body's neck. The view is picked every frame from
// where the camera is relative to the way the head faces: front, three-quarter, side or back, left or right.
// The 3D head stays hidden only once the drawing has loaded, so a missing file never leaves a headless body.
import * as THREE from "./lib/three.min.js";

// each strip holds 6 cells: front, 3/4, side, back, side, 3/4 (left/right order differs per sheet)
const SHEETS = {
  m: { url: "art/heads/male.png", aspect: 0.909, h: 0.66, left: [1, 2], right: [5, 4] },
  f: { url: "art/heads/female.png", aspect: 1.181, h: 0.6, left: [5, 4], right: [1, 2] },
};
const loaded = {};
function sheet(g) {
  const S = SHEETS[g];
  if (!loaded[g]) {
    loaded[g] = { tex: null, wait: [] };
    new THREE.TextureLoader().load(S.url, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      loaded[g].tex = t; loaded[g].wait.splice(0).forEach(f => f(t));
    }, undefined, () => { loaded[g].failed = true; });
  }
  return loaded[g];
}

const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _c = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion();
// root: the character; J: its joints; hide: the 3D head pieces to hide once the drawing shows
export function attachSpriteHead(root, J, female, hide) {
  const g = female ? "f" : "m", S = SHEETS[g], L = sheet(g);
  const make = tex => {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(1 / 6, 1);
    const mat = new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.35, depthWrite: true });
    const sp = new THREE.Sprite(mat);
    sp.center.set(0.5, 0.06);                        // the bottom of the drawing (the neck) sits on the neck joint
    sp.scale.set(S.h * S.aspect, S.h, 1);
    sp.renderOrder = 1;
    sp.userData.noFlash = true; sp.raycast = () => {};
    let frame = -1, flip = 1;
    sp.onBeforeRender = (renderer, scene, camera) => {
      // keep the drawing on the neck (in the character's own space, so it follows bobs, leans and the female scale)
      J.neck.getWorldPosition(_n);
      sp.position.copy(root.worldToLocal(_c.copy(_n))).add(_r.set(0, 0.0, 0));
      // which way the head faces, seen from the camera
      J.head.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q); _f.y = 0; _f.normalize();
      _c.copy(camera.position).sub(_n); _c.y = 0; _c.normalize();
      _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _r.y = 0; _r.normalize();
      const front = _f.dot(_c), side = _f.dot(_r), a = Math.acos(Math.max(-1, Math.min(1, front))) * 180 / Math.PI;
      const lr = side < 0 ? S.left : S.right;
      const f = a < 24 ? 0 : a < 66 ? lr[0] : a < 128 ? lr[1] : 3;
      if (f !== frame) { frame = f; t.offset.set(f / 6, 0); }
      if (flip !== 1) { flip = 1; sp.scale.x = Math.abs(sp.scale.x); }
    };
    root.add(sp);
    hide.forEach(m => { m.visible = false; });
    root.userData.headSprite = sp;
  };
  if (L.tex) make(L.tex); else if (!L.failed) L.wait.push(make);
}
