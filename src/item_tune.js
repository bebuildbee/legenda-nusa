// Adjustments made in the Item Studio (itemstudio.html), by item id:
// { weapon | shield | garment: { "<item id>": { s: [x, y, z] size, pos: [x, y, z] metres, rot: [x, y, z] degrees } } }
export const ITEM_TUNE = { weapon: {}, shield: {}, garment: {} };
const D = Math.PI / 180;
export function tuneObject(o, T) {
  if (!T) return o;
  if (T.s) o.scale.set(o.scale.x * T.s[0], o.scale.y * T.s[1], o.scale.z * T.s[2]);
  if (T.pos) o.position.set(o.position.x + T.pos[0], o.position.y + T.pos[1], o.position.z + T.pos[2]);
  if (T.rot) o.rotation.set(o.rotation.x + T.rot[0] * D, o.rotation.y + T.rot[1] * D, o.rotation.z + T.rot[2] * D);
  return o;
}
