// Combat animations and effects for each job
import * as THREE from "./lib/three.min.js";

// ---------------------------------------------------------------------
// Poses: f(parts, k, A) sets limb rotations for an action at progress k (0..1).
// parts = { body, armL, armR, legL, legR, headG }. A = the action (has .obj, .data)
// ---------------------------------------------------------------------
const ease = k => 0.5 - Math.cos(Math.PI * k) / 2;
const bell = k => Math.sin(Math.PI * Math.min(1, Math.max(0, k)));   // 0 -> 1 -> 0
const lerp = (a, b, k) => a + (b - a) * k;
// windup then fast strike: k<w eases to "a", after that snaps to "b"
function strike(k, w, a, b, rest = 0) {
  if (k < w) return lerp(rest, a, ease(k / w));
  const t = (k - w) / (1 - w);
  if (t < 0.35) return lerp(a, b, t / 0.35);
  return lerp(b, rest, ease((t - 0.35) / 0.65));
}

export const POSES = {
  // Pengangguran: simple overhand swing
  swing(p, k) { p.armR.rotation.x = strike(k, 0.35, -2.4, 0.4); p.body.rotation.y = strike(k, 0.35, -0.2, 0.25); },

  // Pendekar: 3-hit silat combo
  slash1(p, k) {             // high-right to low-left
    p.armR.rotation.x = strike(k, 0.3, -2.6, 0.2); p.armR.rotation.z = strike(k, 0.3, 0.6, -0.9);
    p.body.rotation.y = strike(k, 0.3, 0.5, -0.6); stance(p, 1);
  },
  slash2(p, k) {             // backslash low-left to high-right
    p.armR.rotation.x = strike(k, 0.3, -0.4, -2.2); p.armR.rotation.z = strike(k, 0.3, -1.1, 0.7);
    p.body.rotation.y = strike(k, 0.3, -0.6, 0.6); stance(p, 1);
  },
  stab(p, k) {               // lunge forward stab
    p.armR.rotation.x = strike(k, 0.35, 0.6, -1.65); p.armR.rotation.z = 0;
    p.body.position.z = strike(k, 0.35, -0.2, 0.45); p.body.rotation.x = strike(k, 0.35, -0.1, 0.25);
    p.legL.rotation.x = strike(k, 0.35, 0, -0.9); p.legR.rotation.x = strike(k, 0.35, 0, 0.5);
  },
  jumpslash(p, k) {          // Tebasan Kilat: leap, overhead slash on landing
    p.armR.rotation.x = k < 0.6 ? lerp(0, -3.0, ease(k / 0.6)) : lerp(-3.0, 0.5, Math.min(1, (k - 0.6) / 0.15));
    p.armL.rotation.x = k < 0.6 ? lerp(0, -2.2, ease(k / 0.6)) : lerp(-2.2, 0.2, Math.min(1, (k - 0.6) / 0.2));
    p.legL.rotation.x = -0.9 * bell(k / 0.75); p.legR.rotation.x = 0.5 * bell(k / 0.75);
    p.body.rotation.x = k > 0.6 ? 0.35 * bell((k - 0.6) / 0.4) : -0.15 * bell(k / 0.6);
  },

  // Dukun: palm thrust, and the two-handed cast
  thrust(p, k) { p.armR.rotation.x = strike(k, 0.3, -0.6, -1.65); p.armL.rotation.x = strike(k, 0.3, -0.4, 0.2); p.body.rotation.y = strike(k, 0.3, 0.3, -0.25); },
  cast(p, k) {
    const up = Math.min(1, k / 0.15);
    p.armL.rotation.x = lerp(0, -2.9, ease(up)); p.armR.rotation.x = lerp(0, -2.9, ease(up));
    p.armL.rotation.z = lerp(0, -0.45, ease(up)); p.armR.rotation.z = lerp(0, 0.45, ease(up));
    p.body.position.y = 0.05 * Math.sin(k * 30) * up;          // trembling power-up
    if (k > 0.9) { const d = (k - 0.9) / 0.1; p.armR.rotation.x = lerp(-2.9, -1.6, d); p.armL.rotation.x = lerp(-2.9, -1.6, d); }
  },

  // Pemburu: draw, aim, release
  draw(p, k) {
    p.armL.rotation.x = -1.57 * Math.min(1, k / 0.2);
    p.armR.rotation.x = k < 0.7 ? lerp(0, -1.5, ease(Math.min(1, k / 0.4))) : lerp(-1.5, -0.6, (k - 0.7) / 0.3);
    p.armR.rotation.z = k < 0.7 ? lerp(0, 0.9, ease(Math.min(1, k / 0.55))) : lerp(0.9, 0.2, (k - 0.7) / 0.3);
    p.body.rotation.y = -0.5 * Math.min(1, k / 0.2);
    p.headG.rotation.y = 0.45 * Math.min(1, k / 0.2);
  },
  draw2(p, k) {                       // two quick shots
    const kk = k < 0.5 ? k * 2 : (k - 0.5) * 2;
    POSES.draw(p, 0.35 + kk * 0.65);
  },

  // Maling: fast alternating double stab, and the Rampas dash
  doublestab(p, k) {
    p.armR.rotation.x = k < 0.5 ? strike(k * 2, 0.25, 0.4, -1.6) : 0.2;
    p.armL.rotation.x = k >= 0.5 ? strike((k - 0.5) * 2, 0.25, 0.4, -1.6) : 0.2;
    p.body.rotation.y = k < 0.5 ? -0.35 * bell(k * 2) : 0.35 * bell((k - 0.5) * 2);
    p.body.position.z = 0.25 * bell(k);
  },
  dash(p, k) {
    p.armR.rotation.x = -1.4 * bell(k * 1.2); p.armL.rotation.x = 0.8 * bell(k);
    p.body.rotation.x = 0.35 * bell(k);
    p.legL.rotation.x = -0.8 * bell(k); p.legR.rotation.x = 0.8 * bell(k);
  },

  // Tabib: overhead staff strike, and praying hands for Heal / Blessing
  overhead(p, k) {
    p.armR.rotation.x = strike(k, 0.4, -3.0, 0.3); p.armL.rotation.x = strike(k, 0.4, -2.6, 0.1);
    p.body.rotation.x = strike(k, 0.4, -0.2, 0.3);
  },
  pray(p, k) {
    const t = bell(Math.min(1, k * 1.25));
    p.armL.rotation.x = -1.25 * t; p.armR.rotation.x = -1.25 * t;
    p.armL.rotation.z = 0.55 * t; p.armR.rotation.z = -0.55 * t;
    p.headG.rotation.x = 0.25 * t;
  },

  // Saudagar: heavy two-handed swing, and the cart spin
  heavy(p, k) {
    p.armR.rotation.x = strike(k, 0.5, -3.1, 0.5); p.armL.rotation.x = strike(k, 0.5, -2.9, 0.4);
    p.armR.rotation.z = strike(k, 0.5, 0.2, -0.2); p.armL.rotation.z = strike(k, 0.5, -0.2, 0.2);
    p.body.rotation.x = strike(k, 0.5, -0.3, 0.45);
    p.legL.rotation.x = -0.4 * bell(k);
  },
  spin(p, k) {
    p.armR.rotation.z = 1.4 * bell(k); p.armL.rotation.z = -1.4 * bell(k);
    p.armR.rotation.x = -0.3; p.armL.rotation.x = -0.3;
  },
};

