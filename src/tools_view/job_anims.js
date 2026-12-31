// Which animations each job plays: its basic attack (by attack style) and its skills. Used by the Animation Studio
// to list only what the picked character uses. Skills that set "anim" in their data are read from there.
export const STYLE_ANIMS = {
  melee: ["slash1", "slash2", "stab"], magic: ["thrust"], bow: ["draw"], twin: ["doublestab"], staff: ["overhead"],
  heavy: ["heavy"], claw: ["clawswipe"], great: ["greatslash", "greatsweep"], spear: ["spearthrust"],
  knight: ["knightslash", "shieldbash"], lute: ["strum"], hammer: ["hammer"], cards: ["cardthrow"], fist: ["punch", "hook", "kick", "punch3"],
  none: ["swing"],
};
// skills with their own code in the game (not read from "anim")
export const SKILL_ANIMS = {
  bash: ["swing"], aid: ["pray"], tebasan_kilat: ["jumpslash"], bola_api: ["cast"], panah_ganda: ["draw2"], rampas: ["dash"],
  penyembuhan: ["pray"], berkah: ["bless"], lemparan_gerobak: ["spin"],
};
