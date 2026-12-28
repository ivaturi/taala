// The facts: the 35 talas and the two chapus, how each is kept by hand, what the names mean, and a song to hear them in.
// Nothing goes in from memory. Every fact has its source here, as a link, and tools/test.mjs stops one without.
(function (root) {
  // Where a fact comes from: a name and a link.
  const FROM = {
    nelson: ["David Nelson", "https://music.arts.uci.edu/abauer/148_2018/readings/Nelson_Karnatak_Tala_India_Garland.pdf"],
    wikipedia: ["Wikipedia", "https://en.wikipedia.org/wiki/Tala_(music)"],
    karnatik: ["Karnatik", "https://karnatik.com/taalatable.shtml"],
    kavyavriksha: ["Kavyavriksha", "https://medium.com/kavyavriksha/the-suladi-sapta-talas-in-carnatic-music-2e342eeae85"],
    compmusic: ["CompMusic", "https://compmusic.upf.edu/examples-taala-carnatic"],
    newsgroup: ["rec.music.indian.classical", "https://groups.google.com/g/rec.music.indian.classical/c/m3bXX-Y6nBg"],
    rhythmblog: ["Carnatic rhythm blog", "https://carnaticrhythmblog.wordpress.com/2016/06/19/chapu-talas/"],
    weekdays: ["Wikipedia", "https://en.wikipedia.org/wiki/Navagraha_Kritis"],
    tyagaraja: ["Wikipedia", "https://en.wikipedia.org/wiki/List_of_compositions_by_Tyagaraja"],
  };
  const word = (name, page = name) => [name, `https://www.wisdomlib.org/definition/${page}`];
  const notation = page => ["Shivkumar", `https://www.shivkumar.org/music/${page}.htm`];

  // How a tala is made. l, a laghu: a clap, then a count on the fingers. O, a drutam: a clap and a turn. U, an anudrutam: one clap.
  // Wikipedia's and Karnatik's tables of the 35 agree on all of them. Here they run shortest first, which holds in all five jaatis.
  const FAMILIES = { eka: "l", rupaka: "Ol", jhampa: "lUO", triputa: "lOO", matya: "lOl", ata: "llOO", dhruva: "lOll" };
  const ANGAS = { l: "laghu", O: "drutam", U: "anudrutam" };
  const JAATIS = { 3: "tisra", 4: "chatusra", 5: "khanda", 7: "misra", 9: "sankeerna" };
  // In common use, says Nelson
  const COMMON = { triputa4: "adi", rupaka4: "rupaka", ata5: "khanda ata", jhampa7: "misra jhampa", eka3: "tisra eka" };

  // A move: the beat it falls on, from 0, and what the hand does. Fingers are numbered from the little one, 1, to the thumb, 5.
  // A long laghu starts at the little finger again (Nelson).
  const part = (anga, laghu) => anga === "l" ? [{ k: "clap" }, ...Array.from({ length: laghu - 1 }, (_, i) => ({ k: "finger", f: i % 5 + 1 }))] : anga === "O" ? [{ k: "clap" }, { k: "turn" }] : [{ k: "clap" }];
  function make(family, laghu) {
    const angas = [...FAMILIES[family]], parts = angas.map(a => part(a, laghu)), id = family + laghu, moves = parts.flat().map((m, at) => ({ ...m, at })), n = moves.length;
    return {
      id, family, laghu, n, moves, name: COMMON[id] || `${JAATIS[laghu]} ${family}`, full: `${JAATIS[laghu]} jaati ${family}`, common: id in COMMON,
      angas: angas.map(a => ANGAS[a]), signs: angas.map(a => a === "l" ? `l<sub>${laghu}</sub>` : a).join(" "), sizes: parts.map(p => p.length),
      sec: .85, split: 4, syllables: ["ta ka di mi"], loud: n > 7 ? 2 : 4, silent: n > 7 ? 1 : 2,
      cited: ["wikipedia", "karnatik", "nelson"],
    };
  }
  // sec: how long a beat lasts at the usual speed. loud, silent: how many rounds sound, and then don't, when it goes quiet.
  const TALAS = {};
  for (const f in FAMILIES) for (const l in JAATIS) TALAS[f + l] = make(f, +l);
  const move = (at, k) => ({ at, k });
  // The chapus count quick beats, and the hand moves only on some.
  // Misra: Nelson claps on 1, 2, 4 and 6, the first two with the palm up. Two teachers in the newsgroup do the same. CompMusic and the rhythm blog have 1, 4 and 6.
  TALAS.misra = { id: "misra", name: "misra chapu", n: 7, sizes: [3, 2, 2], moves: [move(0, "up"), move(1, "up"), move(3, "clap"), move(5, "clap")], sec: .34, split: 1, syllables: ["ta ki ta", "ta ka", "di mi"], loud: 4, silent: 2, common: true, way: "This is how David Nelson describes it. Others clap only on 1, 4 and 6.", cited: ["nelson", "newsgroup", "compmusic", "rhythmblog"] };
  TALAS.khanda = { id: "khanda", name: "khanda chapu", n: 5, sizes: [2, 3], moves: [move(0, "clap"), move(2, "clap"), move(3, "clap")], sec: .36, split: 1, syllables: ["ta ka", "ta ki ta"], loud: 4, silent: 2, common: true, way: "This is how David Nelson describes it. The first clap may also have the palm up.", cited: ["nelson", "compmusic", "rhythmblog"] };
  // Rupaka is nearly always kept in three (Nelson).
  TALAS.three = { id: "three", name: "rupaka in three", of: "rupaka4", n: 3, sizes: [1, 2], moves: [move(0, "clap"), move(1, "clap"), move(2, "turn")], sec: .85, split: 4, syllables: ["ta ka di mi"], loud: 4, silent: 2, common: true, cited: ["nelson", "compmusic"] };

  // What a word means, from the Sanskrit dictionaries on Wisdom Library (Monier-Williams, Apte, Shabda-Sagara). It isn't why a tala was given the name: no source says that.
  // tisra, matya and ata are missing, because no source was found that says what they mean.
  const MEANS = {
    adi: ["first", word("adi")], chatusra: ["four-cornered", word("chatusra", "caturashra")], khanda: ["a piece", word("khanda")], misra: ["mixed", word("misra", "mishra")], sankeerna: ["mixed together", word("sankeerna", "samkirna")],
    jaati: ["kind", word("jaati", "jati")], dhruva: ["fixed", word("dhruva")], rupaka: ["form", word("rupaka")], jhampa: ["a leap", word("jhampa")], triputa: ["threefold", word("triputa")], eka: ["one", word("eka")],
    chapu: ["slanting", ["one writer", "https://lvnaga.wordpress.com/tag/chapu-tala/"]],
  };

  // A song in that tala. Two sources agree on each.
  const SONGS = {
    dhruva4: { title: "Suryamurte", by: "Dikshitar", raga: "Saurashtram", cited: [FROM.weekdays, FROM.kavyavriksha] },
    matya4: { title: "Chandram bhaja manasa", by: "Dikshitar", raga: "Asaveri", cited: [FROM.weekdays, notation("chandrambhaja")] },
    rupaka4: { title: "Angarakam ashrayamyaham", by: "Dikshitar", raga: "Surati", cited: [FROM.weekdays, notation("angaraka")] },
    jhampa7: { title: "Budham ashrayami", by: "Dikshitar", raga: "Natakuranji", cited: [FROM.weekdays, notation("budhamashrayami")] },   // Kavyavriksha has khanda jhampa
    triputa3: { title: "Brihaspate", by: "Dikshitar", raga: "Athana", cited: [FROM.weekdays, FROM.kavyavriksha] },
    ata5: { title: "Sri Sukra bhagavantam", by: "Dikshitar", raga: "Paraju", cited: [FROM.weekdays, FROM.kavyavriksha] },
    eka4: { title: "Divakaratanujam", by: "Dikshitar", raga: "Yadukulakambhoji", cited: [FROM.weekdays, notation("divakarathanujam")] },
    triputa4: { title: "Jagadanandakaraka", by: "Tyagaraja", raga: "Nata", cited: [FROM.tyagaraja, FROM.compmusic] },
    misra: { title: "Krishna nee begane baro", by: "Vyasatirtha", raga: "Yamuna Kalyani", cited: [["Wikipedia", "https://en.wikipedia.org/wiki/Krishna_Nee_Begane_Baro"], notation("krishnaneebegane")] },
    khanda: { title: "Heccharikaga rara", by: "Tyagaraja", raga: "Yadukulakambhoji", cited: [FROM.tyagaraja, ["a recording's title", "https://sonichits.com/video/Priya_Sisters/Hecharikaga_-_Yadukula_Kambhoji_-_Khanda_Chapu_-_Thyagaraja"]] },
  };
  // The song for a tala, or else one from its family: [its song, the tala that song is in]
  function song(t) {
    const own = t.of || t.id;
    if (SONGS[own]) return [SONGS[own], TALAS[own]];
    const near = Object.keys(JAATIS).map(l => t.family + l).find(id => SONGS[id]);
    return near ? [SONGS[near], TALAS[near]] : null;
  }

  const Talas = { FROM, FAMILIES, ANGAS, JAATIS, TALAS, MEANS, SONGS, part, song };
  if (typeof module === "object") module.exports = Talas; else root.Talas = Talas;
})(this);