// Pendekar idle stance: low kuda-kuda, sword held back
export function stance(p, w = 1, arms = false) {
  p.legL.rotation.z = -0.32 * w; p.legR.rotation.z = 0.32 * w;
  p.body.position.y = -0.12 * w;
  if (arms) { p.armR.rotation.x = 0.55; p.armR.rotation.z = 0.25; p.armL.rotation.x = -0.6; p.armL.rotation.z = -0.35; }
}

export function resetPose(p) {
  if (!p._rest) { p._rest = {}; for (const k of ["armL", "armR", "legL", "legR", "headG"]) if (p[k]) p._rest[k] = p[k].rotation.clone(); }
  for (const k of ["armL", "armR", "legL", "legR", "headG"]) if (p[k]) p[k].rotation.copy(p._rest[k]);
  p.body.rotation.set(0, 0, 0);
  p.body.position.set(0, 0, 0);
}

// ---------------------------------------------------------------------
// Effects: projectiles, particles, rune circles, fireballs, slash arcs
// ---------------------------------------------------------------------
export function createCombatFx(scene) {
  const fx = [];
  const add = e => { fx.push(e); return e; };
  const basic = (color, opacity = 1, extra = {}) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...extra });

  function update(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      if (!fx[i].update(dt)) { fx[i].dispose?.(); fx.splice(i, 1); }
    }
  }
  function clear() { fx.forEach(e => e.dispose?.()); fx.length = 0; }

  function obj3(mesh) { scene.add(mesh); return () => { scene.remove(mesh); mesh.geometry?.dispose(); }; }

  // something that flies to an entity's chest, then calls onHit
  function projectile(from, target, kind, speed, onHit, color) {
    let mesh;
    const col = color || { ice: "#9fe6ff", lightning: "#fff27a", note: "#ff9ad8", card: "#d83a6a", potion: "#9aff4a", spear: "#cfd6dd" }[kind] || "#c08bff";
    if (kind === "ice") {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), basic(col, 0.95)); mesh.scale.set(0.6, 0.6, 1.8);
    } else if (kind === "lightning") {
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2), basic(col, 1));
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), basic("#ffffff", 0.35)));
    } else if (kind === "note") {
      mesh = new THREE.Group();
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), basic(col, 1)));
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.03), basic(col, 1)); st.position.set(0.09, 0.15, 0); mesh.add(st);
    } else if (kind === "card") {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.28), basic(col, 1));
      mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.08), basic("#ffffff", 1)));
    } else if (kind === "potion") {
      mesh = new THREE.Group();
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), basic(col, 0.9)));
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), basic("#eef3f5", 1)); n.position.y = 0.14; mesh.add(n);
    } else if (kind === "spear") {
      mesh = new THREE.Group();
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 5), new THREE.MeshBasicMaterial({ color: "#8a6a3a" })); sh.rotation.x = Math.PI / 2; mesh.add(sh);
      const tp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 4), new THREE.MeshBasicMaterial({ color: col })); tp.rotation.x = Math.PI / 2; tp.position.z = 0.9; mesh.add(tp);
    } else if (kind === "arrow") {
      mesh = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5), new THREE.MeshBasicMaterial({ color: "#8a6a45" }));
      shaft.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), new THREE.MeshBasicMaterial({ color: "#cfd6dd" }));
      tip.rotation.x = Math.PI / 2; tip.position.z = 0.5;
      mesh.add(shaft, tip);
    } else {   // spirit orb
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), basic(col, 0.95));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), basic(col, 0.35));
      mesh.add(halo);
    }
    mesh.position.copy(from);
    scene.add(mesh);
    let t = 0;
    return add({
      update(dt) {
        t += dt;
        const dest = target.obj.position.clone(); dest.y += (target.height || 2) * 0.55;
        const d = dest.clone().sub(mesh.position);
        const len = d.length();
        if (len < 0.35 || t > 3) { onHit(); if (kind !== "arrow" && kind !== "spear") burst(mesh.position, col, 8, 2.5); return false; }
        mesh.position.add(d.multiplyScalar(Math.min(1, (speed * dt) / len)));
        mesh.lookAt(dest);
        if (kind === "card") mesh.rotation.y += t * 25;
        else if (kind === "orb" || kind === "lightning" || kind === undefined) mesh.scale.setScalar(1 + Math.sin(t * 30) * 0.12);
        return true;
      },
      dispose() { scene.remove(mesh); },
    });
  }

  // small particles flying out, falling with gravity
  function burst(pos, color, n = 10, power = 3, size = 0.08, up = 1) {
    const mat = basic(color, 1);
    const parts = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size * (0.6 + Math.random() * 0.8), 6, 5), mat);
      m.position.copy(pos);
      m.userData.v = new THREE.Vector3((Math.random() - 0.5) * power, Math.random() * power * up, (Math.random() - 0.5) * power);
      scene.add(m); parts.push(m);
    }
    let life = 0.7;
    return add({
      update(dt) {
        life -= dt;
        parts.forEach(m => { m.userData.v.y -= 9 * dt; m.position.addScaledVector(m.userData.v, dt); if (m.position.y < 0.05) m.position.y = 0.05; });
        mat.opacity = Math.max(0, life / 0.7);
        return life > 0;
      },
      dispose() { parts.forEach(m => scene.remove(m)); },
    });
  }

  // dust ring when landing (Tebasan Kilat)
  function dust(pos) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.5, 24), basic("#d8c7a2", 0.8, { side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.06, pos.z);
    scene.add(ring);
    burst(new THREE.Vector3(pos.x, 0.2, pos.z), "#cdb98f", 14, 3.5, 0.09, 0.6);
    let t = 0;
    return add({
      update(dt) { t += dt; ring.scale.setScalar(1 + t * 9); ring.material.opacity = Math.max(0, 0.8 - t * 2); return t < 0.4; },
      dispose() { scene.remove(ring); },
    });
  }

  // rising sparkles around a character (Heal = green, Blessing = gold)
  function sparkles(obj, color, n = 18, dur = 1.1) {
    const mat = basic(color, 1);
    const parts = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), mat);
      m.userData.a = Math.random() * Math.PI * 2; m.userData.r = 0.5 + Math.random() * 0.4;
      m.userData.y = Math.random() * 0.4; m.userData.s = 1.2 + Math.random() * 1.2;
      scene.add(m); parts.push(m);
    }
    let t = 0;
    return add({
      update(dt) {
        t += dt;
        parts.forEach(m => {
          m.userData.a += dt * 3; m.userData.y += dt * m.userData.s;
          m.position.set(obj.position.x + Math.cos(m.userData.a) * m.userData.r, obj.position.y + m.userData.y,
                         obj.position.z + Math.sin(m.userData.a) * m.userData.r);
          m.rotation.y += dt * 6;
        });
        mat.opacity = Math.max(0, 1 - t / dur);
        return t < dur;
      },
      dispose() { parts.forEach(m => scene.remove(m)); },
    });
  }

  // glowing rune circle on the ground under a caster
  function runeCircle(obj, dur, color = "#b06bff") {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.25, 40), basic(color, 0.9, { side: THREE.DoubleSide }));
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.82, 6), basic(color, 0.9, { side: THREE.DoubleSide }));
    const star = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.75, 3), basic(color, 0.35, { side: THREE.DoubleSide }));
    [outer, inner, star].forEach(m => { m.rotation.x = -Math.PI / 2; g.add(m); });
    scene.add(g);
    let t = 0;
    return add({
      update(dt) {
        t += dt;
        g.position.set(obj.position.x, 0.07, obj.position.z);
        inner.rotation.z += dt * 2; star.rotation.z -= dt * 1.4;
        const s = Math.min(1, t / 0.2);
        g.scale.setScalar(s);
        return t < dur;
      },
      dispose() { scene.remove(g); },
    });
  }

  // fireball falling from the sky onto a target
  function fireball(target, delay, onHit) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), basic("#ffb347", 1));
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), basic("#ff5a1f", 0.45));
    ball.add(core);
    let t = -delay, started = false;
    return add({
      update(dt) {
        t += dt;
        if (t < 0) return true;
        const tp = target.obj.position;
        if (!started) { started = true; ball.position.set(tp.x + 2.5, 9, tp.z - 1.5); scene.add(ball); }
        const dest = new THREE.Vector3(tp.x, 0.8, tp.z);
        const d = dest.clone().sub(ball.position), len = d.length();
        if (len < 0.4) {
          onHit();
          burst(dest, "#ff8a3d", 16, 4.5, 0.11);
          burst(dest, "#ffd86b", 8, 3, 0.07);
          return false;
        }
        ball.position.add(d.multiplyScalar(Math.min(1, (22 * dt) / len)));
        core.scale.setScalar(1 + Math.sin(t * 40) * 0.15);
        return true;
      },
      dispose() { scene.remove(ball); },
    });
  }

  // white arc in front of a swordsman for a moment
  function slashArc(obj, dir = 1, color = "#ffffff", radius = 1.3) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.05, 4, 24, Math.PI * 0.9), basic(color, 0.85));
    arc.position.copy(obj.position); arc.position.y += 1.2;
    arc.rotation.set(Math.PI / 2 + 0.35 * dir, 0, obj.rotation.y - Math.PI * 0.45 + (dir < 0 ? Math.PI * 0.1 : 0));
    scene.add(arc);
    let t = 0;
    return add({
      update(dt) { t += dt; arc.material.opacity = Math.max(0, 0.85 - t * 4); arc.rotation.z += dt * 6 * dir; return t < 0.22; },
      dispose() { scene.remove(arc); },
    });
  }

  // spinning ring around the merchant during Cart Revolution
  function whirl(obj, dur = 0.7) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 6, 40), basic("#ffd86b", 0.8));
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);
    let t = 0;
    return add({
      update(dt) {
        t += dt;
        ring.position.set(obj.position.x, 0.6, obj.position.z);
        ring.scale.setScalar(0.4 + t / dur);
        ring.material.opacity = Math.max(0, 0.8 * (1 - t / dur));
        return t < dur;
      },
      dispose() { scene.remove(ring); },
    });
  }

  // a buff glow on the body itself: every part of the character lights up along its edges in the buff's colour
  // and pulses (a rim glow drawn over the body, sharing the body's own shapes). target may be a function that
  // returns the current object (the player's model is rebuilt when gear or riding changes).
  const glowMats = new Map();
  const glowMat = color => {
    if (!glowMats.has(color)) glowMats.set(color, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uPulse: { value: 1 } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPulse; varying vec3 vN; varying vec3 vV;
        void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
          gl_FragColor = vec4(uColor * (0.1 + 1.35 * f) * uPulse, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    }));
    return glowMats.get(color);
  };
  // the same rim glow for skinned bodies (VRoid characters): it bends with the skeleton
  const skinGlowMats = new Map();
  const skinGlowMat = color => {
    if (!skinGlowMats.has(color)) skinGlowMats.set(color, new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uPulse: { value: 1 } },
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        varying vec3 vN; varying vec3 vV;
        void main() {
          #include <beginnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <begin_vertex>
          transformed += normal * 0.025;     // a thin flame shell just outside the body
          #include <skinning_vertex>
          vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uPulse; varying vec3 vN; varying vec3 vV;
        void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
          gl_FragColor = vec4(uColor * (0.1 + 1.35 * f) * uPulse, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    }));
    return skinGlowMats.get(color);
  };
  // a skeleton that shows the body's pose from DELAY frames ago: the glow trails the character like an afterimage
  const AURA_DELAY = 1;
  function laggingSkeleton(src) {
    const sk = new THREE.Skeleton(src.bones, src.boneInverses);
    // the renderer may pad bone arrays to its texture size: copy only what both hold
    const cp = (dst, from) => dst.set(from.length > dst.length ? from.subarray(0, dst.length) : from);
    let ring = null;
    sk.update = function () {                // runs after the body's own skeleton this frame (the glow is its child)
      const n = src.boneMatrices.length;
      if (!ring || ring[0].length !== n) { ring = Array.from({ length: AURA_DELAY }, () => new Float32Array(n)); ring.forEach(r => r.set(src.boneMatrices)); }
      cp(this.boneMatrices, ring[0]);
      for (let i = 0; i < ring.length - 1; i++) ring[i].set(ring[i + 1]);
      ring[ring.length - 1].set(src.boneMatrices);
      if (this.boneTexture) this.boneTexture.needsUpdate = true;
    };
    return sk;
  }
  function aura(target, color = "#ffd86b") {
    const objOf = typeof target === "function" ? target : () => target;
    const mat = glowMat(color), smat = skinGlowMat(color);
    let on = null, onAv = null, kids = [], alive = true, t = 0;
    const skip = m => !m.isMesh || m.userData.noFlash || m.userData.glowKid || m.userData.mountPart || m.material?.isMeshBasicMaterial || m.isSprite ||
      [].concat(m.material).every(x => x?.isOutline);
    const attach = obj => {
      kids.forEach(k => k.parent && k.parent.remove(k)); kids = [];
      on = obj; onAv = obj?.userData.vrmAv || null; if (!obj) return;
      const meshes = []; obj.traverse(m => { if (!skip(m)) meshes.push(m); });
      for (const m of meshes) {
        let g;
        if (m.isSkinnedMesh && m.skeleton) {
          g = new THREE.SkinnedMesh(m.geometry, smat); g.bindMode = m.bindMode;
          g.bind(laggingSkeleton(m.skeleton), m.bindMatrix); g.frustumCulled = false; g.userData.srcSk = m.skeleton;
        } else g = new THREE.Mesh(m.geometry, mat);
        g.userData.glowKid = true; g.userData.noFlash = true; g.raycast = () => {}; g.renderOrder = 3;
        m.add(g); kids.push(g);
      }
    };
    const e = add({
      update(dt) {
        t += dt;
        const obj = objOf();
        if (obj !== on || (obj && (obj.userData.vrmAv || null) !== onAv) ||
            kids.some(k => k.userData.srcSk && (k.parent?.skeleton !== k.userData.srcSk || k.userData.srcSk.bones[0] !== k.skeleton.bones[0]))) attach(obj);      // a VRoid body arrived, changed or was re-rigged
        mat.uniforms.uPulse.value = smat.uniforms.uPulse.value = 0.75 + 0.25 * Math.sin(t * 4);
        return alive;
      },
      dispose() { kids.forEach(k => k.parent && k.parent.remove(k)); kids = []; },
    });
    e.stop = () => { alive = false; };
    return e;
  }

  // a ghost trail when a Maling side-steps an attack
  function afterimage(obj) {
    const ghost = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.1, 4, 8), basic("#9fc3ff", 0.35));
    ghost.position.copy(obj.position); ghost.position.y += 1.1;
    scene.add(ghost);
    let t = 0;
    return add({
      update(dt) { t += dt; ghost.material.opacity = Math.max(0, 0.35 - t); return t < 0.35; },
      dispose() { scene.remove(ghost); },
    });
  }

  // expanding ring and flash on the ground (area skills)
  function groundBlast(pos, radius, color = "#ffffff", dur = 0.5) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 40), basic(color, 0.85, { side: THREE.DoubleSide }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), basic(color, 0.3, { side: THREE.DoubleSide }));
    [ring, disc].forEach(m => { m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.08, pos.z); scene.add(m); });
    let t = 0;
    return add({
      update(dt) { t += dt; const k = Math.min(1, t / (dur * 0.6)); ring.scale.setScalar(radius * (0.3 + 0.7 * k)); disc.scale.setScalar(radius * k);
        ring.material.opacity = 0.85 * (1 - t / dur); disc.material.opacity = 0.3 * (1 - t / dur); return t < dur; },
      dispose() { scene.remove(ring); scene.remove(disc); },
    });
  }
  // a bolt of lightning from the sky
  function lightning(target, color = "#fff27a") {
    const tp = target.obj ? target.obj.position : target;
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(tp.x + (i && i < 8 ? (Math.random() - 0.5) * 0.8 : 0), 10 - i * 1.2, tp.z + (i && i < 8 ? (Math.random() - 0.5) * 0.8 : 0)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 5), basic(color, 1));
    scene.add(m);
    burst(new THREE.Vector3(tp.x, 0.6, tp.z), color, 10, 4, 0.08);
    let t = 0;
    return add({ update(dt) { t += dt; m.material.opacity = 1 - t / 0.3; return t < 0.3; }, dispose() { scene.remove(m); } });
  }
  // something falling from the sky onto a spot (meteor, falcon, ice chunk)
  function fall(pos, color, size, delay, onHit, kind = "rock") {
    const g = new THREE.Group();
    const core = new THREE.Mesh(kind === "ice" ? new THREE.OctahedronGeometry(size) : new THREE.IcosahedronGeometry(size, 0), basic(color, 1));
    g.add(core);
    if (kind === "meteor") g.add(new THREE.Mesh(new THREE.SphereGeometry(size * 1.6, 10, 8), basic("#ff5a1f", 0.4)));
    if (kind === "falcon") { core.scale.set(1.6, 0.4, 1); g.add(new THREE.Mesh(new THREE.ConeGeometry(size * 0.5, size * 1.5, 4), basic("#f2efe6", 1))); }
    let t = -delay, started = false;
    const from = new THREE.Vector3(pos.x + 3, 10, pos.z - 2);
    return add({
      update(dt) {
        t += dt; if (t < 0) return true;
        if (!started) { started = true; g.position.copy(from); scene.add(g); }
        const dest = new THREE.Vector3(pos.x, 0.5, pos.z), d = dest.clone().sub(g.position), len = d.length();
        if (len < 0.4) { onHit && onHit(); burst(dest, color, 14, 4.5, 0.1); groundBlast(dest, size * 4, color, 0.4); return false; }
        g.position.add(d.multiplyScalar(Math.min(1, (24 * dt) / len))); g.lookAt(dest); core.rotation.z += dt * 10;
        return true;
      },
      dispose() { scene.remove(g); },
    });
  }
  // spikes poking out of the ground
  function spikes(pos, radius, color = "#b8925a") {
    const g = new THREE.Group();
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * radius;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.2, 5), basic(color, 1));
      c.position.set(pos.x + Math.cos(a) * r, -0.6, pos.z + Math.sin(a) * r); c.rotation.z = (Math.random() - 0.5) * 0.4; g.add(c);
    }
    scene.add(g);
    let t = 0;
    return add({ update(dt) { t += dt; g.children.forEach(c => (c.position.y = -0.6 + Math.min(1, t * 6) * 1.1 - Math.max(0, t - 0.5) * 2)); return t < 0.9; },
                 dispose() { scene.remove(g); } });
  }
  return { update, clear, projectile, burst, dust, sparkles, runeCircle, fireball, slashArc, whirl, aura, afterimage, groundBlast, lightning, fall, spikes };
}

// ---------------------------------------------------------------------
// red hit flash on any model (materials are shared, so swap them briefly)
// ---------------------------------------------------------------------
const FLASH = new THREE.MeshBasicMaterial({ color: "#ff4a3a" });
export function hitFlash(obj, ms = 110) {
  if (obj.userData.flashing) return;
  obj.userData.flashing = true;
  const saved = [];
  obj.traverse(o => { if (o.isMesh && !o.userData.noFlash) { saved.push([o, o.material]); o.material = FLASH; } });
  setTimeout(() => { saved.forEach(([o, m]) => (o.material = m)); obj.userData.flashing = false; }, ms);
}
