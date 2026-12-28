// Headgear meshes (upper, middle and lower head slots). Built on the rig's head group, r = head radius.
import * as THREE from "./lib/three.min.js";

export function headgear(head, kind, r, h, color) {
  const { part, toon, sph, cap } = h;
  const T = c => toon(c);
  const gold = toon("#e0b04a"), white = toon("#f6f2ea"), black = toon("#1c1c1e");
  const add = (m, rx = 0, ry = 0, rz = 0) => { m.rotation.set(rx, ry, rz); head.add(m); return m; };
  const cyl = (a, b, hh, n = 20, open = false) => new THREE.CylinderGeometry(a, b, hh, n, 1, open);
  const cone = (a, hh, n = 16) => new THREE.ConeGeometry(a, hh, n);
  const tor = (a, b, n = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(a, b, 8, n, arc);
  const brim = (rad, y, c, th = 0.03) => add(part(cyl(rad, rad, th, 28), c, 0, y, 0));
  const ears = (c, inner, tall = 1, sx = 0.62) => [-1, 1].forEach(s => {
    const e = add(part(cone(0.09, 0.2 * tall, 4), c, s * r * sx, r * 0.95, -0.02), 0, Math.PI / 4, -s * 0.35);
    e.scale.set(1, 1, 0.45);
    if (inner) { const i = part(cone(0.055, 0.13 * tall, 4), toon(inner), 0, -0.02, 0.025); i.scale.set(1, 1, 0.5); e.add(i); }
  });
  switch (kind) {
    // ---------- cute ----------
    case "cat_ears":
      add(part(tor(r * 0.98, 0.018, 24, Math.PI), toon("#2a2a2e"), 0, r * 0.2, 0), 0, 0, 0).rotation.set(0, Math.PI / 2, Math.PI / 2 - 0.1);
      ears(T(color || "#3a3a40"), "#f2a0b4"); break;
    case "bunny_ears":
      [-1, 1].forEach(s => {
        const e = add(part(cap(0.05, 0.32), white, s * r * 0.35, r * 1.35, -0.02), 0, 0, -s * 0.18); e.scale.set(1, 1, 0.45);
        const i = part(cap(0.03, 0.24), toon("#f2a0b4"), 0, 0, 0.02); i.scale.set(1, 1, 0.4); e.add(i);
      });
      add(part(tor(r * 0.98, 0.016, 24, Math.PI), white, 0, r * 0.2, 0)).rotation.set(0, Math.PI / 2, Math.PI / 2 - 0.1); break;
    case "ribbon": {
      const c = toon(color || "#e8445a");
      [-1, 1].forEach(s => { const l = add(part(sph(0.08, 10, 8), c, s * 0.09, r * 0.82, -r * 0.55), 0, 0, s * 0.5); l.scale.set(1.3, 0.8, 0.45); });
      add(part(sph(0.04, 8, 6), c, 0, r * 0.82, -r * 0.58)); break;
    }
    case "flower_crown":
      add(part(tor(r * 0.92, 0.025, 28), toon("#4a8a3a"), 0, r * 0.55, 0), Math.PI / 2 - 0.12);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, c = ["#f2a0c4", "#ffffff", "#ffd23a"][i % 3];
        const f = add(part(sph(0.045, 8, 6), toon(c), Math.sin(a) * r * 0.92, r * 0.55 + Math.cos(a) * 0.1 * 0.12, Math.cos(a) * r * 0.92));
        f.add(part(sph(0.02, 6, 4), toon("#ffb02e"), 0, 0.02, 0));
      }
      break;
    case "chick_hat": {
      const y = T("#f6d33c");
      const b = add(part(sph(r * 0.78, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), y, 0, r * 0.45, -0.02)); b.scale.set(1.12, 1, 1.12);
      [-1, 1].forEach(s => add(part(sph(0.035, 8, 6), black, s * 0.08, r * 0.95, r * 0.55)));
      add(part(cone(0.05, 0.1, 4), toon("#f08a2a"), 0, r * 0.82, r * 0.72), Math.PI / 2);
      add(part(cone(0.04, 0.12, 5), y, 0, r * 1.25, 0)); break;
    }
    case "bear_beanie": {
      const c = T("#8a5a32");
      const b = add(part(sph(r * 1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.9), c, 0, r * 0.12, -0.01)); b.scale.set(1.04, 1, 1.04);
      [-1, 1].forEach(s => { add(part(sph(0.08, 10, 8), c, s * r * 0.72, r * 0.85, 0)); add(part(sph(0.045, 8, 6), toon("#d8a878"), s * r * 0.72, r * 0.85, 0.045)); });
      add(part(tor(r * 1.02, 0.03), toon("#6a4224"), 0, r * 0.18, 0), Math.PI / 2); break;
    }
    case "devil_horns":
      [-1, 1].forEach(s => add(part(cone(0.045, 0.16, 8), toon("#b8222a"), s * r * 0.45, r * 0.98, 0.02), 0, 0, -s * 0.3)); break;
    case "chef_hat":
      add(part(cyl(r * 0.85, r * 0.88, 0.12), white, 0, r * 0.82, 0));
      add(part(sph(r * 0.95, 14, 10), white, 0, r * 1.25, 0)).scale.set(1, 0.7, 1); break;
    // ---------- cool ----------
    case "pirate_hat": {
      const c = T("#1c1c1e");
      const t = add(part(cyl(r * 0.9, r * 1.0, 0.2), c, 0, r * 0.9, 0)); t.scale.set(1.35, 1, 0.75);
      const b = add(part(cyl(r * 1.4, r * 1.4, 0.03, 3), c, 0, r * 0.82, 0), 0, Math.PI, 0); b.scale.set(1, 1, 0.6);
      add(part(sph(0.05, 8, 6), white, 0, r * 0.98, r * 0.7)).scale.set(1, 1, 0.4);
      add(part(tor(r * 0.98, 0.012), gold, 0, r * 0.82, 0), Math.PI / 2).scale.set(1.35, 0.75, 1); break;
    }
    case "fedora": {
      const c = T("#4a3a2e");
      brim(r * 1.45, r * 0.78, c); add(part(cyl(r * 0.8, r * 0.92, 0.2), c, 0, r * 0.92, 0));
      add(part(cyl(r * 0.93, r * 0.93, 0.05), toon("#1c1c1e"), 0, r * 0.84, 0)); break;
    }
    case "cowboy": {
      const c = T("#a8743e");
      const b = brim(r * 1.6, r * 0.78, c); b.scale.set(1, 1, 0.9);
      add(part(cyl(r * 0.78, r * 0.92, 0.24), c, 0, r * 0.95, 0));
      add(part(cyl(r * 0.93, r * 0.93, 0.04), toon("#3a2414"), 0, r * 0.86, 0)); break;
    }
    case "ninja_band": case "silat_band": case "rogue_band": case "iket": {
      const c = T({ ninja_band: "#1c1c1e", silat_band: "#c0392b", rogue_band: "#6e2626", iket: "#3a2a1a" }[kind]);
      add(part(tor(r * 1.02, 0.035, 28), c, 0, r * 0.35, 0), Math.PI / 2 - 0.2);
      if (kind === "ninja_band") add(part(new THREE.BoxGeometry(0.12, 0.06, 0.02), toon("#9aa3ad"), 0, r * 0.45, r * 0.96));
      if (kind === "iket") { add(part(cone(0.07, 0.12, 4), c, 0, r * 0.95, -0.02), 0, Math.PI / 4, 0); }
      [-1, 1].forEach(s => { const t = add(part(cap(0.025, kind === "silat_band" ? 0.3 : 0.16), c, s * 0.05, r * 0.1, -r * 1.12), 0.5, 0, s * 0.3); t.scale.set(1.5, 1, 0.5); });
      break;
    }
    case "soldier_helm": case "knight_helm": {
      const c = toon(kind === "knight_helm" ? "#d8dee4" : "#8a929a", { });
      const hm = add(part(sph(r * 1.1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.85), c, 0, r * 0.08, -0.01)); hm.scale.set(1.02, 1.02, 1.04);
      add(part(tor(r * 1.06, 0.025), kind === "knight_helm" ? gold : toon("#6a727a"), 0, r * 0.12, 0), Math.PI / 2);
      if (kind === "knight_helm") {
        for (let i = 0; i < 6; i++) add(part(sph(0.05, 8, 6), toon("#2f5aa0"), 0, r * 1.12 + i * 0.012, -i * 0.06)).scale.set(0.8, 1.6, 1);
        add(part(new THREE.BoxGeometry(0.03, 0.18, 0.03), gold, 0, r * 0.62, r * 1.04));
      } else add(part(new THREE.BoxGeometry(0.03, 0.03, r * 2.1), toon("#6a727a"), 0, r * 1.08, 0));
      break;
    }
    case "hard_hat":
      add(part(sph(r * 1.06, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon("#f2c230"), 0, r * 0.25, 0));
      add(part(cyl(r * 1.05, r * 1.15, 0.03, 24), toon("#f2c230"), 0, r * 0.25, 0.04));
      add(part(new THREE.BoxGeometry(0.04, 0.05, r * 1.6), toon("#e0a820"), 0, r * 1.25, 0)); break;
    case "witch_hat": case "archmage_hat": case "rain_hat": {
      const c = T(kind === "archmage_hat" ? "#2a2a6b" : kind === "rain_hat" ? "#3a6a8a" : "#4b2a6b");
      brim(r * (kind === "rain_hat" ? 1.6 : 1.5), r * 0.75, c);
      const k = add(part(cone(r * 0.85, kind === "rain_hat" ? 0.3 : 0.55, 18), c, 0, r * 0.75 + (kind === "rain_hat" ? 0.15 : 0.27), -0.02), -0.15);
      if (kind !== "rain_hat") k.add(part(sph(0.035, 8, 6), gold, 0, 0.28, 0));
      add(part(cyl(r * 0.87, r * 0.87, 0.05), kind === "archmage_hat" ? gold : toon("#d8b04a"), 0, r * 0.8, 0));
      if (kind === "archmage_hat") for (let i = 0; i < 3; i++) add(part(new THREE.OctahedronGeometry(0.03), toon("#fff27a"), Math.sin(i * 2) * 0.12, r * 1.05 + i * 0.09, Math.cos(i * 2) * 0.12 + 0.05));
      break;
    }
    case "crown": case "sea_crown": case "dragon_crown": {
      const c = kind === "sea_crown" ? toon("#4ab8c8") : gold;
      add(part(cyl(r * 0.82, r * 0.78, 0.12, 20, true), toon(kind === "sea_crown" ? "#4ab8c8" : "#e0b04a", { side: THREE.DoubleSide }), 0, r * 0.88, 0));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(part(cone(0.035, kind === "dragon_crown" ? 0.18 : 0.12, 4), c, Math.sin(a) * r * 0.8, r * 1.0, Math.cos(a) * r * 0.8));
      }
      add(part(sph(0.04, 8, 6), toon(kind === "dragon_crown" ? "#e8443a" : kind === "sea_crown" ? "#f2f6ff" : "#2f8f5a"), 0, r * 0.9, r * 0.82));
      if (kind === "dragon_crown") [-1, 1].forEach(s => add(part(cone(0.04, 0.22, 6), toon("#3a2a1a"), s * r * 0.75, r * 1.05, -0.05), -0.4, 0, -s * 0.6));
      break;
    }
    case "leaf_crown":
      add(part(tor(r * 0.92, 0.022, 28), toon("#5a8a3a"), 0, r * 0.55, 0), Math.PI / 2 - 0.1);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const l = add(part(sph(0.05, 6, 4), toon(i % 2 ? "#4a9a3a" : "#7ab84a"), Math.sin(a) * r * 0.92, r * 0.62, Math.cos(a) * r * 0.92), 0, a, 0.6);
        l.scale.set(0.5, 1.4, 0.2);
      }
      break;
    case "buffalo_horns":
      [-1, 1].forEach(s => {
        const hn = add(part(new THREE.TorusGeometry(0.22, 0.04, 8, 14, Math.PI * 0.7), toon("#e8e0cc"), s * r * 0.7, r * 0.7, 0), 0, 0, s > 0 ? 0 : Math.PI * 0.3);
        hn.scale.x = s;
      });
      add(part(tor(r * 0.98, 0.03), toon("#6a4a2a"), 0, r * 0.45, 0), Math.PI / 2 - 0.1); break;
    case "hood":
      add(part(sph(r * 1.18, 20, 14, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI / 1.55), toon("#2a1f33", { side: THREE.DoubleSide }), 0, -0.01, -0.04)).scale.set(1.05, 1.08, 1.05);
      add(part(cone(0.08, 0.18, 6), toon("#2a1f33"), 0, r * 0.75, -r * 1.05), -1.0); break;
    case "feather_hat": case "wander_hat": {
      const c = T(kind === "feather_hat" ? "#4a5a2a" : "#6a3a5a");
      const b = brim(r * (kind === "wander_hat" ? 1.65 : 1.35), r * 0.78, c); b.rotation.z = 0.1;
      add(part(cyl(r * 0.78, r * 0.9, 0.18), c, 0, r * 0.92, 0), 0, 0, 0.1);
      const f = add(part(cap(0.025, 0.36), toon(kind === "feather_hat" ? "#e8443a" : "#f2efe6"), r * 0.7, r * 1.15, -0.05), -0.5, 0, -0.9);
      f.scale.set(1.6, 1, 0.4); break;
    }
    case "songkok":
      add(part(cyl(r * 0.88, r * 0.95, 0.2, 24), toon("#1b1b1b"), 0, r * 0.85, -0.02));
      add(part(tor(r * 0.92, 0.015), gold, 0, r * 0.78, -0.02), Math.PI / 2);
      add(part(new THREE.BoxGeometry(0.08, 0.05, 0.02), gold, 0, r * 0.88, r * 0.9)); break;
    case "circlet":
      add(part(tor(r * 0.98, 0.016, 28), gold, 0, r * 0.4, 0), Math.PI / 2 - 0.18);
      add(part(new THREE.OctahedronGeometry(0.04), toon("#bfefff"), 0, r * 0.52, r * 0.95)); break;
    case "veil":
      add(part(tor(r * 0.98, 0.014, 28), gold, 0, r * 0.4, 0), Math.PI / 2 - 0.15);
      add(part(sph(0.03, 8, 6), toon("#d83a6a"), 0, r * 0.52, r * 0.96));
      add(part(sph(r * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.2), toon("#7a2a5a", { transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0.05, -0.04)).scale.set(1, 1.2, 1); break;
    case "ghost_veil":
      add(part(sph(r * 1.15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 1.7), toon("#f2efe6", { transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 0, 0, -0.06)).scale.set(1.05, 1.15, 1.05);
      add(part(cap(r * 0.8, 0.35), toon("#f2efe6", { transparent: true, opacity: 0.75 }), 0, -r * 1.2, -0.12)); break;
    case "tall_hat":
      brim(r * 1.25, r * 0.78, black); add(part(cyl(r * 0.7, r * 0.75, 0.6), black, 0, r * 0.78 + 0.3, 0));
      add(part(cyl(r * 0.76, r * 0.76, 0.06), toon("#6e2626"), 0, r * 0.88, 0)); break;
    case "udeng":
      add(part(tor(r * 0.98, 0.05, 28), white, 0, r * 0.55, 0), Math.PI / 2 - 0.2);
      add(part(cone(0.08, 0.16, 4), white, 0, r * 0.95, r * 0.55), -0.6, Math.PI / 4, 0); break;
    // ---------- middle (eyes / face) ----------
    case "sunglasses": case "round_glasses": case "heart_glasses": case "goggles": {
      const lens = kind === "round_glasses" ? toon("#cfe6ff", { transparent: true, opacity: 0.5 }) : kind === "heart_glasses" ? toon("#ff4a8a") : kind === "goggles" ? toon("#8af0d0", { transparent: true, opacity: 0.7 }) : black;
      const frm = kind === "goggles" ? toon("#8a5a2a") : kind === "round_glasses" ? toon("#6a4a2a") : black;
      [-1, 1].forEach(s => {
        const g = add(part(kind === "heart_glasses" ? sph(0.055, 8, 6) : cyl(0.06, 0.06, 0.02, 16), lens, s * 0.085, 0.03, r * 0.96), Math.PI / 2);
        if (kind === "heart_glasses") g.scale.set(1, 0.5, 0.85);
        add(part(tor(0.06, 0.01, 16), frm, s * 0.085, 0.03, r * 0.97));
      });
      add(part(new THREE.BoxGeometry(0.05, 0.012, 0.012), frm, 0, 0.04, r * 0.99));
      if (kind === "goggles") add(part(tor(r * 1.0, 0.018, 28), toon("#5a3a1a"), 0, 0.03, 0), Math.PI / 2);
      break;
    }
    case "fox_mask": {
      const m = add(part(sph(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), white, 0.06, 0.02, r * 0.85), Math.PI / 2 - 0.1, 0, 0.4); m.scale.set(1, 0.7, 1);
      [-1, 1].forEach(s => add(part(cone(0.04, 0.09, 4), white, 0.06 + s * 0.08, 0.15, r * 0.86), 0, 0, -s * 0.3));
      add(part(sph(0.015, 6, 4), toon("#c0392b"), 0.08, 0.05, r * 1.0)); break;
    }
    case "barong_mask": case "kala_mask": case "panji_mask": {
      const c = toon(kind === "barong_mask" ? "#c0392b" : kind === "kala_mask" ? "#5a7a3a" : "#f6f2ea");
      const m = add(part(sph(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, 0.0, r * 0.8), Math.PI / 2); m.scale.set(1.1, 0.5, 1.1);
      [-1, 1].forEach(s => add(part(sph(0.03, 8, 6), kind === "panji_mask" ? black : toon("#ffe066"), s * 0.08, 0.04, r * 0.98)));
      if (kind !== "panji_mask") [-1, 1].forEach(s => add(part(cone(0.02, 0.08, 4), white, s * 0.06, -0.08, r * 0.95), Math.PI));
      break;
    }
    // ---------- lower (mouth) ----------
    case "sate": add(part(cyl(0.006, 0.006, 0.3, 4), toon("#c9a35a"), 0.08, -0.12, r * 0.95), 0, 0, Math.PI / 2 - 0.3);
      for (let i = 0; i < 3; i++) add(part(sph(0.025, 6, 4), toon("#8a3a1a"), 0.12 + i * 0.05, -0.1 + i * 0.015, r * 0.95)); break;
    case "toothpick": add(part(cyl(0.004, 0.004, 0.16, 4), toon("#e0c890"), 0.06, -0.11, r * 0.98), 0, 0, Math.PI / 2 - 0.3); break;
    case "lollipop": add(part(cyl(0.006, 0.006, 0.16, 4), white, 0.04, -0.13, r * 1.02), 0.4, 0, Math.PI / 2 - 0.5);
      add(part(cyl(0.05, 0.05, 0.015, 16), toon("#ff6aa8"), 0.12, -0.08, r * 1.04), Math.PI / 2); break;
    case "cloth_mask": { const m = add(part(sph(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon("#7aa8d8"), 0, -0.07, r * 0.78), Math.PI / 2); m.scale.set(1.2, 0.5, 0.8); break; }
    case "mustache": [-1, 1].forEach(s => { const m = add(part(cap(0.018, 0.07), black, s * 0.04, -0.07, r * 0.98), 0, 0, s * 1.3); m.scale.set(1.3, 1, 0.6); }); break;
    default: return false;
  }
  return true;
}
