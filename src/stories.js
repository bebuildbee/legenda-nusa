// Town rumours: storytellers (grown-ups and kids) tell of a rare item carried by a legendary or strong monster.
// The talk is a little quiz: the player guesses which monster carries it, then where it lives; the answers lead
// to the real monster and its real home. Everything is taken from the monster and item data, so it stays true.

const RACE = {
  Animal: ["a beast", "seekor binatang buas"], Demon: ["a demon", "sesosok iblis"], Undead: ["a restless ghost", "arwah gentayangan"],
  Bird: ["a giant bird", "seekor burung raksasa"], Dragon: ["a great serpent", "seekor ular naga"], Brute: ["a huge horned brute", "makhluk bertanduk raksasa"],
  Fish: ["a creature of the sea", "makhluk laut"], Human: ["a man", "seorang lelaki"], Formless: ["a thing with no shape", "sesuatu tanpa wujud"],
};
const ELEM = {
  Fire: ["its breath is hot as a forge", "napasnya panas seperti tungku"], Water: ["it never strays far from water", "ia tak pernah jauh dari air"],
  Earth: ["the ground shakes when it walks", "tanah bergetar saat ia melangkah"], Wind: ["it moves like the wind", "ia bergerak secepat angin"],
  Poison: ["one bite and the poison does the rest", "sekali gigit, racunnya yang bekerja"], Dark: ["it loves the dark", "ia menyukai kegelapan"],
  Ghost: ["it walks through walls", "ia bisa menembus dinding"], Neutral: ["it fears nothing", "ia tak takut apa pun"], Holy: ["it glows at night", "ia bersinar di malam hari"],
};
// a line of its own for the famous ones (the clue that makes the guess fair)
const CLUE = {
  bos_preman_terminal: ["The thugs at the bus terminal all answer to one big boss.", "Para preman terminal semua tunduk pada satu bos besar."],
  kerbau_bule_raksasa: ["It is white as rice flour and twice the size of any buffalo in the paddies.", "Warnanya putih seperti tepung beras, besarnya dua kali kerbau sawah."],
  raja_lutung: ["It leads all the black monkeys of the Javan forest.", "Ia memimpin semua lutung hitam di hutan Jawa."],
  penyu_raksasa: ["Its shell is as wide as a fishing boat.", "Tempurungnya selebar perahu nelayan."],
  buaya_buntung: ["Fishermen say it lost its tail to a crocodile even bigger than itself.", "Kata nelayan, ekornya putus digigit buaya yang lebih besar."],
  gajah_raja: ["Its tusks are as long as a man is tall.", "Gadingnya sepanjang tinggi badan orang dewasa."],
  komodo_raja: ["It is the oldest dragon of the eastern islands.", "Ia komodo tertua di pulau-pulau timur."],
  badak_lava: ["Its horn glows red like lava.", "Culanya merah menyala seperti lahar."],
  komodo: ["A dragon that is not a dragon, with a mouth full of poison.", "Naga yang bukan naga, mulutnya penuh racun."],
  ratu_kuntilanak: ["You hear her laugh before you see her long white dress.", "Tawanya terdengar sebelum gaun putih panjangnya terlihat."],
  batara_kala: ["A giant face with fangs, carved over the temple gates, that woke up.", "Wajah raksasa bertaring di atas gerbang candi, yang terbangun."],
  nyi_roro_kidul: ["Never wear green on the southern beach, or the queen will call you.", "Jangan pakai baju hijau di pantai selatan, nanti dipanggil sang ratu."],
  rangda: ["A witch queen with long hair, a long tongue and longer nails.", "Ratu penyihir berambut panjang, berlidah panjang, berkuku lebih panjang."],
  raja_mawas: ["The forest people call it the old man of the woods, and it wears a crown.", "Orang hutan menyebutnya kakek rimba, dan ia bermahkota."],
  begu_ganjang_raksasa: ["The taller you think it is, the taller it grows.", "Makin kau bayangkan tingginya, makin tinggi ia tumbuh."],
  garuda: ["Its wings are gold and it carries the gods on its back.", "Sayapnya emas dan ia membawa para dewa di punggungnya."],
  naga_antaboga: ["The serpent king who lives under the world, wearing a crown.", "Raja ular yang tinggal di bawah bumi, bermahkota."],
};

// where a monster lives, from the maps: a field (by name) or deep inside a dungeon (with the field its door is in)
export function homeOf(mon, MAPS, DUNGEONS) {
  for (const [id, D] of Object.entries(DUNGEONS)) {
    const fl = D.floors.findIndex(f => f.mobs.includes(mon));
    if (fl >= 0) { const ex = MAPS[D.exit[0]]; return { en: `${D.en}, floor ${fl + 1}, door in ${ex?.en || "the fields"}`, id: `${D.name} lantai ${fl + 1}, pintu di ${ex?.name || "padang"}`, key: "d:" + id }; }
  }
  for (const [id, m] of Object.entries(MAPS)) if ((m.spawns || []).some(s => s[0] === mon)) return { en: m.en, id: m.name, key: id };
  return null;
}

