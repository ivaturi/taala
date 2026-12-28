// The mridangam stroke for each hand move, which you can change in settings. Kept on this device.
//   Sounds.of(role)         the stroke for a move
//   Sounds.role(move)       the role of a move: the first beat of a round has its own, and so do the beats of a chapu without a move
//   Sounds.step(role, by)   the next stroke, or the one before
//   Sounds.count, .volume, .part(i), .stepPart(i)   the parts of a split beat: how many, how loud, and the stroke of each
(function (root) {
  const KEY = "taala.sounds.v1";
  // For each role: its name, and its symbol as on a tala
  const ROLES = { first: ["first clap", "clap first"], clap: ["other claps", "clap"], up: ["clap, palm up", "up"], finger: ["fingers", "finger", 1], turn: ["turn", "turn"], tick: ["in between", "wait"] };
  // The strokes, in plain words for how they sound
  const WORDS = { tham: "deep", dhin: "ringing", cha: "bright", num: "high", thi: "light", tha: "dull" };
  // Which stroke goes with which move is our own choice, not how a mridangam player accompanies a tala.
  const USUAL = { first: "tham", clap: "dhin", up: "cha", finger: "thi", turn: "num", tick: "tha" };
  const LEVEL = { first: 1, clap: .8, up: .7, finger: .36, turn: .45, tick: .14 };   // how loud each move is, so that the first beat stands out whichever strokes you pick
  const ALL = Object.keys(WORDS);
  let own = { ...USUAL };
  try { const kept = JSON.parse(localStorage.getItem(KEY)) || {}; for (const r in ROLES) if (ALL.includes(kept[r])) own[r] = kept[r]; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) {} };   // without it, the choice lasts until the page is closed
  // How many parts a beat has, and the sound of each. The first falls on the hand move, and keeps the sound of that.
  const SPLIT = "taala.split.v1", MOST = 9, PARTS = [...ALL, "silent"];
  let count = 4, volume = 35, parts = Array(MOST).fill("tha");
  try { const kept = JSON.parse(localStorage.getItem(SPLIT)) || {}; if (kept.count >= 1 && kept.count <= MOST) count = Math.round(kept.count); if (kept.volume >= 0 && kept.volume <= 100) volume = kept.volume; (kept.parts || []).slice(0, MOST).forEach((p, i) => { if (PARTS.includes(p)) parts[i] = p; }); } catch (e) {}
  const keep = () => { try { localStorage.setItem(SPLIT, JSON.stringify({ count, volume, parts })); } catch (e) {} };
  const Sounds = {
    MOST,
    get count() { return count; }, set count(to) { count = Math.min(MOST, Math.max(1, to)); keep(); },
    // How loud the parts are, beside the hand moves: 0 to 100, softer than the fingers until about 85
    get volume() { return volume; }, set volume(to) { volume = to; keep(); },
    get partLevel() { return .5 * (volume / 100) ** 2; },
    part: i => parts[i] === "silent" ? null : parts[i],
    partWord: i => WORDS[parts[i]] || "silent",
    stepPart(i) { parts[i] = PARTS[(PARTS.indexOf(parts[i]) + 1) % PARTS.length]; keep(); },
    ROLES, WORDS, USUAL, LEVEL,
    of: role => own[role],
    word: role => WORDS[own[role]],
    role: m => !m ? "tick" : m.at === 0 ? "first" : m.k,
    step(role, by) { own[role] = ALL[(ALL.indexOf(own[role]) + by + ALL.length) % ALL.length]; save(); },
    get usual() { return Object.keys(USUAL).every(r => own[r] === USUAL[r]); },
    reset() { own = { ...USUAL }; save(); },
  };
  if (typeof module === "object") module.exports = Sounds; else root.Sounds = Sounds;
})(this);
