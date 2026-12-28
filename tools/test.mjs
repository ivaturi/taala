// Checks the 35 talas, that every fact has its source, and the timing of the silence. Run: node tools/test.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { FROM, FAMILIES, JAATIS, TALAS, MEANS, SONGS, song } = require("../js/talas.js");
const { silent, judge } = require("../js/player.js");

// The beats of all 35, as in Wikipedia's and Karnatik's tables: with a laghu of 3, 4, 5, 7 and 9
const BEATS = { dhruva: [11, 14, 17, 23, 29], matya: [8, 10, 12, 16, 20], rupaka: [5, 6, 7, 9, 11], jhampa: [6, 7, 8, 10, 12], triputa: [7, 8, 9, 11, 13], ata: [10, 12, 14, 18, 22], eka: [3, 4, 5, 7, 9] };
for (const [f, beats] of Object.entries(BEATS)) assert.deepEqual(Object.keys(JAATIS).map(l => TALAS[f + l].n), beats, f);
assert.equal(Object.keys(TALAS).length, 35 + 3);
for (const l in JAATIS) { const n = Object.keys(FAMILIES).map(f => TALAS[f + l].n); assert.deepEqual(n, [...n].sort((a, b) => a - b), `shortest first, with a laghu of ${l}`); }
const hand = id => TALAS[id].moves.map(m => m.at + 1 + (m.k === "finger" ? "f" + m.f : m.k)).join(" ");
assert.equal(hand("triputa4"), "1clap 2f1 3f2 4f3 5clap 6turn 7clap 8turn");
assert.equal(hand("eka9"), "1clap 2f1 3f2 4f3 5f4 6f5 7f1 8f2 9f3");
assert.equal(hand("jhampa7"), "1clap 2f1 3f2 4f3 5f4 6f5 7f1 8clap 9clap 10turn");
assert.equal(hand("misra"), "1up 2up 4clap 6clap");
assert.equal(hand("khanda"), "1clap 3clap 4clap");

// Every fact has its source, and every source is a link
const cited = ([name, url]) => !!name && /^https?:\/\/\S+$/.test(url);
assert.ok(Object.values(FROM).every(cited));
for (const t of Object.values(TALAS)) {
  assert.ok(t.cited.length > 1 && t.cited.every(f => FROM[f]), `${t.id}: two sources`);
  assert.equal(t.sizes.reduce((a, b) => a + b), t.n, `${t.id}: its parts fill it`);
  if (t.split === 1) assert.equal(t.syllables.join(" ").split(" ").length, t.n, `${t.id}: a syllable for each beat`);
}
for (const [w, [means, from]] of Object.entries(MEANS)) assert.ok(means && cited(from), w);
for (const [id, s] of Object.entries(SONGS)) assert.ok(TALAS[id] && s.cited.every(cited) && new Set(s.cited.map(c => c[0])).size > 1, `${s.title}: two sources`);
assert.equal(song(TALAS.three)[1].id, "rupaka4");
assert.equal(song(TALAS.jhampa4)[1].id, "jhampa7");

// The silence, and coming back from it
const adi = TALAS.triputa4, rounds = (t, from) => Array.from({ length: 8 }, (_, r) => silent(t, r, from) ? "-" : "x").join("");
assert.equal(rounds(adi, 0), "xx-xx-xx");
assert.equal(rounds(TALAS.eka3, 0), "xxxx--xx");
const back = (...taps) => judge(adi, taps, 24, .85);
assert.deepEqual([back(24.02), back(23.85), back(23.7), back(24.15), back(24.4), back(20), back(), back(3)], ["together", "a little early", "early", "a little late", "late", "missed", "no taps", "no taps"]);

// Every hand move has a sound, and every sound its recording
const STROKES = require("../js/strokes.js"), Sounds = require("../js/sounds.js");
assert.deepEqual(Object.keys(STROKES).sort(), Object.keys(Sounds.WORDS).sort());
for (const t of Object.values(TALAS)) for (const m of [...t.moves, undefined]) assert.ok(STROKES[Sounds.of(Sounds.role(m))] && Sounds.LEVEL[Sounds.role(m)], t.id);
for (const [name, s] of Object.entries(STROKES)) assert.ok(s.gain > 0 && s.gain < 1 && Buffer.from(s.pcm, "base64").length > 10000, name);
for (let i = 0; i < 6; i++) { Sounds.step("turn", 1); assert.equal(Sounds.usual, i === 5); }

// The parts of a beat: 1 to 9, softer than the hand moves to begin with, each with a stroke or silent
assert.ok(Sounds.count === 4 && Sounds.partLevel < Math.min(...Object.values(Sounds.LEVEL)));
Sounds.count = 12; assert.equal(Sounds.count, 9); Sounds.count = 0; assert.equal(Sounds.count, 1);
const steps = Array.from({ length: 7 }, () => { Sounds.stepPart(1); return Sounds.part(1); });
assert.deepEqual(new Set(steps), new Set([...Object.keys(STROKES), null])); assert.equal(Sounds.part(1), "tha");

// One version everywhere
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"), version = read("js/app.js").match(/VERSION = "(.+?)"/)[1];
assert.deepEqual([...new Set(read("index.html").match(/\?v=[\d.]+/g))], [`?v=${version}`]);
assert.equal(read("CHANGELOG.md").match(/^## (\S+) · /m)[1], version);
console.log("All good.");