// one story per strong monster that carries a drop-only treasure
export function buildStories(MONSTERS, ITEMS, MAPS, DUNGEONS) {
  const out = [];
  for (const [mon, m] of Object.entries(MONSTERS)) {
    if (!(m.boss || m.mini || m.fieldBoss) || m.dummy) continue;
    const home = homeOf(mon, MAPS, DUNGEONS);
    if (!home) continue;
    const rare = (m.drops || []).filter(([i]) => ITEMS[i]?.dropOnly).sort((a, b) => (ITEMS[b[0]].atk || ITEMS[b[0]].def || 0) - (ITEMS[a[0]].atk || ITEMS[a[0]].def || 0));
    if (!rare.length) continue;
    const [item, chance] = rare[0];
    out.push({ mon, item, chance, lv: m.lv, home, race: m.race, element: m.element });
  }
  return out.sort((a, b) => a.lv - b.lv);
}

const pick = (arr, n, rnd) => { const a = [...arr], r = []; while (a.length && r.length < n) r.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return r; };
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// the conversation: story, then "which monster?", then "where?", then the confirmed answer
// ctx: { dialog, say, MONSTERS, ITEMS, MAPS, log, rnd, kid }
export function tellStory(name, S, all, ctx) {
  const { dialog, MONSTERS, ITEMS } = ctx, m = MONSTERS[S.mon], it = ITEMS[S.item], rnd = ctx.rnd || Math.random;
  const race = RACE[S.race] || RACE.Animal, el = ELEM[S.element] || ELEM.Neutral, clue = CLUE[S.mon];
  const open = ctx.kid
    ? `Kak, Kakak tahu ${it.name} nggak? Kata kakekku cuma dibawa ${race[1]}!\nHey, do you know the ${it.en}? Grandpa says only ${race[0]} carries it!`
    : `Pernah dengar tentang ${it.name}? Benda langka, jarang sekali ada yang punya.\nHave you heard of the ${it.en}? A rare thing, hardly anyone owns one.`;
  const story = `${clue ? clue[1] + " " : ""}${el[1][0].toUpperCase() + el[1].slice(1)}. Kalau kau mengalahkannya, kadang ${it.name} jatuh.\n` +
    `${clue ? clue[0] + " " : ""}${el[0][0].toUpperCase() + el[0].slice(1)}. Beat it and sometimes the ${it.en} drops (about ${Math.max(1, Math.round(S.chance * 100))}%).`;
  let tries = 0;
  const askWho = () => {
    const others = pick(all.filter(o => o.mon !== S.mon && o.race !== S.race), 2, rnd).map(o => o.mon);
    const opts = shuffle([S.mon, ...others], rnd);
    dialog(name, `${story}\n\nMenurutmu, makhluk apa itu? (Which monster do you think it is?)`,
      [...opts.map(id => [`${MONSTERS[id].name} (${MONSTERS[id].en})`, () => (id === S.mon ? askWhere() : wrong(askWho))]), ["Nanti saja (Later)", null]]);
  };
  const wrong = again => {
    tries++;
    if (tries >= 2) return dialog(name, `Bukan... itu ${m.name}! (No... it's the ${m.en}!)`, [["Lalu di mana? (Then where is it?)", askWhere], ["Terima kasih (Thanks)", null]]);
    dialog(name, ctx.kid ? "Salah, salah! Coba lagi, Kak. (Wrong! Try again.)" : "Hmm, bukan yang itu. Pikirkan lagi. (Not that one. Think again.)", [["Coba lagi (Try again)", again]]);
  };
  const askWhere = () => {
    const homes = [...new Map(all.filter(o => o.home.key !== S.home.key).map(o => [o.home.key, o.home])).values()];
    const opts = shuffle([S.home, ...pick(homes, 2, rnd)], rnd);
    dialog(name, `Betul, ${m.name}! Sekarang, di mana ia tinggal?\nRight, the ${m.en}! Now, where does it live?`,
      [...opts.map(h => [`${h.id} (${h.en})`, () => (h.key === S.home.key ? done() : wrongWhere())]), ["Nanti saja (Later)", null]]);
  };
  const wrongWhere = () => dialog(name, `Bukan di sana. ${m.name} tinggal di ${S.home.id}.\nNot there. The ${m.en} lives in ${S.home.en}.`, [["Terima kasih (Thanks)", () => done(true)]]);
  const done = quiet => {
    ctx.log?.(`Kabar burung: ${it.name} dari ${m.name}, di ${S.home.id}. (Rumour: the ${it.en} comes from the ${m.en} (Lv ${m.lv}), in ${S.home.en}.)`, "sys");
    if (!quiet) dialog(name, `Pintar! ${m.name} (Lv ${m.lv}) di ${S.home.id}. Hati-hati, ia kuat sekali.\nClever! The ${m.en} (Lv ${m.lv}) in ${S.home.en}. Careful, it's very strong.`, [["Terima kasih (Thanks)", null]]);
  };
  dialog(name, open, [["Ceritakan! (Tell me!)", askWho], ["Lain kali (Another time)", null]]);
}
