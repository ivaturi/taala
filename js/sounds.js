// The mridangam stroke for each hand move, which you can change in settings. Kept on this device.
//   Sounds.of(role)         the stroke for a move
//   Sounds.role(move)       the role of a move: the first beat of a round has its own, and so does what comes between the moves
//   Sounds.step(role, by)   the next stroke, or the one before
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
  const Sounds = {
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
